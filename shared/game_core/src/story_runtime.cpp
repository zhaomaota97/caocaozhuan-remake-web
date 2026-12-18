#include <caocao/story_runtime.hpp>

#include <algorithm>
#include <cstdlib>
#include <cstring>
#include <limits>
#include <unordered_map>

namespace caocao::game {
namespace {

constexpr std::uint16_t kTagFlagCount = 0x35;
constexpr std::uint16_t kTagDword = 0x04;
constexpr std::uint16_t kTagString = 0x05;
constexpr std::size_t kMaxMotionPath = 0x3ff;
constexpr std::uint32_t kChapterLabelTicks = 20;
constexpr std::uint32_t kChapterTitleTicks = 40;
constexpr std::uint32_t kNativeTickMs = 20;
constexpr std::uint32_t kBattleConditionTicks = 20;
constexpr std::uint32_t kBattleOpeningTicks = 0x14;
constexpr std::uint32_t kNativeClockTickMs = 50;
constexpr std::uint32_t kDuelOpeningTicks = 0x7d;
constexpr std::uint32_t kDuelFlushTicks = 0x32;
constexpr std::uint32_t kDuelCloseTicks = 0x1e;
constexpr std::uint32_t kDuelTextTerrainTicks = 0x10 + 5;
constexpr std::size_t kDialogueActiveRows = 3;
constexpr std::size_t kDialogueFreeTextRows = 4;
constexpr std::int32_t kStrategyInvalidOutsideRange = 1;
constexpr std::int32_t kStrategyInvalidCannotAttackAlly = 2;
constexpr std::int32_t kStrategyInvalidEnemyUnit = 3;
constexpr std::int32_t kNativeWeatherRowSize = 6;
constexpr std::uint32_t kNativeWeatherTimerMs = 500;

// DAT_0048E100. The recovered fixture is 32 bytes; every reachable season in
// the shipped scenarios leaves the two trailing bytes unused.
constexpr std::array<std::uint8_t, 32> kNativeWeatherTable{{
    0x00, 0x00, 0x00, 0x01, 0x02, 0x03,
    0x00, 0x00, 0x00, 0x00, 0x01, 0x02,
    0x00, 0x01, 0x02, 0x02, 0x03, 0x03,
    0x00, 0x00, 0x01, 0x01, 0x04, 0x04,
    0x00, 0x01, 0x04, 0x04, 0x04, 0x04,
    0x00, 0x00,
}};

constexpr std::array<std::uint8_t, 14> kStrategyOutsideRangeMessage{{
    0xb2, 0xbb, 0xd4, 0xda, 0xb7, 0xb6, 0xce, 0xa7,
    0xd6, 0xae, 0xc4, 0xda, 0xa1, 0xa3}};
constexpr std::array<std::uint8_t, 18> kStrategyCannotAttackAllyMessage{{
    0xb2, 0xbb, 0xc4, 0xdc, 0xb9, 0xa5, 0xbb, 0xf7, 0xce,
    0xd2, 0xbe, 0xfc, 0xb2, 0xbf, 0xb6, 0xd3, 0xa1, 0xa3}};
constexpr std::array<std::uint8_t, 14> kStrategyEnemyUnitMessage{{
    0xd5, 0xe2, 0xca, 0xc7, 0xb5, 0xd0, 0xbe, 0xfc,
    0xb2, 0xbf, 0xb6, 0xd3, 0xa1, 0xa3}};

std::size_t dialogue_rows(bool character_active) noexcept {
  return character_active ? kDialogueActiveRows : kDialogueFreeTextRows;
}

std::uint32_t duel_text_paragraph_ticks(std::uint8_t speed) noexcept {
  return speed == 0 ? 5u : speed == 1 ? 12u : speed == 2 ? 20u : 0u;
}

std::uint32_t dialogue_text_paragraph_ticks(std::uint8_t speed) noexcept {
  return speed == 0 ? 15u : speed == 1 ? 10u : speed == 2 ? 20u : 0u;
}

// Shared 0x42C8B0 byte pacing used by both duel and story dialogue controls.
// Paced text costs one native tick per byte pair/ASCII byte and applies the
// recovered GBK punctuation pauses. Each block of at most three rows then
// adds the caller-specific paragraph wait.
std::uint32_t text_tick_count(const std::string& text, bool paced,
                              std::uint32_t paragraph_ticks,
                              std::size_t rows_per_page) noexcept {
  std::size_t cursor = 0;
  std::uint32_t lines_in_block = 0;
  std::uint32_t total = 0;
  while (cursor < text.size() && text[cursor] != 0) {
    while (cursor < text.size() && text[cursor] != 0 &&
           text[cursor] != '\n' && text[cursor] != '\r') {
      const auto first = static_cast<std::uint8_t>(text[cursor]);
      if (paced) total += 1;
      if (first >= 0x81 && cursor + 1 < text.size()) {
        const auto second = static_cast<std::uint8_t>(text[cursor + 1]);
        cursor += 2;
        const auto next = cursor < text.size()
                              ? static_cast<std::uint8_t>(text[cursor])
                              : std::uint8_t{0};
        if (paced && first == 0xa1) {
          if ((second == 0x42 || second == 0xa2) && next != 0) {
            total += 1;
          } else if (second == 0x43 || second == 0x53 || second == 0x54) {
            const auto next2 = cursor + 1 < text.size()
                                   ? static_cast<std::uint8_t>(text[cursor + 1])
                                   : std::uint8_t{0};
            if (next != 0xa3 || next2 != 0xa9) total += 6;
          } else if (second == 0x7e && next != 0) {
            total += 6;
          }
        }
      } else {
        cursor += 1;
      }
    }
    if (cursor < text.size()) {
      if (text[cursor] == '\r' && cursor + 1 < text.size() &&
          text[cursor + 1] == '\n') {
        cursor += 2;
      } else {
        cursor += 1;
      }
    }
    lines_in_block += 1;
    if (lines_in_block == rows_per_page) {
      total += paragraph_ticks;
      lines_in_block = 0;
    }
  }
  if (lines_in_block != 0) total += paragraph_ticks;
  return total;
}

std::uint32_t duel_text_tick_count(const std::string& text,
                                   std::uint8_t speed) noexcept {
  return text_tick_count(text, true, duel_text_paragraph_ticks(speed), 3);
}

struct TextPage {
  std::size_t start{0};
  std::size_t end{0};
};

TextPage text_page(const std::string& text, std::size_t start,
                   std::size_t rows_per_page) noexcept {
  TextPage page{start, start};
  std::size_t rows = 0;
  while (page.end < text.size() && text[page.end] != 0 &&
         rows < rows_per_page) {
    while (page.end < text.size() && text[page.end] != 0 &&
           text[page.end] != '\n' && text[page.end] != '\r') {
      const auto first = static_cast<std::uint8_t>(text[page.end]);
      page.end += first >= 0x81 && page.end + 1 < text.size() ? 2 : 1;
    }
    if (page.end < text.size() && text[page.end] != 0) {
      if (text[page.end] == '\r' && page.end + 1 < text.size() &&
          text[page.end + 1] == '\n') {
        page.end += 2;
      } else {
        page.end += 1;
      }
    }
    rows += 1;
  }
  return page;
}

std::uint32_t dialogue_page_tick_count(const std::string& text,
                                       const TextPage& page,
                                       bool paced) noexcept {
  if (page.end <= page.start) return 0;
  return text_tick_count(text.substr(page.start, page.end - page.start),
                         paced, 0, std::numeric_limits<std::size_t>::max());
}

struct DuelTextReveal {
  std::size_t paragraph_start{0};
  std::size_t length{0};
};

// Resolve the exact native 0x42C8B0 presentation cursor. A character becomes
// visible after its leading one-tick wait; punctuation delays then elapse
// while that character remains visible. Whole pages contain at most three
// rows and only the current page remains in the native text surface.
DuelTextReveal text_reveal(const std::string& text, bool paced,
                           std::uint32_t paragraph_ticks,
                           std::uint32_t elapsed_ticks,
                           std::size_t rows_per_page) noexcept {
  std::size_t cursor = 0;
  std::size_t paragraph_start = 0;
  std::size_t visible = 0;
  std::uint32_t ticks = 0;
  while (cursor < text.size() && text[cursor] != 0) {
    std::size_t rows = 0;
    while (rows < rows_per_page && cursor < text.size() && text[cursor] != 0) {
      while (cursor < text.size() && text[cursor] != 0 &&
             text[cursor] != '\n' && text[cursor] != '\r') {
        const auto first = static_cast<std::uint8_t>(text[cursor]);
        const auto next_cursor =
            first >= 0x81 && cursor + 1 < text.size() ? cursor + 2 : cursor + 1;
        if (paced) {
          ++ticks;
          if (ticks > elapsed_ticks) {
            return {paragraph_start, visible - paragraph_start};
          }
        }
        visible = next_cursor;

        std::uint32_t pause = 0;
        if (paced && first == 0xa1 && cursor + 1 < text.size()) {
          const auto second = static_cast<std::uint8_t>(text[cursor + 1]);
          const auto next = visible < text.size()
                                ? static_cast<std::uint8_t>(text[visible])
                                : std::uint8_t{0};
          if ((second == 0x42 || second == 0xa2) && next != 0) {
            pause = 1;
          } else if (second == 0x43 || second == 0x53 || second == 0x54) {
            const auto next2 = visible + 1 < text.size()
                                   ? static_cast<std::uint8_t>(text[visible + 1])
                                   : std::uint8_t{0};
            if (next != 0xa3 || next2 != 0xa9) pause = 6;
          } else if (second == 0x7e && next != 0) {
            pause = 6;
          }
        }
        if (pause != 0 && ticks + pause > elapsed_ticks) {
          return {paragraph_start, visible - paragraph_start};
        }
        ticks += pause;
        cursor = next_cursor;
      }
      if (cursor >= text.size() || text[cursor] == 0) break;
      if (text[cursor] == '\r' && cursor + 1 < text.size() &&
          text[cursor + 1] == '\n') {
        cursor += 2;
      } else {
        ++cursor;
      }
      visible = cursor;
      ++rows;
    }
    if (cursor >= text.size() || text[cursor] == 0) {
      return {paragraph_start, visible - paragraph_start};
    }
    if (ticks + paragraph_ticks > elapsed_ticks) {
      return {paragraph_start, visible - paragraph_start};
    }
    ticks += paragraph_ticks;
    paragraph_start = visible;
  }
  return {paragraph_start, visible - paragraph_start};
}

DuelTextReveal duel_text_reveal(const std::string& text, std::uint8_t speed,
                                std::uint32_t elapsed_ticks) noexcept {
  return text_reveal(text, true, duel_text_paragraph_ticks(speed), elapsed_ticks,
                     3);
}

// Ekd5.exe:0x48E1C8 captured for 0x44BAC2. Keep the source GBK bytes intact;
// the Canvas adapter selects glyphs from the native 48-pixel font bank.
constexpr std::array<std::uint8_t, 8> kBattleOpeningText{{
    0xbf, 0xaa, 0xca, 0xbc, 0xd7, 0xf7, 0xd5, 0xbd}};

// Ekd5.exe:0x48B920 effect resource definitions, consumed by 0x42A4F5.
// Subtype zero is the only multi-frame movement cycle; subtypes 1..0x11 are
// single-frame poses and subtype 0x12 has no frame. Keeping this as recovered
// table logic avoids the former unrelated 0..3 render-frame rotation.
std::uint16_t story_effect_sequence_count(std::uint8_t subtype) noexcept {
  if (subtype == 0) return 4;
  if (subtype < 0x12) return 1;
  return 0;
}

std::uint8_t story_effect_sequence_frame(std::uint8_t subtype,
                                         std::uint16_t index) noexcept {
  if (subtype == 0) {
    constexpr std::array<std::uint8_t, 4> kCycle{{0, 1, 0, 2}};
    return index < kCycle.size() ? kCycle[index] : std::uint8_t{0xff};
  }
  if (subtype < 0x12) {
    return index == 0 ? static_cast<std::uint8_t>(subtype + 2)
                      : std::uint8_t{0xff};
  }
  return 0;
}

constexpr std::array<std::uint8_t, 7> kScenarioPresentationModes{{
    3, 1, 2, 0, 0, 4, 4,
}};

// Ekd5.exe:0x486408, consumed by 0x407872 for the default party ordering.
constexpr std::array<std::uint8_t, 0x1b> kPartyWeaponClassOrder{{
    25, 0, 18, 13, 3, 4, 1, 2, 7, 15, 14, 6, 12, 16,
    17, 5, 11, 8, 10, 9, 19, 20, 23, 24, 21, 22, 26,
}};

// data/rules/battle-turn-limits.json, indexed by the 58 native combat
// scenarios. 0xff is the JSON null entry (no turn limit).
constexpr std::array<std::uint8_t, 58> kBattleTurnLimits{{
    20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20, 20,
    25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 25, 0xff,
    25, 25, 25, 25, 25, 0xff, 30, 30, 20, 30, 30, 30, 30, 30, 15,
    40, 25, 25, 30, 30, 30, 40, 30, 30, 30, 30, 30, 0xff,
}};

bool is_ascii_digit(char value) noexcept { return value >= '0' && value <= '9'; }

// Ekd5.exe:0x4179A5 copies the internal two-byte text form into the legacy
// header buffer. Control bytes advance by one, other bytes advance by two, and
// the newline followed by '&' terminates the copy.
std::string copy_legacy_story_header_text(const std::string& input) {
  std::string output;
  output.reserve(input.size());
  for (std::size_t index = 0; index < input.size();) {
    const auto value = static_cast<std::uint8_t>(input[index]);
    if (value < 0x20u) {
      if (value == 0x0au && index + 1 < input.size() &&
          static_cast<std::uint8_t>(input[index + 1]) == 0x26u) {
        break;
      }
      output.push_back(static_cast<char>(value));
      ++index;
      continue;
    }
    output.push_back(input[index]);
    if (index + 1 < input.size()) output.push_back(input[index + 1]);
    index += 2;
  }
  return output;
}

std::uint8_t battle_movement_type(std::uint8_t class_id) noexcept {
  return class_id < 0x27 ? static_cast<std::uint8_t>(class_id / 3)
                         : class_id < 0x35
                               ? static_cast<std::uint8_t>(class_id - 0x1a)
                               : std::uint8_t{0x1b};
}

std::int32_t battle_movement_pixel_step(std::uint8_t class_id,
                                        std::int32_t speed) noexcept {
  const auto movement_type = battle_movement_type(class_id);
  // 0x44201B selects 48/12/6 pixels per native tick for the regular bank and
  // 48/24/12 for movement types 0, 3, 4, 11, 13, 17 and 20. A 0x30-pixel cell
  // therefore takes one, four or eight updates at fast, normal and slow.
  const bool long_frames = movement_type == 0 || movement_type == 3 ||
                           movement_type == 4 || movement_type == 11 ||
                           movement_type == 13 || movement_type == 17 ||
                           movement_type == 20;
  if (speed <= 0) return 0x30;
  if (speed == 1) return long_frames ? 0x18 : 0x0c;
  return long_frames ? 0x0c : 0x06;
}

bool battle_terrain_relation_class(std::uint8_t terrain) noexcept {
  return terrain >= 0x12 && terrain <= 0x16;
}

}  // namespace

std::int32_t StoryRuntime::duel_text_visible_length(
    std::int32_t side) const noexcept {
  if (side < 0 || side >= 2 || !duel_.active) return -1;
  const auto index = static_cast<std::size_t>(side);
  const auto started = duel_.text_started_ms[index];
  if (started == 0) return 0;
  const auto reveal_at = started + duel_.text_delay_ms[index];
  if (update_ms_ < reveal_at) return 0;
  const auto elapsed_ticks = (update_ms_ - reveal_at) / kNativeClockTickMs;
  return static_cast<std::int32_t>(
      duel_text_reveal(duel_.text[index], duel_.text_speed[index],
                       elapsed_ticks)
          .length);
}

std::int32_t StoryRuntime::duel_text_paragraph_start(
    std::int32_t side) const noexcept {
  if (side < 0 || side >= 2 || !duel_.active) return -1;
  const auto index = static_cast<std::size_t>(side);
  const auto started = duel_.text_started_ms[index];
  if (started == 0) return 0;
  const auto reveal_at = started + duel_.text_delay_ms[index];
  if (update_ms_ < reveal_at) return 0;
  const auto elapsed_ticks = (update_ms_ - reveal_at) / kNativeClockTickMs;
  return static_cast<std::int32_t>(
      duel_text_reveal(duel_.text[index], duel_.text_speed[index],
                       elapsed_ticks)
          .paragraph_start);
}

StoryRuntime::Cursor::Cursor(const std::vector<std::uint8_t>& data, std::size_t start,
                             std::size_t end) noexcept
    : data_(data), position_(start), end_(std::min(end, data.size())) {}

bool StoryRuntime::Cursor::read_u16(std::uint16_t* value) noexcept {
  if (value == nullptr || position_ + 2 > end_) {
    return false;
  }
  *value = static_cast<std::uint16_t>(data_[position_]) |
           (static_cast<std::uint16_t>(data_[position_ + 1]) << 8);
  position_ += 2;
  return true;
}

bool StoryRuntime::Cursor::read_u32(std::uint32_t* value) noexcept {
  if (value == nullptr || position_ + 4 > end_) {
    return false;
  }
  *value = static_cast<std::uint32_t>(data_[position_]) |
           (static_cast<std::uint32_t>(data_[position_ + 1]) << 8) |
           (static_cast<std::uint32_t>(data_[position_ + 2]) << 16) |
           (static_cast<std::uint32_t>(data_[position_ + 3]) << 24);
  position_ += 4;
  return true;
}

bool StoryRuntime::Cursor::read_string(std::string* value) noexcept {
  if (value == nullptr) {
    return false;
  }
  const auto begin = data_.begin() + static_cast<std::ptrdiff_t>(position_);
  const auto finish = data_.begin() + static_cast<std::ptrdiff_t>(end_);
  const auto zero = std::find(begin, finish, 0);
  if (zero == finish) {
    return false;
  }
  const auto count = static_cast<std::size_t>(zero - data_.begin()) - position_;
  value->assign(reinterpret_cast<const char*>(data_.data() + position_), count);
  position_ += count + 1;
  return true;
}

bool StoryRuntime::Cursor::read_parameter(std::uint16_t tag, Parameter* parameter) noexcept {
  if (parameter == nullptr) {
    return false;
  }
  std::uint16_t actual = 0;
  if (!read_u16(&actual) || actual != tag) {
    return false;
  }
  parameter->tag = tag;
  parameter->value = 0;
  parameter->bytes.clear();
  if (tag == kTagString) {
    return read_string(&parameter->bytes);
  }
  if (tag == kTagDword) {
    return read_u32(&parameter->value);
  }
  std::uint16_t word = 0;
  if (!read_u16(&word)) {
    return false;
  }
  parameter->value = word;
  return true;
}

const std::vector<std::uint16_t>* StoryRuntime::formats_for(std::uint16_t opcode) noexcept {
  static const auto formats = [] {
    std::unordered_map<std::uint16_t, std::vector<std::uint16_t>> result;
    result.emplace(2, std::vector<std::uint16_t>{5});
    result.emplace(3, std::vector<std::uint16_t>{});
    result.emplace(4, std::vector<std::uint16_t>{38});
    result.emplace(6, std::vector<std::uint16_t>{46, 4, 56, 56, 56, 56, 56, 57, 57, 57, 57, 57});
    result.emplace(7, std::vector<std::uint16_t>{});
    result.emplace(8, std::vector<std::uint16_t>{46});
    result.emplace(9, std::vector<std::uint16_t>{4});
    result.emplace(10, std::vector<std::uint16_t>{});
    result.emplace(11, std::vector<std::uint16_t>{4, 39});
    for (const std::uint16_t value : {12, 13, 14, 16}) {
      result.emplace(value, std::vector<std::uint16_t>{});
    }
    result.emplace(15, std::vector<std::uint16_t>{18});
    result.emplace(17, std::vector<std::uint16_t>{55});
    result.emplace(18, std::vector<std::uint16_t>{5, 2});
    result.emplace(19, std::vector<std::uint16_t>{4});
    result.emplace(20, std::vector<std::uint16_t>{5});
    result.emplace(21, std::vector<std::uint16_t>{2, 2, 5});
    for (const std::uint16_t value : {22, 23, 24, 25, 26}) {
      result.emplace(value, std::vector<std::uint16_t>{5});
    }
    result.emplace(27, std::vector<std::uint16_t>{2, 39});
    for (const std::uint16_t value : {28, 29, 30}) {
      result.emplace(value, std::vector<std::uint16_t>{});
    }
    result.emplace(31, std::vector<std::uint16_t>{4, 4});
    result.emplace(32, std::vector<std::uint16_t>{74});
    result.emplace(33, std::vector<std::uint16_t>{4, 4, 16, 38, 38});
    result.emplace(34, std::vector<std::uint16_t>{27});
    result.emplace(35, std::vector<std::uint16_t>{30, 4});
    result.emplace(36, std::vector<std::uint16_t>{9});
    result.emplace(37, std::vector<std::uint16_t>{2, 4, 4});
    result.emplace(38, std::vector<std::uint16_t>{2, 4, 4, 4, 4});
    result.emplace(39, std::vector<std::uint16_t>{45, 12, 26, 28, 21});
    result.emplace(40, std::vector<std::uint16_t>{54});
    for (const std::uint16_t value : {41, 42}) {
      result.emplace(value, std::vector<std::uint16_t>{2, 4, 4});
    }
    result.emplace(43, std::vector<std::uint16_t>{2});
    result.emplace(44, std::vector<std::uint16_t>{5, 38, 38, 38});
    result.emplace(45, std::vector<std::uint16_t>{2});
    result.emplace(46, std::vector<std::uint16_t>{2, 2, 38});
    result.emplace(47, std::vector<std::uint16_t>{});
    result.emplace(48, std::vector<std::uint16_t>{2, 4, 4, 43, 13});
    result.emplace(49, std::vector<std::uint16_t>{44, 2, 4, 4, 4, 4, 3});
    result.emplace(50, std::vector<std::uint16_t>{64, 2, 4, 4, 4, 43});
    result.emplace(51, std::vector<std::uint16_t>{2, 13, 43});
    result.emplace(52, std::vector<std::uint16_t>{2, 13});
    result.emplace(53, std::vector<std::uint16_t>{2, 19});
    result.emplace(54, std::vector<std::uint16_t>{2, 35, 4, 36});
    result.emplace(55, std::vector<std::uint16_t>{40, 4, 36});
    result.emplace(57, std::vector<std::uint16_t>{2, 4});
    result.emplace(58, std::vector<std::uint16_t>{40, 52, 4});
    result.emplace(59, std::vector<std::uint16_t>{2, 14, 62});
    result.emplace(61, std::vector<std::uint16_t>{23, 73, 38, 2});
    result.emplace(62, std::vector<std::uint16_t>{2, 59, 73, 60, 73, 61});
    result.emplace(63, std::vector<std::uint16_t>{4, 36});
    result.emplace(64, std::vector<std::uint16_t>{72});
    result.emplace(65, std::vector<std::uint16_t>{3, 4, 36, 63, 4, 4, 4, 4});
    for (const std::uint16_t value : {66, 67, 68, 73}) {
      result.emplace(value, std::vector<std::uint16_t>{});
    }
    result.emplace(69, std::vector<std::uint16_t>{38, 38, 4, 62, 50, 2, 50, 2, 71, 34});

    std::vector<std::uint16_t> effect20;
    for (int index = 0; index < 20; ++index) {
      effect20.insert(effect20.end(), {2, 38, 4, 4, 43, 62, 69, 7, 2, 4, 4});
    }
    result.emplace(70, effect20);
    std::vector<std::uint16_t> effect80;
    for (int index = 0; index < 80; ++index) {
      effect80.insert(effect80.end(), {2, 38, 38, 4, 4, 43, 62, 69, 7, 2, 4, 4});
    }
    result.emplace(71, effect80);
    result.emplace(72, std::vector<std::uint16_t>{2, 59, 73, 60, 73, 61});
    result.emplace(74, std::vector<std::uint16_t>{4, 56, 56, 56, 56, 56, 57, 57, 57, 57, 57});
    result.emplace(75, std::vector<std::uint16_t>{4, 4, 4, 43, 38});
    result.emplace(76, std::vector<std::uint16_t>{64, 2, 4});
    result.emplace(77, std::vector<std::uint16_t>{65, 2, 4, 4, 4, 4, 4, 3, 47, 24, 48, 4, 4});
    result.emplace(78, std::vector<std::uint16_t>{44, 2, 4, 4, 4, 4, 3, 7, 2, 4, 4});
    result.emplace(79, std::vector<std::uint16_t>{2, 2, 43, 38, 38, 38});
    result.emplace(80, std::vector<std::uint16_t>{2, 70, 38, 38});
    result.emplace(81, std::vector<std::uint16_t>{});
    result.emplace(82, std::vector<std::uint16_t>{2, 3});
    result.emplace(83, std::vector<std::uint16_t>{44, 2, 4, 4, 4, 4, 3, 38});
    result.emplace(84, std::vector<std::uint16_t>{});
    result.emplace(85, std::vector<std::uint16_t>{64, 2, 4, 4, 4, 43});
    result.emplace(86, std::vector<std::uint16_t>{71});
    result.emplace(87, std::vector<std::uint16_t>{34});
    result.emplace(88, std::vector<std::uint16_t>{66, 67, 68, 4, 4, 38, 38});
    result.emplace(89, std::vector<std::uint16_t>{4, 23, 73, 23, 73, 23, 73, 38});
    result.emplace(90, std::vector<std::uint16_t>{});
    result.emplace(91, std::vector<std::uint16_t>{4, 4, 4, 4, 38});
    result.emplace(92, std::vector<std::uint16_t>{2});
    result.emplace(93, std::vector<std::uint16_t>{52, 4});
    result.emplace(94, std::vector<std::uint16_t>{2, 2});
    result.emplace(95, std::vector<std::uint16_t>{});
    result.emplace(96, std::vector<std::uint16_t>{38, 5, 76});
    result.emplace(97, std::vector<std::uint16_t>{});
    result.emplace(98, std::vector<std::uint16_t>{38});
    result.emplace(99, std::vector<std::uint16_t>{38, 5, 38});
    result.emplace(100, std::vector<std::uint16_t>{38, 76});
    result.emplace(101, std::vector<std::uint16_t>{38, 77, 38});
    result.emplace(102, std::vector<std::uint16_t>{38, 78, 38});
    result.emplace(103, std::vector<std::uint16_t>{4, 5});
    result.emplace(104, std::vector<std::uint16_t>{2, 2});
    result.emplace(105, std::vector<std::uint16_t>{5});
    result.emplace(106, std::vector<std::uint16_t>{});
    result.emplace(107, std::vector<std::uint16_t>{4, 4, 75, 38});
    return result;
  }();
  const auto found = formats.find(opcode);
  return found == formats.end() ? nullptr : &found->second;
}

bool StoryRuntime::parse_parameter(Cursor* cursor, std::uint16_t tag,
                                   Parameter* parameter) noexcept {
  return cursor != nullptr && cursor->read_parameter(tag, parameter);
}

bool StoryRuntime::parse_instruction(Cursor* cursor, Instruction* instruction) noexcept {
  if (cursor == nullptr || instruction == nullptr) return false;
  const auto start = cursor->position();
  std::uint16_t opcode = 0;
  if (!cursor->read_u16(&opcode)) return false;
  *instruction = {};
  instruction->offset = static_cast<std::uint32_t>(start);
  instruction->opcode = opcode;
  if (opcode == 0) return true;
  if (opcode == 5) {
    Parameter count;
    if (!cursor->read_parameter(kTagFlagCount, &count)) return false;
    for (std::uint32_t index = 0; index < count.value; ++index) {
      std::uint16_t value = 0;
      if (!cursor->read_u16(&value)) return false;
      instruction->required_flags.push_back(value);
    }
    if (!cursor->read_parameter(kTagFlagCount, &count)) return false;
    for (std::uint32_t index = 0; index < count.value; ++index) {
      std::uint16_t value = 0;
      if (!cursor->read_u16(&value)) return false;
      instruction->forbidden_flags.push_back(value);
    }
    return true;
  }
  const auto* formats = formats_for(opcode);
  if (formats == nullptr) return false;
  instruction->arguments.reserve(formats->size());
  for (const std::uint16_t tag : *formats) {
    Parameter parameter;
    if (!parse_parameter(cursor, tag, &parameter)) return false;
    instruction->arguments.push_back(std::move(parameter));
  }
  return true;
}

bool StoryRuntime::parse_node_list(std::size_t start, std::size_t end,
                                   std::vector<Node>* nodes, std::string* error) noexcept {
  if (nodes == nullptr) return false;
  Cursor cursor(raw_, start, end);
  while (!cursor.at_end()) {
    const auto position = cursor.position();
    std::uint16_t first = 0;
    if (!cursor.read_u16(&first)) {
      if (error != nullptr) *error = "truncated EEX instruction";
      return false;
    }
    if (first == 1) {
      Node node;
      node.conditional = true;
      if (!parse_instruction(&cursor, &node.condition)) {
        if (error != nullptr) *error = "invalid EEX conditional predicate";
        return false;
      }
      std::uint16_t body_size = 0;
      if (!cursor.read_u16(&body_size)) {
        if (error != nullptr) *error = "truncated EEX conditional body";
        return false;
      }
      const auto body_start = cursor.position();
      const auto body_end = body_start + body_size;
      if (body_end > end) {
        if (error != nullptr) *error = "EEX conditional body exceeds parent";
        return false;
      }
      if (!parse_node_list(body_start, body_end, &node.body, error)) return false;
      nodes->push_back(std::move(node));
      cursor.seek(body_end);
      continue;
    }
    cursor.seek(position);
    Node node;
    if (!parse_instruction(&cursor, &node.instruction)) {
      if (error != nullptr) *error = "unsupported or malformed EEX instruction";
      return false;
    }
    nodes->push_back(std::move(node));
    if (nodes->back().instruction.opcode == 0) {
      if (cursor.position() != end) {
        if (error != nullptr) *error = "bytes follow EEX block terminator";
        return false;
      }
      return true;
    }
  }
  if (error != nullptr) *error = "EEX block is missing its terminator";
  return false;
}

bool StoryRuntime::parse_predicate_and_body(std::size_t start, std::size_t end, Node* body,
                                            std::vector<Instruction>* predicates,
                                            std::string* error) noexcept {
  if (body == nullptr) return false;
  if (predicates != nullptr) predicates->clear();
  Cursor cursor(raw_, start, end);
  while (!cursor.at_end()) {
    Instruction predicate;
    if (!parse_instruction(&cursor, &predicate)) {
      if (error != nullptr) *error = "unsupported EEX predicate instruction";
      return false;
    }
    if (predicate.opcode != 0) {
      if (predicates != nullptr) predicates->push_back(std::move(predicate));
      continue;
    }
    std::uint16_t body_size = 0;
    if (!cursor.read_u16(&body_size)) {
      if (error != nullptr) *error = "truncated EEX body length";
      return false;
    }
    const auto body_start = cursor.position();
    const auto body_end = body_start + body_size;
    if (body_end > end) {
      if (error != nullptr) *error = "EEX body exceeds segment";
      return false;
    }
    body->body.clear();
    return parse_node_list(body_start, body_end, &body->body, error);
  }
  if (error != nullptr) *error = "EEX predicate has no terminator";
  return false;
}

bool StoryRuntime::parse_segment(std::uint32_t offset, std::uint32_t end,
                                 std::vector<SegmentBranch>* branches,
                                 std::string* error) noexcept {
  if (branches == nullptr) return false;
  if (offset + 4 > end) {
    if (error != nullptr) *error = "truncated EEX segment header";
    return false;
  }
  Cursor segment(raw_, offset, end);
  std::uint16_t branch_count = 0;
  if (!segment.read_u16(&branch_count)) return false;
  branches->clear();
  for (std::uint16_t index = 0; index < branch_count; ++index) {
    std::uint16_t size = 0;
    if (!segment.read_u16(&size)) return false;
    const auto payload_start = segment.position();
    const auto payload_end = payload_start + size;
    if (payload_end > end) return false;
    SegmentBranch branch;
    Node parsed_body;
    if (!parse_predicate_and_body(payload_start, payload_end, &parsed_body,
                                  &branch.predicates, error)) {
      return false;
    }
    branch.body = std::move(parsed_body.body);
    if (branches->empty()) {
      entry_body_ = branch.body;
    }
    branches->push_back(std::move(branch));
    segment.seek(payload_end);
  }
  return !entry_body_.empty();
}

bool StoryRuntime::decode(std::string* error) noexcept {
  entry_body_.clear();
  segments_.clear();
  if (raw_.size() < 12 || raw_[0] != 'E' || raw_[1] != 'E' || raw_[2] != 'X' ||
      raw_[3] != 0) {
    if (error != nullptr) *error = "invalid EEX magic";
    return false;
  }
  std::size_t position = 6;
  while (true) {
    if (position + 4 > raw_.size()) {
      if (error != nullptr) *error = "truncated EEX extension";
      return false;
    }
    const auto kind = static_cast<std::uint16_t>(raw_[position]) |
                      (static_cast<std::uint16_t>(raw_[position + 1]) << 8);
    const auto length = static_cast<std::uint16_t>(raw_[position + 2]) |
                        (static_cast<std::uint16_t>(raw_[position + 3]) << 8);
    position += 4 + length;
    if (position > raw_.size()) {
      if (error != nullptr) *error = "EEX extension exceeds file";
      return false;
    }
    if (kind == 0) break;
  }

  const auto table_position = position;
  if (table_position + 4 > raw_.size()) {
    if (error != nullptr) *error = "missing EEX offset table";
    return false;
  }
  Cursor table(raw_, table_position, raw_.size());
  std::uint32_t first = 0;
  if (!table.read_u32(&first) || first <= table_position ||
      (first - table_position) % 4 != 0 || first >= raw_.size()) {
    if (error != nullptr) *error = "invalid EEX offset table";
    return false;
  }
  std::vector<std::uint32_t> offsets{first};
  while (table.position() < first) {
    std::uint32_t value = 0;
    if (!table.read_u32(&value) || value <= offsets.back() || value >= raw_.size()) {
      if (error != nullptr) *error = "invalid EEX segment offset";
      return false;
    }
    offsets.push_back(value);
  }
  for (std::size_t index = 0; index < offsets.size(); ++index) {
    const auto end = index + 1 < offsets.size() ? offsets[index + 1]
                                                : static_cast<std::uint32_t>(raw_.size());
    std::vector<SegmentBranch> branches;
    if (!parse_segment(offsets[index], end, &branches, error)) return false;
    segments_.push_back(std::move(branches));
  }
  return !segments_.empty() && !segments_.front().empty();
}

bool StoryRuntime::load_battle_data(const std::uint8_t* data, std::size_t size,
                                    std::string* error) {
  const auto read_u16 = [data, size](std::size_t offset) -> std::uint16_t {
    if (offset + 2 > size) return 0;
    return static_cast<std::uint16_t>(data[offset]) |
           (static_cast<std::uint16_t>(data[offset + 1]) << 8);
  };
  if (data == nullptr || size < 24 || std::memcmp(data, "CCBD", 4) != 0 ||
      (read_u16(4) != 3 && read_u16(4) != 4) ||
      read_u16(6) != 0x200 || read_u16(8) != 0x48 ||
      read_u16(10) != 0x35 || read_u16(12) != 0x1b || read_u16(14) != 0x68 ||
      read_u16(16) != 8 || read_u16(18) != 0x35 || read_u16(20) != 27 ||
      read_u16(22) != 0x35) {
    if (error != nullptr) *error = "invalid native battle-data fixture";
    return false;
  }
  const auto character_size = characters_.size() * characters_[0].size();
  const auto class_size = class_growth_.size() * class_growth_[0].size();
  const auto item_size = equipment_items_.size() * equipment_items_[0].size();
  auto expected = 24 + character_size + class_size + item_size +
                  class_movement_.size() +
                  terrain_movement_.size() * terrain_movement_[0].size() +
                  terrain_adaptation_.size() * terrain_adaptation_[0].size() +
                  class_attack_ranges_.size();
  auto shape_offset = expected;
  for (std::size_t shape = 0; shape < target_shapes_.size(); ++shape) {
    if (shape_offset + 3 > size) return false;
    const auto count = read_u16(shape_offset + 1);
    shape_offset += 3 + static_cast<std::size_t>(count) * 2;
  }
  expected = shape_offset;
  if (read_u16(4) >= 4) {
    expected += kItemDefinitionCount * kItemDefinitionSize;
  }
  if (size != expected) {
    if (error != nullptr) *error = "native battle-data fixture length mismatch";
    return false;
  }
  std::size_t offset = 24;
  std::memcpy(characters_.data(), data + offset, character_size);
  offset += character_size;
  std::memcpy(class_growth_.data(), data + offset, class_size);
  offset += class_size;
  std::memcpy(equipment_items_.data(), data + offset, item_size);
  offset += item_size;
  std::memcpy(class_movement_.data(), data + offset, class_movement_.size());
  offset += class_movement_.size();
  const auto terrain_size = terrain_movement_.size() * terrain_movement_[0].size();
  std::memcpy(terrain_movement_.data(), data + offset, terrain_size);
  offset += terrain_size;
  std::memcpy(terrain_adaptation_.data(), data + offset, terrain_size);
  offset += terrain_size;
  std::memcpy(class_attack_ranges_.data(), data + offset,
              class_attack_ranges_.size());
  default_class_attack_ranges_ = class_attack_ranges_;
  offset += class_attack_ranges_.size();
  for (auto& shape : target_shapes_) shape.clear();
  for (std::size_t shape = 0; shape < target_shapes_.size(); ++shape) {
    target_shape_full_[shape] = data[offset] != 0;
    const auto count = static_cast<std::size_t>(read_u16(offset + 1));
    offset += 3;
    for (std::size_t index = 0; index < count; ++index) {
      target_shapes_[shape].push_back({
          static_cast<std::int8_t>(data[offset]),
          static_cast<std::int8_t>(data[offset + 1])});
      offset += 2;
    }
  }
  item_definitions_ = {};
  item_definitions_loaded_ = read_u16(4) >= 4;
  if (item_definitions_loaded_) {
    for (auto& definition : item_definitions_) {
      std::memcpy(definition.data(), data + offset, definition.size());
      offset += definition.size();
    }
  } else {
    // Version-3 packages only carried the battlefield projection. Reconstruct
    // the reward fields until the complete native item table is supplied.
    for (std::size_t index = 0; index < item_definitions_.size(); ++index) {
      auto& definition = item_definitions_[index];
      definition[0] = static_cast<std::uint8_t>(index);
      definition[0x11] = equipment_items_[index][1];
      definition[0x12] = equipment_items_[index][2];
      definition[0x14] = equipment_items_[index][3];
      definition[0x15] = equipment_items_[index][4];
      definition[0x16] = equipment_items_[index][5];
      definition[0x17] = equipment_items_[index][6];
      definition[0x18] = equipment_items_[index][7];
    }
  }
  character_sources_ = characters_;
  battle_data_loaded_ = true;
  if (scene_ready_ && scene_mode_ == 3) rebuild_battle_actors();
  return true;
}

bool StoryRuntime::load_effect_learning(const std::uint8_t* data,
                                        std::size_t size) noexcept {
  const auto expected = effect_learning_.size() * effect_learning_[0].size();
  if (data == nullptr || size != expected) {
    effect_learning_loaded_ = false;
    return false;
  }
  std::memcpy(effect_learning_.data(), data, expected);
  effect_learning_loaded_ = true;
  return true;
}

bool StoryRuntime::set_battle_effect_definition(
    std::int32_t effect_id, std::int32_t relation, std::int32_t cost,
    std::int32_t target_shape, std::int32_t effect_shape) noexcept {
  if (effect_id < 0 ||
      effect_id >= static_cast<std::int32_t>(battle_effect_definition_loaded_.size()) ||
      relation < 0 || relation > 0xff || cost < 0 || cost > 0xff ||
      target_shape < 0 || target_shape > 0xff || effect_shape < 0 ||
      effect_shape > 0xff) {
    return false;
  }
  const auto index = static_cast<std::size_t>(effect_id);
  battle_effect_relations_[index] = static_cast<std::uint8_t>(relation);
  battle_effect_costs_[index] = static_cast<std::uint8_t>(cost);
  battle_effect_target_shapes_[index] = static_cast<std::uint8_t>(target_shape);
  battle_effect_effect_shapes_[index] = static_cast<std::uint8_t>(effect_shape);
  battle_effect_definition_loaded_[index] = true;
  return true;
}

bool StoryRuntime::load_combat_data(const std::uint8_t* data, std::size_t size,
                                    std::string* error) {
  const auto read_u16 = [data, size](std::size_t offset) -> std::uint16_t {
    if (offset + 2 > size) return 0;
    return static_cast<std::uint16_t>(data[offset]) |
           (static_cast<std::uint16_t>(data[offset + 1]) << 8);
  };
  constexpr std::size_t kHeaderSize = 8;
  const auto scenario_size = kBattleActorCount * kCombatRecordSize;
  const auto expected = kHeaderSize + kCombatScenarioCount * scenario_size;
  static constexpr std::array<std::uint8_t, 4> kMagic{{'C', 'C', 'C', 'D'}};
  if (data == nullptr || size != expected ||
      std::memcmp(data, kMagic.data(), kMagic.size()) != 0 ||
      read_u16(4) != 1 || read_u16(6) != kCombatScenarioCount) {
    if (error != nullptr) error->clear();
    combat_data_loaded_ = false;
    combat_data_.clear();
    return false;
  }
  combat_data_.assign(data, data + size);
  combat_data_loaded_ = true;
  if (scene_ready_ && scene_mode_ == 3) rebuild_battle_actors();
  return true;
}

void StoryRuntime::set_combat_scenario(std::int32_t scenario) noexcept {
  combat_scenario_ = scenario >= 0 &&
                             scenario < static_cast<std::int32_t>(kCombatScenarioCount)
                         ? scenario
                         : -1;
  // The native scenario object installs both the combat record and its
  // artwork slot before 0x418C00 starts the continuation. PMAP, terrain and
  // palette selectors are scenario-indexed for all 58 campaign battles, so a
  // continuation outside slot zero must not keep the preceding battle's map.
  if (combat_scenario_ >= 0) {
    pmap_resource_ = combat_scenario_;
    map_resource_ = combat_scenario_;
    palette_resource_ = combat_scenario_;
  }
  battle_turn_limit_ =
      combat_scenario_ >= 0
          ? kBattleTurnLimits[static_cast<std::size_t>(combat_scenario_)]
          : 0;
  if (scene_ready_ && scene_mode_ == 3) rebuild_battle_actors();
}

void StoryRuntime::set_environment_behavior(
    bool keep_dialogue_open, std::int32_t message_speed,
    std::int32_t movement_speed) noexcept {
  keep_dialogue_open_ = keep_dialogue_open;
  message_speed_ = std::clamp(message_speed, 0, 2);
  movement_speed_ = std::clamp(movement_speed, 0, 2);
}

void StoryRuntime::set_client_size(std::int32_t width,
                                   std::int32_t height) noexcept {
  const auto bounded_width = std::max(kClientWidth, width);
  const auto bounded_height = std::max(kClientHeight, height);
  const auto view_width = bounded_width - kBattleViewportRightInset;
  const auto view_height = bounded_height - kBattleViewportTop;
  if (view_width == battle_view_width_ && view_height == battle_view_height_ &&
      bounded_width == client_width_ && bounded_height == client_height_) {
    return;
  }
  client_width_ = bounded_width;
  client_height_ = bounded_height;
  battle_view_width_ = view_width;
  battle_view_height_ = view_height;
  // 0x47BF83 resizes the parent surface and then commits the clamped camera
  // through 0x454B7E. Hover state outside the resized map viewport is stale.
  battle_camera_x_ = std::clamp(
      battle_camera_x_, 0,
      std::max(0, static_cast<std::int32_t>(battle_width_) * 0x30 -
                      battle_view_width_));
  battle_camera_y_ = std::clamp(
      battle_camera_y_, 0,
      std::max(0, static_cast<std::int32_t>(battle_height_) * 0x30 -
                      battle_view_height_));
  if (pointer_x_ < 0 || pointer_x_ >= battle_view_width_ ||
      pointer_y_ < kBattleViewportTop ||
      pointer_y_ >= kBattleViewportTop + battle_view_height_) {
    battle_hover_x_ = -1;
    battle_hover_y_ = -1;
    battle_hover_slot_ = -1;
  }
}

void StoryRuntime::set_screen_metrics(std::int32_t width,
                                      std::int32_t height,
                                      std::int32_t client_origin_x,
                                      std::int32_t client_origin_y) noexcept {
  screen_width_ = std::max(1, width);
  screen_height_ = std::max(1, height);
  screen_client_origin_x_ = client_origin_x;
  screen_client_origin_y_ = client_origin_y;
}

void StoryRuntime::set_screen_pointer(std::int32_t x,
                                      std::int32_t y) noexcept {
  pointer_screen_x_ = x;
  pointer_screen_y_ = y;
}

void StoryRuntime::set_battle_map(std::uint16_t width,
                                  std::uint16_t height) noexcept {
  battle_width_ = width;
  battle_height_ = height;
  battle_terrain_overlays_.fill({});
  battle_occupancy_.assign(static_cast<std::size_t>(width) * height, 0xff);
  if (scene_ready_ && scene_mode_ == 3) rebuild_battle_actors();
}

bool StoryRuntime::load_pmap(const std::uint8_t* data,
                             std::size_t size) noexcept {
  if (data == nullptr || size < 0x10) return false;
  const auto read_word = [data](std::size_t offset) noexcept {
    return static_cast<std::uint16_t>(data[offset]) |
           static_cast<std::uint16_t>(data[offset + 1] << 8);
  };
  // 0x426BB6 reads the resident PMAP dimensions from the same offsets used by
  // 0x4270D3. The first word is the mutable PMAP selector and is not a size.
  const auto width = read_word(2);
  const auto height = read_word(4);
  const auto layers = read_word(6);
  if (width == 0 || height == 0 || layers == 0) return false;
  const auto cells = static_cast<std::size_t>(width) * height * layers;
  if (cells > (std::numeric_limits<std::size_t>::max() - 0x10u) / 2u ||
      size != 0x10u + cells * 2u) {
    return false;
  }
  pmap_.assign(data, data + size);
  pmap_width_ = width;
  pmap_height_ = height;
  pmap_layer_count_ = layers;
  return true;
}

bool StoryRuntime::load_battle_terrain(const std::uint8_t* data, std::size_t size,
                                       std::uint16_t width,
                                       std::uint16_t height) noexcept {
  if (data == nullptr || width == 0 || height == 0 ||
      size != static_cast<std::size_t>(width) * height) return false;
  battle_terrain_.assign(data, data + size);
  battle_terrain_overlays_.fill({});
  battle_width_ = width;
  battle_height_ = height;
  if (scene_ready_ && scene_mode_ == 3) rebuild_battle_actors();
  return true;
}

std::uint16_t StoryRuntime::resource_for_battle_actor(
    const std::array<std::uint8_t, 0x48>& character,
    std::uint8_t render_mode) const noexcept {
  // 0x406A75 character-specific UNIT_MOV override, followed by the native
  // class bank table and the 0x43FC48 UNIT_SPC selector. These tables are
  // recovered data, not a browser-side resource heuristic.
  static constexpr std::array<std::uint8_t, 0x35> kMovementBankByClass{{
      5, 5, 5, 0, 1, 2, 6, 7, 8, 3, 4, 5, 9, 10, 11, 0x12, 0x13,
      0x14, 0x0c, 0x0d, 0x0e, 0x0f, 0x10, 0x11, 0x15, 0x16, 0x17,
      0x18, 0x19, 0x1a, 0x1b, 0x1c, 0x1d, 0x17, 0x17, 0x17, 0x0e,
      0x0e, 0x0e, 0x21, 0x22, 0x20, 0x1f, 0x1e, 0x17, 0x17, 0x27,
      0x23, 0x24, 0x25, 0x26, 0x44, 0x45}};
  const auto unit = static_cast<std::uint16_t>(
      (static_cast<std::uint16_t>(character[0]) |
       (static_cast<std::uint16_t>(character[1]) << 8)) & 0x0fffu);
  const auto class_id = static_cast<std::uint8_t>(character[0x2b]);
  const auto variant = static_cast<std::uint8_t>(class_id % 3);
  std::uint8_t base = 0xff;
  switch (unit) {
    case 0x00: base = static_cast<std::uint8_t>(0x28 + variant); break;
    case 0x01: base = static_cast<std::uint8_t>(0x2b + variant); break;
    case 0x02: base = static_cast<std::uint8_t>(0x2e + variant); break;
    case 0x03: base = variant == 0 ? 0x39 : 0x4d; break;
    case 0x0f: base = static_cast<std::uint8_t>(0x49 + variant); break;
    case 0x10: base = static_cast<std::uint8_t>(0x46 + variant); break;
    case 0x11: base = static_cast<std::uint8_t>(0x31 + variant); break;
    case 0x13: base = static_cast<std::uint8_t>(0x34 + variant); break;
    case 0x20: base = variant == 0 ? 0x4c : 0x37; break;
    case 0x21: base = variant == 0 ? 0x3a : 0x25; break;
    case 0x22: base = 0x3b; break;
    case 0x23: case 0xaa: case 0xab: case 0xac: case 0xad: base = 0x38; break;
    case 0x48: base = 0x4f; break;
    case 0x4c: base = 0x3c; break;
    case 0x4d: base = 0x3f; break;
    case 0x51: base = 0x41; break;
    case 99: case 100: base = 0x3c; break;
    case 0x65: base = 0x43; break;
    case 0x77: base = 0x42; break;
    case 0x95: base = 0x44; break;
    case 0xa2: case 0xa9: base = 0x52; break;
    case 0xa3: base = 0x50; break;
    case 0xa4: base = 0x51; break;
    case 0xa5: base = 0x40; break;
    case 0xa6: case 0xa7: case 0xa8: base = 0x3d; break;
    default: break;
  }
  if (base == 0xff) {
    base = class_id < kMovementBankByClass.size()
               ? kMovementBankByClass[class_id]
               : 0x45;
  }
  if (base < 0x22) {
    return static_cast<std::uint16_t>(base * 3 + std::min<std::uint8_t>(render_mode, 2));
  }
  return static_cast<std::uint16_t>((base + 68) & 0xff);
}

void StoryRuntime::apply_class_level(
    std::array<std::uint8_t, 0x48>* character, std::uint16_t unit_id,
    std::uint8_t class_value, std::uint8_t level) noexcept {
  if (character == nullptr || !battle_data_loaded_) return;
  auto& bytes = *character;
  auto selected = class_value;
  if (unit_id > 0xad) {
    // 0x409560(0x4B0770) is the runtime presentation mode. The current clean
    // new-game state has mode zero; the branch is retained for save loading.
    selected = 0;
  }
  if (selected == 1 && bytes[0x2b] < 0x27 && level > 0x0e) {
    ++bytes[0x2b];
  } else if (selected == 2 && bytes[0x2b] < 0x27) {
    if (level < 0x1e) {
      if (level > 0x0e) ++bytes[0x2b];
    } else {
      bytes[0x2b] = static_cast<std::uint8_t>(bytes[0x2b] + 2);
    }
  }
  bytes[0x2c] = level;
  const auto growth_rank = [](std::uint8_t base) -> std::uint32_t {
    return base < 25 ? 1 : base < 35 ? 2 : base < 45 ? 3 : 4;
  };
  const auto class_growth = [this, &bytes, &growth_rank](std::uint32_t attribute) {
    const auto row = static_cast<std::size_t>(bytes[0x2b]) * 0x1b;
    auto value = static_cast<std::uint32_t>(class_growth_[row / 0x1b][2 + attribute]);
    if (attribute < 5) {
      value = (value + growth_rank(bytes[0x21 + attribute])) >> 1;
    }
    return value;
  };
  const auto class_id = static_cast<std::uint32_t>(bytes[0x2b]);
  std::uint32_t remaining = bytes[0x2c] > 0 ? bytes[0x2c] - 1u : 0u;
  for (std::uint32_t attribute = 0; attribute < 7; ++attribute) {
    const auto current_class_growth = class_growth(attribute);
    std::uint32_t total = 0;
    if (class_id < 0x27) {
      const auto series = class_id % 3;
      const auto previous_row =
          static_cast<std::size_t>(class_id - 1) * 0x1b;
      const auto previous_growth = [this, &previous_row, attribute, &bytes]() {
        auto value = static_cast<std::uint32_t>(
            class_growth_[previous_row / 0x1b][2 + attribute]);
        if (attribute < 5) {
          value = (value + (bytes[0x21 + attribute] < 25   ? 1
                            : bytes[0x21 + attribute] < 35 ? 2
                            : bytes[0x21 + attribute] < 45 ? 3
                                                            : 4)) >> 1;
        }
        return value;
      };
      auto local_remaining = remaining;
      if (series == 2 && bytes[0x2c] > 0x1d) {
        total += previous_growth() * 0xf;
        local_remaining = local_remaining > 0xf ? local_remaining - 0xf : 0;
      }
      if (series != 0 && local_remaining + 1 > 0xe) {
        total += previous_growth() * 0xf;
        local_remaining = local_remaining > 0xf ? local_remaining - 0xf : 0;
      }
      total += local_remaining * current_class_growth;
    } else {
      total = remaining * current_class_growth;
    }
    const auto limit = attribute < 5 ? 255u : attribute == 5 ? 500u : 250u;
    if (attribute < 5) {
      bytes[0x15 + attribute] = static_cast<std::uint8_t>(
          std::min<std::uint32_t>(limit, bytes[0x15 + attribute] + total));
    } else if (attribute == 5) {
      const auto current = static_cast<std::uint32_t>(bytes[0x1c]) |
                           (static_cast<std::uint32_t>(bytes[0x1d]) << 8) |
                           (static_cast<std::uint32_t>(bytes[0x1e]) << 16) |
                           (static_cast<std::uint32_t>(bytes[0x1f]) << 24);
      const auto value = std::min<std::uint32_t>(limit, current + total);
      for (std::size_t index = 0; index < 4; ++index) {
        bytes[0x1c + index] = static_cast<std::uint8_t>(value >> (index * 8));
      }
    } else {
      bytes[0x20] = static_cast<std::uint8_t>(
          std::min<std::uint32_t>(limit, bytes[0x20] + total));
    }
  }
}

void StoryRuntime::rebuild_battle_actors() noexcept {
  battle_ai_active_ = false;
  battle_ai_friendly_ = false;
  battle_ai_initial_pass_ = false;
  battle_ai_slot_ = -1;
  battle_ai_order_.clear();
  battle_ai_order_offset_ = 0;
  battle_round_ = 1;
  scenario_opening_active_ = false;
  scenario_opening_stage_ = 0;
  for (std::size_t slot = 0; slot < battle_actors_.size(); ++slot) {
    auto& actor = battle_actors_[slot];
    actor = {};
    actor.slot = static_cast<std::uint16_t>(slot);
    actor.bytes[4] = static_cast<std::uint8_t>(slot);
    actor.bytes[6] = 0xff;
    actor.bytes[7] = 0xff;
    actor.bytes[8] = 0xff;
  }
  if (battle_width_ == 0 || battle_height_ == 0) return;
  battle_occupancy_.assign(
      static_cast<std::size_t>(battle_width_) * battle_height_, 0xff);
  if (!battle_data_loaded_) return;
  characters_ = character_sources_;
  const auto read_u16 = [](const std::array<std::uint8_t, 0x40>& bytes,
                           std::size_t offset) -> std::uint16_t {
    return static_cast<std::uint16_t>(bytes[offset]) |
           (static_cast<std::uint16_t>(bytes[offset + 1]) << 8);
  };
  const auto read_u32 = [](const std::array<std::uint8_t, 0x40>& bytes,
                           std::size_t offset) -> std::uint32_t {
    return static_cast<std::uint32_t>(bytes[offset]) |
           (static_cast<std::uint32_t>(bytes[offset + 1]) << 8) |
           (static_cast<std::uint32_t>(bytes[offset + 2]) << 16) |
           (static_cast<std::uint32_t>(bytes[offset + 3]) << 24);
  };
  const auto char_ptr = [this](std::uint16_t unit) -> std::array<std::uint8_t, 0x48>* {
    return &characters_[static_cast<std::size_t>(unit & 0x1ff)];
  };
  const auto item_category = [this](std::uint8_t item) -> std::uint8_t {
    return equipment_items_[item & 0xff][1];
  };
  const auto item_slot_class = [&item_category](std::uint8_t item) -> std::uint8_t {
    const auto category = item_category(item);
    return category < 0x0e ? 0 : category < 0x12 ? 1 : category < 0x3f ? 2 : 3;
  };
  const auto equipment_attribute = [this](std::uint8_t item,
                                          std::uint8_t stored_level) -> std::uint32_t {
    const auto& row = equipment_items_[item & 0xff];
    const auto base = static_cast<std::uint32_t>(row[4] | (row[5] << 8));
    const auto growth = static_cast<std::uint32_t>(row[6] | (row[7] << 8));
    return row[1] >= 18
               ? base
               : std::min<std::uint32_t>(
                     255, base + std::max<int>(0, static_cast<int>(stored_level) - 1) * growth);
  };
  const auto primary_attribute = [](std::uint8_t category) -> std::uint8_t {
    if (category < 10 || category == 24) return 0;
    if (category < 14 || category == 25) return 2;
    if (category < 18 || category == 26) return 1;
    switch (category) {
      case 27: return 3; case 28: return 4; case 29: return 5;
      case 30: return 6; case 31: return 8; case 32: return 7;
      default: return 0xff;
    }
  };
  const auto equipment_total = [this, &equipment_attribute, &primary_attribute](
                                   const std::array<std::uint8_t, 0x48>& character,
                                   std::uint8_t attribute) -> std::uint32_t {
    std::uint32_t total = 0;
    for (std::size_t slot = 0; slot < 3; ++slot) {
      const auto item = character[0x2e + slot * 3];
      if (item == 0xff) continue;
      const auto& row = equipment_items_[item & 0xff];
      const auto category = row[1];
      if (primary_attribute(category) == attribute) {
        total += slot == 2 ? static_cast<std::uint32_t>(row[4] | (row[5] << 8))
                           : equipment_attribute(item, character[0x2f + slot * 3]);
      }
      static constexpr std::array<std::uint8_t, 9> kSecondary{{
          0, 2, 1, 3, 4, 5, 6, 8, 7}};
      const auto effect = row[2];
      if (slot < 2 && category < 18 && (category & 1) != 0 &&
          effect >= 0x18 && effect <= 0x20 &&
          kSecondary[effect - 0x18] == attribute) {
        total += row[3];
      }
    }
    return total & 0xff;
  };
  const auto maximum_hp = [this, &equipment_total](
                              const std::array<std::uint8_t, 0x48>& character) {
    const auto base = static_cast<std::uint32_t>(character[0x1c]) |
                      (static_cast<std::uint32_t>(character[0x1d]) << 8) |
                      (static_cast<std::uint32_t>(character[0x1e]) << 16) |
                      (static_cast<std::uint32_t>(character[0x1f]) << 24);
    return std::min<std::uint32_t>(500, base + equipment_total(character, 5));
  };
  const auto maximum_mp = [this, &equipment_total](
                              const std::array<std::uint8_t, 0x48>& character) {
    return std::min<std::uint32_t>(
        250, character[0x20] + equipment_total(character, 6));
  };
  const auto movement_type = [](std::uint8_t class_id) -> std::uint8_t {
    return class_id < 0x27 ? static_cast<std::uint8_t>(class_id / 3)
                           : class_id < 0x35
                                 ? static_cast<std::uint8_t>(class_id - 0x1a)
                                 : 0x1b;
  };
  const auto placement_compatible = [this](std::uint8_t x, std::uint8_t y) {
    return x < battle_width_ && y < battle_height_ &&
           battle_occupancy_[static_cast<std::size_t>(y) * battle_width_ + x] == 0xff;
  };
  const auto advance = [this](std::uint8_t x, std::uint8_t y,
                              std::uint8_t direction) {
    static constexpr std::array<std::array<int, 2>, 8> kDirections{{
        {{0, -1}}, {{1, 0}}, {{0, 1}}, {{-1, 0}},
        {{1, -1}}, {{1, 1}}, {{-1, 1}}, {{-1, -1}}}};
    const auto delta = kDirections[direction & 7];
    const auto next_x = static_cast<std::uint8_t>(x + delta[0]);
    const auto next_y = static_cast<std::uint8_t>(y + delta[1]);
    return std::pair<std::uint8_t, std::uint8_t>{
        next_x < battle_width_ && next_y < battle_height_ ? next_x : 0xff,
        next_y < battle_height_ && next_x < battle_width_ ? next_y : 0xff};
  };
  const auto find_placement = [this, &placement_compatible, &advance](
                                  std::uint8_t source_x, std::uint8_t source_y) {
    std::uint8_t cursor_x = source_x;
    std::uint8_t cursor_y = source_y;
    for (std::uint8_t direction = 0; direction < 4; ++direction) {
      if (cursor_x == 0xff) {
        const auto next = advance(cursor_x, cursor_y, direction);
        cursor_x = next.first; cursor_y = next.second;
        continue;
      }
      if (placement_compatible(cursor_x, cursor_y)) {
        return std::pair<std::uint8_t, std::uint8_t>{cursor_x, cursor_y};
      }
      bool found = false;
      for (std::uint8_t neighbour_direction = 0; neighbour_direction < 4;
           ++neighbour_direction) {
        const auto next = advance(cursor_x, cursor_y, neighbour_direction);
        if (next.first != 0xff && placement_compatible(next.first, next.second)) {
          cursor_x = next.first; cursor_y = next.second; found = true; break;
        }
      }
      if (found) return std::pair<std::uint8_t, std::uint8_t>{cursor_x, cursor_y};
      const auto next = advance(cursor_x, cursor_y, direction);
      cursor_x = next.first; cursor_y = next.second;
    }
    std::uint32_t best_distance = 0xffffffffu;
    std::uint8_t best_x = 0xff, best_y = 0xff;
    for (std::uint16_t y = 0; y < battle_height_; ++y) {
      for (std::uint16_t x = 0; x < battle_width_; ++x) {
        if (!placement_compatible(static_cast<std::uint8_t>(x),
                                  static_cast<std::uint8_t>(y))) continue;
        const auto distance = static_cast<std::uint32_t>(
            std::abs(static_cast<int>(source_x) - x) +
            std::abs(static_cast<int>(source_y) - y));
        if (distance < best_distance) {
          best_distance = distance;
          best_x = static_cast<std::uint8_t>(x);
          best_y = static_cast<std::uint8_t>(y);
        }
      }
    }
    return std::pair<std::uint8_t, std::uint8_t>{best_x, best_y};
  };
  const auto write_occupancy = [this](StoryBattleActorState* actor,
                                      std::uint8_t value) {
    if (actor == nullptr || actor->bytes[6] >= battle_width_ ||
        actor->bytes[7] >= battle_height_) return;
    if (value > 0x72 || (value != 0xff && actor->bytes[0x0c] == 3)) value = 0xff;
    battle_occupancy_[static_cast<std::size_t>(actor->bytes[7]) * battle_width_ +
                      actor->bytes[6]] = value;
  };
  const auto place_actor = [this, &find_placement, &write_occupancy](
                               StoryBattleActorState* actor, std::uint8_t x,
                               std::uint8_t y, bool presentation, bool skip) {
    if (skip) return;
    if (actor->bytes[0x0c] == 1) {
      actor->bytes[0x0c] = 2;
      if (presentation) actor->bytes[0x0d] |= 8;
      else actor->bytes[0x0d] &= static_cast<std::uint8_t>(~8);
      const auto position = find_placement(x, y);
      x = position.first; y = position.second;
    } else if (actor->bytes[0x0c] == 2) {
      write_occupancy(actor, 0xff);
    }
    actor->bytes[6] = x;
    actor->bytes[7] = y;
    write_occupancy(actor, actor->bytes[4]);
  };
  const auto combat_snapshot = [this](std::uint8_t slot)
      -> const std::uint8_t* {
    if (!combat_data_loaded_ || combat_scenario_ < 0) return nullptr;
    const auto scenario_size = kBattleActorCount * kCombatRecordSize;
    const auto offset = 8 + static_cast<std::size_t>(combat_scenario_) *
                                scenario_size + static_cast<std::size_t>(slot) *
                                kCombatRecordSize;
    if (offset + kCombatRecordSize > combat_data_.size() ||
        combat_data_[offset + 1] == 0) {
      return nullptr;
    }
    return combat_data_.data() + offset;
  };
  const auto read_combat_u16 = [](const std::uint8_t* bytes,
                                  std::size_t offset) {
    return static_cast<std::uint16_t>(bytes[offset]) |
           (static_cast<std::uint16_t>(bytes[offset + 1]) << 8);
  };
  const auto sync_actor = [this, &maximum_hp, &maximum_mp, &combat_snapshot,
                           &read_combat_u16](
                              StoryBattleActorState* actor) {
    actor->unit_id = static_cast<std::uint16_t>(actor->bytes[0]) |
                     (static_cast<std::uint16_t>(actor->bytes[1]) << 8);
    actor->status_class = actor->bytes[0x0c];
    actor->render_mode = actor->bytes[5];
    actor->x = actor->bytes[6]; actor->y = actor->bytes[7];
    actor->flags = actor->bytes[0x0d];
    actor->direction = actor->bytes[0x0f];
    actor->action_mode = actor->bytes[0x0e];
    const auto& character = characters_[actor->unit_id & 0x1ff];
    actor->class_id = character[0x2b];
    actor->level = character[0x2c];
    actor->equipment = {{character[0x2e], character[0x31], character[0x34]}};
    actor->resource = resource_for_battle_actor(character, actor->render_mode);
    actor->hp = static_cast<std::uint32_t>(actor->bytes[0x10]) |
                (static_cast<std::uint32_t>(actor->bytes[0x11]) << 8) |
                (static_cast<std::uint32_t>(actor->bytes[0x12]) << 16) |
                (static_cast<std::uint32_t>(actor->bytes[0x13]) << 24);
    actor->mp = static_cast<std::uint32_t>(actor->bytes[0x14]) |
                (static_cast<std::uint32_t>(actor->bytes[0x15]) << 8) |
                (static_cast<std::uint32_t>(actor->bytes[0x16]) << 16) |
                (static_cast<std::uint32_t>(actor->bytes[0x17]) << 24);
    actor->max_hp = maximum_hp(character);
    actor->max_mp = maximum_mp(character);
    actor->status_flags = actor->bytes[0x1e];
    if (const auto* combat = combat_snapshot(actor->bytes[4]); combat != nullptr) {
      actor->attack = read_combat_u16(combat, 6);
      actor->defense = read_combat_u16(combat, 8);
      actor->agility = read_combat_u16(combat, 10);
      actor->luck = read_combat_u16(combat, 12);
      actor->spirit = read_combat_u16(combat, 14);
    } else {
      actor->attack = character[0x15];
      actor->defense = character[0x16];
      actor->agility = character[0x17];
      actor->luck = character[0x18];
      actor->spirit = character[0x19];
    }
  };
  const auto write_triplet = [](std::array<std::uint8_t, 0x48>* character,
                                std::uint8_t slot, std::uint8_t item,
                                std::uint8_t level, std::uint8_t third) {
    const auto offset = 0x2e + slot * 3;
    (*character)[offset] = item;
    (*character)[offset + 1] = level;
    (*character)[offset + 2] = third;
  };
  const auto class_growth_value = [this](const std::array<std::uint8_t, 0x48>& character,
                                         std::uint8_t category) {
    return class_growth_[character[0x2b] % class_growth_.size()][9 + (category & 0x1f)];
  };
  const auto eligible = [&item_category, &item_slot_class, &movement_type,
                         &class_growth_value](
                            const std::array<std::uint8_t, 0x48>& character,
                            std::uint8_t item_index,
                            const std::array<std::uint8_t, 8>& item) {
    if (item_index == 0xff) return true;
    const auto slot = item_slot_class(item_index);
    if (slot == 3) return false;
    if (slot == 2) {
      return item[6] == 0xff || movement_type(character[0x2b]) == item[6];
    }
    return class_growth_value(character, item_category(item_index)) != 0;
  };
  const auto auto_equip = [&write_triplet, &class_growth_value](
                               std::array<std::uint8_t, 0x48>* character,
                               std::uint8_t slot) {
    if (character == nullptr || slot > 1) return;
    const auto level = (*character)[0x2c];
    const auto rank = level / 0x0c < 3 ? level / 0x0c : 2;
    const auto tier = level < 0x24 ? ((level % 0x0c >> 2) + 1) : 3;
    const auto first = slot == 0 ? 0 : 0x0e;
    const auto end = slot == 0 ? 0x0e : 0x12;
    for (std::uint8_t index = first; index < end; ++index) {
      if (class_growth_value(*character, index) == 0) continue;
      const auto item = slot == 0
                            ? rank + (index / 2) * 3
                            : 0x26 + rank + ((index - 0x0e) / 2) * 3;
      write_triplet(character, slot, static_cast<std::uint8_t>(item),
                    static_cast<std::uint8_t>(tier), tier < 3 ? 0 : 0xff);
      return;
    }
  };
  const auto write_equipment = [this, &char_ptr, &item_category,
                                &item_slot_class, &eligible, &auto_equip,
                                &write_triplet](StoryBattleActorState* actor,
                                                std::uint8_t slot,
                                                std::uint32_t input_item,
                                                std::uint8_t parameter) {
    if (input_item == 0xff || input_item > 0x67 || slot > 2 ||
        actor->bytes[0x0c] == 0 || actor->unit_id == 0xffff) return;
    auto* character = char_ptr(actor->unit_id);
    if (input_item == 0) {
      auto_equip(character, slot);
      return;
    }
    if (input_item == 1) {
      write_triplet(character, slot, 0xff, 0xff, 0xff);
      return;
    }
    static constexpr std::array<int, 3> kOffsets{{-2, 0x24, 0x33}};
    const auto item_index = static_cast<std::uint16_t>(
        static_cast<std::int32_t>(input_item) + kOffsets[slot]);
    if (item_index >= equipment_items_.size()) return;
    const auto& item = equipment_items_[item_index];
    if (item_slot_class(static_cast<std::uint8_t>(item_index)) != slot ||
        !eligible(*character, static_cast<std::uint8_t>(item_index), item)) return;
    const auto dual = item_slot_class(static_cast<std::uint8_t>(item_index)) < 2 &&
                      (item_category(static_cast<std::uint8_t>(item_index)) & 1) != 0;
    const auto required = dual ? 9 : 3;
    auto stored = parameter;
    if (stored == 0) {
      const auto level = (*character)[0x2c];
      if (dual) stored = std::min<std::uint8_t>(9, (level >> 2) + 1);
      else stored = level < 0x24 ? ((level % 0x0c >> 2) + 1) : 3;
    } else if (stored != 0xff && stored > required) {
      stored = static_cast<std::uint8_t>(required);
    }
    const auto below = stored < required;
    if (slot == 2) stored = 0xff;
    write_triplet(character, slot, static_cast<std::uint8_t>(item_index),
                  stored, below ? 0 : 0xff);
  };

  std::uint8_t primary_counter = 0;
  std::uint8_t auxiliary_counter = 0x0f;
  std::uint8_t enemy_counter = 0x23;
  for (const auto& record : scenario_records_) {
    const auto unit_id = static_cast<std::uint16_t>(read_setup_u32(record, 0) & 0xffffu);
    if (unit_id == 0xffff) continue;
    const auto flags = read_setup_u32(record, 8);
    const auto selection = static_cast<std::uint8_t>(flags & 3u);
    const auto slot = selection == 0 ? primary_counter
                                      : selection == 2 ? auxiliary_counter
                                                       : enemy_counter;
    if (slot >= battle_actors_.size()) continue;
    auto& actor = battle_actors_[slot];
    actor = {};
    actor.slot = slot;
    actor.unit_id = unit_id;
    actor.selection = selection;
    actor.bytes[0] = static_cast<std::uint8_t>(unit_id);
    actor.bytes[1] = static_cast<std::uint8_t>(unit_id >> 8);
    actor.bytes[4] = slot;
    actor.bytes[5] = static_cast<std::uint8_t>(
        ((flags & 1u) != 0 ? 2u : 0u) | ((flags & 2u) != 0 ? 1u : 0u));
    const auto direction = (flags & 8u) != 0 ? 1 : (flags & 0x10u) != 0 ? 3
                           : (flags & 0x20u) != 0 ? 0 : 2;
    actor.bytes[0x0f] = static_cast<std::uint8_t>(direction);
    actor.bytes[0x0c] = 1;
    actor.bytes[6] = 0xff;
    actor.bytes[7] = 0xff;
    actor.bytes[8] = 0xff;
    for (std::size_t offset = 0x18; offset <= 0x1d; ++offset) actor.bytes[offset] = 3;
    actor.bytes[0x1e] = 0;
    // 0x418CB0's +0x20 dword starts visible for a freshly created actor.
    actor.bytes[0x20] = 1;
    place_actor(&actor, record.bytes[4], record.bytes[5], (flags & 8u) != 0,
                (flags & 4u) != 0);
    auto* character = char_ptr(unit_id);
    // 0x45B700 derives +0x0E when the setup record is copied into the battle
    // actor table. Friendly slots become native action mode 7 only when the
    // character status byte is still zero; enemy slots remain mode 3.
    actor.bytes[0x0e] = slot < 0x23 && (*character)[0x2a] == 0 ? 7 : 3;
    const auto initial_hp = maximum_hp(*character);
    const auto initial_mp = maximum_mp(*character);
    for (std::size_t index = 0; index < 4; ++index) {
      actor.bytes[0x10 + index] = static_cast<std::uint8_t>(initial_hp >> (index * 8));
      actor.bytes[0x14 + index] = static_cast<std::uint8_t>(initial_mp >> (index * 8));
    }
    if ((*character)[0x2a] == 0) {
      (*character)[0x27] = static_cast<std::uint8_t>(
          std::min<unsigned>(0xff, (*character)[0x27] + 1));
    } else {
      (*character)[0x27] = 0; (*character)[0x28] = 0; (*character)[0x29] = 0;
    }
    if (selection == 0) {
      sync_actor(&actor);
      ++primary_counter;
      continue;
    }
    apply_class_level(character, unit_id, record.bytes[0x10], record.bytes[0x11]);
    write_equipment(&actor, 0, read_setup_u32(record, 0x14), record.bytes[0x20]);
    write_equipment(&actor, 1, read_setup_u32(record, 0x18), record.bytes[0x21]);
    write_equipment(&actor, 2, read_setup_u32(record, 0x1c), 0xff);
    const auto hp = maximum_hp(*character);
    const auto mp = maximum_mp(*character);
    for (std::size_t index = 0; index < 4; ++index) {
      actor.bytes[0x10 + index] = static_cast<std::uint8_t>(hp >> (index * 8));
      actor.bytes[0x14 + index] = static_cast<std::uint8_t>(mp >> (index * 8));
    }
    sync_actor(&actor);
    if (selection == 2) ++auxiliary_counter;
    else ++enemy_counter;
  }
  initialize_battle_camera();
}

void StoryRuntime::reset_battle_interaction() noexcept {
  battle_move_cells_.clear();
  battle_move_costs_.clear();
  battle_attack_cells_.clear();
  battle_path_.clear();
  battle_path_offset_ = 0;
  battle_step_frame_ = 0;
  battle_hover_slot_ = -1;
  battle_selected_slot_ = -1;
  battle_phase_ = 0;
  battle_actor_draw_x_ = 0;
  battle_actor_draw_y_ = 0;
  battle_actor_frame_ = 0;
  battle_next_tick_ms_ = 0;
  battle_action_menu_visible_ = false;
  battle_action_menu_x_ = 0;
  battle_action_menu_y_ = 0;
  battle_action_menu_hovered_ = -1;
  battle_action_menu_pressed_ = -1;
  battle_strategy_menu_visible_ = false;
  battle_strategy_menu_commands_.clear();
  battle_strategy_menu_selected_row_ = -1;
  battle_strategy_menu_hovered_row_ = -1;
  battle_strategy_menu_pressed_row_ = -1;
  battle_strategy_menu_scroll_row_ = 0;
  battle_strategy_menu_cancel_hovered_ = false;
  battle_strategy_menu_cancel_pressed_ = false;
  battle_item_menu_visible_ = false;
  battle_item_menu_items_.clear();
  battle_item_menu_selected_row_ = -1;
  battle_item_menu_hovered_row_ = -1;
  battle_item_menu_pressed_row_ = -1;
  battle_item_menu_scroll_row_ = 0;
  battle_item_menu_cancel_hovered_ = false;
  battle_item_menu_cancel_pressed_ = false;
  battle_item_menu_target_active_ = false;
  battle_item_menu_selected_item_ = -1;
  battle_item_menu_target_cells_.clear();
  battle_strategy_detail_visible_ = false;
  battle_strategy_detail_effect_id_ = -1;
  battle_strategy_detail_confirm_hovered_ = false;
  battle_strategy_detail_confirm_pressed_ = false;
  battle_strategy_detail_x_ = 0;
  battle_strategy_detail_y_ = 0;
  battle_strategy_target_active_ = false;
  battle_strategy_target_effect_id_ = -1;
  battle_strategy_target_relation_ = 0;
  battle_strategy_target_shape_ = 0;
  battle_strategy_target_cells_.clear();
  battle_attack_root_slot_ = -1;
  battle_attack_attacker_slot_ = -1;
  battle_attack_target_slot_ = -1;
  battle_attack_damage_ = 0;
  battle_attack_mp_damage_ = 0;
  battle_attack_critical_ = false;
  battle_attack_iteration_ = 0;
  battle_attack_counter_depth_ = 0;
  battle_attack_result_visible_ = false;
  battle_attack_result_ms_ = 0;
  battle_attack_result_hold_ms_ = 0;
  battle_attack_frames_.clear();
  battle_attack_frame_offset_ = 0;
  battle_attack_sound_id_ = -1;
  battle_terrain_sound_id_ = -1;
  battle_removal_slot_ = -1;
  battle_removal_mode_ = 0;
  battle_removal_frames_.clear();
  battle_removal_frame_offset_ = 0;
  battle_removal_sound_id_ = -1;
  battle_camera_steps_.clear();
  battle_camera_step_offset_ = 0;
  battle_camera_motion_active_ = false;
}

void StoryRuntime::initialize_battle_camera() noexcept {
  battle_camera_x_ = 0;
  battle_camera_y_ = 0;
  const auto scan = [this](std::size_t start, std::size_t end) -> std::pair<int, int> {
    for (std::size_t slot = start; slot < end && slot < battle_actors_.size(); ++slot) {
      const auto& actor = battle_actors_[slot];
      if (actor.status_class == 2 && actor.x < battle_width_ && actor.y < battle_height_) {
        return {actor.x, actor.y};
      }
    }
    return {-1, -1};
  };
  auto focus = scan(0, 0x0f);
  if (focus.first < 0) focus = scan(0x0f, 0x23);
  if (focus.first < 0) focus = scan(0x23, 0x73);
  if (focus.first < 0) return;
  constexpr int kTileSize = 0x30;
  const auto visible_columns = battle_view_width_ / kTileSize;
  const auto visible_rows = battle_view_height_ / kTileSize;
  const auto max_x = std::max(
      0, static_cast<int>(battle_width_) * kTileSize - battle_view_width_);
  const auto max_y = std::max(
      0, static_cast<int>(battle_height_) * kTileSize - battle_view_height_);
  battle_camera_x_ = std::clamp((focus.first - visible_columns / 2) * kTileSize,
                                0, max_x);
  battle_camera_y_ = std::clamp((focus.second - visible_rows / 2) * kTileSize,
                                0, max_y);
}

void StoryRuntime::center_battle_camera_on_side_actor() noexcept {
  // 0x44E0D9 always restores the view through 0x44C38B(..., 1) before it
  // hands control back from a side pass. With no live actor in slots 0..14,
  // that scan visits 15..0x22 before the enemy range, then 0x45503F centers
  // and clamps the selected actor. Leaving the camera on the last AI actor
  // makes the controlled party invisible at the player-command boundary.
  const auto first_live = [this](std::size_t start,
                                 std::size_t end) -> const StoryBattleActorState* {
    for (std::size_t slot = start; slot < end && slot < battle_actors_.size();
         ++slot) {
      const auto& actor = battle_actors_[slot];
      if (actor.status_class == 2 && actor.x < battle_width_ &&
          actor.y < battle_height_) {
        return &actor;
      }
    }
    return nullptr;
  };
  const StoryBattleActorState* focus = first_live(0, 0x0f);
  if (focus == nullptr) focus = first_live(0x0f, 0x23);
  if (focus == nullptr) focus = first_live(0x23, battle_actors_.size());
  if (focus == nullptr) return;
  const auto steps = battle_camera_path(focus->x, focus->y, true);
  if (!steps.empty()) {
    battle_camera_x_ = steps.back().x;
    battle_camera_y_ = steps.back().y;
  }
}

void StoryRuntime::update_battle_camera(std::uint8_t direction) noexcept {
  static constexpr std::array<std::array<int, 2>, 4> kDirections{{
      {{0, -1}}, {{1, 0}}, {{0, 1}}, {{-1, 0}}}};
  const auto delta = kDirections[direction & 3];
  constexpr int kTileSize = 0x30;
  const auto max_x = std::max(
      0, static_cast<int>(battle_width_) * kTileSize - battle_view_width_);
  const auto max_y = std::max(
      0, static_cast<int>(battle_height_) * kTileSize - battle_view_height_);
  battle_camera_x_ = std::clamp(battle_camera_x_ + delta[0] * kTileSize, 0, max_x);
  battle_camera_y_ = std::clamp(battle_camera_y_ + delta[1] * kTileSize, 0, max_y);
}

void StoryRuntime::set_battle_camera(std::int32_t x,
                                     std::int32_t y) noexcept {
  // 0x461157 writes the dragged SmallMap viewport back through 0x455DB9 and
  // 0x455DE0. Keep the same pixel units and battlefield clamps in the shared
  // controller; the SmallMap host supplies an already 6-pixel-snapped rect.
  constexpr std::int32_t kTileSize = 0x30;
  const auto max_x = std::max(
      0, static_cast<std::int32_t>(battle_width_) * kTileSize -
             battle_view_width_);
  const auto max_y = std::max(
      0, static_cast<std::int32_t>(battle_height_) * kTileSize -
             battle_view_height_);
  battle_camera_x_ = std::clamp(x, 0, max_x);
  battle_camera_y_ = std::clamp(y, 0, max_y);
  battle_camera_steps_.clear();
  battle_camera_step_offset_ = 0;
  battle_camera_motion_active_ = false;
}

std::vector<StoryBattleCameraStep> StoryRuntime::battle_camera_path(
    std::int32_t target_x, std::int32_t target_y, bool center) const noexcept {
  // 0x454F10 keeps the actor inside the viewport with the smallest possible
  // shift. 0x45503F instead centers the target and clamps the viewport to the
  // battlefield. Both call 0x454CEF, whose commit steps are at most four cells.
  constexpr std::int32_t kTileSize = 0x30;
  const auto columns = battle_view_width_ / kTileSize;
  const auto rows = battle_view_height_ / kTileSize;
  std::vector<StoryBattleCameraStep> steps;
  if (battle_width_ == 0 || battle_height_ == 0) return steps;

  const auto current_x = static_cast<std::int32_t>(battle_camera_x_) / kTileSize;
  const auto current_y = static_cast<std::int32_t>(battle_camera_y_) / kTileSize;
  std::int32_t destination_x = current_x;
  std::int32_t destination_y = current_y;
  if (center) {
    destination_x = std::max(0, target_x - columns / 2);
    destination_y = std::max(0, target_y - rows / 2);
    if (destination_x + columns > battle_width_) {
      destination_x = std::max(0, static_cast<int>(battle_width_) - columns);
    }
    if (destination_y + rows > battle_height_) {
      destination_y = std::max(0, static_cast<int>(battle_height_) - rows);
    }
  } else {
    while (target_x < destination_x) --destination_x;
    while (destination_x + columns <= target_x) ++destination_x;
    while (target_y < destination_y) --destination_y;
    while (destination_y + rows <= target_y) ++destination_y;
  }

  auto step_x = current_x;
  auto step_y = current_y;
  while (step_x != destination_x || step_y != destination_y) {
    const auto delta_x = std::abs(step_x - destination_x);
    const auto delta_y = std::abs(step_y - destination_y);
    const auto amount_x = std::min<std::int32_t>(4, delta_x / 4 + 1);
    const auto amount_y = std::min<std::int32_t>(4, delta_y / 4 + 1);
    if (step_x < destination_x) step_x = std::min(destination_x, step_x + amount_x);
    else if (step_x > destination_x) step_x = std::max(destination_x, step_x - amount_x);
    if (step_y < destination_y) step_y = std::min(destination_y, step_y + amount_y);
    else if (step_y > destination_y) step_y = std::max(destination_y, step_y - amount_y);
    steps.push_back({step_x * kTileSize, step_y * kTileSize});
    if (steps.size() > 0xff) break;
  }
  return steps;
}

void StoryRuntime::begin_battle_removal_camera(std::int32_t slot,
                                               std::uint8_t mode) noexcept {
  battle_camera_steps_.clear();
  battle_camera_step_offset_ = 0;
  battle_camera_motion_active_ = false;
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    begin_battle_removal_animation();
    return;
  }
  const auto& target = battle_actors_[slot];
  battle_camera_steps_ = battle_camera_path(target.x, target.y, mode == 2);
  if (battle_camera_steps_.empty()) {
    begin_battle_removal_animation();
    return;
  }
  battle_camera_motion_active_ = true;
  battle_next_tick_ms_ = update_ms_ + 50;
}

void StoryRuntime::begin_battle_removal_animation() noexcept {
  if (battle_removal_frames_.empty()) {
    battle_next_tick_ms_ = update_ms_;
    return;
  }
  apply_battle_removal_frame();
  const auto hold = std::max<std::uint8_t>(
      1, battle_removal_frames_.front().hold_ticks);
  battle_next_tick_ms_ = update_ms_ + static_cast<std::uint32_t>(hold) * 50;
}

void StoryRuntime::advance_battle_removal_camera() noexcept {
  if (!battle_camera_motion_active_ ||
      battle_camera_step_offset_ >= battle_camera_steps_.size()) {
    return;
  }
  const auto step = battle_camera_steps_[battle_camera_step_offset_++];
  battle_camera_x_ = step.x;
  battle_camera_y_ = step.y;
  if (battle_camera_step_offset_ >= battle_camera_steps_.size()) {
    battle_camera_steps_.clear();
    battle_camera_step_offset_ = 0;
    battle_camera_motion_active_ = false;
    begin_battle_removal_animation();
  } else {
    battle_next_tick_ms_ = update_ms_ + 50;
  }
}

bool StoryRuntime::battle_actor_has_equipment_category(
    std::int32_t slot, std::uint8_t category) const noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) return false;
  const auto& actor = battle_actors_[slot];
  const auto& character = characters_[actor.unit_id & 0x1ff];
  for (std::size_t index = 0; index < 3; ++index) {
    const auto item_id = character[0x2e + index * 3];
    if (item_id == 0xff) continue;
    const auto& item = equipment_items_[item_id];
    if (index == 2) {
      if (item[1] == category) return true;
    } else if (item[1] < 0x12 && (item[1] & 1) != 0 && item[2] == category) {
      return true;
    }
  }
  return false;
}

std::uint32_t StoryRuntime::character_equipment_attribute(
    const std::array<std::uint8_t, 0x48>& character,
    std::uint8_t attribute) const noexcept {
  const auto primary_attribute = [](std::uint8_t category) -> std::uint8_t {
    if (category < 10 || category == 24) return 0;
    if (category < 14 || category == 25) return 2;
    if (category < 18 || category == 26) return 1;
    switch (category) {
      case 27: return 3; case 28: return 4; case 29: return 5;
      case 30: return 6; case 31: return 8; case 32: return 7;
      default: return 0xff;
    }
  };
  std::uint32_t total = 0;
  for (std::size_t slot = 0; slot < 3; ++slot) {
    const auto item = character[0x2e + slot * 3];
    if (item == 0xff) continue;
    const auto& row = equipment_items_[item & 0xff];
    if (primary_attribute(row[1]) == attribute) {
      if (slot == 2) {
        total += static_cast<std::uint32_t>(row[4] | (row[5] << 8));
      } else {
        const auto base = static_cast<std::uint32_t>(row[4] | (row[5] << 8));
        const auto growth = static_cast<std::uint32_t>(row[6] | (row[7] << 8));
        const auto stored_level = character[0x2f + slot * 3];
        total += row[1] >= 18
                     ? base
                     : std::min<std::uint32_t>(
                           255, base + std::max<int>(
                                           0, static_cast<int>(stored_level) - 1) *
                                           growth);
      }
    }
    static constexpr std::array<std::uint8_t, 9> kSecondary{{
        0, 2, 1, 3, 4, 5, 6, 8, 7}};
    const auto effect = row[2];
    if (slot < 2 && row[1] < 18 && (row[1] & 1) != 0 &&
        effect >= 0x18 && effect <= 0x20 &&
        kSecondary[effect - 0x18] == attribute) {
      total += row[3];
    }
  }
  return total & 0xff;
}

std::uint32_t StoryRuntime::character_maximum_hp(
    const std::array<std::uint8_t, 0x48>& character) const noexcept {
  const auto base = static_cast<std::uint32_t>(character[0x1c]) |
                    (static_cast<std::uint32_t>(character[0x1d]) << 8) |
                    (static_cast<std::uint32_t>(character[0x1e]) << 16) |
                    (static_cast<std::uint32_t>(character[0x1f]) << 24);
  return std::min<std::uint32_t>(
      500, base + character_equipment_attribute(character, 5));
}

std::uint32_t StoryRuntime::character_maximum_mp(
    const std::array<std::uint8_t, 0x48>& character) const noexcept {
  return std::min<std::uint32_t>(
      250, character[0x20] + character_equipment_attribute(character, 6));
}

std::uint16_t StoryRuntime::resolve_current_battle_unit(
    std::uint16_t unit_id) noexcept {
  if (scene_mode_ != 3 || unit_id < 0x400 || unit_id > 0x402) return unit_id;
  if (battle_selected_slot_ < 0 ||
      battle_selected_slot_ >= static_cast<std::int32_t>(battle_actors_.size())) {
    return 0xffff;
  }
  const auto& actor = battle_actors_[battle_selected_slot_];
  if (actor.status_class != 2 || actor.hp == 0) return 0xffff;
  return actor.unit_id;
}

void StoryRuntime::refresh_battle_actor_character(std::uint16_t unit_id) noexcept {
  if (unit_id >= characters_.size()) return;
  const auto identity = static_cast<std::uint16_t>(unit_id & 0x0fffu);
  StoryBattleActorState* matched = nullptr;
  for (auto& actor : battle_actors_) {
    if (actor.status_class != 0 &&
        static_cast<std::uint16_t>(actor.unit_id & 0x0fffu) == identity) {
      matched = &actor;
      break;
    }
  }
  if (matched == nullptr) return;

  const auto& character = characters_[static_cast<std::size_t>(unit_id & 0x1ff)];
  const auto old_max_hp = matched->max_hp;
  const auto old_max_mp = matched->max_mp;
  const auto new_max_hp = character_maximum_hp(character);
  const auto new_max_mp = character_maximum_mp(character);
  auto hp = matched->hp;
  auto mp = matched->mp;
  // 0x414B62's native state adapter advances a full-HP/MP actor with the new
  // maximum; a wounded actor keeps its current value.
  if (hp == old_max_hp) hp = new_max_hp;
  if (mp == old_max_mp) mp = new_max_mp;

  matched->hp = hp;
  matched->mp = mp;
  matched->max_hp = new_max_hp;
  matched->max_mp = new_max_mp;
  for (std::size_t index = 0; index < 4; ++index) {
    matched->bytes[0x10 + index] = static_cast<std::uint8_t>(hp >> (index * 8));
    matched->bytes[0x14 + index] = static_cast<std::uint8_t>(mp >> (index * 8));
  }
  matched->class_id = character[0x2b];
  matched->level = character[0x2c];
  matched->equipment = {{character[0x2e], character[0x31], character[0x34]}};
  matched->resource = resource_for_battle_actor(character, matched->render_mode);

  const auto battle_attribute = [this, &character, matched](
                                    std::uint8_t attribute) {
    const auto cap = attribute < 3 ? 400u : 300u;
    const auto base = std::min<std::uint32_t>(
        cap, character[0x15 + attribute] +
                 character_equipment_attribute(character, attribute));
    const auto state = matched->bytes[0x18 + attribute];
    const auto modified = state < 3 ? base * 7 / 10
                          : state == 3 ? base
                                       : base * 12 / 10;
    return std::min<std::uint32_t>(400, modified);
  };
  // 0x407126..0x4071EA expose character attributes in native order. The
  // battle actor view maps them to attack, defense, spirit, agility and luck.
  matched->attack = static_cast<std::uint16_t>(battle_attribute(0));
  matched->defense = static_cast<std::uint16_t>(battle_attribute(1));
  matched->spirit = static_cast<std::uint16_t>(battle_attribute(2));
  matched->agility = static_cast<std::uint16_t>(battle_attribute(3));
  matched->luck = static_cast<std::uint16_t>(battle_attribute(4));
}

void StoryRuntime::apply_character_byte_53(std::uint16_t unit_id,
                                           std::uint8_t value) noexcept {
  if (unit_id >= characters_.size()) return;
  characters_[static_cast<std::size_t>(unit_id)][0x02] = value;
}

void StoryRuntime::apply_character_stat_56(std::uint16_t unit_id,
                                           std::uint8_t attribute,
                                           std::uint8_t operation,
                                           std::uint32_t value) noexcept {
  // 0x412006 resolves the current-unit selectors in runtime mode three and
  // then mutates one of character record +0x15..+0x20. The helper branches at
  // 0x406F54/0x406E17/0x406D87 preserve native saturation and dword MP.
  if (scene_mode_ == 3 && unit_id >= 0x400 && unit_id <= 0x402) {
    unit_id = resolve_current_battle_unit(unit_id);
  }
  if (unit_id == 0xffff || unit_id > 0x200 ||
      unit_id >= characters_.size() || attribute >= 7 || operation > 2) {
    return;
  }
  auto& character = characters_[static_cast<std::size_t>(unit_id)];
  const auto read_value = [&character, attribute]() -> std::uint32_t {
    if (attribute < 5) return character[0x15 + attribute];
    if (attribute == 5) {
      return static_cast<std::uint32_t>(character[0x1c]) |
             (static_cast<std::uint32_t>(character[0x1d]) << 8) |
             (static_cast<std::uint32_t>(character[0x1e]) << 16) |
             (static_cast<std::uint32_t>(character[0x1f]) << 24);
    }
    return character[0x20];
  };
  const auto maximum = attribute < 5 ? 0xffu : attribute == 5 ? 500u : 250u;
  const auto current = read_value();
  auto next = current;
  if (operation == 0) {
    next = std::min(value, maximum);
  } else if (operation == 1) {
    const auto sum = static_cast<std::uint64_t>(current) + value;
    next = static_cast<std::uint32_t>(std::min<std::uint64_t>(sum, maximum));
  } else {
    // 0x47FA9E returns zero unless the subtraction operand is below current.
    next = value < current ? current - value : 0;
  }
  if (attribute < 5) {
    character[0x15 + attribute] = static_cast<std::uint8_t>(next);
  } else if (attribute == 5) {
    for (std::size_t index = 0; index < 4; ++index) {
      character[0x1c + index] = static_cast<std::uint8_t>(next >> (index * 8));
    }
  } else {
    character[0x20] = static_cast<std::uint8_t>(next);
  }
}

void StoryRuntime::apply_character_class_82(std::uint16_t unit_id,
                                            std::uint8_t class_id) noexcept {
  if (unit_id >= characters_.size()) return;
  auto& character = characters_[static_cast<std::size_t>(unit_id)];
  character[0x2b] = class_id;

  // 0x414D15 rechecks each equipped item through 0x407907 and clears any slot
  // that the new class can no longer use. The third slot is movement-type
  // gated; the first two use the class-growth compatibility table at +9.
  for (std::size_t slot = 0; slot < 3; ++slot) {
    const auto item = character[0x2e + slot * 3];
    if (item == 0xff) continue;
    const auto category = equipment_items_[item][1];
    const auto slot_class = category < 0x0e   ? 0
                            : category < 0x12 ? 1
                            : category < 0x3f ? 2
                                              : 3;
    bool eligible = false;
    if (slot_class == 2) {
      eligible = equipment_items_[item][6] == 0xff ||
                 battle_movement_type(class_id) == equipment_items_[item][6];
    } else if (slot_class < 2 && class_id < class_growth_.size()) {
      eligible = class_growth_[class_id][9 + (category & 0x1f)] != 0;
    }
    if (!eligible) {
      character[0x2e + slot * 3] = 0xff;
      character[0x2f + slot * 3] = 0xff;
      character[0x30 + slot * 3] = 0xff;
    }
  }
  refresh_battle_actor_character(unit_id);
}

void StoryRuntime::apply_character_equipment_62(
    std::uint16_t unit_id, std::uint8_t slot, std::uint32_t input_item,
    std::uint8_t stored_level) noexcept {
  if (unit_id >= characters_.size() || slot > 2 || input_item == 0xffu ||
      input_item > 0x67u) {
    return;
  }
  auto& character = characters_[static_cast<std::size_t>(unit_id)];
  const auto clear_slot = [&character](std::uint8_t target) noexcept {
    const auto offset = 0x2e + static_cast<std::size_t>(target) * 3;
    character[offset] = 0xff;
    character[offset + 1] = 0xff;
    character[offset + 2] = 0xff;
  };
  const auto slot_class = [this](std::uint8_t item) noexcept {
    const auto category = equipment_items_[item & 0xff][1];
    return category < 0x0e ? std::uint8_t{0}
           : category < 0x12 ? std::uint8_t{1}
           : category < 0x3f ? std::uint8_t{2}
                             : std::uint8_t{3};
  };
  const auto eligible = [this, &character, &slot_class](
                            std::uint8_t item) noexcept {
    const auto target = slot_class(item);
    if (target == 3) return false;
    if (target == 2) {
      return equipment_items_[item][6] == 0xff ||
             battle_movement_type(character[0x2b]) == equipment_items_[item][6];
    }
    const auto class_id = static_cast<std::size_t>(character[0x2b]);
    return class_id < class_growth_.size() &&
           class_growth_[class_id][9 + (equipment_items_[item][1] & 0x1fu)] != 0;
  };

  if (input_item == 0) {
    // 0x407FE7 equips the first compatible class-growth category. The tier
    // is derived from the character's current level as in the native table.
    if (slot > 1) return;
    const auto level = character[0x2c];
    const auto rank = level / 12 < 3 ? level / 12 : 2;
    const auto tier = level < 0x24 ? ((level % 12 >> 2) + 1) : 3;
    const auto first = slot == 0 ? 0 : 0x0e;
    const auto end = slot == 0 ? 0x0e : 0x12;
    const auto class_id = static_cast<std::size_t>(character[0x2b]);
    for (std::uint8_t category = first; category < end; ++category) {
      if (class_id >= class_growth_.size() ||
          class_growth_[class_id][9 + (category & 0x1fu)] == 0) {
        continue;
      }
      const auto item = static_cast<std::uint8_t>(
          slot == 0 ? rank + (category / 2) * 3
                    : 0x26 + rank + ((category - 0x0e) / 2) * 3);
      const auto offset = 0x2e + static_cast<std::size_t>(slot) * 3;
      character[offset] = item;
      character[offset + 1] = static_cast<std::uint8_t>(tier);
      character[offset + 2] = tier < 3 ? 0 : 0xff;
      refresh_battle_actor_character(unit_id);
      return;
    }
    return;
  }
  if (input_item == 1) {
    clear_slot(slot);
    refresh_battle_actor_character(unit_id);
    return;
  }

  static constexpr std::array<std::int32_t, 3> kItemOffsets{{-2, 0x24, 0x33}};
  const auto item_index = static_cast<std::uint16_t>(
      static_cast<std::int32_t>(input_item) + kItemOffsets[slot]);
  if (item_index >= equipment_items_.size() ||
      slot_class(static_cast<std::uint8_t>(item_index)) != slot ||
      !eligible(static_cast<std::uint8_t>(item_index))) {
    return;
  }
  const auto category = equipment_items_[item_index][1];
  const auto required = slot < 2 && (category & 1) != 0 ? 9 : 3;
  auto stored = stored_level;
  if (stored == 0) {
    stored = (category & 1) != 0 && slot < 2
                 ? static_cast<std::uint8_t>(
                       std::min<std::uint32_t>(9, (character[0x2c] >> 2) + 1))
                 : character[0x2c] < 0x24
                       ? static_cast<std::uint8_t>((character[0x2c] % 12 >> 2) + 1)
                       : std::uint8_t{3};
  } else if (stored != 0xff && stored > required) {
    stored = static_cast<std::uint8_t>(required);
  }
  const auto below = stored < required;
  if (slot == 2) stored = 0xff;
  const auto offset = 0x2e + static_cast<std::size_t>(slot) * 3;
  character[offset] = static_cast<std::uint8_t>(item_index);
  character[offset + 1] = stored;
  character[offset + 2] = below ? 0 : 0xff;
  refresh_battle_actor_character(unit_id);
}

void StoryRuntime::apply_character_roster_59(std::uint16_t unit_id,
                                             std::uint16_t mode,
                                             std::uint16_t level) noexcept {
  if (unit_id >= characters_.size()) return;
  auto& character = characters_[static_cast<std::size_t>(unit_id)];
  if (mode == 0xffffu || mode == 0xffu) {
    // 0x40C28C removes an active character, returns each equipped triplet to
    // the first free native inventory slot, then marks the roster byte +0x2a
    // as absent (0xff).
    if (character[0x2a] == 0) {
      const std::array<std::array<std::uint8_t, 3>, 3> equipment{{
          {{character[0x2e], character[0x2f], character[0x30]}},
          {{character[0x31], character[0x32], character[0x33]}},
          {{character[0x34], character[0x35], character[0x36]}},
      }};
      for (std::uint8_t slot = 0; slot < 3; ++slot) {
        apply_character_equipment_62(unit_id, slot, 1, 0xff);
      }
      for (const auto& equipped : equipment) {
        if (equipped[0] == 0xff) continue;
        const auto free_slot = std::find_if(
            inventory_items_.begin(), inventory_items_.end(),
            [](const StoryInventoryItemState& item) {
              return item.item_id == 0xff;
            });
        if (free_slot == inventory_items_.end()) break;
        free_slot->item_id = equipped[0];
        free_slot->value = equipped[1];
        free_slot->remaining = equipped[2];
      }
    }
    character[0x2a] = 0xff;
    refresh_battle_actor_character(unit_id);
    return;
  }
  if (mode != 0 || character[0x2a] == 0) return;

  // 0x40C28C restores the source character record, derives the requested
  // level from the average available party level, applies native class
  // promotion/growth, auto-equips the first two slots, and joins the roster.
  const auto average = average_available_party_level();
  if (unit_id < character_sources_.size()) {
    character = character_sources_[static_cast<std::size_t>(unit_id)];
  }
  std::uint32_t desired = 1;
  if (level < 0x33u) {
    desired = std::min<std::uint32_t>(0x32u, average + level);
  } else {
    desired = average > static_cast<std::uint32_t>(level - 0x32u)
                  ? average - static_cast<std::uint32_t>(level - 0x32u)
                  : 0u;
  }
  if (desired == 0) desired = 1;

  auto class_id = character[0x2b];
  if (class_id < 0x27) {
    if (desired < 0x1e) {
      if (desired > 0x0e) ++class_id;
    } else {
      class_id = static_cast<std::uint8_t>(class_id + 2);
    }
  }
  character[0x2b] = class_id;
  character[0x2c] = 0;
  apply_level_growth_57(unit_id, static_cast<std::uint8_t>(desired));
  apply_character_equipment_62(unit_id, 0, 0, 0);
  apply_character_equipment_62(unit_id, 1, 0, 0);
  characters_[static_cast<std::size_t>(unit_id)][0x2a] = 0;
  refresh_battle_actor_character(unit_id);
}

void StoryRuntime::apply_level_growth_57(std::uint16_t unit_id,
                                         std::uint8_t levels) noexcept {
  if (unit_id >= characters_.size()) return;
  auto& character = characters_[static_cast<std::size_t>(unit_id)];
  // Exact 0x4073B8 clamp: the subtraction is unsigned and can wrap for an
  // input greater than 50, matching the original byte-width C expression.
  if ((50u - static_cast<std::uint32_t>(levels)) < character[0x2c]) {
    levels = static_cast<std::uint8_t>(50u - character[0x2c]);
  }
  const auto class_id = static_cast<std::size_t>(character[0x2b]);
  if (class_id < class_growth_.size()) {
    for (std::size_t attribute = 0; attribute < 7; ++attribute) {
      auto growth = static_cast<std::uint32_t>(
          class_growth_[class_id][2 + attribute]);
      if (attribute < 5) {
        const auto rank_base = character[0x21 + attribute];
        const auto rank = rank_base < 25 ? 1u
                          : rank_base < 35 ? 2u
                          : rank_base < 45 ? 3u
                                           : 4u;
        growth = (growth + rank) >> 1;
      }
      if (growth == 0) continue;
      for (std::uint32_t count = 0; count < levels; ++count) {
        if (attribute < 5) {
          character[0x15 + attribute] = static_cast<std::uint8_t>(
              std::min<std::uint32_t>(255, character[0x15 + attribute] + growth));
        } else if (attribute == 5) {
          auto value = static_cast<std::uint32_t>(character[0x1c]) |
                       (static_cast<std::uint32_t>(character[0x1d]) << 8) |
                       (static_cast<std::uint32_t>(character[0x1e]) << 16) |
                       (static_cast<std::uint32_t>(character[0x1f]) << 24);
          value = std::min<std::uint32_t>(500, value + growth);
          for (std::size_t index = 0; index < 4; ++index) {
            character[0x1c + index] =
                static_cast<std::uint8_t>(value >> (index * 8));
          }
        } else {
          character[0x20] = static_cast<std::uint8_t>(
              std::min<std::uint32_t>(250, character[0x20] + growth));
        }
      }
    }
  }
  character[0x2c] = static_cast<std::uint8_t>(character[0x2c] + levels);
  if (character[0x2c] > 0x31) character[0x2d] = 0xff;
  refresh_battle_actor_character(unit_id);
}

bool StoryRuntime::gain_character_unit_experience(
    std::array<std::uint8_t, 0x48>* character,
    std::uint32_t total_experience) noexcept {
  if (character == nullptr || !battle_data_loaded_) return false;
  auto& bytes = *character;
  const auto unit_id = static_cast<std::uint16_t>(
      (static_cast<std::uint16_t>(bytes[0]) |
       (static_cast<std::uint16_t>(bytes[1]) << 8)) &
      0x0fffu);
  if (unit_id >= 0x1a || bytes[0x2c] >= 0x32) return false;

  std::uint32_t levels = 0;
  while (total_experience > 99 && bytes[0x2c] + levels < 0x32) {
    ++levels;
    total_experience -= 100;
  }
  if (levels != 0) {
    const auto class_id = static_cast<std::size_t>(bytes[0x2b]);
    if (class_id >= class_growth_.size()) return false;
    const auto& growth = class_growth_[class_id];
    for (std::uint32_t attribute = 0; attribute < 7; ++attribute) {
      auto increase = static_cast<std::uint32_t>(growth[2 + attribute]);
      if (attribute < 5) {
        const auto rank = bytes[0x21 + attribute] < 25   ? 1
                          : bytes[0x21 + attribute] < 35 ? 2
                          : bytes[0x21 + attribute] < 45 ? 3
                                                        : 4;
        increase = (increase + rank) >> 1;
      }
      increase *= levels;
      const auto limit = attribute < 5 ? 255u : attribute == 5 ? 500u : 250u;
      if (attribute < 5) {
        bytes[0x15 + attribute] = static_cast<std::uint8_t>(
            std::min<std::uint32_t>(limit, bytes[0x15 + attribute] + increase));
      } else if (attribute == 5) {
        auto current = static_cast<std::uint32_t>(bytes[0x1c]) |
                       (static_cast<std::uint32_t>(bytes[0x1d]) << 8) |
                       (static_cast<std::uint32_t>(bytes[0x1e]) << 16) |
                       (static_cast<std::uint32_t>(bytes[0x1f]) << 24);
        current = std::min<std::uint32_t>(limit, current + increase);
        for (std::size_t index = 0; index < 4; ++index) {
          bytes[0x1c + index] = static_cast<std::uint8_t>(current >> (index * 8));
        }
      } else {
        bytes[0x20] = static_cast<std::uint8_t>(
            std::min<std::uint32_t>(limit, bytes[0x20] + increase));
      }
    }
    bytes[0x2c] = static_cast<std::uint8_t>(
        std::min<std::uint32_t>(0x32, bytes[0x2c] + levels));
  }
  bytes[0x2d] = bytes[0x2c] < 0x32
                    ? static_cast<std::uint8_t>(total_experience)
                    : std::uint8_t{0xff};
  return true;
}

bool StoryRuntime::settle_battle_actor_stats(std::int32_t slot) noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return false;
  }
  auto& actor = battle_actors_[slot];
  if (actor.status_class != 2) return false;
  const auto& character = characters_[actor.unit_id & 0x1ff];
  const auto terrain = actor.x < battle_width_ && actor.y < battle_height_
                           ? battle_terrain_[static_cast<std::size_t>(actor.y) *
                                                 battle_width_ +
                                             actor.x]
                           : std::uint8_t{0xff};
  const auto related = terrain >= 0x12 && terrain <= 0x16;
  const auto max_hp = character_maximum_hp(character);
  const auto max_mp = character_maximum_mp(character);
  auto current_hp = actor.hp;
  auto current_mp = actor.mp;
  std::uint32_t hp_gain = 0;
  std::uint32_t mp_gain = 0;
  std::uint32_t unit_experience = 0;
  std::uint32_t equipment0_experience = 0;
  std::uint32_t equipment1_experience = 0;
  if (related) {
    const std::uint32_t radius = terrain == 0x12   ? 0x19
                                 : terrain == 0x15 ? 0x0f
                                                   : 0x14;
    hp_gain = radius * max_hp / 100;
  }
  if (battle_actor_has_equipment_category(slot, 0x12)) {
    const auto divisor = battle_attack_modifier(slot, 0x12);
    if (divisor == 0) return false;
    hp_gain += max_hp / divisor;
  }
  if (hp_gain != 0 && max_hp < current_hp + hp_gain) {
    hp_gain = max_hp > current_hp ? max_hp - current_hp : 0;
  }
  if (battle_actor_has_equipment_category(slot, 0x13)) {
    mp_gain = battle_attack_modifier(slot, 0x13);
    if (max_mp < current_mp + mp_gain) {
      mp_gain = max_mp > current_mp ? max_mp - current_mp : 0;
    }
  }
  if (actor.bytes[5] == 0) {
    const auto attribute8 =
        std::max<std::uint32_t>(10, character_equipment_attribute(character, 8));
    if (battle_actor_has_equipment_category(slot, 0x15)) {
      unit_experience = attribute8 * battle_attack_modifier(slot, 0x15) / 10;
    }
    if (battle_actor_has_equipment_category(slot, 0x16)) {
      equipment0_experience = attribute8 * battle_attack_modifier(slot, 0x16) / 10;
    }
    if (battle_actor_has_equipment_category(slot, 0x17)) {
      equipment1_experience = attribute8 * battle_attack_modifier(slot, 0x17) / 10;
    }
  }
  if (hp_gain != 0 || mp_gain != 0 || unit_experience != 0 ||
      equipment0_experience != 0 || equipment1_experience != 0) {
    // 0x45503F centers and clamps the camera before 0x450984 presents the
    // rolling HP/MP and growth rows.
    auto camera_steps = battle_camera_path(actor.x, actor.y, true);
    if (!camera_steps.empty()) {
      battle_camera_x_ = camera_steps.back().x;
      battle_camera_y_ = camera_steps.back().y;
    }
    battle_stat_settlement_slot_ = slot;
    battle_stat_settlement_hp_gain_ = static_cast<std::int32_t>(hp_gain);
    battle_stat_settlement_mp_gain_ = static_cast<std::int32_t>(mp_gain);
    battle_stat_settlement_unit_experience_ =
        static_cast<std::int32_t>(unit_experience);
    battle_stat_settlement_equipment0_experience_ =
        static_cast<std::int32_t>(equipment0_experience);
    battle_stat_settlement_equipment1_experience_ =
        static_cast<std::int32_t>(equipment1_experience);
    battle_stat_settlement_hp_before_ = static_cast<std::int32_t>(current_hp);
    battle_stat_settlement_mp_before_ = static_cast<std::int32_t>(current_mp);
    battle_stat_settlement_level_before_ = actor.level;
    battle_stat_settlement_max_hp_before_ = static_cast<std::int32_t>(max_hp);
    battle_stat_settlement_max_mp_before_ = static_cast<std::int32_t>(max_mp);
    battle_stat_settlement_unit_experience_before_ = character[0x2d];
    battle_stat_settlement_equipment0_experience_before_ = character[0x30];
    battle_stat_settlement_equipment1_experience_before_ = character[0x33];
    ++battle_stat_settlement_serial_;
  }
  current_hp += hp_gain;
  current_mp += mp_gain;
  actor.hp = current_hp;
  actor.mp = current_mp;
  for (std::size_t index = 0; index < 4; ++index) {
    actor.bytes[0x10 + index] = static_cast<std::uint8_t>(current_hp >> (index * 8));
    actor.bytes[0x14 + index] = static_cast<std::uint8_t>(current_mp >> (index * 8));
  }
  auto& mutable_character = characters_[actor.unit_id & 0x1ff];
  (void)gain_character_unit_experience(
      &mutable_character,
      static_cast<std::uint32_t>(mutable_character[0x2d]) + unit_experience);
  const auto add_equipment_experience = [this, &mutable_character,
                                          unit_id = actor.unit_id](
                                            std::size_t equipment_slot,
                                            std::uint32_t gain) {
    if (equipment_slot > 1 || gain == 0) return;
    const auto offset = 0x2e + equipment_slot * 3;
    const auto item = mutable_character[offset];
    if (item == 0xff) return;
    const auto& row = equipment_items_[item & 0xff];
    const auto maximum_level = row[1] < 18 && (row[1] & 1) != 0 ? 9 : 3;
    auto& level = mutable_character[0x2f + equipment_slot * 3];
    auto& experience = mutable_character[0x30 + equipment_slot * 3];
    auto total = static_cast<std::uint32_t>(experience) + gain;
    while (total > 99 && level < maximum_level) {
      ++level;
      total -= 100;
    }
    experience = level < maximum_level ? static_cast<std::uint8_t>(total) : 0xff;
  };
  add_equipment_experience(0, equipment0_experience);
  add_equipment_experience(1, equipment1_experience);
  actor.level = mutable_character[0x2c];
  actor.max_hp = character_maximum_hp(mutable_character);
  actor.max_mp = character_maximum_mp(mutable_character);
  actor.equipment = {{mutable_character[0x2e], mutable_character[0x31],
                      mutable_character[0x34]}};
  return true;
}

std::uint32_t StoryRuntime::battle_attack_modifier(
    std::int32_t slot, std::uint8_t category) const noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) return 0;
  const auto& actor = battle_actors_[slot];
  const auto& character = characters_[actor.unit_id & 0x1ff];
  std::uint32_t value = 0;
  for (std::size_t index = 0; index < 3; ++index) {
    const auto item_id = character[0x2e + index * 3];
    if (item_id == 0xff) continue;
    const auto& item = equipment_items_[item_id];
    if (index < 2 && item[1] < 0x12 && (item[1] & 1) != 0 &&
        item[2] == category) {
      value = item[3];
    }
    if (index == 2 && item[1] == category) {
      value = static_cast<std::uint32_t>(item[4]) | (item[5] << 8);
    }
  }
  return value;
}

std::uint32_t StoryRuntime::battle_random_draw() noexcept {
  battle_attack_rng_state_ =
      battle_attack_rng_state_ * 0x41c64e6dU + 0x3039U;
  return (battle_attack_rng_state_ & 0x7fff0000U) >> 16;
}

bool StoryRuntime::battle_random_chance(std::uint32_t percent) noexcept {
  return percent != 0 && battle_random_draw() % 100 < percent;
}

std::uint32_t StoryRuntime::battle_attack_chance(
    std::int32_t attacker_slot, std::int32_t target_slot) const noexcept {
  if (attacker_slot < 0 || target_slot < 0 ||
      attacker_slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      target_slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return 0;
  }
  const auto& attacker = battle_actors_[attacker_slot];
  const auto& target = battle_actors_[target_slot];
  if ((target.status_flags & 8) != 0) return 100;
  const auto first = static_cast<std::uint32_t>(attacker.agility);
  const auto second = static_cast<std::uint32_t>(target.agility);
  if (second == 0) return 100;
  std::uint32_t chance = 1;
  if (first >= second * 2) {
    chance = 100;
  } else if (first < second) {
    if (first < (second >> 1)) {
      const auto divisor = second / 3;
      const auto difference = first > divisor ? first - divisor : 0;
      chance = divisor == 0 ? 30 : (difference * 0x1e) / divisor + 0x1e;
    } else {
      const auto divisor = second >> 1;
      const auto difference = first > divisor ? first - divisor : 0;
      chance = divisor == 0 ? 60 : (difference * 0x1e) / divisor + 0x3c;
    }
  } else {
    chance = ((first - second) * 10) / second + 0x5a;
  }
  if (battle_actor_has_equipment_category(attacker_slot, 0x27)) {
    chance = std::min<std::uint32_t>(
        100, chance + battle_attack_modifier(attacker_slot, 0x27));
  }
  if (battle_actor_has_equipment_category(target_slot, 0x35)) {
    chance -= std::min<std::uint32_t>(
        chance, battle_attack_modifier(target_slot, 0x35));
  }
  if (battle_actor_has_equipment_category(target_slot, 0x37)) {
    chance -= std::min<std::uint32_t>(
        chance, battle_attack_modifier(target_slot, 0x37));
  }
  return std::min<std::uint32_t>(100, chance);
}

std::uint32_t StoryRuntime::battle_attack_repeat_chance(
    std::int32_t attacker_slot, std::int32_t target_slot) const noexcept {
  // 0x405CE6 compares the attacker's and target's current agility values to
  // derive the second-strike probability. The 0x406181 runtime-depth gate is
  // represented by battle_attack_iteration_ below.
  if (attacker_slot < 0 || target_slot < 0 ||
      attacker_slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      target_slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return 1;
  }
  const auto attacker = static_cast<std::uint32_t>(
      battle_actors_[attacker_slot].agility);
  const auto target = static_cast<std::uint32_t>(
      battle_actors_[target_slot].agility);
  if (target == 0) return 100;
  if (attacker < target) return 1;
  if (attacker < target * 2) {
    return (attacker - target) * 0x12 / target + 2;
  }
  if (attacker < target * 3) {
    return (attacker - target * 2) * 0x50 / target + 0x14;
  }
  return 100;
}

std::uint32_t StoryRuntime::battle_attack_damage_value(
    std::int32_t attacker_slot, std::int32_t target_slot) const noexcept {
  if (attacker_slot < 0 || target_slot < 0 ||
      attacker_slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      target_slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return 0;
  }
  const auto& attacker = battle_actors_[attacker_slot];
  const auto& target = battle_actors_[target_slot];
  const auto attack = attacker.attack *
                      battle_actor_terrain_adaptation(attacker_slot) / 10;
  const auto defense = target.defense *
                       battle_actor_terrain_adaptation(target_slot) / 10;
  std::uint32_t value = attack < defense
                            ? std::max<std::uint32_t>(
                                  1, attacker.level + 25 - (defense - attack) / 2)
                            : attacker.level + 25 + (attack - defense) / 2;
  const auto attack_type = attacker.class_id < 0x27
                               ? attacker.class_id / 3
                               : attacker.class_id - 0x1a;
  const auto defense_type = target.class_id < 0x27
                                ? target.class_id / 3
                                : target.class_id - 0x1a;
  if (attack_type == 1) {
    if (defense_type == 3) value = std::max<std::uint32_t>(1, value * 3 / 5);
    else if (defense_type == 2 || defense_type == 5) value = value * 3 / 2;
  } else if (attack_type == 2 || attack_type == 4 || attack_type == 5) {
    if (defense_type == 3 || defense_type == 16 || defense_type == 17) {
      value = value * 3 / 2;
    }
    value -= battle_attack_modifier(target_slot, 0x3d) * value / 100;
  }
  if (defense_type == 3) {
    value += battle_attack_modifier(attacker_slot, 0x2d) * value / 100;
  }
  return std::min<std::uint32_t>(value, target.hp);
}

std::uint8_t StoryRuntime::battle_terrain_cost(std::int32_t slot,
                                               std::uint8_t terrain) const noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      terrain >= terrain_movement_[0].size()) return 0xff;
  const auto class_id = battle_actors_[slot].class_id;
  const auto movement_type = class_id < 0x27 ? static_cast<std::size_t>(class_id / 3)
                          : class_id < 0x35 ? static_cast<std::size_t>(class_id - 0x1a)
                                            : std::size_t{27};
  if (movement_type >= terrain_movement_.size()) return 0xff;
  const auto cost = terrain_movement_[movement_type][terrain];
  if (cost == 0xff) return 0xff;
  return battle_actor_has_equipment_category(slot, 0x22) ? 1 : cost;
}

std::uint8_t StoryRuntime::battle_movement_budget(std::int32_t slot) const noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) return 0;
  const auto& actor = battle_actors_[slot];
  const auto& character = characters_[actor.unit_id & 0x1ff];
  auto value = static_cast<std::uint32_t>(class_movement_[actor.class_id]);
  std::uint32_t bonus = 0;
  for (std::size_t index = 0; index < 3; ++index) {
    const auto item_id = character[0x2e + index * 3];
    if (item_id == 0xff) continue;
    const auto& item = equipment_items_[item_id];
    if (item[1] == 0x20) bonus += item[4] | (item[5] << 8);
    if (index < 2 && item[1] < 0x12 && (item[1] & 1) != 0 && item[2] == 0x20) {
      bonus += item[3];
    }
  }
  value = std::min<std::uint32_t>(255, value + bonus);
  if ((actor.bytes[0x1e] & 2) != 0) return 0;
  const auto tier = actor.bytes[0x1d];
  if (tier >= 4) value = std::min<std::uint32_t>(255, value + 2);
  else if (tier < 3) value = value > 0 ? value - 1 : 0;
  return static_cast<std::uint8_t>(value);
}

std::vector<std::uint8_t> StoryRuntime::battle_ai_action_order(
    bool friendly) const noexcept {
  // 0x44DA7A assigns +0x0B in six stable passes over the acting side. The
  // initial friendly pass owns 0x0F..0x22; the hostile pass owns 0x23..0x72.
  std::array<std::uint8_t, kBattleActorCount> ranks{};
  ranks.fill(0xff);
  const std::size_t start = friendly ? 0x0f : 0x23;
  const std::size_t end = friendly ? 0x23 : battle_actors_.size();
  std::uint8_t next = 0;
  const auto assign = [&](auto&& predicate) {
    for (std::size_t slot = start; slot < end; ++slot) {
      const auto& actor = battle_actors_[slot];
      if (ranks[slot] != 0xff || actor.status_class != 2) continue;
      if (!predicate(actor)) continue;
      ranks[slot] = next++;
    }
  };
  assign([this](const StoryBattleActorState& actor) {
    if (actor.x >= battle_width_ || actor.y >= battle_height_ ||
        battle_terrain_.empty()) return false;
    return battle_terrain_relation_class(
        battle_terrain_[static_cast<std::size_t>(actor.y) * battle_width_ +
                        actor.x]);
  });
  assign([](const StoryBattleActorState& actor) {
    if (actor.hp == 0 || actor.max_hp == 0) return false;
    if (actor.unit_id < 0xae) {
      return static_cast<std::uint64_t>(actor.hp) * 5 <=
             static_cast<std::uint64_t>(actor.max_hp) * 2;
    }
    if (actor.class_id == 0x31 || battle_movement_type(actor.class_id) == 50) {
      return false;
    }
    return static_cast<std::uint64_t>(actor.hp) * 5 <= actor.max_hp;
  });
  assign([](const StoryBattleActorState& actor) {
    static constexpr std::array<std::uint8_t, 7> kClasses{{
        8, 9, 10, 11, 18, 19, 20}};
    const auto type = battle_movement_type(actor.class_id);
    return type != 9 && std::find(kClasses.begin(), kClasses.end(), type) !=
                            kClasses.end();
  });
  assign([](const StoryBattleActorState& actor) {
    const auto type = battle_movement_type(actor.class_id);
    return type == 2 || type == 4 || type == 5;
  });
  assign([](const StoryBattleActorState& actor) {
    static constexpr std::array<std::uint8_t, 7> kClasses{{
        0, 3, 4, 11, 13, 17, 20}};
    const auto type = battle_movement_type(actor.class_id);
    return std::find(kClasses.begin(), kClasses.end(), type) != kClasses.end();
  });
  assign([](const StoryBattleActorState&) { return true; });

  std::vector<std::pair<std::uint8_t, std::uint8_t>> ordered;
  ordered.reserve(0x50);
  for (std::size_t slot = start; slot < end; ++slot) {
    if (ranks[slot] != 0xff) {
      ordered.emplace_back(ranks[slot], static_cast<std::uint8_t>(slot));
    }
  }
  std::sort(ordered.begin(), ordered.end());
  std::vector<std::uint8_t> result;
  result.reserve(ordered.size());
  for (const auto& row : ordered) result.push_back(row.second);
  return result;
}

bool StoryRuntime::can_end_player_turn() const noexcept {
  return scene_mode_ == 3 && !scenario_opening_active_ && !battle_ai_active_ &&
         !dialogue_visible_ && !choice_visible_ && unsupported_opcode_ < 0 &&
         !ui_media_active() && !presentation_overlay_active() &&
         !battle_strategy_target_active_ &&
         battle_phase_ >= 0 && battle_phase_ <= 4;
}

bool StoryRuntime::end_player_turn() noexcept {
  if (!can_end_player_turn()) return false;
  begin_enemy_turn();
  return true;
}

bool StoryRuntime::battle_slot_is_next_actionable(
    std::int32_t slot) const noexcept {
  if (slot < 0 || slot >= 0x23) return false;
  const auto& actor = battle_actors_[slot];
  // 0x44E706: flags 2/4 absent, status class 2, action mode 7, class byte
  // +0x05 empty, and status flag 8 absent.
  return (actor.bytes[0x0d] & 0x06) == 0 && actor.status_class == 2 &&
         actor.action_mode == 7 && actor.bytes[5] == 0 &&
         (actor.bytes[0x1e] & 8) == 0;
}

bool StoryRuntime::has_unacted_friendly() const noexcept {
  if (scene_mode_ != 3 || scenario_opening_active_ || battle_ai_active_ ||
      dialogue_visible_ ||
      choice_visible_ || unsupported_opcode_ >= 0 || ui_media_active() ||
      presentation_overlay_active()) {
    return false;
  }
  for (std::int32_t slot = 0; slot < 0x23; ++slot) {
    if (battle_slot_is_next_actionable(slot)) return true;
  }
  return false;
}

bool StoryRuntime::has_live_player_actor() const noexcept {
  // 0x44E706's player side owns slots 0..0x22. A configured reserve that is
  // still status class 1 (including x/y 0xff) cannot issue a battlefield
  // command; only a live, placed status-class-2 record can.
  for (std::int32_t slot = 0; slot < 0x23; ++slot) {
    const auto& actor = battle_actors_[static_cast<std::size_t>(slot)];
    if (actor.status_class == 2 && actor.hp > 0 &&
        actor.x < battle_width_ && actor.y < battle_height_) {
      return true;
    }
  }
  return false;
}

bool StoryRuntime::select_next_unacted_friendly() noexcept {
  if (!has_unacted_friendly() || battle_phase_ > 4) return false;
  std::uint8_t count = 0;
  for (std::int32_t slot = 0; slot < 0x23; ++slot) {
    if (battle_slot_is_next_actionable(slot)) ++count;
  }
  if (count == 0) return false;
  ++battle_selection_rotation_;
  if (battle_selection_rotation_ >= count) battle_selection_rotation_ = 0;
  std::uint8_t candidate_index = 0;
  for (std::int32_t slot = 0; slot < 0x23; ++slot) {
    if (!battle_slot_is_next_actionable(slot)) continue;
    if (candidate_index++ != battle_selection_rotation_) continue;
    select_battle_actor(slot);
    return battle_selected_slot_ == slot;
  }
  return false;
}

void StoryRuntime::begin_enemy_turn(bool initial_pass) noexcept {
  if (scene_mode_ != 3 || battle_ai_active_) return;
  battle_state_byte_ = 6;
  reset_battle_interaction();
  battle_selection_rotation_ = 0;
  battle_ai_active_ = true;
  battle_ai_friendly_ = false;
  battle_ai_initial_pass_ = initial_pass;
  battle_ai_slot_ = -1;
  battle_ai_target_slot_ = -1;
  battle_ai_target_x_ = -1;
  battle_ai_target_y_ = -1;
  battle_ai_order_ = battle_ai_action_order(false);
  battle_ai_order_offset_ = 0;
  for (std::size_t slot = 0x23; slot < battle_actors_.size(); ++slot) {
    auto& actor = battle_actors_[slot];
    actor.bytes[0x0d] &= static_cast<std::uint8_t>(~0x06);
    actor.flags = actor.bytes[0x0d];
  }
  battle_next_tick_ms_ = update_ms_ + 350;
}

void StoryRuntime::finish_enemy_turn() noexcept {
  reset_battle_interaction();
  battle_state_byte_ = 0;
  battle_selection_rotation_ = 0;
  battle_ai_active_ = false;
  battle_ai_friendly_ = false;
  battle_ai_slot_ = -1;
  battle_ai_target_slot_ = -1;
  battle_ai_order_.clear();
  battle_ai_order_offset_ = 0;
  for (auto& actor : battle_actors_) {
    actor.bytes[0x0d] &= static_cast<std::uint8_t>(~0x06);
    actor.flags = actor.bytes[0x0d];
  }
  if (!battle_ai_initial_pass_) {
    if (battle_round_ < std::numeric_limits<std::int32_t>::max()) ++battle_round_;
    // 0x44EEC5 advances the turn index and then invokes 0x449F91 with 0xFF
    // before the next friendly-side controller is entered.
    apply_battle_weather_selection(0xff);
  }
  battle_ai_initial_pass_ = false;
  center_battle_camera_on_side_actor();
  battle_next_tick_ms_ = update_ms_ + 250;
}

void StoryRuntime::begin_friendly_turn() noexcept {
  if (scene_mode_ != 3 || battle_ai_active_) return;
  battle_state_byte_ = 6;
  reset_battle_interaction();
  battle_selection_rotation_ = 0;
  battle_ai_active_ = true;
  battle_ai_friendly_ = true;
  battle_ai_initial_pass_ = true;
  battle_ai_slot_ = -1;
  battle_ai_target_slot_ = -1;
  battle_ai_target_x_ = -1;
  battle_ai_target_y_ = -1;
  battle_ai_order_ = battle_ai_action_order(true);
  battle_ai_order_offset_ = 0;
  for (std::size_t slot = 0x0f; slot < 0x23; ++slot) {
    auto& actor = battle_actors_[slot];
    actor.bytes[0x0d] &= static_cast<std::uint8_t>(~0x06);
    actor.flags = actor.bytes[0x0d];
  }
  battle_next_tick_ms_ = update_ms_ + 350;
}

void StoryRuntime::finish_friendly_turn() noexcept {
  reset_battle_interaction();
  battle_state_byte_ = 0;
  battle_selection_rotation_ = 0;
  battle_ai_active_ = false;
  battle_ai_friendly_ = false;
  battle_ai_initial_pass_ = false;
  battle_ai_slot_ = -1;
  battle_ai_target_slot_ = -1;
  battle_ai_order_.clear();
  battle_ai_order_offset_ = 0;
  for (std::size_t slot = 0x0f; slot < 0x23; ++slot) {
    auto& actor = battle_actors_[slot];
    actor.bytes[0x0d] &= static_cast<std::uint8_t>(~0x06);
    actor.flags = actor.bytes[0x0d];
  }
  center_battle_camera_on_side_actor();
  battle_next_tick_ms_ = update_ms_ + 250;
}

bool StoryRuntime::battle_attack_reaches(
    std::int32_t attacker_slot, std::int32_t attacker_x,
    std::int32_t attacker_y, std::int32_t target_slot) const noexcept {
  if (attacker_slot < 0 || target_slot < 0 ||
      attacker_slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      target_slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return false;
  }
  const auto& attacker = battle_actors_[attacker_slot];
  const auto& target = battle_actors_[target_slot];
  if (attacker.class_id >= class_attack_ranges_.size()) return false;
  auto attack_range = class_attack_ranges_[attacker.class_id];
  const auto& character = characters_[attacker.unit_id & 0x1ff];
  for (std::size_t index = 0; index < 3; ++index) {
    const auto item_id = character[0x2e + index * 3];
    if (item_id == 0xff) continue;
    const auto& item = equipment_items_[item_id];
    if (index < 2 && item[1] < 18 && (item[1] & 1) != 0 && item[2] == 42) {
      attack_range = item[3];
    }
    if (index == 2 && item[1] == 42) {
      attack_range = static_cast<std::uint8_t>(item[4] | (item[5] << 8));
    }
  }
  if (attack_range == 0xff) return false;
  const auto shape = static_cast<std::size_t>(attack_range & 0x7f);
  if (shape >= target_shapes_.size()) return false;
  if (target_shape_full_[shape]) return true;
  const auto dx = static_cast<int>(target.x) - attacker_x;
  const auto dy = static_cast<int>(target.y) - attacker_y;
  for (const auto& offset : target_shapes_[shape]) {
    if (offset[0] == dx && offset[1] == dy) return true;
  }
  return false;
}

bool StoryRuntime::begin_battle_ai_actor(std::int32_t slot) noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return false;
  }
  auto& actor = battle_actors_[slot];
  if ((battle_ai_friendly_ && slot >= 0x23) ||
      (!battle_ai_friendly_ && slot < 0x23)) {
    return false;
  }
  if (actor.status_class != 2 || actor.hp == 0 || actor.action_mode == 7 ||
      (actor.bytes[0x0d] & 0x06) != 0 || actor.x >= battle_width_ ||
      actor.y >= battle_height_) {
    return false;
  }

  battle_ai_slot_ = slot;
  battle_selected_slot_ = slot;
  battle_origin_x_ = actor.x;
  battle_origin_y_ = actor.y;
  battle_origin_direction_ = actor.direction;
  battle_destination_x_ = actor.x;
  battle_destination_y_ = actor.y;
  battle_actor_draw_x_ = actor.x * 0x30;
  battle_actor_draw_y_ = actor.y * 0x30;
  battle_action_menu_visible_ = false;
  battle_strategy_menu_visible_ = false;
  battle_strategy_menu_commands_.clear();
  battle_phase_ = 0;

  const bool acting_friendly = slot < 0x23;
  auto valid_opponent = [this, acting_friendly](std::int32_t candidate) {
    if (candidate < 0 || candidate >=
                             static_cast<std::int32_t>(battle_actors_.size()) ||
        (acting_friendly ? candidate < 0x23 : candidate >= 0x23) ||
        candidate >= static_cast<std::int32_t>(battle_actors_.size())) {
      return false;
    }
    const auto& target = battle_actors_[candidate];
    return target.status_class == 2 && target.hp > 0 &&
           target.x < battle_width_ && target.y < battle_height_;
  };

  std::int32_t target_slot = -1;
  std::int32_t target_x = -1;
  std::int32_t target_y = -1;
  const auto mode = actor.action_mode;
  if (mode == 0 || mode == 4) {
    const auto direct = static_cast<std::int32_t>(actor.bytes[0x08]);
    if (direct != 0xff && valid_opponent(direct)) {
      target_slot = direct;
    } else if (actor.bytes[0x09] < battle_width_ &&
               actor.bytes[0x0a] < battle_height_) {
      target_x = actor.bytes[0x09];
      target_y = actor.bytes[0x0a];
    }
  } else if (mode == 1 || mode == 3) {
    auto best = std::numeric_limits<int>::max();
    const std::int32_t first = acting_friendly ? 0x23 : 0;
    const std::int32_t limit = acting_friendly
                                   ? static_cast<std::int32_t>(battle_actors_.size())
                                   : 0x23;
    for (std::int32_t candidate = first; candidate < limit; ++candidate) {
      if (!valid_opponent(candidate)) continue;
      const auto& target = battle_actors_[candidate];
      const auto distance = std::abs(static_cast<int>(target.x) - actor.x) +
                            std::abs(static_cast<int>(target.y) - actor.y);
      if (distance < best) {
        best = distance;
        target_slot = candidate;
      }
    }
  } else if (mode == 2) {
    battle_ai_slot_ = -1;
    battle_selected_slot_ = -1;
    return false;
  }
  if (target_slot >= 0) {
    const auto& target = battle_actors_[target_slot];
    target_x = target.x;
    target_y = target.y;
  }
  battle_ai_target_slot_ = target_slot;
  battle_ai_target_x_ = target_x;
  battle_ai_target_y_ = target_y;
  if (target_x < 0 || target_y < 0) {
    battle_ai_slot_ = -1;
    battle_selected_slot_ = -1;
    return false;
  }

  rebuild_battle_attack_cells(slot);
  if (target_slot >= 0 && battle_attack_reaches(
          slot, actor.x, actor.y, target_slot)) {
    begin_battle_attack(target_slot);
    return true;
  }

  const auto cell_count = static_cast<std::size_t>(battle_width_) * battle_height_;
  battle_move_costs_.assign(cell_count, 0xff);
  battle_move_cells_.assign(cell_count, 0);
  battle_attack_cells_.assign(cell_count, 0);
  const auto origin = static_cast<std::size_t>(actor.y) * battle_width_ + actor.x;
  battle_move_costs_[origin] = 0;
  const auto budget = battle_movement_budget(slot);
  static constexpr std::array<std::array<int, 2>, 4> kDirections{{
      {{0, -1}}, {{1, 0}}, {{0, 1}}, {{-1, 0}}}};
  for (std::uint32_t wave = 0; wave < budget; ++wave) {
    for (std::int32_t y = 0; y < battle_height_; ++y) {
      for (std::int32_t x = 0; x < battle_width_; ++x) {
        const auto index = static_cast<std::size_t>(y) * battle_width_ + x;
        if (battle_move_costs_[index] != wave) continue;
        if (index != origin) {
          bool opponent_adjacent = false;
          for (const auto& delta : kDirections) {
            const auto nx = x + delta[0], ny = y + delta[1];
            if (nx < 0 || ny < 0 || nx >= battle_width_ ||
                ny >= battle_height_) continue;
            const auto marker = battle_occupancy_[
                static_cast<std::size_t>(ny) * battle_width_ + nx];
            if (marker != 0xff &&
                (acting_friendly ? marker >= 0x23 : marker < 0x23)) {
              opponent_adjacent = true;
            }
          }
          if (opponent_adjacent &&
              !battle_actor_has_equipment_category(slot, 0x21)) continue;
        }
        for (const auto& delta : kDirections) {
          const auto nx = x + delta[0], ny = y + delta[1];
          if (nx < 0 || ny < 0 || nx >= battle_width_ ||
              ny >= battle_height_) continue;
          const auto next = static_cast<std::size_t>(ny) * battle_width_ + nx;
          if (battle_move_costs_[next] != 0xff ||
              battle_occupancy_[next] != 0xff) continue;
          const auto step = battle_terrain_cost(slot, battle_terrain_[next]);
          if (step == 0xff || wave + step > budget) continue;
          battle_move_costs_[next] = static_cast<std::uint8_t>(wave + step);
          battle_move_cells_[next] = 1;
        }
      }
    }
  }

  auto best_x = -1, best_y = -1;
  auto best_distance = std::numeric_limits<int>::max();
  for (std::int32_t y = 0; y < battle_height_; ++y) {
    for (std::int32_t x = 0; x < battle_width_; ++x) {
      const auto index = static_cast<std::size_t>(y) * battle_width_ + x;
      if (battle_move_costs_[index] == 0xff ||
          battle_occupancy_[index] != 0xff) continue;
      const auto distance = std::abs(x - target_x) + std::abs(y - target_y);
      const bool attackable = target_slot >= 0 &&
                              battle_attack_reaches(slot, x, y, target_slot);
      const auto rank = attackable ? distance : distance + battle_width_ +
                                                        battle_height_;
      if (rank < best_distance) {
        best_distance = rank;
        best_x = x;
        best_y = y;
      }
    }
  }
  if (best_x < 0 || best_y < 0 || (best_x == actor.x && best_y == actor.y)) {
    battle_move_cells_.clear();
    battle_move_costs_.clear();
    if (target_slot >= 0 && battle_attack_reaches(
            slot, actor.x, actor.y, target_slot)) {
      rebuild_battle_attack_cells(slot);
      begin_battle_attack(target_slot);
      return true;
    }
    battle_ai_slot_ = -1;
    battle_selected_slot_ = -1;
    return false;
  }

  std::vector<std::uint8_t> reverse;
  auto current_x = best_x;
  auto current_y = best_y;
  for (int guard = 0; guard < battle_width_ * battle_height_; ++guard) {
    if (current_x == actor.x && current_y == actor.y) break;
    const auto current_cost = battle_move_costs_[
        static_cast<std::size_t>(current_y) * battle_width_ + current_x];
    auto chosen = -1;
    auto chosen_cost = current_cost;
    for (int direction = 0; direction < 4; ++direction) {
      const auto nx = current_x + kDirections[direction][0];
      const auto ny = current_y + kDirections[direction][1];
      if (nx < 0 || ny < 0 || nx >= battle_width_ ||
          ny >= battle_height_) continue;
      const auto cost = battle_move_costs_[
          static_cast<std::size_t>(ny) * battle_width_ + nx];
      if (cost < chosen_cost) {
        chosen_cost = cost;
        chosen = direction;
      }
    }
    if (chosen < 0) break;
    reverse.push_back(static_cast<std::uint8_t>((chosen + 2) & 3));
    current_x += kDirections[chosen][0];
    current_y += kDirections[chosen][1];
  }
  if (current_x != actor.x || current_y != actor.y || reverse.empty()) {
    battle_move_cells_.clear();
    battle_move_costs_.clear();
    battle_ai_slot_ = -1;
    battle_selected_slot_ = -1;
    return false;
  }

  battle_path_.assign(reverse.rbegin(), reverse.rend());
  battle_path_offset_ = 0;
  battle_step_frame_ = 0;
  battle_destination_x_ = best_x;
  battle_destination_y_ = best_y;
  battle_move_cells_.clear();
  battle_move_costs_.clear();
  battle_attack_cells_.clear();
  battle_occupancy_[origin] = 0xff;
  actor.direction = battle_path_.front();
  actor.bytes[0x0f] = actor.direction;
  if (actor.direction == 1) actor.bytes[0x0d] |= 8;
  else if (actor.direction == 3) actor.bytes[0x0d] &= static_cast<std::uint8_t>(~8);
  battle_actor_draw_x_ = actor.x * 0x30;
  battle_actor_draw_y_ = actor.y * 0x30;
  battle_phase_ = 2;
  battle_next_tick_ms_ = update_ms_ + 50;
  return true;
}

void StoryRuntime::finish_battle_ai_actor(std::int32_t acted_slot) noexcept {
  if (acted_slot >= 0 &&
      acted_slot < static_cast<std::int32_t>(battle_actors_.size())) {
    auto& actor = battle_actors_[acted_slot];
    actor.bytes[0x0d] |= 2;
    actor.flags = actor.bytes[0x0d];
  }
  if (battle_ai_order_offset_ < battle_ai_order_.size()) ++battle_ai_order_offset_;
  battle_ai_slot_ = -1;
  battle_ai_target_slot_ = -1;
  battle_ai_target_x_ = -1;
  battle_ai_target_y_ = -1;
  battle_next_tick_ms_ = update_ms_ + 120;
}

void StoryRuntime::update_battle_ai() noexcept {
  if (!battle_ai_active_ || battle_phase_ == 2 || battle_phase_ == 5 ||
      battle_phase_ == 6 || battle_phase_ == 7) return;
  if (static_cast<std::int32_t>(update_ms_ - battle_next_tick_ms_) < 0) return;
  while (battle_ai_order_offset_ < battle_ai_order_.size()) {
    const auto slot = static_cast<std::int32_t>(
        battle_ai_order_[battle_ai_order_offset_]);
    auto& actor = battle_actors_[slot];
    if (actor.status_class != 2 || actor.hp == 0 || actor.action_mode == 7 ||
        (actor.bytes[0x0d] & 0x06) != 0) {
      actor.bytes[0x0d] |= 2;
      actor.flags = actor.bytes[0x0d];
      ++battle_ai_order_offset_;
      continue;
    }
    if (begin_battle_ai_actor(slot)) return;
    actor.bytes[0x0d] |= 2;
    actor.flags = actor.bytes[0x0d];
    ++battle_ai_order_offset_;
  }
  if (battle_ai_friendly_) finish_friendly_turn();
  else finish_enemy_turn();
}

void StoryRuntime::select_battle_actor(std::int32_t slot) noexcept {
  if (battle_ai_active_) return;
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) return;
  const auto& actor = battle_actors_[slot];
  if (slot >= 0x23 || actor.status_class != 2 ||
      actor.x >= battle_width_ || actor.y >= battle_height_) return;
  const auto cell_count = static_cast<std::size_t>(battle_width_) * battle_height_;
  battle_move_costs_.assign(cell_count, 0xff);
  battle_move_cells_.assign(cell_count, 0);
  battle_attack_cells_.assign(cell_count, 0);
  battle_selected_slot_ = slot;
  battle_phase_ = 1;
  battle_action_menu_visible_ = false;
  battle_action_menu_hovered_ = -1;
  battle_action_menu_pressed_ = -1;
  battle_strategy_menu_visible_ = false;
  battle_strategy_menu_commands_.clear();
  battle_strategy_menu_selected_row_ = -1;
  battle_strategy_menu_hovered_row_ = -1;
  battle_strategy_menu_pressed_row_ = -1;
  battle_strategy_menu_scroll_row_ = 0;
  battle_strategy_menu_cancel_hovered_ = false;
  battle_strategy_menu_cancel_pressed_ = false;
  battle_item_menu_visible_ = false;
  battle_item_menu_items_.clear();
  battle_item_menu_selected_row_ = -1;
  battle_item_menu_hovered_row_ = -1;
  battle_item_menu_pressed_row_ = -1;
  battle_item_menu_scroll_row_ = 0;
  battle_item_menu_cancel_hovered_ = false;
  battle_item_menu_cancel_pressed_ = false;
  battle_item_menu_target_active_ = false;
  battle_item_menu_selected_item_ = -1;
  battle_item_menu_target_cells_.clear();
  battle_strategy_detail_visible_ = false;
  battle_strategy_detail_effect_id_ = -1;
  battle_strategy_detail_confirm_hovered_ = false;
  battle_strategy_detail_confirm_pressed_ = false;
  battle_origin_x_ = actor.x;
  battle_origin_y_ = actor.y;
  battle_origin_direction_ = actor.direction;
  battle_destination_x_ = actor.x;
  battle_destination_y_ = actor.y;
  battle_actor_draw_x_ = actor.x * 0x30;
  battle_actor_draw_y_ = actor.y * 0x30;
  battle_move_costs_[static_cast<std::size_t>(actor.y) * battle_width_ + actor.x] = 0;
  battle_move_cells_[static_cast<std::size_t>(actor.y) * battle_width_ + actor.x] = 1;

  static constexpr std::array<std::array<int, 2>, 4> kDirections{{
      {{0, -1}}, {{1, 0}}, {{0, 1}}, {{-1, 0}}}};
  const auto budget = battle_movement_budget(slot);
  for (std::uint32_t wave = 0; wave < budget; ++wave) {
    for (std::int32_t y = 0; y < battle_height_; ++y) {
      for (std::int32_t x = 0; x < battle_width_; ++x) {
        const auto index = static_cast<std::size_t>(y) * battle_width_ + x;
        if (battle_move_costs_[index] != wave) continue;
        if (index != static_cast<std::size_t>(actor.y) * battle_width_ + actor.x) {
          bool enemy_adjacent = false;
          for (const auto& delta : kDirections) {
            const auto nx = x + delta[0], ny = y + delta[1];
            if (nx < 0 || ny < 0 || nx >= battle_width_ || ny >= battle_height_) continue;
            const auto marker = battle_occupancy_[static_cast<std::size_t>(ny) *
                                                  battle_width_ + nx];
            if (marker != 0xff && marker >= 0x23) enemy_adjacent = true;
          }
          if (enemy_adjacent && !battle_actor_has_equipment_category(slot, 0x21)) continue;
        }
        for (const auto& delta : kDirections) {
          const auto nx = x + delta[0], ny = y + delta[1];
          if (nx < 0 || ny < 0 || nx >= battle_width_ || ny >= battle_height_) continue;
          const auto next = static_cast<std::size_t>(ny) * battle_width_ + nx;
          if (battle_move_costs_[next] != 0xff) continue;
          const auto terrain = battle_terrain_[next];
          const auto step = battle_terrain_cost(slot, terrain);
          if (step == 0xff || wave + step > budget) continue;
          const auto marker = battle_occupancy_[next];
          if (marker != 0xff) continue;
          battle_move_costs_[next] = static_cast<std::uint8_t>(wave + step);
          battle_move_cells_[next] = 1;
        }
      }
    }
  }

  rebuild_battle_attack_cells(slot);
}

void StoryRuntime::rebuild_battle_attack_cells(std::int32_t slot) noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) return;
  const auto& actor = battle_actors_[slot];
  const auto cell_count = static_cast<std::size_t>(battle_width_) * battle_height_;
  battle_attack_cells_.assign(cell_count, 0);
  if (actor.class_id >= class_attack_ranges_.size()) return;
  auto attack_range = class_attack_ranges_[actor.class_id];
  const auto& character = characters_[actor.unit_id & 0x1ff];
  for (std::size_t index = 0; index < 3; ++index) {
    const auto item_id = character[0x2e + index * 3];
    if (item_id == 0xff) continue;
    const auto& item = equipment_items_[item_id];
    if (index < 2 && item[1] < 18 && (item[1] & 1) != 0 && item[2] == 42) {
      attack_range = item[3];
    }
    if (index == 2 && item[1] == 42) attack_range = item[4] | (item[5] << 8);
  }
  if (attack_range != 0xff) {
    const auto shape = static_cast<std::size_t>(attack_range & 0x7f);
    if (shape < target_shapes_.size()) {
      if (target_shape_full_[shape]) {
        battle_attack_cells_.assign(cell_count, 1);
      } else {
        for (const auto& offset : target_shapes_[shape]) {
          const auto x = static_cast<int>(actor.x) + offset[0];
          const auto y = static_cast<int>(actor.y) + offset[1];
          if (x >= 0 && y >= 0 && x < battle_width_ && y < battle_height_) {
            battle_attack_cells_[static_cast<std::size_t>(y) * battle_width_ + x] = 1;
          }
        }
      }
    }
  }
}

bool StoryRuntime::battle_actor_can_attack(std::int32_t slot) const noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      battle_attack_cells_.size() !=
          static_cast<std::size_t>(battle_width_) * battle_height_) {
    return false;
  }
  for (std::int32_t y = 0; y < battle_height_; ++y) {
    for (std::int32_t x = 0; x < battle_width_; ++x) {
      const auto cell = static_cast<std::size_t>(y) * battle_width_ + x;
      if (battle_attack_cells_[cell] == 0 || battle_occupancy_[cell] == 0xff) continue;
      const auto target = battle_occupancy_[cell];
      if (target >= battle_actors_.size()) continue;
      const auto& actor = battle_actors_[target];
      if (actor.status_class == 2 && target >= 0x23) return true;
    }
  }
  return false;
}

std::vector<std::uint8_t> StoryRuntime::available_battle_strategy_commands(
    std::int32_t slot) const noexcept {
  std::array<bool, 68> available{};
  if (!effect_learning_loaded_ || slot < 0 ||
      slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return {};
  }
  const auto& actor = battle_actors_[slot];
  if (actor.class_id >= 0x35 || actor.level == 0) return {};

  // DAT_004AF4C0 stores effect metadata in bytes 0x00..0x10 followed by one
  // learning level for each of the 53 native classes. 0x465A40 indexes the
  // class column with a +0x11 bias.
  const auto grant_class = [this, &available](std::uint8_t class_id,
                                               std::uint8_t level) {
    if (class_id >= 0x35) return;
    for (std::size_t command = 0; command < available.size(); ++command) {
      const auto required = effect_learning_[command][0x11 + class_id];
      if (required != 0 && required <= level) available[command] = true;
    }
  };
  grant_class(actor.class_id, actor.level);

  // 0x407A09 accepts 遁甲天书 (item 78) in the auxiliary slot or the same
  // effect category on either of the first two equipment slots. 0x465A40 then
  // unions the learned commands of the four cardinally adjacent records.
  if (battle_actor_has_equipment_category(slot, 0x33) &&
      battle_occupancy_.size() ==
          static_cast<std::size_t>(battle_width_) * battle_height_) {
    static constexpr std::array<std::array<int, 2>, 4> kDirections{{
        {{0, -1}}, {{1, 0}}, {{0, 1}}, {{-1, 0}}}};
    for (const auto& direction : kDirections) {
      const auto x = static_cast<std::int32_t>(actor.x) + direction[0];
      const auto y = static_cast<std::int32_t>(actor.y) + direction[1];
      if (x < 0 || y < 0 || x >= battle_width_ || y >= battle_height_) continue;
      const auto marker =
          battle_occupancy_[static_cast<std::size_t>(y) * battle_width_ + x];
      if (marker == 0xff || marker >= battle_actors_.size()) continue;
      const auto& adjacent = battle_actors_[marker];
      grant_class(adjacent.class_id, adjacent.level);
    }
  }

  std::vector<std::uint8_t> commands;
  for (std::size_t command = 0; command < available.size(); ++command) {
    if (available[command]) {
      commands.push_back(static_cast<std::uint8_t>(command));
    }
  }
  return commands;
}

bool StoryRuntime::battle_actor_can_use_strategy(std::int32_t slot) const noexcept {
  return !available_battle_strategy_commands(slot).empty();
}

bool StoryRuntime::battle_actor_can_use_item(std::int32_t slot) const noexcept {
  if (!item_definitions_loaded_ || slot < 0 ||
      slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return false;
  }
  const auto& actor = battle_actors_[slot];
  if (slot >= 0x23 || actor.status_class != 2 || actor.hp == 0) return false;
  return std::any_of(consumable_stock_.begin(), consumable_stock_.end(),
                     [](std::uint8_t stock) { return stock != 0; });
}

std::int32_t StoryRuntime::battle_strategy_target_cell(
    std::int32_t index) const noexcept {
  if (index < 0 ||
      index >= static_cast<std::int32_t>(battle_strategy_target_cells_.size())) {
    return 0;
  }
  return battle_strategy_target_cells_[static_cast<std::size_t>(index)] != 0 ? 1 : 0;
}

std::int32_t StoryRuntime::battle_strategy_result_target_slot(
    std::int32_t index) const noexcept {
  return index >= 0 &&
                 index < static_cast<std::int32_t>(
                             battle_strategy_result_slots_.size())
             ? battle_strategy_result_slots_[static_cast<std::size_t>(index)]
             : -1;
}

std::int32_t StoryRuntime::battle_strategy_result_hp_delta(
    std::int32_t index) const noexcept {
  return index >= 0 &&
                 index < static_cast<std::int32_t>(
                             battle_strategy_result_hp_deltas_.size())
             ? battle_strategy_result_hp_deltas_[static_cast<std::size_t>(index)]
             : 0;
}

std::int32_t StoryRuntime::battle_strategy_result_mp_delta(
    std::int32_t index) const noexcept {
  return index >= 0 &&
                 index < static_cast<std::int32_t>(
                             battle_strategy_result_mp_deltas_.size())
             ? battle_strategy_result_mp_deltas_[static_cast<std::size_t>(index)]
             : 0;
}

std::int32_t StoryRuntime::battle_weather_current_selector() const noexcept {
  return scenario_config_[0x04];
}

std::int32_t StoryRuntime::native_weather_selector_index(
    std::int32_t selector) const noexcept {
  const auto base = static_cast<std::int32_t>(scenario_config_[0x11]) *
                    kNativeWeatherRowSize;
  const auto table_value = [base](std::int32_t index) noexcept {
    const auto offset = base + index;
    return offset >= 0 && offset < static_cast<std::int32_t>(kNativeWeatherTable.size())
               ? static_cast<std::int32_t>(kNativeWeatherTable[static_cast<std::size_t>(offset)])
               : 0;
  };
  if (selector < 2) {
    for (std::int32_t index = 0; index < kNativeWeatherRowSize; ++index) {
      if (table_value(index) == selector) return index;
    }
    return kNativeWeatherRowSize;
  }
  for (std::int32_t candidate = kNativeWeatherRowSize; candidate != 0; --candidate) {
    const auto value = table_value(candidate);
    if (value == 2 || value == 3 || value == 4) return candidate - 1;
  }
  return 0;
}

std::int32_t StoryRuntime::native_weather_display_index() const noexcept {
  const auto offset = static_cast<std::int32_t>(scenario_config_[0x04]) +
                      static_cast<std::int32_t>(scenario_config_[0x11]) *
                          kNativeWeatherRowSize;
  return offset >= 0 && offset < static_cast<std::int32_t>(kNativeWeatherTable.size())
             ? static_cast<std::int32_t>(kNativeWeatherTable[static_cast<std::size_t>(offset)])
             : 0;
}

std::int32_t StoryRuntime::battle_weather_display_index() const noexcept {
  return native_weather_display_index();
}

void StoryRuntime::apply_battle_weather_selection(
    std::uint8_t requested) noexcept {
  const auto previous_display = native_weather_display_index();
  const auto roll = static_cast<std::int32_t>(battle_random_draw() % 8);
  auto next = static_cast<std::int32_t>(scenario_config_[0x04]) + 1;
  if (requested < 6) {
    scenario_config_[0x04] = requested;
  } else {
    if (roll < next) {
      --next;
    } else if (next < roll) {
      ++next;
    }
    if (next == 0) {
      scenario_config_[0x04] = 5;
    } else if (next == 7) {
      scenario_config_[0x04] = 0;
    } else {
      scenario_config_[0x04] = static_cast<std::uint8_t>(next - 1);
    }
  }
  const auto display = native_weather_display_index();
  if (display == previous_display) return;
  battle_weather_animation_active_ = true;
  battle_weather_next_tick_ms_ = update_ms_ + kNativeWeatherTimerMs;
  battle_weather_frame_ = 0;
  battle_weather_transition_entry_ = display + 0x34;
  ++battle_weather_transition_serial_;
}

void StoryRuntime::update_battle_weather(std::uint32_t now_ms) noexcept {
  if (!battle_weather_animation_active_) return;
  if (static_cast<std::int32_t>(now_ms - battle_weather_next_tick_ms_) < 0) return;
  battle_weather_frame_ = (battle_weather_frame_ + 1) & 3;
  battle_weather_next_tick_ms_ = now_ms + kNativeWeatherTimerMs;
}

std::int32_t StoryRuntime::battle_strategy_menu_effect_id(
    std::int32_t index) const noexcept {
  if (index < 0 ||
      index >= static_cast<std::int32_t>(battle_strategy_menu_commands_.size())) {
    return -1;
  }
  return battle_strategy_menu_commands_[static_cast<std::size_t>(index)];
}

std::int32_t StoryRuntime::unit_info_strategy_count(
    std::int32_t slot) const noexcept {
  return static_cast<std::int32_t>(
      available_battle_strategy_commands(slot).size());
}

std::int32_t StoryRuntime::unit_info_strategy_effect_id(
    std::int32_t slot, std::int32_t index) const noexcept {
  if (index < 0) return -1;
  const auto commands = available_battle_strategy_commands(slot);
  return index < static_cast<std::int32_t>(commands.size())
             ? static_cast<std::int32_t>(commands[static_cast<std::size_t>(index)])
             : -1;
}

std::int32_t StoryRuntime::unit_info_biography_message_id(
    std::int32_t slot) const noexcept {
  if (slot < 0 ||
      slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return -1;
  }
  const auto unit_id = battle_actors_[static_cast<std::size_t>(slot)].unit_id;
  // 0x4783C1 calls 0x40BFE8(unit_id), whose 0xAE bound selects local IMSG
  // 0x1C2 + unit_id. Larger synthetic records must leave control 0x5A6 empty.
  return unit_id < 0xae ? static_cast<std::int32_t>(0x1c2 + unit_id) : -1;
}

std::int32_t StoryRuntime::battle_strategy_menu_mp() const noexcept {
  if (battle_selected_slot_ < 0 ||
      battle_selected_slot_ >= static_cast<std::int32_t>(battle_actors_.size())) {
    return 0;
  }
  return static_cast<std::int32_t>(battle_actors_[battle_selected_slot_].mp);
}

std::int32_t StoryRuntime::battle_strategy_menu_max_mp() const noexcept {
  if (battle_selected_slot_ < 0 ||
      battle_selected_slot_ >= static_cast<std::int32_t>(battle_actors_.size())) {
    return 0;
  }
  return static_cast<std::int32_t>(
      battle_actors_[battle_selected_slot_].max_mp);
}

std::int32_t StoryRuntime::battle_item_menu_item(std::int32_t row) const noexcept {
  if (row < 0 ||
      row >= static_cast<std::int32_t>(battle_item_menu_items_.size())) {
    return -1;
  }
  return battle_item_menu_items_[static_cast<std::size_t>(row)];
}

std::int32_t StoryRuntime::battle_item_menu_list_height() const noexcept {
  // Resource 242's ListView grows to header + one 17px row per stocked item,
  // while the parent dialog remains 261x278 and clips the excess.
  return std::max(101, 16 + battle_item_menu_count() * 17) + 4;
}

std::int32_t StoryRuntime::battle_item_menu_row_category(
    std::int32_t row) const noexcept {
  const auto item = battle_item_menu_item(row);
  return item >= 0 && item < static_cast<std::int32_t>(item_definitions_.size())
             ? item_definitions_[static_cast<std::size_t>(item)][0x11]
             : -1;
}

std::int32_t StoryRuntime::battle_item_menu_row_icon(
    std::int32_t row) const noexcept {
  // The live 0x486710 ItemIcon image-list index is item id * 2. Item 87 is
  // captured as ItemIcon.dll resource 0174 in the native keyboard validation.
  const auto item = battle_item_menu_item(row);
  return item >= 0 && item <= 0x7f ? item * 2 : -1;
}

std::int32_t StoryRuntime::battle_item_menu_row_stock(
    std::int32_t row) const noexcept {
  const auto item = battle_item_menu_item(row);
  const auto index = item - 87;
  return index >= 0 && index < static_cast<std::int32_t>(consumable_stock_.size())
             ? consumable_stock_[static_cast<std::size_t>(index)]
             : 0;
}

bool StoryRuntime::battle_item_menu_row_enabled(std::int32_t row) const noexcept {
  return battle_item_menu_row_stock(row) > 0;
}

const std::uint8_t* StoryRuntime::battle_item_menu_row_name(
    std::int32_t row) const noexcept {
  const auto item = battle_item_menu_item(row);
  return item >= 0 && item < static_cast<std::int32_t>(item_definitions_.size())
             ? item_definitions_[static_cast<std::size_t>(item)].data()
             : nullptr;
}

std::int32_t StoryRuntime::battle_item_menu_row_name_size(
    std::int32_t row) const noexcept {
  const auto* name = battle_item_menu_row_name(row);
  if (name == nullptr) return 0;
  std::int32_t size = 0;
  while (size < 0x11 && name[size] != 0) ++size;
  return size;
}

bool StoryRuntime::scroll_battle_item_menu(std::int32_t direction) noexcept {
  if (!battle_item_menu_visible_ || direction == 0) return false;
  // The native ListView client starts at menu-client (5,8), reserves a
  // 16-pixel header, and is clipped by the 272-pixel dialog client. The full
  // rows below that clip define the owner-drawn scroll range.
  constexpr std::int32_t kRowsTop = 3 + 3 + 2 + 16;
  constexpr std::int32_t kDialogClientBottom = 3 + 272;
  const auto visible = std::max(
      1, (kDialogClientBottom - kRowsTop) / 17);
  const auto maximum = std::max(0, battle_item_menu_count() - visible);
  const auto next = std::clamp(
      battle_item_menu_scroll_row_ + (direction < 0 ? -1 : 1), 0, maximum);
  if (next == battle_item_menu_scroll_row_) return false;
  battle_item_menu_scroll_row_ = next;
  battle_item_menu_hovered_row_ = -1;
  battle_item_menu_pressed_row_ = -1;
  battle_item_menu_cancel_hovered_ = false;
  battle_item_menu_cancel_pressed_ = false;
  return true;
}

void StoryRuntime::open_battle_item_menu() noexcept {
  if (battle_ai_active_ || !battle_actor_can_use_item(battle_selected_slot_) ||
      battle_occupancy_.size() !=
          static_cast<std::size_t>(battle_width_) * battle_height_) {
    return;
  }
  battle_item_menu_items_.clear();
  for (std::int32_t index = 0;
       index < static_cast<std::int32_t>(consumable_stock_.size()); ++index) {
    if (consumable_stock_[static_cast<std::size_t>(index)] != 0) {
      battle_item_menu_items_.push_back(static_cast<std::uint8_t>(87 + index));
    }
  }
  if (battle_item_menu_items_.empty()) return;
  battle_item_menu_visible_ = true;
  battle_item_menu_selected_row_ = -1;
  battle_item_menu_hovered_row_ = -1;
  battle_item_menu_pressed_row_ = -1;
  battle_item_menu_scroll_row_ = 0;
  battle_item_menu_cancel_hovered_ = false;
  battle_item_menu_cancel_pressed_ = false;
  battle_action_menu_visible_ = false;
  battle_action_menu_hovered_ = -1;
  battle_action_menu_pressed_ = -1;
  battle_strategy_menu_visible_ = false;
  layout_battle_item_menu();
}

void StoryRuntime::layout_battle_item_menu() noexcept {
  // Resource 242 is opened by 0x46EAFC/0x46EBA9 at a fixed native client
  // position; unlike Resource 279 it is not anchored to the selected unit.
  battle_item_menu_x_ = 0x10;
  battle_item_menu_y_ = 0x38;
}

void StoryRuntime::close_battle_item_menu(bool restore_action_menu) noexcept {
  battle_item_menu_visible_ = false;
  battle_item_menu_items_.clear();
  battle_item_menu_selected_row_ = -1;
  battle_item_menu_hovered_row_ = -1;
  battle_item_menu_pressed_row_ = -1;
  battle_item_menu_scroll_row_ = 0;
  battle_item_menu_cancel_hovered_ = false;
  battle_item_menu_cancel_pressed_ = false;
  battle_item_menu_target_active_ = false;
  battle_item_menu_selected_item_ = -1;
  battle_item_menu_target_cells_.clear();
  if (restore_action_menu && battle_selected_slot_ >= 0) {
    prepare_battle_action_menu();
  }
}

std::int32_t StoryRuntime::battle_item_menu_row_at(
    std::int32_t client_x, std::int32_t client_y) const noexcept {
  if (!battle_item_menu_visible_) return -1;
  const auto local_x = client_x - battle_item_menu_x_;
  const auto local_y = client_y - battle_item_menu_y_;
  // Dialog-client origin is (3,3). The ListView outer rectangle starts at
  // (0,3), has a two-pixel border, and its rows begin after a 16-pixel header.
  constexpr std::int32_t kListClientX = 3 + 0 + 2;
  constexpr std::int32_t kListClientY = 3 + 3 + 2;
  constexpr std::int32_t kHeaderHeight = 16;
  constexpr std::int32_t kListClientWidth = 237;
  constexpr std::int32_t kDialogClientBottom = 3 + 272;
  constexpr std::int32_t kRowsTop = kListClientY + kHeaderHeight;
  if (local_x < kListClientX || local_x >= kListClientX + kListClientWidth ||
      local_y < kRowsTop || local_y >= kDialogClientBottom) {
    return -1;
  }
  const auto visual_row = (local_y - kRowsTop) / 17;
  if (visual_row < 0 ||
      kRowsTop + (visual_row + 1) * 17 > kDialogClientBottom) {
    return -1;
  }
  const auto row = battle_item_menu_scroll_row_ + visual_row;
  return row >= 0 && row < battle_item_menu_count() ? row : -1;
}

std::int32_t StoryRuntime::battle_item_menu_target_cell(
    std::int32_t index) const noexcept {
  return index >= 0 &&
                 index < static_cast<std::int32_t>(
                             battle_item_menu_target_cells_.size())
             ? battle_item_menu_target_cells_[static_cast<std::size_t>(index)]
             : 0;
}

bool StoryRuntime::begin_battle_item_target(std::int32_t row) noexcept {
  if (!battle_item_menu_visible_ || battle_phase_ != 3 ||
      battle_selected_slot_ < 0 ||
      row < 0 || row >= battle_item_menu_count()) {
    return false;
  }
  const auto item_id = battle_item_menu_item(row);
  if (item_id < 0 ||
      item_id >= static_cast<std::int32_t>(item_definitions_.size())) {
    return false;
  }
  const auto category = item_definitions_[static_cast<std::size_t>(item_id)][0x11];
  battle_item_menu_target_cells_.assign(
      static_cast<std::size_t>(battle_width_) * battle_height_, 0);
  for (std::size_t index = 0; index < battle_occupancy_.size(); ++index) {
    const auto marker = battle_occupancy_[index];
    if (marker == 0xff || marker >= battle_actors_.size()) continue;
    const auto& target = battle_actors_[marker];
    if (marker >= 0x23 || target.status_class != 2 || target.hp == 0) continue;
    bool eligible = true;
    switch (category) {
      case 63: eligible = target.hp < target.max_hp; break;
      case 64: eligible = target.mp < target.max_mp; break;
      case 65: eligible = (target.status_flags & 8) != 0; break;
      case 66: eligible = (target.status_flags & 16) != 0; break;
      case 67: eligible = (target.status_flags & 2) != 0; break;
      case 68: eligible = (target.status_flags & 4) != 0; break;
      case 69: eligible = (target.status_flags & 30) != 0; break;
      case 70:
      case 71:
      case 72:
      case 73:
      case 74:
      case 75:
      case 76: eligible = true; break;
      default: eligible = false; break;
    }
    if (eligible) battle_item_menu_target_cells_[index] = 1;
  }
  if (std::none_of(battle_item_menu_target_cells_.begin(),
                   battle_item_menu_target_cells_.end(),
                   [](std::uint8_t value) { return value != 0; })) {
    battle_item_menu_target_cells_.clear();
    ++battle_item_menu_invalid_serial_;
    return false;
  }
  battle_item_menu_selected_row_ = row;
  battle_item_menu_selected_item_ = item_id;
  battle_item_menu_visible_ = false;
  battle_item_menu_target_active_ = true;
  battle_hover_x_ = -1;
  battle_hover_y_ = -1;
  battle_hover_slot_ = -1;
  return true;
}

void StoryRuntime::cancel_battle_item_target(bool restore_item_menu) noexcept {
  battle_item_menu_target_active_ = false;
  battle_item_menu_target_cells_.clear();
  battle_item_menu_selected_item_ = -1;
  battle_hover_x_ = -1;
  battle_hover_y_ = -1;
  battle_hover_slot_ = -1;
  if (restore_item_menu && battle_item_menu_count() != 0) {
    battle_item_menu_visible_ = true;
    layout_battle_item_menu();
  }
}

bool StoryRuntime::apply_battle_item(std::int32_t item_id,
                                     std::int32_t target_slot) noexcept {
  if (item_id < 0 ||
      item_id >= static_cast<std::int32_t>(item_definitions_.size()) ||
      target_slot < 0 ||
      target_slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return false;
  }
  const auto stock_index = item_id - 87;
  if (stock_index < 0 ||
      stock_index >= static_cast<std::int32_t>(consumable_stock_.size()) ||
      consumable_stock_[static_cast<std::size_t>(stock_index)] == 0) {
    return false;
  }
  auto& target = battle_actors_[target_slot];
  if (target_slot >= 0x23 || target.status_class != 2 || target.hp == 0) {
    return false;
  }
  const auto& definition = item_definitions_[static_cast<std::size_t>(item_id)];
  const auto category = definition[0x11];
  const auto item_value = definition[0x14];
  const auto before_hp = target.hp;
  const auto before_mp = target.mp;
  const auto max_hp = character_maximum_hp(characters_[target.unit_id & 0x1ff]);
  const auto max_mp = character_maximum_mp(characters_[target.unit_id & 0x1ff]);
  std::uint32_t hp_delta = 0;
  std::uint32_t mp_delta = 0;
  bool success = false;
  switch (category) {
    case 63: {
      const auto requested = item_value == 0xff
                                 ? max_hp - std::min(max_hp, target.hp)
                                 : static_cast<std::uint32_t>(item_value);
      hp_delta = std::min(requested,
                          max_hp > target.hp ? max_hp - target.hp : 0);
      success = hp_delta != 0;
      break;
    }
    case 64: {
      const auto requested = item_value == 0xff
                                 ? max_mp - std::min(max_mp, target.mp)
                                 : static_cast<std::uint32_t>(item_value);
      mp_delta = std::min(requested,
                          max_mp > target.mp ? max_mp - target.mp : 0);
      success = mp_delta != 0;
      break;
    }
    case 65:
    case 66:
    case 67:
    case 68:
    case 69: {
      const auto mask = category == 65 ? std::uint8_t{8}
                        : category == 66 ? std::uint8_t{16}
                        : category == 67 ? std::uint8_t{2}
                        : category == 68 ? std::uint8_t{4}
                                           : std::uint8_t{30};
      success = (target.status_flags & mask) != 0;
      if (success) {
        target.bytes[0x1e] &= static_cast<std::uint8_t>(~mask);
        target.status_flags = target.bytes[0x1e];
      }
      break;
    }
    case 70:
    case 71:
    case 72:
    case 73:
    case 74: {
      const auto attribute = category - 70;
      const auto gain = std::max<std::uint32_t>(1, item_value / 2);
      auto& character = characters_[target.unit_id & 0x1ff];
      const auto offset = static_cast<std::size_t>(0x15 + attribute);
      character[offset] = static_cast<std::uint8_t>(
          std::min<std::uint32_t>(0xff, character[offset] + gain));
      switch (attribute) {
        case 0: target.attack += gain; break;
        case 1: target.spirit += gain; break;
        case 2: target.defense += gain; break;
        case 3: target.agility += gain; break;
        default: target.luck += gain; break;
      }
      success = true;
      break;
    }
    case 75: {
      auto& character = characters_[target.unit_id & 0x1ff];
      const auto experience =
          static_cast<std::uint32_t>(character[0x2d]) + item_value;
      battle_stat_settlement_unit_experience_ =
          static_cast<std::int32_t>(item_value);
      battle_stat_settlement_unit_experience_before_ = character[0x2d];
      success = gain_character_unit_experience(&character, experience);
      break;
    }
    case 76: {
      auto& character = characters_[target.unit_id & 0x1ff];
      if (character[0x2b] >= class_growth_.size() - 1) return false;
      apply_class_level(&character, target.unit_id,
                        static_cast<std::uint8_t>(character[0x2b] + 1),
                        character[0x2c]);
      target.class_id = character[0x2b];
      success = true;
      break;
    }
    default: return false;
  }
  if (!success) return false;

  write_battle_actor_hp(target_slot, before_hp + hp_delta);
  write_battle_actor_mp(target_slot, before_mp + mp_delta);
  --consumable_stock_[static_cast<std::size_t>(stock_index)];
  ++battle_item_menu_result_serial_;
  battle_item_menu_result_target_ = target_slot;
  battle_item_menu_result_hp_delta_ = static_cast<std::int32_t>(hp_delta);
  battle_item_menu_result_mp_delta_ = static_cast<std::int32_t>(mp_delta);
  if (hp_delta != 0 || mp_delta != 0 || category == 75) {
    battle_stat_settlement_slot_ = target_slot;
    battle_stat_settlement_hp_gain_ = static_cast<std::int32_t>(hp_delta);
    battle_stat_settlement_mp_gain_ = static_cast<std::int32_t>(mp_delta);
    battle_stat_settlement_hp_before_ = static_cast<std::int32_t>(before_hp);
    battle_stat_settlement_mp_before_ = static_cast<std::int32_t>(before_mp);
    battle_stat_settlement_level_before_ = target.level;
    battle_stat_settlement_max_hp_before_ = static_cast<std::int32_t>(max_hp);
    battle_stat_settlement_max_mp_before_ = static_cast<std::int32_t>(max_mp);
    battle_stat_settlement_equipment0_experience_ = 0;
    battle_stat_settlement_equipment1_experience_ = 0;
    ++battle_stat_settlement_serial_;
  }
  return true;
}

bool StoryRuntime::select_battle_item_target(std::int32_t x,
                                             std::int32_t y) noexcept {
  if (!battle_item_menu_target_active_ || x < 0 || y < 0 ||
      x >= battle_width_ || y >= battle_height_ ||
      battle_item_menu_selected_item_ < 0) {
    return false;
  }
  const auto index = static_cast<std::size_t>(y) * battle_width_ + x;
  if (index >= battle_item_menu_target_cells_.size() ||
      battle_item_menu_target_cells_[index] == 0 ||
      index >= battle_occupancy_.size()) {
    ++battle_item_menu_invalid_serial_;
    return false;
  }
  const auto target_slot = battle_occupancy_[index];
  if (target_slot == 0xff || target_slot >= battle_actors_.size() ||
      !apply_battle_item(battle_item_menu_selected_item_, target_slot)) {
    ++battle_item_menu_invalid_serial_;
    return false;
  }
  const auto acted_slot = battle_selected_slot_;
  battle_item_menu_target_active_ = false;
  battle_item_menu_target_cells_.clear();
  battle_item_menu_selected_item_ = -1;
  finish_battle_action(acted_slot);
  return true;
}

bool StoryRuntime::battle_item_menu_key_down(
    std::int32_t virtual_key) noexcept {
  if (!battle_item_menu_visible_ || battle_item_menu_count() == 0) return false;
  constexpr std::int32_t vk_escape = 0x1b;
  constexpr std::int32_t vk_end = 0x23;
  constexpr std::int32_t vk_home = 0x24;
  constexpr std::int32_t vk_up = 0x26;
  constexpr std::int32_t vk_down = 0x28;
  constexpr std::int32_t vk_enter = 0x0d;
  constexpr std::int32_t vk_space = 0x20;
  if (virtual_key == vk_escape) {
    close_battle_item_menu(true);
    return true;
  }
  if (virtual_key == vk_home) {
    battle_item_menu_selected_row_ = 0;
  } else if (virtual_key == vk_end) {
    battle_item_menu_selected_row_ = battle_item_menu_count() - 1;
  } else if (virtual_key == vk_up || virtual_key == vk_down) {
    const auto direction = virtual_key == vk_up ? -1 : 1;
    if (battle_item_menu_selected_row_ < 0) {
      battle_item_menu_selected_row_ =
          direction > 0 ? 0 : battle_item_menu_count() - 1;
    } else {
      battle_item_menu_selected_row_ = std::clamp(
          battle_item_menu_selected_row_ + direction,
          0, battle_item_menu_count() - 1);
    }
  } else if (virtual_key == vk_enter || virtual_key == vk_space) {
    return battle_item_menu_selected_row_ >= 0 &&
           begin_battle_item_target(battle_item_menu_selected_row_);
  } else {
    return false;
  }
  constexpr std::int32_t kRowsTop = 3 + 3 + 2 + 16;
  constexpr std::int32_t kDialogClientBottom = 3 + 272;
  const auto visible = std::max(
      1, (kDialogClientBottom - kRowsTop) / 17);
  if (battle_item_menu_selected_row_ < battle_item_menu_scroll_row_) {
    battle_item_menu_scroll_row_ = battle_item_menu_selected_row_;
  } else if (battle_item_menu_selected_row_ >=
             battle_item_menu_scroll_row_ + visible) {
    battle_item_menu_scroll_row_ =
        battle_item_menu_selected_row_ - visible + 1;
  }
  return true;
}

void StoryRuntime::open_battle_strategy_menu() noexcept {
  if (!effect_learning_loaded_ || battle_ai_active_ || battle_selected_slot_ < 0 ||
      battle_selected_slot_ >= static_cast<std::int32_t>(battle_actors_.size()) ||
      battle_occupancy_.size() !=
          static_cast<std::size_t>(battle_width_) * battle_height_) {
    return;
  }
  battle_strategy_menu_commands_ =
      available_battle_strategy_commands(battle_selected_slot_);
  if (battle_strategy_menu_commands_.empty()) return;
  battle_action_menu_visible_ = false;
  battle_action_menu_hovered_ = -1;
  battle_action_menu_pressed_ = -1;
  battle_strategy_menu_visible_ = true;
  battle_strategy_menu_selected_row_ = -1;
  battle_strategy_menu_hovered_row_ = -1;
  battle_strategy_menu_pressed_row_ = -1;
  battle_strategy_menu_scroll_row_ = 0;
  battle_strategy_menu_cancel_hovered_ = false;
  battle_strategy_menu_cancel_pressed_ = false;
  layout_battle_strategy_menu();
}

void StoryRuntime::layout_battle_strategy_menu() noexcept {
  constexpr std::int32_t kItemHeight = 17;
  constexpr std::int32_t kItemTop = 18;
  const auto maximum_rows = battle_view_height_ / kItemHeight;
  constexpr std::int32_t kBaseListWidth = 239;
  constexpr std::int32_t kBaseListHeight = 240;
  constexpr std::int32_t kBaseWindowWidth = 248;
  constexpr std::int32_t kBaseWindowHeight = 293;
  const auto requested_rows = battle_strategy_menu_count();
  auto rows = std::min(requested_rows, maximum_rows);
  rows = std::max(rows, 5);
  const bool scroll = requested_rows > maximum_rows;
  const auto client_width = kBaseListWidth - 2;
  const auto client_height = kBaseListHeight - 2;
  const auto delta_x = scroll ? -0x10 : 0;
  const auto delta_y = rows * kItemHeight + kItemTop - client_height;
  battle_strategy_menu_width_ = kBaseWindowWidth + delta_x;
  battle_strategy_menu_height_ = kBaseWindowHeight + delta_y;
  battle_strategy_menu_list_width_ = kBaseListWidth + delta_x;
  battle_strategy_menu_list_height_ = kBaseListHeight + delta_y;
  battle_strategy_menu_cancel_x_ = 165 + delta_x;
  battle_strategy_menu_cancel_y_ = 264 + delta_y;

  const auto& actor = battle_actors_[battle_selected_slot_];
  const auto projected_x = static_cast<std::int32_t>(actor.x) * 0x30 -
                           battle_camera_x_;
  const auto projected_y = static_cast<std::int32_t>(actor.y) * 0x30 -
                           battle_camera_y_;
  battle_strategy_menu_x_ =
      projected_x < battle_view_width_ / 2
          ? projected_x + 0x40
          : projected_x - battle_strategy_menu_width_ - 0x10;
  auto local_y = projected_y -
                 (battle_strategy_menu_height_ - 0x30) / 2;
  if (local_y + battle_strategy_menu_height_ > battle_view_height_) {
    local_y = battle_view_height_ - battle_strategy_menu_height_;
  }
  local_y = std::max(local_y, 0);
  battle_strategy_menu_y_ = kBattleViewportTop + local_y;
}

void StoryRuntime::close_battle_strategy_menu(bool restore_action_menu) noexcept {
  battle_strategy_menu_visible_ = false;
  battle_strategy_detail_visible_ = false;
  battle_strategy_detail_effect_id_ = -1;
  battle_strategy_detail_confirm_hovered_ = false;
  battle_strategy_detail_confirm_pressed_ = false;
  battle_strategy_menu_commands_.clear();
  battle_strategy_menu_selected_row_ = -1;
  battle_strategy_menu_hovered_row_ = -1;
  battle_strategy_menu_pressed_row_ = -1;
  battle_strategy_menu_scroll_row_ = 0;
  battle_strategy_menu_cancel_hovered_ = false;
  battle_strategy_menu_cancel_pressed_ = false;
  if (restore_action_menu && battle_selected_slot_ >= 0) {
    prepare_battle_action_menu();
  }
}

void StoryRuntime::open_battle_strategy_detail(std::int32_t client_x,
                                               std::int32_t client_y) noexcept {
  if (!battle_strategy_menu_visible_ || battle_strategy_menu_hovered_row_ < 0 ||
      battle_strategy_menu_hovered_row_ >= battle_strategy_menu_count()) {
    return;
  }
  constexpr std::int32_t kWindowWidth = 269;
  constexpr std::int32_t kWindowHeight = 222;
  battle_strategy_detail_effect_id_ =
      battle_strategy_menu_effect_id(battle_strategy_menu_hovered_row_);
  if (battle_strategy_detail_effect_id_ < 0) return;

  // 0x46F9BA places this top-level detail window from the physical cursor and
  // desktop metrics. The result is clamped against the desktop, then converted
  // back to the shared client canvas used by both hosts.
  const auto screen_width = screen_width_ > 0 ? screen_width_ : client_width_;
  const auto screen_height = screen_height_ > 0 ? screen_height_ : client_height_;
  const auto screen_x = pointer_screen_x_ >= 0
                            ? pointer_screen_x_
                            : screen_client_origin_x_ + client_x;
  const auto screen_y = pointer_screen_y_ >= 0
                            ? pointer_screen_y_
                            : screen_client_origin_y_ + client_y;
  auto origin_x = screen_x;
  if (screen_width / 2 < screen_x) origin_x -= kWindowWidth;
  const auto scaled_y = static_cast<std::int32_t>(
      (static_cast<std::int64_t>(screen_y) * kWindowHeight +
       screen_height / 2) /
      screen_height);
  auto origin_y = screen_y - scaled_y;
  origin_y = std::clamp(origin_y, 0, std::max(0, screen_height - kWindowHeight));
  battle_strategy_detail_x_ = origin_x - screen_client_origin_x_;
  battle_strategy_detail_y_ = origin_y - screen_client_origin_y_;
  battle_strategy_detail_visible_ = true;
  battle_strategy_detail_confirm_hovered_ = false;
  battle_strategy_detail_confirm_pressed_ = false;
  battle_strategy_menu_visible_ = false;
  battle_strategy_menu_hovered_row_ = -1;
  battle_strategy_menu_pressed_row_ = -1;
  battle_strategy_menu_cancel_hovered_ = false;
  battle_strategy_menu_cancel_pressed_ = false;
}

void StoryRuntime::close_battle_strategy_detail() noexcept {
  if (!battle_strategy_detail_visible_) return;
  battle_strategy_detail_visible_ = false;
  battle_strategy_detail_effect_id_ = -1;
  battle_strategy_detail_confirm_hovered_ = false;
  battle_strategy_detail_confirm_pressed_ = false;
  battle_strategy_menu_visible_ = battle_strategy_menu_count() > 0;
  battle_strategy_menu_hovered_row_ = -1;
  battle_strategy_menu_pressed_row_ = -1;
  battle_strategy_menu_cancel_hovered_ = false;
  battle_strategy_menu_cancel_pressed_ = false;
}

void StoryRuntime::cancel_battle_strategy_target(
    bool restore_action_menu) noexcept {
  battle_strategy_target_active_ = false;
  battle_strategy_target_effect_id_ = -1;
  battle_strategy_target_relation_ = 0;
  battle_strategy_target_shape_ = 0;
  battle_strategy_target_cells_.clear();
  battle_hover_slot_ = -1;
  cursor_mode_ = 0x0c;
  if (restore_action_menu && battle_selected_slot_ >= 0) {
    prepare_battle_action_menu();
  }
}

bool StoryRuntime::begin_battle_strategy_target(std::int32_t row) noexcept {
  if (battle_phase_ != 3 || !battle_strategy_menu_visible_ || row < 0 ||
      row >= battle_strategy_menu_count() || battle_selected_slot_ < 0 ||
      battle_selected_slot_ >= static_cast<std::int32_t>(battle_actors_.size())) {
    return false;
  }
  const auto effect_id = battle_strategy_menu_effect_id(row);
  if (effect_id < 0 ||
      effect_id >= static_cast<std::int32_t>(battle_effect_definition_loaded_.size()) ||
      !battle_effect_definition_loaded_[static_cast<std::size_t>(effect_id)]) {
    return false;
  }
  const auto& actor = battle_actors_[battle_selected_slot_];
  const auto effect_index = static_cast<std::size_t>(effect_id);
  if (battle_effect_costs_[effect_index] > actor.mp) return false;

  const auto shape = static_cast<std::int32_t>(
      battle_effect_effect_shapes_[effect_index] & 0x7f);
  if (shape < 0 || shape >= static_cast<std::int32_t>(target_shapes_.size())) {
    return false;
  }

  battle_strategy_target_active_ = true;
  battle_strategy_target_effect_id_ = effect_id;
  battle_strategy_target_relation_ = battle_effect_relations_[effect_index];
  battle_strategy_target_shape_ = shape;
  battle_strategy_target_cells_.assign(
      static_cast<std::size_t>(battle_width_) * battle_height_, 0);

  const auto add_cell = [this](std::int32_t x, std::int32_t y) {
    if (x < 0 || y < 0 || x >= battle_width_ || y >= battle_height_) return;
    battle_strategy_target_cells_[static_cast<std::size_t>(y) * battle_width_ + x] = 1;
  };
  if (battle_strategy_target_relation_ == 1) add_cell(actor.x, actor.y);
  if (shape == 10) {
    battle_strategy_target_cells_.assign(
        static_cast<std::size_t>(battle_width_) * battle_height_, 1);
  } else if (shape != 11) {
    for (const auto& offset : target_shapes_[static_cast<std::size_t>(shape)]) {
      add_cell(static_cast<std::int32_t>(actor.x) + offset[0],
               static_cast<std::int32_t>(actor.y) + offset[1]);
    }
  }

  battle_strategy_menu_selected_row_ = row;
  battle_strategy_menu_visible_ = false;
  battle_strategy_menu_hovered_row_ = -1;
  battle_strategy_menu_pressed_row_ = -1;
  battle_strategy_menu_cancel_hovered_ = false;
  battle_strategy_menu_cancel_pressed_ = false;
  battle_action_menu_visible_ = false;
  battle_action_menu_hovered_ = -1;
  battle_action_menu_pressed_ = -1;
  battle_move_cells_.clear();
  battle_move_costs_.clear();
  battle_attack_cells_.clear();
  battle_hover_slot_ = -1;
  cursor_mode_ = static_cast<std::int32_t>(
      battle_effect_effect_shapes_[effect_index]);
  update_battle_strategy_target_hover(pointer_x_, pointer_y_);
  return true;
}

void StoryRuntime::update_battle_strategy_target_hover(
    std::int32_t client_x, std::int32_t client_y) noexcept {
  battle_hover_x_ = -1;
  battle_hover_y_ = -1;
  battle_hover_slot_ = -1;
  cursor_mode_ = battle_strategy_target_shape_ & 0x7f;
  const auto battlefield_y = client_y - kBattleViewportTop;
  if (client_x < 0 || client_x >= battle_view_width_ || battlefield_y < 0 ||
      battlefield_y >= battle_view_height_) {
    return;
  }
  const auto world_x = (client_x + battle_camera_x_) / 0x30;
  const auto world_y = (battlefield_y + battle_camera_y_) / 0x30;
  if (world_x >= 0 && world_y >= 0 && world_x < battle_width_ &&
      world_y < battle_height_) {
    battle_hover_x_ = world_x;
    battle_hover_y_ = world_y;
  }
}

bool StoryRuntime::battle_effect_terrain_eligible(
    std::int32_t effect_id, std::int32_t target_slot) const noexcept {
  const auto effect = static_cast<std::uint8_t>(effect_id & 0xff);
  if (effect > 0x13) return true;
  const auto marker = battle_actor_terrain(target_slot);
  if (effect <= 4) {
    switch (marker) {
      case 0: case 1: case 2: case 8:
      case 0x10: case 0x12: case 0x13: case 0x14:
      case 0x15: case 0x16: case 0x17: case 0x18:
        return true;
      default: return false;
    }
  }
  if (effect <= 9) return marker >= 7 && (marker <= 10 || marker == 13);
  if (effect <= 14) {
    switch (marker) {
      case 0: case 1: case 3: case 4:
      case 7: case 8: case 9: case 10: case 13:
        return true;
      default: return false;
    }
  }
  return marker == 3 || marker == 4;
}

std::int32_t StoryRuntime::battle_effect_status_group(
    std::int32_t effect_id, std::int32_t target_slot) const noexcept {
  if (target_slot < 0 ||
      target_slot >= static_cast<std::int32_t>(battle_actors_.size())) return 3;
  const auto& target = battle_actors_[target_slot];
  switch (effect_id & 0xff) {
    case 0x17: case 0x18: case 0x31: case 0x32: return target.bytes[0x1b];
    case 0x19: case 0x1a: case 0x33: case 0x34: return target.bytes[0x1c];
    case 0x1b: case 0x1c: case 0x35: case 0x36:
      return target.bytes[5] >= 0x23 ? target.bytes[0x1a] : target.bytes[0x18];
    case 0x1d: case 0x1e: case 0x37: case 0x38: return target.bytes[0x19];
    case 0x30: return target.bytes[0x1d];
    default: return 3;
  }
}

bool StoryRuntime::battle_effect_target_eligible(
    std::int32_t owner_slot, std::int32_t target_slot,
    std::int32_t effect_id) const noexcept {
  if (owner_slot < 0 || target_slot < 0 ||
      owner_slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      target_slot >= static_cast<std::int32_t>(battle_actors_.size())) return false;
  const auto& owner = battle_actors_[owner_slot];
  const auto& target = battle_actors_[target_slot];
  const auto effect = static_cast<std::uint8_t>(effect_id & 0xff);
  const auto active = owner.bytes[0x0e] != 7;
  const auto flags = target.bytes[0x1e];
  if (effect <= 0x13) return battle_effect_terrain_eligible(effect, target_slot);
  if (effect == 20) return !(active && owner.hp == owner.max_hp);
  if (effect == 22) return !(active && owner.mp == owner.max_mp);
  if (effect >= 23 && effect <= 30) {
    return !(active && battle_effect_status_group(effect, target_slot) == 2);
  }
  if (effect == 31 || effect == 32) return !(active && (flags & 8) != 0);
  if (effect == 33 || effect == 34) return !(active && (flags & 16) != 0);
  if (effect == 35 || effect == 36) return !(active && (flags & 2) != 0);
  if (effect == 37) return !(active && (flags & 4) != 0);
  if (effect == 0x39) {
    if (owner_slot == target_slot) return false;
    if (active && (flags & 4) == 0 && (flags & 2) == 0) return false;
    if (active && target.bytes[5] == 0) return false;
    return true;
  }
  if (effect >= 40 && effect <= 43) {
    return !(active && target.hp == target.max_hp);
  }
  if (effect >= 44 && effect <= 45) return target.mp != target.max_mp;
  if (effect == 46 || effect == 47) return !(active && target.bytes[0x1e] == 0);
  if (effect >= 49 && effect <= 56) {
    return !(active && battle_effect_status_group(effect, target_slot) > 3);
  }
  if (effect == 61) {
    return !(active && battle_effect_status_group(0x35, target_slot) > 3);
  }
  return true;
}

std::uint32_t StoryRuntime::battle_equipment_attribute_total(
    std::int32_t slot, std::int32_t attribute) const noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      attribute < 0 || attribute > 8) return 0;
  const auto& actor = battle_actors_[slot];
  return character_equipment_attribute(
      characters_[actor.unit_id & 0x1ff],
      static_cast<std::uint8_t>(attribute));
}

std::uint32_t StoryRuntime::battle_effect_power(
    std::int32_t slot, std::int32_t attribute) const noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      attribute < 0 || attribute > 4) return 0;
  const auto& actor = battle_actors_[slot];
  std::uint32_t base = 0;
  switch (attribute) {
    case 0: base = actor.attack; break;
    case 1: base = actor.defense; break;
    case 2: base = actor.agility; break;
    case 3: base = actor.luck; break;
    default: base = actor.spirit; break;
  }
  base = std::min<std::uint32_t>(base, 400);
  const auto state_byte = actor.bytes[0x18 + attribute];
  if (state_byte < 3) return std::min<std::uint32_t>(400, base * 7 / 10);
  if (state_byte == 3) return std::min<std::uint32_t>(400, base);
  return std::min<std::uint32_t>(400, base * 12 / 10);
}

void StoryRuntime::write_battle_actor_hp(std::int32_t slot,
                                         std::uint32_t value) noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) return;
  auto& actor = battle_actors_[slot];
  actor.hp = std::min(value, actor.max_hp);
  for (std::size_t index = 0; index < 4; ++index) {
    actor.bytes[0x10 + index] = static_cast<std::uint8_t>(actor.hp >> (index * 8));
  }
}

void StoryRuntime::write_battle_actor_mp(std::int32_t slot,
                                         std::uint32_t value) noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) return;
  auto& actor = battle_actors_[slot];
  actor.mp = std::min(value, actor.max_mp);
  for (std::size_t index = 0; index < 4; ++index) {
    actor.bytes[0x14 + index] = static_cast<std::uint8_t>(actor.mp >> (index * 8));
  }
}

std::uint32_t StoryRuntime::battle_effect_accuracy(
    std::int32_t owner_slot, std::int32_t target_slot,
    std::int32_t effect_id) noexcept {
  if (!battle_effect_target_eligible(owner_slot, target_slot, effect_id)) return 0;
  const auto effect = static_cast<std::uint8_t>(effect_id & 0xff);
  const auto& target = battle_actors_[target_slot];
  if ((target.bytes[0x1e] & 8) != 0 && effect != 9 && effect != 0x15) return 100;
  const auto first = battle_effect_power(owner_slot, 2) +
                     battle_effect_power(owner_slot, 4);
  const auto second = battle_effect_power(target_slot, 2) +
                      battle_effect_power(target_slot, 4);
  std::uint32_t chance = 0;
  if (first >= second * 2) {
    chance = 100;
  } else if (first < second) {
    if (first < (second >> 1)) {
      const auto divisor = std::max<std::uint32_t>(1, second / 3);
      chance = (first > divisor ? (first - divisor) * 0x1e / divisor : 0) + 0x1e;
    } else {
      const auto divisor = std::max<std::uint32_t>(1, second >> 1);
      chance = (first > divisor ? (first - divisor) * 0x1e / divisor : 0) + 0x3c;
    }
  } else {
    chance = second == 0 ? 100 : (first - second) * 10 / second + 0x5a;
  }
  if (battle_actor_has_equipment_category(owner_slot, 0x34)) {
    chance = std::min<std::uint32_t>(100, chance + battle_attack_modifier(owner_slot, 0x34));
  }
  if (battle_actor_has_equipment_category(target_slot, 0x36)) {
    const auto reduction = battle_attack_modifier(target_slot, 0x36);
    chance = chance > reduction ? chance - reduction : 0;
  }
  if (battle_actor_has_equipment_category(target_slot, 0x37)) {
    const auto reduction = battle_attack_modifier(target_slot, 0x37);
    chance = chance > reduction ? chance - reduction : 0;
  }
  switch (effect) {
    case 1: case 2: case 6: case 7: case 0x0b: case 0x0d: case 0x0e:
    case 0x10: case 0x16: case 0x17: case 0x19: case 0x21:
    case 0x32: case 0x34: chance = chance * 9 / 10; break;
    case 3: case 8: case 0x12: case 0x18: case 0x1a: case 0x1b:
    case 0x1d: case 0x1f: case 0x22: case 0x23: case 0x25:
    case 0x36: case 0x38: chance = chance * 4 / 5; break;
    case 4: case 0x14: case 0x1c: case 0x1e: case 0x24: chance = chance * 3 / 5; break;
    case 9: case 0x15:
      if (target.bytes[4] != 0 &&
          target.unit_id != battle_actors_[owner_slot].unit_id) {
        chance = effect == 9 ? chance / 3 : chance >> 1;
      } else chance = 0;
      break;
    case 0x20: chance >>= 1; break;
    case 0x26: case 0x27: case 0x28: case 0x29: case 0x2a:
    case 0x2b: case 0x2c: case 0x2d: case 0x30: case 0x35:
    case 0x37: case 0x39: case 0x43: chance = 100; break;
    case 0x2e: chance = target.bytes[0x1e] != 0 ? 100 : 0; break;
    case 0x2f: chance = target.bytes[0x1e] != 0 ? chance * 9 / 10 : 0; break;
    default: break;
  }
  if (effect == 0x14) {
    const auto& actor = battle_actors_[owner_slot];
    const auto movement = actor.class_id < 0x27 ? actor.class_id / 3
                          : actor.class_id < 0x35 ? actor.class_id - 0x1a : 27;
    if (movement == 0x0c) chance = (chance * 3) >> 1;
  }
  return std::min<std::uint32_t>(100, chance);
}

std::uint32_t StoryRuntime::battle_effect_magnitude(
    std::int32_t owner_slot, std::int32_t target_slot,
    std::int32_t effect_id) noexcept {
  const auto effect = static_cast<std::uint8_t>(effect_id & 0xff);
  if (target_slot < 0 ||
      target_slot >= static_cast<std::int32_t>(battle_actors_.size())) return 0;
  const auto& target = battle_actors_[target_slot];
  const auto maximum = effect == 22 ? target.mp : target.hp;
  std::uint32_t result = 0;
  const auto magnitude_effect =
      effect <= 21 || effect == 22 || effect == 33 || effect == 34 ||
      effect == 35 || effect == 36 || effect == 38 || effect == 64 ||
      effect == 65;
  if (magnitude_effect &&
      (effect >= 20 || battle_effect_terrain_eligible(effect, target_slot))) {
    if (effect == 9 || effect == 21) {
      result = target.hp;
    } else {
      const auto attack = std::min<std::uint32_t>(battle_effect_power(owner_slot, 0), 400);
      const auto defend = std::min<std::uint32_t>(battle_effect_power(target_slot, 1), 400);
      std::int32_t value = static_cast<std::int32_t>(battle_actors_[owner_slot].level) + 25;
      value = attack < defend
                  ? std::max<std::int32_t>(0, value -
                        static_cast<std::int32_t>((defend - attack) / 3))
                  : value + static_cast<std::int32_t>((attack - defend) / 3);
      std::uint32_t coefficient = 0;
      switch (effect) {
        case 0: case 3: case 5: case 8: case 11: case 15: case 17:
        case 20: case 33: case 64: coefficient = 7; break;
        case 1: case 4: case 6: case 16: case 18: coefficient = 9; break;
        case 2: case 7: case 10: case 13: case 22: case 35: coefficient = 5; break;
        case 12: case 34: coefficient = 4; break;
        case 14: case 36: coefficient = 2; break;
        case 19: case 38: coefficient = 12; break;
        case 65: coefficient = 10; break;
        default: coefficient = 0; break;
      }
      value = value * static_cast<std::int32_t>(coefficient) / 10;
      if (target.class_id == 39 || target.class_id == 42 || target.class_id == 43) {
        value = value * 11 / 10;
      } else if (target.class_id == 49 || target.class_id == 50) {
        value = value * 13 / 10;
      }
      result = std::min<std::uint32_t>(std::max<std::int32_t>(value, 1), maximum);
    }
  }
  if (!battle_random_chance(battle_effect_accuracy(owner_slot, target_slot, effect))) {
    return 0;
  }
  const auto jitter = battle_random_draw() % 7;
  const auto adjusted = static_cast<std::int32_t>(result) +
                        (jitter < 3 ? -static_cast<std::int32_t>(jitter)
                                    : static_cast<std::int32_t>(jitter) - 2);
  return std::min<std::uint32_t>(std::max<std::int32_t>(adjusted, 1), maximum);
}

std::vector<std::int32_t> StoryRuntime::battle_effect_target_slots(
    std::int32_t owner_slot, std::int32_t target_slot,
    std::int32_t effect_id) const noexcept {
  std::vector<std::int32_t> slots;
  if (owner_slot < 0 || target_slot < 0 ||
      owner_slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      target_slot >= static_cast<std::int32_t>(battle_actors_.size())) return slots;
  const auto effect = static_cast<std::uint8_t>(effect_id & 0xff);
  const auto owner_friendly = owner_slot < 0x23;
  const auto append_unique = [&slots](std::int32_t slot) {
    if (slot >= 0 && std::find(slots.begin(), slots.end(), slot) == slots.end()) {
      slots.push_back(slot);
    }
  };
  if (effect == 0x0e) {
    for (std::int32_t slot = 0;
         slot < static_cast<std::int32_t>(battle_actors_.size()); ++slot) {
      const auto& actor = battle_actors_[slot];
      if (actor.status_class != 2 || actor.hp == 0 ||
          (actor.bytes[0x0d] & 0x80) != 0 ||
          (slot < 0x23) == owner_friendly ||
          !battle_effect_terrain_eligible(effect, slot)) continue;
      append_unique(slot);
    }
    return slots;
  }
  if (effect == 0x42 || effect == 0x43) {
    const auto clicked_eligible =
        effect == 0x43 && !battle_effect_terrain_eligible(effect, target_slot);
    if (!clicked_eligible) {
      for (std::int32_t slot = 0;
           slot < static_cast<std::int32_t>(battle_actors_.size()); ++slot) {
        const auto& actor = battle_actors_[slot];
        if (actor.status_class != 2 || actor.hp == 0 ||
            (actor.bytes[0x0d] & 0x80) != 0 ||
            (effect == 0x43 &&
             (slot < 0x23) != owner_friendly)) continue;
        append_unique(slot);
      }
    }
    return slots;
  }
  if ((effect >= 0x3d && effect <= 0x3f) ||
      (effect >= 0x3a && effect <= 0x3c)) {
    if (battle_effect_terrain_eligible(effect, target_slot)) slots.push_back(target_slot);
    return slots;
  }

  // Controller +0x0D starts with the clicked target. The generated ring is
  // appended at +0x0E, so effect shape zero still processes one target.
  slots.push_back(target_slot);
  const auto origin = battle_actors_[target_slot];
  const auto owner = battle_actors_[owner_slot];
  const auto relation = battle_effect_relations_[effect];
  const auto mode = battle_effect_effect_shapes_[effect] & 0xff;
  static constexpr std::array<std::array<int, 2>, 8> kOffsets{{
      {{0, -1}}, {{1, 0}}, {{0, 1}}, {{-1, 0}},
      {{1, -1}}, {{1, 1}}, {{-1, 1}}, {{-1, -1}}}};
  const auto append_at = [this, &slots, relation, owner_friendly](int x, int y) {
    if (x < 0 || y < 0 || x >= battle_width_ || y >= battle_height_ ||
        battle_occupancy_.size() !=
            static_cast<std::size_t>(battle_width_) * battle_height_) return;
    const auto slot = battle_occupancy_[static_cast<std::size_t>(y) *
                                            battle_width_ + x];
    if (slot == 0xff || slot >= battle_actors_.size()) return;
    const auto& actor = battle_actors_[slot];
    if (actor.status_class != 2 || actor.hp == 0 ||
        (actor.bytes[0x0d] & 0x80) != 0 ||
        (relation == 0 && (slot < 0x23) == owner_friendly) ||
        (relation == 1 && (slot < 0x23) != owner_friendly)) return;
    if (std::find(slots.begin(), slots.end(), static_cast<std::int32_t>(slot)) ==
        slots.end()) slots.push_back(slot);
  };
  if (mode == 1 || mode == 2 || mode == 3) {
    const auto count = mode == 1 ? 4 : 8;
    for (int index = 0; index < count; ++index) {
      append_at(origin.x + kOffsets[index][0], origin.y + kOffsets[index][1]);
    }
    if (mode == 3) {
      append_at(origin.x + 2, origin.y);
      append_at(origin.x - 2, origin.y);
      append_at(origin.x, origin.y + 2);
      append_at(origin.x, origin.y - 2);
    }
  } else if (mode == 4 || mode == 5) {
    const auto dx = owner.x == origin.x ? 0 : owner.x < origin.x ? 1 : -1;
    const auto dy = owner.y == origin.y ? 0 : owner.y < origin.y ? 1 : -1;
    if (mode == 4) {
      append_at(origin.x + dx, origin.y + dy);
    } else {
      int x = origin.x;
      int y = origin.y;
      for (int step = 0; step < 5; ++step) {
        x += dx;
        y += dy;
        append_at(x, y);
      }
    }
  } else if (mode == 6) {
    for (const auto& offset : kOffsets) {
      append_at(origin.x + offset[0], origin.y + offset[1]);
    }
    for (int offset = 0; offset < 3; ++offset) {
      append_at(origin.x - 1 + offset, origin.y - 2);
      append_at(origin.x - 1 + offset, origin.y + 2);
      append_at(origin.x - 2, origin.y - 1 + offset);
      append_at(origin.x + 2, origin.y - 1 + offset);
    }
    append_at(origin.x + 3, origin.y);
    append_at(origin.x - 3, origin.y);
    append_at(origin.x, origin.y + 3);
    append_at(origin.x, origin.y - 3);
  }
  slots.erase(std::remove_if(slots.begin(), slots.end(), [this, effect](std::int32_t slot) {
    return !battle_effect_terrain_eligible(effect, slot);
  }), slots.end());
  return slots;
}

bool StoryRuntime::execute_battle_strategy_effect(
    std::int32_t owner_slot, std::int32_t target_slot,
    std::int32_t effect_id) noexcept {
  if (owner_slot < 0 ||
      owner_slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      target_slot < 0 ||
      target_slot >= static_cast<std::int32_t>(battle_actors_.size())) return false;
  const auto effect = static_cast<std::uint8_t>(effect_id & 0xff);
  battle_strategy_result_slots_.clear();
  battle_strategy_result_hp_deltas_.clear();
  battle_strategy_result_mp_deltas_.clear();
  if (effect >= 0x3a && effect <= 0x3c) {
    const auto selector = effect == 0x3a ? 2 : effect == 0x3b ? 0 : 1;
    const auto selected = native_weather_selector_index(selector);
    battle_weather_transition_entry_ = -1;
    ++battle_weather_effect_serial_;
    if (selected == scenario_config_[0x04]) {
      // 0x423B2F's mask-zero/same-weather branch plays MEFF clip 0x2D.
      battle_weather_transition_entry_ = 0x2d;
      ++battle_weather_transition_serial_;
    } else {
      const auto previous_transition = battle_weather_transition_serial_;
      apply_battle_weather_selection(static_cast<std::uint8_t>(selected));
      if (battle_weather_transition_serial_ == previous_transition) {
        battle_weather_transition_entry_ = -1;
      }
    }
    ++battle_strategy_result_serial_;
    return true;
  }
  if (!battle_effect_target_eligible(owner_slot, target_slot, effect)) return false;
  struct EffectTarget {
    std::int32_t slot{0};
    std::uint8_t mask{0};
    std::int32_t value{0};
    std::int32_t hp_delta_override{0};
    std::int32_t mp_delta_override{0};
    bool override_deltas{false};
  };
  std::vector<EffectTarget> targets;
  const auto append_magnitude = [this, owner_slot, effect](
                                    std::vector<EffectTarget>& out,
                                    std::int32_t slot, std::uint8_t mask) {
    const auto value = static_cast<std::int32_t>(
        battle_effect_magnitude(owner_slot, slot, effect));
    out.push_back({slot, value == 0 ? std::uint8_t{0} : mask,
                   value, 0, 0, false});
  };
  const auto chance_status = [this, owner_slot, effect](
                                 std::vector<EffectTarget>& out,
                                 std::int32_t slot, std::uint8_t mask) {
    out.push_back({slot,
                   battle_random_chance(
                       battle_effect_accuracy(owner_slot, slot, effect))
                       ? mask : std::uint8_t{0},
                   0, 0, 0, false});
  };
  const auto reverse_value = [this, owner_slot, effect](std::int32_t slot) {
    const auto& target = battle_actors_[slot];
    std::int64_t value = 0;
    if (effect == 0x26 || effect == 0x42) {
      value = static_cast<std::int64_t>(target.max_hp) - target.hp;
    } else if (effect == 0x27 || effect == 0x29) {
      const auto power = battle_effect_power(owner_slot, 2);
      value = static_cast<std::int64_t>(power / 10) + 0x28;
      if (battle_random_draw() % 200 < battle_effect_power(slot, 4)) {
        value = static_cast<std::int64_t>(power / 10) + 0x2d +
                battle_random_draw() % 6;
      }
    } else if (effect == 0x28 || effect == 0x2a || effect == 0x2b ||
               effect == 0x43) {
      const auto power = battle_effect_power(owner_slot, 2);
      value = static_cast<std::int64_t>(power >> 1) + 0x46;
      if (battle_random_draw() % 200 < battle_effect_power(slot, 4)) {
        value = static_cast<std::int64_t>(power >> 1) + 0x4b +
                battle_random_draw() % 6;
      }
    } else if (effect == 0x2c || effect == 0x2d) {
      value = battle_effect_relations_[effect];
    }
    const auto mp_effect = effect == 0x2c || effect == 0x2d;
    const auto maximum = mp_effect ? target.max_mp : target.max_hp;
    const auto current = mp_effect ? target.mp : target.hp;
    if (static_cast<std::int64_t>(current) + value > maximum) {
      value = static_cast<std::int64_t>(maximum) - current;
    }
    return static_cast<std::int32_t>(value);
  };

  if (effect <= 0x0d || (effect >= 0x0f && effect <= 0x15) ||
      effect == 0x16 || effect == 0x41) {
    const auto mask = effect == 0x16 ? 0x50 : 0x40;
    for (const auto slot : battle_effect_target_slots(owner_slot, target_slot, effect)) {
      append_magnitude(targets, slot, mask);
    }
  } else if (effect == 0x0e) {
    for (const auto slot : battle_effect_target_slots(owner_slot, target_slot, effect)) {
      append_magnitude(targets, slot, 0x40);
    }
  } else if (effect >= 0x17 && effect <= 0x1e) {
    const auto mask = effect <= 0x18 ? 0x62
                      : effect <= 0x1a ? 0x64
                      : effect <= 0x1c ? 0x60 : 0x61;
    for (const auto slot : battle_effect_target_slots(owner_slot, target_slot, effect)) {
      chance_status(targets, slot, mask);
    }
  } else if (effect >= 0x1f && effect <= 0x25) {
    const auto mask = effect <= 0x20 ? 0x71
                      : effect <= 0x22 ? 0x70
                      : effect <= 0x24 ? 0x72 : 0x74;
    for (const auto slot : battle_effect_target_slots(owner_slot, target_slot, effect)) {
      const auto chance = battle_random_chance(
          battle_effect_accuracy(owner_slot, slot, effect));
      const auto magnitude = static_cast<std::int32_t>(
          battle_effect_magnitude(owner_slot, slot, effect));
      targets.push_back({slot,
                         static_cast<std::uint8_t>(
                             chance && magnitude < battle_actors_[slot].hp
                                 ? mask : 0),
                         magnitude, 0, 0, false});
    }
  } else if (effect == 0x26) {
    for (const auto slot : battle_effect_target_slots(owner_slot, target_slot, effect)) {
      const auto mode = battle_random_draw() % 8;
      EffectTarget target{slot, 0, 0, 0, 0, false};
      if (mode == 0) {
        target.mask = 0x40;
        target.value = static_cast<std::int32_t>(
            battle_effect_magnitude(owner_slot, slot, effect));
      } else if (mode == 1) target.mask = 0x71;
      else if (mode == 2) target.mask = 0x72;
      else if (mode == 3) target.mask = 0x74;
      else if (mode == 4) {
        target.mask = 0x70;
        target.value = static_cast<std::int32_t>(
            battle_effect_magnitude(owner_slot, slot, 0x21));
      } else if (mode == 5) target.mask = 0x6f;
      else if (mode == 6) target.mask = 0xaf;
      else {
        target.mask = 0x80;
        target.value = -reverse_value(slot);
      }
      targets.push_back(target);
    }
  } else if (effect >= 0x27 && effect <= 0x2d) {
    const auto mask = effect <= 0x2b ? 0x80 : 0x90;
    for (const auto slot : battle_effect_target_slots(owner_slot, target_slot, effect)) {
      targets.push_back({slot, static_cast<std::uint8_t>(mask),
                         -reverse_value(slot), 0, 0, false});
    }
  } else if (effect == 0x2e || effect == 0x2f) {
    for (const auto slot : battle_effect_target_slots(owner_slot, target_slot, effect)) {
      const auto chance = battle_random_chance(
          battle_effect_accuracy(owner_slot, slot, effect));
      const auto magnitude = static_cast<std::int32_t>(
          battle_effect_magnitude(owner_slot, slot, effect));
      targets.push_back({slot, chance ? std::uint8_t{0xbf} : std::uint8_t{0},
                         magnitude, 0, 0, false});
    }
  } else if (effect == 0x30) {
    for (const auto slot : battle_effect_target_slots(owner_slot, target_slot, effect)) {
      chance_status(targets, slot, 0xa8);
    }
  } else if (effect >= 0x31 && effect <= 0x32) {
    for (const auto slot : battle_effect_target_slots(owner_slot, target_slot, effect)) {
      chance_status(targets, slot, 0xa2);
    }
  } else if (effect >= 0x33 && effect <= 0x34) {
    for (const auto slot : battle_effect_target_slots(owner_slot, target_slot, effect)) {
      chance_status(targets, slot, 0xa4);
    }
  } else if (effect >= 0x35 && effect <= 0x36) {
    for (const auto slot : battle_effect_target_slots(owner_slot, target_slot, effect)) {
      chance_status(targets, slot, 0xa0);
    }
  } else if (effect >= 0x37 && effect <= 0x38) {
    for (const auto slot : battle_effect_target_slots(owner_slot, target_slot, effect)) {
      chance_status(targets, slot, 0xa1);
    }
  } else if (effect == 0x39) {
    for (const auto slot : battle_effect_target_slots(owner_slot, target_slot, effect)) {
      chance_status(targets, slot, 0xb8);
    }
  } else if (effect == 0x3d || effect == 0x3f) {
    chance_status(targets, target_slot, effect == 0x3d ? 0xa0 : 0xaf);
  } else if (effect == 0x3e) {
    const auto& target = battle_actors_[target_slot];
    const auto extent = target.hp < 0x33
                            ? static_cast<std::int32_t>(target.hp) - 1 : 0x32;
    auto mp_gain = -(extent / 2);
    const auto missing_mp =
        static_cast<std::int32_t>(target.max_mp) - static_cast<std::int32_t>(target.mp);
    mp_gain = std::max(mp_gain, -missing_mp);
    targets.push_back({target_slot, 0x90, 0, extent, mp_gain, true});
  } else if (effect == 0x40) {
    auto candidates = battle_effect_target_slots(owner_slot, target_slot, effect);
    for (int execution = 0; execution < 5 && !candidates.empty(); ++execution) {
      const auto index = battle_random_draw() % candidates.size();
      const auto slot = candidates[index];
      const auto& actor = battle_actors_[slot];
      if (actor.status_class != 2 || actor.hp == 0) {
        candidates.erase(candidates.begin() + static_cast<std::ptrdiff_t>(index));
        --execution;
        continue;
      }
      append_magnitude(targets, slot, 0x40);
    }
  } else if (effect == 0x42) {
    for (const auto slot : battle_effect_target_slots(owner_slot, target_slot, effect)) {
      const auto mode = battle_random_draw() % 7;
      const auto mask = mode == 0 ? 0x71
                        : mode == 1 ? 0x72
                        : mode == 2 ? 0x74
                        : mode == 3 ? 0x70
                        : mode == 4 ? 0x6f
                        : mode == 5 ? 0xaf : 0x80;
      const auto value = mode == 6 ? -reverse_value(slot) : 0;
      targets.push_back({slot, static_cast<std::uint8_t>(mask),
                         value, 0, 0, false});
    }
  } else if (effect == 0x43) {
    for (const auto slot : battle_effect_target_slots(owner_slot, target_slot, effect)) {
      const auto chance = battle_random_chance(
          battle_effect_accuracy(owner_slot, slot, effect));
      targets.push_back({slot, chance ? std::uint8_t{0xbf} : std::uint8_t{0},
                         -reverse_value(slot), 0, 0, false});
    }
  }
  if (targets.empty()) return false;
  std::stable_sort(targets.begin(), targets.end(), [this](const auto& left, const auto& right) {
    const auto& a = battle_actors_[left.slot];
    const auto& b = battle_actors_[right.slot];
    return a.y == b.y ? a.x < b.x : a.y < b.y;
  });

  const auto set_status_level = [this](std::int32_t slot, int index, bool on) {
    if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
        index < 0 || index > 5) return;
    auto& current = battle_actors_[slot].bytes[0x18 + index];
    current = current < 4 ? (current == 3 ? (on ? 6 : 0) : (on ? 3 : 0))
                          : static_cast<std::uint8_t>((on ? 3 : 0) + 3);
  };
  const auto apply_status_mask = [this](std::int32_t slot, int mask_effect) {
    if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) return;
    auto& actor = battle_actors_[slot];
    std::uint8_t mask = 0;
    if (mask_effect == 0x1f || mask_effect == 0x20) mask = 8;
    else if (mask_effect == 0x21 || mask_effect == 0x22) mask = 0x10;
    else if (mask_effect == 0x23 || mask_effect == 0x24) mask = 2;
    else if (mask_effect == 0x25) mask = 4;
    else if (mask_effect == 0x2e || mask_effect == 0x2f || mask_effect == 0x43) {
      actor.bytes[0x1e] &= static_cast<std::uint8_t>(~0x1e);
      actor.status_flags = actor.bytes[0x1e];
      return;
    }
    actor.bytes[0x1e] |= mask;
    actor.status_flags = actor.bytes[0x1e];
  };
  const auto apply_effect_status = [&set_status_level](std::int32_t slot,
                                                        int status_effect) {
    if (status_effect == 0x17 || status_effect == 0x18) set_status_level(slot, 3, false);
    else if (status_effect == 0x19 || status_effect == 0x1a) set_status_level(slot, 4, false);
    else if (status_effect == 0x1b || status_effect == 0x1c) set_status_level(slot, 2, false);
    else if (status_effect == 0x1d || status_effect == 0x1e) set_status_level(slot, 1, false);
    else if (status_effect == 0x30) set_status_level(slot, 5, true);
    else if (status_effect == 0x31 || status_effect == 0x32) set_status_level(slot, 3, true);
    else if (status_effect == 0x33 || status_effect == 0x34) set_status_level(slot, 4, true);
    else if (status_effect == 0x35 || status_effect == 0x36) set_status_level(slot, 2, true);
    else if (status_effect == 0x37 || status_effect == 0x38) set_status_level(slot, 1, true);
  };

  bool any = false;
  for (auto& target : targets) {
    auto& actor = battle_actors_[target.slot];
    if (target.mask == 0x60) apply_effect_status(target.slot, 0x1b);
    else if (target.mask == 0x61) apply_effect_status(target.slot, 0x1d);
    else if (target.mask == 0x62) apply_effect_status(target.slot, 0x17);
    else if (target.mask == 100) apply_effect_status(target.slot, 0x19);
    else if (target.mask == 0x6f) {
      apply_effect_status(target.slot, 0x17);
      apply_effect_status(target.slot, 0x19);
      apply_effect_status(target.slot, 0x1b);
      apply_effect_status(target.slot, 0x1d);
    } else if (target.mask == 0x70 || target.mask == 0x71 ||
               target.mask == 0x72 || target.mask == 0x74) {
      if (target.value < static_cast<std::int32_t>(actor.hp)) {
        const auto status_effect = target.mask == 0x70 ? 0x21
                                  : target.mask == 0x71 ? 0x1f
                                  : target.mask == 0x72 ? 0x23 : 0x25;
        apply_status_mask(target.slot, status_effect);
      }
    } else if (target.mask == 0xa0) apply_effect_status(target.slot, 0x35);
    else if (target.mask == 0xa1) apply_effect_status(target.slot, 0x37);
    else if (target.mask == 0xa2) apply_effect_status(target.slot, 0x31);
    else if (target.mask == 0xa4) apply_effect_status(target.slot, 0x33);
    else if (target.mask == 0xa8) apply_effect_status(target.slot, 0x30);
    else if (target.mask == 0xaf) {
      apply_effect_status(target.slot, 0x31);
      apply_effect_status(target.slot, 0x33);
      apply_effect_status(target.slot, 0x35);
      apply_effect_status(target.slot, 0x37);
    } else if (target.mask == 0xb8) {
      actor.bytes[0x0d] &= static_cast<std::uint8_t>(~6);
      actor.flags = actor.bytes[0x0d];
    } else if (target.mask == 0xbf) {
      apply_status_mask(target.slot, 0x2e);
    }

    auto hp_delta = target.override_deltas ? target.hp_delta_override : target.value;
    auto mp_delta = target.override_deltas ? target.mp_delta_override : 0;
    if (effect == 0x16 || effect == 0x2c || effect == 0x2d) {
      hp_delta = 0;
      mp_delta = target.value;
    }
    const auto old_hp = static_cast<std::int64_t>(actor.hp);
    const auto old_mp = static_cast<std::int64_t>(actor.mp);
    auto new_hp = old_hp - static_cast<std::int64_t>(hp_delta);
    auto new_mp = old_mp - static_cast<std::int64_t>(mp_delta);
    new_hp = std::clamp<std::int64_t>(new_hp, 0, actor.max_hp);
    new_mp = std::clamp<std::int64_t>(new_mp, 0, actor.max_mp);
    write_battle_actor_hp(target.slot, static_cast<std::uint32_t>(new_hp));
    write_battle_actor_mp(target.slot, static_cast<std::uint32_t>(new_mp));
    battle_strategy_result_slots_.push_back(target.slot);
    battle_strategy_result_hp_deltas_.push_back(
        static_cast<std::int32_t>(new_hp - old_hp));
    battle_strategy_result_mp_deltas_.push_back(
        static_cast<std::int32_t>(new_mp - old_mp));
    any = any || target.mask != 0 || target.value != 0;
  }
  ++battle_strategy_result_serial_;
  return any || !battle_strategy_result_slots_.empty();
}

bool StoryRuntime::select_battle_strategy_target(
    std::int32_t x, std::int32_t y) noexcept {
  if (!battle_strategy_target_active_) {
    return false;
  }
  const auto show_invalid = [this](std::int32_t reason, const auto& bytes) {
    battle_strategy_invalid_reason_ = reason;
    battle_strategy_invalid_sound_id_ = 2;
    ++battle_strategy_invalid_serial_;
    // 0x42F699 owns the formatted battle message surface. Keeping the exact
    // GBK bytes in the shared core preserves the native bitmap-font renderer.
    battle_notice_text_.assign(
        reinterpret_cast<const char*>(bytes.data()), bytes.size());
    battle_notice_started_ms_ = update_ms_;
    battle_notice_active_ = true;
  };
  if (x < 0 || y < 0 || x >= battle_width_ || y >= battle_height_) {
    show_invalid(kStrategyInvalidOutsideRange, kStrategyOutsideRangeMessage);
    return false;
  }
  const auto cell = static_cast<std::size_t>(y) * battle_width_ + x;
  if (cell >= battle_strategy_target_cells_.size() ||
      battle_strategy_target_cells_[cell] == 0) {
    show_invalid(kStrategyInvalidOutsideRange, kStrategyOutsideRangeMessage);
    return false;
  }
  if (cell >= battle_occupancy_.size()) {
    return false;
  }
  const auto target_slot = battle_occupancy_[cell];
  if (target_slot == 0xff ||
      target_slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return false;
  }
  const auto& owner = battle_actors_[battle_selected_slot_];
  const auto& target = battle_actors_[target_slot];
  if (target.status_class != 2 || target.hp == 0 || (target.bytes[0x0d] & 0x80) != 0) {
    return false;
  }
  const auto owner_friendly = battle_selected_slot_ < 0x23;
  const auto target_friendly = target_slot < 0x23;
  const auto same_side = owner_friendly == target_friendly;
  const auto relation = battle_strategy_target_relation_;
  const auto relation_valid =
      relation == 2 || (relation == 0 && !same_side) ||
      (relation == 1 && same_side);
  if (!relation_valid) {
    if (same_side) {
      show_invalid(kStrategyInvalidCannotAttackAlly,
                   kStrategyCannotAttackAllyMessage);
    } else {
      show_invalid(kStrategyInvalidEnemyUnit, kStrategyEnemyUnitMessage);
    }
    return false;
  }

  const auto effect_id = battle_strategy_target_effect_id_;
  if (effect_id < 0 ||
      effect_id >= static_cast<std::int32_t>(battle_effect_definition_loaded_.size())) {
    return false;
  }
  const auto effect_index = static_cast<std::size_t>(effect_id);
  const auto cost = battle_effect_costs_[effect_index];
  auto& mutable_owner = battle_actors_[battle_selected_slot_];
  if (cost > mutable_owner.mp) return false;
  mutable_owner.mp -= cost;
  for (std::size_t index = 0; index < 4; ++index) {
    mutable_owner.bytes[0x14 + index] =
        static_cast<std::uint8_t>(mutable_owner.mp >> (index * 8));
  }

  const auto acted_slot = battle_selected_slot_;
  if (!execute_battle_strategy_effect(acted_slot, target_slot, effect_id)) {
    mutable_owner.mp += cost;
    for (std::size_t index = 0; index < 4; ++index) {
      mutable_owner.bytes[0x14 + index] =
          static_cast<std::uint8_t>(mutable_owner.mp >> (index * 8));
    }
    return false;
  }
  battle_strategy_target_active_ = false;
  battle_strategy_target_effect_id_ = -1;
  battle_strategy_target_relation_ = 0;
  battle_strategy_target_shape_ = 0;
  battle_strategy_target_cells_.clear();
  battle_strategy_removal_slots_.clear();
  battle_strategy_removal_index_ = 0;
  battle_strategy_removal_acted_slot_ = acted_slot;
  for (const auto result_slot : battle_strategy_result_slots_) {
    if (result_slot < 0 ||
        result_slot >= static_cast<std::int32_t>(battle_actors_.size())) continue;
    const auto& result_actor = battle_actors_[result_slot];
    if (result_actor.status_class == 2 && result_actor.hp == 0) {
      battle_strategy_removal_slots_.push_back(result_slot);
    }
  }
  if (!battle_strategy_removal_slots_.empty() &&
      start_next_battle_strategy_removal()) return true;
  battle_strategy_removal_slots_.clear();
  battle_strategy_removal_index_ = 0;
  battle_strategy_removal_acted_slot_ = -1;
  finish_battle_action(acted_slot);
  return true;
}

bool StoryRuntime::battle_action_menu_control_enabled(
    std::int32_t control_id) const noexcept {
  switch (control_id) {
    case 0x507: return battle_actor_can_attack(battle_selected_slot_);
    case 0x508: return battle_actor_can_use_strategy(battle_selected_slot_);
    case 0x509: return battle_actor_can_use_item(battle_selected_slot_);
    case 0x50b:
    case 2: return true;
    default: return false;
  }
}

void StoryRuntime::prepare_battle_action_menu() noexcept {
  if (battle_ai_active_) return;
  if (battle_selected_slot_ < 0 ||
      battle_selected_slot_ >= static_cast<std::int32_t>(battle_actors_.size())) {
    return;
  }
  const auto& actor = battle_actors_[battle_selected_slot_];
  battle_move_cells_.clear();
  battle_move_costs_.clear();
  rebuild_battle_attack_cells(battle_selected_slot_);
  // 0x45B930 projects the selected actor into the 640x400 battlefield view.
  auto menu_x = static_cast<std::int32_t>(actor.x) * 0x30 - battle_camera_x_;
  // 0x45B9BB anchors on opposite sides of the viewport's horizontal midpoint.
  constexpr std::int32_t kMenuWindowWidth = 89;
  if (menu_x < battle_view_width_ / 2) menu_x += 0x40;
  else menu_x -= kMenuWindowWidth + 0x10;
  auto menu_y = static_cast<std::int32_t>(actor.y) * 0x30 - battle_camera_y_;
  // The recovered parent-client coordinate subtracts half the 122-pixel window
  // after accounting for the selected 48-pixel cell.
  constexpr std::int32_t kMenuWindowHeight = 122;
  menu_y -= (kMenuWindowHeight - 0x30) / 2;
  if (menu_y + kMenuWindowHeight > battle_view_height_) {
    menu_y = battle_view_height_ - kMenuWindowHeight;
  }
  if (menu_y < 0) menu_y = 0;
  battle_action_menu_x_ = menu_x;
  battle_action_menu_y_ = kBattleViewportTop + menu_y;
  battle_action_menu_hovered_ = -1;
  battle_action_menu_pressed_ = -1;
  battle_action_menu_visible_ = true;
  battle_phase_ = 3;
  battle_actor_frame_ = 0;
}

void StoryRuntime::begin_battle_movement(std::int32_t x, std::int32_t y) noexcept {
  if (battle_selected_slot_ < 0 || x < 0 || y < 0 ||
      x >= battle_width_ || y >= battle_height_) return;
  const auto destination = static_cast<std::size_t>(y) * battle_width_ + x;
  if (battle_move_costs_.size() != battle_move_cells_.size() ||
      destination >= battle_move_costs_.size() ||
      battle_move_costs_[destination] == 0xff) return;
  auto& actor = battle_actors_[battle_selected_slot_];
  if (x == actor.x && y == actor.y) {
    prepare_battle_action_menu();
    return;
  }
  auto current_x = x;
  auto current_y = y;
  std::vector<std::uint8_t> reverse;
  static constexpr std::array<std::array<int, 2>, 4> kDirections{{
      {{0, -1}}, {{1, 0}}, {{0, 1}}, {{-1, 0}}}};
  for (int guard = 0; guard < battle_width_ * battle_height_; ++guard) {
    if (current_x == actor.x && current_y == actor.y) break;
    auto best = battle_move_costs_[static_cast<std::size_t>(current_y) *
                                   battle_width_ + current_x];
    auto chosen = -1;
    for (int direction = 0; direction < 4; ++direction) {
      const auto nx = current_x + kDirections[direction][0];
      const auto ny = current_y + kDirections[direction][1];
      if (nx < 0 || ny < 0 || nx >= battle_width_ || ny >= battle_height_) continue;
      const auto cost = battle_move_costs_[static_cast<std::size_t>(ny) *
                                           battle_width_ + nx];
      if (cost < best) {
        best = cost;
        chosen = direction;
      }
    }
    if (chosen < 0) return;
    reverse.push_back(static_cast<std::uint8_t>((chosen + 2) & 3));
    current_x += kDirections[chosen][0];
    current_y += kDirections[chosen][1];
  }
  if (current_x != actor.x || current_y != actor.y || reverse.empty()) return;
  battle_path_.assign(reverse.rbegin(), reverse.rend());
  battle_path_offset_ = 0;
  battle_step_frame_ = 0;
  battle_destination_x_ = x;
  battle_destination_y_ = y;
  battle_phase_ = 2;
  battle_move_cells_.clear();
  battle_attack_cells_.clear();
  battle_move_costs_.clear();
  battle_occupancy_[static_cast<std::size_t>(actor.y) * battle_width_ + actor.x] = 0xff;
  actor.direction = battle_path_.front();
  actor.bytes[0x0f] = actor.direction;
  if (actor.direction == 1) actor.bytes[0x0d] |= 8;
  else if (actor.direction == 3) actor.bytes[0x0d] &= static_cast<std::uint8_t>(~8);
  battle_actor_draw_x_ = actor.x * 0x30;
  battle_actor_draw_y_ = actor.y * 0x30;
  battle_next_tick_ms_ = update_ms_ + 50;
}

void StoryRuntime::finish_battle_movement_step() noexcept {
  if (battle_selected_slot_ < 0 || battle_path_offset_ >= battle_path_.size()) return;
  auto& actor = battle_actors_[battle_selected_slot_];
  static constexpr std::array<std::array<int, 2>, 4> kDirections{{
      {{0, -1}}, {{1, 0}}, {{0, 1}}, {{-1, 0}}}};
  const auto direction = battle_path_[battle_path_offset_];
  actor.x = static_cast<std::uint8_t>(actor.x + kDirections[direction][0]);
  actor.y = static_cast<std::uint8_t>(actor.y + kDirections[direction][1]);
  actor.bytes[6] = actor.x;
  actor.bytes[7] = actor.y;
  battle_occupancy_[static_cast<std::size_t>(actor.y) * battle_width_ + actor.x] =
      static_cast<std::uint8_t>(battle_selected_slot_);
  if (actor.x * 0x30 < battle_camera_x_) update_battle_camera(3);
  if ((actor.x + 1) * 0x30 > battle_camera_x_ + battle_view_width_) {
    update_battle_camera(1);
  }
  if (actor.y * 0x30 < battle_camera_y_) update_battle_camera(0);
  if ((actor.y + 1) * 0x30 > battle_camera_y_ + battle_view_height_) {
    update_battle_camera(2);
  }
  battle_actor_draw_x_ = actor.x * 0x30;
  battle_actor_draw_y_ = actor.y * 0x30;
  ++battle_path_offset_;
  battle_step_frame_ = 0;
  if (battle_path_offset_ >= battle_path_.size()) {
    actor.bytes[0x0d] |= 4;
    if (battle_ai_active_) {
      if (battle_ai_target_slot_ >= 0 &&
          battle_ai_target_slot_ < static_cast<std::int32_t>(
              battle_actors_.size()) &&
          battle_attack_reaches(battle_selected_slot_, actor.x, actor.y,
                                battle_ai_target_slot_)) {
        rebuild_battle_attack_cells(battle_selected_slot_);
        begin_battle_attack(battle_ai_target_slot_);
      } else {
        const auto ai_slot = battle_selected_slot_;
        reset_battle_interaction();
        finish_battle_ai_actor(ai_slot);
      }
    } else {
      prepare_battle_action_menu();
    }
  } else {
    actor.direction = battle_path_[battle_path_offset_];
    actor.bytes[0x0f] = actor.direction;
  }
}

void StoryRuntime::update_battle_interaction() noexcept {
  if (battle_ai_active_ && battle_phase_ != 2 && battle_phase_ != 5 &&
      battle_phase_ != 6 && battle_phase_ != 7) {
    update_battle_ai();
    return;
  }
  if (battle_phase_ == 7 && battle_removal_slot_ >= 0) {
    if (static_cast<std::int32_t>(update_ms_ - battle_next_tick_ms_) >= 0) {
      if (battle_camera_motion_active_) {
        advance_battle_removal_camera();
      } else if (battle_removal_frames_.empty() ||
          battle_removal_frame_offset_ + 1 >= battle_removal_frames_.size()) {
        finish_battle_removal();
      } else {
        ++battle_removal_frame_offset_;
        apply_battle_removal_frame();
        const auto hold = std::max<std::uint8_t>(
            1, battle_removal_frames_[battle_removal_frame_offset_].hold_ticks);
        battle_next_tick_ms_ = update_ms_ + static_cast<std::uint32_t>(hold) * 50;
      }
    }
    return;
  }
  if (battle_phase_ == 6 && battle_attack_result_visible_ &&
      static_cast<std::int32_t>(update_ms_ - battle_attack_result_ms_) >=
          static_cast<std::int32_t>(battle_attack_result_hold_ms_)) {
    complete_battle_attack();
    return;
  }
  if (battle_phase_ == 5 && battle_selected_slot_ >= 0 &&
      battle_attack_target_slot_ >= 0) {
    if (static_cast<std::int32_t>(update_ms_ - battle_next_tick_ms_) >= 0) {
      if (battle_attack_frames_.empty()) {
        resolve_battle_attack();
      } else if (battle_attack_frame_offset_ + 1 >= battle_attack_frames_.size()) {
        finish_battle_attack_presentation();
      } else {
        ++battle_attack_frame_offset_;
        apply_battle_attack_frame();
        const auto hold = std::max<std::uint8_t>(
            1, battle_attack_frames_[battle_attack_frame_offset_].hold_ticks);
        battle_next_tick_ms_ = update_ms_ + static_cast<std::uint32_t>(hold) * 50;
      }
    }
    return;
  }
  if (battle_phase_ != 2 || battle_selected_slot_ < 0) return;
  if (static_cast<std::int32_t>(update_ms_ - battle_next_tick_ms_) < 0) return;
  auto& actor = battle_actors_[battle_selected_slot_];
  // 0x44201B owns the same 48/12/6 and 48/24/12 speed banks for player and
  // scripted battle movement. Do not keep the normal-speed constants here or
  // the environment dialog will appear to work only outside battle movement.
  const auto frame_step =
      battle_movement_pixel_step(actor.class_id, movement_speed_);
  const auto frame_count = 48 / frame_step;
  static constexpr std::array<int, 4> kBank{{1, 2, 0, 2}};
  static constexpr std::array<std::array<int, 2>, 4> kDirections{{
      {{0, -1}}, {{1, 0}}, {{0, 1}}, {{-1, 0}}}};
  if (battle_step_frame_ < static_cast<std::size_t>(frame_count)) {
    const auto progress = static_cast<int>((battle_step_frame_ + 1) * frame_step);
    const auto delta = kDirections[actor.direction & 3];
    battle_actor_draw_x_ = std::clamp(
        actor.x * 0x30 + delta[0] * progress, 0,
        (static_cast<int>(battle_width_) - 1) * 0x30);
    battle_actor_draw_y_ = std::clamp(
        actor.y * 0x30 + delta[1] * progress, 0,
        (static_cast<int>(battle_height_) - 1) * 0x30);
    battle_actor_frame_ = kBank[actor.direction & 3] * 2 + (progress - 1) / 24;
    ++battle_step_frame_;
    if (battle_step_frame_ == static_cast<std::size_t>(frame_count)) {
      finish_battle_movement_step();
    }
  }
  if (battle_phase_ == 2) battle_next_tick_ms_ = update_ms_ + 50;
}

void StoryRuntime::begin_battle_attack(std::int32_t target_slot) noexcept {
  if (battle_selected_slot_ < 0 || target_slot < 0 ||
      target_slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      target_slot == battle_selected_slot_) {
    return;
  }
  auto& attacker = battle_actors_[battle_selected_slot_];
  const auto& target = battle_actors_[target_slot];
  if (attacker.status_class != 2 || attacker.hp == 0 || target.status_class != 2 ||
      target.hp == 0 || ((battle_selected_slot_ < 0x23) == (target_slot < 0x23))) {
    return;
  }
  const auto index = static_cast<std::size_t>(target.y) * battle_width_ + target.x;
  if (index >= battle_attack_cells_.size() || battle_attack_cells_[index] == 0) {
    return;
  }
  const auto dx = static_cast<int>(target.x) - static_cast<int>(attacker.x);
  const auto dy = static_cast<int>(target.y) - static_cast<int>(attacker.y);
  if (std::abs(dx) > std::abs(dy)) attacker.direction = dx > 0 ? 1 : 3;
  else attacker.direction = dy > 0 ? 2 : 0;
  attacker.bytes[0x0f] = attacker.direction;
  if (std::abs(dx) > std::abs(dy)) {
    battle_attack_defender_direction_ = dx > 0 ? 3 : 1;
  } else {
    battle_attack_defender_direction_ = dy > 0 ? 0 : 2;
  }
  battle_attack_target_slot_ = target_slot;
  battle_attack_root_slot_ = battle_selected_slot_;
  battle_attack_attacker_slot_ = battle_selected_slot_;
  battle_attack_damage_ = 0;
  battle_attack_mp_damage_ = 0;
  battle_attack_critical_ = false;
  battle_attack_iteration_ = 0;
  battle_attack_counter_depth_ = 0;
  battle_attack_result_visible_ = false;
  battle_attack_result_ms_ = 0;
  battle_attack_result_hold_ms_ = 0;
  battle_attack_frames_.clear();
  battle_attack_frame_offset_ = 0;
  battle_attack_sound_id_ = -1;
  battle_move_cells_.clear();
  battle_move_costs_.clear();
  battle_attack_cells_.clear();
  battle_phase_ = 5;
  battle_next_tick_ms_ = update_ms_ + 150;
}

void StoryRuntime::resolve_battle_attack() noexcept {
  if (battle_attack_attacker_slot_ < 0 || battle_attack_target_slot_ < 0) return;
  auto& attacker = battle_actors_[battle_attack_attacker_slot_];
  auto& target = battle_actors_[battle_attack_target_slot_];
  auto damage = battle_random_chance(
                    battle_attack_chance(battle_attack_attacker_slot_,
                                         battle_attack_target_slot_))
                    ? battle_attack_damage_value(battle_attack_attacker_slot_,
                                                 battle_attack_target_slot_)
                    : 0;
  if (damage != 0) {
    const auto draw = battle_random_draw() % 7;
    damage = draw < 3 ? std::max<std::uint32_t>(1, damage - draw)
                      : damage - 2 + draw;
  }
  std::uint32_t critical_chance = 1;
  if (battle_actor_has_equipment_category(battle_attack_attacker_slot_, 0x29)) {
    critical_chance = 100;
  } else if (attacker.luck >= target.luck * 3) {
    critical_chance = 100;
  } else if (attacker.luck >= target.luck * 2) {
    critical_chance = target.luck == 0
                          ? 100
                          : 20 + (attacker.luck - target.luck * 2) * 80 /
                                     target.luck;
  } else if (attacker.luck >= target.luck) {
    critical_chance = target.luck == 0
                          ? 100
                          : 2 + (attacker.luck - target.luck) * 18 / target.luck;
  }
  battle_attack_critical_ = target.hp > 0 &&
                            battle_random_chance(critical_chance);
  if (battle_attack_critical_) {
    damage = battle_actor_has_equipment_category(
                 battle_attack_target_slot_, 0x39)
                 ? 0
                 : damage * 3 / 2;
  }
  const auto mp_shield = target.mp > 0 &&
                         battle_actor_has_equipment_category(
                             battle_attack_target_slot_, 0x3c);
  battle_attack_damage_ = mp_shield ? 0 : std::min(damage, target.hp);
  battle_attack_mp_damage_ = mp_shield ? std::min(damage, target.mp) : 0;
  target.bytes[0x0d] &= static_cast<std::uint8_t>(~0x20);
  target.status_flags &= static_cast<std::uint8_t>(~0x20);
  target.bytes[0x1e] = target.status_flags;
  build_battle_attack_timeline();
  battle_attack_frame_offset_ = 0;
  battle_attack_result_visible_ = false;
  battle_attack_result_ms_ = 0;
  battle_attack_result_hold_ms_ = 0;
  battle_phase_ = 5;
  if (!battle_attack_frames_.empty()) {
    apply_battle_attack_frame();
    const auto hold = std::max<std::uint8_t>(
        1, battle_attack_frames_.front().hold_ticks);
    battle_next_tick_ms_ = update_ms_ + static_cast<std::uint32_t>(hold) * 50;
  }
}

void StoryRuntime::build_battle_attack_timeline() noexcept {
  battle_attack_frames_.clear();
  if (battle_attack_attacker_slot_ < 0 || battle_attack_target_slot_ < 0) return;
  const auto& attacker = battle_actors_[battle_attack_attacker_slot_];
  const auto& target = battle_actors_[battle_attack_target_slot_];
  const auto movement_type = [](std::uint8_t class_id) -> std::uint8_t {
    return class_id < 0x27 ? static_cast<std::uint8_t>(class_id / 3)
                           : class_id < 0x35
                                 ? static_cast<std::uint8_t>(class_id - 0x1a)
                                 : std::uint8_t{27};
  };
  const auto type = movement_type(attacker.class_id);
  static constexpr std::array<std::uint8_t, 8> kWeaponPathTypes{{
      0, 1, 7, 9, 10, 14, 15, 18}};
  const bool weapon_path =
      std::find(kWeaponPathTypes.begin(), kWeaponPathTypes.end(), type) !=
      kWeaponPathTypes.end();
  const bool two_handed = type == 2 || type == 4;
  const auto sound_for_step = [this, &target, weapon_path, two_handed](
                                  std::uint8_t step) -> std::int16_t {
    if (step == 2) return weapon_path ? 0x22 : two_handed ? 0x25 : 0x20;
    if (step == 8) return battle_attack_critical_ ? 0x21 : -1;
    if (step != 13) return -1;
    if (target.hp == 0) return 7;
    if (battle_attack_damage_ == 0 && battle_attack_mp_damage_ == 0) {
      return static_cast<std::int16_t>(0x1e + (battle_attack_critical_ ? 1 : 0));
    }
    return static_cast<std::int16_t>(0x23 + (battle_attack_critical_ ? 1 : 0));
  };
  std::uint8_t attacker_visual = 0;
  std::int8_t attacker_frame = -1;
  std::array<std::uint8_t, 6> attacker_flash{};
  std::uint8_t attacker_flash_count = 0;
  std::uint8_t defender_visual = 0;
  std::int8_t defender_frame = -1;
  std::array<std::uint8_t, 6> defender_flash{};
  std::uint8_t defender_flash_count = 0;
  bool defender_critical_color = false;
  const auto damaged = battle_attack_damage_ != 0 || battle_attack_mp_damage_ != 0;
  const auto miss_frame = std::array<std::int8_t, 4>{1, 2, 0, 2};
  const auto displacement = damaged ? (battle_attack_critical_ ? 8 : 4) : 8;
  const auto offsets = std::array<std::array<std::int8_t, 2>, 4>{{
      {{0, static_cast<std::int8_t>(displacement)}},
      {{static_cast<std::int8_t>(-displacement), 0}},
      {{0, static_cast<std::int8_t>(-displacement)}},
      {{static_cast<std::int8_t>(displacement), 0}}}};
  const auto append = [this, &attacker_visual, &attacker_frame, &attacker_flash,
                       &attacker_flash_count, &defender_visual, &defender_frame,
                       &defender_flash, &defender_flash_count,
                       &defender_critical_color, &offsets, &sound_for_step](
                          std::uint8_t step, std::uint8_t hold_ticks,
                          bool mark_target_injured, bool emit_step_sound = true) {
    StoryBattleAttackPresentationFrame frame;
    frame.step = step;
    frame.attacker_visual = attacker_visual;
    frame.attacker_frame = attacker_frame;
    frame.attacker_flash = attacker_flash;
    frame.attacker_flash_count = attacker_flash_count;
    frame.defender_visual = defender_visual;
    frame.defender_frame = defender_frame;
    frame.defender_flash = defender_flash;
    frame.defender_flash_count = defender_flash_count;
    frame.defender_critical_color = defender_critical_color;
    if (defender_visual == 2) {
      const auto facing = battle_attack_defender_direction_ & 3;
      frame.defender_offset_x = offsets[facing][0];
      frame.defender_offset_y = offsets[facing][1];
    }
    frame.hold_ticks = hold_ticks;
    frame.sound = emit_step_sound ? sound_for_step(step) : -1;
    frame.mark_target_injured = mark_target_injured;
    battle_attack_frames_.push_back(frame);
  };

  for (std::uint8_t step = 0; step < 0x1b; ++step) {
    std::uint8_t hold_ticks = 1;
    bool mark_target_injured = false;
    switch (step) {
      case 0:
        defender_visual = 1;
        attacker_visual = 2;
        attacker_frame = std::array<std::int8_t, 4>{7, 8, 6, 8}
                             [attacker.direction & 3];
        break;
      case 2:
        defender_visual = 1;
        attacker_visual = 3;
        attacker_frame = 0;
        attacker_flash_count = 0;
        break;
      case 8: {
        defender_visual = 1;
        attacker_visual = 3;
        attacker_frame = two_handed ? 1 : 0;
        attacker_flash_count = 0;
        if (battle_attack_critical_) {
          append(step, 1, mark_target_injured);
          static constexpr std::array<std::uint8_t, 6> kStages{{1, 1, 2, 2, 3, 3}};
          for (std::size_t index = 0; index < kStages.size(); ++index) {
            attacker_flash[index] = kStages[index];
            attacker_flash_count = static_cast<std::uint8_t>(index + 1);
            const auto final = index + 1 == kStages.size();
            append(step, final && two_handed ? 8 : 1, mark_target_injured, false);
          }
          if (two_handed) append(step, 1, mark_target_injured, false);
          continue;
        }
        if (two_handed) hold_ticks = 9;
        break;
      }
      case 0x0c:
        defender_visual = 1;
        attacker_visual = 3;
        attacker_frame = 1;
        attacker_flash_count = 0;
        break;
      case 0x0d:
        defender_visual = target.hp == 0 ? 1 : 2;
        defender_frame = damaged ? 3 : miss_frame[battle_attack_defender_direction_ & 3];
        defender_flash.fill(0);
        defender_flash[0] = damaged ? 12 : 0;
        defender_flash_count = damaged ? 1 : 0;
        defender_critical_color = false;
        attacker_visual = 3;
        attacker_frame = 2;
        attacker_flash_count = 0;
        break;
      case 0x0e:
        defender_visual = target.hp == 0 ? 1 : 2;
        defender_frame = damaged ? 3 : miss_frame[battle_attack_defender_direction_ & 3];
        defender_flash.fill(0);
        defender_flash[0] = damaged ? 12 : 0;
        defender_flash_count = damaged ? 1 : 0;
        defender_critical_color = damaged && battle_attack_critical_;
        attacker_visual = 3;
        attacker_frame = 3;
        attacker_flash_count = 0;
        break;
      case 0x0f:
        defender_visual = target.hp == 0 ? 1 : 2;
        defender_frame = damaged ? 3 : miss_frame[battle_attack_defender_direction_ & 3];
        defender_flash_count = 0;
        defender_critical_color = false;
        attacker_visual = 3;
        attacker_frame = 3;
        attacker_flash_count = 0;
        break;
      case 0x19: {
        const auto remaining = target.hp > battle_attack_damage_
                                   ? target.hp - battle_attack_damage_
                                   : 0;
        mark_target_injured = remaining < target.max_hp / 5;
        defender_visual = 1;
        attacker_visual = 1;
        attacker_frame = -1;
        attacker_flash_count = 0;
        break;
      }
      default:
        break;
    }
    append(step, hold_ticks, mark_target_injured);
  }
}

void StoryRuntime::apply_battle_attack_frame() noexcept {
  if (battle_attack_frame_offset_ >= battle_attack_frames_.size()) return;
  const auto& frame = battle_attack_frames_[battle_attack_frame_offset_];
  if (frame.sound >= 0) {
    battle_attack_sound_id_ = frame.sound;
    ++battle_attack_sound_serial_;
  }
  if (frame.mark_target_injured && battle_attack_target_slot_ >= 0 &&
      battle_attack_target_slot_ < static_cast<std::int32_t>(battle_actors_.size())) {
    auto& target = battle_actors_[battle_attack_target_slot_];
    target.status_flags |= 0x20;
    target.bytes[0x0d] |= 0x20;
  }
}

void StoryRuntime::finish_battle_attack_presentation() noexcept {
  if (battle_attack_target_slot_ < 0 ||
      battle_attack_target_slot_ >= static_cast<std::int32_t>(battle_actors_.size())) {
    return;
  }
  auto& target = battle_actors_[battle_attack_target_slot_];
  target.hp = target.hp > battle_attack_damage_
                  ? target.hp - battle_attack_damage_
                  : 0;
  target.mp = target.mp > battle_attack_mp_damage_
                  ? target.mp - battle_attack_mp_damage_
                  : 0;
  const auto write_u32 = [](std::uint8_t* bytes, std::size_t offset,
                            std::uint32_t value) {
    for (std::size_t index = 0; index < 4; ++index) {
      bytes[offset + index] = static_cast<std::uint8_t>(value >> (index * 8));
    }
  };
  write_u32(target.bytes.data(), 0x10, target.hp);
  write_u32(target.bytes.data(), 0x14, target.mp);
  if (battle_attack_damage_ != 0 || battle_attack_mp_damage_ != 0) {
    for (const auto& effect : std::array<std::array<std::uint8_t, 2>, 4>{{
             {{0x23, 8}}, {{0x24, 16}}, {{0x25, 2}}, {{0x26, 4}}}}) {
      if (battle_actor_has_equipment_category(battle_attack_attacker_slot_, effect[0])) {
        target.status_flags |= effect[1];
        target.bytes[0x1e] |= effect[1];
      }
    }
  }
  target.bytes[0x1e] = target.status_flags;
  target.bytes[0x0d] &= static_cast<std::uint8_t>(~0x20);
  if (target.status_flags & 0x20) target.bytes[0x0d] |= 0x20;
  battle_attack_result_visible_ = true;
  battle_attack_result_ms_ = update_ms_;
  battle_attack_result_hold_ms_ = target.render_mode == 0 ? 850 : 650;
  battle_phase_ = 6;
}

bool StoryRuntime::battle_attack_shape_contains(
    std::int32_t attacker_slot, std::int32_t target_slot) const noexcept {
  if (attacker_slot < 0 || target_slot < 0 ||
      attacker_slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      target_slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return false;
  }
  const auto& attacker = battle_actors_[attacker_slot];
  return battle_attack_reaches(attacker_slot, attacker.x, attacker.y,
                               target_slot);
}

bool StoryRuntime::begin_battle_counterattack() noexcept {
  const auto attacker_slot = battle_attack_attacker_slot_;
  const auto defender_slot = battle_attack_target_slot_;
  if (battle_attack_counter_depth_ >= 2) {
    battle_attack_counter_depth_ = 0;
    return false;
  }
  if (attacker_slot < 0 || defender_slot < 0 ||
      attacker_slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      defender_slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    battle_attack_counter_depth_ = 0;
    return false;
  }
  const auto& attacker = battle_actors_[attacker_slot];
  const auto& defender = battle_actors_[defender_slot];
  // 0x40639A requires category 0x28 only on reaction depth one or greater.
  if (battle_attack_counter_depth_ != 0 &&
      !battle_actor_has_equipment_category(defender_slot, 0x28)) {
    battle_attack_counter_depth_ = 0;
    return false;
  }
  // The current attacker's category 0x2C vetoes a counterattack. The range
  // selector is called with the current attacker as its preferred target, so
  // membership in the defender's native target shape is the decisive result.
  if (defender.hp == 0 || defender.status_class != 2 ||
      (defender.status_flags & 8) != 0 ||
      battle_actor_has_equipment_category(attacker_slot, 0x2c) ||
      !battle_attack_shape_contains(defender_slot, attacker_slot)) {
    battle_attack_counter_depth_ = 0;
    return false;
  }
  ++battle_attack_counter_depth_;
  battle_attack_attacker_slot_ = defender_slot;
  battle_attack_target_slot_ = attacker_slot;
  auto& countering = battle_actors_[defender_slot];
  const auto& target = battle_actors_[attacker_slot];
  const auto dx = static_cast<int>(target.x) - static_cast<int>(countering.x);
  const auto dy = static_cast<int>(target.y) - static_cast<int>(countering.y);
  if (std::abs(dx) > std::abs(dy)) countering.direction = dx > 0 ? 1 : 3;
  else countering.direction = dy > 0 ? 2 : 0;
  countering.bytes[0x0f] = countering.direction;
  if (std::abs(dx) > std::abs(dy)) {
    battle_attack_defender_direction_ = dx > 0 ? 3 : 1;
  } else {
    battle_attack_defender_direction_ = dy > 0 ? 0 : 2;
  }
  battle_attack_iteration_ = 0;
  battle_attack_result_visible_ = false;
  battle_attack_result_ms_ = 0;
  battle_attack_result_hold_ms_ = 0;
  battle_attack_frames_.clear();
  battle_attack_frame_offset_ = 0;
  resolve_battle_attack();
  return true;
}

void StoryRuntime::complete_battle_attack() noexcept {
  const auto acted_slot = battle_attack_root_slot_ >= 0
                              ? battle_attack_root_slot_
                              : battle_selected_slot_;
  if (battle_attack_counter_depth_ == 0 && battle_attack_iteration_ < 1 &&
      battle_attack_attacker_slot_ >= 0 && battle_attack_target_slot_ >= 0) {
    const auto chance = battle_attack_repeat_chance(
        battle_attack_attacker_slot_, battle_attack_target_slot_);
    if (battle_random_chance(chance)) {
      ++battle_attack_iteration_;
      resolve_battle_attack();
      return;
    }
  }
  if (battle_attack_target_slot_ >= 0 &&
      battle_attack_target_slot_ <
          static_cast<std::int32_t>(battle_actors_.size())) {
    auto& target = battle_actors_[battle_attack_target_slot_];
    if (target.hp == 0 && target.status_class == 2 &&
        begin_battle_removal(battle_attack_target_slot_, 0, 0)) {
      battle_attack_counter_depth_ = 0;
      return;
    }
  }
  if (begin_battle_counterattack()) return;
  battle_attack_counter_depth_ = 0;
  finish_battle_action(acted_slot);
}

bool StoryRuntime::begin_battle_removal(std::int32_t slot,
                                        std::uint8_t parameter1,
                                        std::uint8_t parameter2) noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return false;
  }
  auto& target = battle_actors_[slot];
  if (target.status_class != 2) return false;
  const auto mode = parameter1 != 0
                        ? std::uint8_t{1}
                        : (parameter2 == 0 && target.unit_id != 0)
                              ? std::uint8_t{0}
                              : std::uint8_t{2};
  battle_removal_slot_ = slot;
  battle_removal_mode_ = mode;
  battle_removal_frame_offset_ = 0;
  battle_removal_sound_id_ = -1;
  battle_attack_result_visible_ = false;
  build_battle_removal_timeline(mode);
  battle_phase_ = 7;
  begin_battle_removal_camera(slot, mode);
  return true;
}

void StoryRuntime::build_battle_removal_timeline(std::uint8_t mode) noexcept {
  battle_removal_frames_.clear();
  const auto append = [this](std::uint8_t kind, std::uint8_t frame,
                             std::uint8_t height, std::uint8_t opacity,
                             std::uint8_t hold_ticks,
                             const std::vector<std::uint8_t>& flash,
                             std::int16_t sound = -1) {
    StoryBattleRemovalFrame row;
    row.kind = kind;
    row.frame = frame;
    row.height = height;
    row.opacity = opacity;
    row.hold_ticks = hold_ticks;
    row.flash_count = static_cast<std::uint8_t>(
        std::min<std::size_t>(row.flash.size(), flash.size()));
    std::copy_n(flash.begin(), row.flash_count, row.flash.begin());
    row.sound = sound;
    battle_removal_frames_.push_back(row);
  };
  if (mode == 0) {
    for (int cycle = 0; cycle < 2; ++cycle) {
      append(0, 0, 48, 0, 3, {}, cycle == 0 ? 0x10 : -1);
      append(1, 0, 48, 0, 3, {});
    }
    return;
  }
  if (mode == 1) {
    append(2, 6, 48, 0, 4, {}, 0x06);
    for (int index = 0; index < 12; ++index) {
      append(3, 0, static_cast<std::uint8_t>(48 - index * 4), 0, 1, {},
             index == 0 ? 0x11 : -1);
    }
    return;
  }
  for (int cycle = 0; cycle < 4; ++cycle) {
    append(0, 0, 48, 0, 3, {});
    append(1, 0, 48, 0, 3, {});
  }
  for (int cycle = 0; cycle < 6; ++cycle) {
    append(0, 0, 48, 0, 1, {});
    append(1, 0, 48, 0, 1, {});
  }
  std::vector<std::uint8_t> flash;
  for (int index = 0; index < 16; ++index) {
    flash.push_back(static_cast<std::uint8_t>((index >> 1) + 1));
    append(4, 0, 48, 0, 1, flash, index == 0 ? 0x16 : -1);
  }
  for (int opacity = 0; opacity < 16; ++opacity) {
    append(5, 0, 48, static_cast<std::uint8_t>(opacity), 1, flash);
  }
}

void StoryRuntime::apply_battle_removal_frame() noexcept {
  if (battle_removal_frame_offset_ >= battle_removal_frames_.size()) return;
  const auto sound = battle_removal_frames_[battle_removal_frame_offset_].sound;
  if (sound >= 0) {
    battle_removal_sound_id_ = sound;
    ++battle_removal_sound_serial_;
  }
}

void StoryRuntime::finish_battle_removal() noexcept {
  const auto acted_slot = battle_selected_slot_;
  const auto retired_slot = battle_removal_slot_;
  battle_camera_steps_.clear();
  battle_camera_step_offset_ = 0;
  battle_camera_motion_active_ = false;
  if (retired_slot >= 0) {
    retire_battle_actor(retired_slot);
    if (battle_removal_scripted_) {
      auto& retired = battle_actors_[retired_slot];
      retired.bytes[0x0d] &= static_cast<std::uint8_t>(~0x80);
      retired.flags = retired.bytes[0x0d];
    }
  }
  if (battle_removal_scripted_) {
    if (start_next_scripted_retirement()) return;
    battle_phase_ = battle_phase_before_scripted_removal_;
    battle_next_tick_ms_ = update_ms_;
    return;
  }
  if (battle_strategy_removal_acted_slot_ >= 0) {
    if (start_next_battle_strategy_removal()) return;
    const auto acted_slot = battle_strategy_removal_acted_slot_;
    battle_strategy_removal_slots_.clear();
    battle_strategy_removal_index_ = 0;
    battle_strategy_removal_acted_slot_ = -1;
    finish_battle_action(acted_slot);
    return;
  }
  finish_battle_action(acted_slot);
}

bool StoryRuntime::start_next_battle_strategy_removal() noexcept {
  while (battle_strategy_removal_index_ <
         battle_strategy_removal_slots_.size()) {
    const auto slot = battle_strategy_removal_slots_[
        battle_strategy_removal_index_++];
    if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) {
      continue;
    }
    const auto& actor = battle_actors_[slot];
    if (actor.status_class == 2 && actor.hp == 0 &&
        begin_battle_removal(slot, 0, 0)) {
      return true;
    }
  }
  return false;
}

void StoryRuntime::retire_battle_actor(std::int32_t slot) noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) return;
  auto& target = battle_actors_[slot];
  const auto affiliation = target.bytes[4];
  const auto unit_id = target.unit_id;
  target.status_class = 3;
  target.bytes[0x0c] = 3;
  target.bytes[0x1e] = 0;
  target.status_flags = 0;
  target.bytes[0x0d] &= static_cast<std::uint8_t>(~0x08);
  if (target.x < battle_width_ && target.y < battle_height_) {
    battle_occupancy_[static_cast<std::size_t>(target.y) * battle_width_ +
                      target.x] = 0xff;
  }
  if (unit_id < characters_.size() && characters_[unit_id][0x2a] == 0) {
    auto& counter = characters_[unit_id][0x29];
    if (counter != 0xff) ++counter;
  }
  for (auto& actor : battle_actors_) {
    if (actor.bytes[0x08] != affiliation) continue;
    if (actor.bytes[0x0e] != 0 && actor.bytes[0x0e] != 4) continue;
    actor.bytes[0x08] = 0xff;
    actor.bytes[0x0e] = 1;
  }
  if (battle_hover_slot_ == slot) battle_hover_slot_ = -1;
}

bool StoryRuntime::s00_battle_outcome(std::int32_t* branch) const noexcept {
  if (branch == nullptr || combat_scenario_ != 0) return false;
  const auto find_unit = [this](std::uint16_t unit_id)
      -> const StoryBattleActorState* {
    for (const auto& actor : battle_actors_) {
      if (actor.unit_id == unit_id) return &actor;
    }
    return nullptr;
  };

  // S_00's authored victory and defeat rows are 1/9 and 1/17. The recovered
  // native controller selects row 9 only after both Zhang Bao (146) and
  // Zhang Liang (147) have left the active actor table; row 17 is selected
  // when Cao Cao (0) has retired. A still-unspawned leader is not a defeat.
  const auto* leader = find_unit(0);
  if (leader != nullptr && leader->status_class != 1 && leader->hp == 0) {
    *branch = 17;
    return true;
  }
  const auto* zhang_bao = find_unit(146);
  const auto* zhang_liang = find_unit(147);
  if (zhang_bao != nullptr && zhang_liang != nullptr &&
      zhang_bao->status_class != 1 && zhang_liang->status_class != 1 &&
      !(zhang_bao->status_class == 2 && zhang_bao->hp > 0) &&
      !(zhang_liang->status_class == 2 && zhang_liang->hp > 0)) {
    *branch = 9;
    return true;
  }
  return false;
}

std::int32_t StoryRuntime::battle_actor_group_count(
    std::uint8_t group) const noexcept {
  // 0x44C8E6: only status class 2 is living. 0x43FC1A normalizes actor +5
  // into factions 0..3, while modes 4/5/6 select the native faction groups.
  std::int32_t count = 0;
  for (const auto& actor : battle_actors_) {
    if (actor.status_class != 2) continue;
    const auto faction = actor.bytes[5] < 4 ? actor.bytes[5]
                                            : std::uint8_t{0};
    const bool matches =
        group < 4 ? group == faction
        : group == 4 ? faction < 2
        : group == 5 ? faction == 2 || faction == 3
                     : true;
    if (matches) ++count;
  }
  return count;
}

std::int32_t StoryRuntime::battle_actor_group_count_in_region(
    std::uint8_t group, std::uint8_t x0, std::uint8_t y0,
    std::uint8_t x1, std::uint8_t y1) const noexcept {
  // 0x44C8E6 region mode walks the inclusive occupancy rectangle. Out-of-map
  // coordinates return the native empty marker and therefore contribute none.
  if (battle_occupancy_.size() !=
      static_cast<std::size_t>(battle_width_) * battle_height_) {
    return 0;
  }
  std::int32_t count = 0;
  const auto right = static_cast<int>(x1);
  const auto bottom = static_cast<int>(y1);
  for (int y = static_cast<int>(y0); y <= bottom; ++y) {
    if (y < 0 || y >= battle_height_) continue;
    for (int x = static_cast<int>(x0); x <= right; ++x) {
      if (x < 0 || x >= battle_width_) continue;
      const auto slot = battle_occupancy_[static_cast<std::size_t>(y) *
                                          battle_width_ + x];
      if (slot == 0xff || slot >= battle_actors_.size()) continue;
      const auto& actor = battle_actors_[slot];
      if (actor.status_class != 2) continue;
      const auto faction = actor.bytes[5] < 4 ? actor.bytes[5]
                                              : std::uint8_t{0};
      const bool matches =
          group < 4 ? group == faction
          : group == 4 ? faction < 2
          : group == 5 ? faction == 2 || faction == 3
                       : group == 6;
      if (matches) ++count;
    }
  }
  return count;
}

void StoryRuntime::refresh_enemy_battle_condition() noexcept {
  // 0x44C658 starts at slot 0x23. The two 0x3D04 state words identify an
  // explicitly configured terminal unit; when they are unset, the native
  // fallback is the living faction-group-5 count used here.
  if (battle_state_byte_ != 0) return;
  for (std::size_t slot = 0x23; slot < battle_actors_.size(); ++slot) {
    const auto& actor = battle_actors_[slot];
    if ((actor.status_class == 3 || actor.status_class == 4) &&
        battle_outcome_enemy_active_ &&
        actor.unit_id == battle_outcome_enemy_unit_) {
      write_setup_u32(&scenario_records_[5], 0, 1);
      return;
    }
  }
  if (battle_actor_group_count(5) == 0) {
    write_setup_u32(&scenario_records_[5], 0, 1);
  }
}

void StoryRuntime::refresh_friendly_battle_condition() noexcept {
  // 0x44C74D scans slots 0..0x23 for the configured terminal unit. With no
  // 0x3D08 match, unit 0 uses the native first-16 status 1/2 fallback; every
  // other leader uses the full faction-0 living count.
  if (battle_state_byte_ != 0) return;
  for (std::size_t slot = 0;
       slot < std::min<std::size_t>(0x24, battle_actors_.size()); ++slot) {
    const auto& actor = battle_actors_[slot];
    if ((actor.status_class == 3 || actor.status_class == 4) &&
        battle_outcome_friendly_active_ &&
        actor.unit_id == battle_outcome_friendly_unit_) {
      write_setup_u32(&scenario_records_[6], 0, 1);
      return;
    }
  }

  bool defeated = false;
  if (!battle_actors_.empty() && battle_actors_[0].unit_id == 0) {
    defeated = true;
    for (std::size_t slot = 0;
         slot < std::min<std::size_t>(16, battle_actors_.size()); ++slot) {
      const auto status = battle_actors_[slot].status_class;
      if (status == 1 || status == 2) {
        defeated = false;
        break;
      }
    }
  } else {
    defeated = battle_actor_group_count(0) == 0;
  }
  if (defeated) write_setup_u32(&scenario_records_[6], 0, 1);
}

bool StoryRuntime::scenario_battle_outcome(std::int32_t* branch,
                                           bool* victory) noexcept {
  if (branch == nullptr || victory == nullptr || segments_.size() < 2) {
    return false;
  }

  bool found = false;
  for (std::size_t index = 0; index < segments_[1].size(); ++index) {
    const auto& candidate = segments_[1][index];
    bool terminal = false;
    bool candidate_victory = false;
    for (const auto& predicate : candidate.predicates) {
      if (predicate.opcode == 66) {
        terminal = true;
        candidate_victory = true;
      } else if (predicate.opcode == 67) {
        terminal = true;
        candidate_victory = false;
      }
    }
    if (!terminal || !branch_matches(candidate.predicates)) continue;
    // The native branch scanner keeps the last matching candidate.
    *branch = static_cast<std::int32_t>(index);
    *victory = candidate_victory;
    found = true;
  }
  return found;
}

bool StoryRuntime::execute_scenario_battle_outcome() noexcept {
  if (battle_outcome_resolved_ || scene_mode_ != 3 ||
      dialogue_visible_ || choice_visible_ || victory_reward_visible_ ||
      unsupported_opcode_ >= 0 || ui_media_active() ||
      presentation_overlay_active()) {
    return false;
  }
  std::int32_t branch = -1;
  bool victory = false;
  if (s00_battle_outcome(&branch)) {
    victory = branch == 9;
  } else if (!scenario_battle_outcome(&branch, &victory)) {
    return false;
  }
  battle_outcome_ = victory ? 1 : 2;
  battle_outcome_resolved_ = true;
  battle_ai_active_ = false;
  scenario_opening_active_ = false;
  scenario_opening_stage_ = 0;
  reset_battle_interaction();
  if (!execute_segment_branch(1, branch)) {
    battle_outcome_ = 0;
    battle_outcome_resolved_ = false;
    return false;
  }
  return true;
}

void StoryRuntime::heal_all_script_actors() noexcept {
  // 0x41626A iterates the live 0x73-slot actor table. Only status class 2 is
  // touched; flags 2/4 and status mask 0x1E are cleared before HP is clamped
  // to the equipment-aware native maximum.
  for (auto& actor : battle_actors_) {
    if (actor.status_class != 2) continue;
    actor.bytes[0x0d] &= static_cast<std::uint8_t>(~0x06);
    actor.flags = actor.bytes[0x0d];
    actor.bytes[0x1e] = 0;
    actor.status_flags = 0;
    actor.hp = actor.max_hp;
    for (std::size_t index = 0; index < 4; ++index) {
      actor.bytes[0x10 + index] =
          static_cast<std::uint8_t>(actor.max_hp >> (index * 8));
    }
  }
}

void StoryRuntime::finish_battle_action(std::int32_t acted_slot) noexcept {
  reset_battle_interaction();
  battle_state_byte_ = 0;
  if (acted_slot >= 0 &&
      acted_slot < static_cast<std::int32_t>(battle_actors_.size())) {
    battle_actors_[acted_slot].bytes[0x0d] |= 2;
    battle_actors_[acted_slot].flags = battle_actors_[acted_slot].bytes[0x0d];
  }
  if (execute_scenario_battle_outcome()) return;
  if (battle_ai_active_) {
    finish_battle_ai_actor(acted_slot);
    return;
  }
  bool has_friendly = false;
  for (std::int32_t slot = 0; slot < 0x23; ++slot) {
    const auto& actor = battle_actors_[slot];
    if (actor.status_class != 2 || actor.hp == 0 ||
        actor.x >= battle_width_ || actor.y >= battle_height_) continue;
    has_friendly = true;
    if ((actor.bytes[0x0d] & 2) == 0) return;
  }
  if (has_friendly) begin_enemy_turn();
}

void StoryRuntime::cancel_battle_interaction() noexcept {
  if (battle_selected_slot_ >= 0 &&
      battle_selected_slot_ < static_cast<std::int32_t>(battle_actors_.size()) &&
      (battle_phase_ == 2 || battle_phase_ == 3)) {
    auto& actor = battle_actors_[battle_selected_slot_];
    if (actor.x < battle_width_ && actor.y < battle_height_) {
      battle_occupancy_[static_cast<std::size_t>(actor.y) * battle_width_ + actor.x] =
          0xff;
    }
    actor.x = static_cast<std::uint8_t>(battle_origin_x_);
    actor.y = static_cast<std::uint8_t>(battle_origin_y_);
    actor.bytes[6] = actor.x;
    actor.bytes[7] = actor.y;
    actor.direction = battle_origin_direction_;
    actor.bytes[0x0f] = actor.direction;
    if (actor.direction == 1) actor.bytes[0x0d] |= 8;
    else if (actor.direction == 3) actor.bytes[0x0d] &= static_cast<std::uint8_t>(~8);
    battle_occupancy_[static_cast<std::size_t>(actor.y) * battle_width_ + actor.x] =
        static_cast<std::uint8_t>(battle_selected_slot_);
  }
  reset_battle_interaction();
}

bool StoryRuntime::load(const std::uint8_t* data, std::size_t size, std::string* error) {
  reset();
  loaded_ = false;
  if (data == nullptr || size == 0) {
    if (error != nullptr) *error = "empty EEX input";
    return false;
  }
  raw_.assign(data, data + size);
  if (!decode(error)) {
    raw_.clear();
    return false;
  }
  loaded_ = true;
  return true;
}

bool StoryRuntime::load_scenario_targets(const std::uint8_t* data,
                                         std::size_t size,
                                         std::string* error) {
  // 0x44F7D0/0x44F860 read the two eight-byte lookup records at native
  // scenario object +0x3D04. NativeWriteScenarioObject serializes those
  // records at E-partition offset 1725 + 0x181 + 2 (2112).
  constexpr std::size_t kLookupOffset = 1725 + 0x181 + 2;
  constexpr std::size_t kLookupSize = 8;
  if (data == nullptr || size < kLookupOffset + kLookupSize) {
    if (error != nullptr) error->clear();
    return false;
  }
  const auto read_u16 = [data](std::size_t offset) {
    return static_cast<std::uint16_t>(data[offset]) |
           (static_cast<std::uint16_t>(data[offset + 1]) << 8);
  };
  battle_outcome_enemy_active_ = (data[kLookupOffset] & 1u) != 0;
  battle_outcome_enemy_unit_ = read_u16(kLookupOffset + 2);
  battle_outcome_friendly_active_ = (data[kLookupOffset + 4] & 1u) != 0;
  battle_outcome_friendly_unit_ = read_u16(kLookupOffset + 6);
  if (error != nullptr) error->clear();
  return true;
}

bool StoryRuntime::load_continuation(const std::uint8_t* data, std::size_t size,
                                     std::string* error) {
  // 0x492F90 is the script-queue object shared by consecutive R_xx/S_xx
  // programs. Its script flags, common gauge and selected input survive
  // 0x418C00 -> 0x4180C1 -> 0x417ED2; only the decoded EEX cursor changes.
  const auto flags = flags_;
  const auto gauge = gauge_;
  const auto selected_choice = selected_choice_;
  const auto money = money_;
  const auto inventory = inventory_items_;
  const auto consumables = consumable_stock_;
  const auto discovered = item_discovered_;
  const auto party_identities = party_identities_;
  const auto reward_serial = victory_reward_serial_;
  const auto common_word = story_common_word_;
  const auto interpreter_row1 = interpreter_row1_;
  const auto event_latch = story_event_latch_;
  const auto portrait_flags = story_portrait_flags_;
  const auto header_title_set = story_header_title_set_;
  const auto header_title = story_header_title_;
  const auto header_location_set = story_header_location_set_;
  const auto header_location = story_header_location_;
  if (!load(data, size, error)) return false;
  flags_ = flags;
  gauge_ = gauge;
  selected_choice_ = selected_choice;
  money_ = money;
  inventory_items_ = inventory;
  consumable_stock_ = consumables;
  item_discovered_ = discovered;
  party_identities_ = party_identities;
  victory_reward_serial_ = reward_serial;
  story_common_word_ = common_word;
  interpreter_row1_ = interpreter_row1;
  story_event_latch_ = event_latch;
  story_portrait_flags_ = portrait_flags;
  story_header_title_set_ = header_title_set;
  story_header_title_ = header_title;
  story_header_location_set_ = header_location_set;
  story_header_location_ = header_location;
  continuation_start_ = true;
  return true;
}

void StoryRuntime::seed_default_direct_scenario_party() noexcept {
  // The native scenario fixture is captured with the E-partition default
  // identity list: Cao Cao (0) followed by the 0xffff terminator. Opcode 68
  // then copies those identities into the leading scenario records before the
  // map setup records are merged by opcodes 70/71.
  party_identities_.fill(0xffff);
  party_identities_[0] = 0;
  direct_scenario_party_seeded_ = true;
}

void StoryRuntime::reset() noexcept {
  direct_scenario_party_seeded_ = false;
  reset_execution(false);
}

void StoryRuntime::reset_execution(bool preserve_common_state) noexcept {
  const auto flags = flags_;
  const auto gauge = gauge_;
  const auto selected_choice = selected_choice_;
  const auto money = money_;
  const auto inventory = inventory_items_;
  const auto consumables = consumable_stock_;
  const auto discovered = item_discovered_;
  const auto party_identities = party_identities_;
  const auto reward_serial = victory_reward_serial_;
  const auto common_word = story_common_word_;
  const auto interpreter_row1 = interpreter_row1_;
  const auto event_latch = story_event_latch_;
  const auto portrait_flags = story_portrait_flags_;
  const auto header_title_set = story_header_title_set_;
  const auto header_title = story_header_title_;
  const auto header_location_set = story_header_location_set_;
  const auto header_location = story_header_location_;
  started_ = false;
  complete_ = false;
  script_status_ = 0;
  battle_session_transition_serial_ = 0;
  ui_media_mode_ = -1;
  chapter_banner_phase_ = -1;
  chapter_banner_style_ = 0;
  chapter_banner_deadline_ms_ = 0;
  chapter_banner_text_.clear();
  battle_opening_active_ = false;
  battle_opening_started_ms_ = 0;
  script_actor_flash_active_ = false;
  script_actor_flash_slot_ = -1;
  script_actor_flash_started_ms_ = 0;
  script_battle_rectangle_flash_active_ = false;
  script_battle_rectangle_x0_ = -1;
  script_battle_rectangle_y0_ = -1;
  script_battle_rectangle_x1_ = -1;
  script_battle_rectangle_y1_ = -1;
  script_battle_rectangle_started_ms_ = 0;
  battle_notice_active_ = false;
  battle_notice_started_ms_ = 0;
  battle_notice_text_.clear();
  battle_condition_resume_script_ = true;
  duel_ = {};
  chapter_phase_ = 0;
  battle_outcome_ = 0;
  battle_outcome_resolved_ = false;
  battle_state_byte_ = 0;
  battle_outcome_enemy_active_ = false;
  battle_outcome_enemy_unit_ = 0xffff;
  battle_outcome_friendly_active_ = true;
  battle_outcome_friendly_unit_ = 0;
  scene_ready_ = false;
  dialogue_visible_ = false;
  dialogue_character_active_ = false;
  dialogue_battle_text_ = false;
  dialogue_character_unit_ = 0xffff;
  dialogue_left_pane_ = true;
  dialogue_text_page_start_ = 0;
  dialogue_text_started_ms_ = 0;
  dialogue_text_complete_ms_ = 0;
  dialogue_text_ticks_ = 0;
  dialogue_text_speed_ = 0;
  dialogue_text_paced_ = false;
  dialogue_text_skipped_ = false;
  dialogue_last_speaker_unit_ = 0xffff;
  dialogue_speaker_override_ = -1;
  unsupported_opcode_ = -1;
  scene_mode_ = 0;
  map_resource_ = 0;
  palette_resource_ = 0;
  palette_fade_active_ = false;
  palette_fade_in_ = false;
  palette_brightness_ = 100;
  story_tick_wait_active_ = false;
  pmap_resource_ = 0;
  gauge_ = 50;
  update_ms_ = 0;
  money_ = 0;
  inventory_items_.fill({});
  consumable_stock_.fill(0);
  item_discovered_.fill(0);
  victory_reward_serial_ = 0;
  victory_reward_money_ = 0;
  victory_reward_item_ids_.fill(0xff);
  victory_reward_allow_drops_ = false;
  victory_reward_visible_ = false;
  victory_reward_started_ms_ = 0;
  victory_reward_duration_ms_ = 0;
  flags_.fill(0);
  execution_frames_.clear();
  audio_events_.clear();
  audio_event_index_ = 0;
  motion_ = {};
  story_portrait_motion_ = {};
  story_portrait_dismissal_ = {};
  choice_node_ = nullptr;
  choice_options_.clear();
  choice_hovered_ = -1;
  choice_pressed_ = -1;
  choice_pending_ = -1;
  selected_choice_ = -1;
  choice_portrait_ = 0;
  choice_reveal_started_ms_ = 0;
  choice_ready_ms_ = 0;
  choice_visible_ = false;
  actors_.fill({});
  story_portrait_actors_.fill({});
  story_map_effects_.fill({});
  pending_scripted_retirements_.clear();
  pending_scripted_retirement_index_ = 0;
  battle_removal_scripted_ = false;
  battle_phase_before_scripted_removal_ = 0;
  story_text_rows_.clear();
  story_text_x_ = 8;
  story_text_y_ = 0x170;
  story_text_wait_active_ = false;
  story_text_wait_deadline_ms_ = 0;
  battle_condition_ = {};
  mcall_request_kind_ = 0;
  mcall_request_index_ = -1;
  mcall_request_x_ = 0;
  mcall_request_y_ = 0;
  mcall_request_focus_ = false;
  // The scenario loader writes DAT_004B3D08+3 before 0x418C00 starts a
  // continuation. Preserve it across that native start reset; a clean load
  // still clears it until set_combat_scenario runs.
  if (!preserve_common_state) battle_turn_limit_ = 0;
  reset_battle_interaction();
  battle_ai_active_ = false;
  battle_ai_slot_ = -1;
  battle_ai_target_slot_ = -1;
  battle_ai_target_x_ = -1;
  battle_ai_target_y_ = -1;
  battle_ai_order_.clear();
  battle_ai_order_offset_ = 0;
  battle_round_ = 1;
  battle_selection_rotation_ = 0;
  reset_scenario_setup();
  dialogue_lines_.clear();
  dialogue_index_ = 0;
  dialogue_portrait_ = 0;
  dialogue_character_active_ = false;
  dialogue_character_unit_ = 0xffff;
  dialogue_text_page_start_ = 0;
  dialogue_text_started_ms_ = 0;
  dialogue_text_complete_ms_ = 0;
  dialogue_text_ticks_ = 0;
  dialogue_text_speed_ = 0;
  dialogue_text_paced_ = false;
  dialogue_text_skipped_ = false;
  display_speaker_.clear();
  story_header_title_set_ = false;
  story_header_title_.clear();
  story_header_location_set_ = false;
  story_header_location_.clear();
  continuation_start_ = false;
  if (preserve_common_state) {
    flags_ = flags;
    gauge_ = gauge;
    selected_choice_ = selected_choice;
    money_ = money;
    inventory_items_ = inventory;
    consumable_stock_ = consumables;
    item_discovered_ = discovered;
    party_identities_ = party_identities;
    victory_reward_serial_ = reward_serial;
    story_common_word_ = common_word;
    interpreter_row1_ = interpreter_row1;
    story_event_latch_ = event_latch;
    story_portrait_flags_ = portrait_flags;
    story_header_title_set_ = header_title_set;
    story_header_title_ = header_title;
    story_header_location_set_ = header_location_set;
    story_header_location_ = header_location;
  } else {
    if (direct_scenario_party_seeded_) party_identities_ = party_identities;
    story_common_word_ = 0;
    interpreter_row1_ = 0xffffffffu;
    story_event_latch_ = false;
    story_portrait_flags_ = 0;
  }
}

void StoryRuntime::start() noexcept {
  start(0);
}

void StoryRuntime::start(std::uint32_t now_ms) noexcept {
  if (!loaded_ || segments_.empty() || segments_.front().empty()) return;
  const bool preserve_common_state = continuation_start_;
  const auto victory_target_active = battle_outcome_enemy_active_;
  const auto victory_target_unit = battle_outcome_enemy_unit_;
  const auto defeat_target_active = battle_outcome_friendly_active_;
  const auto defeat_target_unit = battle_outcome_friendly_unit_;
  reset_execution(preserve_common_state);
  update_ms_ = now_ms;
  // The E-partition scenario object outlives each EEX start reset in the
  // native loader. Keep its two target records until the next scenario object
  // is installed.
  battle_outcome_enemy_active_ = victory_target_active;
  battle_outcome_enemy_unit_ = victory_target_unit;
  battle_outcome_friendly_active_ = defeat_target_active;
  battle_outcome_friendly_unit_ = defeat_target_unit;
  started_ = true;
  const auto& branches = segments_.front();
  const SegmentBranch* selected = nullptr;
  for (const auto& branch : branches) {
    if (branch_matches(branch.predicates)) selected = &branch;
    if (unsupported_opcode_ >= 0) return;
  }
  if (selected == nullptr) {
    complete_ = true;
    return;
  }
  execution_frames_.push_back({&selected->body, 0});
  run_until_block();
}

void StoryRuntime::begin_scenario_opening() noexcept {
  // S_00 is not complete when the EEX block terminator after the map/setup
  // prefix is reached. The native queue continues with segment 1/0, the
  // friendly side pass, segment 1/1 (including opcode 76 appearances), the
  // hostile side pass and only then returns command state zero to the player.
  if (!loaded_ || segments_.size() < 2 || segments_[1].empty()) return;
  scenario_opening_active_ = true;
  scenario_opening_stage_ = 1;
}

bool StoryRuntime::player_command_ready() const noexcept {
  return scene_mode_ == 3 && script_status_ == 0 && battle_outcome_ == 0 &&
         !battle_outcome_resolved_ &&
         has_live_player_actor() &&
         battle_phase_ >= 0 && battle_phase_ <= 4 &&
         !scenario_opening_active_ && !battle_ai_active_ &&
         !dialogue_visible_ && !choice_visible_ && unsupported_opcode_ < 0 &&
         !motion_.active &&
         !battle_condition_.active &&
         !victory_reward_visible_ && !ui_media_active() &&
         !presentation_overlay_active() &&
         (scenario_opening_stage_ == 0 || scenario_opening_stage_ == 7);
}

void StoryRuntime::finish_ui_media() noexcept {
  if (!ui_media_active()) return;
  ui_media_mode_ = -1;
  if (started_ && !complete_ && !dialogue_visible_ && !choice_visible_ &&
      !party_selection_pending_ && unsupported_opcode_ < 0 &&
      !battle_condition_.active && !victory_reward_visible_ && !motion_.active) {
    run_until_block();
  }
}

bool StoryRuntime::request_ui_media_for_testing(std::int32_t mode) noexcept {
  if (mode < 0 || mode >= 4) return false;
  ui_media_mode_ = mode;
  reset_battle_interaction();
  return true;
}

void StoryRuntime::update_chapter_banner(std::uint32_t now_ms) noexcept {
  if (!chapter_banner_active()) return;
  if (static_cast<std::int32_t>(now_ms - chapter_banner_deadline_ms_) < 0) return;
  if (chapter_banner_phase_ == 0) {
    chapter_banner_phase_ = 1;
    chapter_banner_deadline_ms_ = now_ms + kChapterTitleTicks * kNativeTickMs;
    return;
  }
  chapter_banner_phase_ = -1;
  if (started_ && !complete_ && !dialogue_visible_ && !choice_visible_ &&
      !party_selection_pending_ && unsupported_opcode_ < 0 &&
      !battle_condition_.active && !victory_reward_visible_ && !motion_.active &&
      !ui_media_active()) {
    run_until_block();
  }
}

const std::uint8_t* StoryRuntime::battle_opening_text() const noexcept {
  return kBattleOpeningText.data();
}

std::int32_t StoryRuntime::battle_opening_text_size() noexcept {
  return static_cast<std::int32_t>(kBattleOpeningText.size());
}

void StoryRuntime::update_battle_opening(std::uint32_t now_ms) noexcept {
  if (!battle_opening_active_) return;
  if (static_cast<std::int32_t>(now_ms - battle_opening_started_ms_) <
      static_cast<std::int32_t>(kBattleOpeningTicks * kNativeClockTickMs)) {
    return;
  }
  battle_opening_active_ = false;
  if (started_ && !complete_ && !dialogue_visible_ && !choice_visible_ &&
      !party_selection_pending_ && unsupported_opcode_ < 0 &&
      !battle_condition_.active && !victory_reward_visible_ && !motion_.active &&
      !ui_media_active()) {
    run_until_block();
  }
}

void StoryRuntime::update_script_actor_flash(std::uint32_t now_ms) noexcept {
  if (!script_actor_flash_active()) return;
  if (static_cast<std::int32_t>(now_ms - script_actor_flash_started_ms_) <
      static_cast<std::int32_t>(kScriptActorFlashDurationMs)) {
    return;
  }
  script_actor_flash_active_ = false;
  script_actor_flash_slot_ = -1;
  if (started_ && !complete_ && !dialogue_visible_ && !choice_visible_ &&
      !party_selection_pending_ && unsupported_opcode_ < 0 &&
      !battle_condition_.active && !victory_reward_visible_ && !motion_.active &&
      !ui_media_active()) {
    run_until_block();
  }
}

void StoryRuntime::update_script_battle_rectangle_flash(
    std::uint32_t now_ms) noexcept {
  if (!script_battle_rectangle_flash_active_) return;
  if (static_cast<std::int32_t>(now_ms - script_battle_rectangle_started_ms_) <
      static_cast<std::int32_t>(kScriptBattleRectangleFlashDurationMs)) {
    return;
  }
  script_battle_rectangle_flash_active_ = false;
  script_battle_rectangle_x0_ = -1;
  script_battle_rectangle_y0_ = -1;
  script_battle_rectangle_x1_ = -1;
  script_battle_rectangle_y1_ = -1;
  if (started_ && !complete_ && !dialogue_visible_ && !choice_visible_ &&
      !party_selection_pending_ && unsupported_opcode_ < 0 &&
      !battle_condition_.active && !victory_reward_visible_ && !motion_.active &&
      !ui_media_active()) {
    run_until_block();
  }
}

void StoryRuntime::update_battle_notice(std::uint32_t now_ms) noexcept {
  if (!battle_notice_active_) return;
  if (static_cast<std::int32_t>(now_ms - battle_notice_started_ms_) <
      static_cast<std::int32_t>(kBattleNoticeDurationMs)) {
    return;
  }
  // 0x42F433 restores the viewport with 0x473623 before 0x42C600 releases the
  // script queue. The default message speed contributes ten 50 ms ticks.
  battle_notice_active_ = false;
  battle_notice_started_ms_ = 0;
  battle_notice_text_.clear();
  if (started_ && !complete_ && !dialogue_visible_ && !choice_visible_ &&
      !party_selection_pending_ && unsupported_opcode_ < 0 &&
      !battle_condition_.active && !victory_reward_visible_ && !motion_.active &&
      !ui_media_active()) {
    run_until_block();
  }
}

bool StoryRuntime::begin_duel(std::uint16_t first,
                              std::uint16_t second) noexcept {
  if (first >= 0x200 || second >= 0x200 || first == second) return false;
  duel_ = {};
  duel_.active = true;
  duel_.waiting = true;
  duel_.units = {{first, second}};
  // 0x4486F4 presents the two portraits and centre panel through
  // 10+20+20+75 native ticks before the source script may continue.
  duel_.next_tick_ms = update_ms_ + kDuelOpeningTicks * kNativeClockTickMs;
  reset_battle_interaction();
  return true;
}

void StoryRuntime::update_duel(std::uint32_t now_ms) noexcept {
  if (!duel_.active || !duel_.waiting) return;
  if (static_cast<std::int32_t>(now_ms - duel_.next_tick_ms) < 0) return;
  duel_.waiting = false;
  duel_.next_tick_ms = 0;
  if (duel_.closing) {
    duel_ = {};
  }
  if (started_ && !complete_ && !dialogue_visible_ && !choice_visible_ &&
      !party_selection_pending_ && unsupported_opcode_ < 0 &&
      !battle_condition_.active && !victory_reward_visible_ && !motion_.active &&
      !ui_media_active()) {
    run_until_block();
  }
}

void StoryRuntime::begin_script_battle_rectangle_flash(
    std::int32_t x0, std::int32_t y0,
    std::int32_t x1, std::int32_t y1) noexcept {
  if (scene_mode_ != 3 || battle_width_ <= 0 || battle_height_ <= 0) return;
  script_battle_rectangle_x0_ = std::clamp(x0, 0, battle_width_ - 1);
  script_battle_rectangle_y0_ = std::clamp(y0, 0, battle_height_ - 1);
  script_battle_rectangle_x1_ = std::clamp(x1, 0, battle_width_ - 1);
  script_battle_rectangle_y1_ = std::clamp(y1, 0, battle_height_ - 1);
  if (script_battle_rectangle_x0_ > script_battle_rectangle_x1_ ||
      script_battle_rectangle_y0_ > script_battle_rectangle_y1_) {
    return;
  }
  reset_battle_interaction();
  const auto center_x = script_battle_rectangle_x0_ +
      (script_battle_rectangle_x1_ - script_battle_rectangle_x0_ > 2
           ? (script_battle_rectangle_x1_ - script_battle_rectangle_x0_ + 1) / 2
           : 0);
  const auto center_y = script_battle_rectangle_y0_ +
      (script_battle_rectangle_y1_ - script_battle_rectangle_y0_ > 2
           ? (script_battle_rectangle_y1_ - script_battle_rectangle_y0_ + 1) / 2
           : 0);
  // 0x45503F resolves the center of the scripted rectangle, then centers the
  // viewport on that cell. 0x454CEF commits a camera path in bounded steps.
  const auto steps = battle_camera_path(
      center_x, center_y, true);
  if (!steps.empty()) {
    battle_camera_x_ = steps.back().x;
    battle_camera_y_ = steps.back().y;
  }
  script_battle_rectangle_started_ms_ = update_ms_;
  script_battle_rectangle_flash_active_ = true;
}

bool StoryRuntime::begin_script_actor_flash(std::uint16_t unit_id) noexcept {
  if (scene_mode_ != 3) return false;
  const auto found = std::find_if(
      battle_actors_.begin(), battle_actors_.end(),
      [unit_id](const StoryBattleActorState& actor) {
        return actor.unit_id == unit_id && actor.status_class == 2;
      });
  if (found == battle_actors_.end()) return false;
  reset_battle_interaction();
  const auto steps = battle_camera_path(found->x, found->y, true);
  if (!steps.empty()) {
    battle_camera_x_ = steps.back().x;
    battle_camera_y_ = steps.back().y;
  }
  script_actor_flash_slot_ =
      static_cast<std::int32_t>(found - battle_actors_.begin());
  script_actor_flash_started_ms_ = update_ms_;
  script_actor_flash_active_ = true;
  return true;
}

bool StoryRuntime::execute_segment_branch(std::int32_t segment,
                                          std::int32_t branch) noexcept {
  if (segment < 0 || branch < 0 ||
      segment >= static_cast<std::int32_t>(segments_.size()) ||
      branch >= static_cast<std::int32_t>(segments_[segment].size())) {
    return false;
  }
  complete_ = false;
  unsupported_opcode_ = -1;
  execution_frames_.clear();
  execution_frames_.push_back({&segments_[segment][branch].body, 0});
  run_until_block();
  return true;
}

void StoryRuntime::update_scenario_opening() noexcept {
  if (!scenario_opening_active_) return;
  if (battle_outcome_resolved_) {
    scenario_opening_active_ = false;
    scenario_opening_stage_ = 0;
    return;
  }
  switch (scenario_opening_stage_) {
    case 1:
      if (!complete_ || dialogue_visible_ || choice_visible_ || motion_.active ||
          unsupported_opcode_ >= 0 || ui_media_active()) {
        return;
      }
      if (!execute_segment_branch(1, 0)) {
        scenario_opening_active_ = false;
        scenario_opening_stage_ = 0;
        return;
      }
      scenario_opening_stage_ = 2;
      return;
    case 2:
      if (!complete_ || dialogue_visible_ || choice_visible_ || motion_.active ||
          unsupported_opcode_ >= 0 || ui_media_active()) {
        return;
      }
      begin_friendly_turn();
      scenario_opening_stage_ = 3;
      return;
    case 3:
      if (!battle_ai_active_) scenario_opening_stage_ = 4;
      return;
    case 4:
      if (!complete_ || dialogue_visible_ || choice_visible_ || motion_.active ||
          unsupported_opcode_ >= 0 || ui_media_active()) {
        return;
      }
      if (!execute_segment_branch(1, 1)) {
        scenario_opening_active_ = false;
        scenario_opening_stage_ = 0;
        return;
      }
      scenario_opening_stage_ = 5;
      return;
    case 5:
      if (!complete_ || dialogue_visible_ || choice_visible_ || motion_.active ||
          unsupported_opcode_ >= 0 || ui_media_active()) {
        return;
      }
      begin_enemy_turn(true);
      scenario_opening_stage_ = 6;
      return;
    case 6:
      if (!battle_ai_active_) {
        scenario_opening_stage_ = 7;
        scenario_opening_active_ = false;
        complete_ = true;
        battle_state_byte_ = 0;
        reset_battle_interaction();
      }
      return;
    default:
      return;
  }
}

bool StoryRuntime::take_audio_event(StoryAudioEvent& event) noexcept {
  if (audio_event_index_ >= audio_events_.size()) {
    event = {};
    audio_events_.clear();
    audio_event_index_ = 0;
    return false;
  }
  event = audio_events_[audio_event_index_++];
  if (audio_event_index_ == audio_events_.size()) {
    audio_events_.clear();
    audio_event_index_ = 0;
  }
  return true;
}

void StoryRuntime::update(std::uint32_t now_ms) noexcept {
  update_ms_ = now_ms;
  update_battle_weather(now_ms);
  if (ui_media_active()) return;
  if (palette_fade_active_) {
    update_story_palette_fade(now_ms);
    return;
  }
  if (story_tick_wait_active_) {
    story_tick_wait_active_ = false;
    if (started_ && !complete_ && !dialogue_visible_ && !choice_visible_ &&
        !party_selection_pending_ && unsupported_opcode_ < 0) {
      run_until_block();
    }
    return;
  }
  if (mcall_request_kind_ != 0) return;
  if (battle_condition_.active) {
    if (static_cast<std::int32_t>(now_ms - battle_condition_.next_tick_ms) >= 0) {
      advance_battle_condition_tick();
    }
    return;
  }
  if (script_actor_flash_active()) {
    update_script_actor_flash(now_ms);
    return;
  }
  if (script_battle_rectangle_flash_active_) {
    update_script_battle_rectangle_flash(now_ms);
    return;
  }
  if (battle_notice_active_) {
    update_battle_notice(now_ms);
    return;
  }
  if (duel_.active && duel_.waiting) {
    update_duel(now_ms);
    return;
  }
  if (battle_opening_active()) {
    update_battle_opening(now_ms);
    return;
  }
  if (chapter_banner_active()) {
    update_chapter_banner(now_ms);
    return;
  }
  if (victory_reward_visible_) {
    if (victory_reward_elapsed_ms() < victory_reward_duration_ms_) return;
    victory_reward_visible_ = false;
    if (started_ && !complete_ && !dialogue_visible_ && !choice_visible_ &&
        !party_selection_pending_ && !battle_condition_.active &&
        unsupported_opcode_ < 0) {
      run_until_block();
    }
    return;
  }
  if (story_text_wait_active_) {
    if (static_cast<std::int32_t>(now_ms - story_text_wait_deadline_ms_) >= 0) {
      finish_story_text_wait();
    }
    return;
  }
  if (story_portrait_dismissal_.active) {
    if (static_cast<std::int32_t>(now_ms - story_portrait_dismissal_.next_tick_ms) >= 0) {
      advance_story_portrait_dismissal_tick();
    }
    return;
  }
  if (dialogue_visible_) {
    update_dialogue_text(now_ms);
    return;
  }
  // 0x459487 owns the same actor table and occupancy plane as the battle
  // controllers. Finish a scripted route before allowing the AI controller to
  // prepare another route; otherwise both movers can legally observe an old
  // occupancy snapshot and commit different actors into the same cell.
  if (motion_.active) {
    if (static_cast<std::int32_t>(now_ms - motion_.next_tick_ms) >= 0) {
      motion_.next_tick_ms = now_ms + 50;
      advance_motion_tick();
      if (!motion_.active && !dialogue_visible_ && !choice_visible_ && !complete_ &&
          unsupported_opcode_ < 0) {
        run_until_block();
      }
    }
    return;
  }
  update_scenario_opening();
  // A resolved terminal branch can still own scripted actor retirements and
  // their camera/removal sequences before control reaches opcodes 13/89.
  // Keep the battle presentation state machine alive; the outcome resolver is
  // independently guarded by battle_outcome_resolved_.
  if (scene_mode_ == 3) {
    update_battle_interaction();
    if (battle_phase_ == 2 || battle_phase_ == 5 || battle_phase_ == 6 ||
        battle_phase_ == 7) {
      return;
    }
  }
  if (choice_pending_ >= 0 &&
      static_cast<std::int32_t>(now_ms - choice_ready_ms_) >= 0) {
    commit_choice(choice_pending_);
    return;
  }
  advance_story_map_effect_motion_tick(now_ms);
  bool effect_wait_finished = false;
  if (story_effect_wait_identity_ != 0xffff) {
    const auto waited = std::find_if(
        story_map_effects_.begin(), story_map_effects_.end(),
        [this](const StoryMapEffectState& effect) {
          return effect.identity == story_effect_wait_identity_;
        });
    if (waited == story_map_effects_.end() || !waited->moving) {
      story_effect_wait_identity_ = 0xffff;
      effect_wait_finished = true;
    }
  }
  if (story_effect_wait_all_ && !has_story_map_effect_motion()) {
    story_effect_wait_all_ = false;
    effect_wait_finished = true;
  }
  if (effect_wait_finished && !dialogue_visible_ && !choice_visible_ &&
      !complete_ && unsupported_opcode_ < 0) {
    run_until_block();
  }
  if (motion_.active) {
    // 0x429908/0x42A361 run the effect sequence on the native 50 ms cadence.
    if (static_cast<std::int32_t>(now_ms - motion_.next_tick_ms) >= 0) {
      motion_.next_tick_ms = now_ms + 50;
      advance_motion_tick();
      if (!motion_.active && !dialogue_visible_ && !choice_visible_ && !complete_ &&
          unsupported_opcode_ < 0) {
        run_until_block();
      }
    }
    return;
  }
  if (story_portrait_motion_.active) {
    // 0x432AF4 presents one bounded portrait step, waits one native tick and
    // then repeats until the record reaches the exact destination.
    if (static_cast<std::int32_t>(now_ms - story_portrait_motion_.next_tick_ms) >= 0) {
      story_portrait_motion_.next_tick_ms = now_ms + kNativeTickMs;
      advance_story_portrait_motion_tick();
      if (!story_portrait_motion_.active && !dialogue_visible_ &&
          !choice_visible_ && !complete_ && unsupported_opcode_ < 0) {
        run_until_block();
      }
    }
    return;
  }
  if (started_ && !dialogue_visible_ && !choice_visible_ && !complete_ &&
      !party_selection_pending_ && !battle_condition_.active &&
      unsupported_opcode_ < 0) {
    run_until_block();
  }
}

void StoryRuntime::set_pointer(std::int32_t client_x, std::int32_t client_y) noexcept {
  pointer_x_ = client_x;
  pointer_y_ = client_y;
  if (dialogue_visible_) {
    // 0x42D5F1 owns the input loop while the text record is open. The map
    // must not retain a battlefield hover underneath it.
    // 0x42C646 switches to cursor 1 while a page waits; 0x42C733 uses
    // cursor 3 for the speed-three click gate.
    cursor_mode_ = dialogue_text_complete()
                       ? (dialogue_text_speed_ == 3 ? 3 : 1)
                       : 0x0c;
    battle_hover_x_ = -1;
    battle_hover_y_ = -1;
    battle_hover_slot_ = -1;
    battle_action_menu_hovered_ = -1;
    battle_strategy_menu_hovered_row_ = -1;
    battle_strategy_menu_cancel_hovered_ = false;
    return;
  }
  // 0x4262A2 clamps unset cursor requests to the system arrow. Battlefield
  // transactions replace it with the native hand/edge resources below.
  cursor_mode_ = 0x0c;
  if (victory_reward_visible_ || battle_condition_.active ||
      ui_media_active() || presentation_overlay_active()) {
    battle_hover_x_ = -1;
    battle_hover_y_ = -1;
    battle_hover_slot_ = -1;
    battle_action_menu_hovered_ = -1;
    battle_strategy_menu_hovered_row_ = -1;
    battle_strategy_menu_cancel_hovered_ = false;
    return;
  }
  if (scene_mode_ == 3 && !dialogue_visible_ && !choice_visible_) {
    battle_hover_x_ = -1;
    battle_hover_y_ = -1;
    battle_hover_slot_ = -1;
    if (battle_item_menu_target_active_) {
      battle_action_menu_hovered_ = -1;
      battle_strategy_menu_hovered_row_ = -1;
      battle_strategy_menu_cancel_hovered_ = false;
      const auto battlefield_y = client_y - kBattleViewportTop;
      if (client_x >= 0 && client_x < battle_view_width_ && battlefield_y >= 0 &&
          battlefield_y < battle_view_height_) {
        const auto world_x = (client_x + battle_camera_x_) / 0x30;
        const auto world_y = (battlefield_y + battle_camera_y_) / 0x30;
        if (world_x >= 0 && world_y >= 0 && world_x < battle_width_ &&
            world_y < battle_height_) {
          battle_hover_x_ = world_x;
          battle_hover_y_ = world_y;
        }
      }
      return;
    }
    if (battle_item_menu_visible_) {
      battle_action_menu_hovered_ = -1;
      battle_strategy_menu_hovered_row_ = -1;
      battle_strategy_menu_cancel_hovered_ = false;
      battle_item_menu_hovered_row_ =
          battle_item_menu_row_at(client_x, client_y);
      battle_item_menu_cancel_hovered_ = false;
      const auto list_bottom = battle_item_menu_y_ + 3 + 3 +
                               battle_item_menu_list_height();
      const auto cancel_x = battle_item_menu_x_ + 3 +
                            battle_item_menu_cancel_x();
      const auto cancel_y = battle_item_menu_y_ + 3 +
                            battle_item_menu_cancel_y();
      if (list_bottom < cancel_y && client_x >= cancel_x &&
          client_x < cancel_x + 75 && client_y >= cancel_y &&
          client_y < cancel_y + 21) {
        battle_item_menu_cancel_hovered_ = true;
      }
      return;
    }
    if (battle_strategy_target_active_) {
      battle_action_menu_hovered_ = -1;
      battle_strategy_menu_hovered_row_ = -1;
      battle_strategy_menu_cancel_hovered_ = false;
      update_battle_strategy_target_hover(client_x, client_y);
      return;
    }
    if (battle_strategy_detail_visible_) {
      battle_strategy_detail_confirm_hovered_ = false;
      if (client_x >= battle_strategy_detail_x_ + 3 + 189 &&
          client_x < battle_strategy_detail_x_ + 3 + 189 + 68 &&
          client_y >= battle_strategy_detail_y_ + 3 + 191 &&
          client_y < battle_strategy_detail_y_ + 3 + 191 + 20) {
        battle_strategy_detail_confirm_hovered_ = true;
      }
      return;
    }
    if (battle_phase_ == 3 && battle_strategy_menu_visible_) {
      battle_action_menu_hovered_ = -1;
      battle_strategy_menu_hovered_row_ = -1;
      battle_strategy_menu_cancel_hovered_ = false;
      const auto local_x = client_x - battle_strategy_menu_x_;
      const auto local_y = client_y - battle_strategy_menu_y_;
      const auto cancel_x = 3 + battle_strategy_menu_cancel_x_;
      const auto cancel_y = 3 + battle_strategy_menu_cancel_y_;
      if (local_x >= cancel_x && local_x < cancel_x + 75 &&
          local_y >= cancel_y && local_y < cancel_y + 21) {
        battle_strategy_menu_cancel_hovered_ = true;
        return;
      }
      const auto list_x = 3 + battle_strategy_menu_list_x_;
      const auto list_y = 3 + battle_strategy_menu_list_y_;
      if (local_x < list_x || local_x >= list_x + battle_strategy_menu_list_width_ ||
          local_y < list_y + 18 ||
          local_y >= list_y + battle_strategy_menu_list_height_ - 2) {
        return;
      }
      const auto visible =
          (battle_strategy_menu_list_height_ - 18) / 17;
      const auto row = (local_y - list_y - 18) / 17;
      if (row >= 0 && row < visible) {
        const auto absolute = battle_strategy_menu_scroll_row_ + row;
        if (absolute < battle_strategy_menu_count()) {
          battle_strategy_menu_hovered_row_ = absolute;
        }
      }
      return;
    }
    if (battle_phase_ == 3 && battle_action_menu_visible_) {
      battle_action_menu_hovered_ = -1;
      const auto local_x = client_x - (battle_action_menu_x_ + 3);
      const auto local_y = client_y - (battle_action_menu_y_ + 3);
      if (local_x >= 0 && local_x < 83) {
        if (local_y >= 2 && local_y < 23) battle_action_menu_hovered_ = 0x507;
        else if (local_y >= 23 && local_y < 44) battle_action_menu_hovered_ = 0x508;
        else if (local_y >= 44 && local_y < 65) battle_action_menu_hovered_ = 0x509;
        else if (local_y >= 69 && local_y < 90) battle_action_menu_hovered_ = 0x50b;
        else if (local_y >= 95 && local_y < 116) battle_action_menu_hovered_ = 2;
      }
      return;
    }
    const auto battlefield_y = client_y - kBattleViewportTop;
    if (client_x >= 0 && client_x < battle_view_width_ &&
        battlefield_y >= 0 && battlefield_y < battle_view_height_) {
      // 0x454709 derives the four edge bands before 0x454003 materializes the
      // hover cache. Compute the edge mode from the current camera, commit at
      // most one camera cell, then derive the cell from the committed camera so
      // a moving viewport can never leave a second stale hover cell behind.
      std::int32_t vertical = 0;
      std::int32_t horizontal = 0;
      if (client_x < 0x30 && battle_camera_x_ > 0) vertical = 6;
      if (client_x >= battle_view_width_ - 0x30 &&
          battle_camera_x_ <
              std::max(0, battle_width_ * 0x30 - battle_view_width_)) {
        vertical = 2;
      }
      if (battlefield_y < 0x30 && battle_camera_y_ > 0) horizontal = 4;
      if (battlefield_y >= battle_view_height_ - 0x30 &&
          battle_camera_y_ <
              std::max(0, battle_height_ * 0x30 - battle_view_height_)) {
        horizontal = 8;
      }
      if (vertical != 0 && horizontal != 0) {
        cursor_mode_ = horizontal == 8 && vertical == 2
                           ? 9
                           : (vertical + horizontal) / 2;
      } else {
        cursor_mode_ = vertical != 0 ? vertical : horizontal;
      }
      if (vertical == 2) update_battle_camera(1);
      else if (vertical == 6) update_battle_camera(3);
      if (horizontal == 4) update_battle_camera(0);
      else if (horizontal == 8) update_battle_camera(2);

      const auto world_x = (client_x + battle_camera_x_) / 0x30;
      const auto world_y = (battlefield_y + battle_camera_y_) / 0x30;
      if (world_x >= 0 && world_y >= 0 && world_x < battle_width_ &&
          world_y < battle_height_) {
        battle_hover_x_ = world_x;
        battle_hover_y_ = world_y;
        const auto marker = battle_occupancy_[static_cast<std::size_t>(world_y) *
                                              battle_width_ + world_x];
        if (marker != 0xff && marker < battle_actors_.size()) {
          const auto& actor = battle_actors_[marker];
          if (actor.status_class == 2 &&
              battle_actor_visibility_state(marker) != 0) {
            battle_hover_slot_ = marker;
          }
        }
      }
    }
  }
  choice_hovered_ = -1;
  if (!choice_visible_ || choice_pending_ >= 0 || choice_reveal_stage() != 0) return;
  const auto panel_x = (client_width_ >> 1) - 0xd8;
  const auto panel_y = (client_height_ >> 1) - 0x30;
  const std::int32_t text_x = ((panel_x + 0x70) >> 3) << 3;
  const std::int32_t text_y = panel_y + 0x1d;
  constexpr std::int32_t text_width = 0x120;
  constexpr std::int32_t row_height = 0x12;
  constexpr std::int32_t row_advance = 0x14;
  if (client_x < text_x || client_x >= text_x + text_width || client_y < text_y) return;
  const std::int32_t row = (client_y - text_y) / row_advance;
  const std::int32_t offset = (client_y - text_y) % row_advance;
  if (row >= 0 && row < static_cast<std::int32_t>(choice_options_.size()) &&
      offset < row_height) {
    choice_hovered_ = row;
  }
}

bool StoryRuntime::scroll_battle_strategy_menu(std::int32_t direction) noexcept {
  if (!battle_strategy_menu_visible_ || direction == 0) return false;
  const auto visible = std::max(
      0, (battle_strategy_menu_list_height_ - 18) / 17);
  const auto maximum =
      std::max(0, battle_strategy_menu_count() - visible);
  const auto next = std::clamp(
      battle_strategy_menu_scroll_row_ + (direction < 0 ? -1 : 1),
      0, maximum);
  if (next == battle_strategy_menu_scroll_row_) return false;
  battle_strategy_menu_scroll_row_ = next;
  battle_strategy_menu_hovered_row_ = -1;
  return true;
}

bool StoryRuntime::scroll_battlefield_camera(std::int32_t horizontal,
                                             std::int32_t vertical) noexcept {
  // Browser wheel input is an adapter for the original grid camera movement.
  // Modal, story, battle-presentation and AI states consume the wheel without
  // changing the view; only the ordinary battlefield owns camera movement.
  if (scene_mode_ != 3 || dialogue_visible_ || choice_visible_ ||
      battle_ai_active_ || battle_action_menu_visible_ ||
      battle_strategy_menu_visible_ || battle_strategy_detail_visible_ ||
      battle_strategy_target_active_ || battle_item_menu_visible_ ||
      battle_item_menu_target_active_ ||
      battle_phase_ == 5 || battle_phase_ == 6 || battle_phase_ == 7 ||
      victory_reward_visible_ || battle_condition_.active ||
      ui_media_active() || presentation_overlay_active()) {
    return false;
  }
  const auto old_x = battle_camera_x_;
  const auto old_y = battle_camera_y_;
  if (horizontal < 0) update_battle_camera(3);
  else if (horizontal > 0) update_battle_camera(1);
  if (vertical < 0) update_battle_camera(0);
  else if (vertical > 0) update_battle_camera(2);
  return battle_camera_x_ != old_x || battle_camera_y_ != old_y;
}

void StoryRuntime::pointer_down() noexcept {
  if (victory_reward_visible_ || battle_condition_.active ||
      ui_media_active() || presentation_overlay_active()) return;
  if (story_text_wait_active_) {
    finish_story_text_wait();
    return;
  }
  if (scene_mode_ == 3 && battle_ai_active_) return;
  if (scene_mode_ == 3 && !dialogue_visible_ && !choice_visible_ &&
      battle_item_menu_target_active_) {
    return;
  }
  if (scene_mode_ == 3 && !dialogue_visible_ && !choice_visible_ &&
      battle_item_menu_visible_) {
    battle_item_menu_pressed_row_ = battle_item_menu_hovered_row_;
    battle_item_menu_cancel_pressed_ =
        battle_item_menu_cancel_hovered_;
    return;
  }
  if (scene_mode_ == 3 && !dialogue_visible_ && !choice_visible_ &&
      battle_strategy_target_active_) {
    return;
  }
  if (scene_mode_ == 3 && !dialogue_visible_ && !choice_visible_ &&
      battle_strategy_detail_visible_) {
    battle_strategy_detail_confirm_pressed_ =
        battle_strategy_detail_confirm_hovered_;
    return;
  }
  if (scene_mode_ == 3 && !dialogue_visible_ && !choice_visible_ &&
      battle_phase_ == 3 && battle_strategy_menu_visible_) {
    battle_strategy_menu_pressed_row_ = battle_strategy_menu_hovered_row_;
    battle_strategy_menu_cancel_pressed_ =
        battle_strategy_menu_cancel_hovered_;
    return;
  }
  if (scene_mode_ == 3 && !dialogue_visible_ && !choice_visible_ &&
      battle_phase_ == 3 && battle_action_menu_visible_) {
    const auto hovered = battle_action_menu_hovered_;
    battle_action_menu_pressed_ =
        hovered >= 0 && battle_action_menu_control_enabled(hovered) ? hovered : -1;
    return;
  }
  if (!choice_visible_ || choice_pending_ >= 0 || choice_reveal_stage() != 0) return;
  choice_pressed_ = choice_hovered_;
}

void StoryRuntime::pointer_up() noexcept {
  if (victory_reward_visible_ || battle_condition_.active ||
      ui_media_active() || presentation_overlay_active()) return;
  if (scene_mode_ == 3 && battle_ai_active_) return;
  if (scene_mode_ == 3 && !dialogue_visible_ && !choice_visible_ &&
      battle_item_menu_target_active_) {
    if (battle_hover_x_ >= 0 && battle_hover_y_ >= 0) {
      select_battle_item_target(battle_hover_x_, battle_hover_y_);
    }
    return;
  }
  if (scene_mode_ == 3 && !dialogue_visible_ && !choice_visible_ &&
      battle_item_menu_visible_) {
    const auto pressed = battle_item_menu_pressed_row_;
    const auto hovered = battle_item_menu_hovered_row_;
    const auto cancel_pressed = battle_item_menu_cancel_pressed_;
    const auto cancel_hovered = battle_item_menu_cancel_hovered_;
    battle_item_menu_pressed_row_ = -1;
    battle_item_menu_cancel_pressed_ = false;
    if (cancel_pressed && cancel_hovered) {
      close_battle_item_menu(true);
      return;
    }
    if (pressed >= 0 && pressed == hovered) {
      begin_battle_item_target(pressed);
    }
    return;
  }
  if (scene_mode_ == 3 && !dialogue_visible_ && !choice_visible_ &&
      battle_strategy_detail_visible_) {
    const auto pressed = battle_strategy_detail_confirm_pressed_;
    const auto hovered = battle_strategy_detail_confirm_hovered_;
    battle_strategy_detail_confirm_pressed_ = false;
    if (pressed && hovered) close_battle_strategy_detail();
    return;
  }
  if (scene_mode_ == 3 && !dialogue_visible_ && !choice_visible_ &&
      battle_phase_ == 3 && battle_strategy_menu_visible_) {
    const auto pressed = battle_strategy_menu_pressed_row_;
    const auto hovered = battle_strategy_menu_hovered_row_;
    const auto cancel_pressed = battle_strategy_menu_cancel_pressed_;
    const auto cancel_hovered = battle_strategy_menu_cancel_hovered_;
    battle_strategy_menu_pressed_row_ = -1;
    battle_strategy_menu_cancel_pressed_ = false;
    if (cancel_pressed && cancel_hovered) {
      close_battle_strategy_menu(true);
      return;
    }
    if (pressed >= 0 && pressed == hovered) {
      battle_strategy_menu_selected_row_ = hovered;
      begin_battle_strategy_target(hovered);
    }
    return;
  }
  if (scene_mode_ == 3 && !dialogue_visible_ && !choice_visible_ &&
      battle_phase_ == 3 && battle_action_menu_visible_) {
    const auto pressed = battle_action_menu_pressed_;
    const auto hovered = battle_action_menu_hovered_;
    battle_action_menu_pressed_ = -1;
    if (pressed < 0 || pressed != hovered || !battle_action_menu_control_enabled(pressed)) {
      return;
    }
    if (pressed == 0x507) {
      battle_action_menu_visible_ = false;
      battle_action_menu_hovered_ = -1;
      battle_phase_ = 4;
      return;
    }
    if (pressed == 0x508) {
      open_battle_strategy_menu();
      return;
    }
    if (pressed == 0x509) {
      open_battle_item_menu();
      return;
    }
    if (pressed == 0x50b) {
      const auto acted_slot = battle_selected_slot_;
      battle_action_menu_visible_ = false;
      finish_battle_action(acted_slot);
      return;
    }
    if (pressed == 2) {
      cancel_battle_interaction();
      return;
    }
    // Strategy and item child dialogs are separate native modal transactions.
    // The Resource 279 command remains open until those dialogs return.
    return;
  }
  if (scene_mode_ == 3 && !dialogue_visible_ && !choice_visible_ &&
      battle_strategy_target_active_) {
    if (battle_hover_x_ >= 0 && battle_hover_y_ >= 0) {
      select_battle_strategy_target(battle_hover_x_, battle_hover_y_);
    }
    return;
  }
  if (scene_mode_ == 3 && !dialogue_visible_ && !choice_visible_ &&
      battle_phase_ == 6 && battle_attack_result_visible_) {
    complete_battle_attack();
    return;
  }
  if (scene_mode_ == 3 && !dialogue_visible_ && !choice_visible_ &&
      (battle_phase_ == 5 || battle_phase_ == 6)) {
    return;
  }
  if (scene_mode_ == 3 && !dialogue_visible_ && !choice_visible_ &&
      battle_phase_ == 4 && battle_hover_x_ >= 0 && battle_hover_y_ >= 0) {
    const auto index = static_cast<std::size_t>(battle_hover_y_) * battle_width_ +
                       battle_hover_x_;
    if (index < battle_attack_cells_.size() &&
        battle_attack_cells_[index] != 0 &&
        index < battle_occupancy_.size()) {
      const auto target = battle_occupancy_[index];
      if (target != 0xff && target < battle_actors_.size()) {
        begin_battle_attack(target);
      }
    }
    return;
  }
  if (scene_mode_ == 3 && !dialogue_visible_ && !choice_visible_ &&
      battle_hover_x_ >= 0 && battle_hover_y_ >= 0) {
    if (battle_phase_ == 0 && battle_hover_slot_ >= 0) {
      select_battle_actor(battle_hover_slot_);
      return;
    }
    if (battle_phase_ == 1) {
      if (battle_hover_slot_ >= 0 && battle_hover_slot_ != battle_selected_slot_) {
        select_battle_actor(battle_hover_slot_);
        return;
      }
      const auto index = static_cast<std::size_t>(battle_hover_y_) * battle_width_ +
                         battle_hover_x_;
      if (index < battle_move_cells_.size() && battle_move_cells_[index] != 0) {
        begin_battle_movement(battle_hover_x_, battle_hover_y_);
        return;
      }
    }
  }
  const std::int32_t pressed = choice_pressed_;
  choice_pressed_ = -1;
  if (!choice_visible_ || choice_pending_ >= 0 || choice_reveal_stage() != 0 ||
      pressed < 0 || pressed != choice_hovered_) {
    return;
  }
  // 0x403340(..., 2): the native pressed row remains visible for two scene ticks.
  choice_pending_ = pressed;
  choice_ready_ms_ = update_ms_ + 100;
}

void StoryRuntime::pointer_secondary() noexcept {
  if (victory_reward_visible_ || battle_condition_.active) return;
  if (scene_mode_ != 3) return;
  if (battle_ai_active_) return;
  if (battle_item_menu_target_active_) {
    cancel_battle_item_target(true);
    return;
  }
  if (battle_item_menu_visible_) {
    close_battle_item_menu(true);
    return;
  }
  if (battle_strategy_target_active_) {
    cancel_battle_strategy_target(true);
    return;
  }
  if (battle_strategy_detail_visible_) {
    close_battle_strategy_detail();
    return;
  }
  if (battle_strategy_menu_visible_) {
    if (battle_strategy_menu_hovered_row_ >= 0) {
      open_battle_strategy_detail(pointer_x_, pointer_y_);
      return;
    }
    close_battle_strategy_menu(true);
    return;
  }
  if (battle_phase_ == 4) {
    battle_phase_ = 3;
    battle_action_menu_visible_ = true;
    battle_action_menu_hovered_ = -1;
    battle_action_menu_pressed_ = -1;
    return;
  }
  if (battle_phase_ != 0) cancel_battle_interaction();
}

bool StoryRuntime::set_battle_actor_hp_for_testing(std::int32_t slot,
                                                   std::uint32_t hp) noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return false;
  }
  auto& actor = battle_actors_[slot];
  actor.hp = hp;
  for (std::size_t index = 0; index < 4; ++index) {
    actor.bytes[0x10 + index] = static_cast<std::uint8_t>(hp >> (index * 8));
  }
  return true;
}

bool StoryRuntime::set_battle_actor_mp_for_testing(std::int32_t slot,
                                                   std::uint32_t mp) noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return false;
  }
  auto& actor = battle_actors_[slot];
  actor.mp = mp;
  for (std::size_t index = 0; index < 4; ++index) {
    actor.bytes[0x14 + index] = static_cast<std::uint8_t>(mp >> (index * 8));
  }
  return true;
}

bool StoryRuntime::set_consumable_stock_for_testing(
    std::int32_t item_id, std::uint8_t stock) noexcept {
  if (item_id < 87 ||
      item_id >= 87 + static_cast<std::int32_t>(consumable_stock_.size())) {
    return false;
  }
  consumable_stock_[static_cast<std::size_t>(item_id - 87)] = stock;
  return true;
}

bool StoryRuntime::set_battle_actor_agility_for_testing(
    std::int32_t slot, std::uint16_t agility) noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return false;
  }
  battle_actors_[slot].agility = agility;
  return true;
}

bool StoryRuntime::set_battle_actor_equipment_for_testing(
    std::int32_t slot, std::int32_t equipment_slot,
    std::uint16_t item) noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      equipment_slot < 0 || equipment_slot > 2 ||
      (item != 0xff && item >= equipment_items_.size())) {
    return false;
  }
  auto& actor = battle_actors_[slot];
  auto& character = characters_[actor.unit_id & 0x1ff];
  const auto offset = 0x2e + static_cast<std::size_t>(equipment_slot) * 3;
  if (item == 0xff) {
    character[offset] = 0xff;
    character[offset + 1] = 0xff;
    character[offset + 2] = 0xff;
  } else {
    character[offset] = static_cast<std::uint8_t>(item);
    character[offset + 1] = 1;
    character[offset + 2] = 0;
  }
  actor.equipment[static_cast<std::size_t>(equipment_slot)] =
      static_cast<std::uint8_t>(item);
  return true;
}

bool StoryRuntime::set_battle_actor_terrain_for_testing(
    std::int32_t slot, std::uint8_t terrain) noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return false;
  }
  const auto& actor = battle_actors_[slot];
  if (actor.x >= battle_width_ || actor.y >= battle_height_) return false;
  const auto index = static_cast<std::size_t>(actor.y) * battle_width_ + actor.x;
  if (index >= battle_terrain_.size()) return false;
  battle_terrain_[index] = terrain;
  return true;
}

bool StoryRuntime::set_battle_actor_render_mode_for_testing(
    std::int32_t slot, std::uint8_t render_mode) noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return false;
  }
  battle_actors_[slot].bytes[5] = render_mode;
  battle_actors_[slot].render_mode = render_mode;
  return true;
}

bool StoryRuntime::set_battle_actor_unit_for_testing(
    std::int32_t slot, std::uint16_t unit_id) noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      unit_id >= characters_.size()) {
    return false;
  }
  auto& actor = battle_actors_[slot];
  actor.unit_id = unit_id;
  actor.bytes[0] = static_cast<std::uint8_t>(unit_id);
  actor.bytes[1] = static_cast<std::uint8_t>(unit_id >> 8);
  const auto& character = characters_[unit_id];
  actor.class_id = character[0x2b];
  actor.level = character[0x2c];
  actor.max_hp = character_maximum_hp(character);
  actor.max_mp = character_maximum_mp(character);
  actor.equipment = {{character[0x2e], character[0x31], character[0x34]}};
  return true;
}

bool StoryRuntime::set_battle_actor_class_level_for_testing(
    std::int32_t slot, std::uint8_t class_id,
    std::uint8_t level) noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      class_id >= 70 || level == 0) {
    return false;
  }
  auto& actor = battle_actors_[static_cast<std::size_t>(slot)];
  actor.class_id = class_id;
  actor.level = level;
  return true;
}

bool StoryRuntime::set_battle_actor_native_bytes_for_testing(
    std::int32_t slot, const std::uint8_t* bytes,
    std::size_t size) noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      bytes == nullptr || size < 0x24) {
    return false;
  }
  auto& actor = battle_actors_[static_cast<std::size_t>(slot)];
  std::copy_n(bytes, 0x24, actor.bytes.begin());
  actor.unit_id = static_cast<std::uint16_t>(actor.bytes[0]) |
                  (static_cast<std::uint16_t>(actor.bytes[1]) << 8);
  actor.status_class = actor.bytes[0x0c];
  actor.render_mode = actor.bytes[5];
  actor.x = actor.bytes[6];
  actor.y = actor.bytes[7];
  actor.flags = actor.bytes[0x0d];
  actor.direction = actor.bytes[0x0f];
  actor.action_mode = actor.bytes[0x0e];
  actor.status_flags = actor.bytes[0x1e];
  if (actor.unit_id < characters_.size()) {
    const auto& character = characters_[actor.unit_id];
    actor.class_id = character[0x2b];
    actor.level = character[0x2c];
    actor.equipment = {{character[0x2e], character[0x31], character[0x34]}};
    actor.resource = resource_for_battle_actor(character, actor.render_mode);
  }
  return true;
}

bool StoryRuntime::place_battle_actor_for_testing(
    std::int32_t slot, std::uint16_t unit_id, std::uint8_t x,
    std::uint8_t y, std::uint8_t status_class, std::uint32_t hp,
    std::uint8_t action_mode) noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      x >= battle_width_ || y >= battle_height_ ||
      battle_occupancy_.size() !=
          static_cast<std::size_t>(battle_width_) * battle_height_) {
    return false;
  }
  auto& actor = battle_actors_[static_cast<std::size_t>(slot)];
  if (actor.x < battle_width_ && actor.y < battle_height_) {
    const auto previous = static_cast<std::size_t>(actor.y) * battle_width_ + actor.x;
    if (previous < battle_occupancy_.size() &&
        battle_occupancy_[previous] == static_cast<std::uint8_t>(slot)) {
      battle_occupancy_[previous] = 0xff;
    }
  }
  actor.bytes.fill(0);
  actor.slot = static_cast<std::uint16_t>(slot);
  actor.unit_id = unit_id;
  actor.bytes[0] = static_cast<std::uint8_t>(unit_id);
  actor.bytes[1] = static_cast<std::uint8_t>(unit_id >> 8);
  actor.bytes[4] = static_cast<std::uint8_t>(slot);
  actor.bytes[5] = slot < 0x23 ? 0 : 2;
  actor.bytes[6] = x;
  actor.bytes[7] = y;
  actor.bytes[0x0c] = status_class;
  actor.bytes[0x0e] = action_mode;
  actor.bytes[0x20] = 1;
  for (std::size_t index = 0; index < 4; ++index) {
    actor.bytes[0x10 + index] = static_cast<std::uint8_t>(hp >> (index * 8));
  }
  actor.status_class = status_class;
  actor.x = x;
  actor.y = y;
  actor.action_mode = action_mode;
  actor.hp = hp;
  battle_occupancy_[static_cast<std::size_t>(y) * battle_width_ + x] =
      static_cast<std::uint8_t>(slot);
  return true;
}

bool StoryRuntime::set_eex_predicate_state_for_testing(
    std::uint16_t common_word, std::uint32_t interpreter_row1,
    bool event_latch, std::uint8_t runtime_mode) noexcept {
  story_common_word_ = common_word;
  interpreter_row1_ = interpreter_row1;
  story_event_latch_ = event_latch;
  scene_mode_ = runtime_mode;
  unsupported_opcode_ = -1;
  return true;
}

std::int32_t StoryRuntime::evaluate_eex_predicate_for_testing(
    std::int32_t opcode, std::uint32_t first, std::uint32_t second,
    std::uint32_t third, std::uint32_t fourth,
    std::uint32_t fifth, std::uint32_t sixth,
    std::uint32_t seventh, std::uint32_t eighth) noexcept {
  if (opcode < 0 || opcode > 0xffff) return 0;
  Instruction condition;
  condition.opcode = static_cast<std::uint16_t>(opcode);
  condition.arguments = {
      {4, first}, {4, second}, {4, third}, {4, fourth},
      {4, fifth}, {4, sixth}, {4, seventh}, {4, eighth},
  };
  unsupported_opcode_ = -1;
  return condition_true(condition) ? 1 : 0;
}

std::int32_t StoryRuntime::resolve_native_portrait_for_testing(
    std::int32_t identity, std::uint32_t stored_portrait,
    std::int32_t chapter_phase, std::uint8_t flags) const noexcept {
  if (identity < 0 || identity > 0xffff) return -1;
  return resolve_portrait_for_record(
      static_cast<std::uint16_t>(identity), stored_portrait,
      chapter_phase, flags);
}

bool StoryRuntime::set_story_portrait_context_for_testing(
    std::int32_t chapter_phase, std::uint8_t flags) noexcept {
  if (chapter_phase < 0 || chapter_phase > 0xff) return false;
  chapter_phase_ = chapter_phase;
  story_portrait_flags_ = flags;
  return true;
}

std::int32_t StoryRuntime::battle_actor_native_byte_for_testing(
    std::int32_t slot, std::int32_t offset) const noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      offset < 0 || offset >= 0x24) {
    return -1;
  }
  return battle_actors_[static_cast<std::size_t>(slot)].bytes[offset];
}

bool StoryRuntime::execute_scenario_presentation_78_for_testing(
    std::uint32_t mode_value, std::uint32_t actor_value,
    std::uint32_t parameter2, std::uint32_t parameter3,
    std::uint32_t parameter4, std::uint32_t parameter5,
    std::uint32_t direction_filter, std::uint32_t effect_kind,
    std::uint32_t value, std::uint32_t parameter9,
    std::uint32_t parameter10) noexcept {
  Instruction instruction;
  instruction.opcode = 78;
  instruction.arguments = {
      {0x2c, mode_value}, {0x02, actor_value},
      {0x04, parameter2}, {0x04, parameter3},
      {0x04, parameter4}, {0x04, parameter5},
      {0x03, direction_filter}, {0x07, effect_kind},
      {0x02, value}, {0x04, parameter9}, {0x04, parameter10},
  };
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_terrain_33_for_testing(
    std::uint32_t x, std::uint32_t y, std::uint32_t variant,
    std::uint32_t modeA, std::uint32_t modeB) noexcept {
  Instruction instruction;
  instruction.opcode = 33;
  instruction.arguments = {
      {0x04, x}, {0x04, y}, {0x10, variant},
      {0x26, modeA}, {0x26, modeB},
  };
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_terrain_88_for_testing(
    std::uint32_t token, std::uint32_t action, std::uint32_t variant,
    std::uint32_t x, std::uint32_t y, std::uint32_t center,
    std::uint32_t quiet) noexcept {
  Instruction instruction;
  instruction.opcode = 88;
  instruction.arguments = {
      {0x42, token}, {0x43, action}, {0x44, variant},
      {0x04, x}, {0x04, y}, {0x26, center}, {0x26, quiet},
  };
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_actor_move_85_for_testing(
    std::uint32_t mode, std::uint32_t unit, std::uint32_t actor_index,
    std::uint32_t x, std::uint32_t y, std::uint32_t direction) noexcept {
  Instruction instruction;
  instruction.opcode = 85;
  instruction.arguments = {
      {0x40, mode}, {0x02, unit}, {0x04, actor_index},
      {0x04, x}, {0x04, y}, {0x2b, direction},
  };
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_map_scene_48_for_testing(
    std::uint32_t unit, std::uint32_t x, std::uint32_t y,
    std::uint32_t direction, std::uint32_t subtype) noexcept {
  Instruction instruction;
  instruction.opcode = 48;
  instruction.arguments = {
      {0x02, unit}, {0x04, x}, {0x04, y},
      {0x2b, direction}, {0x0d, subtype},
  };
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_map_scene_52_for_testing(
    std::uint32_t unit, std::uint32_t subtype) noexcept {
  Instruction instruction;
  instruction.opcode = 52;
  instruction.arguments = {{0x02, unit}, {0x0d, subtype}};
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_effect_49_for_testing(
    std::uint32_t mode, std::uint32_t unit, std::uint32_t x0,
    std::uint32_t y0, std::uint32_t x1, std::uint32_t y1,
    std::uint32_t direction) noexcept {
  Instruction instruction;
  instruction.opcode = 49;
  instruction.arguments = {
      {0x2c, mode}, {0x02, unit}, {0x04, x0}, {0x04, y0},
      {0x04, x1}, {0x04, y1}, {0x03, direction},
  };
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_effect_50_for_testing(
    std::uint32_t unit, std::uint32_t x, std::uint32_t y,
    std::uint32_t direction) noexcept {
  Instruction instruction;
  instruction.opcode = 50;
  instruction.arguments = {
      {0x02, unit}, {0x04, 0}, {0x04, x}, {0x04, y},
      {0x2b, direction},
  };
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_mcall_107_for_testing(
    std::uint32_t x, std::uint32_t y, std::uint32_t dispatch,
    std::uint32_t focus) noexcept {
  Instruction instruction;
  instruction.opcode = 107;
  instruction.arguments = {
      {0x04, x}, {0x04, y}, {0x4b, dispatch}, {0x26, focus},
  };
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_unit_visibility_27_for_testing(
    std::uint32_t unit, std::uint32_t visible) noexcept {
  Instruction instruction;
  instruction.opcode = 27;
  instruction.arguments = {{0x02, unit}, {0x27, visible}};
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_cursor_31_for_testing(
    std::uint32_t x, std::uint32_t y) noexcept {
  Instruction instruction;
  instruction.opcode = 31;
  instruction.arguments = {{0x04, x}, {0x04, y}};
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_battle_cleanup_84_for_testing() noexcept {
  Instruction instruction;
  instruction.opcode = 84;
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_turn_limit_93_for_testing(
    std::uint32_t mode, std::uint32_t value) noexcept {
  Instruction instruction;
  instruction.opcode = 93;
  instruction.arguments = {{0x34, mode}, {0x04, value}};
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_character_byte_53_for_testing(
    std::uint32_t unit, std::uint32_t value) noexcept {
  Instruction instruction;
  instruction.opcode = 53;
  instruction.arguments = {{0x02, unit}, {0x13, value}};
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::set_character_byte_for_testing(
    std::int32_t identity, std::int32_t offset,
    std::uint8_t value) noexcept {
  if (identity < 0 ||
      static_cast<std::size_t>(identity) >= characters_.size() ||
      offset < 0 || offset >= 0x48) {
    return false;
  }
  characters_[static_cast<std::size_t>(identity)]
              [static_cast<std::size_t>(offset)] = value;
  return true;
}

bool StoryRuntime::execute_character_stat_56_for_testing(
    std::uint32_t unit, std::uint32_t attribute,
    std::uint32_t operation, std::uint32_t value) noexcept {
  Instruction instruction;
  instruction.opcode = 56;
  instruction.arguments = {
      {0x02, unit}, {0x23, attribute}, {0x34, operation}, {0x04, value},
  };
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_character_class_82_for_testing(
    std::uint32_t unit, std::uint32_t class_id) noexcept {
  Instruction instruction;
  instruction.opcode = 82;
  instruction.arguments = {{0x02, unit}, {0x03, class_id}};
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_character_equipment_62_for_testing(
    std::uint32_t unit, std::uint32_t item0, std::uint32_t level0,
    std::uint32_t item1, std::uint32_t level1,
    std::uint32_t item2) noexcept {
  Instruction instruction;
  instruction.opcode = 62;
  instruction.arguments = {
      {0x02, unit}, {0x3b, item0}, {0x49, level0}, {0x3c, item1},
      {0x49, level1}, {0x3d, item2},
  };
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_character_roster_59_for_testing(
    std::uint32_t unit, std::uint32_t mode,
    std::uint32_t level) noexcept {
  Instruction instruction;
  instruction.opcode = 59;
  instruction.arguments = {
      {0x02, unit}, {0x0e, mode}, {0x3e, level},
  };
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_level_growth_57_for_testing(
    std::uint32_t unit, std::uint32_t levels) noexcept {
  Instruction instruction;
  instruction.opcode = 57;
  instruction.arguments = {{0x02, unit}, {0x04, levels}};
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_control_12_for_testing() noexcept {
  Instruction instruction;
  instruction.opcode = 12;
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_scene_mode_15_for_testing(
    std::uint32_t mode) noexcept {
  Instruction instruction;
  instruction.opcode = 15;
  instruction.arguments = {{0x12, mode}};
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::set_scene_mode_for_testing(std::uint32_t mode) noexcept {
  scene_mode_ = static_cast<std::int32_t>(mode);
  return true;
}

bool StoryRuntime::execute_scene_refresh_16_for_testing() noexcept {
  Instruction instruction;
  instruction.opcode = 16;
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_mode_nine_17_for_testing(
    std::uint32_t value) noexcept {
  Instruction instruction;
  instruction.opcode = 17;
  instruction.arguments = {{0x37, value}};
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_scene_fade_in_28_for_testing() noexcept {
  Instruction instruction;
  instruction.opcode = 28;
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_scene_fade_out_29_for_testing() noexcept {
  Instruction instruction;
  instruction.opcode = 29;
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_scene_tick_wait_30_for_testing() noexcept {
  Instruction instruction;
  instruction.opcode = 30;
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_runtime_option_40_for_testing(
    std::uint32_t value) noexcept {
  Instruction instruction;
  instruction.opcode = 40;
  instruction.arguments = {{0x36, value}};
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_audio_35_for_testing(
    std::uint32_t sound_id, std::uint32_t mode) noexcept {
  Instruction instruction;
  instruction.opcode = 35;
  instruction.arguments = {{0x1e, sound_id}, {0x04, mode}};
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_audio_36_for_testing(
    std::uint32_t selector) noexcept {
  Instruction instruction;
  instruction.opcode = 36;
  instruction.arguments = {{0x09, selector}};
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_effect_reset_47_for_testing() noexcept {
  Instruction instruction;
  instruction.opcode = 47;
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::begin_battle_removal_for_testing(
    std::int32_t slot, std::uint8_t parameter1,
    std::uint8_t parameter2) noexcept {
  return begin_battle_removal(slot, parameter1, parameter2);
}

bool StoryRuntime::execute_actor_flash_92_for_testing(
    std::uint16_t unit_id) noexcept {
  Instruction instruction;
  instruction.opcode = 92;
  instruction.arguments = {{0x02, unit_id}};
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::execute_battle_rectangle_flash_91_for_testing(
    std::uint32_t x0, std::uint32_t y0, std::uint32_t x1,
    std::uint32_t y1, std::uint32_t parameter) noexcept {
  Instruction instruction;
  instruction.opcode = 91;
  instruction.arguments = {
      {kTagDword, x0}, {kTagDword, y0},
      {kTagDword, x1}, {kTagDword, y1},
      {0x26, parameter},
  };
  unsupported_opcode_ = -1;
  execute_instruction(instruction);
  return unsupported_opcode_ < 0 && script_battle_rectangle_flash_active_;
}

void StoryRuntime::begin_dialogue_for_testing(
    const std::string& raw, std::int32_t speaker,
    std::uint8_t speed, bool force_wait) noexcept {
  set_environment_behavior(force_wait, speed, movement_speed_);
  scenario_config_[0x10] = speed;
  auto key_word = static_cast<std::uint16_t>(scenario_config_[0]) |
                  (static_cast<std::uint16_t>(scenario_config_[1]) << 8);
  key_word = force_wait ? static_cast<std::uint16_t>(key_word | 0x0800u)
                        : static_cast<std::uint16_t>(key_word & ~0x0800u);
  scenario_config_[0] = static_cast<std::uint8_t>(key_word & 0xffu);
  scenario_config_[1] = static_cast<std::uint8_t>(key_word >> 8);
  begin_dialogue(raw, speaker);
}

bool StoryRuntime::settle_battle_actor_stats_for_testing(
    std::int32_t slot) noexcept {
  return settle_battle_actor_stats(slot);
}

std::int32_t StoryRuntime::settle_battle_side_stats_for_testing(
    std::int32_t first_slot, std::int32_t slot_limit) noexcept {
  if (first_slot < 0 || slot_limit < first_slot ||
      slot_limit > static_cast<std::int32_t>(battle_actors_.size())) {
    return -1;
  }
  std::int32_t settled = 0;
  for (auto slot = first_slot; slot < slot_limit; ++slot) {
    if (settle_battle_actor_stats(slot)) ++settled;
  }
  return settled;
}

bool StoryRuntime::set_scenario_config_byte_for_testing(
    std::int32_t index, std::uint8_t value) noexcept {
  if (index < 0 || index >= static_cast<std::int32_t>(scenario_config_.size())) {
    return false;
  }
  scenario_config_[static_cast<std::size_t>(index)] = value;
  return true;
}

bool StoryRuntime::execute_battle_strategy_effect_for_testing(
    std::int32_t owner_slot, std::int32_t target_slot,
    std::int32_t effect_id) noexcept {
  return execute_battle_strategy_effect(owner_slot, target_slot, effect_id);
}

bool StoryRuntime::apply_battle_weather_selection_for_testing(
    std::uint8_t requested) noexcept {
  apply_battle_weather_selection(requested);
  return true;
}

void StoryRuntime::update_battle_weather_for_testing(
    std::uint32_t now_ms) noexcept {
  update_ms_ = now_ms;
  update_battle_weather(now_ms);
}

bool StoryRuntime::begin_enemy_turn_for_testing() noexcept {
  if (scene_mode_ != 3) return false;
  begin_enemy_turn();
  return battle_ai_active_;
}

bool StoryRuntime::begin_friendly_turn_for_testing() noexcept {
  if (scene_mode_ != 3) return false;
  begin_friendly_turn();
  return battle_ai_active_;
}

std::int32_t StoryRuntime::battle_actor_unit_experience_for_testing(
    std::int32_t slot) const noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return -1;
  }
  const auto& actor = battle_actors_[slot];
  return characters_[actor.unit_id & 0x1ff][0x2d];
}

std::int32_t StoryRuntime::battle_actor_equipment_level_for_testing(
    std::int32_t slot, std::int32_t equipment_slot) const noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      equipment_slot < 0 || equipment_slot > 2) {
    return -1;
  }
  const auto& actor = battle_actors_[slot];
  return characters_[actor.unit_id & 0x1ff]
                    [0x2f + static_cast<std::size_t>(equipment_slot) * 3];
}

std::int32_t StoryRuntime::battle_actor_equipment_experience_for_testing(
    std::int32_t slot, std::int32_t equipment_slot) const noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      equipment_slot < 0 || equipment_slot > 2) {
    return -1;
  }
  const auto& actor = battle_actors_[slot];
  return characters_[actor.unit_id & 0x1ff]
                    [0x30 + static_cast<std::size_t>(equipment_slot) * 3];
}

std::int32_t StoryRuntime::battle_actor_character_byte_for_testing(
    std::int32_t slot, std::int32_t offset) const noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      offset < 0 || offset >= 0x48) {
    return -1;
  }
  const auto& actor = battle_actors_[slot];
  return characters_[actor.unit_id & 0x1ff][static_cast<std::size_t>(offset)];
}

bool StoryRuntime::set_equipment_item_byte_for_testing(
    std::int32_t item, std::int32_t offset, std::uint8_t value) noexcept {
  if (item < 0 || item >= static_cast<std::int32_t>(equipment_items_.size()) ||
      offset < 0 || offset >= static_cast<std::int32_t>(equipment_items_[0].size())) {
    return false;
  }
  equipment_items_[static_cast<std::size_t>(item)]
                  [static_cast<std::size_t>(offset)] = value;
  return true;
}

std::int32_t StoryRuntime::equipment_item_byte_for_testing(
    std::int32_t item, std::int32_t offset) const noexcept {
  if (item < 0 || item >= static_cast<std::int32_t>(equipment_items_.size()) ||
      offset < 0 || offset >= static_cast<std::int32_t>(equipment_items_[0].size())) {
    return -1;
  }
  return equipment_items_[static_cast<std::size_t>(item)]
                         [static_cast<std::size_t>(offset)];
}

std::uint32_t StoryRuntime::argument_word(const Instruction& instruction, std::uint16_t tag,
                                          std::size_t occurrence) noexcept {
  for (const auto& argument : instruction.arguments) {
    if (argument.tag == tag) {
      if (occurrence == 0) return argument.value;
      --occurrence;
    }
  }
  return std::numeric_limits<std::uint32_t>::max();
}

const std::string* StoryRuntime::argument_string(const Instruction& instruction) noexcept {
  for (const auto& argument : instruction.arguments) {
    if (argument.tag == kTagString) return &argument.bytes;
  }
  return nullptr;
}

void StoryRuntime::run_until_block() noexcept {
  if (victory_reward_visible_ || ui_media_active() || presentation_overlay_active() ||
      story_portrait_motion_.active || story_portrait_dismissal_.active ||
      story_text_wait_active_ || battle_condition_.active ||
      battle_removal_slot_ >= 0 || battle_removal_scripted_ ||
      story_effect_wait_identity_ != 0xffff || story_effect_wait_all_ ||
      palette_fade_active_ || story_tick_wait_active_) return;
  while (!execution_frames_.empty()) {
    auto& frame = execution_frames_.back();
    if (frame.nodes == nullptr || frame.pc >= frame.nodes->size()) {
      execution_frames_.pop_back();
      continue;
    }
    const auto& node = (*frame.nodes)[frame.pc++];
    following_opcode_ = frame.pc < frame.nodes->size()
                            ? (*frame.nodes)[frame.pc].instruction.opcode
                            : 0;
    if (!node.conditional && node.instruction.opcode == 0) {
      // Opcode 0 terminates the current predicate body, not the whole EEX
      // program. The native scanner resumes in the parent body; only the root
      // terminator leaves no execution frame behind.
      execution_frames_.pop_back();
      if (execution_frames_.empty()) complete_ = true;
      continue;
    }
    if (node.conditional) {
      if (!enter_conditional(node, &frame) || choice_visible_) return;
      continue;
    }
    last_executed_opcode_ = node.instruction.opcode;
    recent_opcodes_[static_cast<std::size_t>(recent_opcode_count_ %
                                              static_cast<std::int32_t>(recent_opcodes_.size()))] =
        last_executed_opcode_;
    ++recent_opcode_count_;
    execute_instruction(node.instruction);
    if (dialogue_visible_ || complete_ || party_selection_pending_ ||
        victory_reward_visible_ || ui_media_active() || presentation_overlay_active() ||
        unsupported_opcode_ >= 0 || motion_.active ||
        story_portrait_motion_.active || story_portrait_dismissal_.active ||
        story_text_wait_active_ || battle_condition_.active ||
        battle_removal_slot_ >= 0 || battle_removal_scripted_ ||
        story_effect_wait_identity_ != 0xffff || story_effect_wait_all_ ||
        palette_fade_active_ || story_tick_wait_active_) {
      return;
    }
  }
}

bool StoryRuntime::enter_conditional(const Node& node,
                                     ExecutionFrame* frame) noexcept {
  if (frame == nullptr) return false;
  if (node.condition.opcode == 3) {
    // 0x4109EF treats condition opcode 3 as the else arm of the immediately
    // preceding conditional in the same node list. The native evaluator keeps
    // that matched bit local to the active list.
    const auto matched = frame->has_previous_condition &&
                         !frame->previous_condition_matched;
    frame->has_previous_condition = false;
    frame->previous_condition_matched = false;
    if (matched) execution_frames_.push_back({&node.body, 0});
    return true;
  }

  if (node.condition.opcode == 18) {
    choice_node_ = &node;
    begin_choice(node.condition);
    return true;
  }
  const bool matched = condition_true(node.condition);
  if (unsupported_opcode_ >= 0) return false;
  frame->has_previous_condition = true;
  frame->previous_condition_matched = matched;
  if (matched) execution_frames_.push_back({&node.body, 0});
  return true;
}

bool StoryRuntime::branch_matches(const std::vector<Instruction>& predicates) noexcept {
  for (const auto& predicate : predicates) {
    if (!condition_true(predicate)) return false;
  }
  return true;
}

const StoryBattleActorState* StoryRuntime::battle_actor_for_unit(
    std::uint16_t unit_id) const noexcept {
  // 0x477ADC scans the complete 0x73-entry actor table and accepts the first
  // non-empty record whose first word matches, regardless of status class.
  for (const auto& actor : battle_actors_) {
    if (actor.status_class != 0 &&
        (actor.unit_id & 0x0fff) == (unit_id & 0x0fff)) {
      return &actor;
    }
  }
  return nullptr;
}

bool StoryRuntime::battle_cell_matches_unit_selector(
    std::uint16_t selector, std::uint8_t x, std::uint8_t y) const noexcept {
  // 0x45B371: the coordinate query is valid only in runtime mode 3 and only
  // accepts a live status-class-2 actor with a non-zero HP dword.
  if (scene_mode_ != 3 || selector == 0xffff ||
      x >= battle_width_ || y >= battle_height_ ||
      battle_occupancy_.size() !=
          static_cast<std::size_t>(battle_width_) * battle_height_) {
    return false;
  }
  const auto slot = battle_occupancy_[static_cast<std::size_t>(y) *
                                      battle_width_ + x];
  if (slot == 0xff || slot >= battle_actors_.size()) return false;
  const auto& actor = battle_actors_[slot];
  if (actor.status_class != 2 || actor.hp == 0) return false;
  if (selector == 0x400) return true;
  if (selector == 0x401) return actor.bytes[4] < 0x23;
  if (selector == 0x402) return actor.bytes[4] >= 0x23;
  return actor.unit_id == selector;
}

bool StoryRuntime::battle_rectangle_matches_unit_selector(
    std::uint16_t selector, std::uint8_t x0, std::uint8_t y0,
    std::uint8_t x1, std::uint8_t y1) const noexcept {
  // 0x45B4A5 visits the inclusive rectangle and returns on the first match.
  if (scene_mode_ != 3 || selector == 0xffff) return false;
  const auto right = static_cast<int>(x1);
  const auto bottom = static_cast<int>(y1);
  for (int y = static_cast<int>(y0); y <= bottom; ++y) {
    if (y < 0 || y >= battle_height_) continue;
    for (int x = static_cast<int>(x0); x <= right; ++x) {
      if (x < 0 || x >= battle_width_) continue;
      if (battle_cell_matches_unit_selector(
              selector, static_cast<std::uint8_t>(x),
              static_cast<std::uint8_t>(y))) {
        return true;
      }
    }
  }
  return false;
}

bool StoryRuntime::scenario_unit_value(std::uint16_t unit_value,
                                       std::uint16_t channel,
                                       std::uint32_t* value) const noexcept {
  if (value == nullptr) return false;
  // 0x4112E9 resolves 0x400..0x402 from the current selected unit only in
  // runtime mode 3. 0x45602B additionally requires a live status-2 actor.
  if (scene_mode_ == 3 && unit_value >= 0x400 && unit_value <= 0x402) {
    if (battle_selected_slot_ < 0 ||
        battle_selected_slot_ >= static_cast<std::int32_t>(battle_actors_.size())) {
      return false;
    }
    const auto& selected = battle_actors_[battle_selected_slot_];
    if (selected.status_class != 2 || selected.hp == 0) return false;
    unit_value = selected.unit_id;
  }
  if (unit_value == 0xffff || unit_value > 0x200) return false;

  if (channel >= 7) {
    const auto* actor = battle_actor_for_unit(unit_value);
    if (actor == nullptr) return false;
    *value = actor->hp;
    return true;
  }
  const auto& character = characters_[unit_value];
  if (channel < 5) {
    *value = character[0x15 + channel];
    return true;
  }
  if (channel == 5) {
    *value = static_cast<std::uint32_t>(character[0x1c]) |
             (static_cast<std::uint32_t>(character[0x1d]) << 8) |
             (static_cast<std::uint32_t>(character[0x1e]) << 16) |
             (static_cast<std::uint32_t>(character[0x1f]) << 24);
    return true;
  }
  if (channel == 6) {
    *value = character[0x20];
    return true;
  }
  return false;
}

bool StoryRuntime::scenario_unit_relation(std::uint16_t first,
                                          std::uint16_t second,
                                          std::uint8_t mode) const noexcept {
  // 0x45AFCA first resolves the character identity through 0x409500 and then
  // scans the native actor table for the first active record with that unit.
  if (scene_mode_ != 3 || first >= 0x200) return false;
  const auto first_identity = static_cast<std::uint16_t>(
      (static_cast<std::uint16_t>(characters_[first][0]) |
       (static_cast<std::uint16_t>(characters_[first][1]) << 8)) & 0x0fff);
  const StoryBattleActorState* first_actor = nullptr;
  for (const auto& actor : battle_actors_) {
    if (actor.status_class != 0 &&
        (actor.unit_id & 0x0fff) == first_identity) {
      first_actor = &actor;
      break;
    }
  }
  if (first_actor == nullptr || first_actor->status_class != 2 ||
      first_actor->hp == 0) {
    return false;
  }

  const auto adjacent = [this, first_actor](std::uint16_t selector) {
    static constexpr std::array<std::array<int, 2>, 8> kDirections{{
        {{0, -1}}, {{1, -1}}, {{1, 0}}, {{1, 1}},
        {{0, 1}}, {{-1, 1}}, {{-1, 0}}, {{-1, -1}},
    }};
    for (const auto& direction : kDirections) {
      const auto x = static_cast<int>(first_actor->x) + direction[0];
      const auto y = static_cast<int>(first_actor->y) + direction[1];
      if (x < 0 || y < 0 || x >= battle_width_ || y >= battle_height_) continue;
      if (battle_cell_matches_unit_selector(
              selector, static_cast<std::uint8_t>(x),
              static_cast<std::uint8_t>(y))) {
        return true;
      }
    }
    return false;
  };

  if (second >= 0x200) return adjacent(second);
  if (second >= characters_.size()) return false;
  const auto second_identity = static_cast<std::uint16_t>(
      (static_cast<std::uint16_t>(characters_[second][0]) |
       (static_cast<std::uint16_t>(characters_[second][1]) << 8)) & 0x0fff);
  std::int32_t second_slot = -1;
  for (std::size_t slot = 0; slot < battle_actors_.size(); ++slot) {
    const auto& actor = battle_actors_[slot];
    if (actor.status_class != 0 &&
        (actor.unit_id & 0x0fff) == second_identity) {
      second_slot = static_cast<std::int32_t>(slot);
      break;
    }
  }
  if (second_slot < 0) return false;
  const auto& second_actor = battle_actors_[second_slot];
  if (second_actor.status_class != 2 || second_actor.hp == 0) return false;

  bool touches = false;
  static constexpr std::array<std::array<int, 2>, 8> kDirections{{
      {{0, -1}}, {{1, -1}}, {{1, 0}}, {{1, 1}},
      {{0, 1}}, {{-1, 1}}, {{-1, 0}}, {{-1, -1}},
  }};
  for (const auto& direction : kDirections) {
    const auto x = static_cast<int>(first_actor->x) + direction[0];
    const auto y = static_cast<int>(first_actor->y) + direction[1];
    if (x < 0 || y < 0 || x >= battle_width_ || y >= battle_height_) continue;
    const auto marker = battle_occupancy_[static_cast<std::size_t>(y) *
                                          battle_width_ + x];
    if (marker == second_slot) {
      touches = true;
      break;
    }
  }
  if (!touches) return false;
  if ((mode & 0xffu) != 0) return true;

  const auto first_slot = static_cast<std::int32_t>(first_actor - battle_actors_.data());
  return battle_attack_reaches(first_slot, first_actor->x, first_actor->y,
                               second_slot) &&
         battle_attack_reaches(second_slot, second_actor.x, second_actor.y,
                               first_slot);
}

bool StoryRuntime::condition_true(const Instruction& condition) noexcept {
  if (condition.opcode == 2) {
    // 0x411FDC: tag-5 branch markers are labels, not value predicates.
    return true;
  }
  if (condition.opcode == 5) {
    for (const auto flag : condition.required_flags) {
      if (flag >= flags_.size() || flags_[flag] == 0) return false;
    }
    for (const auto flag : condition.forbidden_flags) {
      if (flag < flags_.size() && flags_[flag] != 0) return false;
    }
    return true;
  }
  if (condition.opcode == 7) {
    // 0x415C46 returns and clears the one-shot event latch.
    const auto matched = story_event_latch_;
    story_event_latch_ = false;
    return matched;
  }
  if (condition.opcode == 19) {
    const auto value = argument_word(condition, kTagDword);
    return value != std::numeric_limits<std::uint32_t>::max() &&
           value == static_cast<std::uint32_t>(selected_choice_ + 1);
  }
  if (condition.opcode == 63 && condition.arguments.size() >= 2) {
    // 0x411652 compares the native one-based turn value. Operators are
    // greater-or-equal, less-than and equality for 0, 1 and every other value.
    const auto threshold = static_cast<std::int32_t>(condition.arguments[0].value);
    const auto operation = condition.arguments[1].value & 0xffu;
    const auto current = battle_round_;
    if (operation == 0) return current >= threshold;
    if (operation == 1) return current < threshold;
    return current == threshold;
  }
  if (condition.opcode == 37 && condition.arguments.size() >= 3) {
    const auto selector = static_cast<std::uint16_t>(condition.arguments[0].value);
    const auto x = static_cast<std::uint8_t>(condition.arguments[1].value);
    const auto y = static_cast<std::uint8_t>(condition.arguments[2].value);
    // 0x411B50 accepts character ids and the three native selectors only.
    if (selector >= 0x201 && !(selector >= 0x400 && selector <= 0x402)) {
      return false;
    }
    return battle_cell_matches_unit_selector(selector, x, y);
  }
  if (condition.opcode == 38 && condition.arguments.size() >= 5) {
    const auto selector = static_cast<std::uint16_t>(condition.arguments[0].value);
    if (selector >= 0x201 && !(selector >= 0x400 && selector <= 0x402)) {
      return false;
    }
    return battle_rectangle_matches_unit_selector(
        selector, static_cast<std::uint8_t>(condition.arguments[1].value),
        static_cast<std::uint8_t>(condition.arguments[2].value),
        static_cast<std::uint8_t>(condition.arguments[3].value),
        static_cast<std::uint8_t>(condition.arguments[4].value));
  }
  if (condition.opcode == 45 && condition.arguments.size() >= 1) {
    // 0x4119E7 gates on common-word bit 0x20, then compares interpreter row
    // one's low word with the consumed tag-2 parameter.
    return (story_common_word_ & 0x20u) != 0 &&
           static_cast<std::uint16_t>(interpreter_row1_) ==
               static_cast<std::uint16_t>(condition.arguments[0].value);
  }
  if (condition.opcode == 46 && condition.arguments.size() >= 3) {
    const auto relation_value =
        static_cast<std::uint16_t>(condition.arguments[2].value);
    return scenario_unit_relation(
        static_cast<std::uint16_t>(condition.arguments[0].value),
        static_cast<std::uint16_t>(condition.arguments[1].value),
        relation_value == 0xffff ? 0 : static_cast<std::uint8_t>(relation_value));
  }
  if (condition.opcode == 54 && condition.arguments.size() >= 4) {
    std::uint32_t value = 0;
    if (!scenario_unit_value(
            static_cast<std::uint16_t>(condition.arguments[0].value),
            static_cast<std::uint16_t>(condition.arguments[1].value), &value)) {
      return false;
    }
    const auto threshold = condition.arguments[2].value;
    const auto operation = condition.arguments[3].value & 0xffu;
    if (operation == 0) return value >= threshold;
    if (operation == 1) return value < threshold;
    return value == threshold;
  }
  if (condition.opcode == 4 && condition.arguments.size() >= 1) {
    // 0x411748 compares the tag-38 word with 0x42F699(1), the input result
    // retained by the story choice controller.
    const auto expected = condition.arguments[0].value;
    if ((expected & 0xffffu) == 0x8000u) {
      unsupported_opcode_ = condition.opcode;
      return false;
    }
    return (expected & 0xffffu) ==
           (static_cast<std::uint32_t>(selected_choice_) & 0xffffu);
  }
  if (condition.opcode == 55 && condition.arguments.size() >= 3) {
    // 0x4118D4 reads money, common +7/2 or common +0x12, depending on the
    // tag-40 selector, then applies the tag-36 comparison mode.
    const auto field = condition.arguments[0].value & 0xffffu;
    const auto target = condition.arguments[1].value;
    const auto operation = condition.arguments[2].value & 0xffffu;
    if (field == 0x8000u || target == 0x80000000u ||
        operation == 0x8000u) {
      unsupported_opcode_ = condition.opcode;
      return false;
    }
    std::uint32_t actual = 0;
    if (field == 0) actual = money_;
    else if (field == 1) actual = scenario_config_[0x07] >> 1;
    else if (field == 2) actual = scenario_config_[0x12];
    if (operation == 0) return actual >= target;
    if (operation == 1) return actual < target;
    return actual == target;
  }
  if (condition.opcode == 60 && condition.arguments.size() >= 3) {
    // 0x415CBF reads character +0x2A, compares it with the tag-14 word, and
    // inverts the boolean when tag-58 is non-zero.
    const auto unit_value = condition.arguments[0].value;
    const auto expected = condition.arguments[1].value;
    const auto invert = condition.arguments[2].value;
    if ((unit_value & 0xffffu) == 0x8000u ||
        (expected & 0xffffu) == 0x8000u ||
        (invert & 0xffffu) == 0x8000u) {
      unsupported_opcode_ = condition.opcode;
      return false;
    }
    const auto unit = unit_value & 0xffffu;
    if (unit >= characters_.size()) return false;
    const bool matches =
        static_cast<std::uint32_t>(
            characters_[static_cast<std::size_t>(unit)][0x2a]) ==
        (expected & 0xffffu);
    return matches != ((invert & 0xffffu) != 0);
  }
  if (condition.opcode == 94 && condition.arguments.size() >= 2) {
    // 0x4174A2 consumes tag 2 twice and requires two distinct character ids.
    const auto first = condition.arguments[0].value;
    const auto second = condition.arguments[1].value;
    if ((first & 0xffffu) == 0x8000u ||
        (second & 0xffffu) == 0x8000u) {
      unsupported_opcode_ = condition.opcode;
      return false;
    }
    const auto a = first & 0xffffu;
    const auto b = second & 0xffffu;
    return a < 0x200u && b < 0x200u && a != b;
  }
  if (condition.opcode == 66) {
    // 0x411D63 performs the scan, then reads interpreter row 5 and compares
    // the dword against one. The scan result itself is not the predicate.
    refresh_enemy_battle_condition();
    return read_setup_u32(scenario_records_[5], 0) == 1;
  }
  if (condition.opcode == 67) {
    // 0x411D8E has the same read-after-write contract for interpreter row 6.
    refresh_friendly_battle_condition();
    return read_setup_u32(scenario_records_[6], 0) == 1;
  }
  if (condition.opcode == 64 && condition.arguments.size() >= 1) {
    // 0x4116EE -> 0x41C330 reads native config byte +0x10 and is gated by
    // runtime mode 3.
    return scene_mode_ == 3 &&
           scenario_config_[0x10] ==
               static_cast<std::uint8_t>(condition.arguments[0].value);
  }
  if (condition.opcode == 65 && condition.arguments.size() >= 8) {
    auto group = static_cast<std::uint16_t>(condition.arguments[0].value);
    if (group == 0xffff) group = 6;
    const auto threshold = condition.arguments[1].value;
    const auto operation = condition.arguments[2].value & 0xffu;
    const bool region = (condition.arguments[3].value & 0xffffu) != 0;
    const auto count = static_cast<std::uint32_t>(
        region ? battle_actor_group_count_in_region(
                     static_cast<std::uint8_t>(group & 0xffu),
                     static_cast<std::uint8_t>(condition.arguments[4].value),
                     static_cast<std::uint8_t>(condition.arguments[5].value),
                     static_cast<std::uint8_t>(condition.arguments[6].value),
                     static_cast<std::uint8_t>(condition.arguments[7].value))
               : battle_actor_group_count(
                     static_cast<std::uint8_t>(group & 0xffu)));
    if (operation == 0) return count >= threshold;
    if (operation == 1) return count < threshold;
    return count == threshold;
  }
  unsupported_opcode_ = condition.opcode;
  return false;
}

std::uint32_t StoryRuntime::read_setup_u32(
    const ScenarioSetupRecord& record, std::size_t offset) noexcept {
  if (offset + 4 > record.bytes.size()) return 0xffffffffu;
  return static_cast<std::uint32_t>(record.bytes[offset]) |
         (static_cast<std::uint32_t>(record.bytes[offset + 1]) << 8) |
         (static_cast<std::uint32_t>(record.bytes[offset + 2]) << 16) |
         (static_cast<std::uint32_t>(record.bytes[offset + 3]) << 24);
}

void StoryRuntime::write_setup_u16(ScenarioSetupRecord* record, std::size_t offset,
                                   std::uint16_t value) noexcept {
  if (record == nullptr || offset + 2 > record->bytes.size()) return;
  record->bytes[offset] = static_cast<std::uint8_t>(value);
  record->bytes[offset + 1] = static_cast<std::uint8_t>(value >> 8);
}

void StoryRuntime::write_setup_u32(ScenarioSetupRecord* record, std::size_t offset,
                                   std::uint32_t value) noexcept {
  if (record == nullptr || offset + 4 > record->bytes.size()) return;
  for (std::size_t index = 0; index < 4; ++index) {
    record->bytes[offset + index] =
        static_cast<std::uint8_t>(value >> (index * 8));
  }
}

void StoryRuntime::reset_scenario_setup() noexcept {
  // 0x442613/0x44274C expose 0x73 fixed 0x40-byte scenario records. The
  // E-partition loader fills their inactive rows before any EEX setup command;
  // without that resource the sentinel state is still lossless and prevents
  // stale units from leaking between scenes.
  for (auto& record : scenario_records_) {
    record.bytes.fill(0xff);
    write_setup_u32(&record, 0, 0xffff);
    write_setup_u32(&record, 8, 0);
  }
  party_identities_.fill(0xffff);
  forced_party_identities_.fill(0xffff);
  excluded_party_identities_.fill(0xffff);
  clear_party_selection_ui();
  party_setup_limit_ = 1;
  party_setup_mode_ = 0;
  setup_globals_.fill(0);
  pre_battle_setup_.fill(0);
  scenario_config_.fill(0);
  scenario_runtime_option_203c_ = 0;
  average_party_level_ = 1;
  scenario_level_byte_ = 0;
  party_selection_pending_ = false;
  effects_.clear();
  story_map_effects_.fill({});
  actions_.clear();
  retirements_.clear();
  orientations_.clear();
  scenario_text_.clear();
}

void StoryRuntime::apply_pre_battle_setup(const Instruction& instruction) noexcept {
  if (instruction.arguments.size() < 10) return;
  const auto raw = [&instruction](std::size_t index) {
    return instruction.arguments[index].value;
  };

  const bool enabled = (raw(0) & 0xffffu) != 0;
  const auto party_flag = static_cast<std::uint8_t>(raw(1));
  const auto config_byte = static_cast<std::uint8_t>(raw(2));
  const auto level_value = static_cast<std::uint16_t>(raw(3));

  std::uint8_t level_byte = 0;
  if (level_value != 0xffff) {
    if (level_value < 0x33) {
      level_byte = static_cast<std::uint8_t>(level_value);
    } else {
      const auto signed_low = static_cast<int>(static_cast<std::int8_t>(level_value));
      level_byte = static_cast<std::uint8_t>(-(signed_low - 0x32));
    }
  }

  const auto first_raw = static_cast<std::uint16_t>(raw(5));
  const auto second_raw = static_cast<std::uint16_t>(raw(7));
  const auto option21 =
      static_cast<std::uint8_t>(static_cast<std::uint16_t>(raw(8)) == 0xffff ? 0 : raw(8));
  const auto option22 =
      static_cast<std::uint8_t>(static_cast<std::uint16_t>(raw(9)) == 0xffff ? 1 : raw(9));

  pre_battle_setup_[0] = enabled ? 1 : 0;
  pre_battle_setup_[1] = 0;
  setup_globals_[0x0f] = party_flag;
  setup_globals_[0x193] = level_byte;
  const auto write_global_word = [this](std::size_t offset, std::uint16_t value) {
    setup_globals_[offset] = static_cast<std::uint8_t>(value);
    setup_globals_[offset + 1] = static_cast<std::uint8_t>(value >> 8);
  };
  write_global_word(0x04, first_raw == 0xffff ? 0 : 1);
  write_global_word(0x06, first_raw);
  write_global_word(0x08, second_raw == 0xffff ? 0 : 1);
  write_global_word(0x0a, second_raw);
  setup_globals_[0x191] = option21;
  setup_globals_[0x192] = option22;
  scenario_config_[0x3d0e] = config_byte;
  scenario_level_byte_ = level_byte;
}

void StoryRuntime::apply_scenario_records_70(
    const Instruction& instruction) noexcept {
  const auto level_byte = static_cast<std::uint8_t>(
      (average_party_level_ + scenario_level_byte_) & 0xff);
  const auto base_level =
      level_byte < 1 || level_byte >= 0x80 ? 1 : static_cast<std::uint32_t>(level_byte);
  if (instruction.arguments.size() < 20 * 11) return;

  for (std::size_t row = 0; row < 20; ++row) {
    const auto* raw = &instruction.arguments[row * 11];
    const auto unit_id = static_cast<std::uint16_t>(raw[0].value);
    if (unit_id == 0xffff) continue;
    auto& record = scenario_records_[0x0f + row];
    const auto movement =
        static_cast<std::uint32_t>(static_cast<std::uint16_t>(raw[1].value) == 0xffff
                                       ? 0
                                       : raw[1].value & 0xffffu);
    auto ai_mode = static_cast<std::uint16_t>(
        static_cast<std::uint16_t>(raw[7].value) == 0xffff ? 1 : raw[7].value);
    auto tier = static_cast<std::uint16_t>(raw[5].value);
    if (static_cast<std::uint16_t>(raw[5].value) == 0xffff) tier = 0;
    if (tier < 0x33) {
      tier = static_cast<std::uint16_t>(std::min<std::uint32_t>(
          0x32, base_level + (tier & 0xffu)));
    } else {
      const auto subtract = static_cast<std::uint32_t>((tier & 0xffu) - 0x32);
      tier = static_cast<std::uint16_t>(
          subtract < base_level ? base_level - subtract : 0);
      if (tier == 0) tier = 1;
    }
    const auto state = static_cast<std::uint8_t>(
        static_cast<std::uint16_t>(raw[6].value) == 0xffff ? 2 : raw[6].value);
    std::uint32_t direction_bits = 0x40;
    switch (raw[4].value & 0xffu) {
      case 0: direction_bits = 0x20; break;
      case 1: direction_bits = 0x08; break;
      case 2: direction_bits = 0x40; break;
      case 3: direction_bits = 0x10; break;
      default: break;
    }
    write_setup_u32(&record, 0, unit_id);
    record.bytes[4] = static_cast<std::uint8_t>(raw[2].value);
    record.bytes[5] = static_cast<std::uint8_t>(raw[3].value);
    write_setup_u32(&record, 8,
                    (movement != 0 ? 4u : 0u) | 2u | direction_bits);
    record.bytes[0x11] = static_cast<std::uint8_t>(tier);
    record.bytes[0x10] = state;
    record.bytes[0x0c] = static_cast<std::uint8_t>(ai_mode);
    if (ai_mode == 3 || ai_mode == 5) {
      write_setup_u16(&record, 0x0e, static_cast<std::uint16_t>(raw[8].value));
    } else if (ai_mode == 4 || ai_mode == 6) {
      record.bytes[0x0e] = static_cast<std::uint8_t>(raw[9].value);
      record.bytes[0x0f] = static_cast<std::uint8_t>(raw[10].value);
    }
    write_setup_u32(&record, 0x14, 0);
    write_setup_u32(&record, 0x18, 0);
    write_setup_u32(&record, 0x1c, 0);
    record.bytes[0x20] = 1;
    record.bytes[0x21] = 1;
  }
}

void StoryRuntime::apply_scenario_records_71(
    const Instruction& instruction) noexcept {
  const auto level_byte = static_cast<std::uint8_t>(
      (average_party_level_ + scenario_level_byte_) & 0xff);
  const auto base_level =
      level_byte < 1 || level_byte >= 0x80 ? 1 : static_cast<std::uint32_t>(level_byte);
  if (instruction.arguments.size() < 80 * 12) return;

  for (std::size_t row = 0; row < 80; ++row) {
    const auto* raw = &instruction.arguments[row * 12];
    const auto unit_id = static_cast<std::uint16_t>(raw[0].value);
    if (unit_id == 0xffff) continue;
    auto& record = scenario_records_[0x23 + row];
    const auto first_presence =
        static_cast<std::uint16_t>(raw[1].value) == 0xffff ? 0u : raw[1].value & 0xffffu;
    const auto second_presence =
        static_cast<std::uint16_t>(raw[2].value) == 0xffff ? 0u : raw[2].value & 0xffffu;
    auto ai_mode = static_cast<std::uint16_t>(
        static_cast<std::uint16_t>(raw[8].value) == 0xffff ? 1 : raw[8].value);
    auto tier = static_cast<std::uint16_t>(raw[6].value);
    if (static_cast<std::uint16_t>(raw[6].value) == 0xffff) tier = 0;
    if (tier < 0x33) {
      tier = static_cast<std::uint16_t>(std::min<std::uint32_t>(
          0x32, base_level + (tier & 0xffu)));
    } else {
      const auto subtract = static_cast<std::uint32_t>((tier & 0xffu) - 0x32);
      tier = static_cast<std::uint16_t>(
          subtract < base_level ? base_level - subtract : 0);
      if (tier == 0) tier = 1;
    }
    const auto state = static_cast<std::uint8_t>(
        static_cast<std::uint16_t>(raw[7].value) == 0xffff ? 2 : raw[7].value);
    std::uint32_t direction_bits = 0x40;
    switch (raw[5].value & 0xffu) {
      case 0: direction_bits = 0x20; break;
      case 1: direction_bits = 0x08; break;
      case 2: direction_bits = 0x40; break;
      case 3: direction_bits = 0x10; break;
      default: break;
    }
    write_setup_u32(&record, 0, unit_id);
    record.bytes[4] = static_cast<std::uint8_t>(raw[3].value);
    record.bytes[5] = static_cast<std::uint8_t>(raw[4].value);
    write_setup_u32(&record, 8,
                    1u | (first_presence != 0 ? 2u : 0u) |
                        (second_presence != 0 ? 4u : 0u) | direction_bits);
    record.bytes[0x11] = static_cast<std::uint8_t>(tier);
    record.bytes[0x10] = state;
    record.bytes[0x0c] = static_cast<std::uint8_t>(ai_mode);
    if (ai_mode == 3 || ai_mode == 5) {
      write_setup_u16(&record, 0x0e, static_cast<std::uint16_t>(raw[9].value));
    } else if (ai_mode == 4 || ai_mode == 6) {
      record.bytes[0x0e] = static_cast<std::uint8_t>(raw[10].value);
      record.bytes[0x0f] = static_cast<std::uint8_t>(raw[11].value);
    }
    write_setup_u32(&record, 0x14, 0);
    write_setup_u32(&record, 0x18, 0);
    write_setup_u32(&record, 0x1c, 0);
    record.bytes[0x20] = 1;
    record.bytes[0x21] = 1;
  }
}

void StoryRuntime::apply_actor_setup_72(const Instruction& instruction) noexcept {
  if (instruction.arguments.size() < 6) return;
  const auto unit_id = static_cast<std::uint16_t>(instruction.arguments[0].value);
  if (unit_id == 0xffff || unit_id > 0x1ff) return;
  const auto normalized = [&instruction](std::size_t index) {
    return static_cast<std::uint8_t>(
        static_cast<std::uint16_t>(instruction.arguments[index].value) == 0xffff
            ? 0
            : instruction.arguments[index].value);
  };
  for (std::size_t index = 0x0f; index < scenario_records_.size(); ++index) {
    auto& record = scenario_records_[index];
    if (read_setup_u32(record, 0) != unit_id) continue;
    write_setup_u32(&record, 0x14, normalized(1));
    write_setup_u32(&record, 0x18, normalized(3));
    write_setup_u32(&record, 0x1c, normalized(5));
    record.bytes[0x20] = normalized(2);
    record.bytes[0x21] = normalized(4);
    return;
  }
}

void StoryRuntime::clear_party_selection_ui() noexcept {
  party_candidates_.clear();
  party_candidate_states_.clear();
  party_visible_candidate_indexes_.fill(0xffff);
  party_selected_candidate_indexes_.fill(0xffff);
  party_selection_hovered_ = -1;
  party_selection_pressed_ = -1;
  party_selection_sort_selector_ = 1;
  party_selection_sort_secondary_ = 2;
  party_selection_sort_row_ = -1;
  party_selection_sort_captured_ = false;
  party_selection_required_ = 0;
  party_selection_limit_ = 0;
  party_selected_count_ = 0;
  party_selection_pending_ = false;
}

void StoryRuntime::apply_party_setup_6(const Instruction& instruction) noexcept {
  if (instruction.arguments.size() < 11) {
    unsupported_opcode_ = 6;
    return;
  }
  const auto mode = static_cast<std::uint16_t>(instruction.arguments[0].value);
  const auto raw_limit = instruction.arguments[1].value;
  if (mode == 0x8000u || raw_limit == 0x80000000u) {
    unsupported_opcode_ = 6;
    return;
  }

  // 0x415B45 stores both five-dword lists before normalizing the byte limit.
  clear_party_selection_ui();
  for (std::size_t index = 0; index < 5; ++index) {
    forced_party_identities_[index] =
        static_cast<std::uint16_t>(instruction.arguments[index + 2].value);
    excluded_party_identities_[index] =
        static_cast<std::uint16_t>(instruction.arguments[index + 7].value);
  }
  party_setup_limit_ = raw_limit == 0
                           ? 1
                           : static_cast<std::uint8_t>(raw_limit & 0xffu);
  party_setup_mode_ = mode;
}

namespace {

std::uint8_t party_weapon_class(
    const std::array<std::uint8_t, 0x48>& character) noexcept {
  const auto class_id = character[0x2b];
  return class_id < 0x27 ? static_cast<std::uint8_t>(class_id / 3)
                         : class_id < 0x35
                               ? static_cast<std::uint8_t>(class_id - 0x1a)
                               : std::uint8_t{0x1b};
}

int party_class_order(
    const std::array<std::uint8_t, 0x48>& character) noexcept {
  const auto weapon_class = party_weapon_class(character);
  const auto found = std::find(kPartyWeaponClassOrder.begin(),
                               kPartyWeaponClassOrder.end(), weapon_class);
  const auto rank = static_cast<int>(
      std::distance(kPartyWeaponClassOrder.begin(), found));
  auto order = (0x1b - rank) * 3;
  if (character[0x2b] < 0x27) {
    order += character[0x2b] % 3;
  }
  return order;
}

}  // namespace

bool StoryRuntime::begin_party_selection(
    const std::array<std::uint16_t, 5>& forced,
    const std::array<std::uint16_t, 5>& excluded) noexcept {
  clear_party_selection_ui();
  const auto append_candidate = [this](std::uint16_t record_index) {
    const auto identity = static_cast<std::uint16_t>(
        (static_cast<std::uint16_t>(characters_[record_index][0]) |
         (static_cast<std::uint16_t>(characters_[record_index][1]) << 8)) &
        0x0fffu);
    if (std::any_of(party_candidates_.begin(), party_candidates_.end(),
                    [identity](const PartyCandidate& candidate) {
                      return candidate.identity == identity;
                    })) {
      return;
    }
    party_candidates_.push_back({record_index, identity});
  };

  // 0x41856A prepends character zero when every exclusion dword is non-zero.
  if (std::all_of(excluded.begin(), excluded.end(),
                  [](std::uint16_t value) { return value != 0; })) {
    append_candidate(0);
  }
  for (const auto value : forced) {
    if (value == 0 || value == 0xffff || value >= characters_.size()) continue;
    if (characters_[value][0x2a] == 0) append_candidate(value);
  }
  const auto required_count = party_candidates_.size();

  for (std::uint16_t record_index = 0; record_index < characters_.size();
       ++record_index) {
    if (characters_[record_index][0x2a] != 0) continue;
    const auto identity = static_cast<std::uint16_t>(
        (static_cast<std::uint16_t>(characters_[record_index][0]) |
         (static_cast<std::uint16_t>(characters_[record_index][1]) << 8)) &
        0x0fffu);
    if (std::any_of(party_candidates_.begin(), party_candidates_.end(),
                    [identity](const PartyCandidate& candidate) {
                      return candidate.identity == identity;
                    }) ||
        std::find(excluded.begin(), excluded.end(), identity) != excluded.end()) {
      continue;
    }
    party_candidates_.push_back({record_index, identity});
  }

  auto limit = std::max<std::uint32_t>(party_setup_limit_, required_count);
  if (limit == required_count) {
    std::array<std::uint32_t, kPartyIdentityCapacity> identities{};
    identities.fill(0xffff);
    for (std::size_t index = 0;
         index < required_count && index + 1 < identities.size(); ++index) {
      identities[index] = party_candidates_[index].identity;
    }
    return commit_party_selection(identities);
  }

  // 0x45C119 performs a stable level pass and then the default weapon/class
  // pass. The record pointer order, not merely the low-12 identity, is sorted.
  std::stable_sort(party_candidates_.begin(), party_candidates_.end(),
                   [this](const PartyCandidate& first,
                          const PartyCandidate& second) {
                     return characters_[first.record_index][0x2c] <
                            characters_[second.record_index][0x2c];
                   });
  std::stable_sort(party_candidates_.begin(), party_candidates_.end(),
                   [this](const PartyCandidate& first,
                          const PartyCandidate& second) {
                     return party_class_order(characters_[first.record_index]) <
                            party_class_order(characters_[second.record_index]);
                   });

  party_selection_required_ = static_cast<std::int32_t>(required_count);
  party_selection_limit_ = static_cast<std::int32_t>(
      std::min<std::uint32_t>(limit, party_candidates_.size()));
  party_candidate_states_.assign(party_candidates_.size(), 0);
  for (std::size_t index = 0; index < party_candidates_.size() &&
                               index < party_visible_candidate_indexes_.size();
       ++index) {
    party_visible_candidate_indexes_[index] = static_cast<std::uint16_t>(index);
  }
  for (std::int32_t index = 0;
       index < party_selection_required_ &&
       index < static_cast<std::int32_t>(party_selected_candidate_indexes_.size());
       ++index) {
    party_selected_candidate_indexes_[static_cast<std::size_t>(index)] =
        static_cast<std::uint16_t>(index);
    party_candidate_states_[static_cast<std::size_t>(index)] = 1;
    ++party_selected_count_;
  }
  party_selection_hovered_ = party_candidates_.empty() ? -1 : 0;
  party_selection_pending_ = true;
  return true;
}

bool StoryRuntime::commit_party_selection(
    const std::array<std::uint32_t, kPartyIdentityCapacity>& identities) noexcept {
  party_identities_ = identities;
  // 0x41973C's native sortie boundary latches DAT_004AE4C0 after the party
  // identity table is committed. Opcode 7 consumes that latch exactly once.
  story_event_latch_ = true;
  clear_party_selection_ui();
  return true;
}

void StoryRuntime::apply_party_selection_74(
    const Instruction& instruction) noexcept {
  if (instruction.arguments.size() < 11 ||
      instruction.arguments[0].value == 0x80000000u) {
    unsupported_opcode_ = 74;
    return;
  }
  std::array<std::uint16_t, 5> forced{};
  std::array<std::uint16_t, 5> excluded{};
  for (std::size_t index = 0; index < 5; ++index) {
    forced[index] = static_cast<std::uint16_t>(instruction.arguments[index + 1].value);
    excluded[index] =
        static_cast<std::uint16_t>(instruction.arguments[index + 6].value);
    forced_party_identities_[index] = forced[index];
    excluded_party_identities_[index] = excluded[index];
  }
  (void)begin_party_selection(forced, excluded);
}

bool StoryRuntime::configure_party_setup_for_testing(
    std::uint32_t limit, const std::array<std::uint16_t, 5>& forced,
    const std::array<std::uint16_t, 5>& excluded) noexcept {
  Instruction instruction;
  instruction.opcode = 6;
  instruction.arguments.resize(12);
  instruction.arguments[0] = {2, 1};
  instruction.arguments[1] = {4, limit};
  for (std::size_t index = 0; index < 5; ++index) {
    instruction.arguments[index + 2] = {56, forced[index]};
    instruction.arguments[index + 7] = {57, excluded[index]};
  }
  unsupported_opcode_ = -1;
  apply_party_setup_6(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::select_party_for_testing() noexcept {
  Instruction instruction;
  instruction.opcode = 74;
  instruction.arguments.resize(11);
  instruction.arguments[0] = {4, 1};
  for (std::size_t index = 0; index < 5; ++index) {
    instruction.arguments[index + 1] = {
        56, forced_party_identities_[index]};
    instruction.arguments[index + 6] = {
        57, excluded_party_identities_[index]};
  }
  unsupported_opcode_ = -1;
  apply_party_selection_74(instruction);
  return unsupported_opcode_ < 0;
}

bool StoryRuntime::set_party_character_availability_for_testing(
    std::uint16_t identity, bool available) noexcept {
  if (identity >= characters_.size()) return false;
  characters_[identity][0x2a] = available ? 0 : 1;
  return true;
}

std::int32_t StoryRuntime::character_byte(std::int32_t identity,
                                          std::int32_t offset) const noexcept {
  if (identity < 0 || static_cast<std::size_t>(identity) >= characters_.size() ||
      offset < 0 || offset >= 0x48) {
    return -1;
  }
  return characters_[static_cast<std::size_t>(identity)]
                    [static_cast<std::size_t>(offset)];
}

std::int32_t StoryRuntime::character_gauge_maximum(
    std::int32_t identity, std::int32_t attribute) const noexcept {
  if (identity < 0 || static_cast<std::size_t>(identity) >= characters_.size() ||
      attribute < 0 || attribute > 4) {
    return -1;
  }
  const auto& character = characters_[static_cast<std::size_t>(identity)];
  const auto cap = attribute < 3 ? 400u : 300u;
  const auto total = static_cast<std::uint32_t>(character[0x15 + attribute]) +
                     character_equipment_attribute(
                         character, static_cast<std::uint8_t>(attribute));
  return static_cast<std::int32_t>(std::min<std::uint32_t>(cap, total));
}

std::int32_t StoryRuntime::party_candidate_visible_slot(
    std::int32_t candidate) const noexcept {
  if (candidate < 0) return -1;
  const auto found = std::find(party_visible_candidate_indexes_.begin(),
                               party_visible_candidate_indexes_.end(),
                               static_cast<std::uint16_t>(candidate));
  return found == party_visible_candidate_indexes_.end()
             ? -1
             : static_cast<std::int32_t>(
                   std::distance(party_visible_candidate_indexes_.begin(), found));
}

std::int32_t StoryRuntime::party_selected_candidate_slot(
    std::int32_t candidate) const noexcept {
  if (candidate < 0) return -1;
  const auto found = std::find(party_selected_candidate_indexes_.begin(),
                               party_selected_candidate_indexes_.end(),
                               static_cast<std::uint16_t>(candidate));
  return found == party_selected_candidate_indexes_.end()
             ? -1
             : static_cast<std::int32_t>(
                   std::distance(party_selected_candidate_indexes_.begin(), found));
}

bool StoryRuntime::party_selection_confirmation_enabled() const noexcept {
  return party_selection_pending_ &&
         party_selected_count_ >=
             ((party_selection_limit_ << 1) / 3);
}

bool StoryRuntime::set_party_selection_hovered(std::int32_t candidate) noexcept {
  if (candidate < -1 ||
      candidate >= static_cast<std::int32_t>(party_candidates_.size())) {
    return false;
  }
  party_selection_hovered_ = candidate;
  return true;
}

bool StoryRuntime::set_party_selection_pressed(std::int32_t candidate) noexcept {
  if (candidate < -1 ||
      candidate >= static_cast<std::int32_t>(party_candidates_.size())) {
    return false;
  }
  party_selection_pressed_ = candidate;
  return true;
}

bool StoryRuntime::set_party_selection_sort_selector(
    std::int32_t selector) noexcept {
  if (!party_selection_pending_ || (selector != 1 && selector != 2)) {
    return false;
  }
  const auto hovered_identity = party_selection_hovered_ >= 0
      ? party_candidates_[static_cast<std::size_t>(party_selection_hovered_)]
            .identity
      : 0xffffu;
  const auto pressed_identity = party_selection_pressed_ >= 0
      ? party_candidates_[static_cast<std::size_t>(party_selection_pressed_)]
            .identity
      : 0xffffu;
  std::array<std::uint32_t, kPartySelectedCandidateCount> selected{};
  selected.fill(0xffff);
  for (std::size_t slot = 0;
       slot < party_selected_candidate_indexes_.size(); ++slot) {
    const auto candidate = party_selected_candidate_indexes_[slot];
    if (candidate == 0xffff || candidate >= party_candidates_.size()) break;
    selected[slot] = party_candidates_[candidate].identity;
  }

  if (selector == 2) {
    std::stable_sort(party_candidates_.begin(), party_candidates_.end(),
                     [this](const PartyCandidate& first,
                            const PartyCandidate& second) {
                       return characters_[first.record_index][0x2c] <
                              characters_[second.record_index][0x2c];
                     });
  } else {
    std::stable_sort(party_candidates_.begin(), party_candidates_.end(),
                     [this](const PartyCandidate& first,
                            const PartyCandidate& second) {
                       return party_class_order(characters_[first.record_index]) <
                              party_class_order(characters_[second.record_index]);
                     });
  }

  const auto find_identity = [this](std::uint32_t identity) {
    const auto found = std::find_if(
        party_candidates_.begin(), party_candidates_.end(),
        [identity](const PartyCandidate& candidate) {
          return candidate.identity == identity;
        });
    return found == party_candidates_.end()
        ? -1
        : static_cast<std::int32_t>(
              std::distance(party_candidates_.begin(), found));
  };
  std::fill(party_candidate_states_.begin(), party_candidate_states_.end(), 0);
  party_selected_candidate_indexes_.fill(0xffff);
  party_selected_count_ = 0;
  for (std::size_t slot = 0; slot < selected.size(); ++slot) {
    if (selected[slot] == 0xffff) continue;
    const auto candidate = find_identity(selected[slot]);
    if (candidate < 0) continue;
    party_selected_candidate_indexes_[slot] =
        static_cast<std::uint16_t>(candidate);
    party_candidate_states_[static_cast<std::size_t>(candidate)] = 1;
    ++party_selected_count_;
  }
  for (std::size_t index = 0;
       index < party_visible_candidate_indexes_.size(); ++index) {
    party_visible_candidate_indexes_[index] =
        index < party_candidates_.size()
            ? static_cast<std::uint16_t>(index)
            : 0xffff;
  }
  party_selection_hovered_ = find_identity(hovered_identity);
  party_selection_pressed_ = find_identity(pressed_identity);
  party_selection_sort_selector_ = selector;
  return true;
}

bool StoryRuntime::press_party_selection_sort_row(std::int32_t row) noexcept {
  if (!party_selection_pending_ || row < 0 || row > 1) return false;
  party_selection_sort_captured_ = true;
  party_selection_sort_row_ = row;
  return true;
}

bool StoryRuntime::hover_party_selection_sort_row(std::int32_t row) noexcept {
  if (!party_selection_pending_) return false;
  const auto hit = party_selection_sort_captured_ && row >= 0 && row <= 1
      ? row
      : -1;
  if (row >= 2) return false;
  if (party_selection_sort_row_ != hit) party_selection_sort_row_ = hit;
  return true;
}

bool StoryRuntime::release_party_selection_sort_row(
    std::int32_t row) noexcept {
  if (!party_selection_pending_ || !party_selection_sort_captured_) return false;
  party_selection_sort_captured_ = false;
  if (row < 0 || row > 1) {
    if (party_selection_sort_row_ >= 0) party_selection_sort_row_ = -1;
    return true;
  }
  party_selection_sort_row_ = -1;
  if (row == 1 && party_selection_sort_selector_ > 1 &&
      party_selection_sort_selector_ < 6) {
    auto next = party_selection_sort_selector_ + 1;
    if (next > 5) next = 2;
    party_selection_sort_secondary_ = next;
  }
  set_party_selection_sort_selector(row + 1);
  return true;
}

void StoryRuntime::cancel_party_selection_sort_capture() noexcept {
  party_selection_sort_captured_ = false;
  party_selection_sort_row_ = -1;
}

bool StoryRuntime::toggle_party_selection_candidate(
    std::int32_t candidate) noexcept {
  if (!party_selection_pending_ || candidate < 0 ||
      candidate >= static_cast<std::int32_t>(party_candidates_.size())) {
    return false;
  }
  const auto index = static_cast<std::size_t>(candidate);
  if (party_candidate_states_[index] == 0) {
    if (party_selected_count_ >= party_selection_limit_) return false;
    const auto found = std::find(party_selected_candidate_indexes_.begin(),
                                 party_selected_candidate_indexes_.end(),
                                 static_cast<std::uint16_t>(0xffff));
    if (found == party_selected_candidate_indexes_.end()) return false;
    *found = static_cast<std::uint16_t>(candidate);
    party_candidate_states_[index] = 1;
    ++party_selected_count_;
    party_selection_sound_id_ = 0x0f;
    ++party_selection_sound_serial_;
  } else {
    const auto slot = party_selected_candidate_slot(candidate);
    if (slot < 0) return false;
    for (std::size_t position = static_cast<std::size_t>(slot);
         position + 1 < party_selected_candidate_indexes_.size(); ++position) {
      party_selected_candidate_indexes_[position] =
          party_selected_candidate_indexes_[position + 1];
    }
    party_selected_candidate_indexes_.back() = 0xffff;
    party_candidate_states_[index] = 0;
    --party_selected_count_;
    party_selection_sound_id_ = 1;
    ++party_selection_sound_serial_;
  }
  return true;
}

bool StoryRuntime::confirm_party_selection() noexcept {
  if (!party_selection_confirmation_enabled()) return false;
  std::array<std::uint32_t, kPartyIdentityCapacity> identities{};
  identities.fill(0xffff);
  for (std::size_t slot = 0;
       slot < party_selected_candidate_indexes_.size() && slot + 1 < identities.size();
       ++slot) {
    const auto candidate = party_selected_candidate_indexes_[slot];
    if (candidate == 0xffff || candidate >= party_candidates_.size()) break;
    identities[slot] = party_candidates_[candidate].identity;
  }
  return commit_party_selection(identities);
}

bool StoryRuntime::cancel_party_selection() noexcept {
  if (!party_selection_pending_) return false;
  std::array<std::uint32_t, kPartyIdentityCapacity> identities{};
  identities.fill(0xffff);
  return commit_party_selection(identities);
}

void StoryRuntime::apply_map_object_75(const Instruction& instruction) noexcept {
  if (instruction.arguments.size() < 5) return;
  const auto index = static_cast<std::uint16_t>(instruction.arguments[0].value);
  if (index >= scenario_records_.size()) return;
  auto& record = scenario_records_[index];
  if (read_setup_u32(record, 0) == 0xffff || (read_setup_u32(record, 8) & 3u) != 0) {
    return;
  }
  record.bytes[4] = static_cast<std::uint8_t>(instruction.arguments[1].value);
  record.bytes[5] = static_cast<std::uint8_t>(instruction.arguments[2].value);
  std::uint32_t direction_bits = 0x40;
  switch (instruction.arguments[3].value & 0xffu) {
    case 0: direction_bits = 0x20; break;
    case 1: direction_bits = 0x08; break;
    case 2: direction_bits = 0x40; break;
    case 3: direction_bits = 0x10; break;
    default: break;
  }
  const auto flag = static_cast<std::uint16_t>(instruction.arguments[4].value);
  write_setup_u32(&record, 8, direction_bits | (flag == 0xffff ? 0u : (flag != 0 ? 4u : 0u)));
}

bool StoryRuntime::spawn_story_map_effect(
    std::uint16_t unit, std::uint16_t x, std::uint16_t y,
    std::uint8_t facing, std::uint8_t subtype) noexcept {
  const auto identity = static_cast<std::uint16_t>(unit | 0x1000u);
  for (const auto& effect : story_map_effects_) {
    // 0x428EB0 treats an already-present identity as the native 0x80 success
    // result, so callers must not flag opcode 48 as unsupported in that case.
    if (effect.active && effect.identity == identity) return true;
  }
  auto* slot = static_cast<StoryMapEffectState*>(nullptr);
  for (auto& effect : story_map_effects_) {
    if (!effect.active) {
      slot = &effect;
      break;
    }
  }
  if (slot == nullptr) return false;
  slot->active = true;
  slot->identity = identity;
  slot->x = x;
  slot->y = y;
  slot->facing = static_cast<std::uint8_t>(facing & 3u);
  slot->subtype = subtype > 0x12 ? std::uint8_t{0} : subtype;
  slot->animation_index = 0;
  slot->frame = story_effect_sequence_frame(slot->subtype, 0);
  slot->moving = false;
  slot->path.clear();
  slot->path_offset = 0;
  slot->next_tick_ms = 0;
  project_story_map_effect(slot);
  return true;
}

bool StoryRuntime::clear_story_map_effect(std::uint16_t identity) noexcept {
  for (auto& effect : story_map_effects_) {
    if (effect.active && effect.identity == identity) {
      effect = {};
      return true;
    }
  }
  return false;
}

std::int32_t StoryRuntime::find_battle_actor_slot_by_unit_id(
    std::uint16_t unit_id) const noexcept {
  // 0x456079 accepts the first matching record whose status class is nonzero.
  // This distinction matters: a lower status-one record shadows a later live
  // record with the same unit id, and 0x441744 then performs no removal.
  for (std::size_t slot = 0; slot < battle_actors_.size(); ++slot) {
    const auto& actor = battle_actors_[slot];
    if (actor.unit_id == unit_id && actor.status_class != 0) {
      return static_cast<std::int32_t>(slot);
    }
  }
  return -1;
}

bool StoryRuntime::queue_scripted_retirement(
    std::int32_t slot, std::uint8_t parameter1,
    std::uint8_t parameter2) noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return false;
  }
  // 0x441744 begins with 0x418C90(actor) == 2. The lookup wrapper itself also
  // accepts status one, but that path is a successful no-op in the native body.
  if (battle_actors_[slot].status_class != 2) return false;
  pending_scripted_retirements_.push_back({slot, parameter1, parameter2});
  return true;
}

bool StoryRuntime::start_next_scripted_retirement() noexcept {
  while (pending_scripted_retirement_index_ <
         pending_scripted_retirements_.size()) {
    const auto pending =
        pending_scripted_retirements_[pending_scripted_retirement_index_++];
    if (pending.slot < 0 ||
        pending.slot >= static_cast<std::int32_t>(battle_actors_.size())) {
      continue;
    }
    auto& actor = battle_actors_[pending.slot];
    if (actor.status_class != 2) continue;

    // 0x45A7B7 owns the temporary 0x80 bit for the whole retirement call.
    // 0x441744 may clear the mirror bit, but this owner clears 0x80 only after
    // the animation and terminal actor-table writes are complete.
    actor.bytes[0x0d] |= 0x80;
    actor.flags = actor.bytes[0x0d];
    battle_removal_scripted_ = true;
    if (begin_battle_removal(pending.slot, pending.parameter1,
                             pending.parameter2)) {
      return true;
    }
    actor.bytes[0x0d] &= static_cast<std::uint8_t>(~0x80);
    actor.flags = actor.bytes[0x0d];
  }

  pending_scripted_retirements_.clear();
  pending_scripted_retirement_index_ = 0;
  battle_removal_scripted_ = false;
  battle_removal_slot_ = -1;
  battle_removal_frames_.clear();
  battle_removal_frame_offset_ = 0;
  return false;
}

void StoryRuntime::execute_scripted_retirement(
    const StoryRetirementState& command) noexcept {
  // EEX dispatch is synchronous in the native interpreter. The current command
  // must therefore have completed before another retirement instruction runs.
  if (battle_removal_slot_ >= 0 || battle_removal_scripted_) return;
  pending_scripted_retirements_.clear();
  pending_scripted_retirement_index_ = 0;

  if (!command.area) {
    const auto slot = find_battle_actor_slot_by_unit_id(command.actor_id);
    (void)queue_scripted_retirement(slot, command.parameter1,
                                    command.parameter2);
  } else {
    if (battle_width_ == 0 || battle_height_ == 0 ||
        battle_occupancy_.size() !=
            static_cast<std::size_t>(battle_width_) * battle_height_) {
      return;
    }
    // 0x45A80F clamps both corners independently to the inclusive map edge.
    const auto right = std::min<std::uint8_t>(
        command.x1, static_cast<std::uint8_t>(battle_width_ - 1));
    const auto bottom = std::min<std::uint8_t>(
        command.y1, static_cast<std::uint8_t>(battle_height_ - 1));
    for (std::uint16_t y = command.y0; y <= bottom; ++y) {
      for (std::uint16_t x = command.x0; x <= right; ++x) {
        const auto slot = battle_occupancy_[
            static_cast<std::size_t>(y) * battle_width_ + x];
        if (slot == 0xff || slot >= battle_actors_.size()) continue;
        const auto& actor = battle_actors_[slot];
        if (actor.status_class != 2) continue;
        const auto category = actor.bytes[5] < 4 ? actor.bytes[5]
                                                  : std::uint8_t{0};
        const auto selector = command.direction & 0xffu;
        const bool selected =
            selector < 4 ? selector == category
            : selector == 4 ? category < 2
            : selector == 5 ? category == 2 || category == 3
                            : selector == 6;
        if (selected) {
          (void)queue_scripted_retirement(slot, command.parameter1,
                                          command.parameter2);
        }
      }
    }
  }

  if (pending_scripted_retirements_.empty()) return;
  retirements_.push_back(command);
  battle_phase_before_scripted_removal_ = battle_phase_;
  (void)start_next_scripted_retirement();
}

void StoryRuntime::apply_effect_77(const Instruction& instruction) noexcept {
  if (instruction.arguments.size() < 13 || scene_mode_ != 3) return;
  const auto raw = [&instruction](std::size_t index) {
    return instruction.arguments[index].value;
  };
  auto mode = static_cast<std::uint32_t>(raw(0));
  if (static_cast<std::uint16_t>(mode) == 0xffff) mode = 0;
  auto actor_id = static_cast<std::uint32_t>(static_cast<std::uint16_t>(raw(1)));
  std::uint32_t target_slot = 0xffff;
  if (mode == 1) {
    mode = 0;
    target_slot = static_cast<std::uint16_t>(raw(2));
    if (target_slot >= scenario_records_.size() ||
        scenario_records_[target_slot].bytes[0x10] != 2) {
      return;
    }
    actor_id = read_setup_u32(scenario_records_[target_slot], 0);
    if (actor_id == 0xffff) return;
  }
  if (mode != 0 && mode != 2) return;

  const auto append = [this, mode, actor_id, target_slot, &raw](
                          std::uint8_t kind, std::uint8_t value) {
    StoryEffectState effect;
    effect.mode = mode;
    effect.actor_id = actor_id;
    effect.target_slot = target_slot;
    effect.kind = kind;
    effect.value = value;
    effect.area = mode == 2;
    if (effect.area) {
      effect.x0 = static_cast<std::uint8_t>(raw(3));
      effect.y0 = static_cast<std::uint8_t>(raw(4));
      effect.x1 = static_cast<std::uint8_t>(raw(5));
      effect.y1 = static_cast<std::uint8_t>(raw(6));
      const auto direction = static_cast<std::uint16_t>(raw(7));
      effect.direction = static_cast<std::uint8_t>(direction == 0xffff ? 6 : direction);
    }
    effects_.push_back(effect);
  };

  const auto optional_effect = static_cast<std::uint16_t>(raw(8));
  if (optional_effect != 0xffff) {
    const auto optional_kind = static_cast<std::uint16_t>(raw(9));
    append(static_cast<std::uint8_t>(raw(8)),
           static_cast<std::uint8_t>(optional_kind == 0   ? 0
                                     : optional_kind == 1 ? 3
                                     : optional_kind == 2 ? 6
                                                          : 3));
  }
  if (static_cast<std::uint16_t>(raw(10)) != 0xffff) {
    append(6, static_cast<std::uint8_t>(raw(10)));
  }
  if (raw(11) != 0) append(7, static_cast<std::uint8_t>(raw(11)));
  if (raw(12) != 0) append(8, static_cast<std::uint8_t>(raw(12)));
}

void StoryRuntime::apply_effect_49(const Instruction& instruction) noexcept {
  if (instruction.arguments.size() < 7) return;
  const auto mode_value = argument_word(instruction, 0x2c);
  const auto unit_value = argument_word(instruction, 0x02);
  const auto x0_value = argument_word(instruction, kTagDword, 0);
  const auto y0_value = argument_word(instruction, kTagDword, 1);
  const auto x1_value = argument_word(instruction, kTagDword, 2);
  const auto y1_value = argument_word(instruction, kTagDword, 3);
  const auto direction_value = argument_word(instruction, 0x03);
  if ((mode_value & 0xffffu) == 0x8000u ||
      (unit_value & 0xffffu) == 0x8000u ||
      x0_value == 0x80000000u || y0_value == 0x80000000u ||
      x1_value == 0x80000000u || y1_value == 0x80000000u ||
      (direction_value & 0xffffu) == 0x8000u) {
    unsupported_opcode_ = 49;
    return;
  }

  const auto unit = static_cast<std::uint16_t>(unit_value & 0xffffu);
  if (scene_mode_ != 3) {
    // 0x41311C calls 0x428B22(actor | 0x1000) to remove the effect object
    // belonging to the 0x49CF68 table; it does not retire a battle actor.
    (void)clear_story_map_effect(static_cast<std::uint16_t>(unit | 0x1000u));
    return;
  }

  auto mode = static_cast<std::uint16_t>(mode_value & 0xffffu);
  if (mode == 0xffffu) mode = 0;
  StoryRetirementState retirement;
  if (mode == 0) {
    auto actor_id = unit;
    if (actor_id > 0x3ffu && actor_id < 0x403u) {
      // 0x45602B resolves the pseudo actor through the currently acting slot,
      // accepting only a live status-two record with non-zero HP.
      const auto slot = battle_selected_slot_;
      if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
          battle_actors_[slot].status_class != 2 || battle_actors_[slot].hp == 0) {
        actor_id = 0xffff;
      } else {
        actor_id = battle_actors_[slot].unit_id;
      }
    }
    retirement.actor_id = actor_id;
    retirement.parameter1 = 1;
    retirement.parameter2 = 0;
  } else {
    retirement.area = true;
    retirement.x0 = static_cast<std::uint8_t>(x0_value & 0xffu);
    retirement.y0 = static_cast<std::uint8_t>(y0_value & 0xffu);
    retirement.x1 = static_cast<std::uint8_t>(x1_value & 0xffu);
    retirement.y1 = static_cast<std::uint8_t>(y1_value & 0xffu);
    retirement.direction = static_cast<std::uint8_t>(
        (direction_value & 0xffffu) == 0xffffu ? 6 : direction_value & 0xffu);
    retirement.parameter1 = 1;
    retirement.parameter2 = 0;
  }
  execute_scripted_retirement(retirement);
}

void StoryRuntime::apply_actor_action_80(const Instruction& instruction) noexcept {
  if (instruction.arguments.size() < 4) return;
  const auto unit_id = static_cast<std::uint16_t>(instruction.arguments[0].value);
  const auto action = static_cast<std::uint16_t>(instruction.arguments[1].value);
  if (action == 0xffff) return;
  const auto bool_word = [&instruction](std::size_t index) {
    const auto value = static_cast<std::uint16_t>(instruction.arguments[index].value);
    return value == 0xffff ? 1 : value;
  };
  actions_.push_back({unit_id, static_cast<std::uint8_t>(action),
                      bool_word(2) == 1, bool_word(3) == 1});
}

void StoryRuntime::apply_retirement_83(const Instruction& instruction) noexcept {
  if (instruction.arguments.size() < 8 || scene_mode_ != 3) return;
  StoryRetirementState retirement;
  const auto mode = static_cast<std::uint16_t>(instruction.arguments[0].value);
  if (mode == 0) {
    auto actor_id =
        static_cast<std::uint16_t>(instruction.arguments[1].value);
    if (actor_id > 0x3ffu && actor_id < 0x403u) {
      const auto slot = battle_selected_slot_;
      if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
          battle_actors_[slot].status_class != 2 || battle_actors_[slot].hp == 0) {
        actor_id = 0xffff;
      } else {
        actor_id = battle_actors_[slot].unit_id;
      }
    }
    retirement.actor_id = actor_id;
    const auto parameter2 =
        static_cast<std::uint16_t>(instruction.arguments[7].value);
    retirement.parameter2 = static_cast<std::uint8_t>(
        parameter2 == 0xffffu ? 0 : parameter2 & 0xffu);
  } else {
    retirement.area = true;
    retirement.x0 = static_cast<std::uint8_t>(instruction.arguments[2].value);
    retirement.y0 = static_cast<std::uint8_t>(instruction.arguments[3].value);
    retirement.x1 = static_cast<std::uint8_t>(instruction.arguments[4].value);
    retirement.y1 = static_cast<std::uint8_t>(instruction.arguments[5].value);
    const auto direction = static_cast<std::uint16_t>(instruction.arguments[6].value);
    retirement.direction =
        static_cast<std::uint8_t>(direction == 0xffff ? 6 : direction);
    const auto parameter1 =
        static_cast<std::uint16_t>(instruction.arguments[7].value);
    retirement.parameter1 = static_cast<std::uint8_t>(
        parameter1 == 0xffffu ? 0 : parameter1 & 0xffu);
  }
  execute_scripted_retirement(retirement);
}

void StoryRuntime::apply_orientation_79(const Instruction& instruction) noexcept {
  if (instruction.arguments.size() < 6) return;
  StoryOrientationState orientation;
  orientation.dialog_id =
      static_cast<std::uint16_t>(instruction.arguments[0].value);
  orientation.actor_id =
      static_cast<std::uint16_t>(instruction.arguments[1].value);
  orientation.mode = static_cast<std::uint8_t>(instruction.arguments[2].value);
  const auto flag = [&instruction](std::size_t index, std::uint16_t fallback) {
    const auto value = static_cast<std::uint16_t>(instruction.arguments[index].value);
    return (value == 0xffff ? fallback : value) == 1;
  };
  orientation.flags = {flag(3, 0), flag(4, 1), flag(5, 1)};
  orientations_.push_back(orientation);
}

bool StoryRuntime::apply_scripted_actor_appearance(
    const Instruction& instruction) noexcept {
  if (scene_mode_ != 3) return false;
  const auto mode = static_cast<std::uint16_t>(argument_word(instruction, 0x40));
  const auto unit_argument = static_cast<std::uint16_t>(
      argument_word(instruction, 0x02));
  const auto actor_index = argument_word(instruction, 0x04);
  if (mode == 0x8000 || unit_argument == 0x8000 ||
      actor_index == std::numeric_limits<std::uint32_t>::max()) {
    return false;
  }

  StoryBattleActorState* actor = nullptr;
  const ScenarioSetupRecord* setup = nullptr;
  if (mode == 0) {
    for (auto& candidate : battle_actors_) {
      if (candidate.status_class == 1 && candidate.unit_id == unit_argument) {
        actor = &candidate;
        break;
      }
    }
    if (actor == nullptr) return false;
    for (const auto& candidate : scenario_records_) {
      if (static_cast<std::uint16_t>(read_setup_u32(candidate, 0)) ==
          unit_argument) {
        setup = &candidate;
        break;
      }
    }
  } else if (mode == 1) {
    if (actor_index >= battle_actors_.size() ||
        actor_index >= scenario_records_.size()) {
      return false;
    }
    actor = &battle_actors_[actor_index];
    setup = &scenario_records_[actor_index];
    if (actor->status_class != 1) return false;
  } else {
    return false;
  }
  if (setup == nullptr || actor == nullptr) return false;

  std::uint8_t target_x = setup->bytes[4];
  std::uint8_t target_y = setup->bytes[5];
  const bool presentation = (read_setup_u32(*setup, 8) & 8u) != 0;
  if (actor->x < battle_width_ && actor->y < battle_height_) {
    battle_occupancy_[static_cast<std::size_t>(actor->y) * battle_width_ +
                      actor->x] = 0xff;
  }
  if (actor->status_class == 1) {
    actor->bytes[0x0c] = 2;
    actor->status_class = 2;
    if (presentation) actor->bytes[0x0d] |= 8;
    else actor->bytes[0x0d] &= static_cast<std::uint8_t>(~8);

    const auto available = [this](std::uint8_t x, std::uint8_t y) {
      return x < battle_width_ && y < battle_height_ &&
             battle_occupancy_[static_cast<std::size_t>(y) * battle_width_ + x] ==
                 0xff;
    };
    if (!available(target_x, target_y)) {
      auto best_distance = std::numeric_limits<unsigned>::max();
      for (std::uint16_t y = 0; y < battle_height_; ++y) {
        for (std::uint16_t x = 0; x < battle_width_; ++x) {
          if (!available(static_cast<std::uint8_t>(x),
                         static_cast<std::uint8_t>(y))) {
            continue;
          }
          const auto distance = static_cast<unsigned>(
              std::abs(static_cast<int>(x) - static_cast<int>(target_x)) +
              std::abs(static_cast<int>(y) - static_cast<int>(target_y)));
          if (distance < best_distance) {
            best_distance = distance;
            target_x = static_cast<std::uint8_t>(x);
            target_y = static_cast<std::uint8_t>(y);
          }
        }
      }
    }
  }

  // 0x442B03 commits the cell pair and occupied marker after the status-one
  // transition. A status-two record first releases its previous cell.
  actor->bytes[6] = target_x;
  actor->bytes[7] = target_y;
  actor->x = target_x;
  actor->y = target_y;
  actor->flags = actor->bytes[0x0d];
  actor->direction = actor->bytes[0x0f];
  actor->render_mode = actor->bytes[5];
  actor->action_mode = actor->bytes[0x0e];
  actor->status_flags = actor->bytes[0x1e];
  if (target_x < battle_width_ && target_y < battle_height_) {
    battle_occupancy_[static_cast<std::size_t>(target_y) * battle_width_ +
                      target_x] = static_cast<std::uint8_t>(actor->slot);
  }

  // 0x45503F centers the camera on the committed destination. The browser
  // renderer consumes the final clamped camera position; the transition slices
  // themselves remain presentation work rather than interpreter state.
  const auto camera_steps = battle_camera_path(target_x, target_y, true);
  if (!camera_steps.empty()) {
    battle_camera_x_ = camera_steps.back().x;
    battle_camera_y_ = camera_steps.back().y;
  }
  return true;
}

void StoryRuntime::apply_scripted_actor_move_85(
    const Instruction& instruction) noexcept {
  if (scene_mode_ != 3) return;
  const auto mode_value = argument_word(instruction, 0x40);
  const auto unit_value = argument_word(instruction, 0x02);
  const auto actor_index = argument_word(instruction, kTagDword, 0);
  const auto x_value = argument_word(instruction, kTagDword, 1);
  const auto y_value = argument_word(instruction, kTagDword, 2);
  const auto direction_value = argument_word(instruction, 0x2b);
  if ((mode_value & 0xffffu) == 0x8000u ||
      (unit_value & 0xffffu) == 0x8000u ||
      actor_index == 0x80000000u || x_value == 0x80000000u ||
      y_value == 0x80000000u) {
    unsupported_opcode_ = 85;
    return;
  }

  const auto mode = static_cast<std::uint16_t>(mode_value & 0xffffu) == 0xffffu
                        ? std::uint16_t{0}
                        : static_cast<std::uint16_t>(mode_value & 0xffffu);
  auto unit = static_cast<std::uint16_t>(unit_value & 0xffffu);
  if (mode == 1 && actor_index < 0x0f) {
    const auto& source = battle_actors_[actor_index];
    unit = source.bytes[0x0c] == 3 ? source.unit_id : std::uint16_t{0xffff};
  } else if (mode != 0) {
    unit = 0xffff;
  }
  if (unit >= 0x200 || unit == 0xffff) return;

  StoryBattleActorState* actor = nullptr;
  for (auto& candidate : battle_actors_) {
    if (candidate.unit_id == unit) {
      actor = &candidate;
      break;
    }
  }
  if (actor == nullptr || actor->bytes[0x0c] != 3) return;

  const auto x = static_cast<std::uint8_t>(x_value & 0xffu);
  const auto y = static_cast<std::uint8_t>(y_value & 0xffu);
  const auto direction = static_cast<std::uint8_t>(
      (direction_value & 0xffffu) == 0xffffu ? 2 : direction_value & 0xffu);
  if (x >= battle_width_ || y >= battle_height_ ||
      battle_occupancy_.size() !=
          static_cast<std::size_t>(battle_width_) * battle_height_) {
    return;
  }

  if (actor->x < battle_width_ && actor->y < battle_height_) {
    battle_occupancy_[static_cast<std::size_t>(actor->y) * battle_width_ +
                      actor->x] = 0xff;
  }

  // 0x44274C changes the reserve actor to status one, then 0x442B03 commits
  // status two, the native cell pair and occupancy marker. 0x4591A1 has
  // already rewritten the direction bits in the configuration record.
  std::uint8_t direction_bits = 0x40;
  switch (direction) {
    case 0: direction_bits = 0x20; break;
    case 1: direction_bits = 0x08; break;
    case 2: direction_bits = 0x40; break;
    case 3: direction_bits = 0x10; break;
    default: break;
  }
  actor->bytes[0x0d] =
      static_cast<std::uint8_t>((actor->bytes[0x0d] & 0x83u) | direction_bits);
  actor->bytes[0x0c] = 2;
  actor->bytes[6] = x;
  actor->bytes[7] = y;
  actor->bytes[0x0f] = direction;
  for (std::size_t offset = 0x18; offset <= 0x1d; ++offset) {
    actor->bytes[offset] = 3;
  }
  actor->bytes[0x1e] = 0;
  actor->status_class = 2;
  actor->x = x;
  actor->y = y;
  actor->flags = actor->bytes[0x0d];
  actor->direction = direction;
  actor->render_mode = actor->bytes[5];
  actor->action_mode = actor->bytes[0x0e];
  actor->status_flags = 0;
  battle_occupancy_[static_cast<std::size_t>(y) * battle_width_ + x] =
      static_cast<std::uint8_t>(actor->slot);
  if (battle_hover_slot_ == static_cast<std::int32_t>(actor->slot)) {
    battle_hover_slot_ = -1;
  }

  const auto camera_steps = battle_camera_path(x, y, true);
  if (!camera_steps.empty()) {
    battle_camera_x_ = camera_steps.back().x;
    battle_camera_y_ = camera_steps.back().y;
  }
}

bool StoryRuntime::link_scenario_unit_presentation(
    std::uint16_t unit_id, std::uint8_t mode, std::uint16_t parameter3,
    std::uint8_t parameter4, std::uint8_t parameter5) noexcept {
  const auto find_actor = [this](std::uint16_t id) -> StoryBattleActorState* {
    for (std::size_t slot = 0; slot < battle_actors_.size(); ++slot) {
      auto& candidate = battle_actors_[slot];
      const auto candidate_id = static_cast<std::uint16_t>(candidate.bytes[0]) |
                                (static_cast<std::uint16_t>(candidate.bytes[1]) << 8);
      if (candidate_id == id && candidate.bytes[0x0c] != 0) {
        return &candidate;
      }
    }
    return nullptr;
  };

  auto* actor = find_actor(unit_id);
  if (actor == nullptr || mode >= kScenarioPresentationModes.size()) {
    return false;
  }
  if (unit_id >= characters_.size() || characters_[unit_id][0x2a] == 0) {
    return false;
  }

  // 0x459D8B calls 0x406690(0x80) and then stores the mode selected from
  // DAT_0048E380 through 0x442669. The wrappers below intentionally ignore
  // their own failure codes: the caller still returns status one.
  actor->bytes[0x0d] &= static_cast<std::uint8_t>(~0x80);
  actor->flags = actor->bytes[0x0d];
  actor->bytes[0x0e] = kScenarioPresentationModes[mode];
  actor->action_mode = actor->bytes[0x0e];

  if (mode == 3 || mode == 5) {
    const auto* source = find_actor(parameter3);
    if (source != nullptr) {
      actor->bytes[0x0d] &= static_cast<std::uint8_t>(~0x80);
      actor->flags = actor->bytes[0x0d];
      actor->bytes[8] = source->bytes[4];
    }
  } else if (mode == 4 || mode == 6) {
    if (parameter4 < battle_width_ && parameter5 < battle_height_) {
      actor->bytes[0x0d] &= static_cast<std::uint8_t>(~0x80);
      actor->flags = actor->bytes[0x0d];
      actor->bytes[9] = parameter4;
      actor->bytes[10] = parameter5;
      actor->bytes[8] = 0xff;
    }
  }
  return true;
}

void StoryRuntime::set_battle_terrain_overlay(
    std::uint8_t x, std::uint8_t y, std::uint8_t token,
    std::uint8_t replacement, bool center, bool quiet) noexcept {
  if (x >= battle_width_ || y >= battle_height_) return;
  const auto index = static_cast<std::size_t>(y) * battle_width_ + x;
  if (index >= battle_terrain_.size()) return;

  // 0x456140 scans the fixed 0xFA five-byte overlay table and stops at the
  // first free row or an existing row for this coordinate.
  auto slot = std::find_if(
      battle_terrain_overlays_.begin(), battle_terrain_overlays_.end(),
      [x, y](const StoryTerrainOverlayState& row) {
        return row.token == 0xff || (row.x == x && row.y == y);
      });
  if (slot == battle_terrain_overlays_.end()) return;
  const auto terrain = token == 0 ? std::uint8_t{0x1a}
                       : token < 3 ? std::uint8_t{0x1b}
                                   : replacement;
  slot->x = x;
  slot->y = y;
  slot->terrain = terrain;
  slot->token = token;
  slot->original = battle_terrain_[index];
  battle_terrain_[index] = terrain;

  if (center && !quiet) {
    const auto camera_steps = battle_camera_path(x, y, true);
    if (!camera_steps.empty()) {
      battle_camera_x_ = camera_steps.back().x;
      battle_camera_y_ = camera_steps.back().y;
    }
  }
  if (!quiet && token < 4 && (token == 0 || token == 2)) {
    battle_terrain_sound_id_ = 0x13;
    ++battle_terrain_sound_serial_;
  }
}

void StoryRuntime::restore_battle_terrain_overlay(
    std::uint8_t x, std::uint8_t y, std::uint8_t token,
    bool center) noexcept {
  if (x >= battle_width_ || y >= battle_height_) return;
  const auto index = static_cast<std::size_t>(y) * battle_width_ + x;
  if (index >= battle_terrain_.size()) return;

  // 0x4567C1 restores only an exact coordinate and token match, then clears
  // all five record bytes to 0xFF.
  auto slot = std::find_if(
      battle_terrain_overlays_.begin(), battle_terrain_overlays_.end(),
      [x, y, token](const StoryTerrainOverlayState& row) {
        return row.x == x && row.y == y && row.token == token;
      });
  if (slot == battle_terrain_overlays_.end()) return;
  if (center) {
    const auto camera_steps = battle_camera_path(x, y, true);
    if (!camera_steps.empty()) {
      battle_camera_x_ = camera_steps.back().x;
      battle_camera_y_ = camera_steps.back().y;
    }
  }
  battle_terrain_[index] = slot->original;
  *slot = {};
}

void StoryRuntime::apply_terrain_33(const Instruction& instruction) noexcept {
  const auto x_value = argument_word(instruction, kTagDword, 0);
  const auto y_value = argument_word(instruction, kTagDword, 1);
  const auto variant_value = argument_word(instruction, 0x10);
  const auto mode_a_value = argument_word(instruction, 0x26, 0);
  const auto mode_b_value = argument_word(instruction, 0x26, 1);
  if (x_value == 0x80000000u || y_value == 0x80000000u ||
      (variant_value & 0xffffu) == 0x8000u ||
      (mode_a_value & 0xffffu) == 0x8000u ||
      (mode_b_value & 0xffffu) == 0x8000u) {
    unsupported_opcode_ = 33;
    return;
  }
  if (scene_mode_ != 3) return;

  const auto x = static_cast<std::uint8_t>(x_value & 0xffu);
  const auto y = static_cast<std::uint8_t>(y_value & 0xffu);
  const auto variant = static_cast<std::uint16_t>(variant_value & 0xffffu);
  const auto mode_a = static_cast<std::uint16_t>(mode_a_value & 0xffffu) == 0xffffu
                          ? std::uint16_t{0}
                          : static_cast<std::uint16_t>(mode_a_value & 0xffffu);
  const auto mode_b = static_cast<std::uint16_t>(mode_b_value & 0xffffu) == 0xffffu
                          ? std::uint16_t{0}
                          : static_cast<std::uint16_t>(mode_b_value & 0xffffu);
  if (variant == 0) {
    const auto token = static_cast<std::uint8_t>(mode_a & 0xffu);
    set_battle_terrain_overlay(x, y, token, 0x1a, mode_a != 0, mode_b != 0);
  } else if (variant == 1) {
    // 0x413EFB supplies token zero. Its fifth parameter controls camera
    // centering and is unrelated to the overlay token.
    restore_battle_terrain_overlay(x, y, 0, mode_a != 0);
  }
}

void StoryRuntime::apply_terrain_88(const Instruction& instruction) noexcept {
  const auto token_value = argument_word(instruction, 0x42);
  const auto action_value = argument_word(instruction, 0x43);
  const auto variant_value = argument_word(instruction, 0x44);
  const auto x_value = argument_word(instruction, kTagDword, 0);
  const auto y_value = argument_word(instruction, kTagDword, 1);
  const auto center_value = argument_word(instruction, 0x26, 0);
  const auto quiet_value = argument_word(instruction, 0x26, 1);
  if ((token_value & 0xffffu) == 0x8000u ||
      (action_value & 0xffffu) == 0x8000u ||
      (variant_value & 0xffffu) == 0x8000u ||
      x_value == 0x80000000u || y_value == 0x80000000u ||
      (center_value & 0xffffu) == 0x8000u ||
      (quiet_value & 0xffffu) == 0x8000u) {
    unsupported_opcode_ = 88;
    return;
  }

  const auto token = static_cast<std::uint8_t>(token_value & 0xffu);
  const auto x = static_cast<std::uint8_t>(x_value & 0xffu);
  const auto y = static_cast<std::uint8_t>(y_value & 0xffu);
  const auto center = (center_value & 0xffffu) != 0xffffu &&
                      (center_value & 0xffffu) != 0;
  if ((action_value & 0xffffu) == 0) {
    set_battle_terrain_overlay(
        x, y, token, static_cast<std::uint8_t>(variant_value & 0xffu),
        center, (quiet_value & 0xffffu) != 0xffffu &&
                    (quiet_value & 0xffffu) != 0);
  } else {
    restore_battle_terrain_overlay(x, y, token, center);
  }
}

void StoryRuntime::apply_scenario_presentation_78(
    const Instruction& instruction) noexcept {
  const auto mode_value = argument_word(instruction, 0x2c);
  const auto actor_value = argument_word(instruction, 0x02, 0);
  const auto parameter2 = argument_word(instruction, kTagDword, 0);
  const auto parameter3 = argument_word(instruction, kTagDword, 1);
  const auto parameter4 = argument_word(instruction, kTagDword, 2);
  const auto parameter5 = argument_word(instruction, kTagDword, 3);
  const auto direction_filter = argument_word(instruction, 0x03);
  const auto effect_kind = argument_word(instruction, 0x07);
  const auto value = argument_word(instruction, 0x02, 1);
  const auto parameter9 = argument_word(instruction, kTagDword, 4);
  const auto parameter10 = argument_word(instruction, kTagDword, 5);

  for (const auto raw : {parameter2, parameter3, parameter4, parameter5,
                         parameter9, parameter10}) {
    if (raw == 0x80000000u) {
      unsupported_opcode_ = 78;
      return;
    }
  }
  for (const auto raw : {mode_value, actor_value, direction_filter,
                         effect_kind, value}) {
    if ((raw & 0xffffu) == 0x8000u) {
      unsupported_opcode_ = 78;
      return;
    }
  }

  // 0x40B922 rejects the whole command outside native runtime mode three.
  if (scene_mode_ != 3) return;

  const auto mode = (mode_value & 0xffffu) == 0xffffu
                        ? std::uint16_t{0}
                        : static_cast<std::uint16_t>(mode_value & 0xffffu);
  if (mode == 0) {
    (void)link_scenario_unit_presentation(
        static_cast<std::uint16_t>(actor_value & 0xffffu),
        static_cast<std::uint8_t>(effect_kind & 0xffu),
        static_cast<std::uint16_t>(value & 0xffffu),
        static_cast<std::uint8_t>(parameter9 & 0xffu),
        static_cast<std::uint8_t>(parameter10 & 0xffu));
    return;
  }

  if (battle_width_ == 0 || battle_height_ == 0 ||
      battle_occupancy_.size() <
          static_cast<std::size_t>(battle_width_) * battle_height_) {
    return;
  }
  const auto left = static_cast<std::uint8_t>(parameter2 & 0xffu);
  const auto top = static_cast<std::uint8_t>(parameter3 & 0xffu);
  const auto right = std::min<std::uint16_t>(
      static_cast<std::uint8_t>(parameter4 & 0xffu), battle_width_ - 1);
  const auto bottom = std::min<std::uint16_t>(
      static_cast<std::uint8_t>(parameter5 & 0xffu), battle_height_ - 1);
  const auto selector = static_cast<std::uint8_t>(direction_filter & 0xffu);
  const auto presentation_mode = static_cast<std::uint8_t>(effect_kind & 0xffu);
  const auto presentation_parameter = static_cast<std::uint16_t>(value & 0xffffu);
  const auto parameter8 = static_cast<std::uint8_t>(parameter9 & 0xffu);
  const auto parameter9_byte = static_cast<std::uint8_t>(parameter10 & 0xffu);

  // 0x459E79 scans row-major. 0x435884 resolves the occupancy cell, 0x418C90
  // requires status two, and 0x43FC1A maps render classes above three to zero.
  for (std::uint16_t y = top; y <= bottom; ++y) {
    for (std::uint16_t x = left; x <= right; ++x) {
      const auto marker = battle_occupancy_[static_cast<std::size_t>(y) *
                                                battle_width_ +
                                            x];
      if (marker == 0xff || marker >= battle_actors_.size()) continue;
      const auto& actor = battle_actors_[marker];
      if (actor.bytes[0x0c] != 2) continue;
      const auto category = actor.bytes[5] < 4 ? actor.bytes[5] : std::uint8_t{0};
      const bool selected = selector < 4 ? selector == category
                            : selector == 4 ? category < 2
                            : selector == 5 ? category == 2 || category == 3
                                            : selector == 6;
      if (!selected) continue;
      const auto unit_id = static_cast<std::uint16_t>(actor.bytes[0]) |
                           (static_cast<std::uint16_t>(actor.bytes[1]) << 8);
      (void)link_scenario_unit_presentation(
          unit_id, presentation_mode, presentation_parameter,
          parameter8, parameter9_byte);
    }
  }
}

void StoryRuntime::execute_instruction(const Instruction& instruction) noexcept {
  switch (instruction.opcode) {
    case 0:
      complete_ = true;
      return;
    case 2:
      // 0x411FDC consumes the tag-5 branch label and returns success. A label
      // that is reached without entering the preceding opcode-1 arm is a no-op.
      return;
    case 10:
      for (std::size_t index = 0; index < 0x100; ++index) flags_[index] = 0;
      actors_.fill({});
      return;
    case 11: {
      const auto flag = argument_word(instruction, kTagDword);
      const auto enabled = argument_word(instruction, 0x27);
      if (flag < flags_.size()) {
        flags_[flag] = enabled == std::numeric_limits<std::uint32_t>::max() || enabled == 0
                           ? 0
                           : 1;
      }
      return;
    }
    case 12:
      // 0x4143A4 completes the current native control branch with status 8.
      script_status_ = 8;
      complete_ = true;
      reset_battle_interaction();
      return;
    case 15: {
      // 0x4158AF persists byte value into SVCMN.E5S when below three, tears
      // down the live effect presentation and requests native media mode 2.
      const auto value = argument_word(instruction, 0x12);
      if ((value & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      const auto mode = static_cast<std::uint8_t>(value & 0xffu);
      if ((value & 0xffffu) < 3u) {
        svcmn_e5s_[mode] = 1;
      }
      effects_.clear();
      story_map_effects_.fill({});
      story_map_effect_path_status_ = -1;
      ui_media_mode_ = 2;
      reset_battle_interaction();
      return;
    }
    case 16: {
      // 0x41590D -> 0x44F053 -> 0x44D427 installs the follow-up battle
      // session. 0x442613/0x44274C preserve friendly +0x0B ordering bytes;
      // 0x44DA7A then rewrites only the enemy side.
      std::array<std::uint8_t, 0x23> friendly_order{};
      struct PrincipalStats {
        std::uint16_t slot;
        std::uint16_t unit_id;
        std::uint32_t hp;
        std::uint32_t mp;
      };
      std::vector<PrincipalStats> principal_stats;
      principal_stats.reserve(4);
      for (std::size_t slot = 0; slot < friendly_order.size(); ++slot) {
        friendly_order[slot] = battle_actors_[slot].bytes[0x0b];
        const auto unit = static_cast<std::uint16_t>(
            battle_actors_[slot].unit_id & 0x0fffu);
        if (unit == 0 || unit == 3 || unit == 32 || unit == 33) {
          principal_stats.push_back({
              static_cast<std::uint16_t>(slot), unit,
              battle_actors_[slot].hp, battle_actors_[slot].mp});
        }
      }
      // 0x42C223 reseeds before every fresh battle session. The browser host
      // feeds its monotonic native clock through this seed sink.
      battle_attack_rng_state_ =
          update_ms_ % 0x7fffffffu;
      if (battle_attack_rng_state_ == 0) battle_attack_rng_state_ = 1;
      rebuild_battle_actors();
      for (std::size_t slot = 0; slot < friendly_order.size(); ++slot) {
        battle_actors_[slot].bytes[0x0b] = friendly_order[slot];
      }
      for (auto& actor : battle_actors_) {
        if (actor.status_class == 0) continue;
        // 0x44D427 clears the one-shot action marker and status mask before
        // the new battle session is handed to the AI/player controllers.
        actor.bytes[0x0d] &= static_cast<std::uint8_t>(~0x80u);
        actor.bytes[0x1e] &= static_cast<std::uint8_t>(~0x1eu);
        actor.flags = actor.bytes[0x0d];
        actor.status_flags = actor.bytes[0x1e];
      }
      for (const auto& saved : principal_stats) {
        auto& actor = battle_actors_[saved.slot];
        if (actor.status_class == 0 ||
            static_cast<std::uint16_t>(actor.unit_id & 0x0fffu) != saved.unit_id) {
          continue;
        }
        actor.hp = saved.hp;
        actor.mp = saved.mp;
        for (std::size_t index = 0; index < 4; ++index) {
          actor.bytes[0x10 + index] =
              static_cast<std::uint8_t>(saved.hp >> (index * 8));
          actor.bytes[0x14 + index] =
              static_cast<std::uint8_t>(saved.mp >> (index * 8));
        }
      }
      const auto enemy_order = battle_ai_action_order(false);
      for (std::size_t slot = 0x23; slot < battle_actors_.size(); ++slot) {
        battle_actors_[slot].bytes[0x0b] = 0xff;
      }
      for (std::size_t rank = 0; rank < enemy_order.size(); ++rank) {
        battle_actors_[enemy_order[rank]].bytes[0x0b] =
            static_cast<std::uint8_t>(rank);
      }
      battle_outcome_ = 0;
      battle_outcome_resolved_ = false;
      battle_state_byte_ = 0;
      battle_weather_animation_active_ = false;
      battle_weather_transition_entry_ = -1;
      battle_weather_frame_ = 0;
      battle_weather_next_tick_ms_ = 0;
      script_status_ = 16;
      complete_ = true;
      ++battle_session_transition_serial_;
      if (battle_session_transition_serial_ <= 0) {
        battle_session_transition_serial_ = 1;
      }
      reset_battle_interaction();
      return;
    }
    case 17: {
      // 0x415C67 clears all 0x80 records in the native 0x49CF68 effect
      // table, writes common byte +7 and completes the branch with status 9.
      const auto value = argument_word(instruction, 0x37);
      if ((value & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      effects_.clear();
      story_map_effects_.fill({});
      story_map_effect_path_status_ = -1;
      scenario_config_[0x04] = static_cast<std::uint8_t>(value & 0xffu);
      script_status_ = 9;
      complete_ = true;
      reset_battle_interaction();
      return;
    }
    case 18:
      begin_choice(instruction);
      return;
    case 20: {
      const auto* text = argument_string(instruction);
      if (text != nullptr) begin_dialogue(*text);
      return;
    }
    case 21: {
      // 0x413911 reads two character ids and a text buffer. Outside battle it
      // succeeds without presenting anything. 0x459777 selects the first live
      // status-class-2 actor, otherwise the second id, centers that actor, and
      // presents the battle message with the selected character record.
      const auto first_unit = argument_word(instruction, 0x02, 0);
      const auto second_unit = argument_word(instruction, 0x02, 1);
      const auto* text = argument_string(instruction);
      if ((first_unit & 0xffffu) == 0x8000u ||
          (second_unit & 0xffffu) == 0x8000u || text == nullptr) {
        unsupported_opcode_ = 21;
        return;
      }
      if (scene_mode_ != 3 || (second_unit & 0xffffu) == 0xffffu) return;
      begin_battle_message(
          *text, static_cast<std::uint16_t>(first_unit & 0xffffu),
          static_cast<std::uint16_t>(second_unit & 0xffffu));
      return;
    }
    case 22: {
      // 0x413A5A is the fixed-position narrative message path. It copies the
      // tag-5 text and calls 0x42D5F1 with speaker 0xFFFF and message style
      // 0x20 instead of resolving a character portrait.
      const auto* text = argument_string(instruction);
      if (text != nullptr) begin_dialogue(*text);
      return;
    }
    case 23: {
      // 0x413AB4 -> 0x40BB78 -> 0x476612 writes the right story header surface
      // (0x13). 0x4179A5 first normalises the native two-byte text buffer.
      const auto* text = argument_string(instruction);
      if (text != nullptr) {
        story_header_location_ = copy_legacy_story_header_text(*text);
        story_header_location_set_ = true;
      }
      return;
    }
    case 24: {
      // 0x413B07 -> 0x40BB48 -> 0x47650F writes the left story header surface
      // (0x12) directly and does not run the 0x4179A5 normalisation pass.
      const auto* text = argument_string(instruction);
      if (text != nullptr) {
        story_header_title_ = *text;
        story_header_title_set_ = true;
      }
      return;
    }
    case 25: {
      const auto* text = argument_string(instruction);
      if (text != nullptr) scenario_text_ = *text;
      return;
    }
    case 27: {
      // 0x413C56 writes the battle actor visibility dword at +0x20. Actor
      // lookup is active only in runtime mode three and uses the low twelve
      // bits of the character identity, matching 0x477ADC.
      const auto unit = argument_word(instruction, 0x02);
      const auto visible = argument_word(instruction, 0x27);
      if ((unit & 0xffffu) == 0x8000u ||
          (visible & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      if (scene_mode_ != 3) return;
      const auto identity = static_cast<std::uint16_t>(unit & 0x0fffu);
      const std::uint32_t state = (visible & 0xffffu) != 0 ? 1u : 0u;
      for (auto& actor : battle_actors_) {
        if (actor.status_class == 0 ||
            static_cast<std::uint16_t>(actor.unit_id & 0x0fffu) != identity) {
          continue;
        }
        for (std::size_t index = 0; index < 4; ++index) {
          actor.bytes[0x20 + index] =
              static_cast<std::uint8_t>(state >> (index * 8));
        }
        if (battle_hover_slot_ == actor.slot && state == 0) {
          battle_hover_slot_ = -1;
        }
        return;
      }
      return;
    }
    case 31: {
      // 0x414257 reads two tag-4 dwords and forwards their low bytes to the
      // 0x45503F camera focus routine.
      const auto x = argument_word(instruction, 0x04, 0);
      const auto y = argument_word(instruction, 0x04, 1);
      if (x == 0x80000000u || y == 0x80000000u) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      const auto steps = battle_camera_path(
          static_cast<std::int32_t>(x & 0xffu),
          static_cast<std::int32_t>(y & 0xffu), true);
      if (!steps.empty()) {
        battle_camera_x_ = steps.back().x;
        battle_camera_y_ = steps.back().y;
      }
      return;
    }
    case 26: {
      // 0x413C0E is a no-op outside runtime mode 3. In battle it calls
      // 0x44BD27, whose line and turn-limit presentation blocks the EEX queue.
      if (scene_mode_ != 3) return;
      begin_battle_condition_26(instruction);
      return;
    }
    case 33:
      apply_terrain_33(instruction);
      return;
    case 32: {
      // 0x416FD8 updates the portrait flags byte in common record +0x11.
      // 0xFF clears the expression and identity-1 bit while preserving the
      // chapter/identity bits; every other value replaces the low nibble.
      const auto raw = argument_word(instruction, 0x4a);
      if ((raw & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = 32;
        return;
      }
      const auto value = static_cast<std::uint8_t>(raw & 0xffu);
      story_portrait_flags_ =
          value == 0xffu ? static_cast<std::uint8_t>(story_portrait_flags_ & 0xe0u)
                         : static_cast<std::uint8_t>(
                               (story_portrait_flags_ & 0xf0u) | value);
      return;
    }
    case 34: {
      // 0x4121ED writes the UI parameter and calls 0x42F754. The recovered
      // handler tears down the active effect presentation and requests one of
      // the four native AVI modes; script execution stays blocked until the
      // host reports decoder completion.
      const auto mode = argument_word(instruction, 0x1b);
      if ((mode & 0xffffu) == 0x8000u || (mode & 0xffffu) >= 4) {
        unsupported_opcode_ = 34;
        return;
      }
      ui_media_mode_ = static_cast<std::int32_t>(mode & 0xffffu);
      reset_battle_interaction();
      return;
    }
    case 40: {
      // 0x414361 writes an independent scenario-object dword at +0x203C.
      const auto value = argument_word(instruction, 0x36);
      if ((value & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      scenario_runtime_option_203c_ = value & 0xffffu;
      return;
    }
    case 61:
      apply_item_grant_61(instruction);
      return;
    case 86: {
      // 0x414F03 writes config byte +0x11 through 0x418D40.
      const auto value = argument_word(instruction, 0x47);
      if ((value & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = 86;
        return;
      }
      scenario_config_[0x11] = static_cast<std::uint8_t>(value & 0xffu);
      return;
    }
    case 87: {
      // 0x414EC4 writes config byte +0x04 through 0x418D20.
      const auto value = argument_word(instruction, 0x22);
      if ((value & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = 87;
        return;
      }
      scenario_config_[0x04] = static_cast<std::uint8_t>(value & 0xffu);
      return;
    }
    case 103: {
      // 0x413B3D stores max((index & 0xff) - 1, 0) in the common chapter
      // phase byte and passes the title to 0x40B940. That banner renders a
      // 64-pixel centred label for 0x14 native ticks, then the supplied title
      // for 0x28 ticks before script execution resumes.
      const auto phase_argument = argument_word(instruction, kTagDword);
      const auto* text = argument_string(instruction);
      if ((phase_argument & 0xffffu) == 0x8000u || text == nullptr) {
        unsupported_opcode_ = 103;
        return;
      }
      chapter_phase_ = static_cast<std::int32_t>(
          std::max<std::uint32_t>(1, phase_argument & 0xffu) - 1u);
      if (chapter_phase_ >= 5) return;
      chapter_banner_style_ = chapter_phase_;
      chapter_banner_text_ = *text;
      chapter_banner_phase_ = 0;
      chapter_banner_deadline_ms_ =
          update_ms_ + kChapterLabelTicks * kNativeTickMs;
      reset_battle_interaction();
      return;
    }
    case 39: {
      const auto mode = argument_word(instruction, 0x2d);
      const auto raw = argument_word(instruction, 0x1c);
      scene_mode_ = mode == std::numeric_limits<std::uint32_t>::max()
                        ? 0
                        : static_cast<std::int32_t>(mode);
      // 0x413D13 normalizes the selected map's 0xFFFF sentinel to zero.
      // Missing parameters use UINT32_MAX; both forms select map resource 0.
      pmap_resource_ =
          raw == std::numeric_limits<std::uint32_t>::max() || (raw & 0xffffu) == 0xffffu
              ? 0
              : static_cast<std::int32_t>(raw);
      if (scene_mode_ == 1) {
        map_resource_ = pmap_resource_ + 0x72;
      } else if (scene_mode_ == 2) {
        map_resource_ = pmap_resource_ + 0x28;
      } else {
        map_resource_ = pmap_resource_;
      }
      palette_resource_ = map_resource_;
      scene_ready_ = true;
      if (scene_mode_ == 3) {
        rebuild_battle_actors();
        // 0x44ED93 runs the friendly status/damage prelude and then 0x43CDDD
        // over slots 0..0x22 before 0x44E0D9 returns control to the player.
        for (std::int32_t slot = 0; slot < 0x23; ++slot) {
          (void)settle_battle_actor_stats(slot);
        }
        initialize_battle_camera();
      }
      return;
    }
    case 41: {
      // 0x417143 reads unit, x and y, rejects the 0x8000 sentinel, and creates
      // a record in DAT_004B2B98 through 0x4331BE. The stored y includes the
      // native portrait's +0x28 origin offset.
      const auto unit = argument_word(instruction, 0x02);
      const auto x = argument_word(instruction, kTagDword, 0);
      const auto y = argument_word(instruction, kTagDword, 1);
      if ((unit & 0xffffu) == 0x8000u || (x & 0xffffu) == 0x8000u ||
          (y & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = 41;
        return;
      }
      if ((unit & 0xffffu) < 0x200u) {
        create_story_portrait_actor(static_cast<std::uint16_t>(unit & 0xffffu),
                                    static_cast<std::int32_t>(x & 0xffffu),
                                    static_cast<std::int32_t>(y & 0xffffu));
      }
      return;
    }
    case 42: {
      // 0x4171FF starts the blocking 0x432AF4 portrait movement. The table
      // record uses destination y + 0x28, and one four-pixel-bounded path step
      // is presented on each native tick.
      const auto unit = argument_word(instruction, 0x02);
      const auto x = argument_word(instruction, kTagDword, 0);
      const auto y = argument_word(instruction, kTagDword, 1);
      if ((unit & 0xffffu) == 0x8000u || (x & 0xffffu) == 0x8000u ||
          (y & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = 42;
        return;
      }
      if ((unit & 0xffffu) < 0x200u) {
        move_story_portrait_actor(static_cast<std::uint16_t>(unit & 0xffffu),
                                  static_cast<std::int32_t>(x & 0xffffu),
                                  static_cast<std::int32_t>(y & 0xffffu));
      }
      return;
    }
    case 43: {
      // 0x4172BB resolves opcode 43 through 0x433070. The portrait record is
      // dissolved over exactly sixteen native ticks before it is cleared.
      const auto unit = argument_word(instruction, 0x02);
      if ((unit & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = 43;
        return;
      }
      if ((unit & 0xffffu) < 0x200u) {
        begin_story_portrait_dismissal(
            static_cast<std::uint16_t>(unit & 0xffffu));
      }
      return;
    }
    case 44:
      apply_story_text_44(instruction);
      return;
    case 48: {
      const auto unit = argument_word(instruction, 0x02);
      const auto x = argument_word(instruction, 0x04, 0);
      const auto y = argument_word(instruction, 0x04, 1);
      const auto direction = argument_word(instruction, 0x2b);
      const auto subtype = argument_word(instruction, 0x0d);
      if ((unit & 0xffffu) == 0x8000u || x == 0x80000000u ||
          y == 0x80000000u || (direction & 0xffffu) == 0x8000u ||
          (subtype & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = 48;
        return;
      }
      if (scene_mode_ != 3) {
        (void)spawn_story_map_effect(
            static_cast<std::uint16_t>(unit & 0xffffu),
            static_cast<std::uint16_t>(x & 0xffffu),
            static_cast<std::uint16_t>(y & 0xffffu),
            static_cast<std::uint8_t>(direction & 3u),
            static_cast<std::uint8_t>(subtype & 0xffffu));
        return;
      }
      Instruction appearance;
      appearance.opcode = 78;
      appearance.arguments = {{0x40, 0}, {0x02, unit & 0xffffu}};
      (void)apply_scripted_actor_appearance(appearance);
      return;
    }
    case 49:
      apply_effect_49(instruction);
      return;
    case 50: {
      const auto unit = argument_word(instruction, 0x02);
      const auto x = argument_word(instruction, 0x04, 1);
      const auto y = argument_word(instruction, 0x04, 2);
      const auto direction = argument_word(instruction, 0x2b);
      if ((unit & 0xffffu) == 0x8000u || x == 0x80000000u ||
          y == 0x80000000u || (direction & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = 50;
        return;
      }
      if (scene_mode_ != 3) {
        // 0x4132D4 forwards (value2 | 0x1000, value4b, value4a,
        // value2b) to 0x429159 when 0x40B922 is false.
        const auto identity =
            static_cast<std::uint16_t>((unit | 0x1000u) & 0xffffu);
        const auto started = begin_story_map_effect_motion(
            identity,
            static_cast<std::int32_t>(x & 0xffffu),
            static_cast<std::int32_t>(y & 0xffffu),
            static_cast<std::uint16_t>(direction & 0xffffu));
        // 0x4132D4 returns status 1 when the following opcode is another
        // 0x50. Consecutive targets therefore launch together. The final
        // target returns status 2 and blocks until that object's path ends.
        if (started && following_opcode_ != 50) {
          story_effect_wait_identity_ = identity;
        }
        return;
      }
      (void)apply_scripted_actor_move_50(instruction);
      return;
    }
    case 58: {
      const auto mode = argument_word(instruction, 0x28);
      const auto subtype = argument_word(instruction, 0x34);
      const auto value = argument_word(instruction, kTagDword);
      if (value == std::numeric_limits<std::uint32_t>::max()) return;
      if (mode == 0) {
        gauge_ = static_cast<std::int32_t>(value);
      } else if (mode == 2 && subtype == 1) {
        gauge_ += static_cast<std::int32_t>(value);
      } else if (mode == 2 && subtype == 0) {
        gauge_ = static_cast<std::int32_t>(value);
      }
      gauge_ = std::max(0, std::min(100, gauge_));
      return;
    }
    case 84: {
      // 0x415771 -> 0x44CC03 scans the complete actor table and retires only
      // living rows whose HP dword at +0x10 is zero. 0x441744(actor,0,0)'s
      // persistent-state tail is represented by retire_battle_actor.
      if (scene_mode_ != 3) return;
      for (std::size_t slot = 0; slot < battle_actors_.size(); ++slot) {
        const auto& actor = battle_actors_[slot];
        if (actor.status_class != 2 || actor.hp != 0) continue;
        retire_battle_actor(static_cast<std::int32_t>(slot));
      }
      return;
    }
    case 51: {
      const auto unit = static_cast<std::uint16_t>(argument_word(instruction, 0x02));
      const auto direction = static_cast<std::uint16_t>(argument_word(instruction, 0x2b));
      for (auto& actor : actors_) {
        if (actor.active && actor.unit_id == unit) {
          actor.direction = direction;
          project_actor(&actor);
          return;
        }
      }
      return;
    }
    case 53: {
      // 0x4135DE writes character record +0x02 after validating both native
      // word parameters. The byte is state-only and does not refresh an actor.
      const auto unit_value = argument_word(instruction, 0x02);
      const auto value = argument_word(instruction, 0x13);
      if ((unit_value & 0xffffu) == 0x8000u ||
          (value & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      apply_character_byte_53(
          static_cast<std::uint16_t>(unit_value & 0xffffu),
          static_cast<std::uint8_t>(value & 0xffu));
      return;
    }
    case 56: {
      // 0x412006: unit, character attribute, mutation operation and value.
      const auto unit_value = argument_word(instruction, 0x02);
      const auto attribute_value = argument_word(instruction, 0x23);
      const auto operation_value = argument_word(instruction, 0x34);
      const auto value = argument_word(instruction, 0x04);
      if ((unit_value & 0xffffu) == 0x8000u ||
          (attribute_value & 0xffffu) == 0x8000u ||
          (operation_value & 0xffffu) == 0x8000u ||
          value == 0x80000000u) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      apply_character_stat_56(
          static_cast<std::uint16_t>(unit_value & 0xffffu),
          static_cast<std::uint8_t>(attribute_value & 0xffu),
          static_cast<std::uint8_t>(operation_value & 0xffu), value);
      return;
    }
    case 57: {
      // 0x414B62 resolves 0x400..0x402 to the current live unit in runtime
      // mode three, then invokes 0x4073B8 with the amount's low byte.
      const auto unit_value = argument_word(instruction, 0x02);
      const auto amount_value = argument_word(instruction, 0x04);
      if ((unit_value & 0xffffu) == 0x8000u ||
          amount_value == 0x80000000u) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      auto unit_id = static_cast<std::uint16_t>(unit_value & 0xffffu);
      if (scene_mode_ == 3 && unit_id > 0x3ffu && unit_id < 0x403u) {
        unit_id = resolve_current_battle_unit(unit_id);
      }
      if (unit_id >= characters_.size()) return;
      apply_level_growth_57(unit_id,
                            static_cast<std::uint8_t>(amount_value & 0xffu));
      return;
    }
    case 82: {
      // 0x414D15 writes character +0x2B, clears equipment invalid for the new
      // class, refreshes the matching actor resource and final unit view.
      const auto unit_value = argument_word(instruction, 0x02);
      const auto class_value = argument_word(instruction, 0x03);
      if ((unit_value & 0xffffu) == 0x8000u ||
          (class_value & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      auto unit_id = static_cast<std::uint16_t>(unit_value & 0xffffu);
      if (scene_mode_ == 3 && unit_id > 0x3ffu && unit_id < 0x403u) {
        unit_id = resolve_current_battle_unit(unit_id);
      }
      if (unit_id >= characters_.size()) return;
      apply_character_class_82(unit_id,
                               static_cast<std::uint8_t>(class_value & 0xffu));
      return;
    }
    case 6:
      apply_party_setup_6(instruction);
      return;
    case 9:
      // 0x415B0F routes opcode 9 through 0x42C522, which pumps the scene
      // until all active map-effect paths have released.
      if (has_story_map_effect_motion()) story_effect_wait_all_ = true;
      return;
    case 8:
    case 14:
      // 0x415890 -> 0x455FFD(3) writes battle-state byte +1 when the live
      // runtime mode is 3. It has no thresholds or story-body side effects.
      if (scene_mode_ == 3) battle_state_byte_ = 3;
      return;
    case 28:
      // 0x413EBD dispatches through 0x428B11 in runtime mode two, then enters
      // the ten-step 0x41E405 palette fade from black to the selected scene.
      begin_story_palette_fade(true);
      return;
    case 29:
      // 0x413EE2 calls 0x41E5C2, which stops the timer and runs 0x41E231(1),
      // the native palette fade from the current scene to black.
      begin_story_palette_fade(false);
      return;
    case 30:
      // 0x413EF1 returns interpreter status two. The native interpreter
      // resumes on its next scheduler dispatch, without a fixed 20 ms delay.
      story_tick_wait_active_ = true;
      return;
    case 52: {
      // 0x413567 -> 0x428B87. The wrapper validates the unit and subtype, then
      // resets the existing native map object selected by unit | 0x1000. It
      // leaves the object's map position untouched, clears its animation
      // counter, and optionally replaces its 0x48B920 resource subtype. A
      // missing identity is a successful no-op because the wrapper discards
      // 0x428B87's 0xffff failure result.
      const auto unit = argument_word(instruction, 0x02);
      const auto subtype = argument_word(instruction, 0x0d);
      if ((unit & 0xffffu) == 0x8000u ||
          (subtype & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      const auto identity = static_cast<std::uint16_t>(unit | 0x1000u);
      for (auto& effect : story_map_effects_) {
        if (!effect.active || effect.identity != identity) continue;
        effect.animation_index = 0;
        effect.moving = false;
        effect.path.clear();
        effect.path_offset = 0;
        effect.next_tick_ms = 0;
        if ((subtype & 0xffffu) != 0xffffu) {
          effect.subtype = static_cast<std::uint8_t>(subtype & 0xffu);
        }
        effect.frame = story_effect_sequence_frame(effect.subtype, 0);
        return;
      }
      return;
    }
    case 59: {
      // 0x4148FE -> 0x40C28C. Mode 0xff/0xffff removes an active character;
      // mode zero joins an absent character at an average-party-relative
      // level. Any other mode is a successful no-op.
      const auto unit_value = argument_word(instruction, 0x02);
      const auto mode = argument_word(instruction, 0x0e);
      const auto level = argument_word(instruction, 0x3e);
      if ((unit_value & 0xffffu) == 0x8000u ||
          (mode & 0xffffu) == 0x8000u ||
          (level & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      const auto unit_id = static_cast<std::uint16_t>(unit_value & 0xffffu);
      if (unit_id == 0xffffu || unit_id >= characters_.size()) return;
      // 0x4148FE skips 0x40C28C while 0x40B922 reports the live battle mode.
      // The instruction still succeeds, but neither removal nor joining mutates
      // the roster during a battlefield EEX body.
      if (scene_mode_ == 3) return;
      apply_character_roster_59(
          unit_id, static_cast<std::uint16_t>(mode & 0xffffu),
          static_cast<std::uint16_t>(level & 0xffffu));
      return;
    }
    case 62: {
      // 0x416319 replaces up to three equipment slots. Zero/0xffff means
      // "leave the slot alone", one clears it, and any other value selects an
      // item through the native per-slot catalog offsets. In battle mode the
      // native path first finds the live actor with this identity.
      const auto unit_value = argument_word(instruction, 0x02);
      const auto item0 = argument_word(instruction, 0x3b);
      const auto level0 = argument_word(instruction, 0x49, 0);
      const auto item1 = argument_word(instruction, 0x3c);
      const auto level1 = argument_word(instruction, 0x49, 1);
      const auto item2 = argument_word(instruction, 0x3d);
      if ((unit_value & 0xffffu) == 0x8000u ||
          (item0 & 0xffffu) == 0x8000u ||
          (level0 & 0xffffu) == 0x8000u ||
          (item1 & 0xffffu) == 0x8000u ||
          (level1 & 0xffffu) == 0x8000u ||
          (item2 & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      const auto unit_id = static_cast<std::uint16_t>(unit_value & 0xffffu);
      if (unit_id == 0xffffu || unit_id > 0x1ffu) return;
      if (scene_mode_ == 3 && find_battle_actor_slot_by_unit_id(unit_id) < 0) {
        return;
      }
      const auto apply = [this, unit_id](std::uint8_t slot,
                                         std::uint32_t item,
                                         std::uint32_t level) noexcept {
        const auto normalized_item =
            (item & 0xffffu) == 0xffffu ? 0u : (item & 0xffffu);
        if (normalized_item != 0) {
          apply_character_equipment_62(
              unit_id, slot, normalized_item,
              static_cast<std::uint8_t>(level & 0xffu));
        }
      };
      apply(0, item0, level0);
      apply(1, item1, level1);
      apply(2, item2, 0xff);
      return;
    }
    case 47:
      // 0x413652 -> 0x426BD5. Every one of the 128 native 0x40-byte effect
      // records clears its status word at +0x28, its path word at +0x2e and
      // its surface pointer at +0x10. The reconstructed record fields are the
      // story effect list and fixed 0x80-entry map-effect bank.
      effects_.clear();
      story_map_effects_.fill({});
      story_map_effect_path_status_ = -1;
      story_effect_wait_identity_ = 0xffff;
      story_effect_wait_all_ = false;
      return;
    case 35: {
      // 0x4157B4 -> 0x474A07. Native sound files are SE00.WAV for ids 0..42,
      // SE_M_00.WAV for 100..136 and SE_E_00.WAV for 200..208. Mode zero asks
      // sndPlaySoundA for SND_LOOP, mode one is a single asynchronous play, and
      // 0xff stops the shared no-CD sound object before the id is retained.
      const auto id = argument_word(instruction, 0x1e);
      const auto mode = argument_word(instruction, 0x04);
      if ((id & 0xffffu) == 0x8000u || mode == 0x80000000u) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      StoryAudioEvent event;
      if ((mode & 0xffffu) == 0xffu) {
        event.type = StoryAudioEventType::stop_sound;
      } else {
        event.type = StoryAudioEventType::play_sound;
        event.id = static_cast<std::int32_t>(id & 0xffffu);
        event.loop = (mode & 0xffffu) == 0;
      }
      audio_events_.push_back(event);
      return;
    }
    case 36: {
      // 0x41581C -> 0x4745FE. The script value is the logical music selector;
      // 0xff stops CD audio and other values play CD track selector + 2.
      const auto selector = argument_word(instruction, 0x09);
      if ((selector & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      StoryAudioEvent event;
      if ((selector & 0xffffu) == 0xffu) {
        event.type = StoryAudioEventType::stop_music;
      } else {
        event.type = StoryAudioEventType::play_music;
        event.id = static_cast<std::int32_t>(selector & 0xffffu) + 2;
        event.loop = true;
      }
      audio_events_.push_back(event);
      return;
    }
    case 13:
      // 0x4143AE writes the common terminator and returns status 7. The queue
      // owner consumes that status after the current EEX body is exhausted.
      script_status_ = 7;
      complete_ = true;
      reset_battle_interaction();
      return;
    case 68: {
      // 0x412230: clear all 0x100 script flags and reset actor/setup rows,
      // then seed the leading scenario records with the 0x48B350 identity list.
      for (std::size_t index = 0; index < 0x100; ++index) flags_[index] = 0;
      actors_.fill({});
      for (auto& record : scenario_records_) {
        write_setup_u32(&record, 0, 0xffff);
        write_setup_u32(&record, 8, 0);
      }
      for (std::size_t index = 0; index < scenario_records_.size(); ++index) {
        const auto identity = party_identities_[std::min(index, party_identities_.size() - 1)];
        if (identity == 0xffff) break;
        write_setup_u32(&scenario_records_[index], 0, identity);
      }
      return;
    }
    case 69:
      apply_pre_battle_setup(instruction);
      return;
    case 70:
      apply_scenario_records_70(instruction);
      return;
    case 71:
      apply_scenario_records_71(instruction);
      return;
    case 72:
      apply_actor_setup_72(instruction);
      return;
    case 74:
      apply_party_selection_74(instruction);
      return;
    case 75:
      apply_map_object_75(instruction);
      return;
    case 76:
      (void)apply_scripted_actor_appearance(instruction);
      return;
    case 77:
      apply_effect_77(instruction);
      return;
    case 78:
      apply_scenario_presentation_78(instruction);
      return;
    case 81:
      heal_all_script_actors();
      return;
    case 80:
      apply_actor_action_80(instruction);
      return;
    case 73:
      // 0x415795 requests native battle state 2 before the terminating opcode.
      // The outcome owner already selected and queued the authored branch.
      if (scene_mode_ == 3) battle_state_byte_ = 2;
      reset_battle_interaction();
      return;
    case 89:
      apply_victory_reward(instruction);
      return;
    case 90:
      // 0x416C97 -> 0x44BAC2. The native function draws the battlefield
      // opening strips, renders the captured 0x48E1C8 text, waits twenty
      // 50 ms ticks, then restores the viewport before the script queue moves.
      battle_opening_active_ = true;
      battle_opening_started_ms_ = update_ms_;
      reset_battle_interaction();
      return;
    case 91: {
      // 0x416CBB stores the four rectangle coordinates in common bytes
      // +0x0C..+0x0F, then 0x45A0CE alternates a 0x28 checker overlay across
      // that tile rectangle for three 10+10 tick passes.
      const auto x0_value = argument_word(instruction, kTagDword, 0);
      const auto y0_value = argument_word(instruction, kTagDword, 1);
      const auto x1_value = argument_word(instruction, kTagDword, 2);
      const auto y1_value = argument_word(instruction, kTagDword, 3);
      const auto parameter_value = argument_word(instruction, 38);
      if (x0_value == 0x80000000u || y0_value == 0x80000000u ||
          x1_value == 0x80000000u || y1_value == 0x80000000u ||
          (parameter_value & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = 91;
        return;
      }
      if (scene_mode_ != 3) return;
      const auto byte_value = [](std::uint32_t value) {
        return static_cast<std::uint8_t>(value & 0xffu);
      };
      const auto parameter =
          (parameter_value & 0xffffu) == 0xffffu
              ? std::uint32_t{0}
              : (parameter_value & 0xffffu);
      scenario_config_[0x0c] = byte_value(x0_value);
      scenario_config_[0x0d] = byte_value(y0_value);
      scenario_config_[0x0e] = byte_value(x1_value);
      scenario_config_[0x0f] = byte_value(y1_value);
      scenario_config_[0x08] = parameter == 0 ? 1 : 0;
      begin_script_battle_rectangle_flash(
          byte_value(x0_value), byte_value(y0_value),
          byte_value(x1_value), byte_value(y1_value));
      return;
    }
    case 92: {
      // 0x416E17 only acts in the live battle runtime. It rejects the
      // parameter sentinel, resolves the first status-class-2 actor with this
      // unit id, centers it, then alternates its actor cell three times.
      const auto unit_id = argument_word(instruction, 0x02);
      if (unit_id == 0x8000) {
        unsupported_opcode_ = instruction.opcode;
      } else if (unit_id != 0xffff && unit_id < 0x200) {
        (void)begin_script_actor_flash(unit_id);
      }
      return;
    }
    case 95:
      // 0x4175E8 tears the duel controller down through 0x4498E0. Its final
      // palette restoration contributes a thirty-tick hold.
      if (duel_.active) {
        duel_.closing = true;
        duel_.waiting = true;
        duel_.next_tick_ms = update_ms_ + kDuelCloseTicks * kNativeClockTickMs;
      }
      return;
    case 96: {
      // 0x4175FC -> 0x449480: sixteen frame blends plus five base ticks run
      // before the pane text itself is paced through 0x4431AF.
      if (!duel_.active) return;
      const auto pane_value = argument_word(instruction, 38);
      const auto* source = argument_string(instruction);
      if ((pane_value & 0xffffu) == 0x8000u || source == nullptr) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      const auto pane = static_cast<std::size_t>((pane_value & 0xffffu) & 1u);
      duel_.text[pane] = copy_legacy_story_header_text(*source);
      duel_.text_started_ms[pane] = update_ms_;
      duel_.text_delay_ms[pane] = static_cast<std::uint16_t>(
          kDuelTextTerrainTicks * kNativeClockTickMs);
      duel_.text_speed[pane] = static_cast<std::uint8_t>(scenario_config_[0x10]);
      duel_.text_ticks[pane] = duel_text_tick_count(
          duel_.text[pane], duel_.text_speed[pane]);
      duel_.selected = static_cast<std::int32_t>(pane);
      duel_.waiting = true;
      duel_.next_tick_ms = update_ms_ +
          duel_.text_delay_ms[pane] +
          duel_.text_ticks[pane] * kNativeClockTickMs;
      return;
    }
    case 99: {
      // 0x417701 calls 0x4431AF directly. There is no terrain transition, but
      // the same character, punctuation and paragraph waits still block the
      // script until the complete pane has been presented.
      if (!duel_.active) return;
      const auto pane_value = argument_word(instruction, 38);
      const auto mode_value = argument_word(instruction, 38, 1);
      const auto* source = argument_string(instruction);
      if ((pane_value & 0xffffu) == 0x8000u ||
          (mode_value & 0xffffu) == 0x8000u || source == nullptr) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      const auto pane = static_cast<std::size_t>((pane_value & 0xffffu) & 1u);
      duel_.text[pane] = copy_legacy_story_header_text(*source);
      duel_.text_started_ms[pane] = update_ms_;
      duel_.text_delay_ms[pane] = 0;
      const auto speed = (mode_value & 0xffffu) == 0
                             ? std::uint8_t{3}
                             : static_cast<std::uint8_t>(scenario_config_[0x10]);
      duel_.text_speed[pane] = speed;
      duel_.text_ticks[pane] = duel_text_tick_count(
          duel_.text[pane], speed);
      duel_.selected = static_cast<std::int32_t>(pane);
      if (duel_.text_ticks[pane] != 0) {
        duel_.waiting = true;
        duel_.next_tick_ms = update_ms_ +
            duel_.text_ticks[pane] * kNativeClockTickMs;
      }
      return;
    }
    case 97:
      // 0x4176A8 -> 0x448FF5 redraws both sides and runs 20+20+10 ticks before
      // the next script command is sampled.
      if (duel_.active) {
        duel_.waiting = true;
        duel_.next_tick_ms = update_ms_ + kDuelFlushTicks * kNativeClockTickMs;
      }
      return;
    case 98: {
      const auto pane_value = argument_word(instruction, 38);
      if ((pane_value & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      if (duel_.active) duel_.selected = static_cast<std::int32_t>(pane_value & 1u);
      return;
    }
    case 100: {
      const auto pane_value = argument_word(instruction, 38);
      const auto mode_value = argument_word(instruction, 76);
      if ((pane_value & 0xffffu) == 0x8000u ||
          (mode_value & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      if (duel_.active) duel_.steps[(pane_value & 0xffffu) & 1u] = mode_value & 0xffu;
      return;
    }
    case 101: {
      const auto pane_value = argument_word(instruction, 38);
      const auto pose_value = argument_word(instruction, 77);
      const auto mode_value = argument_word(instruction, 38, 1);
      if ((pane_value & 0xffffu) == 0x8000u ||
          (pose_value & 0xffffu) == 0x8000u ||
          (mode_value & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      if (duel_.active) duel_.poses[(pane_value & 0xffffu) & 1u] = pose_value & 0xffu;
      return;
    }
    case 102: {
      const auto pane_value = argument_word(instruction, 38);
      const auto control_value = argument_word(instruction, 78);
      const auto mode_value = argument_word(instruction, 38, 1);
      if ((pane_value & 0xffffu) == 0x8000u ||
          (control_value & 0xffffu) == 0x8000u ||
          (mode_value & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      if (duel_.active) duel_.controls[(pane_value & 0xffffu) & 1u] = control_value & 0xffu;
      return;
    }
    case 104: {
      // 0x417535 resolves two tag-2 character identities. 0x44999F then
      // chooses their ordering and opens DAT_004B3C80 through 0x4495F8.
      const auto first = argument_word(instruction, 2, 0);
      const auto second = argument_word(instruction, 2, 1);
      if ((first & 0xffffu) == 0x8000u || (second & 0xffffu) == 0x8000u) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      if ((first & 0xffffu) < 0x200u && (second & 0xffffu) < 0x200u &&
          (first & 0xffffu) != (second & 0xffffu)) {
        (void)begin_duel(static_cast<std::uint16_t>(first & 0xffffu),
                         static_cast<std::uint16_t>(second & 0xffffu));
      }
      return;
    }
    case 105: {
      // 0x413A05 normalizes the tag-5 string through 0x4179A5, then calls
      // 0x42F699(2). Mode 2 is the centred 0x42F433 notice panel: one
      // 0x30-pixel-high tiled surface whose width is derived from the native
      // half-byte character count, followed by a ten-tick wait.
      const auto* source = argument_string(instruction);
      if (source == nullptr) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      battle_notice_text_ = copy_legacy_story_header_text(*source);
      battle_notice_active_ = true;
      battle_notice_started_ms_ = update_ms_;
      reset_battle_interaction();
      return;
    }
    case 106:
      // 0x416DFA clears common signal byte 0x4B3D10 only in the live battle
      // runtime. The byte is the command-91 rectangle-flash signal, so stop
      // that presentation as well as mirroring the cleared native byte.
      if (scene_mode_ == 3) {
        scenario_config_[0x08] = 0;
        script_battle_rectangle_flash_active_ = false;
      }
      return;
    case 107: {
      // 0x41405B reads x, y, the dispatch code and the camera-focus flag.
      // Codes at or above 100 prepare McallNN; 0x6D replays the prepared
      // clip. The host owns pixel/audio timing and acknowledges the blocking
      // command through acknowledge_mcall_request().
      const auto x = argument_word(instruction, 4, 0);
      const auto y = argument_word(instruction, 4, 1);
      const auto dispatch_value = argument_word(instruction, 75);
      const auto focus_value = argument_word(instruction, 38);
      if (x == std::numeric_limits<std::uint32_t>::max() ||
          y == std::numeric_limits<std::uint32_t>::max() ||
          dispatch_value == std::numeric_limits<std::uint32_t>::max() ||
          focus_value == std::numeric_limits<std::uint32_t>::max()) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      const auto dispatch = static_cast<std::uint16_t>(dispatch_value & 0xffffu);
      if (dispatch == 0xffffu) return;
      if (dispatch == 0x006du) {
        if (mcall_prepared_index_ < 0 || mcall_prepared_index_ > 8) return;
        mcall_request_index_ = mcall_prepared_index_;
        mcall_request_kind_ = 2;
      } else if (dispatch >= 100) {
        const auto index = static_cast<std::int32_t>(dispatch % 100u);
        if (index > 8) return;
        mcall_prepared_index_ = index;
        mcall_request_index_ = index;
        mcall_request_kind_ = 1;
      } else {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      mcall_request_x_ = static_cast<std::int32_t>(x & 0xffu);
      mcall_request_y_ = static_cast<std::int32_t>(y & 0xffu);
      mcall_request_focus_ = (focus_value & 0xffffu) != 0;
      ++mcall_request_serial_;
      if (mcall_request_serial_ <= 0) mcall_request_serial_ = 1;
      if (mcall_request_kind_ == 2 && mcall_request_focus_ &&
          scene_mode_ == 3) {
        const auto steps = battle_camera_path(
            mcall_request_x_, mcall_request_y_, true);
        if (!steps.empty()) {
          battle_camera_x_ = steps.back().x;
          battle_camera_y_ = steps.back().y;
        }
      }
      reset_battle_interaction();
      return;
    }
    case 83:
      apply_retirement_83(instruction);
      return;
    case 85:
      apply_scripted_actor_move_85(instruction);
      return;
    case 88:
      apply_terrain_88(instruction);
      return;
    case 93: {
      // 0x417068 updates DAT_004B3D0B only in runtime mode three. Mode zero
      // ignores values no greater than the current turn plus one; mode one
      // adds the low byte. Dispatch modes 2/ffff and unknown modes succeed
      // without changing state.
      const auto mode = argument_word(instruction, 0x34);
      const auto value = argument_word(instruction, 0x04);
      if ((mode & 0xffffu) == 0x8000u || value == 0x80000000u) {
        unsupported_opcode_ = instruction.opcode;
        return;
      }
      if (scene_mode_ != 3) return;
      const auto selector = static_cast<std::uint16_t>(mode & 0xffffu);
      if (selector == 0xffffu || selector == 2) return;
      const auto amount = static_cast<std::uint8_t>(value & 0xffu);
      if (selector == 0) {
        if (amount <= static_cast<std::uint8_t>(battle_round_ + 1)) return;
        battle_turn_limit_ = amount;
      } else if (selector == 1) {
        battle_turn_limit_ = static_cast<std::uint8_t>(
            battle_turn_limit_ + amount);
      }
      return;
    }
    case 79:
      apply_orientation_79(instruction);
      return;
    default:
      unsupported_opcode_ = instruction.opcode;
      return;
  }
}

bool StoryRuntime::acknowledge_mcall_request(std::int32_t serial) noexcept {
  if (serial != mcall_request_serial_ || mcall_request_kind_ == 0) return false;
  mcall_request_kind_ = 0;
  mcall_request_index_ = -1;
  mcall_request_x_ = 0;
  mcall_request_y_ = 0;
  mcall_request_focus_ = false;
  if (started_ && !complete_ && !dialogue_visible_ && !choice_visible_ &&
      !party_selection_pending_ && !battle_condition_.active &&
      unsupported_opcode_ < 0) {
    run_until_block();
  }
  return true;
}

std::uint32_t StoryRuntime::average_available_party_level() const noexcept {
  // 0x40C14F builds a descending list of levels for available records 0..25,
  // retains the last swapped value in its temporary, then averages at most the
  // first fifteen entries. Both the retained temporary and the two-level floor
  // are observable native behaviour used by opcode 61's default quantity.
  std::array<std::uint8_t, 0x1a> levels{};
  std::size_t count = 0;
  for (std::size_t record = 0; record < 0x1a; ++record) {
    if (characters_[record][0x2a] != 0) continue;
    levels[count++] = characters_[record][0x2c];
  }

  std::uint32_t temporary = 0;
  for (std::size_t pass = 0; pass < count; ++pass) {
    for (std::size_t index = 0; index + 1 < count; ++index) {
      if (levels[index] >= levels[index + 1]) continue;
      temporary = levels[index];
      levels[index] = levels[index + 1];
      levels[index + 1] = static_cast<std::uint8_t>(temporary);
    }
  }

  std::uint32_t total = temporary;
  for (std::size_t index = 0; index < count && index < 0x0f; ++index) {
    total += levels[index];
  }
  if (count == 0) return 1;
  return std::max<std::uint32_t>(1, total / count) & 0xffu;
}

std::uint32_t StoryRuntime::item_resale_value(std::uint8_t item_id) const noexcept {
  const auto& definition = item_definitions_[item_id];
  const auto price = definition[0x12];
  if (price == 0xff) return 0xffff;
  // 0x40C7A9 is called with level zero from 0x40DA45, so the category-half
  // branch is neutral here.
  return static_cast<std::uint32_t>(price) * 75u;
}

void StoryRuntime::grant_consumable_item(std::uint8_t item_id) noexcept {
  // 0x40DA45 -> 0x40DAD3/0x40D9C4. Native stock bytes at common +0x26B map
  // items 87..103 to indices 0..16. At 99 the stock is unchanged and one
  // resale value is added to money, whose native cap is 999999.
  const auto index = static_cast<std::size_t>((item_id + 0xa9u) & 0xffu);
  if (index >= consumable_stock_.size()) return;
  auto& stock = consumable_stock_[index];
  if (stock < 99) {
    ++stock;
    return;
  }
  money_ = std::min<std::uint32_t>(999999u, money_ + item_resale_value(item_id));
}

void StoryRuntime::mark_item_discovered(std::uint8_t item_id) noexcept {
  // 0x4143C2 tests definition +0x18 and calls 0x41A1B0 with item id + 3.
  if (item_definitions_[item_id][0x18] == 0) return;
  const auto index = static_cast<std::size_t>((item_id + 3u) & 0xffu);
  if (index < item_discovered_.size()) item_discovered_[index] = 1;
}

void StoryRuntime::insert_inventory_item(std::uint8_t item_id,
                                         std::uint8_t quantity) noexcept {
  if (item_id >= item_definitions_.size()) return;
  const auto& definition = item_definitions_[item_id];
  const auto category = definition[0x11];
  const auto item_type = category < 0x0e   ? 0
                         : category < 0x12 ? 1
                         : category < 0x3f ? 2
                                           : 3;
  if (item_type == 3) {
    grant_consumable_item(item_id);
    return;
  }

  const bool dual = item_type < 2 && (category & 1u) != 0;
  const auto maximum = static_cast<std::uint8_t>((dual ? 6 : 0) + 3);
  auto value = quantity;
  auto remaining = static_cast<std::uint8_t>(0);
  if (maximum <= value) {
    value = maximum;
    remaining = 0xff;
  }
  if (item_type == 2) value = 0xff;

  // 0x40D79C writes the first free three-byte inventory entry. A full table
  // opens the native item-detail message rather than replacing an entry; the
  // inventory state therefore remains unchanged here.
  const auto slot = std::find_if(
      inventory_items_.begin(), inventory_items_.end(),
      [](const StoryInventoryItemState& item) {
        return item.item_id == 0xff;
      });
  if (slot == inventory_items_.end()) return;
  slot->item_id = item_id;
  slot->value = value;
  slot->remaining = remaining;
}

void StoryRuntime::apply_item_grant_61(const Instruction& instruction) noexcept {
  const auto item_value = argument_word(instruction, 0x17);
  const auto quantity_value = argument_word(instruction, 0x49);
  const auto parameter_value = argument_word(instruction, 0x26);
  const auto target_selector = argument_word(instruction, 0x02);
  if ((item_value & 0xffffu) == 0x8000u ||
      (quantity_value & 0xffffu) == 0x8000u ||
      (parameter_value & 0xffffu) == 0x8000u ||
      (target_selector & 0xffffu) == 0x8000u) {
    unsupported_opcode_ = 61;
    return;
  }

  const auto item_id = static_cast<std::uint16_t>(item_value & 0xffffu);
  if (item_id == 0xffffu || item_id > 0x67u) return;
  const auto item = static_cast<std::uint8_t>(item_id);
  const auto& definition = item_definitions_[item];
  const auto category = definition[0x11];
  const auto item_type = category < 0x0e   ? 0
                         : category < 0x12 ? 1
                         : category < 0x3f ? 2
                                           : 3;
  auto quantity = (quantity_value & 0xffffu) == 0xffffu
                      ? std::uint8_t{0}
                      : static_cast<std::uint8_t>(quantity_value & 0xffu);
  if (item_type < 2 && quantity == 0) {
    const auto average = average_available_party_level();
    quantity = item_type < 2 && (category & 1u) != 0
                   ? static_cast<std::uint8_t>(
                         std::min<std::uint32_t>(9, (average >> 2) + 1u))
                   : average < 0x24u
                         ? static_cast<std::uint8_t>(((average % 0x0cu) >> 2) + 1u)
                         : std::uint8_t{3};
  }

  // 0x45991B performs target presentation when parameter is non-zero and the
  // item-obtained notification unconditionally in this script path. Both
  // branches then execute the same native inventory transition. Presentation
  // remains a host-visible event, while the authoritative inventory, stock,
  // money and discovery state is committed here in native order.
  (void)parameter_value;
  (void)target_selector;
  insert_inventory_item(item, quantity);
  mark_item_discovered(item);
}

void StoryRuntime::apply_victory_reward(
    const Instruction& instruction) noexcept {
  if (instruction.arguments.size() < 8) {
    unsupported_opcode_ = 89;
    return;
  }
  const auto raw = [&instruction](std::uint16_t tag, std::size_t occurrence) {
    return argument_word(instruction, tag, occurrence);
  };
  const auto base = raw(kTagDword, 0);
  std::array<std::uint32_t, 8> values{{
      base,
      raw(0x17, 0), raw(0x49, 0),
      raw(0x17, 1), raw(0x49, 1),
      raw(0x17, 2), raw(0x49, 2),
      raw(0x26, 0),
  }};
  if (values[0] == 0x80000000u) {
    unsupported_opcode_ = 89;
    return;
  }
  for (std::size_t index = 1; index < values.size(); ++index) {
    if ((values[index] & 0xffffu) == 0x8000u) {
      unsupported_opcode_ = 89;
      return;
    }
  }

  const auto leader_level = characters_.front()[0x2c] & 0xff;
  const auto amount = static_cast<std::uint32_t>(
      static_cast<std::uint32_t>(leader_level) * 100u + 700u + base);
  money_ = static_cast<std::uint32_t>(money_ + amount);
  victory_reward_money_ = amount;
  victory_reward_allow_drops_ = (values[7] & 0xffffu) != 0;
  ++victory_reward_serial_;

  std::array<std::uint8_t, 3> item_ids{{0xff, 0xff, 0xff}};
  for (std::size_t index = 0; index < item_ids.size(); ++index) {
    const auto item_word = values[1 + index * 2];
    item_ids[index] = (item_word & 0xffffu) == 0xffffu
                          ? 0xff
                          : static_cast<std::uint8_t>(item_word & 0xff);
    victory_reward_item_ids_[index] = item_ids[index];
  }

  // 0x44B5A8/0x44B046 reveal the thirteen viewport columns first, then hold
  // the title and amount for twenty native ticks each. The thirty-frame
  // cadence at 0x42C646 is two native ticks per frame, so each pacing stage
  // is three seconds. Every visible loot card contributes one more
  // twenty-tick wait before it is composited.
  const auto valid_cards = static_cast<std::uint32_t>(std::count_if(
      item_ids.begin(), item_ids.end(),
      [](std::uint8_t item_id) { return item_id != 0xff; }));
  victory_reward_started_ms_ = update_ms_;
  victory_reward_duration_ms_ = 220u + 140u +
      (victory_reward_allow_drops_ ? 4500u
                                   : (valid_cards == 0
                                          ? 5000u
                                          : 9000u + valid_cards * 1000u));
  victory_reward_visible_ = true;
  reset_battle_interaction();

  for (std::size_t index = 0; index < item_ids.size(); ++index) {
    const auto item_id = item_ids[index];
    if (item_id == 0xff) continue;
    const auto& definition = item_definitions_[item_id];
    const auto category = definition[0x11];
    const auto item_type = category < 0x0e   ? 0
                           : category < 0x12 ? 1
                           : category < 0x3f ? 2
                                             : 3;
    auto quantity = std::uint8_t{0};
    if (item_type < 3) {
      const auto quantity_word = values[2 + index * 2];
      quantity = (quantity_word & 0xffffu) == 0xffffu
                     ? std::uint8_t{0}
                     : static_cast<std::uint8_t>(quantity_word & 0xffu);
      const bool dual = item_type < 2 && (category & 1u) != 0;
      if (item_type < 2 && quantity == 0) {
        quantity = dual
                       ? static_cast<std::uint8_t>(
                             std::min(9u, (leader_level >> 2) + 1u))
                       : leader_level < 0x24
                             ? static_cast<std::uint8_t>(
                                   ((leader_level % 0x0c) >> 2) + 1)
                             : 3;
      }
    }
    insert_inventory_item(item_id, quantity);
    mark_item_discovered(item_id);
  }
}

void StoryRuntime::spawn_actor(std::uint16_t unit_id, std::int32_t x, std::int32_t y,
                               std::uint16_t direction) noexcept {
  for (auto& actor : actors_) {
    if (actor.active && actor.unit_id == unit_id) {
      move_actor(unit_id, x, y, direction);
      return;
    }
  }
  for (auto& actor : actors_) {
    if (actor.active) continue;
    actor.active = true;
    actor.unit_id = unit_id;
    actor.direction = direction;
    actor.resource = resource_for_unit(unit_id);
    actor.frame = 0;
    actor.cell_x = x;
    actor.cell_y = y;
    project_actor(&actor);
    return;
  }
}

void StoryRuntime::move_actor(std::uint16_t unit_id, std::int32_t x, std::int32_t y,
                              std::uint16_t direction) noexcept {
  for (auto& actor : actors_) {
    if (!actor.active || actor.unit_id != unit_id) continue;
    actor.cell_x = x;
    actor.cell_y = y;
    actor.direction = direction;
    project_actor(&actor);
    return;
  }
}

bool StoryRuntime::apply_scripted_actor_move_50(
    const Instruction& instruction) noexcept {
  if (scene_mode_ != 3) return false;
  const auto mode_value = argument_word(instruction, 0x40);
  const auto unit_value = argument_word(instruction, 0x02);
  const auto actor_index = argument_word(instruction, kTagDword, 0);
  const auto x_value = argument_word(instruction, kTagDword, 1);
  const auto y_value = argument_word(instruction, kTagDword, 2);
  const auto direction_value = argument_word(instruction, 0x2b);
  if ((mode_value & 0xffffu) == 0x8000u ||
      (unit_value & 0xffffu) == 0x8000u ||
      actor_index == 0x80000000u || x_value == 0x80000000u ||
      y_value == 0x80000000u ||
      (direction_value & 0xffffu) == 0x8000u) {
    unsupported_opcode_ = 50;
    return false;
  }

  const auto mode = (mode_value & 0xffffu) == 0xffffu
                        ? std::uint16_t{0}
                        : static_cast<std::uint16_t>(mode_value & 0xffffu);
  auto unit_id = static_cast<std::uint16_t>(unit_value & 0xffffu);
  if (mode == 1) {
    // 0x4132D4 only resolves the first fifteen player slots in this mode.
    if (actor_index >= 0x0f || actor_index >= battle_actors_.size() ||
        battle_actors_[actor_index].status_class != 2) {
      return false;
    }
    unit_id = battle_actors_[actor_index].unit_id;
  } else if (mode != 0) {
    return false;
  }
  if (unit_id == 0xffff) return false;

  StoryBattleActorState* actor = nullptr;
  for (auto& candidate : battle_actors_) {
    if (candidate.unit_id == unit_id && candidate.status_class != 0) {
      actor = &candidate;
      break;
    }
  }
  if (actor == nullptr || (actor->status_class != 1 &&
                           actor->status_class != 2 &&
                           actor->status_class != 3)) {
    return false;
  }

  const auto target_x = static_cast<std::uint8_t>(x_value & 0xffu);
  const auto target_y = static_cast<std::uint8_t>(y_value & 0xffu);
  if (target_x >= battle_width_ || target_y >= battle_height_ ||
      battle_occupancy_.size() !=
          static_cast<std::size_t>(battle_width_) * battle_height_) {
    return false;
  }
  const auto target_index =
      static_cast<std::size_t>(target_y) * battle_width_ + target_x;
  if (battle_occupancy_[target_index] != 0xff &&
      battle_occupancy_[target_index] != actor->slot) {
    return false;
  }

  const auto requested_direction = [&]() -> std::uint16_t {
    if ((direction_value & 0xffffu) == 0xffffu) return 0xffffu;
    const auto value = static_cast<std::uint16_t>(direction_value & 0xffffu);
    return value < 4 ? value : std::uint16_t{0xffffu};
  }();
  const auto set_direction = [actor](std::uint16_t direction) {
    if (direction == 0xffffu) return;
    actor->direction = static_cast<std::uint8_t>(direction);
    actor->bytes[0x0f] = actor->direction;
  };
  const auto sync_actor = [actor]() {
    actor->status_class = actor->bytes[0x0c];
    actor->render_mode = actor->bytes[5];
    actor->x = actor->bytes[6];
    actor->y = actor->bytes[7];
    actor->flags = actor->bytes[0x0d];
    actor->direction = actor->bytes[0x0f];
    actor->action_mode = actor->bytes[0x0e];
    actor->status_flags = actor->bytes[0x1e];
  };
  const auto release_old_cell = [this, actor]() {
    if (actor->x >= battle_width_ || actor->y >= battle_height_) return;
    const auto index = static_cast<std::size_t>(actor->y) * battle_width_ + actor->x;
    if (index < battle_occupancy_.size() &&
        battle_occupancy_[index] == actor->slot) {
      battle_occupancy_[index] = 0xff;
    }
  };
  const auto commit_cell = [this, actor](std::uint8_t x, std::uint8_t y) {
    actor->bytes[6] = x;
    actor->bytes[7] = y;
    actor->x = x;
    actor->y = y;
    battle_occupancy_[static_cast<std::size_t>(y) * battle_width_ + x] =
        static_cast<std::uint8_t>(actor->slot);
  };

  // 0x459487 treats class three as a non-moving placement record. Ordinary
  // class-one records activate into class two, while class-two records travel
  // through the native battlefield mover.
  if (actor->status_class == 3) {
    release_old_cell();
    commit_cell(target_x, target_y);
    sync_actor();
    return true;
  }

  const auto old_x = actor->x;
  const auto old_y = actor->y;

  std::vector<std::uint8_t> path;
  if (old_x != target_x || old_y != target_y || old_x >= battle_width_ ||
      old_y >= battle_height_) {
    const auto cell_count = static_cast<std::size_t>(battle_width_) * battle_height_;
    const auto invalid = std::numeric_limits<std::size_t>::max();
    static constexpr std::array<std::array<int, 2>, 4> kDirections{{
        {{0, -1}}, {{1, 0}}, {{0, 1}}, {{-1, 0}}}};
    const auto start_x = old_x < battle_width_ ? old_x : target_x;
    const auto start_y = old_y < battle_height_ ? old_y : target_y;
    const auto start = static_cast<std::size_t>(start_y) * battle_width_ + start_x;
    const auto goal = static_cast<std::size_t>(target_y) * battle_width_ + target_x;
    std::vector<std::size_t> previous(cell_count, invalid);
    std::vector<std::uint8_t> previous_direction(cell_count, 0xff);
    std::vector<std::size_t> pending;
    pending.reserve(cell_count);
    pending.push_back(start);
    previous[start] = start;
    for (std::size_t head = 0; head < pending.size() && previous[goal] == invalid;
         ++head) {
      const auto current = pending[head];
      const auto current_x = static_cast<std::int32_t>(current % battle_width_);
      const auto current_y = static_cast<std::int32_t>(current / battle_width_);
      for (std::uint8_t direction = 0; direction < 4; ++direction) {
        const auto next_x = current_x + kDirections[direction][0];
        const auto next_y = current_y + kDirections[direction][1];
        if (next_x < 0 || next_y < 0 || next_x >= battle_width_ ||
            next_y >= battle_height_) {
          continue;
        }
        const auto next = static_cast<std::size_t>(next_y) * battle_width_ + next_x;
        if (previous[next] != invalid) continue;
        if (next != goal && battle_occupancy_[next] != 0xff) continue;
        previous[next] = current;
        previous_direction[next] = direction;
        pending.push_back(next);
        if (next == goal) break;
      }
    }
    if (previous[goal] == invalid) return false;
    for (auto current = goal; current != start; current = previous[current]) {
      path.push_back(previous_direction[current]);
    }
    std::reverse(path.begin(), path.end());
  }

  // 0x459487 asks the native mover to prepare a route before committing the
  // record. A failed route therefore leaves both the actor and its occupancy
  // untouched. Class-one records likewise remain unactivated unless the move
  // can be prepared.
  if (actor->status_class == 1) {
    actor->bytes[0x0c] = 2;
    actor->status_class = 2;
    if (actor->slot < scenario_records_.size()) {
      const auto presentation =
          (read_setup_u32(scenario_records_[actor->slot], 8) & 8u) != 0;
      if (presentation) actor->bytes[0x0d] |= 8;
      else actor->bytes[0x0d] &= static_cast<std::uint8_t>(~8);
    }
  }
  sync_actor();
  if (path.empty()) {
    release_old_cell();
    commit_cell(target_x, target_y);
    set_direction(requested_direction);
    sync_actor();
    return true;
  }

  motion_ = {};
  motion_.active = true;
  motion_.battle_slot = static_cast<std::int32_t>(actor->slot);
  motion_.unit_id = unit_id;
  motion_.direction = requested_direction;
  motion_.path = std::move(path);
  motion_.next_tick_ms = update_ms_ + 50;
  actor->direction = motion_.path.front();
  actor->bytes[0x0f] = actor->direction;
  battle_actor_draw_x_ = actor->x * 0x30;
  battle_actor_draw_y_ = actor->y * 0x30;
  battle_actor_frame_ = 0;
  return true;
}

void StoryRuntime::begin_actor_motion(std::uint16_t unit_id, std::int32_t x, std::int32_t y,
                                      std::uint16_t direction) noexcept {
  StoryActorState* target = nullptr;
  for (auto& actor : actors_) {
    if (actor.active && actor.unit_id == unit_id) {
      target = &actor;
      break;
    }
  }
  if (target == nullptr) return;

  motion_ = {};
  motion_.active = true;
  motion_.unit_id = unit_id;
  motion_.next_tick_ms = update_ms_ + 50;
  target->direction = direction;

  const auto append = [this](std::int32_t delta, std::uint8_t positive,
                             std::uint8_t negative) {
    const std::int32_t count = delta < 0 ? -delta : delta;
    const std::uint8_t step = delta < 0 ? negative : positive;
    for (std::int32_t index = 0; index < count && motion_.path.size() < kMaxMotionPath;
         ++index) {
      motion_.path.push_back(step);
    }
  };

  // 0x42869C emits the x-axis steps before the y-axis steps for the recovered
  // type-4 path. Command bytes 0-3 map to up/right/down/left.
  append(x - target->cell_x, 1, 3);
  append(y - target->cell_y, 2, 0);
}

std::uint16_t StoryRuntime::story_map_occupancy_word(
    std::int32_t x, std::int32_t y, std::int32_t layer) const noexcept {
  if (x < 0 || y < 0 || layer < 0 || x >= pmap_width_ ||
      y >= pmap_height_ || layer >= pmap_layer_count_) {
    return 0xf000;
  }
  const auto index = (static_cast<std::size_t>(layer) * pmap_width_ *
                          pmap_height_ +
                      static_cast<std::size_t>(y) * pmap_width_ + x) *
                     2u +
                     0x10u;
  return index + 2u <= pmap_.size()
             ? static_cast<std::uint16_t>(pmap_[index]) |
                   static_cast<std::uint16_t>(pmap_[index + 1] << 8)
             : 0xf000;
}

bool StoryRuntime::adjust_story_effect_position(
    std::int32_t* x, std::int32_t* y, std::uint16_t width,
    std::uint16_t height, std::uint8_t direction) const noexcept {
  if (x == nullptr || y == nullptr || pmap_width_ == 0 ||
      pmap_height_ == 0 || width == 0 || height == 0) {
    return false;
  }
  static constexpr std::array<std::int32_t, 4> kOffsetY{{-1, 0, 1, 0}};
  static constexpr std::array<std::int32_t, 4> kOffsetX{{0, 1, 0, -1}};
  const auto span = static_cast<std::int32_t>(height) - 1;
  const auto adjusted_y = *y + kOffsetY[direction & 3u] - span;
  const auto adjusted_x = *x + kOffsetX[direction & 3u];
  const auto end_x = adjusted_x + static_cast<std::int32_t>(width) - 1;
  const auto bottom_y = adjusted_y - span;
  if (adjusted_x < 0 || adjusted_x >= pmap_width_ || end_x < 0 ||
      end_x >= pmap_width_ || adjusted_y < 0 ||
      adjusted_y >= pmap_height_ || bottom_y < 0 ||
      bottom_y >= pmap_height_) {
    return false;
  }
  *x = adjusted_x;
  *y = adjusted_y + span;
  return true;
}

bool StoryRuntime::story_effect_footprint_clear(
    std::int32_t x, std::int32_t y, std::uint16_t width,
    std::uint16_t height) const noexcept {
  if (x < 0 || y < 0 || width == 0 || height == 0) return false;
  for (std::int32_t yy = y - static_cast<std::int32_t>(height) + 1;
       yy <= y; ++yy) {
    for (std::int32_t xx = x;
         xx < x + static_cast<std::int32_t>(width); ++xx) {
      if ((story_map_occupancy_word(xx, yy, 0) & 0xff00u) == 0xf000u) {
        return false;
      }
    }
  }
  return true;
}

bool StoryRuntime::story_effect_cell_reachable(
    std::int32_t x, std::int32_t y, std::uint16_t width,
    std::uint16_t height, std::uint16_t check_effects) const noexcept {
  // 0x4295A6 first validates the three-by-three footprint through 0x4271C7,
  // then rejects cells overlapping another active 0x49CF68 record.
  if (!story_effect_footprint_clear(x, y, width, height)) return false;
  // 0x429159 passes zero through 0x4295A6. Dynamic map effects are only
  // considered by the other native caller, which supplies a non-zero value.
  if (check_effects == 0) return true;
  for (const auto& effect : story_map_effects_) {
    if (!effect.active) continue;
    const auto effect_x = static_cast<std::int32_t>(effect.x);
    const auto effect_y = static_cast<std::int32_t>(effect.y);
    if (effect_x > 7 && effect_x < 0x5b && effect_y > 7 &&
        effect_y < 0x5b && effect_x - 1 <= x && x < effect_x + 2 &&
        effect_y - 1 <= y && y < effect_y + 2) {
      return false;
    }
  }
  return true;
}

std::uint8_t StoryRuntime::select_story_effect_direction(
    std::int32_t x, std::int32_t y, std::uint16_t width,
    std::uint16_t height, std::uint16_t heading,
    const std::vector<std::uint16_t>& distances) const noexcept {
  if (pmap_width_ == 0 || pmap_height_ == 0 || x < 0 || y < 0 ||
      x >= pmap_width_ || y >= pmap_height_) {
    return 0xff;
  }
  const auto distance_at = [&distances, this](std::int32_t xx,
                                               std::int32_t yy) noexcept {
    if (xx < 0 || yy < 0 || xx >= pmap_width_ || yy >= pmap_height_) {
      return std::uint16_t{0xffff};
    }
    const auto index = static_cast<std::size_t>(yy) * pmap_width_ + xx;
    return index < distances.size() ? distances[index] : std::uint16_t{0xffff};
  };
  auto minimum = distance_at(x, y);
  if (minimum == 0) return 0xff;
  auto best = std::uint8_t{0xff};
  for (std::uint8_t turn = 0; turn < 4; ++turn) {
    const auto direction = static_cast<std::uint8_t>((heading + turn) & 3u);
    auto next_x = x;
    auto next_y = y;
    if (!adjust_story_effect_position(
            &next_x, &next_y, width, height, direction)) {
      continue;
    }
    const auto cost = distance_at(next_x, next_y);
    if (cost < minimum) {
      minimum = cost;
      best = direction;
    }
  }
  return best;
}

bool StoryRuntime::build_story_effect_path(
    std::uint16_t identity, std::int32_t target_x,
    std::int32_t target_y, std::uint8_t trailing,
    std::vector<std::uint8_t>* path) noexcept {
  story_map_effect_path_status_ = 0;
  if (path == nullptr || pmap_width_ == 0 || pmap_height_ == 0) {
    story_map_effect_path_status_ = 1;
    return false;
  }
  StoryMapEffectState* effect = nullptr;
  for (auto& candidate : story_map_effects_) {
    if (candidate.active && candidate.identity == identity) {
      effect = &candidate;
      break;
    }
  }
  if (effect == nullptr) {
    story_map_effect_path_status_ = 2;
    return false;
  }

  const auto width = std::uint16_t{3};
  const auto height = std::uint16_t{3};
  const auto map_cells = static_cast<std::size_t>(pmap_width_) * pmap_height_;
  // 0x429266 allocates 30,000 words: 20,000 distances followed by a 10,000
  // entry circular queue. Native map dimensions are expected to fit both.
  if (map_cells > 20000u) {
    story_map_effect_path_status_ = 3;
    return false;
  }
  if (target_x < 0 || target_y < 0 || target_x >= pmap_width_ ||
      target_y >= pmap_height_) {
    story_map_effect_path_status_ = 4;
    return false;
  }
  std::vector<std::uint16_t> workspace(30000, 0xfefeu);
  auto& distances = workspace;
  const auto start_index = static_cast<std::uint16_t>(
      static_cast<std::size_t>(target_y) * pmap_width_ + target_x);
  distances[start_index] = 0;
  constexpr std::size_t kQueueHead = 20000;
  constexpr std::size_t kQueueLimit = 30000;
  auto read = kQueueHead;
  auto tail = kQueueHead + 1;
  workspace[kQueueHead] = start_index;
  auto found = effect->x == target_x && effect->y == target_y;

  if (found) {
    // The native match-start flag succeeds before the queue is drained.
  } else {
    while (read != tail) {
      const auto current_index = workspace[read];
      const auto current_distance = distances[current_index];
      ++read;
      if (read == kQueueLimit) read = kQueueHead;
      const auto x = static_cast<std::int32_t>(current_index % pmap_width_);
      const auto y = static_cast<std::int32_t>(current_index / pmap_width_);
      for (std::uint8_t direction = 0; direction < 4; ++direction) {
        auto next_x = x;
        auto next_y = y;
        if (!adjust_story_effect_position(
                &next_x, &next_y, width, height, direction)) {
          continue;
        }
        // 0x429266 terminates the reverse search when the adjusted
        // neighbour reaches the moving object's original cell. The
        // destination itself is only the search root.
        if (next_x == effect->x && next_y == effect->y) {
          found = true;
          read = tail;
          break;
        }
        const auto next_index = static_cast<std::uint16_t>(
            static_cast<std::size_t>(next_y) * pmap_width_ + next_x);
        if (distances[next_index] != 0xfefeu) continue;
        if (!story_effect_cell_reachable(
                next_x, next_y, width, height, 0)) {
          // Native 0x429266 intentionally increments the sentinel to 0xFEFF.
          distances[next_index] = 0xfeffu;
          continue;
        }
        const auto distance = static_cast<std::uint16_t>(
            current_distance + 1u);
        distances[next_index] = distance;
        auto insert = tail;
        while (insert != read) {
          const auto previous = insert == kQueueHead ? kQueueLimit - 1
                                                     : insert - 1;
          if (distances[workspace[previous]] <= distance) break;
          workspace[insert] = workspace[previous];
          insert = previous;
        }
        workspace[insert] = next_index;
        ++tail;
        if (tail == kQueueLimit) tail = kQueueHead;
      }
    }
    if (!found) {
      story_map_effect_path_status_ = 5;
      return false;
    }
  }

  const auto classify_direction = [](std::int32_t left, std::int32_t top,
                                     std::int32_t right,
                                     std::int32_t bottom) noexcept {
    std::uint8_t direction = 0;
    if (left < right) {
      if (top < bottom) {
        direction = static_cast<std::uint32_t>(right - left) <
                            static_cast<std::uint32_t>(bottom - top)
                        ? 2
                        : 1;
      } else {
        direction = static_cast<std::uint32_t>(right - left) <
                            static_cast<std::uint32_t>(top - bottom)
                        ? 0
                        : 1;
      }
    } else if (top < bottom) {
      direction = static_cast<std::uint32_t>(left - right) <
                          static_cast<std::uint32_t>(bottom - top)
                      ? 2
                      : 3;
    } else {
      direction = static_cast<std::uint32_t>(left - right) <
                          static_cast<std::uint32_t>(top - bottom)
                      ? 0
                      : 3;
    }
    return direction;
  };

  auto position_x = static_cast<std::int32_t>(effect->x);
  auto position_y = static_cast<std::int32_t>(effect->y);
  auto heading = classify_direction(
      position_x, position_y, target_x, target_y);
  std::array<std::uint8_t, 0x400> arena{};
  std::size_t count = 0;
  while (count < arena.size()) {
    const auto direction = select_story_effect_direction(
        position_x, position_y, width, height, heading, distances);
    if (direction == 0xff) break;
    heading = direction;
    arena[count++] = direction;
    if (!adjust_story_effect_position(
            &position_x, &position_y, width, height, direction)) {
      story_map_effect_path_status_ = 6;
      return false;
    }
  }
  if (count + 2u > arena.size()) {
    story_map_effect_path_status_ = 7;
    return false;
  }
  arena[count++] = static_cast<std::uint8_t>((trailing & 3u) | 0x10u);
  arena[count++] = 0xefu;
  path->assign(arena.begin(), arena.begin() + static_cast<std::ptrdiff_t>(count));
  story_map_effect_path_status_ = 0x100;
  return true;
}

bool StoryRuntime::begin_story_map_effect_motion(
    std::uint16_t identity, std::int32_t x, std::int32_t y,
    std::uint16_t direction) noexcept {
  StoryMapEffectState* target = nullptr;
  for (auto& effect : story_map_effects_) {
    if (effect.active && effect.identity == identity) {
      target = &effect;
      break;
    }
  }
  if (target == nullptr) return false;

  const auto trailing = static_cast<std::uint8_t>(
      (direction & 0xffffu) > 3u ? 0 : (direction & 0xffffu));
  std::vector<std::uint8_t> path;
  if (!build_story_effect_path(identity, x, y, trailing, &path)) {
    return false;
  }
  target->path = std::move(path);
  target->path_offset = 0;
  target->next_tick_ms = update_ms_ + 50;
  target->moving = true;
  return true;
}

bool StoryRuntime::story_motion_active() const noexcept {
  return motion_.active || has_story_map_effect_motion();
}

std::int32_t StoryRuntime::story_motion_path_offset() const noexcept {
  if (motion_.active) return static_cast<std::int32_t>(motion_.path_offset);
  for (const auto& effect : story_map_effects_) {
    if (effect.active && effect.moving) {
      return static_cast<std::int32_t>(effect.path_offset);
    }
  }
  return 0;
}

std::int32_t StoryRuntime::story_motion_path_size() const noexcept {
  if (motion_.active) return static_cast<std::int32_t>(motion_.path.size());
  for (const auto& effect : story_map_effects_) {
    if (effect.active && effect.moving) {
      return static_cast<std::int32_t>(effect.path.size());
    }
  }
  return 0;
}

bool StoryRuntime::has_story_map_effect_motion() const noexcept {
  return std::any_of(story_map_effects_.begin(), story_map_effects_.end(),
                     [](const StoryMapEffectState& effect) {
                       return effect.active && effect.moving;
                     });
}

bool StoryRuntime::advance_story_map_effect_motion_tick(
    std::uint32_t now_ms) noexcept {
  for (auto& effect : story_map_effects_) {
    if (!effect.active || !effect.moving ||
        static_cast<std::int32_t>(now_ms - effect.next_tick_ms) < 0) {
      continue;
    }
    effect.next_tick_ms = now_ms + 50;
    if (effect.path_offset >= effect.path.size()) {
      effect.moving = false;
      continue;
    }
    const auto step = effect.path[effect.path_offset++];
    const auto command = static_cast<std::uint8_t>(step & 0x0fu);
    if ((step & 0xf0u) == 0u) {
      switch (command) {
        case 0: effect.y = static_cast<std::uint16_t>(effect.y - 1); break;
        case 1: effect.x = static_cast<std::uint16_t>(effect.x + 1); break;
        case 2: effect.y = static_cast<std::uint16_t>(effect.y + 1); break;
        case 3: effect.x = static_cast<std::uint16_t>(effect.x - 1); break;
        default: break;
      }
      effect.facing = command;
      const auto sequence_count =
          story_effect_sequence_count(effect.subtype);
      auto animation_index =
          static_cast<std::uint16_t>(effect.animation_index + 1u);
      if (sequence_count <= animation_index) animation_index = 0;
      effect.animation_index = animation_index;
      effect.frame =
          story_effect_sequence_frame(effect.subtype, animation_index);
    } else if ((step & 0xf0u) == 0x10u) {
      effect.facing = command;
      // 0x42A361 scans the next byte in the same call. The native writer
      // always places 0xEF there, so the trailing-facing command releases
      // the path immediately rather than consuming a second 50 ms tick.
      effect.moving = false;
    } else if (step == 0xefu) {
      effect.moving = false;
    }
    project_story_map_effect(&effect);
  }
  return has_story_map_effect_motion();
}

void StoryRuntime::advance_motion_tick() noexcept {
  if (motion_.battle_slot >= 0) {
    if (motion_.battle_slot >= static_cast<std::int32_t>(battle_actors_.size())) {
      motion_.active = false;
      return;
    }
    auto& actor = battle_actors_[motion_.battle_slot];
    if (!motion_.segment_active &&
        motion_.path_offset >= motion_.path.size()) {
      if (motion_.direction != 0xffffu) {
        actor.direction = static_cast<std::uint8_t>(motion_.direction);
        actor.bytes[0x0f] = actor.direction;
      }
      battle_actor_draw_x_ = actor.x * 0x30;
      battle_actor_draw_y_ = actor.y * 0x30;
      motion_.active = false;
      return;
    }

    static constexpr std::array<std::array<int, 2>, 4> kDirections{{
        {{0, -1}}, {{1, 0}}, {{0, 1}}, {{-1, 0}}}};

    if (!motion_.segment_active) {
      const auto start_x = static_cast<std::int32_t>(actor.x);
      const auto start_y = static_cast<std::int32_t>(actor.y);
      if (actor.x < battle_width_ && actor.y < battle_height_) {
        const auto old_index =
            static_cast<std::size_t>(actor.y) * battle_width_ + actor.x;
        if (old_index < battle_occupancy_.size() &&
            battle_occupancy_[old_index] == actor.slot) {
          battle_occupancy_[old_index] = 0xff;
        }
      }
      const auto direction = motion_.path[motion_.path_offset++] & 3u;
      actor.x = static_cast<std::uint8_t>(actor.x + kDirections[direction][0]);
      actor.y = static_cast<std::uint8_t>(actor.y + kDirections[direction][1]);
      actor.bytes[6] = actor.x;
      actor.bytes[7] = actor.y;
      actor.direction = direction;
      actor.bytes[0x0f] = actor.direction;
      battle_occupancy_[static_cast<std::size_t>(actor.y) * battle_width_ +
                        actor.x] = static_cast<std::uint8_t>(actor.slot);
      motion_.segment_start_x = start_x * 0x30;
      motion_.segment_start_y = start_y * 0x30;
      motion_.segment_target_x = actor.x * 0x30;
      motion_.segment_target_y = actor.y * 0x30;
      motion_.segment_progress = 0;
      motion_.segment_active = true;
      if (motion_.segment_target_x < battle_camera_x_) update_battle_camera(3);
      if (motion_.segment_target_x + 0x30 >
          battle_camera_x_ + battle_view_width_) {
        update_battle_camera(1);
      }
      if (motion_.segment_target_y < battle_camera_y_) update_battle_camera(0);
      if (motion_.segment_target_y + 0x30 >
          battle_camera_y_ + battle_view_height_) {
        update_battle_camera(2);
      }
    }

    motion_.segment_progress = std::min(
        0x30, motion_.segment_progress +
                  battle_movement_pixel_step(actor.class_id, movement_speed_));
    const auto progress = motion_.segment_progress;
    battle_actor_draw_x_ =
        motion_.segment_start_x +
        (motion_.segment_target_x - motion_.segment_start_x) * progress / 0x30;
    battle_actor_draw_y_ =
        motion_.segment_start_y +
        (motion_.segment_target_y - motion_.segment_start_y) * progress / 0x30;
    battle_actor_frame_ = std::min(3, (progress * 4 + 0x2f) / 0x30);
    if (progress >= 0x30) {
      battle_actor_draw_x_ = motion_.segment_target_x;
      battle_actor_draw_y_ = motion_.segment_target_y;
      battle_actor_frame_ = 0;
      motion_.segment_active = false;
    }
    return;
  }

  StoryActorState* actor = nullptr;
  for (auto& candidate : actors_) {
    if (candidate.active && candidate.unit_id == motion_.unit_id) {
      actor = &candidate;
      break;
    }
  }
  if (actor == nullptr) {
    motion_.active = false;
    return;
  }

  if (motion_.path_offset >= motion_.path.size()) {
    // The runner consumes one additional invocation to observe 0xEF and
    // release the native path bit, matching the 43/32/32/21 tick captures.
    motion_.active = false;
    return;
  }

  const std::uint8_t step = motion_.path[motion_.path_offset++];
  switch (step) {
    case 0: --actor->cell_y; break;
    case 1: ++actor->cell_x; break;
    case 2: ++actor->cell_y; break;
    case 3: --actor->cell_x; break;
    default: break;
  }
  actor->direction = step & 0x07;
  actor->frame = static_cast<std::uint8_t>((actor->frame + 1) & 0x03);
  project_actor(actor);
}

std::int32_t StoryRuntime::find_story_portrait_actor_slot(
    std::uint16_t unit_id) const noexcept {
  for (std::int32_t slot = 0; slot < kMaxStoryPortraitActors; ++slot) {
    if (story_portrait_actors_[slot].unit_id == unit_id) return slot;
  }
  return -1;
}

void StoryRuntime::create_story_portrait_actor(std::uint16_t unit_id,
                                               std::int32_t x,
                                               std::int32_t y) noexcept {
  for (auto& actor : story_portrait_actors_) {
    if (actor.unit_id != 0xffff) continue;
    actor.unit_id = unit_id;
    actor.x = x;
    actor.y = y + 0x28;
    return;
  }
}

void StoryRuntime::move_story_portrait_actor(std::uint16_t unit_id,
                                             std::int32_t x,
                                             std::int32_t y) noexcept {
  const auto slot = find_story_portrait_actor_slot(unit_id);
  if (slot < 0) return;
  auto& actor = story_portrait_actors_[slot];
  const auto target_y = y + 0x28;
  if (actor.x == x && actor.y == target_y) return;

  const auto magnitude = [](std::int32_t value) noexcept {
    return value < 0 ? -value : value;
  };
  // 0x432AF4 divides both distances by four, chooses the larger quotient as
  // the common frame count and derives an integer delta for x and y. This
  // bounds each visible delta to four pixels on the dominant axis.
  const auto x_frames = magnitude((x - actor.x) / 4);
  const auto y_frames = magnitude((target_y - actor.y) / 4);
  const auto frames = std::max(x_frames, y_frames);
  auto step_x = frames == 0 ? 0 : (x - actor.x) / frames;
  auto step_y = frames == 0 ? 0 : (target_y - actor.y) / frames;
  if (step_x == 0) step_x = actor.x < x ? 1 : -1;
  if (step_y == 0) step_y = actor.y < target_y ? 1 : -1;

  story_portrait_motion_ = {};
  story_portrait_motion_.active = true;
  story_portrait_motion_.slot = slot;
  story_portrait_motion_.target_x = x;
  story_portrait_motion_.target_y = target_y;
  story_portrait_motion_.step_x = step_x;
  story_portrait_motion_.step_y = step_y;
  story_portrait_motion_.next_tick_ms = update_ms_ + kNativeTickMs;
}

void StoryRuntime::advance_story_portrait_motion_tick() noexcept {
  const auto slot = story_portrait_motion_.slot;
  if (!story_portrait_motion_.active || slot < 0 ||
      slot >= kMaxStoryPortraitActors) {
    story_portrait_motion_ = {};
    return;
  }
  auto& actor = story_portrait_actors_[slot];
  if (actor.unit_id == 0xffff) {
    story_portrait_motion_ = {};
    return;
  }

  const auto magnitude = [](std::int32_t value) noexcept {
    return value < 0 ? -value : value;
  };
  const auto remaining_x = story_portrait_motion_.target_x - actor.x;
  const auto remaining_y = story_portrait_motion_.target_y - actor.y;
  if (magnitude(remaining_x) < magnitude(story_portrait_motion_.step_x)) {
    story_portrait_motion_.step_x = remaining_x;
  }
  if (magnitude(remaining_y) < magnitude(story_portrait_motion_.step_y)) {
    story_portrait_motion_.step_y = remaining_y;
  }
  actor.x += story_portrait_motion_.step_x;
  actor.y += story_portrait_motion_.step_y;
  if (actor.x == story_portrait_motion_.target_x &&
      actor.y == story_portrait_motion_.target_y) {
    story_portrait_motion_ = {};
  }
}

void StoryRuntime::begin_story_portrait_dismissal(
    std::uint16_t unit_id) noexcept {
  const auto slot = find_story_portrait_actor_slot(unit_id);
  // 0x432AA1 returns 0xff when the record does not exist, in which case
  // 0x433070 performs no presentation work and returns immediately.
  if (slot < 0) return;
  story_portrait_dismissal_ = {};
  story_portrait_dismissal_.active = true;
  story_portrait_dismissal_.slot = slot;
  story_portrait_dismissal_.unit_id = unit_id;
  story_portrait_dismissal_.frame = 0;
  story_portrait_dismissal_.next_tick_ms = update_ms_ + kNativeTickMs;
}

void StoryRuntime::advance_story_portrait_dismissal_tick() noexcept {
  const auto slot = story_portrait_dismissal_.slot;
  if (!story_portrait_dismissal_.active || slot < 0 ||
      slot >= kMaxStoryPortraitActors ||
      story_portrait_actors_[slot].unit_id != story_portrait_dismissal_.unit_id) {
    story_portrait_dismissal_ = {};
    return;
  }

  if (story_portrait_dismissal_.frame + 1 < 0x10) {
    ++story_portrait_dismissal_.frame;
    story_portrait_dismissal_.next_tick_ms =
        update_ms_ + kNativeTickMs;
    return;
  }

  // 0x433070 performs the final portrait blit, removes the record and clears
  // all three native dwords after the sixteenth one-tick presentation frame.
  story_portrait_actors_[slot] = {};
  story_portrait_dismissal_ = {};
  if (started_ && !complete_ && !dialogue_visible_ && !choice_visible_ &&
      unsupported_opcode_ < 0) {
    run_until_block();
  }
}

void StoryRuntime::apply_story_text_44(const Instruction& instruction) noexcept {
  const auto* raw = argument_string(instruction);
  const auto first = argument_word(instruction, 0x26, 0);
  const auto second = argument_word(instruction, 0x26, 1);
  const auto third = argument_word(instruction, 0x26, 2);
  if (raw == nullptr || (first & 0xffffu) == 0x8000u ||
      (second & 0xffffu) == 0x8000u || (third & 0xffffu) == 0x8000u) {
    unsupported_opcode_ = 44;
    return;
  }
  const auto normalize = [](std::uint32_t value) noexcept {
    return (value & 0xffffu) == 0xffffu ? 0u : value & 0xffffu;
  };
  const auto clear_text = normalize(first) == 0;
  const auto advance_row = normalize(second) != 0;
  const auto wait_for_reader = normalize(third) != 0;

  // 0x4327EF advances the row before testing the 0x1B7 overflow boundary.
  if (advance_row) story_text_y_ += 0x18;
  if (clear_text || (advance_row && story_text_y_ > 0x1b7)) {
    story_text_rows_.clear();
    story_text_x_ = 8;
    story_text_y_ = 0x170;
  }

  auto text = *raw;
  const auto boundary = text.find(std::string{static_cast<char>(10), '&'});
  if (boundary != std::string::npos) text.resize(boundary);
  if (!text.empty() && text.back() == '\n') text.pop_back();

  std::size_t start = 0;
  while (start <= text.size()) {
    const auto newline = text.find('\n', start);
    const auto end = newline == std::string::npos ? text.size() : newline;
    StoryTextRowState row;
    row.x = 8;
    row.y = story_text_y_;
    row.text.assign(text, start, end - start);
    story_text_rows_.push_back(std::move(row));
    if (newline == std::string::npos) break;
    story_text_y_ += 0x18;
    start = newline + 1;
  }
  story_text_x_ = 8;

  if (wait_for_reader) {
    // Default native message speed 1 selects the ten-tick 0x42C646 path.
    story_text_wait_active_ = true;
    story_text_wait_deadline_ms_ = update_ms_ + 10u * kNativeTickMs;
  }
}

void StoryRuntime::finish_story_text_wait() noexcept {
  if (!story_text_wait_active_) return;
  story_text_wait_active_ = false;
  story_text_wait_deadline_ms_ = 0;
  if (started_ && !complete_ && !dialogue_visible_ && !choice_visible_ &&
      unsupported_opcode_ < 0) {
    run_until_block();
  }
}

void StoryRuntime::begin_story_palette_fade(bool fade_in) noexcept {
  // 0x41E405 fades the native palette from black in ten increments. 0x41E231(1)
  // performs the reverse eleven-step fade to black. The script interpreter is
  // blocked until this palette transaction reaches its endpoint.
  palette_fade_active_ = true;
  palette_fade_in_ = fade_in;
  palette_brightness_ = fade_in ? 0 : 100;
}

void StoryRuntime::update_story_palette_fade(std::uint32_t now_ms) noexcept {
  (void)now_ms;
  if (!palette_fade_active_) return;
  if (palette_fade_in_) {
    palette_brightness_ = std::min(100, palette_brightness_ + 10);
    if (palette_brightness_ >= 100) palette_fade_active_ = false;
  } else {
    palette_brightness_ = std::max(0, palette_brightness_ - 10);
    if (palette_brightness_ <= 0) palette_fade_active_ = false;
  }
  if (!palette_fade_active_ && !story_tick_wait_active_ && started_ &&
      !complete_ && !dialogue_visible_ && !choice_visible_ &&
      !party_selection_pending_ && unsupported_opcode_ < 0) {
    run_until_block();
  }
}

void StoryRuntime::begin_battle_condition_26(
    const Instruction& instruction) noexcept {
  const auto* source = argument_string(instruction);
  if (source == nullptr) {
    unsupported_opcode_ = 26;
    return;
  }

  battle_condition_ = {};
  battle_condition_.active = false;

  // The native loop consumes at most thirty bytes per row, forcing two leading
  // spaces and treating LF as a row terminator.
  std::size_t cursor = 0;
  while (cursor < source->size()) {
    std::string line(2, ' ');
    while (line.size() < 0x1e && cursor < source->size()) {
      const auto value = (*source)[cursor++];
      if (value == static_cast<char>(0x0a)) break;
      line.push_back(value);
    }
    battle_condition_.lines.push_back(std::move(line));
  }
  start_battle_condition_presentation(true);
}

void StoryRuntime::start_battle_condition_presentation(
    bool resume_script) noexcept {
  battle_condition_.active = true;
  battle_condition_.phase = 1;
  battle_condition_resume_script_ = resume_script;
  // 0x44BD27 derives the panel size from the full native viewport width,
  // not from the title font or a host preference. A 20-column battlefield is
  // 960 pixels wide and therefore selects the 64-pixel font.
  const auto viewport_width =
      static_cast<std::uint32_t>(battle_width_) * 0x30u;
  battle_condition_.font_size =
      viewport_width < 0x2d0u ? 0x20 : viewport_width < 0x3c0u ? 0x30 : 0x40;
  battle_condition_.next_y =
      0x48 + 0x10 + battle_condition_.font_size;
  battle_condition_.next_tick_ms = update_ms_ + kBattleConditionTicks * kNativeTickMs;
  battle_condition_.line_index = 0;
  battle_condition_.rows.clear();

  // Captured GBK bytes at 0x48E1D4: "victory conditions".
  static constexpr std::array<char, 8> kTitle{{
      static_cast<char>(0xca), static_cast<char>(0xa4),
      static_cast<char>(0xc0), static_cast<char>(0xfb),
      static_cast<char>(0xcc), static_cast<char>(0xf5),
      static_cast<char>(0xbc), static_cast<char>(0xfe)}};
  StoryBattleConditionRowState title;
  title.y = 0x48;
  title.height = battle_condition_.font_size;
  title.role = 0;
  title.text.assign(kTitle.data(), kTitle.size());
  battle_condition_.rows.push_back(std::move(title));
}

bool StoryRuntime::show_battle_condition() noexcept {
  if (scene_mode_ != 3 || battle_condition_.active ||
      battle_condition_.lines.empty()) {
    return false;
  }
  reset_battle_interaction();
  start_battle_condition_presentation(false);
  return true;
}

void StoryRuntime::advance_battle_condition_tick() noexcept {
  if (!battle_condition_.active) return;
  switch (battle_condition_.phase) {
    case 1: {
      if (!battle_condition_.lines.empty()) {
        StoryBattleConditionRowState row;
        row.y = battle_condition_.next_y;
        row.height = battle_condition_.font_size;
        row.role = 1;
        row.text = battle_condition_.lines.front();
        battle_condition_.rows.push_back(std::move(row));
        battle_condition_.next_y += 0x10 + battle_condition_.font_size;
        battle_condition_.phase = 2;
      } else {
        // With no body rows, the NUL branch advances the title rectangle by
        // 0x40 + size before drawing the formatted turn-limit row.
        StoryBattleConditionRowState row;
        row.y = 0x48 + 0x40 + battle_condition_.font_size;
        row.height = battle_condition_.font_size;
        row.role = 2;
        static constexpr std::array<char, 10> kLimitPrefix{{
            static_cast<char>(0xcf), static_cast<char>(0xde),
            static_cast<char>(0xd6), static_cast<char>(0xc6),
            static_cast<char>(0xbb), static_cast<char>(0xd8),
            static_cast<char>(0xba), static_cast<char>(0xcf),
            static_cast<char>(0xca), static_cast<char>(0xfd)}};
        row.text.assign(kLimitPrefix.data(), kLimitPrefix.size());
        auto number = std::to_string(static_cast<unsigned>(battle_turn_limit_));
        if (number.size() < 3) row.text.append(3 - number.size(), ' ');
        row.text += number;
        battle_condition_.rows.push_back(std::move(row));
        battle_condition_.phase = 3;
      }
      battle_condition_.next_tick_ms =
          update_ms_ + kBattleConditionTicks * kNativeTickMs;
      return;
    }
    case 2:
      ++battle_condition_.line_index;
      if (battle_condition_.line_index < battle_condition_.lines.size()) {
        StoryBattleConditionRowState row;
        row.y = battle_condition_.next_y;
        row.height = battle_condition_.font_size;
        row.role = 1;
        row.text = battle_condition_.lines[battle_condition_.line_index];
        battle_condition_.rows.push_back(std::move(row));
        battle_condition_.next_y += 0x10 + battle_condition_.font_size;
      } else {
        StoryBattleConditionRowState row;
        // The previous row advanced by 0x10 + size. The terminal NUL branch
        // then advances by another 0x40 + size, leaving +0x30 from next_y.
        row.y = battle_condition_.next_y + 0x30;
        row.height = battle_condition_.font_size;
        row.role = 2;
        static constexpr std::array<char, 10> kLimitPrefix{{
            static_cast<char>(0xcf), static_cast<char>(0xde),
            static_cast<char>(0xd6), static_cast<char>(0xc6),
            static_cast<char>(0xbb), static_cast<char>(0xd8),
            static_cast<char>(0xba), static_cast<char>(0xcf),
            static_cast<char>(0xca), static_cast<char>(0xfd)}};
        row.text.assign(kLimitPrefix.data(), kLimitPrefix.size());
        auto number = std::to_string(static_cast<unsigned>(battle_turn_limit_));
        if (number.size() < 3) row.text.append(3 - number.size(), ' ');
        row.text += number;
        battle_condition_.rows.push_back(std::move(row));
        battle_condition_.phase = 3;
      }
      battle_condition_.next_tick_ms =
          update_ms_ + kBattleConditionTicks * kNativeTickMs;
      return;
    case 3:
      // 0x42C646(0x14) contributes a second twenty-tick hold before the
      // battlefield strips are restored and script execution resumes.
      battle_condition_.phase = 4;
      battle_condition_.next_tick_ms =
          update_ms_ + kBattleConditionTicks * kNativeTickMs;
      return;
    case 4:
      finish_battle_condition();
      return;
    default:
      return;
  }
}

void StoryRuntime::finish_battle_condition() noexcept {
  const auto resume_script = battle_condition_resume_script_;
  battle_condition_resume_script_ = true;
  battle_condition_.active = false;
  battle_condition_.phase = 0;
  battle_condition_.next_tick_ms = 0;
  battle_condition_.font_size = 0;
  battle_condition_.next_y = 0;
  battle_condition_.line_index = 0;
  battle_condition_.rows.clear();
  if (resume_script && started_ && !complete_ && !dialogue_visible_ &&
      !choice_visible_ &&
      !party_selection_pending_ && unsupported_opcode_ < 0) {
    run_until_block();
  }
}

void StoryRuntime::project_actor(StoryActorState* actor) noexcept {
  if (actor == nullptr) return;
  // 0x4272C5, canonical mode-2 projection used by R_00's scene 30 entry.
  actor->screen_x = 312 + 8 * (actor->cell_x - actor->cell_y);
  actor->screen_y = 4 * (actor->cell_x + actor->cell_y) - 216;
}

void StoryRuntime::project_story_map_effect(
    StoryMapEffectState* effect) noexcept {
  if (effect == nullptr) return;
  // 0x4272C5 scene-origin projection recovered from the complete R_00
  // 0x49CF68 records.
  effect->screen_x =
      312 + 8 * (static_cast<std::int32_t>(effect->x) -
                 static_cast<std::int32_t>(effect->y));
  effect->screen_y =
      4 * (static_cast<std::int32_t>(effect->x) +
           static_cast<std::int32_t>(effect->y)) - 216;
}

std::uint16_t StoryRuntime::resource_for_unit(std::uint16_t unit_id) noexcept {
  switch (unit_id) {
    case 0:
      return 0;
    case 157:
      return 315;
    case 181:
      return 339;
    case 182:
      return 340;
    default:
      return 0;
  }
}

std::uint16_t StoryRuntime::unit_for_speaker(const std::string& speaker) noexcept {
  // 0x41EEC0 scans all 512 character records and compares the NUL-terminated
  // source name at +8 byte-for-byte.
  for (std::size_t index = 0; index < characters_.size(); ++index) {
    const auto& character = characters_[index];
    std::size_t length = 0;
    while (length < 0x2f && character[8 + length] != 0) ++length;
    if (length != speaker.size()) continue;
    bool matches = true;
    for (std::size_t offset = 0; offset < length; ++offset) {
      if (character[8 + offset] !=
          static_cast<std::uint8_t>(speaker[offset])) {
        matches = false;
        break;
      }
    }
    if (matches) return static_cast<std::uint16_t>(index);
  }
  return 0xffff;
}

std::uint16_t StoryRuntime::resolve_portrait_for_record(
    std::uint16_t identity, std::uint32_t stored_portrait,
    std::int32_t chapter_phase, std::uint8_t flags) noexcept {
  // 0x4075A7. The common +0x11 byte selects chapter-specific expression
  // portraits and five identity-specific substitutions.
  const auto low = static_cast<std::uint8_t>(flags & 0x0fu);
  if (identity == 0) {
    if (chapter_phase < 2) {
      return low >= 1 && low <= 3 ? low : 0;
    }
    return low >= 1 && low <= 3 ? static_cast<std::uint16_t>(low + 4u)
                                : static_cast<std::uint16_t>(4);
  }
  if (identity == 1) {
    if (low == 4) return 0xe0;
    if ((flags & 0x80u) == 0) return 0xdf;
  } else if (identity == 0x23 && (flags & 0x10u) != 0) {
    return 0xd6;
  } else if (identity == 8 && (flags & 0x20u) != 0) {
    return 0xe2;
  } else if (identity == 4 && (flags & 0x40u) != 0) {
    return 0xe3;
  }
  return static_cast<std::uint16_t>(stored_portrait + 7u);
}

std::uint16_t StoryRuntime::portrait_for_unit(std::uint16_t unit_id) const noexcept {
  if (unit_id >= characters_.size()) return 0;
  const auto& character = characters_[unit_id];
  const auto identity = static_cast<std::uint16_t>(
      (static_cast<std::uint16_t>(character[0]) |
       (static_cast<std::uint16_t>(character[1]) << 8)) &
      0x0fffu);
  const auto stored = static_cast<std::uint32_t>(character[4]) |
                      (static_cast<std::uint32_t>(character[5]) << 8) |
                      (static_cast<std::uint32_t>(character[6]) << 16) |
                      (static_cast<std::uint32_t>(character[7]) << 24);
  return resolve_portrait_for_record(
      identity, stored, chapter_phase_, story_portrait_flags_);
}

void StoryRuntime::begin_dialogue(const std::string& raw,
                                  std::int32_t speaker_override) noexcept {
  dialogue_battle_text_ = false;
  ++dialogue_serial_;
  dialogue_speaker_override_ = speaker_override;
  dialogue_lines_.clear();
  std::size_t position = 0;
  while (position < raw.size()) {
    DialogueLine line;
    if (raw[position] == '&') {
      const auto newline = raw.find('\n', position + 1);
      const auto end = newline == std::string::npos ? raw.size() : newline;
      line.speaker.assign(raw, position + 1, end - position - 1);
      position = newline == std::string::npos ? raw.size() : newline + 1;
    }
    const auto next = raw.find("\n&", position);
    if (next == std::string::npos) {
      line.text.assign(raw, position, std::string::npos);
      position = raw.size();
    } else {
      line.text.assign(raw, position, next - position);
      position = next + 1;
    }
    while (!line.text.empty() && line.text.back() == '\n') line.text.pop_back();
    if (!line.speaker.empty() || !line.text.empty()) {
      dialogue_lines_.push_back(std::move(line));
    }
  }
  if (dialogue_lines_.empty()) {
    DialogueLine line;
    line.text = raw;
    dialogue_lines_.push_back(std::move(line));
  }
  dialogue_index_ = 0;
  dialogue_visible_ = true;
  select_dialogue_line(0);
}

void StoryRuntime::begin_battle_message(const std::string& raw,
                                        std::uint16_t first_unit,
                                        std::uint16_t second_unit) noexcept {
  auto speaker_unit = second_unit;
  auto slot = -1;
  for (const auto unit_id : {first_unit, second_unit}) {
    if (unit_id == 0xffff || unit_id >= 0x200) continue;
    const auto found = std::find_if(
        battle_actors_.begin(), battle_actors_.end(),
        [unit_id](const StoryBattleActorState& actor) {
          return actor.unit_id == unit_id && actor.status_class == 2;
        });
    if (found == battle_actors_.end()) continue;
    slot = static_cast<std::int32_t>(found - battle_actors_.begin());
    speaker_unit = unit_id;
    break;
  }
  if (slot >= 0) {
    reset_battle_interaction();
    const auto& actor = battle_actors_[slot];
    const auto steps = battle_camera_path(actor.x, actor.y, true);
    if (!steps.empty()) {
      battle_camera_x_ = steps.back().x;
      battle_camera_y_ = steps.back().y;
    }
  }
  begin_dialogue(raw, speaker_unit == 0xffff ? -1 : speaker_unit);
  dialogue_battle_text_ = true;
}

void StoryRuntime::begin_battle_message_for_testing(
    const std::string& raw, std::uint16_t first_unit,
    std::uint16_t second_unit) noexcept {
  begin_battle_message(raw, first_unit, second_unit);
}

void StoryRuntime::begin_choice(const Instruction& instruction) noexcept {
  choice_options_.clear();
  const auto* text = argument_string(instruction);
  if (text != nullptr) {
    std::size_t position = 0;
    while (position <= text->size() && choice_options_.size() < 3) {
      const auto newline = text->find('\n', position);
      const auto end = newline == std::string::npos ? text->size() : newline;
      if (position < end && (*text)[position] == '&') break;
      std::string line = text->substr(position, end - position);
      choice_options_.push_back(std::to_string(choice_options_.size() + 1) + "." + line);
      if (newline == std::string::npos) break;
      position = newline + 1;
      if (position < text->size() && (*text)[position] == '&') break;
    }
  }
  if (choice_options_.empty()) {
    unsupported_opcode_ = 18;
    return;
  }
  choice_visible_ = true;
  choice_pressed_ = -1;
  choice_pending_ = -1;
  selected_choice_ = -1;
  choice_reveal_started_ms_ = update_ms_;
  // 0x411DB9 passes tag 2 to 0x42DE12 as the FACE character index, not as an
  // initial choice row. The native panel starts with no hovered row and only
  // selects after the pointer enters one of the 0x120x0x12 row rectangles.
  const auto portrait = argument_word(instruction, 0x02);
  choice_portrait_ = portrait < 0x8000 ? static_cast<std::int32_t>(portrait) : 0;
  choice_hovered_ = -1;
}

void StoryRuntime::commit_choice(std::int32_t index) noexcept {
  if (!choice_visible_ || index < 0 || index >= static_cast<std::int32_t>(choice_options_.size())) {
    choice_pending_ = -1;
    return;
  }
  choice_pending_ = -1;
  selected_choice_ = index;
  choice_visible_ = false;
  choice_hovered_ = -1;
  choice_pressed_ = -1;
  choice_reveal_started_ms_ = 0;
  if (choice_node_ != nullptr) {
    execution_frames_.push_back({&choice_node_->body, 0});
  }
  choice_node_ = nullptr;
  choice_options_.clear();
  run_until_block();
}

void StoryRuntime::select_dialogue_line(std::size_t index) noexcept {
  select_dialogue_line(index, update_ms_);
}

void StoryRuntime::select_dialogue_line(std::size_t index,
                                        std::uint32_t started_ms) noexcept {
  if (index >= dialogue_lines_.size()) return;
  dialogue_index_ = index;
  const auto& line = dialogue_lines_[index];
  const auto unit = dialogue_speaker_override_ >= 0
                        ? static_cast<std::uint16_t>(dialogue_speaker_override_)
                        : unit_for_speaker(line.speaker);
  dialogue_character_active_ = unit < 0x200;
  dialogue_character_unit_ = unit;
  // 0x42D5F1 toggles the horizontal pane whenever the resolved character
  // record changes, and forces the left pane for character zero.
  if (dialogue_last_speaker_unit_ != unit) {
    dialogue_left_pane_ = !dialogue_left_pane_;
    dialogue_last_speaker_unit_ = unit;
  }
  if (unit == 0) dialogue_left_pane_ = true;
  dialogue_portrait_ = portrait_for_unit(unit);
  display_speaker_.clear();
  if (unit < characters_.size()) {
    const auto& character = characters_[unit];
    // 0x407757 copies the source name at +8 to the display buffer at +0x37,
    // omitting ASCII digits and stopping after fifteen bytes.
    for (std::size_t offset = 8;
         offset < character.size() && character[offset] != 0 &&
         display_speaker_.size() < 15;
         ++offset) {
      const auto value = static_cast<char>(character[offset]);
      if (!is_ascii_digit(value)) display_speaker_.push_back(value);
    }
  }
  dialogue_text_page_start_ = 0;
  dialogue_text_started_ms_ = started_ms;
  // 0x42CB6D and 0x4327EF read the environment object at DAT_004B0770 for
  // both the paced-text flag and the message-speed switch. Bit 0x0800,
  // exposed as "conversation window does not close automatically", forces the
  // blocking speed-three branch.
  dialogue_text_speed_ = static_cast<std::uint8_t>(message_speed_);
  dialogue_text_paced_ = message_speed_ != 0;
  const auto key_word = static_cast<std::uint16_t>(scenario_config_[0]) |
                        (static_cast<std::uint16_t>(scenario_config_[1]) << 8);
  if (keep_dialogue_open_ || (key_word & 0x0800u) != 0) {
    dialogue_text_speed_ = 3;
  }
  const auto page = text_page(line.text, 0,
                              dialogue_rows(dialogue_character_active_));
  dialogue_text_ticks_ = dialogue_page_tick_count(
      line.text, page, dialogue_text_paced_);
  dialogue_text_complete_ms_ =
      started_ms + (dialogue_text_paced_
                        ? dialogue_text_ticks_ * kNativeClockTickMs
                        : 0u);
  dialogue_text_skipped_ = false;
}

void StoryRuntime::advance_dialogue_page(std::uint32_t started_ms) noexcept {
  if (!dialogue_visible_ || dialogue_index_ >= dialogue_lines_.size()) return;
  const auto& text = dialogue_lines_[dialogue_index_].text;
  const auto page = text_page(text, dialogue_text_page_start_,
                              dialogue_rows(dialogue_character_active_));
  if (page.end >= text.size()) return;
  dialogue_text_page_start_ = page.end;
  const auto next = text_page(text, dialogue_text_page_start_,
                              dialogue_rows(dialogue_character_active_));
  dialogue_text_started_ms_ = started_ms;
  dialogue_text_ticks_ =
      dialogue_page_tick_count(text, next, dialogue_text_paced_);
  dialogue_text_complete_ms_ =
      started_ms + (dialogue_text_paced_
                        ? dialogue_text_ticks_ * kNativeClockTickMs
                        : 0u);
  dialogue_text_skipped_ = false;
}

void StoryRuntime::update_dialogue_text(std::uint32_t now_ms) noexcept {
  while (dialogue_visible_ && dialogue_index_ < dialogue_lines_.size()) {
    // 0x42C733 blocks indefinitely in speed three; only a pointer event may
    // advance the page. Other modes use the native 15/10/20-tick waits.
    if (dialogue_text_speed_ == 3) {
      if (dialogue_text_complete()) cursor_mode_ = 3;
      return;
    }
    if (static_cast<std::int32_t>(now_ms - dialogue_text_complete_ms_) < 0) return;
    if (dialogue_text_complete()) cursor_mode_ = 1;
    const auto wait_ms = dialogue_text_paragraph_ticks(dialogue_text_speed_) *
                         kNativeClockTickMs;
    const auto deadline = dialogue_text_complete_ms_ + wait_ms;
    if (static_cast<std::int32_t>(now_ms - deadline) < 0) return;

    const auto& text = dialogue_lines_[dialogue_index_].text;
    const auto page = text_page(text, dialogue_text_page_start_,
                                dialogue_rows(dialogue_character_active_));
    if (page.end < text.size()) {
      advance_dialogue_page(deadline);
      continue;
    }
    if (dialogue_index_ + 1 < dialogue_lines_.size()) {
      select_dialogue_line(dialogue_index_ + 1, deadline);
      continue;
    }

    dialogue_visible_ = false;
    dialogue_lines_.clear();
    dialogue_index_ = 0;
    dialogue_speaker_override_ = -1;
    dialogue_text_page_start_ = 0;
    dialogue_text_started_ms_ = 0;
    dialogue_text_complete_ms_ = 0;
    dialogue_text_ticks_ = 0;
    dialogue_text_speed_ = 0;
    dialogue_text_paced_ = false;
    dialogue_text_skipped_ = false;
    display_speaker_.clear();
    if (started_ && !complete_ && !choice_visible_ &&
        !party_selection_pending_ && !battle_condition_.active &&
        unsupported_opcode_ < 0) {
      run_until_block();
    }
    return;
  }
}

void StoryRuntime::advance_dialogue() noexcept {
  if (battle_condition_.active) return;
  if (!dialogue_visible_) {
    finish_story_text_wait();
    return;
  }
  if (!dialogue_text_complete()) {
    dialogue_text_skipped_ = true;
    dialogue_text_complete_ms_ = update_ms_;
    return;
  }
  const auto& text = dialogue_lines_[dialogue_index_].text;
  const auto page = text_page(text, dialogue_text_page_start_,
                              dialogue_rows(dialogue_character_active_));
  if (page.end < text.size()) {
    advance_dialogue_page(update_ms_);
    return;
  }
  if (dialogue_index_ + 1 < dialogue_lines_.size()) {
    select_dialogue_line(dialogue_index_ + 1);
    return;
  }
  dialogue_visible_ = false;
  dialogue_lines_.clear();
  dialogue_index_ = 0;
  dialogue_speaker_override_ = -1;
  dialogue_text_page_start_ = 0;
  dialogue_text_started_ms_ = 0;
  dialogue_text_complete_ms_ = 0;
  dialogue_text_ticks_ = 0;
  dialogue_text_speed_ = 0;
  dialogue_text_paced_ = false;
  dialogue_text_skipped_ = false;
  display_speaker_.clear();
  run_until_block();
}

const StoryInventoryItemState& StoryRuntime::inventory_item(
    std::int32_t index) const noexcept {
  if (index < 0 || index >= static_cast<std::int32_t>(inventory_items_.size())) {
    return inventory_items_.front();
  }
  return inventory_items_[static_cast<std::size_t>(index)];
}

std::uint8_t StoryRuntime::consumable_stock(std::int32_t item_id) const noexcept {
  const auto index = static_cast<std::size_t>((item_id + 0xa9) & 0xff);
  return index < consumable_stock_.size() ? consumable_stock_[index] : 0xff;
}

std::uint8_t StoryRuntime::scenario_config_byte(std::int32_t index) const noexcept {
  return index >= 0 && index < static_cast<std::int32_t>(scenario_config_.size())
             ? scenario_config_[static_cast<std::size_t>(index)]
             : 0;
}

std::uint8_t StoryRuntime::svcmn_e5s_byte(std::int32_t index) const noexcept {
  return index >= 0 && index < static_cast<std::int32_t>(svcmn_e5s_.size())
             ? svcmn_e5s_[static_cast<std::size_t>(index)]
             : 0;
}

bool StoryRuntime::item_discovered(std::int32_t index) const noexcept {
  return index >= 0 &&
         index < static_cast<std::int32_t>(item_discovered_.size()) &&
         item_discovered_[static_cast<std::size_t>(index)] != 0;
}

std::uint8_t StoryRuntime::item_definition_byte(
    std::int32_t item, std::int32_t offset) const noexcept {
  if (item < 0 || item >= static_cast<std::int32_t>(item_definitions_.size()) ||
      offset < 0 || offset >= static_cast<std::int32_t>(kItemDefinitionSize)) {
    return 0;
  }
  return item_definitions_[static_cast<std::size_t>(item)]
                          [static_cast<std::size_t>(offset)];
}

std::uint8_t StoryRuntime::victory_reward_item_id(
    std::int32_t index) const noexcept {
  return index >= 0 && index < 3
             ? victory_reward_item_ids_[static_cast<std::size_t>(index)]
             : 0xff;
}

std::int32_t StoryRuntime::actor_count() const noexcept {
  return static_cast<std::int32_t>(
      std::count_if(actors_.begin(), actors_.end(), [](const auto& actor) {
        return actor.active;
      }));
}

std::int32_t StoryRuntime::effect_count() const noexcept {
  return static_cast<std::int32_t>(effects_.size());
}

const StoryEffectState& StoryRuntime::effect(std::int32_t index) const noexcept {
  static const StoryEffectState empty;
  return index >= 0 && index < static_cast<std::int32_t>(effects_.size())
             ? effects_[index]
             : empty;
}

const StoryMapEffectState& StoryRuntime::story_map_effect(
    std::int32_t index) const noexcept {
  static const StoryMapEffectState empty;
  return index >= 0 &&
                 index < static_cast<std::int32_t>(story_map_effects_.size())
             ? story_map_effects_[index]
             : empty;
}

std::int32_t StoryRuntime::action_count() const noexcept {
  return static_cast<std::int32_t>(actions_.size());
}

const StoryActionState& StoryRuntime::action(std::int32_t index) const noexcept {
  static const StoryActionState empty;
  return index >= 0 && index < static_cast<std::int32_t>(actions_.size())
             ? actions_[index]
             : empty;
}

std::int32_t StoryRuntime::retirement_count() const noexcept {
  return static_cast<std::int32_t>(retirements_.size());
}

const StoryRetirementState& StoryRuntime::retirement(std::int32_t index) const noexcept {
  static const StoryRetirementState empty;
  return index >= 0 && index < static_cast<std::int32_t>(retirements_.size())
             ? retirements_[index]
             : empty;
}

std::int32_t StoryRuntime::orientation_count() const noexcept {
  return static_cast<std::int32_t>(orientations_.size());
}

const StoryOrientationState& StoryRuntime::orientation(std::int32_t index) const noexcept {
  static const StoryOrientationState empty;
  return index >= 0 && index < static_cast<std::int32_t>(orientations_.size())
             ? orientations_[index]
             : empty;
}

std::int32_t StoryRuntime::scenario_text_size() const noexcept {
  return static_cast<std::int32_t>(scenario_text_.size());
}

const StoryActorState& StoryRuntime::actor(std::int32_t index) const noexcept {
  static const StoryActorState empty{};
  return index >= 0 && index < kMaxActors ? actors_[index] : empty;
}

const StoryPortraitActorState& StoryRuntime::story_portrait_actor(
    std::int32_t slot) const noexcept {
  static const StoryPortraitActorState empty{};
  return slot >= 0 && slot < kMaxStoryPortraitActors
             ? story_portrait_actors_[slot]
             : empty;
}

std::int32_t StoryRuntime::story_portrait_for_unit(
    std::uint16_t unit_id) const noexcept {
  // Unit information (0x45C697), story-picture records (0x431E13) and the
  // other character portrait callers all pass the retained record to
  // 0x4075A7. Keep this entry point on that complete selector rather than the
  // early stored-portrait-only approximation.
  return static_cast<std::int32_t>(portrait_for_unit(unit_id));
}

std::int32_t StoryRuntime::story_text_row_count() const noexcept {
  return static_cast<std::int32_t>(story_text_rows_.size());
}

const StoryTextRowState& StoryRuntime::story_text_row(
    std::int32_t index) const noexcept {
  static const StoryTextRowState empty{};
  return index >= 0 && index < static_cast<std::int32_t>(story_text_rows_.size())
             ? story_text_rows_[static_cast<std::size_t>(index)]
             : empty;
}

std::int32_t StoryRuntime::battle_condition_row_count() const noexcept {
  return static_cast<std::int32_t>(battle_condition_.rows.size());
}

const StoryBattleConditionRowState& StoryRuntime::battle_condition_row(
    std::int32_t index) const noexcept {
  static const StoryBattleConditionRowState empty{};
  return index >= 0 &&
                 index < static_cast<std::int32_t>(battle_condition_.rows.size())
             ? battle_condition_.rows[static_cast<std::size_t>(index)]
             : empty;
}

const StoryBattleActorState& StoryRuntime::battle_actor(
    std::int32_t slot) const noexcept {
  static const StoryBattleActorState empty{};
  return slot >= 0 && slot < static_cast<std::int32_t>(battle_actors_.size())
             ? battle_actors_[slot]
             : empty;
}

std::int32_t StoryRuntime::battle_actor_visibility_state(
    std::int32_t slot) const noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return -1;
  }
  const auto& bytes = battle_actors_[static_cast<std::size_t>(slot)].bytes;
  return static_cast<std::int32_t>(
      static_cast<std::uint32_t>(bytes[0x20]) |
      (static_cast<std::uint32_t>(bytes[0x21]) << 8) |
      (static_cast<std::uint32_t>(bytes[0x22]) << 16) |
      (static_cast<std::uint32_t>(bytes[0x23]) << 24));
}

std::uint8_t StoryRuntime::battle_occupancy(std::int32_t index) const noexcept {
  return index >= 0 && index < static_cast<std::int32_t>(battle_occupancy_.size())
             ? battle_occupancy_[index]
             : 0xff;
}

std::uint8_t StoryRuntime::battle_terrain_at(std::int32_t index) const noexcept {
  return index >= 0 && index < static_cast<std::int32_t>(battle_terrain_.size())
             ? battle_terrain_[index]
             : 0xff;
}

std::int32_t StoryRuntime::battle_move_cell(std::int32_t index) const noexcept {
  return index >= 0 && index < static_cast<std::int32_t>(battle_move_cells_.size())
             ? battle_move_cells_[index] != 0 ? 1 : 0
             : 0;
}

std::int32_t StoryRuntime::battle_attack_cell(std::int32_t index) const noexcept {
  return index >= 0 && index < static_cast<std::int32_t>(battle_attack_cells_.size())
             ? battle_attack_cells_[index] != 0 ? 1 : 0
             : 0;
}

std::int32_t StoryRuntime::battle_actor_draw_x(std::int32_t slot) const noexcept {
  if (motion_.active && motion_.battle_slot == slot) {
    return battle_actor_draw_x_;
  }
  if (battle_phase_ == 5 && slot == battle_selected_slot_) {
    static constexpr std::array<int, 4> kDx{{0, 8, 0, -8}};
    return battle_actor(slot).x * 0x30 + kDx[battle_actor(slot).direction & 3];
  }
  return battle_phase_ == 2 && slot == battle_selected_slot_
             ? battle_actor_draw_x_
             : battle_actor(slot).x < battle_width_ ? battle_actor(slot).x * 0x30 : -0x30;
}

std::int32_t StoryRuntime::battle_actor_draw_y(std::int32_t slot) const noexcept {
  if (motion_.active && motion_.battle_slot == slot) {
    return battle_actor_draw_y_;
  }
  if (battle_phase_ == 5 && slot == battle_selected_slot_) {
    static constexpr std::array<int, 4> kDy{{-8, 0, 8, 0}};
    return battle_actor(slot).y * 0x30 + kDy[battle_actor(slot).direction & 3];
  }
  return battle_phase_ == 2 && slot == battle_selected_slot_
             ? battle_actor_draw_y_
             : battle_actor(slot).y < battle_height_ ? battle_actor(slot).y * 0x30 : -0x30;
}

std::int32_t StoryRuntime::battle_actor_frame(std::int32_t slot) const noexcept {
  if (motion_.active && motion_.battle_slot == slot) {
    return battle_actor_frame_;
  }
  if (battle_phase_ == 5 && slot == battle_selected_slot_) {
    return 3;
  }
  return battle_phase_ == 2 && slot == battle_selected_slot_
             ? battle_actor_frame_
             : -1;
}

std::int32_t StoryRuntime::battle_attack_step() const noexcept {
  return battle_attack_frame_offset_ < battle_attack_frames_.size()
             ? battle_attack_frames_[battle_attack_frame_offset_].step
             : -1;
}

std::int32_t StoryRuntime::battle_attack_frame_count() const noexcept {
  return static_cast<std::int32_t>(battle_attack_frames_.size());
}

std::int32_t StoryRuntime::battle_attack_frame_step(std::int32_t index) const noexcept {
  return index >= 0 && index < static_cast<std::int32_t>(battle_attack_frames_.size())
             ? battle_attack_frames_[index].step
             : -1;
}

std::int32_t StoryRuntime::battle_attack_frame_hold(std::int32_t index) const noexcept {
  return index >= 0 && index < static_cast<std::int32_t>(battle_attack_frames_.size())
             ? battle_attack_frames_[index].hold_ticks
             : 0;
}

std::int32_t StoryRuntime::battle_attack_attacker_visual() const noexcept {
  return battle_attack_frame_offset_ < battle_attack_frames_.size()
             ? battle_attack_frames_[battle_attack_frame_offset_].attacker_visual
             : 0;
}

std::int32_t StoryRuntime::battle_attack_attacker_frame() const noexcept {
  return battle_attack_frame_offset_ < battle_attack_frames_.size()
             ? battle_attack_frames_[battle_attack_frame_offset_].attacker_frame
             : -1;
}

std::int32_t StoryRuntime::battle_attack_attacker_flash_count() const noexcept {
  return battle_attack_frame_offset_ < battle_attack_frames_.size()
             ? battle_attack_frames_[battle_attack_frame_offset_].attacker_flash_count
             : 0;
}

std::int32_t StoryRuntime::battle_attack_attacker_flash(
    std::int32_t index) const noexcept {
  return battle_attack_frame_offset_ < battle_attack_frames_.size() &&
                 index >= 0 && index < 6
             ? battle_attack_frames_[battle_attack_frame_offset_].attacker_flash[index]
             : 0;
}

std::int32_t StoryRuntime::battle_attack_defender_visual() const noexcept {
  return battle_attack_frame_offset_ < battle_attack_frames_.size()
             ? battle_attack_frames_[battle_attack_frame_offset_].defender_visual
             : 0;
}

std::int32_t StoryRuntime::battle_attack_defender_frame() const noexcept {
  return battle_attack_frame_offset_ < battle_attack_frames_.size()
             ? battle_attack_frames_[battle_attack_frame_offset_].defender_frame
             : -1;
}

std::int32_t StoryRuntime::battle_attack_defender_flash_count() const noexcept {
  return battle_attack_frame_offset_ < battle_attack_frames_.size()
             ? battle_attack_frames_[battle_attack_frame_offset_].defender_flash_count
             : 0;
}

std::int32_t StoryRuntime::battle_attack_defender_flash(
    std::int32_t index) const noexcept {
  return battle_attack_frame_offset_ < battle_attack_frames_.size() &&
                 index >= 0 && index < 6
             ? battle_attack_frames_[battle_attack_frame_offset_].defender_flash[index]
             : 0;
}

bool StoryRuntime::battle_attack_defender_critical_color() const noexcept {
  return battle_attack_frame_offset_ < battle_attack_frames_.size() &&
         battle_attack_frames_[battle_attack_frame_offset_].defender_critical_color;
}

std::int32_t StoryRuntime::battle_attack_defender_offset_x() const noexcept {
  return battle_attack_frame_offset_ < battle_attack_frames_.size()
             ? battle_attack_frames_[battle_attack_frame_offset_].defender_offset_x
             : 0;
}

std::int32_t StoryRuntime::battle_attack_defender_offset_y() const noexcept {
  return battle_attack_frame_offset_ < battle_attack_frames_.size()
             ? battle_attack_frames_[battle_attack_frame_offset_].defender_offset_y
             : 0;
}

std::int32_t StoryRuntime::battle_removal_frame_count() const noexcept {
  return static_cast<std::int32_t>(battle_removal_frames_.size());
}

std::int32_t StoryRuntime::battle_removal_frame_kind(
    std::int32_t index) const noexcept {
  return index >= 0 && index < static_cast<std::int32_t>(battle_removal_frames_.size())
             ? battle_removal_frames_[index].kind
             : -1;
}

std::int32_t StoryRuntime::battle_removal_frame_number(
    std::int32_t index) const noexcept {
  return index >= 0 && index < static_cast<std::int32_t>(battle_removal_frames_.size())
             ? battle_removal_frames_[index].frame
             : -1;
}

std::int32_t StoryRuntime::battle_removal_frame_height(
    std::int32_t index) const noexcept {
  return index >= 0 && index < static_cast<std::int32_t>(battle_removal_frames_.size())
             ? battle_removal_frames_[index].height
             : 0;
}

std::int32_t StoryRuntime::battle_removal_frame_flash_count(
    std::int32_t index) const noexcept {
  return index >= 0 && index < static_cast<std::int32_t>(battle_removal_frames_.size())
             ? battle_removal_frames_[index].flash_count
             : 0;
}

std::int32_t StoryRuntime::battle_removal_frame_flash(
    std::int32_t index, std::int32_t flash) const noexcept {
  return index >= 0 && index < static_cast<std::int32_t>(battle_removal_frames_.size()) &&
                 flash >= 0 && flash < battle_removal_frames_[index].flash_count
             ? battle_removal_frames_[index].flash[flash]
             : 0;
}

std::int32_t StoryRuntime::battle_removal_frame_opacity(
    std::int32_t index) const noexcept {
  return index >= 0 && index < static_cast<std::int32_t>(battle_removal_frames_.size())
             ? battle_removal_frames_[index].opacity
             : 0;
}

std::int32_t StoryRuntime::battle_removal_frame_hold(
    std::int32_t index) const noexcept {
  return index >= 0 && index < static_cast<std::int32_t>(battle_removal_frames_.size())
             ? battle_removal_frames_[index].hold_ticks
             : 0;
}

std::uint8_t StoryRuntime::battle_actor_terrain_adaptation(
    std::int32_t slot) const noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return 0;
  }
  const auto& actor = battle_actors_[slot];
  if (actor.x >= battle_width_ || actor.y >= battle_height_) return 0;
  if (battle_terrain_.size() !=
      static_cast<std::size_t>(battle_width_) * battle_height_) return 0;
  const auto class_id = actor.class_id;
  const auto movement_type = class_id < 0x27 ? static_cast<std::size_t>(class_id / 3)
                          : class_id < 0x35 ? static_cast<std::size_t>(class_id - 0x1a)
                                            : std::size_t{27};
  if (movement_type >= terrain_adaptation_.size()) return 0;
  const auto terrain = battle_terrain_[static_cast<std::size_t>(actor.y) *
                                       battle_width_ + actor.x];
  if (terrain >= terrain_adaptation_[movement_type].size()) return 0;
  const auto value = terrain_adaptation_[movement_type][terrain];
  return value == 0xff ? 0 : value;
}

std::uint8_t StoryRuntime::battle_actor_affiliation(
    std::int32_t slot) const noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return 0xff;
  }
  // 0x43FC1A reads actor +0x05 and normalizes values four and above to 0.
  const auto category = battle_actors_[slot].bytes[5];
  return category < 4 ? category : std::uint8_t{0};
}

std::uint8_t StoryRuntime::battle_actor_terrain(
    std::int32_t slot) const noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return 0xff;
  }
  const auto& actor = battle_actors_[slot];
  if (actor.x >= battle_width_ || actor.y >= battle_height_) return 0xff;
  const auto index = static_cast<std::size_t>(actor.y) * battle_width_ + actor.x;
  return index < battle_terrain_.size() ? battle_terrain_[index] : 0xff;
}

std::int32_t StoryRuntime::battle_actor_experience(
    std::int32_t slot) const noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size())) {
    return -1;
  }
  const auto unit_id = battle_actors_[slot].unit_id;
  return unit_id < characters_.size() ? characters_[unit_id][0x2d] : -1;
}

std::int32_t StoryRuntime::class_growth_byte(
    std::int32_t class_id, std::int32_t offset) const noexcept {
  if (class_id < 0 || class_id >= static_cast<std::int32_t>(class_growth_.size()) ||
      offset < 0 || offset >= static_cast<std::int32_t>(class_growth_[0].size())) {
    return -1;
  }
  return class_growth_[static_cast<std::size_t>(class_id)]
                      [static_cast<std::size_t>(offset)];
}

std::int32_t StoryRuntime::character_attribute_rank(
    std::int32_t identity, std::int32_t attribute) const noexcept {
  if (identity < 0 || static_cast<std::size_t>(identity) >= characters_.size() ||
      attribute < 0 || attribute > 4) {
    return -1;
  }
  // 0x41DE30/70/B0/F30/F0 -> 0x40709A with the second argument set. The
  // native return type is char, so the doubled byte wraps before SetDlgItemInt.
  return static_cast<std::uint8_t>(
      characters_[static_cast<std::size_t>(identity)]
                 [static_cast<std::size_t>(0x21 + attribute)]
      << 1);
}

std::int32_t StoryRuntime::class_attribute_rank_byte(
    std::int32_t class_id, std::int32_t attribute) const noexcept {
  static constexpr std::array<std::uint8_t, 5> kNativeOffsets{{2, 4, 3, 5, 6}};
  if (attribute < 0 ||
      attribute >= static_cast<std::int32_t>(kNativeOffsets.size())) {
    return -1;
  }
  return class_growth_byte(class_id, kNativeOffsets[attribute]);
}

std::int32_t StoryRuntime::class_ability_gauge_type(
    std::int32_t class_id, std::int32_t attribute) const noexcept {
  // 0x476B85 initializes all five to 3 and replaces them with the effective
  // class row's +0x18/+0x1A/+0x19/+0x1B/+0x1C bytes. Those bytes map to the
  // displayed growth offsets 2,4,3,5,6 in class_attribute_rank_byte().
  if (class_id < 0 || class_id >= static_cast<std::int32_t>(class_growth_.size()) ||
      attribute < 0 || attribute > 4) {
    return 3;
  }
  return class_attribute_rank_byte(class_id, attribute);
}

std::int32_t StoryRuntime::class_ability_gauge_maximum(
    std::int32_t identity, std::int32_t class_id,
    std::int32_t attribute) const noexcept {
  if (class_id < 0 || class_id >= static_cast<std::int32_t>(class_growth_.size()) ||
      attribute < 0 || attribute > 4) {
    return 0;
  }
  const auto current = character_gauge_maximum(identity, attribute);
  if (current < 0) return -1;
  const auto type = class_ability_gauge_type(class_id, attribute);
  std::uint32_t maximum = static_cast<std::uint32_t>(current);
  if (type < 3) {
    maximum = maximum * 7u / 10u;
  } else if (type >= 4) {
    maximum = maximum * 12u / 10u;
  }
  return static_cast<std::int32_t>(std::min<std::uint32_t>(400u, maximum));
}

std::int32_t StoryRuntime::class_movement(std::int32_t class_id) const noexcept {
  // 0x40727B -> 0x40B8B0 reads the class row's first byte.
  return class_growth_byte(class_id, 0);
}

std::int32_t StoryRuntime::class_equipment_index(std::int32_t class_id,
                                                 bool armor) const noexcept {
  const auto first = armor ? 7 : 0;
  const auto end = armor ? 9 : 7;
  for (auto index = first; index < end; ++index) {
    // 0x477B62 -> 0x4095C0 reads the two-byte equipment row selected by the
    // category, then accepts the first non-zero flag.
    if (class_growth_byte(class_id, 9 + (index << 1)) != 0) return index;
  }
  return -1;
}

std::int32_t StoryRuntime::class_attack_range(
    std::int32_t class_id) const noexcept {
  if (class_id < 0 ||
      class_id >= static_cast<std::int32_t>(class_attack_ranges_.size())) {
    return -1;
  }
  return class_attack_ranges_[static_cast<std::size_t>(class_id)];
}

bool StoryRuntime::set_class_attack_range(
    std::int32_t class_id, std::int32_t value) noexcept {
  if (class_id < 0 ||
      class_id >= static_cast<std::int32_t>(class_attack_ranges_.size()) ||
      value < 0 || value > 0xff) {
    return false;
  }
  class_attack_ranges_[static_cast<std::size_t>(class_id)] =
      static_cast<std::uint8_t>(value);
  rebuild_battle_attack_cells(battle_selected_slot_);
  return true;
}

void StoryRuntime::reset_class_attack_ranges() noexcept {
  class_attack_ranges_ = default_class_attack_ranges_;
  rebuild_battle_attack_cells(battle_selected_slot_);
}

std::int32_t StoryRuntime::battle_actor_equipment_experience(
    std::int32_t slot, std::int32_t equipment_slot) const noexcept {
  if (slot < 0 || slot >= static_cast<std::int32_t>(battle_actors_.size()) ||
      equipment_slot < 0 || equipment_slot > 2) {
    return -1;
  }
  const auto unit_id = battle_actors_[slot].unit_id;
  if (unit_id >= characters_.size()) return -1;
  return characters_[unit_id]
                    [0x30 + static_cast<std::size_t>(equipment_slot) * 3];
}

std::uint32_t StoryRuntime::scenario_record_unit_id(std::int32_t index) const noexcept {
  if (index < 0 || index >= static_cast<std::int32_t>(scenario_records_.size())) {
    return 0xffffffffu;
  }
  return read_setup_u32(scenario_records_[index], 0);
}

std::int32_t StoryRuntime::scenario_record_coordinate(
    std::int32_t index, std::int32_t axis) const noexcept {
  if (index < 0 || axis < 0 || axis > 1 ||
      index >= static_cast<std::int32_t>(scenario_records_.size())) {
    return -1;
  }
  return scenario_records_[index].bytes[4 + static_cast<std::size_t>(axis)];
}

std::uint32_t StoryRuntime::party_identity(std::int32_t index) const noexcept {
  if (index < 0 || index >= static_cast<std::int32_t>(party_identities_.size())) {
    return 0xffffffffu;
  }
  return party_identities_[index];
}

std::uint32_t StoryRuntime::party_selection_candidate_identity(
    std::int32_t index) const noexcept {
  if (index < 0 || index >= static_cast<std::int32_t>(party_candidates_.size())) {
    return 0xffffffffu;
  }
  return party_candidates_[static_cast<std::size_t>(index)].identity;
}

std::int32_t StoryRuntime::party_selection_candidate_record_index(
    std::int32_t index) const noexcept {
  if (index < 0 || index >= static_cast<std::int32_t>(party_candidates_.size())) {
    return -1;
  }
  return party_candidates_[static_cast<std::size_t>(index)].record_index;
}

std::int32_t StoryRuntime::party_selection_candidate_portrait(
    std::int32_t index) const noexcept {
  if (index < 0 || index >= static_cast<std::int32_t>(party_candidates_.size())) {
    return -1;
  }

  // 0x41856A retains the character record pointer. Resolve from that exact
  // record so the chapter phase and common +0x11 flags pass through 0x4075A7.
  return portrait_for_unit(
      party_candidates_[static_cast<std::size_t>(index)].record_index);
}

bool StoryRuntime::party_selection_candidate_selected(
    std::int32_t index) const noexcept {
  return index >= 0 &&
         index < static_cast<std::int32_t>(party_candidate_states_.size()) &&
         party_candidate_states_[static_cast<std::size_t>(index)] != 0;
}

std::uint32_t StoryRuntime::party_selection_selected_identity(
    std::int32_t slot) const noexcept {
  if (slot < 0 ||
      slot >= static_cast<std::int32_t>(party_selected_candidate_indexes_.size())) {
    return 0xffffffffu;
  }
  const auto candidate = party_selected_candidate_indexes_[static_cast<std::size_t>(slot)];
  if (candidate == 0xffff ||
      candidate >= static_cast<std::uint16_t>(party_candidates_.size())) {
    return 0xffffffffu;
  }
  return party_candidates_[candidate].identity;
}

std::int32_t StoryRuntime::party_selection_selected_candidate(
    std::int32_t slot) const noexcept {
  if (slot < 0 ||
      slot >= static_cast<std::int32_t>(party_selected_candidate_indexes_.size())) {
    return -1;
  }
  const auto candidate = party_selected_candidate_indexes_[static_cast<std::size_t>(slot)];
  if (candidate == 0xffff ||
      candidate >= static_cast<std::uint16_t>(party_candidates_.size())) {
    return -1;
  }
  return candidate;
}

std::int32_t StoryRuntime::dialogue_panel_x() const noexcept {
  // 0x42D5F1 places the 432-pixel active-character panel at +0x10 when the
  // left pane owns the portrait, otherwise at client-width - 0x1C0.
  if (!dialogue_character_active_) return (client_width_ >> 1) - 0xa0;
  return dialogue_left_pane_ ? 0x10 : client_width_ - 0x1c0;
}

std::int32_t StoryRuntime::dialogue_panel_y() const noexcept {
  if (!dialogue_character_active_) {
    return ((client_height_ - 0x5a) >> 1) - 0x10;
  }
  // 0x42D5F1 resolves the active character through 0x4289F8 and reads the
  // matched MARK record's signed screen Y at +0x20. When that actor lies below
  // the upper half of the live viewport, the dialogue panel moves above it.
  const auto identity =
      static_cast<std::uint16_t>(dialogue_character_unit_ | 0x1000u);
  for (const auto& effect : story_map_effects_) {
    if (effect.active && effect.identity == identity) {
      if (((client_height_ - 0x28) >> 1) < effect.screen_y) return 0x38;
      break;
    }
  }
  return client_height_ - 0x70;
}

std::int32_t StoryRuntime::dialogue_panel_width() const noexcept {
  return dialogue_character_active_ ? 0x1b0 : 0x150;
}

std::int32_t StoryRuntime::dialogue_panel_height() const noexcept {
  return dialogue_character_active_ ? 0x60 : 0x90;
}

const char* StoryRuntime::dialogue_speaker() const noexcept {
  return display_speaker_.c_str();
}

const char* StoryRuntime::dialogue_text() const noexcept {
  return dialogue_index_ < dialogue_lines_.size()
             ? dialogue_lines_[dialogue_index_].text.c_str()
             : "";
}

std::int32_t StoryRuntime::dialogue_text_visible_length() const noexcept {
  if (!dialogue_visible_ || dialogue_index_ >= dialogue_lines_.size()) return 0;
  const auto& text = dialogue_lines_[dialogue_index_].text;
  const auto page = text_page(text, dialogue_text_page_start_,
                              dialogue_rows(dialogue_character_active_));
  if (dialogue_text_skipped_) {
    return static_cast<std::int32_t>(page.end - page.start);
  }
  const auto elapsed_ticks = update_ms_ >= dialogue_text_started_ms_
                                 ? (update_ms_ - dialogue_text_started_ms_) /
                                       kNativeClockTickMs
                                 : 0u;
  return static_cast<std::int32_t>(
      text_reveal(text.substr(page.start, page.end - page.start),
                  dialogue_text_paced_, 0, elapsed_ticks,
                  std::numeric_limits<std::size_t>::max())
          .length);
}

std::int32_t StoryRuntime::dialogue_text_paragraph_start() const noexcept {
  if (!dialogue_visible_ || dialogue_index_ >= dialogue_lines_.size()) return 0;
  return static_cast<std::int32_t>(dialogue_text_page_start_);
}

std::uint32_t StoryRuntime::dialogue_text_duration_ms() const noexcept {
  if (!dialogue_visible_ || dialogue_index_ >= dialogue_lines_.size()) return 0;
  return (dialogue_text_ticks_ +
          dialogue_text_paragraph_ticks(dialogue_text_speed_)) *
         kNativeClockTickMs;
}

bool StoryRuntime::dialogue_text_complete() const noexcept {
  if (!dialogue_visible_ || dialogue_index_ >= dialogue_lines_.size()) return true;
  const auto& text = dialogue_lines_[dialogue_index_].text;
  const auto page = text_page(text, dialogue_text_page_start_,
                              dialogue_rows(dialogue_character_active_));
  return dialogue_text_visible_length() >=
         static_cast<std::int32_t>(page.end - page.start);
}

std::int32_t StoryRuntime::choice_count() const noexcept {
  return static_cast<std::int32_t>(choice_options_.size());
}

const char* StoryRuntime::choice_text(std::int32_t index) const noexcept {
  return index >= 0 && index < static_cast<std::int32_t>(choice_options_.size())
             ? choice_options_[index].c_str()
             : "";
}

std::int32_t StoryRuntime::choice_text_size(std::int32_t index) const noexcept {
  return index >= 0 && index < static_cast<std::int32_t>(choice_options_.size())
             ? static_cast<std::int32_t>(choice_options_[index].size())
             : 0;
}

const char* StoryRuntime::chapter_banner_label() const noexcept {
  switch (chapter_banner_style_) {
    case 0:
      return "\u5e8f\u7ae0";
    case 1:
      return "\u7b2c\u4e00\u7ae0";
    case 2:
      return "\u7b2c\u4e8c\u7ae0";
    case 3:
      return "\u7b2c\u4e09\u7ae0";
    default:
      return "\u7ec8\u7ae0";
  }
}

}  // namespace caocao::game
