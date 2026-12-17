#include <caocao/startup_application.hpp>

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

}  // namespace

StartupApplication::StartupApplication() noexcept { reset(0); }

void StartupApplication::reset(std::uint32_t now_ms) noexcept {
  stage_ = Stage::press_video;
  third_wave_deadline_ms_ = now_ms;
  focused_ = true;
  menu_visible_ = false;
  hovered_menu_ = -1;
  pressed_menu_ = -1;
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
  return true;
}

void StartupApplication::set_focus(bool focused) noexcept {
  focused_ = focused;
  if (!focused_) {
    hovered_menu_ = -1;
    pressed_menu_ = -1;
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

void StartupApplication::set_pointer(std::int32_t client_x, std::int32_t client_y) noexcept {
  if (stage_ == Stage::opening_scene) {
    story_.set_pointer(client_x, client_y);
  }
  hovered_menu_ = hit_test_menu(client_x, client_y);
  if (pressed_menu_ >= 0 && pressed_menu_ != hovered_menu_) {
    pressed_menu_ = -1;
  }
}

void StartupApplication::pointer_down() noexcept {
  if (stage_ == Stage::opening_scene) {
    story_.pointer_down();
    return;
  }
  if (hovered_menu_ >= 0) {
    pressed_menu_ = hovered_menu_;
  }
}

void StartupApplication::pointer_up() noexcept {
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
  }
}

void StartupApplication::cancel_pointer() noexcept { pressed_menu_ = -1; }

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
