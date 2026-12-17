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

// Values read from a D/S partition by the native save-list initializer
// 0x41A518. The host owns file/database access and supplies only the decoded
// header fields here; row ordering and presentation remain in the shared core.
struct NativeSaveSlotSummary {
  std::uint8_t version{0};
  std::uint8_t level{0};
  std::uint8_t mode{0};
  std::uint8_t turn{0};
  std::string title;
  std::string battle_name;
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
  std::int32_t speed_multiplier() const noexcept { return speed_multiplier_; }
  bool presentation_suspended() const noexcept { return presentation_suspended_; }
  std::int32_t main_window_mode() const noexcept { return main_window_mode_; }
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
  Rect native_dialog_message_rect() const noexcept {
    return native_dialog_message_rect_;
  }
  const char* native_dialog_message() const noexcept;
  Rect native_dialog_confirm_button_rect() const noexcept {
    return native_dialog_confirm_button_rect_;
  }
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
  std::int32_t native_dialog_tab() const noexcept { return native_dialog_tab_; }
  std::int32_t native_dialog_list_visible_rows() const noexcept;
  void scroll_native_dialog_list(std::int32_t rows) noexcept;
  const char* native_dialog_title() const noexcept;
  const char* native_dialog_prompt() const noexcept;
  const char* native_dialog_confirm_message() const noexcept;

  // Native 0x41A518 reads ten save headers before constructing the 337/338
  // ListView. The host decodes storage partitions and installs those fields;
  // the shared row model formats and paints them without owning persistence.
  static constexpr std::int32_t kNativeSaveSlotCount = 10;
  void set_native_save_slot(std::int32_t slot, std::int32_t version,
                            std::int32_t level, std::int32_t mode,
                            std::int32_t turn, const char* title,
                            const char* battle_name);
  const NativeSaveSlotSummary& native_save_slot(std::int32_t slot) const noexcept;
  const char* native_save_slot_description(std::int32_t slot) const noexcept;
  std::int32_t native_save_slot_version(std::int32_t slot) const noexcept;
  std::int32_t native_save_slot_level(std::int32_t slot) const noexcept;
  std::int32_t native_save_slot_mode(std::int32_t slot) const noexcept;
  std::int32_t native_save_slot_turn(std::int32_t slot) const noexcept;
  const char* native_save_slot_title(std::int32_t slot) const noexcept;
  const char* native_save_slot_battle_name(std::int32_t slot) const noexcept;

  // 0x41AC86 dispatches the selected row to 0x41AD06 (load) or 0x41B16A
  // (save). The host performs that I/O, then calls finish_native_storage_request
  // so the shared controller can apply the native dialog lifecycle.
  std::int32_t take_native_storage_request() noexcept;
  std::int32_t native_storage_request_slot() const noexcept {
    return native_storage_request_slot_;
  }
  void finish_native_storage_request(bool success) noexcept;

  // Command 104 posts WM_CLOSE. The browser host observes this edge request and
  // terminates the application surface; no game-state substitute is created.
  bool take_close_request() noexcept;

  // Web counterpart of the native class_range_editor extension. It edits the
  // same 0x35-byte attack-shape table owned by StoryRuntime.
  bool class_editor_visible() const noexcept { return class_editor_visible_; }
  Rect class_editor_rect() const noexcept { return class_editor_rect_; }
  std::int32_t class_editor_class_count() const noexcept {
    return StoryRuntime::kClassCount;
  }
  std::int32_t class_editor_selected_class() const noexcept {
    return class_editor_selected_class_;
  }
  std::int32_t class_editor_hovered_row() const noexcept {
    return class_editor_hovered_row_;
  }
  std::int32_t class_editor_scroll_row() const noexcept {
    return class_editor_scroll_row_;
  }
  std::int32_t class_editor_list_visible_rows() const noexcept;
  std::int32_t class_editor_hovered_control() const noexcept {
    return class_editor_hovered_control_;
  }
  std::int32_t class_editor_pressed_control() const noexcept {
    return class_editor_pressed_control_;
  }
  void scroll_class_editor(std::int32_t rows) noexcept;
  void close_class_editor() noexcept;

  // KANKYOU is a native modal owned by 0x41BF43. The draft remains separate
  // from the committed common settings until control 1 invokes 0x41B92D.
  bool settings_visible() const noexcept { return settings_visible_; }
  Rect settings_window_rect() const noexcept { return settings_window_rect_; }
  Rect settings_control_rect(std::int32_t control) const noexcept;
  bool settings_checked(std::int32_t control) const noexcept;
  std::int32_t settings_message_speed() const noexcept {
    return settings_draft_.message_speed;
  }
  std::int32_t settings_movement_speed() const noexcept {
    return settings_draft_.movement_speed;
  }
  std::int32_t settings_dialogue_pattern() const noexcept {
    return settings_draft_.dialogue_pattern;
  }
  std::int32_t settings_hovered_control() const noexcept {
    return settings_hovered_control_;
  }
  std::int32_t settings_pressed_control() const noexcept {
    return settings_pressed_control_;
  }
  bool settings_combo_open() const noexcept { return settings_combo_open_; }
  std::int32_t settings_combo_hovered_row() const noexcept {
    return settings_combo_hovered_row_;
  }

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
  void advance_clock(std::uint32_t host_now_ms) noexcept;
  void set_speed_multiplier(std::int32_t multiplier) noexcept;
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
  void rebuild_native_save_rows() noexcept;
  void open_native_save_confirmation(bool save) noexcept;
  void restore_save_list_dialog() noexcept;
  void layout_native_dialog_339() noexcept;
  void layout_native_dialog_340() noexcept;
  void close_native_dialog() noexcept;
  void begin_victory_condition_presentation() noexcept;
  void finish_victory_condition_presentation() noexcept;
  void rebuild_native_dialog_rows() noexcept;
  std::int32_t hit_test_native_dialog_control(std::int32_t x,
                                              std::int32_t y) const noexcept;
  std::int32_t hit_test_native_dialog_row(std::int32_t x,
                                          std::int32_t y) const noexcept;
  bool click_native_dialog_control(std::int32_t control) noexcept;
  void open_class_editor() noexcept;
  std::int32_t hit_test_class_editor_control(std::int32_t x,
                                             std::int32_t y) const noexcept;
  std::int32_t hit_test_class_editor_row(std::int32_t x,
                                         std::int32_t y) const noexcept;
  void change_class_editor_range(std::int32_t delta) noexcept;
  void restore_class_editor_range() noexcept;
  void restore_all_class_editor_ranges() noexcept;
  void open_environment_settings() noexcept;
  void close_environment_settings() noexcept;
  std::int32_t hit_test_settings_control(std::int32_t x,
                                         std::int32_t y) const noexcept;
  std::int32_t hit_test_settings_combo_row(std::int32_t x,
                                           std::int32_t y) const noexcept;
  bool click_settings_control(std::int32_t control) noexcept;
  void apply_environment_settings() noexcept;

  struct EnvironmentSettingsState {
    bool music{true};
    bool sound{true};
    bool auto_maximize{true};
    bool auto_minimap{true};
    bool keep_dialogue_open{true};
    std::int32_t message_speed{1};
    std::int32_t movement_speed{1};
    std::int32_t dialogue_pattern{0};
  };

  Stage stage_{Stage::press_video};
  std::uint32_t third_wave_deadline_ms_{0};
  std::uint32_t host_now_ms_{0};
  std::uint32_t scaled_now_ms_{0};
  std::int32_t speed_multiplier_{1};
  bool presentation_suspended_{false};
  std::int32_t main_window_mode_{0};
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
  Rect native_dialog_message_rect_{};
  Rect native_dialog_confirm_button_rect_{};
  std::int32_t native_dialog_hovered_control_{-1};
  std::int32_t native_dialog_pressed_control_{-1};
  bool native_dialog_roster_friendly_{true};
  std::array<std::uint16_t, StoryRuntime::kBattleActorCount> native_dialog_rows_{};
  std::int32_t native_dialog_row_count_{0};
  std::int32_t native_dialog_hovered_row_{-1};
  std::int32_t native_dialog_selected_row_{-1};
  std::int32_t native_dialog_list_scroll_row_{0};
  std::int32_t native_dialog_tab_{0};
  std::int32_t native_dialog_hovered_tab_{-1};
  static constexpr std::int32_t kNativeStorageNone = 0;
  static constexpr std::int32_t kNativeStorageSave = 1;
  static constexpr std::int32_t kNativeStorageLoad = 2;
  std::array<NativeSaveSlotSummary, kNativeSaveSlotCount> native_save_slots_{};
  std::array<std::string, kNativeSaveSlotCount> native_save_slot_descriptions_{};
  std::int32_t save_list_return_resource_{0};
  std::int32_t pending_storage_request_{kNativeStorageNone};
  std::int32_t active_storage_request_{kNativeStorageNone};
  std::int32_t native_storage_request_slot_{-1};
  std::string native_dialog_confirm_message_;
  std::string native_dialog_message_override_;
  bool close_requested_{false};
  bool class_editor_visible_{false};
  Rect class_editor_rect_{};
  std::int32_t class_editor_selected_class_{0};
  std::int32_t class_editor_hovered_row_{-1};
  std::int32_t class_editor_scroll_row_{0};
  std::int32_t class_editor_hovered_control_{-1};
  std::int32_t class_editor_pressed_control_{-1};
  std::array<std::uint8_t, StoryRuntime::kClassCount>
      class_editor_original_ranges_{};
  bool settings_visible_{false};
  Rect settings_window_rect_{};
  std::int32_t settings_hovered_control_{-1};
  std::int32_t settings_pressed_control_{-1};
  bool settings_combo_open_{false};
  std::int32_t settings_combo_hovered_row_{-1};
  EnvironmentSettingsState settings_state_{};
  EnvironmentSettingsState settings_draft_{};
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
