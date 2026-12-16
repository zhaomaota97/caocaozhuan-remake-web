#include <caocao/story_runtime.hpp>

#include <algorithm>
#include <limits>
#include <unordered_map>

namespace caocao::game {
namespace {

constexpr std::uint16_t kTagFlagCount = 0x35;
constexpr std::uint16_t kTagDword = 0x04;
constexpr std::uint16_t kTagString = 0x05;
constexpr std::size_t kMaxMotionPath = 0x3ff;

bool is_ascii_digit(char value) noexcept { return value >= '0' && value <= '9'; }

}  // namespace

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
    result.emplace(83, std::vector<std::uint16_t>{44, 2, 4, 4, 4, 4, 3, 38});
    result.emplace(84, std::vector<std::uint16_t>{});
    result.emplace(85, std::vector<std::uint16_t>{64, 2, 4, 4, 4, 43});
    result.emplace(88, std::vector<std::uint16_t>{66, 67, 68, 4, 4, 38, 38});
    result.emplace(89, std::vector<std::uint16_t>{4, 23, 73, 23, 73, 23, 73, 38});
    result.emplace(90, std::vector<std::uint16_t>{});
    result.emplace(91, std::vector<std::uint16_t>{4, 4, 4, 4, 38});
    result.emplace(92, std::vector<std::uint16_t>{2});
    result.emplace(93, std::vector<std::uint16_t>{52, 4});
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

bool StoryRuntime::load_continuation(const std::uint8_t* data, std::size_t size,
                                     std::string* error) {
  // 0x492F90 is the script-queue object shared by consecutive R_xx/S_xx
  // programs. Its script flags, common gauge and selected input survive
  // 0x418C00 -> 0x4180C1 -> 0x417ED2; only the decoded EEX cursor changes.
  const auto flags = flags_;
  const auto gauge = gauge_;
  const auto selected_choice = selected_choice_;
  if (!load(data, size, error)) return false;
  flags_ = flags;
  gauge_ = gauge;
  selected_choice_ = selected_choice;
  continuation_start_ = true;
  return true;
}

void StoryRuntime::reset() noexcept {
  reset_execution(false);
}

void StoryRuntime::reset_execution(bool preserve_common_state) noexcept {
  const auto flags = flags_;
  const auto gauge = gauge_;
  const auto selected_choice = selected_choice_;
  started_ = false;
  complete_ = false;
  scene_ready_ = false;
  dialogue_visible_ = false;
  dialogue_left_pane_ = false;
  unsupported_opcode_ = -1;
  scene_mode_ = 0;
  map_resource_ = 0;
  palette_resource_ = 0;
  pmap_resource_ = 0;
  gauge_ = 50;
  update_ms_ = 0;
  flags_.fill(0);
  execution_frames_.clear();
  motion_ = {};
  choice_node_ = nullptr;
  choice_options_.clear();
  choice_hovered_ = -1;
  choice_pressed_ = -1;
  choice_pending_ = -1;
  selected_choice_ = -1;
  choice_ready_ms_ = 0;
  choice_visible_ = false;
  actors_.fill({});
  dialogue_lines_.clear();
  dialogue_index_ = 0;
  dialogue_portrait_ = 0;
  display_speaker_.clear();
  continuation_start_ = false;
  if (preserve_common_state) {
    flags_ = flags;
    gauge_ = gauge;
    selected_choice_ = selected_choice;
  }
}

void StoryRuntime::start() noexcept {
  if (!loaded_ || segments_.empty() || segments_.front().empty()) return;
  const bool preserve_common_state = continuation_start_;
  reset_execution(preserve_common_state);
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

void StoryRuntime::update(std::uint32_t now_ms) noexcept {
  update_ms_ = now_ms;
  if (choice_pending_ >= 0 &&
      static_cast<std::int32_t>(now_ms - choice_ready_ms_) >= 0) {
    commit_choice(choice_pending_);
    return;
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
  if (started_ && !dialogue_visible_ && !choice_visible_ && !complete_ &&
      unsupported_opcode_ < 0) {
    run_until_block();
  }
}

void StoryRuntime::set_pointer(std::int32_t client_x, std::int32_t client_y) noexcept {
  choice_hovered_ = -1;
  if (!choice_visible_ || choice_pending_ >= 0) return;
  constexpr std::int32_t panel_x = (kClientWidth >> 1) - 0xd8;
  constexpr std::int32_t panel_y = (kClientHeight >> 1) - 0x30;
  constexpr std::int32_t text_x = ((panel_x + 0x68) >> 3) << 3;
  constexpr std::int32_t text_y = panel_y + 0x1d;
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

void StoryRuntime::pointer_down() noexcept {
  if (!choice_visible_ || choice_pending_ >= 0) return;
  choice_pressed_ = choice_hovered_;
}

void StoryRuntime::pointer_up() noexcept {
  const std::int32_t pressed = choice_pressed_;
  choice_pressed_ = -1;
  if (!choice_visible_ || choice_pending_ >= 0 || pressed < 0 || pressed != choice_hovered_) {
    return;
  }
  // 0x403340(..., 2): the native pressed row remains visible for two scene ticks.
  choice_pending_ = pressed;
  choice_ready_ms_ = update_ms_ + 100;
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
  while (!execution_frames_.empty()) {
    auto& frame = execution_frames_.back();
    if (frame.nodes == nullptr || frame.pc >= frame.nodes->size()) {
      execution_frames_.pop_back();
      continue;
    }
    const auto& node = (*frame.nodes)[frame.pc++];
    if (!node.conditional && node.instruction.opcode == 0) {
      // Opcode 0 terminates the current predicate body, not the whole EEX
      // program. The native scanner resumes in the parent body; only the root
      // terminator leaves no execution frame behind.
      execution_frames_.pop_back();
      if (execution_frames_.empty()) complete_ = true;
      continue;
    }
    if (node.conditional) {
      if (!enter_conditional(node) || choice_visible_) return;
      continue;
    }
    execute_instruction(node.instruction);
    if (dialogue_visible_ || complete_ || unsupported_opcode_ >= 0 || motion_.active) return;
  }
}

bool StoryRuntime::enter_conditional(const Node& node) noexcept {
  switch (node.condition.opcode) {
    case 5:
      if (condition_true(node.condition)) {
        execution_frames_.push_back({&node.body, 0});
      }
      return true;
    case 18:
      choice_node_ = &node;
      begin_choice(node.condition);
      return true;
    case 19:
      if (condition_true(node.condition)) {
        execution_frames_.push_back({&node.body, 0});
      }
      return true;
    default:
      unsupported_opcode_ = node.condition.opcode;
      return false;
  }
}

bool StoryRuntime::branch_matches(const std::vector<Instruction>& predicates) noexcept {
  for (const auto& predicate : predicates) {
    if (!condition_true(predicate)) return false;
  }
  return true;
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
  if (condition.opcode == 19) {
    const auto value = argument_word(condition, kTagDword);
    return value != std::numeric_limits<std::uint32_t>::max() &&
           value == static_cast<std::uint32_t>(selected_choice_ + 1);
  }
  unsupported_opcode_ = condition.opcode;
  return false;
}

void StoryRuntime::execute_instruction(const Instruction& instruction) noexcept {
  switch (instruction.opcode) {
    case 0:
      complete_ = true;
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
    case 18:
      begin_choice(instruction);
      return;
    case 20: {
      const auto* text = argument_string(instruction);
      if (text != nullptr) begin_dialogue(*text);
      return;
    }
    case 39: {
      const auto mode = argument_word(instruction, 0x2d);
      const auto raw = argument_word(instruction, 0x1c);
      scene_mode_ = mode == std::numeric_limits<std::uint32_t>::max()
                        ? 0
                        : static_cast<std::int32_t>(mode);
      pmap_resource_ = raw == std::numeric_limits<std::uint32_t>::max()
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
      return;
    }
    case 48: {
      const auto unit = argument_word(instruction, 0x02);
      const auto x = argument_word(instruction, 0x04, 0);
      const auto y = argument_word(instruction, 0x04, 1);
      const auto direction = argument_word(instruction, 0x2b);
      spawn_actor(static_cast<std::uint16_t>(unit), static_cast<std::int32_t>(x),
                  static_cast<std::int32_t>(y), static_cast<std::uint16_t>(direction));
      return;
    }
    case 50: {
      const auto unit = argument_word(instruction, 0x02);
      const auto x = argument_word(instruction, 0x04, 1);
      const auto y = argument_word(instruction, 0x04, 2);
      const auto direction = argument_word(instruction, 0x2b);
      begin_actor_motion(static_cast<std::uint16_t>(unit), static_cast<std::int32_t>(x),
                         static_cast<std::int32_t>(y), static_cast<std::uint16_t>(direction));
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
    case 8:
    case 9:
    case 13:
    case 28:
    case 29:
    case 30:
    case 35:
    case 36:
    case 43:
    case 47:
    case 52:
    case 59:
    case 62:
      return;
    default:
      unsupported_opcode_ = instruction.opcode;
      return;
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

void StoryRuntime::advance_motion_tick() noexcept {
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
    case 0:
      --actor->cell_y;
      break;
    case 1:
      ++actor->cell_x;
      break;
    case 2:
      ++actor->cell_y;
      break;
    case 3:
      --actor->cell_x;
      break;
    default:
      break;
  }
  actor->direction = step & 0x07;
  actor->frame = static_cast<std::uint8_t>((actor->frame + 1) & 0x03);
  project_actor(actor);
}

void StoryRuntime::project_actor(StoryActorState* actor) noexcept {
  if (actor == nullptr) return;
  // 0x4272C5, canonical mode-2 projection used by R_00's scene 30 entry.
  actor->screen_x = 312 + 8 * (actor->cell_x - actor->cell_y);
  actor->screen_y = 4 * (actor->cell_x + actor->cell_y) - 216;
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
  if (speaker.rfind(std::string("\xCA\xBF\xB1\xF8", 4), 0) == 0) {
    int value = 0;
    bool has_digits = false;
    for (const char character : speaker.substr(4)) {
      if (!is_ascii_digit(character)) continue;
      has_digits = true;
      value = value * 10 + (character - '0');
    }
    if (has_digits) return static_cast<std::uint16_t>(180 + value);
  }
  if (speaker == std::string("\xB2\xDC\xB2\xD9", 4)) return 0;
  if (speaker == std::string("\xBB\xC6\xBD\xED\xBE\xFC", 6)) return 157;
  return 0xffff;
}

std::uint16_t StoryRuntime::portrait_for_unit(std::uint16_t unit_id) noexcept {
  switch (unit_id) {
    case 0:
      return 0;
    case 157:
      return 173;
    case 181:
    case 182:
      return 180;
    default:
      return unit_id < 228 ? unit_id : 0;
  }
}

void StoryRuntime::begin_dialogue(const std::string& raw) noexcept {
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
  const auto default_value = argument_word(instruction, 0x02);
  choice_hovered_ = default_value >= 1 &&
                            default_value <= static_cast<std::uint32_t>(choice_options_.size())
                        ? static_cast<std::int32_t>(default_value - 1)
                        : 0;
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
  if (choice_node_ != nullptr) {
    execution_frames_.push_back({&choice_node_->body, 0});
  }
  choice_node_ = nullptr;
  choice_options_.clear();
  run_until_block();
}

void StoryRuntime::select_dialogue_line(std::size_t index) noexcept {
  if (index >= dialogue_lines_.size()) return;
  dialogue_index_ = index;
  const auto& line = dialogue_lines_[index];
  display_speaker_.clear();
  for (const char character : line.speaker) {
    if (!is_ascii_digit(character)) display_speaker_.push_back(character);
  }
  const auto unit = unit_for_speaker(line.speaker);
  dialogue_portrait_ = portrait_for_unit(unit);
}

void StoryRuntime::advance_dialogue() noexcept {
  if (!dialogue_visible_) return;
  if (dialogue_index_ + 1 < dialogue_lines_.size()) {
    select_dialogue_line(dialogue_index_ + 1);
    return;
  }
  dialogue_visible_ = false;
  dialogue_lines_.clear();
  dialogue_index_ = 0;
  display_speaker_.clear();
  run_until_block();
}

std::int32_t StoryRuntime::actor_count() const noexcept {
  return static_cast<std::int32_t>(
      std::count_if(actors_.begin(), actors_.end(), [](const auto& actor) {
        return actor.active;
      }));
}

const StoryActorState& StoryRuntime::actor(std::int32_t index) const noexcept {
  static const StoryActorState empty{};
  return index >= 0 && index < kMaxActors ? actors_[index] : empty;
}

std::int32_t StoryRuntime::dialogue_panel_x() const noexcept { return 192; }

std::int32_t StoryRuntime::dialogue_panel_y() const noexcept {
  return kClientHeight - 112;
}

const char* StoryRuntime::dialogue_speaker() const noexcept {
  return display_speaker_.c_str();
}

const char* StoryRuntime::dialogue_text() const noexcept {
  return dialogue_index_ < dialogue_lines_.size()
             ? dialogue_lines_[dialogue_index_].text.c_str()
             : "";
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

}  // namespace caocao::game
