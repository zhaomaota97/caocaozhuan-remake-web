#include <caocao/startup_application.hpp>

#include <algorithm>
#include <utility>

namespace caocao::game {
namespace {

constexpr Rect kApplicationMenuWindow{210, 129, 219, 182};
constexpr Rect kApplicationMenuButtons[] = {
    {230, 171, 176, 30},
    {230, 201, 176, 30},
    {230, 231, 176, 30},
    {230, 261, 176, 30},
};
constexpr std::int32_t kApplicationMenuCommands[] = {1027, 1028, 1058, 1059};
constexpr const char* kApplicationMenuLabels[] = {
    "\u5f00\u59cb\u65b0\u6e38\u620f",
    "\u8bfb\u53d6\u5b58\u6863\u8fdb\u5ea6",
    "\u73af\u5883\u8bbe\u5b9a",
    "\u7ed3\u675f\u6e38\u620f",
};
constexpr const char* kTopMenuLabels[] = {
    "\u6587\u4ef6",
    "\u529f\u80fd",
    "\u60c5\u62a5",
    "\u500d\u901f",
    "\u7f16\u8f91\u5668",
};

struct TopMenuItemSpec {
  std::int32_t command;
  Rect rect;
};

struct TopMenuRootSpec {
  Rect root;
  Rect popup;
  const TopMenuItemSpec* items;
  std::int32_t item_count;
};

constexpr TopMenuItemSpec kFileMenuItems[] = {
    {102, {0, 0, 140, 22}},
    {101, {0, 22, 140, 22}},
    {0, {0, 44, 140, 9}},
    {104, {0, 53, 140, 22}},
};
constexpr TopMenuItemSpec kFunctionMenuItems[] = {
    {107, {0, 0, 176, 22}},
    {110, {0, 22, 176, 22}},
    {109, {0, 44, 176, 22}},
};
constexpr TopMenuItemSpec kIntelligenceMenuItems[] = {
    {105, {0, 0, 164, 22}},
    {40147, {0, 22, 164, 22}},
    {40150, {0, 44, 164, 22}},
    {40151, {0, 66, 164, 22}},
    {106, {0, 88, 164, 22}},
    {108, {0, 110, 164, 22}},
    {0, {0, 132, 164, 9}},
    {40073, {0, 141, 164, 22}},
};
constexpr TopMenuItemSpec kSpeedMenuItems[] = {
    {0x7e80, {0, 0, 80, 22}},
    {0x7e81, {0, 22, 80, 22}},
    {0x7e82, {0, 44, 80, 22}},
    {0x7e83, {0, 66, 80, 22}},
};
constexpr TopMenuItemSpec kEditorMenuItems[] = {
    {0x7e90, {0, 0, 220, 22}},
};
constexpr TopMenuRootSpec kTopMenuRoots[] = {
    // APPMENU was measured in window coordinates: roots begin at (8,31)
    // and popups at (23,43). Input is client-relative, so subtract the native
    // 3-pixel border and 24-pixel title plus 19-pixel menu bar.
    {{5, -15, 38, 19}, {20, -3, 140, 75}, kFileMenuItems, 4},
    {{43, -15, 38, 19}, {140, -3, 176, 66}, kFunctionMenuItems, 3},
    {{81, -15, 38, 19}, {260, -3, 164, 163}, kIntelligenceMenuItems, 8},
    {{119, -15, 38, 19}, {119, -3, 80, 88}, kSpeedMenuItems, 4},
    {{157, -15, 58, 19}, {157, -3, 220, 22}, kEditorMenuItems, 1},
};

constexpr Rect kRosterListRect{14, 34, 569, 230};
constexpr std::int32_t kRosterHeaderHeight = 19;
constexpr std::int32_t kRosterRowHeight = 14;
constexpr std::int32_t kRosterVisibleRows = 15;
constexpr Rect kItemOverviewListRect{11, 54, 461, 260};
constexpr std::int32_t kItemOverviewHeaderHeight = 16;
constexpr std::int32_t kItemOverviewRowHeight = 16;
constexpr std::int32_t kItemOverviewVisibleRows = 15;
constexpr Rect kItemOverviewTabRect{10, 33, 120, 18};
constexpr Rect kItemConfirmRect{409, 321, 75, 21};
constexpr Rect kTerrainListRect{20, 57, 570, 324};
constexpr std::int32_t kTerrainListVisibleRows = 6;
// Resources 337/338 use the measured native 372x248 dialog. Controls below are
// client-relative; 0x41A518 initializes exactly ten 14-pixel report rows.
constexpr std::int32_t kSaveListWindowWidth = 372;
constexpr std::int32_t kSaveListWindowHeight = 248;
constexpr std::int32_t kSaveListClientLeft = 8;
constexpr std::int32_t kSaveListClientTop = 31;
constexpr std::int32_t kSaveListClientWidth = 356;
constexpr std::int32_t kSaveListClientHeight = 209;
constexpr Rect kSaveListRect{6, 23, 344, 153};
constexpr Rect kSaveCancelRect{275, 182, 75, 21};
constexpr std::int32_t kSaveListRowHeight = 14;
constexpr std::int32_t kSaveListVisibleRows = 10;
constexpr std::int32_t kSaveListControl = 1487;
constexpr std::int32_t kSaveDialogCancelControl = 2;
// Resource 340 is the native 0x474B0F yes/no confirmation. 6 accepts and 7
// returns false without writing or loading.
constexpr std::int32_t kSaveConfirmYesControl = 6;
constexpr std::int32_t kSaveConfirmNoControl = 7;
constexpr std::int32_t kSaveConfirmWindowWidth = 198;
constexpr std::int32_t kSaveConfirmWindowHeight = 125;
constexpr Rect kSaveConfirmYesRect{11, 54, 75, 21};
constexpr Rect kSaveConfirmNoRect{96, 54, 75, 21};
constexpr Rect kSaveConfirmMessageRect{56, 42, 123, 32};
constexpr Rect kSaveConfirmMessageClientRect{48, 11, 123, 32};
constexpr std::int32_t kSaveConfirmClientLeft = 8;
constexpr std::int32_t kSaveConfirmClientTop = 31;
constexpr std::int32_t kSaveConfirmClientWidth = 182;
constexpr std::int32_t kSaveConfirmClientHeight = 86;
constexpr Rect kConfirm339InitialMessageRect{48, 11, 36, 32};
constexpr Rect kConfirm339InitialButtonRect{11, 54, 75, 21};
constexpr std::int32_t kConfirm339InitialWindowWidth = 111;
constexpr std::int32_t kConfirm339InitialWindowHeight = 125;
constexpr std::int32_t kConfirm339InitialClientWidth = 95;
constexpr std::int32_t kConfirm339InitialClientHeight = 86;
constexpr std::int32_t kConfirm339ClientLeft = 8;
constexpr std::int32_t kConfirm339ClientTop = 31;
constexpr std::int32_t kDialogGlyphWidth = 8;
constexpr std::int32_t kDialogGlyphHeight = 16;
constexpr Rect kTreasureGridRect{8, 31, 510, 396};
constexpr std::int32_t kTreasureGridColumns = 3;
constexpr std::int32_t kTreasureGridRows = 6;
constexpr std::int32_t kTreasureCardWidth = 170;
constexpr std::int32_t kTreasureCardHeight = 66;
// Membership scan owned by 0x47072D. These are the fifty records accepted by
// 0x409600 in the captured native catalog, in its original item-table order.
constexpr std::array<std::uint16_t, 50> kTreasureItemIds{
    21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 36, 37,
    44, 45, 46, 47, 48, 49, 50, 51, 52, 55, 56, 59, 60, 61, 62, 63, 66,
    69, 72, 73, 74, 75, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86,
};

constexpr std::int32_t kDialogCloseControl = -2;
constexpr std::int32_t kRosterListControl = 1026;
constexpr std::int32_t kItemOverviewListControl = 1003;
constexpr std::int32_t kTerrainListControl = 1026;
constexpr std::int32_t kTreasureGridControl = 1026;
constexpr std::int32_t kNativeTabControl = 1029;
constexpr std::int32_t kRosterFriendlyControl = 1033;
constexpr std::int32_t kRosterEnemyControl = 1043;
constexpr std::int32_t kConfirm339ButtonControl = 1;
constexpr std::int32_t kDialogConfirmControl = 2;

std::string save_slot_two_digits(std::int32_t value) {
  value = std::clamp<std::int32_t>(value, 0, 99);
  return {static_cast<char>('0' + value / 10),
          static_cast<char>('0' + value % 10)};
}

constexpr Rect kClassEditorWindow{18, 12, 604, 416};
constexpr Rect kClassEditorList{12, 30, 268, 348};
constexpr std::int32_t kClassEditorRowHeight = 16;
constexpr std::int32_t kClassEditorVisibleRows = 21;
constexpr std::int32_t kClassEditorDecreaseControl = -20;
constexpr std::int32_t kClassEditorIncreaseControl = -21;
constexpr std::int32_t kClassEditorRestoreControl = -22;
constexpr std::int32_t kClassEditorRestoreAllControl = -23;
constexpr std::int32_t kClassEditorCloseControl = -24;
constexpr std::int32_t kClassEditorListControl = -25;
constexpr Rect kClassEditorDecreaseRect{310, 171, 32, 24};
constexpr Rect kClassEditorIncreaseRect{394, 171, 32, 24};
constexpr Rect kClassEditorRestoreRect{292, 217, 144, 28};
constexpr Rect kClassEditorRestoreAllRect{292, 251, 144, 28};
constexpr Rect kClassEditorCloseRect{492, 376, 96, 28};

// KANKYOU resource geometry from the native template. Rectangles are relative
// to its 245x329 client at window offset (8,31).
constexpr std::int32_t kSettingsWindowWidth = 261;
constexpr std::int32_t kSettingsWindowHeight = 368;
constexpr std::int32_t kSettingsClientLeft = 8;
constexpr std::int32_t kSettingsClientTop = 31;
constexpr std::int32_t kSettingsClientWidth = 245;
constexpr std::int32_t kSettingsClientHeight = 329;
constexpr std::int32_t kSettingsConfirmControl = 1;
constexpr std::int32_t kSettingsCancelControl = 2;
constexpr std::int32_t kSettingsComboControl = 1488;
constexpr std::int32_t kSettingsCloseControl = -2;

struct SettingsControlSpec {
  std::int32_t id;
  Rect rect;
};

constexpr SettingsControlSpec kSettingsControls[] = {
    {1, {33, 294, 75, 21}},
    {2, {137, 294, 75, 21}},
    {1036, {14, 51, 216, 21}},
    {1037, {14, 74, 216, 21}},
    {1038, {14, 96, 216, 23}},
    {1005, {14, 119, 216, 23}},
    {1006, {14, 141, 216, 23}},
    {1033, {44, 185, 48, 12}},
    {1043, {104, 185, 47, 12}},
    {1035, {164, 185, 48, 12}},
    {1034, {44, 228, 48, 12}},
    {1044, {104, 228, 47, 12}},
    {1040, {164, 228, 48, 12}},
    {1488, {92, 261, 92, 20}},
};

constexpr std::int32_t kSettingsMessageSpeedControls[] = {1035, 1043, 1033};
constexpr std::int32_t kSettingsMovementSpeedControls[] = {1034, 1044, 1040};
constexpr std::int32_t kSettingsComboRowHeight = 12;
constexpr std::int32_t kSettingsComboRows = 5;

constexpr const char* kPressVideoAsset = "assets/video/Press.webm";
constexpr const char* kLogoVideoAsset = "assets/video/Logo.webm";
constexpr const char* kThirdWaveAsset = "assets/native/logo12.png";
constexpr const char* kApplicationClientAsset = "assets/native/native-startup-client.png";
constexpr const char* kApplicationMenuActiveAsset = "assets/native/native-main-menu-window.png";
constexpr const char* kApplicationMenuInactiveAsset = "assets/native/native-main-menu-inactive.png";
constexpr const char* kStartupMusicAsset = "assets/audio/bgm/18-AudioTrack 18.mp3";
constexpr const char* kUiSoundZeroAsset = "assets/audio/native/se00.wav";

constexpr std::uint32_t kThirdWaveHoldMs = 3000;

bool contains(const Rect& rect, std::int32_t x, std::int32_t y) noexcept {
  return x >= rect.x && x < rect.x + rect.width && y >= rect.y && y < rect.y + rect.height;
}

struct DialogTextExtent {
  std::int32_t width{0};
  std::int32_t height{kDialogGlyphHeight};
  std::int32_t native_bytes{0};
};

DialogTextExtent measure_dialog_text(const std::string& text) noexcept {
  DialogTextExtent extent{};
  std::int32_t line_units = 0;
  std::int32_t lines = 1;
  for (std::size_t index = 0; index < text.size();) {
    const auto lead = static_cast<unsigned char>(text[index]);
    std::size_t character_bytes = 1;
    std::uint32_t point = lead;
    if ((lead & 0xe0U) == 0xc0U && index + 1 < text.size()) {
      character_bytes = 2;
      point = ((lead & 0x1fU) << 6) |
              (static_cast<unsigned char>(text[index + 1]) & 0x3fU);
    } else if ((lead & 0xf0U) == 0xe0U && index + 2 < text.size()) {
      character_bytes = 3;
      point = ((lead & 0x0fU) << 12) |
              ((static_cast<unsigned char>(text[index + 1]) & 0x3fU) << 6) |
              (static_cast<unsigned char>(text[index + 2]) & 0x3fU);
    } else if ((lead & 0xf8U) == 0xf0U && index + 3 < text.size()) {
      character_bytes = 4;
      point = ((lead & 0x07U) << 18) |
              ((static_cast<unsigned char>(text[index + 1]) & 0x3fU) << 12) |
              ((static_cast<unsigned char>(text[index + 2]) & 0x3fU) << 6) |
              (static_cast<unsigned char>(text[index + 3]) & 0x3fU);
    }
    if (point == '\n') {
      extent.width = std::max(extent.width, line_units * kDialogGlyphWidth);
      line_units = 0;
      ++lines;
      extent.native_bytes += 1;
    } else if (point != '\r') {
      const auto units = point < 0x80 ? 1 : 2;
      line_units += units;
      extent.native_bytes += units;
    }
    index += character_bytes;
  }
  extent.width =
      std::max(extent.width, line_units * kDialogGlyphWidth);
  extent.height = lines * kDialogGlyphHeight;
  return extent;
}

}  // namespace

StartupApplication::StartupApplication() noexcept { reset(0); }

void StartupApplication::reset(std::uint32_t now_ms) noexcept {
  stage_ = Stage::press_video;
  host_now_ms_ = now_ms;
  scaled_now_ms_ = now_ms;
  speed_multiplier_ = 1;
  presentation_suspended_ = false;
  main_window_mode_ = 0;
  third_wave_deadline_ms_ = scaled_now_ms_;
  focused_ = true;
  menu_visible_ = false;
  hovered_menu_ = -1;
  pressed_menu_ = -1;
  queued_command_ = 0;
  pointer_consumed_ = false;
  close_top_menu();
  close_native_dialog();
  close_class_editor();
  close_environment_settings();
  settings_state_ = {};
  settings_draft_ = settings_state_;
  audio_head_ = 0;
  audio_count_ = 0;
  story_.reset();
  story_selector_ = 0;
  queued_story_selector_ = -1;
  story_completion_handled_ = false;
  queued_story_asset_.clear();
}

void StartupApplication::update(std::uint32_t now_ms) noexcept {
  advance_clock(now_ms);
  // 0x42B95E: PRESS.AVI, LOGO.E5[12], a three-second hold, LOGO.AVI and the
  // application-menu surface. Only the static third-wave frame is timed here;
  // the host reports decoder completion for the two video boundaries.
  if (stage_ == Stage::third_wave_still &&
      static_cast<std::int32_t>(scaled_now_ms_ - third_wave_deadline_ms_) >= 0) {
    stage_ = Stage::logo_video;
  }
  // 0x46D098 and the save-list owner run a nested modal message loop in the
  // original process. Scenario timers, actor animation and AI do not advance
  // while one of those native dialogs is open.
  if (stage_ == Stage::opening_scene && !presentation_suspended_ &&
      native_dialog_resource_ == 0 &&
      pending_storage_request_ == kNativeStorageNone &&
      active_storage_request_ == kNativeStorageNone) {
    story_.update(scaled_now_ms_);
    if (story_.complete()) queue_completed_story();
  }
}

void StartupApplication::media_finished(std::int32_t media, std::uint32_t now_ms) noexcept {
  advance_clock(now_ms);
  if (media == 0 && stage_ == Stage::press_video) {
    enter_third_wave(scaled_now_ms_);
  } else if (media == 1 && stage_ == Stage::logo_video) {
    enter_application_menu();
  }
}

void StartupApplication::advance_clock(std::uint32_t host_now_ms) noexcept {
  const std::uint32_t elapsed = host_now_ms - host_now_ms_;
  host_now_ms_ = host_now_ms;
  // 0x449CEC owns a modal presentation transaction. While it is open the
  // native game loop cannot advance the scenario clock, so the elapsed host
  // time is consumed without moving scaled_now_ms_.
  if (presentation_suspended_) return;
  scaled_now_ms_ += elapsed * static_cast<std::uint32_t>(speed_multiplier_);
}

void StartupApplication::set_speed_multiplier(std::int32_t multiplier) noexcept {
  speed_multiplier_ =
      multiplier == 2 || multiplier == 3 || multiplier == 5 ? multiplier : 1;
}

void StartupApplication::enter_third_wave(std::uint32_t now_ms) noexcept {
  stage_ = Stage::third_wave_still;
  third_wave_deadline_ms_ = now_ms + kThirdWaveHoldMs;
}

void StartupApplication::enter_application_menu() noexcept {
  stage_ = Stage::application_menu;
  menu_visible_ = true;
  hovered_menu_ = -1;
  pressed_menu_ = -1;
  queue_audio({AudioCommand::Type::play_music, kStartupMusicAsset, 18, true});
}

void StartupApplication::queue_completed_story() noexcept {
  if (story_completion_handled_) return;
  story_completion_handled_ = true;
  // 0x418C00 calls 0x418E30 on the common record, which increments byte +7;
  // 0x417ED2 then derives the next R_xx/S_xx filename from that selector.
  if (story_selector_ < 115) {
    ++story_selector_;
    queued_story_selector_ = story_selector_;
    update_queued_story_asset();
  }
}

void StartupApplication::update_queued_story_asset() noexcept {
  if (queued_story_selector_ < 0) {
    queued_story_asset_.clear();
    return;
  }
  const auto prefix = (queued_story_selector_ & 1) != 0 ? 'S' : 'R';
  const auto high = queued_story_selector_ / 20;
  const auto low = (queued_story_selector_ % 20) / 2;
  queued_story_asset_.assign(1, prefix);
  queued_story_asset_.push_back('_');
  queued_story_asset_.push_back(static_cast<char>('0' + high));
  queued_story_asset_.push_back(static_cast<char>('0' + low));
  queued_story_asset_.append(".EEX");
}

bool StartupApplication::load_queued_story(const std::uint8_t* data, std::size_t size,
                                           std::string* error) noexcept {
  if (queued_story_selector_ < 0) {
    if (error != nullptr) *error = "no queued story";
    return false;
  }
  if (!story_.load_continuation(data, size, error)) return false;
  queued_story_selector_ = -1;
  queued_story_asset_.clear();
  story_completion_handled_ = false;
  story_.start();
  return true;
}

void StartupApplication::set_focus(bool focused) noexcept {
  focused_ = focused;
  if (!focused_) {
    hovered_menu_ = -1;
    pressed_menu_ = -1;
    top_menu_hovered_root_ = -1;
    top_menu_hovered_item_ = -1;
    top_menu_pressed_item_ = -1;
    native_dialog_hovered_control_ = -1;
    native_dialog_pressed_control_ = -1;
    native_dialog_hovered_row_ = -1;
    class_editor_hovered_control_ = -1;
    class_editor_pressed_control_ = -1;
    class_editor_hovered_row_ = -1;
  }
}

std::int32_t StartupApplication::hit_test_menu(std::int32_t x, std::int32_t y) const noexcept {
  if (!focused_ || !menu_visible_ || !contains(kApplicationMenuWindow, x, y)) {
    return -1;
  }
  for (std::int32_t index = 0; index < kApplicationMenuCount; ++index) {
    if (contains(kApplicationMenuButtons[index], x, y)) {
      return index;
    }
  }
  return -1;
}

std::int32_t StartupApplication::hit_test_top_menu_root(
    std::int32_t x, std::int32_t y) const noexcept {
  if (!focused_ || stage_ != Stage::opening_scene) return -1;
  for (std::int32_t index = 0; index < kTopMenuCount; ++index) {
    if (contains(kTopMenuRoots[index].root, x, y)) return index;
  }
  return -1;
}

std::int32_t StartupApplication::hit_test_top_menu_item(
    std::int32_t x, std::int32_t y) const noexcept {
  if (!focused_ || top_menu_root_ < 0 || top_menu_root_ >= kTopMenuCount) return -1;
  const auto& root = kTopMenuRoots[top_menu_root_];
  for (std::int32_t index = 0; index < root.item_count; ++index) {
    auto rect = root.items[index].rect;
    rect.x += root.popup.x;
    rect.y += root.popup.y;
    if (contains(rect, x, y)) return index;
  }
  return -1;
}

void StartupApplication::open_top_menu(std::int32_t root) noexcept {
  if (root < 0 || root >= kTopMenuCount ||
      kTopMenuRoots[root].items == nullptr || kTopMenuRoots[root].item_count == 0) {
    close_top_menu();
    return;
  }
  top_menu_root_ = root;
  top_menu_hovered_root_ = root;
  top_menu_hovered_item_ = -1;
  top_menu_pressed_item_ = -1;
}

void StartupApplication::close_top_menu() noexcept {
  top_menu_root_ = -1;
  top_menu_hovered_root_ = -1;
  top_menu_hovered_item_ = -1;
  top_menu_pressed_item_ = -1;
}

void StartupApplication::dispatch_top_menu_command(std::int32_t command) noexcept {
  close_top_menu();
  queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
  queued_command_ = command;
  switch (command) {
    case 101:
      open_native_dialog(338);
      break;
    case 102:
      open_native_dialog(337);
      break;
    case 104:
      // 0x474C59 case 0x68 posts WM_CLOSE to the main window. The C++ state
      // records the edge once; the host performs its application shutdown.
      close_requested_ = true;
      break;
    case 107: open_environment_settings(); break;
    case 0x7e80: set_speed_multiplier(1); break;
    case 0x7e81: set_speed_multiplier(2); break;
    case 0x7e82: set_speed_multiplier(3); break;
    case 0x7e83: set_speed_multiplier(5); break;
    case 0x7e90: open_class_editor(); break;
    case 105:
    case 40147:
    case 40150:
    case 40151:
    case 40073:
      open_native_dialog(command == 105   ? 186
                         : command == 40147 ? 325
                         : command == 40150 ? 335
                         : command == 40151 ? 333
                                            : 348);
      break;
    case 106:
      begin_victory_condition_presentation();
      break;
    default:
      break;
  }
}

void StartupApplication::open_native_dialog(std::int32_t resource) noexcept {
  std::int32_t width = 0;
  std::int32_t height = 0;
  switch (resource) {
    case 186: width = 597; height = 305; break;
    case 325: width = 493; height = 353; break;
    case 333: width = 526; height = 435; break;
    case 335: width = 606; height = 419; break;
    case 337:
    case 338:
      width = kSaveListWindowWidth;
      height = kSaveListWindowHeight;
      break;
    case 339: width = 111; height = 125; break;
    case 340:
      width = kSaveConfirmWindowWidth;
      height = kSaveConfirmWindowHeight;
      break;
    case 345: width = 281; height = 134; break;
    case 348: width = 315; height = 146; break;
    default: return;
  }
  close_top_menu();
  close_environment_settings();
  native_dialog_resource_ = resource;
  native_dialog_rect_ = {
      std::max<std::int32_t>(0, (client_width() - width) / 2),
      std::max<std::int32_t>(0, (client_height() - height) / 2),
      width,
      height,
  };
  native_dialog_message_rect_ = {};
  native_dialog_confirm_button_rect_ = {};
  native_dialog_hovered_control_ = -1;
  native_dialog_pressed_control_ = -1;
  native_dialog_hovered_row_ = -1;
  native_dialog_selected_row_ = -1;
  native_dialog_list_scroll_row_ = 0;
  native_dialog_tab_ = 0;
  native_dialog_hovered_tab_ = -1;
  native_dialog_roster_friendly_ = true;
  native_dialog_confirm_message_.clear();
  native_dialog_message_override_.clear();
  if (resource == 339) layout_native_dialog_339();
  if (resource == 337 || resource == 338) {
    rebuild_native_save_rows();
  } else if (resource == 186 || resource == 325 || resource == 333 ||
             resource == 335) {
    rebuild_native_dialog_rows();
  }
  if (resource == 340) {
    native_dialog_message_rect_ = kSaveConfirmMessageRect;
  }
}

void StartupApplication::rebuild_native_save_rows() noexcept {
  native_dialog_row_count_ = kNativeSaveSlotCount;
  native_dialog_list_scroll_row_ = 0;
  native_dialog_hovered_row_ = -1;
  native_dialog_selected_row_ = -1;
  for (std::int32_t slot = 0; slot < kNativeSaveSlotCount; ++slot) {
    native_dialog_rows_[static_cast<std::size_t>(slot)] =
        static_cast<std::uint16_t>(slot);
    const auto& header = native_save_slots_[static_cast<std::size_t>(slot)];
    std::string description;
    if (header.version == 0) {
      description = "\u672a\u4f7f\u7528\u4fdd\u5b58\u8fdb\u5ea6";
    } else if (header.mode == 3) {
      description = header.title;
      description += " - ";
      description += header.battle_name;
      description += " - (\u7b2c";
      description += save_slot_two_digits(header.turn);
      description += "\u56de\u5408)";
    } else if (header.mode == 4) {
      description = header.title;
      description += " - ";
      description += header.battle_name;
      description += " - \u6218\u6597\u7ed3\u675f";
    } else {
      description = header.title;
      description += "  ";
      description += header.battle_name;
      while (!description.empty() && description.back() == ' ') {
        description.pop_back();
      }
    }
    native_save_slot_descriptions_[static_cast<std::size_t>(slot)] =
        std::move(description);
  }
}

void StartupApplication::set_native_save_slot(
    std::int32_t slot, std::int32_t version, std::int32_t level,
    std::int32_t mode, std::int32_t turn, const char* title,
    const char* battle_name) {
  if (slot < 0 || slot >= kNativeSaveSlotCount) return;
  auto& summary = native_save_slots_[static_cast<std::size_t>(slot)];
  summary.version = static_cast<std::uint8_t>(version);
  summary.level = static_cast<std::uint8_t>(level);
  summary.mode = static_cast<std::uint8_t>(mode);
  summary.turn = static_cast<std::uint8_t>(turn);
  summary.title = title == nullptr ? "" : title;
  summary.battle_name = battle_name == nullptr ? "" : battle_name;
  rebuild_native_save_rows();
}

const NativeSaveSlotSummary& StartupApplication::native_save_slot(
    std::int32_t slot) const noexcept {
  static const NativeSaveSlotSummary empty{};
  return slot >= 0 && slot < kNativeSaveSlotCount
             ? native_save_slots_[static_cast<std::size_t>(slot)]
             : empty;
}

const char* StartupApplication::native_save_slot_description(
    std::int32_t slot) const noexcept {
  return slot >= 0 && slot < kNativeSaveSlotCount
             ? native_save_slot_descriptions_[static_cast<std::size_t>(slot)].c_str()
             : "";
}

std::int32_t StartupApplication::native_save_slot_version(
    std::int32_t slot) const noexcept {
  return native_save_slot(slot).version;
}

std::int32_t StartupApplication::native_save_slot_level(
    std::int32_t slot) const noexcept {
  return native_save_slot(slot).level;
}

std::int32_t StartupApplication::native_save_slot_mode(
    std::int32_t slot) const noexcept {
  return native_save_slot(slot).mode;
}

std::int32_t StartupApplication::native_save_slot_turn(
    std::int32_t slot) const noexcept {
  return native_save_slot(slot).turn;
}

const char* StartupApplication::native_save_slot_title(
    std::int32_t slot) const noexcept {
  return native_save_slot(slot).title.c_str();
}

const char* StartupApplication::native_save_slot_battle_name(
    std::int32_t slot) const noexcept {
  return native_save_slot(slot).battle_name.c_str();
}

void StartupApplication::open_native_save_confirmation(bool save) noexcept {
  if (native_dialog_resource_ != 337 && native_dialog_resource_ != 338) return;
  const auto slot = native_dialog_selected_row_;
  if (slot < 0 || slot >= kNativeSaveSlotCount) return;
  save_list_return_resource_ = save ? 338 : 337;
  std::string message = "\u8fdb\u5ea6No.";
  message += save_slot_two_digits(slot + 1);
  message += ": ";
  message += native_save_slot_description(slot);
  message += "\uFF0C\n";
  message += save ? "\u53ef\u4ee5\u4fdd\u5b58\u5417\uFF1F"
                  : "\u53ef\u4ee5\u8bfb\u53d6\u5417\uFF1F";
  open_native_dialog(340);
  native_dialog_selected_row_ = slot;
  native_dialog_confirm_message_ = std::move(message);
  layout_native_dialog_340();
}

void StartupApplication::restore_save_list_dialog() noexcept {
  const auto resource = save_list_return_resource_;
  const auto slot = native_storage_request_slot_ >= 0
                        ? native_storage_request_slot_
                        : native_dialog_selected_row_;
  if (resource != 337 && resource != 338) return;
  open_native_dialog(resource);
  if (slot >= 0 && slot < kNativeSaveSlotCount) {
    native_dialog_selected_row_ = slot;
  }
}

const char* StartupApplication::native_dialog_title() const noexcept {
  if (native_dialog_resource_ == 337) return "\u8bfb\u53d6";
  if (native_dialog_resource_ == 338) return "\u4fdd\u5b58";
  if (native_dialog_resource_ == 340) {
    return save_list_return_resource_ == 337 ? "\u8bfb\u53d6"
                                              : "\u4fdd\u5b58";
  }
  return "";
}

const char* StartupApplication::native_dialog_prompt() const noexcept {
  if (native_dialog_resource_ == 337) {
    return "\u8bf7\u9009\u62e9\u8bfb\u53d6\u54ea\u4e2a\u8fdb\u5ea6\u3002";
  }
  if (native_dialog_resource_ == 338) {
    return "\u8bf7\u9009\u62e9\u4fdd\u5b58\u54ea\u4e2a\u8fdb\u5ea6\u3002";
  }
  return "";
}

const char* StartupApplication::native_dialog_confirm_message() const noexcept {
  return native_dialog_confirm_message_.c_str();
}

const char* StartupApplication::native_dialog_message() const noexcept {
  return native_dialog_message_override_.empty()
             ? story_.scenario_text()
             : native_dialog_message_override_.c_str();
}

std::int32_t StartupApplication::take_native_storage_request() noexcept {
  active_storage_request_ = pending_storage_request_;
  pending_storage_request_ = kNativeStorageNone;
  return active_storage_request_;
}

void StartupApplication::finish_native_storage_request(bool success) noexcept {
  const auto request = active_storage_request_;
  active_storage_request_ = kNativeStorageNone;
  pending_storage_request_ = kNativeStorageNone;
  if (request == kNativeStorageNone) {
    native_storage_request_slot_ = -1;
    return;
  }
  if (request == kNativeStorageSave && success) {
    open_native_dialog(339);
    native_dialog_message_override_ = "\u4fdd\u5b58\u5b8c\u6bd5\u3002";
    layout_native_dialog_339();
    save_list_return_resource_ = 0;
    native_storage_request_slot_ = -1;
    return;
  }
  if (request == kNativeStorageLoad && success) {
    close_native_dialog();
    save_list_return_resource_ = 0;
    native_storage_request_slot_ = -1;
    return;
  }
  restore_save_list_dialog();
  native_storage_request_slot_ = -1;
}

bool StartupApplication::take_close_request() noexcept {
  const bool requested = close_requested_;
  close_requested_ = false;
  return requested;
}

void StartupApplication::begin_victory_condition_presentation() noexcept {
  // 0x449CEC begins with 0x449DE6(0). The browser represents the native mode
  // transaction directly so story time, camera state and non-client controls
  // remain frozen while resource 339 is modal.
  if (story_.scene_mode() != 3 || story_selector_ >= 0x3a ||
      presentation_suspended_) {
    return;
  }
  presentation_suspended_ = true;
  main_window_mode_ = 0;
  open_native_dialog(339);
}

void StartupApplication::finish_victory_condition_presentation() noexcept {
  if (!presentation_suspended_) return;
  // The native wrapper waits for the nested presentation counter to drain,
  // then invokes 0x45A0CE(0), and finally restores 0x449DE6(1). In the
  // event-driven browser, resource 339 cannot close until its modal input has
  // completed, so depth is zero at this point.
  (void)story_.center_battle_camera_rectangle(false);
  main_window_mode_ = story_.scene_mode();
  presentation_suspended_ = false;
}

void StartupApplication::layout_native_dialog_339() noexcept {
  const auto* message = native_dialog_message_override_.empty()
                            ? story_.scenario_text()
                            : native_dialog_message_override_.c_str();
  auto extent = measure_dialog_text(message);
  if (extent.native_bytes == 0 || extent.native_bytes > 0xf9) {
    extent = {12 * kDialogGlyphWidth, kDialogGlyphHeight, 12};
  }
  const auto message_width =
      std::max(kConfirm339InitialMessageRect.width, extent.width);
  const auto message_height = extent.height;
  const auto vertical_offset = message_height < kConfirm339InitialMessageRect.height
                                   ? (kConfirm339InitialMessageRect.height -
                                      message_height) /
                                         2
                                   : 0;
  const auto extra_width =
      std::max(0, message_width - kConfirm339InitialMessageRect.width);
  const auto extra_height =
      std::max(0, message_height - kConfirm339InitialMessageRect.height);
  const auto dialog_client_width =
      kConfirm339InitialClientWidth + extra_width;
  const auto button_space = std::max(0, dialog_client_width -
                                           kConfirm339InitialButtonRect.width);
  native_dialog_message_rect_ = {
      kConfirm339ClientLeft + kConfirm339InitialMessageRect.x,
      kConfirm339ClientTop + kConfirm339InitialMessageRect.y + vertical_offset,
      message_width,
      message_height,
  };
  native_dialog_confirm_button_rect_ = {
      kConfirm339ClientLeft + button_space / 2,
      kConfirm339ClientTop + kConfirm339InitialButtonRect.y + extra_height,
      kConfirm339InitialButtonRect.width,
      kConfirm339InitialButtonRect.height,
  };
  const auto window_width = kConfirm339InitialWindowWidth + extra_width;
  const auto window_height = kConfirm339InitialWindowHeight + extra_height;
  native_dialog_rect_ = {
      std::max<std::int32_t>(0, (client_width() - window_width) / 2),
      std::max<std::int32_t>(0, (client_height() - window_height) / 2),
      window_width,
      window_height,
  };
}

void StartupApplication::layout_native_dialog_340() noexcept {
  auto extent = measure_dialog_text(native_dialog_confirm_message_.c_str());
  if (extent.native_bytes == 0) {
    extent = {kDialogGlyphWidth, kDialogGlyphHeight, 1};
  }
  const auto message_width =
      std::max(kSaveConfirmMessageClientRect.width, extent.width);
  const auto message_height = extent.height;
  const auto vertical_offset =
      message_height < kSaveConfirmMessageClientRect.height
          ? (kSaveConfirmMessageClientRect.height - message_height) / 2
          : 0;
  const auto extra_width =
      std::max(0, message_width - kSaveConfirmMessageClientRect.width);
  const auto extra_height =
      std::max(0, message_height - kSaveConfirmMessageClientRect.height);
  native_dialog_message_rect_ = {
      kSaveConfirmClientLeft + kSaveConfirmMessageClientRect.x,
      kSaveConfirmClientTop + kSaveConfirmMessageClientRect.y + vertical_offset,
      message_width,
      message_height,
  };
  const auto window_width = kSaveConfirmWindowWidth + extra_width;
  const auto window_height = kSaveConfirmWindowHeight + extra_height;
  native_dialog_rect_ = {
      std::max<std::int32_t>(0, (client_width() - window_width) / 2),
      std::max<std::int32_t>(0, (client_height() - window_height) / 2),
      window_width,
      window_height,
  };
  const auto available_width = kSaveConfirmClientWidth + extra_width;
  const auto remaining = std::max(
      0, available_width - kSaveConfirmYesRect.width - kSaveConfirmNoRect.width);
  native_dialog_confirm_button_rect_ = {
      kSaveConfirmClientLeft + remaining / 3,
      kSaveConfirmClientTop + kSaveConfirmYesRect.y + extra_height,
      kSaveConfirmYesRect.width,
      kSaveConfirmYesRect.height,
  };
}

void StartupApplication::close_native_dialog() noexcept {
  const bool closing_victory_condition = native_dialog_resource_ == 339;
  native_dialog_resource_ = 0;
  native_dialog_rect_ = {};
  native_dialog_message_rect_ = {};
  native_dialog_confirm_button_rect_ = {};
  native_dialog_hovered_control_ = -1;
  native_dialog_pressed_control_ = -1;
  native_dialog_hovered_row_ = -1;
  native_dialog_selected_row_ = -1;
  native_dialog_list_scroll_row_ = 0;
  native_dialog_row_count_ = 0;
  native_dialog_tab_ = 0;
  native_dialog_hovered_tab_ = -1;
  native_dialog_confirm_message_.clear();
  native_dialog_message_override_.clear();
  if (closing_victory_condition) finish_victory_condition_presentation();
}

void StartupApplication::open_class_editor() noexcept {
  close_top_menu();
  close_native_dialog();
  close_environment_settings();
  class_editor_visible_ = true;
  class_editor_rect_ = kClassEditorWindow;
  class_editor_selected_class_ = 0;
  class_editor_scroll_row_ = 0;
  class_editor_hovered_row_ = -1;
  class_editor_hovered_control_ = -1;
  class_editor_pressed_control_ = -1;
  for (std::int32_t class_id = 0; class_id < StoryRuntime::kClassCount;
       ++class_id) {
    const auto range = story_.class_attack_range(class_id);
    class_editor_original_ranges_[static_cast<std::size_t>(class_id)] =
        static_cast<std::uint8_t>(range < 0 ? 0 : range);
  }
}

void StartupApplication::close_class_editor() noexcept {
  class_editor_visible_ = false;
  class_editor_rect_ = {};
  class_editor_selected_class_ = 0;
  class_editor_scroll_row_ = 0;
  class_editor_hovered_row_ = -1;
  class_editor_hovered_control_ = -1;
  class_editor_pressed_control_ = -1;
}

std::int32_t StartupApplication::class_editor_list_visible_rows() const noexcept {
  return std::min<std::int32_t>(StoryRuntime::kClassCount,
                                kClassEditorVisibleRows);
}

void StartupApplication::scroll_class_editor(std::int32_t rows) noexcept {
  const auto maximum =
      std::max<std::int32_t>(0, StoryRuntime::kClassCount - kClassEditorVisibleRows);
  class_editor_scroll_row_ =
      std::clamp(class_editor_scroll_row_ + rows, 0, maximum);
  class_editor_selected_class_ =
      std::clamp(class_editor_selected_class_, class_editor_scroll_row_,
                 class_editor_scroll_row_ + kClassEditorVisibleRows - 1);
}

std::int32_t StartupApplication::hit_test_class_editor_control(
    std::int32_t x, std::int32_t y) const noexcept {
  if (!focused_ || !class_editor_visible_ || !contains(class_editor_rect_, x, y)) {
    return -1;
  }
  const auto local_x = x - class_editor_rect_.x;
  const auto local_y = y - class_editor_rect_.y;
  if (contains(kClassEditorList, local_x, local_y)) return kClassEditorListControl;
  if (contains(kClassEditorDecreaseRect, local_x, local_y)) {
    return kClassEditorDecreaseControl;
  }
  if (contains(kClassEditorIncreaseRect, local_x, local_y)) {
    return kClassEditorIncreaseControl;
  }
  if (contains(kClassEditorRestoreRect, local_x, local_y)) {
    return kClassEditorRestoreControl;
  }
  if (contains(kClassEditorRestoreAllRect, local_x, local_y)) {
    return kClassEditorRestoreAllControl;
  }
  if (contains(kClassEditorCloseRect, local_x, local_y)) {
    return kClassEditorCloseControl;
  }
  return -1;
}

std::int32_t StartupApplication::hit_test_class_editor_row(
    std::int32_t x, std::int32_t y) const noexcept {
  if (hit_test_class_editor_control(x, y) != kClassEditorListControl) return -1;
  const auto local_x = x - class_editor_rect_.x;
  const auto local_y = y - class_editor_rect_.y;
  if (local_x >= kClassEditorList.x + kClassEditorList.width - 12) return -1;
  const auto row =
      (local_y - kClassEditorList.y) / kClassEditorRowHeight;
  const auto class_id = class_editor_scroll_row_ + row;
  return row >= 0 && row < kClassEditorVisibleRows &&
                 class_id < StoryRuntime::kClassCount
             ? class_id
             : -1;
}

void StartupApplication::change_class_editor_range(std::int32_t delta) noexcept {
  const auto current = story_.class_attack_range(class_editor_selected_class_);
  if (current < 0) return;
  const auto range = std::clamp(current + delta, 0, 31);
  if (story_.set_class_attack_range(class_editor_selected_class_, range)) {
    queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
  }
}

void StartupApplication::restore_class_editor_range() noexcept {
  if (class_editor_selected_class_ < 0 ||
      class_editor_selected_class_ >= StoryRuntime::kClassCount) {
    return;
  }
  const auto range = static_cast<std::int32_t>(
      class_editor_original_ranges_[static_cast<std::size_t>(
          class_editor_selected_class_)]);
  if (story_.set_class_attack_range(class_editor_selected_class_, range)) {
    queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
  }
}

void StartupApplication::restore_all_class_editor_ranges() noexcept {
  bool changed = false;
  for (std::int32_t class_id = 0; class_id < StoryRuntime::kClassCount;
       ++class_id) {
    const auto range = static_cast<std::int32_t>(
        class_editor_original_ranges_[static_cast<std::size_t>(class_id)]);
    changed = story_.set_class_attack_range(class_id, range) || changed;
  }
  if (changed) {
    queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
  }
}

Rect StartupApplication::settings_control_rect(std::int32_t control) const noexcept {
  for (const auto& spec : kSettingsControls) {
    if (spec.id != control) continue;
    return {settings_window_rect_.x + kSettingsClientLeft + spec.rect.x,
            settings_window_rect_.y + kSettingsClientTop + spec.rect.y,
            spec.rect.width, spec.rect.height};
  }
  return {};
}

bool StartupApplication::settings_checked(std::int32_t control) const noexcept {
  switch (control) {
    case 1036: return settings_draft_.music;
    case 1037: return settings_draft_.sound;
    case 1038: return settings_draft_.auto_maximize;
    case 1005: return settings_draft_.auto_minimap;
    case 1006: return settings_draft_.keep_dialogue_open;
    case 1035: return settings_draft_.message_speed == 0;
    case 1043: return settings_draft_.message_speed == 1;
    case 1033: return settings_draft_.message_speed == 2;
    case 1034: return settings_draft_.movement_speed == 0;
    case 1044: return settings_draft_.movement_speed == 1;
    case 1040: return settings_draft_.movement_speed == 2;
    default: return false;
  }
}

void StartupApplication::open_environment_settings() noexcept {
  close_top_menu();
  close_native_dialog();
  close_class_editor();
  settings_draft_ = settings_state_;
  settings_window_rect_ = {
      std::max<std::int32_t>(0, (client_width() - kSettingsWindowWidth) / 2),
      std::max<std::int32_t>(0, (client_height() - kSettingsWindowHeight) / 2),
      kSettingsWindowWidth,
      kSettingsWindowHeight,
  };
  settings_hovered_control_ = -1;
  settings_pressed_control_ = -1;
  settings_combo_open_ = false;
  settings_combo_hovered_row_ = -1;
  hovered_menu_ = -1;
  pressed_menu_ = -1;
  settings_visible_ = true;
}

void StartupApplication::close_environment_settings() noexcept {
  settings_visible_ = false;
  settings_window_rect_ = {};
  settings_hovered_control_ = -1;
  settings_pressed_control_ = -1;
  settings_combo_open_ = false;
  settings_combo_hovered_row_ = -1;
}

std::int32_t StartupApplication::hit_test_settings_combo_row(
    std::int32_t x, std::int32_t y) const noexcept {
  if (!settings_combo_open_) return -1;
  const auto combo = settings_control_rect(kSettingsComboControl);
  const auto popup_top = combo.y + combo.height;
  if (x < combo.x || x >= combo.x + combo.width || y < popup_top ||
      y >= popup_top + kSettingsComboRows * kSettingsComboRowHeight) {
    return -1;
  }
  return (y - popup_top) / kSettingsComboRowHeight;
}

std::int32_t StartupApplication::hit_test_settings_control(
    std::int32_t x, std::int32_t y) const noexcept {
  if (!focused_ || !settings_visible_) return -1;
  if (x >= settings_window_rect_.x + settings_window_rect_.width - 31 &&
      x < settings_window_rect_.x + settings_window_rect_.width &&
      y >= settings_window_rect_.y && y < settings_window_rect_.y + 31) {
    return kSettingsCloseControl;
  }
  if (settings_combo_open_ &&
      hit_test_settings_combo_row(x, y) >= 0) {
    return kSettingsComboControl;
  }
  for (const auto& spec : kSettingsControls) {
    const auto rect = settings_control_rect(spec.id);
    if (contains(rect, x, y)) return spec.id;
  }
  return -1;
}

bool StartupApplication::click_settings_control(std::int32_t control) noexcept {
  if (!settings_visible_) return false;
  switch (control) {
    case kSettingsCloseControl:
    case kSettingsCancelControl:
      close_environment_settings();
      return true;
    case kSettingsConfirmControl:
      apply_environment_settings();
      close_environment_settings();
      return true;
    case 1036: settings_draft_.music = !settings_draft_.music; return true;
    case 1037: settings_draft_.sound = !settings_draft_.sound; return true;
    case 1038:
      settings_draft_.auto_maximize = !settings_draft_.auto_maximize;
      return true;
    case 1005:
      settings_draft_.auto_minimap = !settings_draft_.auto_minimap;
      return true;
    case 1006:
      settings_draft_.keep_dialogue_open = !settings_draft_.keep_dialogue_open;
      return true;
    case 1035: case 1043: case 1033: {
      for (std::int32_t index = 0; index < 3; ++index) {
        if (kSettingsMessageSpeedControls[index] == control) {
          settings_draft_.message_speed = index;
          return true;
        }
      }
      return false;
    }
    case 1034: case 1044: case 1040:
      for (std::int32_t index = 0; index < 3; ++index) {
        if (kSettingsMovementSpeedControls[index] == control) {
          settings_draft_.movement_speed = index;
          return true;
        }
      }
      return false;
    case kSettingsComboControl:
      if (settings_combo_open_) {
        const auto row = settings_combo_hovered_row_;
        settings_combo_open_ = false;
        settings_combo_hovered_row_ = -1;
        if (row >= 0 && row < kSettingsComboRows) {
          settings_draft_.dialogue_pattern = row;
        }
      } else {
        settings_combo_open_ = true;
        settings_combo_hovered_row_ = settings_draft_.dialogue_pattern;
      }
      return true;
    default:
      return false;
  }
}

void StartupApplication::apply_environment_settings() noexcept {
  settings_state_ = settings_draft_;
}

void StartupApplication::rebuild_native_dialog_rows() noexcept {
  native_dialog_row_count_ = 0;
  if (native_dialog_resource_ == 325) {
    const bool weapons = native_dialog_tab_ == 0;
    std::size_t count = 0;
    for (std::int32_t item_id = 0; item_id < story_.item_count(); ++item_id) {
      const auto category = story_.item_category(item_id);
      if (category < 0 || ((category < 63) != weapons)) continue;
      native_dialog_rows_[count++] = static_cast<std::uint16_t>(item_id);
    }
    native_dialog_row_count_ = static_cast<std::int32_t>(count);
    native_dialog_list_scroll_row_ = 0;
    native_dialog_hovered_row_ = -1;
    native_dialog_selected_row_ = -1;
    return;
  }
  if (native_dialog_resource_ == 335) {
    for (std::int32_t terrain_id = 0; terrain_id < 28; ++terrain_id) {
      native_dialog_rows_[static_cast<std::size_t>(terrain_id)] =
          static_cast<std::uint16_t>(terrain_id);
    }
    native_dialog_row_count_ = 28;
    native_dialog_list_scroll_row_ = 0;
    native_dialog_hovered_row_ = -1;
    native_dialog_selected_row_ = -1;
    return;
  }
  if (native_dialog_resource_ == 333) {
    for (std::size_t index = 0; index < kTreasureItemIds.size(); ++index) {
      native_dialog_rows_[index] = kTreasureItemIds[index];
    }
    native_dialog_row_count_ = static_cast<std::int32_t>(kTreasureItemIds.size());
    native_dialog_list_scroll_row_ = 0;
    native_dialog_hovered_row_ = -1;
    native_dialog_selected_row_ = -1;
    return;
  }
  if (native_dialog_resource_ != 186) return;
  std::array<std::pair<std::uint16_t, std::uint16_t>,
             StoryRuntime::kBattleActorCount>
      sorted{};
  std::size_t count = 0;
  for (std::int32_t slot = 0; slot < static_cast<std::int32_t>(StoryRuntime::kBattleActorCount);
       ++slot) {
    const auto& actor = story_.battle_actor(slot);
    if (actor.status_class != 2) continue;
    const bool friendly = slot < 0x23;
    if (friendly != native_dialog_roster_friendly_) continue;
    sorted[count++] = {actor.unit_id, static_cast<std::uint16_t>(slot)};
  }
  std::stable_sort(sorted.begin(), sorted.begin() + count,
                   [](const auto& left, const auto& right) {
                     return left.first < right.first;
                   });
  native_dialog_row_count_ = static_cast<std::int32_t>(count);
  for (std::size_t index = 0; index < count; ++index) {
    native_dialog_rows_[index] = sorted[index].second;
  }
  native_dialog_list_scroll_row_ = 0;
  native_dialog_hovered_row_ = -1;
  native_dialog_selected_row_ = -1;
}

std::int32_t StartupApplication::native_dialog_row_slot(
    std::int32_t row) const noexcept {
  if (row < 0 || row >= native_dialog_row_count_) return -1;
  return native_dialog_rows_[static_cast<std::size_t>(row)];
}

std::int32_t StartupApplication::native_dialog_list_visible_rows() const noexcept {
  if (native_dialog_resource_ == 337 || native_dialog_resource_ == 338) {
    return std::min(native_dialog_row_count_, kSaveListVisibleRows);
  }
  if (native_dialog_resource_ == 186) {
    return std::min(native_dialog_row_count_, kRosterVisibleRows);
  }
  if (native_dialog_resource_ == 325) {
    return std::min(native_dialog_row_count_, kItemOverviewVisibleRows);
  }
  if (native_dialog_resource_ == 335) {
    return std::min(native_dialog_row_count_, kTerrainListVisibleRows);
  }
  if (native_dialog_resource_ == 333) {
    return std::min(native_dialog_row_count_, kTreasureGridRows);
  }
  return 0;
}

void StartupApplication::scroll_native_dialog_list(std::int32_t rows) noexcept {
  if (rows == 0) return;
  const auto visible_rows =
      native_dialog_resource_ == 337 || native_dialog_resource_ == 338
          ? kSaveListVisibleRows
          : native_dialog_resource_ == 186
          ? kRosterVisibleRows
          : native_dialog_resource_ == 325
                ? kItemOverviewVisibleRows
                : native_dialog_resource_ == 335
                      ? kTerrainListVisibleRows
                      : native_dialog_resource_ == 333 ? kTreasureGridRows : 0;
  if (visible_rows == 0) return;
  const auto page_rows = native_dialog_resource_ == 333
                             ? (native_dialog_row_count_ + kTreasureGridColumns - 1) /
                                   kTreasureGridColumns
                             : native_dialog_row_count_;
  const auto maximum = std::max(0, page_rows - visible_rows);
  native_dialog_list_scroll_row_ =
      std::clamp(native_dialog_list_scroll_row_ + rows, 0, maximum);
}

std::int32_t StartupApplication::hit_test_native_dialog_row(
    std::int32_t x, std::int32_t y) const noexcept {
  if (native_dialog_resource_ == 337 || native_dialog_resource_ == 338) {
    const auto list_x =
        native_dialog_rect_.x + kSaveListClientLeft + kSaveListRect.x;
    const auto list_y =
        native_dialog_rect_.y + kSaveListClientTop + kSaveListRect.y;
    if (x < list_x || x >= list_x + kSaveListRect.width ||
        y < list_y ||
        y >= list_y + kSaveListVisibleRows * kSaveListRowHeight) {
      return -1;
    }
    const auto row =
        native_dialog_list_scroll_row_ + (y - list_y) / kSaveListRowHeight;
    return row < native_dialog_row_count_ ? row : -1;
  }
  if (native_dialog_resource_ == 333) {
    const auto list_x = native_dialog_rect_.x + kTreasureGridRect.x;
    const auto list_y = native_dialog_rect_.y + kTreasureGridRect.y;
    if (x < list_x || x >= list_x + kTreasureGridRect.width ||
        y < list_y || y >= list_y + kTreasureGridRect.height) {
      return -1;
    }
    const auto column = (x - list_x) / kTreasureCardWidth;
    const auto visible_row = (y - list_y) / kTreasureCardHeight;
    const auto row =
        (native_dialog_list_scroll_row_ + visible_row) * kTreasureGridColumns + column;
    return row < native_dialog_row_count_ ? row : -1;
  }
  const auto list = native_dialog_resource_ == 186
                        ? kRosterListRect
                        : native_dialog_resource_ == 325
                              ? kItemOverviewListRect
                              : native_dialog_resource_ == 335 ? kTerrainListRect
                                                               : Rect{};
  if (list.width == 0 || list.height == 0) return -1;
  const auto list_x = native_dialog_rect_.x + list.x;
  const auto list_y = native_dialog_rect_.y + list.y;
  const auto header = native_dialog_resource_ == 186
                          ? 22
                          : native_dialog_resource_ == 335 ? 16
                                                           : kItemOverviewHeaderHeight;
  const auto border = native_dialog_resource_ == 325
                          ? 1
                          : native_dialog_resource_ == 335 ? 2 : 0;
  const auto row_height = native_dialog_resource_ == 186
                              ? kRosterRowHeight
                              : native_dialog_resource_ == 335 ? 49
                                                               : kItemOverviewRowHeight;
  const auto rows_top = list_y + border + header;
  const auto rows_right = native_dialog_resource_ == 325
                              ? list_x + list.width - 17
                              : native_dialog_resource_ == 335
                                    ? list_x + list.width - 21
                                    : list_x + list.width - 5;
  if (x < list_x + border || x >= rows_right ||
      y < rows_top || y >= rows_top + native_dialog_list_visible_rows() * row_height) {
    return -1;
  }
  const auto visible_row = (y - rows_top) / row_height;
  const auto row = native_dialog_list_scroll_row_ + visible_row;
  return row < native_dialog_row_count_ ? row : -1;
}

std::int32_t StartupApplication::hit_test_native_dialog_control(
    std::int32_t x, std::int32_t y) const noexcept {
  if (native_dialog_resource_ == 0 || !contains(native_dialog_rect_, x, y)) return -1;
  if (native_dialog_resource_ != 339 &&
      y < native_dialog_rect_.y + 31 &&
      x >= native_dialog_rect_.x + native_dialog_rect_.width - 31) {
    return kDialogCloseControl;
  }
  auto hit = [this, x, y](std::int32_t control, Rect rect) {
    rect.x += native_dialog_rect_.x;
    rect.y += native_dialog_rect_.y;
    return contains(rect, x, y) ? control : -1;
  };
  if (native_dialog_resource_ == 339) {
    return hit(kConfirm339ButtonControl, native_dialog_confirm_button_rect_) ==
                   kConfirm339ButtonControl
               ? kConfirm339ButtonControl
               : -1;
  }
  if (native_dialog_resource_ == 337 || native_dialog_resource_ == 338) {
    const Rect list_rect{kSaveListClientLeft + kSaveListRect.x,
                         kSaveListClientTop + kSaveListRect.y,
                         kSaveListRect.width, kSaveListRect.height};
    if (hit(kSaveListControl, list_rect) == kSaveListControl) {
      return hit_test_native_dialog_row(x, y) >= 0 ? kSaveListControl : -1;
    }
    const Rect cancel_rect{kSaveListClientLeft + kSaveCancelRect.x,
                           kSaveListClientTop + kSaveCancelRect.y,
                           kSaveCancelRect.width, kSaveCancelRect.height};
    if (hit(kSaveDialogCancelControl, cancel_rect) ==
        kSaveDialogCancelControl) {
      return kSaveDialogCancelControl;
    }
    return -1;
  }
  if (native_dialog_resource_ == 340) {
    const auto available_width = native_dialog_rect_.width - 16;
    const auto remaining = std::max(
        0, available_width - kSaveConfirmYesRect.width -
               kSaveConfirmNoRect.width);
    const auto button_y = kSaveConfirmClientTop + kSaveConfirmYesRect.y +
                          std::max(0, native_dialog_rect_.height -
                                          kSaveConfirmWindowHeight);
    const Rect yes_rect{kSaveConfirmClientLeft + remaining / 3, button_y,
                        kSaveConfirmYesRect.width, kSaveConfirmYesRect.height};
    const Rect no_rect{kSaveConfirmClientLeft + kSaveConfirmYesRect.width +
                           (remaining * 2) / 3,
                       button_y, kSaveConfirmNoRect.width,
                       kSaveConfirmNoRect.height};
    if (hit(kSaveConfirmYesControl, yes_rect) ==
        kSaveConfirmYesControl) {
      return kSaveConfirmYesControl;
    }
    if (hit(kSaveConfirmNoControl, no_rect) ==
        kSaveConfirmNoControl) {
      return kSaveConfirmNoControl;
    }
    return -1;
  }
  if (native_dialog_resource_ == 186) {
    if (hit(kRosterListControl, kRosterListRect) == kRosterListControl) {
      return hit_test_native_dialog_row(x, y) >= 0 ? kRosterListControl : -1;
    }
    if (hit(kDialogConfirmControl, {515, 271, 68, 20}) == kDialogConfirmControl) {
      return kDialogConfirmControl;
    }
    if (hit(kRosterFriendlyControl, {28, 277, 53, 14}) == kRosterFriendlyControl) {
      return kRosterFriendlyControl;
    }
    if (hit(kRosterEnemyControl, {88, 277, 45, 14}) == kRosterEnemyControl) {
      return kRosterEnemyControl;
    }
  }
  if (native_dialog_resource_ == 325) {
    if (hit(kNativeTabControl, kItemOverviewTabRect) == kNativeTabControl) {
      return kNativeTabControl;
    }
    if (hit(kItemOverviewListControl, kItemOverviewListRect) ==
        kItemOverviewListControl) {
      return hit_test_native_dialog_row(x, y) >= 0 ? kItemOverviewListControl
                                                   : -1;
    }
    if (hit(kDialogConfirmControl, kItemConfirmRect) == kDialogConfirmControl) {
      return kDialogConfirmControl;
    }
  }
  if (native_dialog_resource_ == 335) {
    if (hit(kTerrainListControl, kTerrainListRect) == kTerrainListControl) {
      return hit_test_native_dialog_row(x, y) >= 0 ? kTerrainListControl : -1;
    }
  }
  if (native_dialog_resource_ == 333 &&
      hit(kTreasureGridControl, kTreasureGridRect) == kTreasureGridControl) {
    return hit_test_native_dialog_row(x, y) >= 0 ? kTreasureGridControl : -1;
  }
  if (native_dialog_resource_ == 335 &&
      hit(kDialogConfirmControl, {526, 387, 66, 21}) == kDialogConfirmControl) {
    return kDialogConfirmControl;
  }
  if (native_dialog_resource_ == 348 &&
      hit(kDialogConfirmControl, {116, 106, 65, 21}) == kDialogConfirmControl) {
    return kDialogConfirmControl;
  }
  return -1;
}

bool StartupApplication::click_native_dialog_control(std::int32_t control) noexcept {
  if (control == kDialogCloseControl || control == kDialogConfirmControl ||
      control == kConfirm339ButtonControl) {
    queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
    close_native_dialog();
    return true;
  }
  if ((native_dialog_resource_ == 337 || native_dialog_resource_ == 338) &&
      control == kSaveListControl && native_dialog_hovered_row_ >= 0) {
    native_dialog_selected_row_ = native_dialog_hovered_row_;
    queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
    open_native_save_confirmation(native_dialog_resource_ == 338);
    return true;
  }
  if (native_dialog_resource_ == 340) {
    if (control == kSaveConfirmNoControl) {
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      restore_save_list_dialog();
      return true;
    }
    if (control == kSaveConfirmYesControl) {
      const auto slot = native_dialog_selected_row_;
      if (slot < 0 || slot >= kNativeSaveSlotCount) return false;
      pending_storage_request_ = save_list_return_resource_ == 338
                                     ? kNativeStorageSave
                                     : kNativeStorageLoad;
      native_storage_request_slot_ = slot;
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      close_native_dialog();
      return true;
    }
    return false;
  }
  if (native_dialog_resource_ == 325) {
    if (control == kNativeTabControl && native_dialog_hovered_tab_ >= 0) {
      if (native_dialog_tab_ != native_dialog_hovered_tab_) {
        native_dialog_tab_ = native_dialog_hovered_tab_;
        rebuild_native_dialog_rows();
      }
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      return true;
    }
    if (control == kItemOverviewListControl && native_dialog_hovered_row_ >= 0) {
      native_dialog_selected_row_ = native_dialog_hovered_row_;
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      return true;
    }
  }
  if (native_dialog_resource_ == 335 &&
      control == kTerrainListControl && native_dialog_hovered_row_ >= 0) {
    return true;
  }
  if (native_dialog_resource_ == 333 &&
      control == kTreasureGridControl && native_dialog_hovered_row_ >= 0) {
    native_dialog_selected_row_ = native_dialog_hovered_row_;
    queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
    return true;
  }
  if (native_dialog_resource_ != 186) return false;
  if (control == kRosterFriendlyControl || control == kRosterEnemyControl) {
    native_dialog_roster_friendly_ = control == kRosterFriendlyControl;
    rebuild_native_dialog_rows();
    queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
    return true;
  }
  if (control == kRosterListControl && native_dialog_hovered_row_ >= 0) {
    native_dialog_selected_row_ = native_dialog_hovered_row_;
    queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
    return true;
  }
  return false;
}

void StartupApplication::set_pointer(std::int32_t client_x, std::int32_t client_y) noexcept {
  if (settings_visible_) {
    hovered_menu_ = -1;
    pressed_menu_ = -1;
    settings_hovered_control_ = hit_test_settings_control(client_x, client_y);
    settings_combo_hovered_row_ =
        hit_test_settings_combo_row(client_x, client_y);
    if (settings_pressed_control_ != -1 &&
        settings_pressed_control_ != settings_hovered_control_) {
      settings_pressed_control_ = -1;
    }
    if (stage_ == Stage::opening_scene) story_.set_pointer(-1, -1);
    return;
  }
  hovered_menu_ = hit_test_menu(client_x, client_y);
  if (pressed_menu_ >= 0 && pressed_menu_ != hovered_menu_) {
    pressed_menu_ = -1;
  }
  if (class_editor_visible_) {
    class_editor_hovered_control_ =
        hit_test_class_editor_control(client_x, client_y);
    class_editor_hovered_row_ =
        hit_test_class_editor_row(client_x, client_y);
    if (class_editor_pressed_control_ != -1 &&
        class_editor_pressed_control_ != class_editor_hovered_control_) {
      class_editor_pressed_control_ = -1;
    }
    if (stage_ == Stage::opening_scene) story_.set_pointer(-1, -1);
    return;
  }
  if (native_dialog_resource_ != 0) {
    native_dialog_hovered_control_ =
        hit_test_native_dialog_control(client_x, client_y);
    native_dialog_hovered_row_ = hit_test_native_dialog_row(client_x, client_y);
    native_dialog_hovered_tab_ = -1;
    if (native_dialog_resource_ == 325) {
      const auto tab_x = native_dialog_rect_.x + kItemOverviewTabRect.x;
      const auto tab_y = native_dialog_rect_.y + kItemOverviewTabRect.y;
      if (client_x >= tab_x && client_x < tab_x + kItemOverviewTabRect.width &&
          client_y >= tab_y && client_y < tab_y + kItemOverviewTabRect.height) {
        native_dialog_hovered_tab_ = (client_x - tab_x) / 60;
      }
    }
    if (native_dialog_pressed_control_ != -1 &&
        native_dialog_pressed_control_ != native_dialog_hovered_control_) {
      native_dialog_pressed_control_ = -1;
    }
    if (stage_ == Stage::opening_scene) story_.set_pointer(-1, -1);
    return;
  }
  const auto root = hit_test_top_menu_root(client_x, client_y);
  top_menu_hovered_root_ = root;
  if (top_menu_root_ >= 0) {
    top_menu_hovered_item_ = hit_test_top_menu_item(client_x, client_y);
    if (top_menu_hovered_item_ < 0 && root >= 0 && root != top_menu_root_) {
      open_top_menu(root);
      top_menu_hovered_item_ = -1;
    }
    if (top_menu_pressed_item_ >= 0 &&
        top_menu_pressed_item_ != top_menu_hovered_item_) {
      top_menu_pressed_item_ = -1;
    }
    if (stage_ == Stage::opening_scene) story_.set_pointer(-1, -1);
    return;
  }
  if (root >= 0 && stage_ == Stage::opening_scene) {
    story_.set_pointer(-1, -1);
    return;
  }
  if (stage_ == Stage::opening_scene) story_.set_pointer(client_x, client_y);
}

void StartupApplication::pointer_down() noexcept {
  if (settings_visible_) {
    pointer_consumed_ = true;
    if (settings_combo_open_ &&
        settings_hovered_control_ != kSettingsComboControl) {
      settings_combo_open_ = false;
      settings_combo_hovered_row_ = -1;
      settings_pressed_control_ = -1;
      return;
    }
    settings_pressed_control_ = settings_hovered_control_;
    return;
  }
  if (class_editor_visible_) {
    pointer_consumed_ = true;
    class_editor_pressed_control_ = class_editor_hovered_control_;
    return;
  }
  if (native_dialog_resource_ != 0) {
    pointer_consumed_ = true;
    native_dialog_pressed_control_ = native_dialog_hovered_control_;
    return;
  }
  if (stage_ == Stage::opening_scene && top_menu_hovered_root_ >= 0) {
    pointer_consumed_ = true;
    open_top_menu(top_menu_hovered_root_);
    return;
  }
  if (top_menu_root_ >= 0) {
    pointer_consumed_ = true;
    if (top_menu_hovered_item_ >= 0) {
      const auto& root = kTopMenuRoots[top_menu_root_];
      if (top_menu_popup_item_enabled(top_menu_root_, top_menu_hovered_item_)) {
        top_menu_pressed_item_ = top_menu_hovered_item_;
        (void)root;
      }
    } else if (top_menu_hovered_root_ >= 0) {
      open_top_menu(top_menu_hovered_root_);
    } else {
      close_top_menu();
    }
    return;
  }
  if (stage_ == Stage::opening_scene) {
    story_.pointer_down();
    return;
  }
  if (hovered_menu_ >= 0) {
    pressed_menu_ = hovered_menu_;
  }
}

void StartupApplication::pointer_up() noexcept {
  if (settings_visible_) {
    pointer_consumed_ = true;
    const auto pressed = settings_pressed_control_;
    settings_pressed_control_ = -1;
    if (pressed != -1 && pressed == settings_hovered_control_) {
      click_settings_control(pressed);
    } else if (settings_combo_open_ && pressed == -1 &&
               settings_hovered_control_ == -1) {
      settings_combo_open_ = false;
      settings_combo_hovered_row_ = -1;
    }
    return;
  }
  if (class_editor_visible_) {
    pointer_consumed_ = true;
    const auto pressed = class_editor_pressed_control_;
    class_editor_pressed_control_ = -1;
    if (pressed != -1 && pressed != class_editor_hovered_control_) return;
    switch (pressed) {
      case kClassEditorListControl:
        if (class_editor_hovered_row_ >= 0) {
          class_editor_selected_class_ = class_editor_hovered_row_;
          queue_audio(
              {AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
        }
        return;
      case kClassEditorDecreaseControl:
        change_class_editor_range(-1);
        return;
      case kClassEditorIncreaseControl:
        change_class_editor_range(1);
        return;
      case kClassEditorRestoreControl:
        restore_class_editor_range();
        return;
      case kClassEditorRestoreAllControl:
        restore_all_class_editor_ranges();
        return;
      case kClassEditorCloseControl:
        close_class_editor();
        return;
      default:
        return;
    }
  }
  if (native_dialog_resource_ != 0) {
    pointer_consumed_ = true;
    const auto pressed = native_dialog_pressed_control_;
    native_dialog_pressed_control_ = -1;
    if (pressed != -1 && pressed == native_dialog_hovered_control_) {
      click_native_dialog_control(pressed);
    }
    return;
  }
  if (top_menu_root_ >= 0) {
    pointer_consumed_ = true;
    const auto pressed = top_menu_pressed_item_;
    top_menu_pressed_item_ = -1;
    if (pressed >= 0 && pressed == top_menu_hovered_item_) {
      const auto command = top_menu_popup_item_command(top_menu_root_, pressed);
      if (command != 0) dispatch_top_menu_command(command);
    }
    return;
  }
  if (stage_ == Stage::opening_scene) {
    story_.pointer_up();
    return;
  }
  const std::int32_t pressed = pressed_menu_;
  pressed_menu_ = -1;
  if (pressed < 0 || pressed != hovered_menu_) {
    return;
  }

  // Resource 193 sends its normal BN_CLICKED path. The shared UI-sound wrapper
  // is 0x465392 and sound id zero is the native button effect.
  queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
  queued_command_ = kApplicationMenuCommands[pressed];
  if (queued_command_ == 1027) {
    queue_audio({AudioCommand::Type::stop_music, nullptr, -1, false});
    menu_visible_ = false;
    hovered_menu_ = -1;
    stage_ = Stage::opening_scene;
    story_.start();
  } else if (queued_command_ == 1058) {
    open_environment_settings();
  }
}

void StartupApplication::cancel_pointer() noexcept {
  pressed_menu_ = -1;
  top_menu_pressed_item_ = -1;
  native_dialog_pressed_control_ = -1;
  class_editor_pressed_control_ = -1;
  settings_pressed_control_ = -1;
}

std::int32_t StartupApplication::take_command() noexcept {
  const std::int32_t command = queued_command_;
  queued_command_ = 0;
  return command;
}

bool StartupApplication::take_pointer_consumed() noexcept {
  const bool consumed = pointer_consumed_;
  pointer_consumed_ = false;
  return consumed;
}

void StartupApplication::queue_audio(AudioCommand command) noexcept {
  if (audio_count_ >= sizeof(audio_queue_) / sizeof(audio_queue_[0])) {
    return;
  }
  const std::uint8_t index = static_cast<std::uint8_t>((audio_head_ + audio_count_) % 8);
  audio_queue_[index] = command;
  ++audio_count_;
}

bool StartupApplication::take_audio(AudioCommand& command) noexcept {
  if (audio_count_ == 0) {
    command = {};
    return false;
  }
  command = audio_queue_[audio_head_];
  audio_head_ = static_cast<std::uint8_t>((audio_head_ + 1) % 8);
  --audio_count_;
  return true;
}

std::int32_t StartupApplication::window_width() const noexcept {
  return client_width() + kBorderWidth * 2;
}

std::int32_t StartupApplication::window_height() const noexcept {
  return client_height() + kBorderWidth * 2 + kTitleHeight + kMenuBarHeight;
}

std::int32_t StartupApplication::client_origin_x() const noexcept { return kBorderWidth; }

std::int32_t StartupApplication::client_origin_y() const noexcept {
  return kBorderWidth + kTitleHeight + kMenuBarHeight;
}

std::int32_t StartupApplication::client_width() const noexcept { return kStartupClientWidth; }

std::int32_t StartupApplication::client_height() const noexcept { return kStartupClientHeight; }

Rect StartupApplication::application_menu_rect() const noexcept { return kApplicationMenuWindow; }

Rect StartupApplication::application_menu_button(std::int32_t index) const noexcept {
  return index >= 0 && index < kApplicationMenuCount ? kApplicationMenuButtons[index] : Rect{};
}

std::int32_t StartupApplication::application_menu_command(std::int32_t index) const noexcept {
  return index >= 0 && index < kApplicationMenuCount ? kApplicationMenuCommands[index] : 0;
}

const char* StartupApplication::application_menu_label(std::int32_t index) const noexcept {
  return index >= 0 && index < kApplicationMenuCount ? kApplicationMenuLabels[index] : "";
}

const char* StartupApplication::top_menu_label(std::int32_t index) const noexcept {
  return index >= 0 && index < kTopMenuCount ? kTopMenuLabels[index] : "";
}

Rect StartupApplication::top_menu_root_rect(std::int32_t index) const noexcept {
  return index >= 0 && index < kTopMenuCount ? kTopMenuRoots[index].root : Rect{};
}

Rect StartupApplication::top_menu_popup_rect(std::int32_t root) const noexcept {
  return root >= 0 && root < kTopMenuCount ? kTopMenuRoots[root].popup : Rect{};
}

std::int32_t StartupApplication::top_menu_popup_item_count(
    std::int32_t root) const noexcept {
  return root >= 0 && root < kTopMenuCount ? kTopMenuRoots[root].item_count : 0;
}

Rect StartupApplication::top_menu_popup_item_rect(
    std::int32_t root, std::int32_t item) const noexcept {
  if (root < 0 || root >= kTopMenuCount || item < 0 ||
      item >= kTopMenuRoots[root].item_count) {
    return {};
  }
  auto rect = kTopMenuRoots[root].items[item].rect;
  rect.x += kTopMenuRoots[root].popup.x;
  rect.y += kTopMenuRoots[root].popup.y;
  return rect;
}

std::int32_t StartupApplication::top_menu_popup_item_command(
    std::int32_t root, std::int32_t item) const noexcept {
  return root >= 0 && root < kTopMenuCount && item >= 0 &&
                 item < kTopMenuRoots[root].item_count
             ? kTopMenuRoots[root].items[item].command
             : 0;
}

bool StartupApplication::top_menu_popup_item_enabled(
    std::int32_t root, std::int32_t item) const noexcept {
  const auto command = top_menu_popup_item_command(root, item);
  if (command == 0) return false;
  if ((command >= 0x7e80 && command <= 0x7e83) || command == 0x7e90) return true;
  if (command == 104 || command == 40073) return true;
  return story_.scene_mode() == 3;
}

const char* StartupApplication::window_title() const noexcept {
  return "\u4e09\u56fd\u5fd7\u66f9\u64cd\u4f20";
}

const char* StartupApplication::presentation_asset() const noexcept {
  switch (stage_) {
    case Stage::third_wave_still:
      return kThirdWaveAsset;
    case Stage::application_menu:
      return kApplicationClientAsset;
    default:
      return nullptr;
  }
}

const char* StartupApplication::menu_asset() const noexcept {
  return focused_ ? kApplicationMenuActiveAsset : kApplicationMenuInactiveAsset;
}

const char* StartupApplication::active_video_asset() const noexcept {
  if (stage_ == Stage::press_video) {
    return kPressVideoAsset;
  }
  if (stage_ == Stage::logo_video) {
    return kLogoVideoAsset;
  }
  return nullptr;
}

Rect StartupApplication::active_video_rect() const noexcept {
  if (stage_ == Stage::press_video) {
    return {64, 28, 512, 384};
  }
  if (stage_ == Stage::logo_video) {
    return {160, 100, 320, 240};
  }
  return {};
}

}  // namespace caocao::game
