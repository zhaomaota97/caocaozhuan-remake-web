#pragma once

#include <array>
#include <cstddef>
#include <cstdint>
#include <string>

#include <caocao/story_runtime.hpp>

namespace caocao::game {

struct Rect {
  std::int32_t x;
  std::int32_t y;
  std::int32_t width;
  std::int32_t height;
};

struct AudioCommand {
  enum class Type : std::uint8_t {
    none = 0,
    play_music = 1,
    stop_music = 2,
    play_sound = 3,
  };

  Type type{Type::none};
  const char* asset{nullptr};
  std::int32_t id{-1};
  bool loop{false};
};

// Browser and desktop hosts share this startup transaction. The host owns only
// media decoding, sound output, pointer delivery and pixels. Native addresses in
// the comments below identify the reconstructed control flow that owns each
// state transition.
class StartupApplication {
 public:
  enum class Stage : std::uint8_t {
    press_video = 0,
    third_wave_still = 1,
    logo_video = 2,
    application_menu = 3,
    opening_scene = 4,
  };

  static constexpr std::int32_t kStartupClientWidth = 640;
  static constexpr std::int32_t kStartupClientHeight = 440;
  static constexpr std::int32_t kBorderWidth = 3;
  static constexpr std::int32_t kTitleHeight = 24;
  static constexpr std::int32_t kMenuBarHeight = 19;
  static constexpr std::int32_t kApplicationMenuCount = 4;
  static constexpr std::int32_t kTopMenuCount = 5;

  StartupApplication() noexcept;

  void reset(std::uint32_t now_ms) noexcept;
  void update(std::uint32_t now_ms) noexcept;
  void media_finished(std::int32_t media, std::uint32_t now_ms) noexcept;

  void set_focus(bool focused) noexcept;
  void set_pointer(std::int32_t client_x, std::int32_t client_y) noexcept;
  void pointer_down() noexcept;
  void pointer_up() noexcept;
  void cancel_pointer() noexcept;

  Stage stage() const noexcept { return stage_; }
  bool focused() const noexcept { return focused_; }
  bool menu_visible() const noexcept { return menu_visible_; }
  std::int32_t hovered_menu() const noexcept { return hovered_menu_; }
  std::int32_t pressed_menu() const noexcept { return pressed_menu_; }
  std::int32_t take_command() noexcept;
  bool take_pointer_consumed() noexcept;
  bool take_audio(AudioCommand& command) noexcept;

  std::int32_t window_width() const noexcept;
  std::int32_t window_height() const noexcept;
  std::int32_t client_origin_x() const noexcept;
  std::int32_t client_origin_y() const noexcept;
  std::int32_t client_width() const noexcept;
  std::int32_t client_height() const noexcept;

  Rect application_menu_rect() const noexcept;
  Rect application_menu_button(std::int32_t index) const noexcept;
  std::int32_t application_menu_command(std::int32_t index) const noexcept;
  const char* application_menu_label(std::int32_t index) const noexcept;
  const char* top_menu_label(std::int32_t index) const noexcept;

  // APPMENU is owned by the native window procedure. These client-relative
  // rectangles preserve the resource order; popup rectangles are anchored to
  // the root just as a Win32 drop-down menu is.
  Rect top_menu_root_rect(std::int32_t index) const noexcept;
  Rect top_menu_popup_rect(std::int32_t root) const noexcept;
  std::int32_t top_menu_popup_item_count(std::int32_t root) const noexcept;
  Rect top_menu_popup_item_rect(std::int32_t root,
                                std::int32_t item) const noexcept;
  std::int32_t top_menu_popup_item_command(std::int32_t root,
                                           std::int32_t item) const noexcept;
  bool top_menu_popup_item_enabled(std::int32_t root,
                                   std::int32_t item) const noexcept;
  std::int32_t top_menu_root() const noexcept { return top_menu_root_; }
  std::int32_t top_menu_hovered_root() const noexcept {
    return top_menu_hovered_root_;
  }
  std::int32_t top_menu_hovered_item() const noexcept {
    return top_menu_hovered_item_;
  }
  std::int32_t top_menu_pressed_item() const noexcept {
    return top_menu_pressed_item_;
  }

  // Resource-backed modal currently used by command 105. The same controller
  // also owns the static information-resource lifetime and confirmation path.
  std::int32_t native_dialog_resource() const noexcept {
    return native_dialog_resource_;
  }
  Rect native_dialog_rect() const noexcept { return native_dialog_rect_; }
  std::int32_t native_dialog_hovered_control() const noexcept {
    return native_dialog_hovered_control_;
  }
  std::int32_t native_dialog_pressed_control() const noexcept {
    return native_dialog_pressed_control_;
  }
  bool native_dialog_roster_friendly() const noexcept {
    return native_dialog_roster_friendly_;
  }
  std::int32_t native_dialog_row_count() const noexcept {
    return native_dialog_row_count_;
  }
  std::int32_t native_dialog_row_slot(std::int32_t row) const noexcept;
  std::int32_t native_dialog_hovered_row() const noexcept {
    return native_dialog_hovered_row_;
  }
  std::int32_t native_dialog_selected_row() const noexcept {
    return native_dialog_selected_row_;
  }
  std::int32_t native_dialog_list_scroll_row() const noexcept {
    return native_dialog_list_scroll_row_;
  }
  std::int32_t native_dialog_list_visible_rows() const noexcept;
  void scroll_native_dialog_list(std::int32_t rows) noexcept;

  const char* window_title() const noexcept;
  const char* presentation_asset() const noexcept;
  const char* menu_asset() const noexcept;
  const char* active_video_asset() const noexcept;
  Rect active_video_rect() const noexcept;

  StoryRuntime& story() noexcept { return story_; }
  const StoryRuntime& story() const noexcept { return story_; }

  std::int32_t story_selector() const noexcept { return story_selector_; }
  std::int32_t queued_story_selector() const noexcept { return queued_story_selector_; }
  const char* queued_story_asset() const noexcept { return queued_story_asset_.c_str(); }
  bool load_queued_story(const std::uint8_t* data, std::size_t size,
                         std::string* error = nullptr) noexcept;

 private:
  void enter_third_wave(std::uint32_t now_ms) noexcept;
  void enter_application_menu() noexcept;
  void queue_completed_story() noexcept;
  void update_queued_story_asset() noexcept;
  void queue_audio(AudioCommand command) noexcept;
  std::int32_t hit_test_menu(std::int32_t x, std::int32_t y) const noexcept;
  std::int32_t hit_test_top_menu_root(std::int32_t x,
                                      std::int32_t y) const noexcept;
  std::int32_t hit_test_top_menu_item(std::int32_t x,
                                      std::int32_t y) const noexcept;
  void open_top_menu(std::int32_t root) noexcept;
  void close_top_menu() noexcept;
  void dispatch_top_menu_command(std::int32_t command) noexcept;
  void open_native_dialog(std::int32_t resource) noexcept;
  void close_native_dialog() noexcept;
  void rebuild_native_dialog_rows() noexcept;
  std::int32_t hit_test_native_dialog_control(std::int32_t x,
                                              std::int32_t y) const noexcept;
  std::int32_t hit_test_native_dialog_row(std::int32_t x,
                                          std::int32_t y) const noexcept;
  bool click_native_dialog_control(std::int32_t control) noexcept;

  Stage stage_{Stage::press_video};
  std::uint32_t third_wave_deadline_ms_{0};
  bool focused_{true};
  bool menu_visible_{false};
  std::int32_t hovered_menu_{-1};
  std::int32_t pressed_menu_{-1};
  std::int32_t queued_command_{0};
  bool pointer_consumed_{false};
  std::int32_t top_menu_root_{-1};
  std::int32_t top_menu_hovered_root_{-1};
  std::int32_t top_menu_hovered_item_{-1};
  std::int32_t top_menu_pressed_item_{-1};
  std::int32_t native_dialog_resource_{0};
  Rect native_dialog_rect_{};
  std::int32_t native_dialog_hovered_control_{-1};
  std::int32_t native_dialog_pressed_control_{-1};
  bool native_dialog_roster_friendly_{true};
  std::array<std::uint16_t, StoryRuntime::kBattleActorCount> native_dialog_rows_{};
  std::int32_t native_dialog_row_count_{0};
  std::int32_t native_dialog_hovered_row_{-1};
  std::int32_t native_dialog_selected_row_{-1};
  std::int32_t native_dialog_list_scroll_row_{0};
  AudioCommand audio_queue_[8]{};
  std::uint8_t audio_head_{0};
  std::uint8_t audio_count_{0};
  StoryRuntime story_{};
  std::int32_t story_selector_{0};
  std::int32_t queued_story_selector_{-1};
  bool story_completion_handled_{false};
  std::string queued_story_asset_;
};

}  // namespace caocao::game
