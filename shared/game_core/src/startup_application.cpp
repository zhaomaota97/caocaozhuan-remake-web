#include <caocao/startup_application.hpp>

#include <iterator>

namespace caocao::game {
namespace {

constexpr Rect kApplicationMenuWindow{215, 134, 209, 172};
constexpr Rect kApplicationMenuButtons[] = {
    {230, 171, 176, 30},
    {230, 201, 176, 30},
    {230, 231, 176, 30},
    {230, 261, 176, 30},
};
constexpr std::int32_t kApplicationMenuCommands[] = {1027, 1028, 1058, 1059};
constexpr std::int32_t kVersionInfoDialog = 348;
constexpr std::int32_t kVersionInfoWindowWidth = 315;
constexpr std::int32_t kVersionInfoWindowHeight = 146;
constexpr Rect kVersionInfoClientRect{8, 31, 299, 107};
constexpr Rect kVersionInfoConfirmRect{108, 75, 65, 21};
constexpr std::int32_t kNativeDialogConfirmControl = 2;
constexpr const char* kApplicationMenuLabels[] = {
    "\u5f00\u59cb\u65b0\u6e38\u620f",
    "\u8bfb\u53d6\u5b58\u6863\u8fdb\u5ea6",
    "\u73af\u5883\u8bbe\u5b9a",
    "\u7ed3\u675f\u6e38\u620f",
};

// APPMENU labels are native CP936 bytes. The Canvas renderer consumes the same
// captured GDI glyph masks as the story and dialog surfaces.
constexpr const char* kTopMenuLabels[] = {
    "\xCE\xC4\xBC\xFE",
    "\xB9\xA6\xC4\xDC",
    "\xC7\xE9\xB1\xA8",
    "\xB1\xB6\xCB\xD9",
    "\xB1\xE0\xBC\xAD\xC6\xF7",
};
constexpr const std::int32_t kTopMenuLabelSizes[] = {4, 4, 4, 4, 6};
constexpr Rect kTopMenuRootRects[] = {
    {8, -19, 38, 19},
    {46, -19, 38, 19},
    {84, -19, 38, 19},
    {122, -19, 38, 19},
    {160, -19, 58, 19},
};

struct TopMenuItemDefinition {
  std::int32_t command;
  const char* label;
  std::int32_t label_size;
  std::int32_t state;
  std::int32_t height;
};

// Resource APPMENU. State zero is an enabled row, one is a resource-disabled
// row, and three is the native MF_SEPARATOR branch.
constexpr TopMenuItemDefinition kFileMenuItems[] = {
    {102, "\xB6\xC1\xC8\xA1", 4, 0, 22},
    {101, "\xB1\xA3\xB4\xE6", 4, 0, 22},
    {0, "", 0, 3, 9},
    {104, "\xBD\xE1\xCA\xF8\xD3\xCE\xCF\xB7", 8, 0, 22},
};
constexpr TopMenuItemDefinition kFunctionMenuItems[] = {
    {107, "\xBB\xB7\xBE\xB3\xC9\xE8\xB6\xA8", 8, 0, 22},
    {110, "\xBC\xEC\xCB\xF7\xCE\xB4\xD6\xB4\xD0\xD0\xB2\xBF\xB6\xD3", 14, 1, 22},
    {109, "\xBD\xE1\xCA\xF8\xBB\xD8\xBA\xCF", 8, 1, 22},
};
constexpr TopMenuItemDefinition kIntelligenceMenuItems[] = {
    {105, "\xCE\xE4\xBD\xAB\xD2\xBB\xC0\xC0", 8, 0, 22},
    {40147, "\xB3\xD6\xD3\xD0\xB5\xC0\xBE\xDF\xD2\xBB\xC0\xC0", 12, 0, 22},
    {40150, "\xB5\xD8\xD0\xCE\xC7\xE9\xB1\xA8\xD2\xBB\xC0\xC0", 12, 0, 22},
    {40151, "\xB1\xA6\xCE\xEF\xCD\xBC\xBC\xF8", 8, 0, 22},
    {106, "\xCA\xA4\xC0\xFB\xCC\xF5\xBC\xFE", 8, 1, 22},
    {108, "\xD5\xBD\xB3\xA1\xCB\xF5\xD0\xA1\xCD\xBC", 10, 1, 22},
    {0, "", 0, 3, 9},
    {40073, "\xB0\xE6\xB1\xBE\xC7\xE9\xB1\xA8", 8, 0, 22},
};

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

const TopMenuItemDefinition* top_menu_items(std::int32_t root,
                                            std::int32_t* count) noexcept {
  if (count == nullptr) return nullptr;
  switch (root) {
    case 0:
      *count = static_cast<std::int32_t>(std::size(kFileMenuItems));
      return kFileMenuItems;
    case 1:
      *count = static_cast<std::int32_t>(std::size(kFunctionMenuItems));
      return kFunctionMenuItems;
    case 2:
      *count = static_cast<std::int32_t>(std::size(kIntelligenceMenuItems));
      return kIntelligenceMenuItems;
    default:
      *count = 0;
      return nullptr;
  }
}

std::int32_t top_menu_popup_width(std::int32_t root) noexcept {
  switch (root) {
    case 0: return 140;
    case 1: return 176;
    case 2: return 164;
    default: return 0;
  }
}

std::int32_t top_menu_popup_height(std::int32_t root) noexcept {
  std::int32_t count = 0;
  const auto* items = top_menu_items(root, &count);
  std::int32_t height = 0;
  for (std::int32_t index = 0; index < count; ++index) {
    height += items[index].height;
  }
  return height;
}

}  // namespace

StartupApplication::StartupApplication() noexcept { reset(0); }

void StartupApplication::reset(std::uint32_t now_ms) noexcept {
  stage_ = Stage::press_video;
  third_wave_deadline_ms_ = now_ms;
  focused_ = true;
  menu_visible_ = false;
  hovered_menu_ = -1;
  pressed_menu_ = -1;
  top_menu_open_root_ = -1;
  top_menu_hovered_root_ = -1;
  top_menu_hovered_item_ = -1;
  top_menu_pressed_item_ = -1;
  top_menu_enabled_ = false;
  native_dialog_resource_ = 0;
  native_dialog_hovered_control_ = -1;
  native_dialog_pressed_control_ = -1;
  queued_command_ = 0;
  audio_head_ = 0;
  audio_count_ = 0;
  story_.reset();
  story_selector_ = 0;
  queued_story_selector_ = -1;
  story_completion_handled_ = false;
  queued_story_asset_.clear();
}

void StartupApplication::update(std::uint32_t now_ms) noexcept {
  // 0x42B95E: PRESS.AVI, LOGO.E5[12], a three-second hold, LOGO.AVI and the
  // application-menu surface. Only the static third-wave frame is timed here;
  // the host reports decoder completion for the two video boundaries.
  if (stage_ == Stage::third_wave_still &&
      static_cast<std::int32_t>(now_ms - third_wave_deadline_ms_) >= 0) {
    stage_ = Stage::logo_video;
  }
  if (stage_ == Stage::opening_scene) {
    story_.update(now_ms);
    if (story_.complete()) queue_completed_story();
  }
}

void StartupApplication::media_finished(std::int32_t media, std::uint32_t now_ms) noexcept {
  if (media == 0 && stage_ == Stage::press_video) {
    enter_third_wave(now_ms);
  } else if (media == 1 && stage_ == Stage::logo_video) {
    enter_application_menu();
  }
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
  const auto scenario = queued_story_selector_ / 2;
  if (!story_.load_continuation(data, size, error)) return false;
  story_.set_combat_scenario(scenario);
  queued_story_selector_ = -1;
  queued_story_asset_.clear();
  story_completion_handled_ = false;
  story_.start();
  top_menu_enabled_ = true;
  return true;
}

void StartupApplication::set_focus(bool focused) noexcept {
  focused_ = focused;
  if (!focused_) {
    hovered_menu_ = -1;
    pressed_menu_ = -1;
    close_top_menu();
    top_menu_hovered_root_ = -1;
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
  if (!focused_) return -1;
  for (std::int32_t index = 0; index < kTopMenuCount; ++index) {
    if (top_menu_root_state(index) != 0) continue;
    if (contains(kTopMenuRootRects[index], x, y)) return index;
  }
  return -1;
}

std::int32_t StartupApplication::hit_test_top_menu_item(
    std::int32_t root, std::int32_t x, std::int32_t y) const noexcept {
  std::int32_t count = 0;
  const auto* items = top_menu_items(root, &count);
  if (items == nullptr || x < kTopMenuRootRects[root].x ||
      x >= kTopMenuRootRects[root].x + top_menu_popup_width(root)) {
    return -1;
  }
  std::int32_t item_y = 0;
  for (std::int32_t index = 0; index < count; ++index) {
    if (y >= item_y && y < item_y + items[index].height) return index;
    item_y += items[index].height;
  }
  return -1;
}

void StartupApplication::close_top_menu() noexcept {
  top_menu_open_root_ = -1;
  top_menu_hovered_item_ = -1;
  top_menu_pressed_item_ = -1;
}

void StartupApplication::open_native_dialog(std::int32_t resource) noexcept {
  native_dialog_resource_ = resource;
  native_dialog_hovered_control_ = -1;
  native_dialog_pressed_control_ = -1;
}

void StartupApplication::close_native_dialog() noexcept {
  native_dialog_resource_ = 0;
  native_dialog_hovered_control_ = -1;
  native_dialog_pressed_control_ = -1;
}

std::int32_t StartupApplication::hit_test_native_dialog_control(
    std::int32_t x, std::int32_t y) const noexcept {
  if (native_dialog_resource_ != kVersionInfoDialog) return -1;
  const auto dialog = native_dialog_rect();
  const auto client_x = x - dialog.x - kVersionInfoClientRect.x;
  const auto client_y = y - dialog.y - kVersionInfoClientRect.y;
  return contains(kVersionInfoConfirmRect, client_x, client_y)
             ? kNativeDialogConfirmControl
             : -1;
}

void StartupApplication::activate_top_menu_item(std::int32_t root,
                                                std::int32_t index) noexcept {
  std::int32_t count = 0;
  const auto* items = top_menu_items(root, &count);
  if (items == nullptr || index < 0 || index >= count ||
      top_menu_item_state(root, index) != 0 || items[index].command == 0) {
    return;
  }
  const auto command = items[index].command;
  close_top_menu();
  top_menu_hovered_root_ = -1;
  queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
  queued_command_ = command;
  if (command == 40073) open_native_dialog(kVersionInfoDialog);
}

void StartupApplication::set_pointer(std::int32_t client_x, std::int32_t client_y) noexcept {
  if (native_dialog_visible()) {
    native_dialog_hovered_control_ =
        hit_test_native_dialog_control(client_x, client_y);
    hovered_menu_ = -1;
    pressed_menu_ = -1;
    top_menu_hovered_root_ = -1;
    top_menu_hovered_item_ = -1;
    if (stage_ == Stage::opening_scene) story_.set_pointer(-1, -1);
    return;
  }
  const auto hovered_root = hit_test_top_menu_root(client_x, client_y);
  top_menu_hovered_root_ = hovered_root;
  if (top_menu_open_root_ >= 0) {
    if (hovered_root >= 0 && hovered_root < 3) {
      top_menu_open_root_ = hovered_root;
      top_menu_hovered_item_ = -1;
    } else {
      top_menu_hovered_item_ =
          hit_test_top_menu_item(top_menu_open_root_, client_x, client_y);
    }
  } else {
    top_menu_hovered_item_ = -1;
  }

  const bool top_menu_captures = top_menu_open_root_ >= 0 || hovered_root >= 0;
  if (stage_ == Stage::opening_scene && !top_menu_captures) {
    story_.set_pointer(client_x, client_y);
  } else if (stage_ == Stage::opening_scene) {
    story_.set_pointer(-1, -1);
  }
  hovered_menu_ = hit_test_menu(client_x, client_y);
  if (pressed_menu_ >= 0 && pressed_menu_ != hovered_menu_) {
    pressed_menu_ = -1;
  }
}

void StartupApplication::pointer_down() noexcept {
  if (native_dialog_visible()) {
    native_dialog_pressed_control_ =
        native_dialog_hovered_control_ == kNativeDialogConfirmControl
            ? native_dialog_hovered_control_
            : -1;
    return;
  }
  if (top_menu_open_root_ >= 0) {
    if (top_menu_hovered_root_ >= 0 && top_menu_hovered_root_ < 3) {
      top_menu_open_root_ = top_menu_hovered_root_;
      top_menu_hovered_item_ = -1;
      top_menu_pressed_item_ = -1;
      return;
    }
    const auto hovered = top_menu_hovered_item_;
    if (hovered >= 0) {
      std::int32_t count = 0;
      const auto* items = top_menu_items(top_menu_open_root_, &count);
      if (items != nullptr && hovered < count &&
          top_menu_item_state(top_menu_open_root_, hovered) == 0) {
        top_menu_pressed_item_ = hovered;
      }
    }
    return;
  }
  if (top_menu_hovered_root_ >= 0) {
    if (top_menu_hovered_root_ < 3) top_menu_open_root_ = top_menu_hovered_root_;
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
  if (native_dialog_visible()) {
    const auto pressed = native_dialog_pressed_control_;
    const auto hovered = native_dialog_hovered_control_;
    native_dialog_pressed_control_ = -1;
    if (pressed == kNativeDialogConfirmControl &&
        hovered == kNativeDialogConfirmControl) {
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      queued_command_ = kNativeDialogConfirmControl;
      close_native_dialog();
    }
    return;
  }
  if (top_menu_open_root_ >= 0) {
    const auto root = top_menu_open_root_;
    const auto pressed = top_menu_pressed_item_;
    const auto hovered = top_menu_hovered_item_;
    top_menu_pressed_item_ = -1;
    if (pressed >= 0 && pressed == hovered) {
      activate_top_menu_item(root, pressed);
      return;
    }
    if (top_menu_hovered_root_ < 0 && hovered < 0) {
      close_top_menu();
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
    top_menu_enabled_ = true;
  }
}

void StartupApplication::cancel_pointer() noexcept {
  native_dialog_pressed_control_ = -1;
  pressed_menu_ = -1;
  close_top_menu();
  top_menu_hovered_root_ = -1;
}

bool StartupApplication::key_down(std::int32_t virtual_key) noexcept {
  if (!focused_) return false;

  constexpr std::int32_t vk_escape = 0x1B;
  constexpr std::int32_t vk_left = 0x25;
  constexpr std::int32_t vk_up = 0x26;
  constexpr std::int32_t vk_right = 0x27;
  constexpr std::int32_t vk_down = 0x28;
  constexpr std::int32_t vk_enter = 0x0D;
  constexpr std::int32_t vk_space = 0x20;
  constexpr std::int32_t vk_f10 = 0x79;

  const auto first_selectable = [this](std::int32_t root) noexcept {
    const auto count = top_menu_item_count(root);
    for (std::int32_t index = 0; index < count; ++index) {
      if (top_menu_item_state(root, index) == 0) return index;
    }
    return -1;
  };
  const auto next_selectable = [this](std::int32_t root, std::int32_t current,
                                      std::int32_t direction) noexcept {
    const auto count = top_menu_item_count(root);
    if (count == 0) return -1;
    auto index = current;
    for (std::int32_t step = 0; step < count; ++step) {
      index = (index + direction + count) % count;
      if (top_menu_item_state(root, index) == 0) return index;
    }
    return -1;
  };

  if (native_dialog_visible()) {
    if (virtual_key == vk_escape) {
      close_native_dialog();
      return true;
    }
    if (virtual_key == vk_enter || virtual_key == vk_space) {
      queue_audio({AudioCommand::Type::play_sound, kUiSoundZeroAsset, 0, false});
      queued_command_ = kNativeDialogConfirmControl;
      close_native_dialog();
      return true;
    }
    return virtual_key == vk_f10 || virtual_key == vk_left ||
           virtual_key == vk_up || virtual_key == vk_right ||
           virtual_key == vk_down;
  }

  if (top_menu_open_root_ >= 0) {
    if (virtual_key == vk_escape || virtual_key == vk_f10) {
      close_top_menu();
      top_menu_hovered_root_ = -1;
      return true;
    }
    if (virtual_key == vk_left || virtual_key == vk_right) {
      const auto direction = virtual_key == vk_left ? -1 : 1;
      top_menu_open_root_ = (top_menu_open_root_ + direction + 3) % 3;
      top_menu_hovered_root_ = top_menu_open_root_;
      top_menu_hovered_item_ = first_selectable(top_menu_open_root_);
      top_menu_pressed_item_ = -1;
      return true;
    }
    if (virtual_key == vk_up || virtual_key == vk_down) {
      const auto direction = virtual_key == vk_up ? -1 : 1;
      top_menu_hovered_item_ = next_selectable(
          top_menu_open_root_, top_menu_hovered_item_, direction);
      top_menu_pressed_item_ = -1;
      return true;
    }
    if (virtual_key == vk_enter || virtual_key == vk_space) {
      activate_top_menu_item(top_menu_open_root_, top_menu_hovered_item_);
      return true;
    }
    return false;
  }

  if (virtual_key == vk_f10) {
    if (!top_menu_enabled_) return false;
    top_menu_open_root_ = 0;
    top_menu_hovered_root_ = 0;
    top_menu_hovered_item_ = first_selectable(0);
    top_menu_pressed_item_ = -1;
    return true;
  }
  return false;
}

std::int32_t StartupApplication::take_command() noexcept {
  const std::int32_t command = queued_command_;
  queued_command_ = 0;
  return command;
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

std::int32_t StartupApplication::top_menu_label_size(
    std::int32_t index) const noexcept {
  return index >= 0 && index < kTopMenuCount ? kTopMenuLabelSizes[index] : 0;
}

std::int32_t StartupApplication::top_menu_root_state(
    std::int32_t index) const noexcept {
  if (index < 0 || index >= kTopMenuCount) return 1;
  return index < 3 && !top_menu_enabled_ ? 1 : 0;
}

Rect StartupApplication::top_menu_root_rect(std::int32_t index) const noexcept {
  return index >= 0 && index < kTopMenuCount ? kTopMenuRootRects[index] : Rect{};
}

Rect StartupApplication::top_menu_popup_rect(std::int32_t root) const noexcept {
  if (root < 0 || root >= 3) return {};
  return {kTopMenuRootRects[root].x, 0, top_menu_popup_width(root),
          top_menu_popup_height(root)};
}

std::int32_t StartupApplication::top_menu_item_count(
    std::int32_t root) const noexcept {
  std::int32_t count = 0;
  top_menu_items(root, &count);
  return count;
}

Rect StartupApplication::top_menu_item_rect(std::int32_t root,
                                            std::int32_t index) const noexcept {
  std::int32_t count = 0;
  const auto* items = top_menu_items(root, &count);
  if (items == nullptr || index < 0 || index >= count) return {};
  std::int32_t y = 0;
  for (std::int32_t current = 0; current < index; ++current) {
    y += items[current].height;
  }
  return {kTopMenuRootRects[root].x, y, top_menu_popup_width(root),
          items[index].height};
}

std::int32_t StartupApplication::top_menu_item_command(
    std::int32_t root, std::int32_t index) const noexcept {
  std::int32_t count = 0;
  const auto* items = top_menu_items(root, &count);
  if (items == nullptr || index < 0 || index >= count) return 0;
  return items[index].command;
}

std::int32_t StartupApplication::top_menu_item_state(
    std::int32_t root, std::int32_t index) const noexcept {
  std::int32_t count = 0;
  const auto* items = top_menu_items(root, &count);
  if (items == nullptr || index < 0 || index >= count) return 3;
  if (items[index].state == 3) return 3;
  if (items[index].state != 0 || !top_menu_enabled_) return 1;
  const auto command = items[index].command;
  const bool runtime_mode_is_three = story_.scene_mode() == 3;
  if (root == 1 && (command == 110 || command == 109) &&
      !runtime_mode_is_three) {
    return 1;
  }
  if (root == 2 && (command == 106 || command == 108) &&
      !runtime_mode_is_three) {
    return 1;
  }
  return items[index].state;
}

const char* StartupApplication::top_menu_item_label(
    std::int32_t root, std::int32_t index) const noexcept {
  std::int32_t count = 0;
  const auto* items = top_menu_items(root, &count);
  if (items == nullptr || index < 0 || index >= count) return "";
  return items[index].label;
}

std::int32_t StartupApplication::top_menu_item_label_size(
    std::int32_t root, std::int32_t index) const noexcept {
  std::int32_t count = 0;
  const auto* items = top_menu_items(root, &count);
  if (items == nullptr || index < 0 || index >= count) return 0;
  return items[index].label_size;
}

Rect StartupApplication::native_dialog_rect() const noexcept {
  if (native_dialog_resource_ != kVersionInfoDialog) return {};
  return {(client_width() - kVersionInfoWindowWidth) / 2,
          (client_height() - kVersionInfoWindowHeight) / 2,
          kVersionInfoWindowWidth, kVersionInfoWindowHeight};
}

Rect StartupApplication::native_dialog_client_rect() const noexcept {
  const auto dialog = native_dialog_rect();
  return {dialog.x + kVersionInfoClientRect.x,
          dialog.y + kVersionInfoClientRect.y,
          kVersionInfoClientRect.width, kVersionInfoClientRect.height};
}

Rect StartupApplication::native_dialog_confirm_rect() const noexcept {
  const auto dialog = native_dialog_rect();
  return {dialog.x + kVersionInfoClientRect.x + kVersionInfoConfirmRect.x,
          dialog.y + kVersionInfoClientRect.y + kVersionInfoConfirmRect.y,
          kVersionInfoConfirmRect.width, kVersionInfoConfirmRect.height};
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
