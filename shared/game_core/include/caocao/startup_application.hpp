#pragma once

#include <array>
#include <cstddef>
#include <cstdint>
#include <string>
#include <vector>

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
    stop_sound = 4,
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
  static constexpr std::int32_t kClassAttackRangeRowCount = 0x35;

  StartupApplication() noexcept;

  void reset(std::uint32_t now_ms) noexcept;
  void update(std::uint32_t now_ms) noexcept;
  void media_finished(std::int32_t media, std::uint32_t now_ms) noexcept;

  void set_focus(bool focused) noexcept;
  void set_pointer(std::int32_t client_x, std::int32_t client_y) noexcept;
  void set_screen_pointer(std::int32_t screen_x, std::int32_t screen_y) noexcept;
  void set_screen_metrics(std::int32_t width, std::int32_t height,
                          std::int32_t window_x,
                          std::int32_t window_y) noexcept;
  void set_host_viewport(std::int32_t width, std::int32_t height) noexcept;
  void pointer_down() noexcept;
  void pointer_up() noexcept;
  void pointer_double_click() noexcept;
  void cancel_pointer() noexcept;
  bool scroll_native_dialog(std::int32_t direction) noexcept;
  bool key_down(std::int32_t virtual_key) noexcept;

  Stage stage() const noexcept { return stage_; }
  bool focused() const noexcept { return focused_; }
  bool menu_visible() const noexcept { return menu_visible_; }
  std::int32_t hovered_menu() const noexcept { return hovered_menu_; }
  std::int32_t pressed_menu() const noexcept { return pressed_menu_; }
  std::int32_t top_menu_open_root() const noexcept { return top_menu_open_root_; }
  std::int32_t top_menu_hovered_root() const noexcept {
    return top_menu_hovered_root_;
  }
  std::int32_t top_menu_hovered_item() const noexcept {
    return top_menu_hovered_item_;
  }
  std::int32_t top_menu_pressed_item() const noexcept {
    return top_menu_pressed_item_;
  }
  std::int32_t take_command() noexcept;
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
  std::int32_t top_menu_label_size(std::int32_t index) const noexcept;
  std::int32_t top_menu_root_state(std::int32_t index) const noexcept;
  Rect top_menu_root_rect(std::int32_t index) const noexcept;
  Rect top_menu_popup_rect(std::int32_t root) const noexcept;
  std::int32_t top_menu_item_count(std::int32_t root) const noexcept;
  Rect top_menu_item_rect(std::int32_t root, std::int32_t index) const noexcept;
  std::int32_t top_menu_item_command(std::int32_t root,
                                     std::int32_t index) const noexcept;
  std::int32_t top_menu_item_state(std::int32_t root,
                                   std::int32_t index) const noexcept;
  const char* top_menu_item_label(std::int32_t root,
                                  std::int32_t index) const noexcept;
  std::int32_t top_menu_item_label_size(std::int32_t root,
                                        std::int32_t index) const noexcept;
  bool top_menu_item_checked(std::int32_t root,
                             std::int32_t index) const noexcept;

  // The reconstructed desktop menu uses the AutoDLL command range
  // 0x7E80..0x7E83. The host owns the actual clock, while this shared value
  // keeps the menu radio state deterministic across desktop and Web targets.
  std::int32_t playback_rate() const noexcept { return playback_rate_; }
  void set_playback_rate(std::int32_t rate) noexcept;

  bool native_dialog_visible() const noexcept { return native_dialog_resource_ != 0; }
  std::int32_t native_dialog_resource() const noexcept {
    return native_dialog_resource_;
  }
  std::int32_t native_dialog_hovered_control() const noexcept {
    return native_dialog_hovered_control_;
  }
  std::int32_t native_dialog_pressed_control() const noexcept {
    return native_dialog_pressed_control_;
  }
  bool native_dialog_close_pressed() const noexcept {
    return native_dialog_close_pressed_;
  }
  bool native_dialog_has_close_button() const noexcept;
  Rect native_dialog_rect() const noexcept;
  Rect native_dialog_client_rect() const noexcept;
  Rect native_dialog_confirm_rect() const noexcept;
  Rect native_dialog_cancel_rect() const noexcept;
  void set_native_dialog_message_width(std::int32_t width) noexcept;
  Rect native_dialog_control_rect(std::int32_t control_id) const noexcept;
  std::int32_t native_dialog_control_state(std::int32_t control_id) const noexcept;
  bool native_dialog_control_default(std::int32_t control_id) const noexcept;

  bool small_map_visible() const noexcept;
  Rect small_map_window_rect() const noexcept;
  Rect small_map_client_rect() const noexcept;
  Rect small_map_viewport_rect() const noexcept;
  Rect small_map_close_rect() const noexcept;
  bool small_map_dragging() const noexcept { return small_map_dragging_; }
  bool small_map_close_hovered() const noexcept {
    return small_map_close_hovered_;
  }
  bool small_map_close_pressed() const noexcept {
    return small_map_close_pressed_;
  }
  void set_small_map_pointer(std::int32_t window_x,
                             std::int32_t window_y) noexcept;
  std::int32_t item_overview_tab() const noexcept {
    return item_overview_tab_;
  }
  std::int32_t item_overview_row_count() const noexcept;
  std::int32_t item_overview_row_item(std::int32_t row) const noexcept;
  std::int32_t item_overview_row_owner(std::int32_t row) const noexcept;
  std::int32_t item_overview_row_level(std::int32_t row) const noexcept;
  std::int32_t item_overview_row_experience(std::int32_t row) const noexcept;
  std::int32_t item_overview_selected_row() const noexcept {
    return item_overview_selected_rows_[item_overview_tab_];
  }
  std::int32_t item_overview_scroll_row() const noexcept {
    return item_overview_scroll_rows_[item_overview_tab_];
  }
  std::int32_t item_overview_hovered_tab() const noexcept {
    return item_overview_hovered_tab_;
  }
  std::int32_t item_overview_hovered_row() const noexcept {
    return item_overview_hovered_row_;
  }
  bool item_overview_item_detail_open() const noexcept {
    return item_overview_item_detail_open_;
  }
  std::int32_t item_overview_item_detail_item_id() const noexcept {
    return item_overview_item_detail_item_id_;
  }
  std::int32_t item_overview_item_detail_level() const noexcept {
    return item_overview_item_detail_level_;
  }
  std::int32_t item_overview_item_detail_experience() const noexcept {
    return item_overview_item_detail_experience_;
  }
  std::int32_t terrain_overview_selected_row() const noexcept {
    return terrain_overview_selected_row_;
  }
  std::int32_t terrain_overview_scroll_row() const noexcept {
    return terrain_overview_scroll_row_;
  }
  std::int32_t terrain_overview_hovered_row() const noexcept {
    return terrain_overview_hovered_row_;
  }
  std::int32_t treasure_catalog_hovered_index() const noexcept {
    return treasure_catalog_hovered_index_;
  }
  std::int32_t treasure_catalog_scroll_row() const noexcept {
    return treasure_catalog_scroll_row_;
  }
  std::int32_t treasure_catalog_detail_index() const noexcept {
    return treasure_catalog_detail_index_;
  }
  bool treasure_catalog_detail_open() const noexcept {
    return treasure_catalog_detail_index_ >= 0;
  }
  bool roster_overview_friendly() const noexcept {
    return roster_overview_friendly_;
  }
  std::int32_t roster_overview_row_count() const noexcept;
  std::int32_t roster_overview_row_slot(std::int32_t row) const noexcept;
  std::int32_t roster_overview_row_actor_byte(
      std::int32_t row, std::int32_t offset) const noexcept;
  std::int32_t roster_overview_selected_row() const noexcept {
    return roster_overview_selected_row_;
  }
  std::int32_t roster_overview_hovered_row() const noexcept {
    return roster_overview_hovered_row_;
  }
  std::int32_t roster_overview_scroll_row() const noexcept {
    return roster_overview_scroll_row_;
  }
  std::int32_t roster_overview_sort_column() const noexcept {
    return roster_overview_sort_column_;
  }
  std::int32_t unit_info_unit_id() const noexcept {
    return unit_info_unit_id_;
  }
  std::int32_t unit_info_roster_row() const noexcept {
    return unit_info_roster_row_;
  }
  std::int32_t unit_info_actor_slot() const noexcept;
  std::int32_t unit_info_page() const noexcept { return unit_info_page_; }
  std::int32_t unit_info_hovered_item() const noexcept {
    return unit_info_hovered_item_;
  }
  bool unit_info_item_detail_open() const noexcept {
    return unit_info_item_detail_open_;
  }
  std::int32_t unit_info_item_detail_item_id() const noexcept {
    return unit_info_item_detail_item_id_;
  }
  std::int32_t unit_info_item_detail_level() const noexcept {
    return unit_info_item_detail_level_;
  }
  std::int32_t unit_info_item_detail_experience() const noexcept {
    return unit_info_item_detail_experience_;
  }
  std::int32_t native_item_detail_origin_x() const noexcept {
    return native_item_detail_origin_x_;
  }
  std::int32_t native_item_detail_origin_y() const noexcept {
    return native_item_detail_origin_y_;
  }
  bool native_item_detail_dragging() const noexcept {
    return native_item_detail_dragging_;
  }
  bool native_item_detail_visible() const noexcept;
  bool dismiss_native_item_detail() noexcept;
  bool native_dialog_pointer_secondary() noexcept;
  bool unit_info_can_previous() const noexcept;
  bool unit_info_can_next() const noexcept;
  std::int32_t save_dialog_selected_row() const noexcept {
    return save_dialog_selected_row_;
  }
  std::int32_t save_dialog_hovered_row() const noexcept {
    return save_dialog_hovered_row_;
  }
  std::int32_t editor_selected_row() const noexcept {
    return editor_selected_row_;
  }
  std::int32_t editor_hovered_row() const noexcept {
    return editor_hovered_row_;
  }
  std::int32_t editor_scroll_row() const noexcept {
    return editor_scroll_row_;
  }
  std::int32_t pending_save_action() const noexcept { return pending_save_action_; }
  std::int32_t pending_save_slot() const noexcept { return pending_save_slot_; }
  bool environment_combo_open() const noexcept { return environment_combo_open_; }
  std::int32_t environment_combo_hovered_option() const noexcept {
    return environment_combo_hovered_option_;
  }
  const char* environment_dialogue_pattern_label(
      std::int32_t index) const noexcept;
  std::int32_t environment_dialogue_pattern_label_size(
      std::int32_t index) const noexcept;
  bool environment_music_enabled() const noexcept {
    return environment_settings_.music;
  }
  bool environment_sound_enabled() const noexcept {
    return environment_settings_.sound;
  }
  bool environment_auto_maximize_enabled() const noexcept {
    return environment_settings_.auto_maximize;
  }
  bool auto_maximized() const noexcept { return auto_maximized_; }
  bool environment_auto_minimap_enabled() const noexcept {
    return environment_settings_.auto_minimap;
  }
  bool environment_keep_dialogue_open_enabled() const noexcept {
    return environment_settings_.keep_dialogue_open;
  }
  std::int32_t environment_message_speed() const noexcept {
    return environment_settings_.message_speed;
  }
  std::int32_t environment_movement_speed() const noexcept {
    return environment_settings_.movement_speed;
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
  bool prepare_direct_scenario(std::int32_t scenario) noexcept;
  bool save_story_state(std::vector<std::uint8_t>* data,
                        std::string* error = nullptr) const;
  bool load_story_state(const std::uint8_t* data, std::size_t size,
                        std::string* error = nullptr);
  void complete_save(bool success) noexcept;

 private:
  void enter_third_wave(std::uint32_t now_ms) noexcept;
  void enter_application_menu() noexcept;
  void queue_completed_story() noexcept;
  void update_queued_story_asset() noexcept;
  void queue_audio(AudioCommand command) noexcept;
  void queue_story_audio_event(const StoryAudioEvent& event) noexcept;
  std::int32_t hit_test_menu(std::int32_t x, std::int32_t y) const noexcept;
  std::int32_t hit_test_top_menu_root(std::int32_t x,
                                      std::int32_t y) const noexcept;
  std::int32_t hit_test_top_menu_item(std::int32_t root, std::int32_t x,
                                      std::int32_t y) const noexcept;
  void close_top_menu() noexcept;
  void activate_top_menu_item(std::int32_t root, std::int32_t index) noexcept;
  void open_native_dialog(std::int32_t resource) noexcept;
  void close_native_dialog() noexcept;
  void close_small_map() noexcept;
  void close_native_top_dialog() noexcept;
  bool hit_test_native_dialog_close(std::int32_t x, std::int32_t y) const noexcept;
  std::int32_t hit_test_native_dialog_control(std::int32_t x,
                                              std::int32_t y) const noexcept;
  std::int32_t hit_test_item_overview_tab(std::int32_t x,
                                          std::int32_t y) const noexcept;
  std::int32_t hit_test_item_overview_row(std::int32_t x,
                                          std::int32_t y) const noexcept;
  void select_item_overview_row(std::int32_t row) noexcept;
  void keep_item_overview_selection_visible() noexcept;
  void open_item_overview_item_detail(std::int32_t row) noexcept;
  void close_item_overview_item_detail() noexcept;
  struct ItemOverviewRecord {
    std::int32_t item_id{-1};
    std::int32_t owner{-1};
    std::int32_t level{0};
    std::int32_t experience{0};
  };
  ItemOverviewRecord item_overview_record(std::int32_t row) const noexcept;
  std::int32_t hit_test_terrain_overview_row(std::int32_t x,
                                             std::int32_t y) const noexcept;
  void select_terrain_overview_row(std::int32_t row) noexcept;
  void keep_terrain_overview_selection_visible() noexcept;
  std::int32_t hit_test_treasure_catalog_card(std::int32_t x,
                                              std::int32_t y) const noexcept;
  bool hit_test_treasure_catalog_detail_confirm(std::int32_t x,
                                                std::int32_t y) const noexcept;
  std::int32_t hit_test_roster_overview_header(std::int32_t x,
                                                std::int32_t y) const noexcept;
  std::int32_t hit_test_roster_overview_row(std::int32_t x,
                                            std::int32_t y) const noexcept;
  std::int32_t hit_test_unit_info_tab(std::int32_t x,
                                      std::int32_t y) const noexcept;
  std::int32_t hit_test_unit_info_item(std::int32_t x,
                                       std::int32_t y) const noexcept;
  void rebuild_roster_overview() noexcept;
  void sort_roster_overview(std::int32_t column) noexcept;
  void select_roster_overview_row(std::int32_t row) noexcept;
  void keep_roster_overview_selection_visible() noexcept;
  void select_roster_overview_faction(bool friendly) noexcept;
  void open_unit_info_from_roster(std::int32_t row) noexcept;
  void select_unit_info_roster_row(std::int32_t row) noexcept;
  void open_unit_info_item_detail(std::int32_t item_slot) noexcept;
  void close_unit_info_item_detail() noexcept;
  void place_native_item_detail_at_pointer() noexcept;
  Rect native_item_detail_rect() const noexcept;
  void apply_native_dialog_control(std::int32_t control_id) noexcept;
  void select_editor_row(std::int32_t row) noexcept;
  void keep_editor_selection_visible() noexcept;
  void adjust_editor_attack_range(std::int32_t delta) noexcept;
  void reset_editor_attack_ranges() noexcept;
  void sync_client_surface() noexcept;

  struct EnvironmentSettings {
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
  std::uint32_t now_ms_{0};
  std::uint32_t third_wave_deadline_ms_{0};
  bool focused_{true};
  bool menu_visible_{false};
  std::int32_t hovered_menu_{-1};
  std::int32_t pressed_menu_{-1};
  std::int32_t top_menu_open_root_{-1};
  std::int32_t top_menu_hovered_root_{-1};
  std::int32_t top_menu_hovered_item_{-1};
  std::int32_t top_menu_pressed_item_{-1};
  bool top_menu_enabled_{false};
  std::int32_t playback_rate_{1};
  std::int32_t pointer_x_{-1};
  std::int32_t pointer_y_{-1};
  std::int32_t pointer_screen_x_{-1};
  std::int32_t pointer_screen_y_{-1};
  std::int32_t screen_width_{0};
  std::int32_t screen_height_{0};
  std::int32_t screen_window_x_{0};
  std::int32_t screen_window_y_{0};
  std::int32_t host_viewport_width_{0};
  std::int32_t host_viewport_height_{0};
  std::int32_t client_width_{kStartupClientWidth};
  std::int32_t client_height_{kStartupClientHeight};
  bool auto_maximized_{false};
  std::int32_t native_dialog_resource_{0};
  std::int32_t native_dialog_hovered_control_{-1};
  std::int32_t native_dialog_pressed_control_{-1};
  bool native_dialog_close_hovered_{false};
  bool native_dialog_close_pressed_{false};
  bool small_map_open_{false};
  bool small_map_auto_attempted_{false};
  bool small_map_dragging_{false};
  bool small_map_close_hovered_{false};
  bool small_map_close_pressed_{false};
  bool small_map_pointer_active_{false};
  std::int32_t small_map_pointer_window_x_{-1};
  std::int32_t small_map_pointer_window_y_{-1};
  std::int32_t small_map_drag_pointer_x_{0};
  std::int32_t small_map_drag_pointer_y_{0};
  std::int32_t small_map_drag_viewport_x_{0};
  std::int32_t small_map_drag_viewport_y_{0};
  std::int32_t save_dialog_selected_row_{-1};
  std::int32_t save_dialog_hovered_row_{-1};
  std::int32_t editor_selected_row_{-1};
  std::int32_t editor_hovered_row_{-1};
  std::int32_t editor_scroll_row_{0};
  std::int32_t item_overview_tab_{0};
  std::int32_t item_overview_hovered_tab_{-1};
  std::int32_t item_overview_selected_rows_[2]{-1, -1};
  std::int32_t item_overview_hovered_row_{-1};
  std::int32_t item_overview_scroll_rows_[2]{0, 0};
  bool item_overview_item_detail_open_{false};
  std::int32_t item_overview_item_detail_item_id_{-1};
  std::int32_t item_overview_item_detail_level_{-1};
  std::int32_t item_overview_item_detail_experience_{-1};
  std::int32_t terrain_overview_selected_row_{-1};
  std::int32_t terrain_overview_hovered_row_{-1};
  std::int32_t terrain_overview_scroll_row_{0};
  std::int32_t treasure_catalog_hovered_index_{-1};
  std::int32_t treasure_catalog_scroll_row_{0};
  std::int32_t treasure_catalog_detail_index_{-1};
  bool roster_overview_friendly_{true};
  std::int32_t roster_overview_selected_row_{-1};
  std::int32_t roster_overview_hovered_row_{-1};
  std::int32_t roster_overview_scroll_row_{0};
  std::int32_t roster_overview_sort_column_{0};
  std::vector<std::int32_t> roster_overview_slots_{};
  std::int32_t unit_info_unit_id_{-1};
  std::int32_t unit_info_roster_row_{-1};
  std::int32_t unit_info_page_{0};
  std::int32_t unit_info_hovered_tab_{-1};
  std::int32_t unit_info_pressed_tab_{-1};
  std::int32_t unit_info_hovered_item_{-1};
  std::int32_t unit_info_pressed_item_{-1};
  bool unit_info_item_detail_open_{false};
  std::int32_t unit_info_item_detail_item_id_{-1};
  std::int32_t unit_info_item_detail_level_{-1};
  std::int32_t unit_info_item_detail_experience_{-1};
  std::int32_t native_item_detail_origin_x_{-1};
  std::int32_t native_item_detail_origin_y_{-1};
  bool native_item_detail_dragging_{false};
  std::int32_t native_item_detail_drag_offset_x_{0};
  std::int32_t native_item_detail_drag_offset_y_{0};
  std::int32_t native_dialog_parent_resource_{0};
  std::int32_t pending_save_action_{0};
  std::int32_t pending_save_slot_{-1};
  std::int32_t native_dialog_message_extra_width_{0};
  std::uint32_t last_save_click_ms_{0};
  std::int32_t last_save_click_row_{-1};
  bool environment_combo_open_{false};
  std::int32_t environment_combo_hovered_option_{-1};
  EnvironmentSettings environment_settings_{};
  EnvironmentSettings environment_draft_{};
  std::int32_t queued_command_{0};
  AudioCommand audio_queue_[8]{};
  std::array<std::string, 8> audio_asset_storage_{};
  std::uint8_t audio_head_{0};
  std::uint8_t audio_count_{0};
  StoryRuntime story_{};
  std::int32_t story_selector_{0};
  std::int32_t queued_story_selector_{-1};
  bool story_completion_handled_{false};
  bool direct_scenario_entry_{false};
  std::string queued_story_asset_;
};

}  // namespace caocao::game
