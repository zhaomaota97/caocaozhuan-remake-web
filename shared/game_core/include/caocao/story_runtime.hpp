#pragma once

#include <array>
#include <cstddef>
#include <cstdint>
#include <string>
#include <vector>

namespace caocao::game {

struct StoryActorState {
  bool active{false};
  std::uint16_t unit_id{0};
  std::uint16_t direction{0};
  std::uint16_t resource{0};
  std::uint8_t frame{0};
  std::int32_t cell_x{0};
  std::int32_t cell_y{0};
  std::int32_t screen_x{0};
  std::int32_t screen_y{0};
};

// DAT_004B2B98: eight native 0x0C-byte story-picture records.
struct StoryPortraitActorState {
  std::uint16_t unit_id{0xffff};
  std::int32_t x{0};
  std::int32_t y{0};
};

struct StoryTextRowState {
  std::int32_t x{0};
  std::int32_t y{0};
  std::string text;
};

// 0x44BD27's GDI text rows. role is 0 for the title, 1 for a condition line
// and 2 for the formatted turn-limit line.
struct StoryBattleConditionRowState {
  std::int32_t x{0};
  std::int32_t y{0};
  std::int32_t height{32};
  std::uint8_t role{0};
  std::string text;
};

// DAT_004B3C80. Opcodes 95..102 and 104 drive the native two-unit encounter
// window; the source, speaker and text fields below are persisted as one
// script-visible presentation transaction.
struct StoryDuelState {
  bool active{false};
  bool waiting{false};
  bool closing{false};
  std::uint32_t next_tick_ms{0};
  std::array<std::uint16_t, 2> units{{0xffff, 0xffff}};
  std::array<std::uint8_t, 2> poses{{0, 0}};
  std::array<std::uint8_t, 2> steps{{0, 0}};
  std::array<std::uint8_t, 2> controls{{0, 0}};
  std::array<std::string, 2> text{};
  std::array<std::uint32_t, 2> text_started_ms{{0, 0}};
  std::array<std::uint16_t, 2> text_delay_ms{{0, 0}};
  std::array<std::uint32_t, 2> text_ticks{{0, 0}};
  std::array<std::uint8_t, 2> text_speed{{0, 0}};
  std::int32_t selected{-1};
};

struct StoryEffectState {
  std::uint32_t mode{0};
  std::uint32_t actor_id{0xffff};
  std::uint32_t target_slot{0xffff};
  std::uint8_t kind{0};
  std::uint8_t value{0};
  std::uint8_t x0{0};
  std::uint8_t y0{0};
  std::uint8_t x1{0};
  std::uint8_t y1{0};
  std::uint8_t direction{0};
  bool area{false};
};

struct StoryMapEffectState {
  bool active{false};
  std::uint16_t identity{0xffff};
  std::uint16_t x{0};
  std::uint16_t y{0};
  std::int32_t screen_x{0xffff};
  std::int32_t screen_y{0xffff};
  std::uint8_t facing{0};
  std::uint8_t subtype{0};
  std::uint8_t frame{0};
  std::uint16_t animation_index{0};
  bool moving{false};
  std::vector<std::uint8_t> path;
  std::uint32_t path_offset{0};
  std::uint32_t next_tick_ms{0};
};

struct StoryActionState {
  std::uint16_t unit_id{0xffff};
  std::uint8_t action{0};
  bool wait_before{false};
  bool wait_after{false};
};

// EEX opcodes 35 and 36 drive the native no-CD sound object at DAT_004B69B0
// and the CD-audio object at DAT_004B69B8. The runtime owns the decoded script
// transaction; hosts only decode the referenced asset.
enum class StoryAudioEventType : std::uint8_t {
  none = 0,
  play_sound = 1,
  stop_sound = 2,
  play_music = 3,
  stop_music = 4,
};

struct StoryAudioEvent {
  StoryAudioEventType type{StoryAudioEventType::none};
  std::int32_t id{-1};
  bool loop{false};
};

struct StoryRetirementState {
  std::uint16_t actor_id{0xffff};
  std::uint8_t parameter1{0};
  std::uint8_t parameter2{0};
  std::uint8_t x0{0};
  std::uint8_t y0{0};
  std::uint8_t x1{0};
  std::uint8_t y1{0};
  std::uint8_t direction{0};
  bool area{false};
};

struct StoryOrientationState {
  std::uint16_t dialog_id{0};
  std::uint16_t actor_id{0xffff};
  std::uint8_t mode{0};
  std::array<bool, 3> flags{};
};

struct StoryTerrainOverlayState {
  std::uint8_t x{0xff};
  std::uint8_t y{0xff};
  std::uint8_t terrain{0xff};
  std::uint8_t token{0xff};
  std::uint8_t original{0xff};
};

struct StoryBattleActorState {
  std::uint16_t slot{0};
  std::uint16_t unit_id{0xffff};
  std::uint8_t selection{0};
  std::uint8_t status_class{0};
  std::uint8_t render_mode{0};
  std::uint8_t x{0xff};
  std::uint8_t y{0xff};
  std::uint8_t flags{0};
  std::uint8_t direction{2};
  std::uint8_t action_mode{0};
  std::uint8_t class_id{0};
  std::uint8_t level{1};
  std::uint32_t hp{0};
  std::uint32_t max_hp{0};
  std::uint32_t mp{0};
  std::uint32_t max_mp{0};
  std::uint16_t attack{0};
  std::uint16_t defense{0};
  std::uint16_t agility{0};
  std::uint16_t luck{0};
  std::uint16_t spirit{0};
  std::uint8_t status_flags{0};
  std::uint16_t resource{0};
  std::array<std::uint8_t, 3> equipment{{0xff, 0xff, 0xff}};
  std::array<std::uint8_t, 0x24> bytes{};
};

struct StoryBattleAttackPresentationFrame {
  std::uint8_t step{0};
  std::uint8_t attacker_visual{0};
  std::int8_t attacker_frame{-1};
  std::array<std::uint8_t, 6> attacker_flash{};
  std::uint8_t attacker_flash_count{0};
  std::uint8_t defender_visual{0};
  std::int8_t defender_frame{-1};
  std::array<std::uint8_t, 6> defender_flash{};
  std::uint8_t defender_flash_count{0};
  bool defender_critical_color{false};
  std::int8_t defender_offset_x{0};
  std::int8_t defender_offset_y{0};
  std::uint8_t hold_ticks{1};
  std::int16_t sound{-1};
  bool mark_target_injured{false};
};

struct StoryBattleRemovalFrame {
  std::uint8_t kind{0};
  std::uint8_t frame{0};
  std::uint8_t height{48};
  std::array<std::uint8_t, 16> flash{};
  std::uint8_t flash_count{0};
  std::uint8_t opacity{0};
  std::uint8_t hold_ticks{1};
  std::int16_t sound{-1};
};

struct StoryBattleCameraStep {
  std::int32_t x{0};
  std::int32_t y{0};
};

struct StoryInventoryItemState {
  std::uint8_t item_id{0xff};
  std::uint8_t value{0};
  std::uint8_t remaining{0};
};

// R_00 is a native EEX program. The decoder below is a bounded, lossless port
// of the recovered cursor and format tables (docs/reverse-engineering/
// tool-sources/export_eex_bodies.py and export_eex_predicates.py). The runtime
// owns command selection and scene state; the browser host only supplies
// resource bytes and paints the resulting indexed surfaces.
class StoryRuntime {
 public:
  static constexpr std::int32_t kMaxActors = 16;
  static constexpr std::int32_t kMaxStoryPortraitActors = 8;
  static constexpr std::size_t kMaxStoryMapEffects = 0x80;
  static constexpr std::size_t kScenarioRecordCount = 0x73;
  static constexpr std::size_t kScenarioRecordSize = 0x40;
  static constexpr std::size_t kBattleActorCount = 0x73;
  static constexpr std::size_t kCombatScenarioCount = 58;
  static constexpr std::size_t kCombatRecordSize = 16;
  static constexpr std::size_t kPartyIdentityCapacity = 16;
  static constexpr std::size_t kPartyCandidateCapacity = 0x200;
  static constexpr std::size_t kPartyVisibleCandidateCount = 0x1e;
  static constexpr std::size_t kPartySelectedCandidateCount = 0x0f;
  static constexpr std::size_t kItemDefinitionCount = 0x68;
  static constexpr std::size_t kItemDefinitionSize = 0x19;
  static constexpr std::size_t kInventoryItemCount = 200;
  static constexpr std::size_t kConsumableStockCount = 17;
  static constexpr std::size_t kItemDiscoveryCount = 0x6c;
  static constexpr std::int32_t kClientWidth = 640;
  static constexpr std::int32_t kClientHeight = 440;
  // 0x451AB5 initializes the battlefield viewport at (0, 0x38) with the
  // size passed by the surface owner. At the native 640x440 client that is
  // 624x384; WM_SIZE replaces these two dimensions with the resized client.
  static constexpr std::int32_t kBattleViewportTop = 0x38;
  static constexpr std::int32_t kBattleViewportRightInset = 0x10;

  bool load(const std::uint8_t* data, std::size_t size, std::string* error = nullptr);
  bool load_scenario_targets(const std::uint8_t* data, std::size_t size,
                             std::string* error = nullptr);
  bool load_battle_data(const std::uint8_t* data, std::size_t size,
                        std::string* error = nullptr);
  bool load_combat_data(const std::uint8_t* data, std::size_t size,
                        std::string* error = nullptr);
  void set_combat_scenario(std::int32_t scenario) noexcept;
  // DAT_004B0770 stores the user-visible environment choices as one native
  // word plus two bytes. The runtime consumes them directly so both desktop
  // and Web hosts observe the same dialogue and movement timing.
  void set_environment_behavior(bool keep_dialogue_open,
                                std::int32_t message_speed,
                                std::int32_t movement_speed) noexcept;
  void set_client_size(std::int32_t width, std::int32_t height) noexcept;
  void set_screen_metrics(std::int32_t width, std::int32_t height,
                          std::int32_t client_origin_x,
                          std::int32_t client_origin_y) noexcept;
  void set_screen_pointer(std::int32_t x, std::int32_t y) noexcept;
  std::int32_t client_width() const noexcept { return client_width_; }
  std::int32_t client_height() const noexcept { return client_height_; }
  std::int32_t battle_view_width() const noexcept { return battle_view_width_; }
  std::int32_t battle_view_height() const noexcept { return battle_view_height_; }
  bool keep_dialogue_open() const noexcept { return keep_dialogue_open_; }
  std::int32_t message_speed() const noexcept { return message_speed_; }
  std::int32_t movement_speed() const noexcept { return movement_speed_; }
  bool load_effect_learning(const std::uint8_t* data, std::size_t size) noexcept;
  bool set_battle_effect_definition(std::int32_t effect_id,
                                    std::int32_t relation,
                                    std::int32_t cost,
                                    std::int32_t target_shape,
                                    std::int32_t effect_shape) noexcept;
  void set_battle_map(std::uint16_t width, std::uint16_t height) noexcept;
  bool load_pmap(const std::uint8_t* data, std::size_t size) noexcept;
  bool load_battle_terrain(const std::uint8_t* data, std::size_t size,
                           std::uint16_t width, std::uint16_t height) noexcept;
  bool load_continuation(const std::uint8_t* data, std::size_t size,
                         std::string* error = nullptr);
  // Native direct scenario entry starts from the E-partition's default
  // Cao-only party (0x48B350 = {0, 0xffff, ...}). This is deliberately a
  // separate operation from load()/load_continuation(): campaign continuations
  // already carry the selected party and must not be overwritten.
  void seed_default_direct_scenario_party() noexcept;
  // Browser storage is only the byte transport. The complete runtime state,
  // including the EEX program and execution stack, is serialized here.
  bool save_state(std::vector<std::uint8_t>* data,
                  std::string* error = nullptr) const;
  bool load_state(const std::uint8_t* data, std::size_t size,
                  std::string* error = nullptr);
  void reset() noexcept;
  void start() noexcept;
  void start(std::uint32_t now_ms) noexcept;
  void begin_scenario_opening() noexcept;
  void update(std::uint32_t now_ms) noexcept;
  bool take_audio_event(StoryAudioEvent& event) noexcept;
  void advance_dialogue() noexcept;
  void set_pointer(std::int32_t client_x, std::int32_t client_y) noexcept;
  bool scroll_battlefield_camera(std::int32_t horizontal,
                                 std::int32_t vertical) noexcept;
  bool scroll_battle_strategy_menu(std::int32_t direction) noexcept;
  void pointer_down() noexcept;
  void pointer_up() noexcept;
  void pointer_secondary() noexcept;
  bool set_battle_actor_hp_for_testing(std::int32_t slot,
                                       std::uint32_t hp) noexcept;
  bool set_battle_actor_mp_for_testing(std::int32_t slot,
                                       std::uint32_t mp) noexcept;
  bool set_consumable_stock_for_testing(std::int32_t item_id,
                                        std::uint8_t stock) noexcept;
  bool set_battle_actor_agility_for_testing(std::int32_t slot,
                                             std::uint16_t agility) noexcept;
  bool set_battle_actor_equipment_for_testing(std::int32_t slot,
                                               std::int32_t equipment_slot,
                                               std::uint16_t item) noexcept;
  bool set_battle_actor_terrain_for_testing(std::int32_t slot,
                                             std::uint8_t terrain) noexcept;
  bool set_battle_actor_render_mode_for_testing(
      std::int32_t slot, std::uint8_t render_mode) noexcept;
  bool set_battle_actor_unit_for_testing(std::int32_t slot,
                                          std::uint16_t unit_id) noexcept;
  bool set_battle_actor_class_level_for_testing(
      std::int32_t slot, std::uint8_t class_id,
      std::uint8_t level) noexcept;
  bool set_battle_actor_native_bytes_for_testing(
      std::int32_t slot, const std::uint8_t* bytes,
      std::size_t size) noexcept;
  bool place_battle_actor_for_testing(
      std::int32_t slot, std::uint16_t unit_id, std::uint8_t x,
      std::uint8_t y, std::uint8_t status_class, std::uint32_t hp,
      std::uint8_t action_mode = 3) noexcept;
  bool set_eex_predicate_state_for_testing(
      std::uint16_t common_word, std::uint32_t interpreter_row1,
      bool event_latch, std::uint8_t runtime_mode) noexcept;
  std::int32_t evaluate_eex_predicate_for_testing(
      std::int32_t opcode, std::uint32_t first, std::uint32_t second,
      std::uint32_t third, std::uint32_t fourth,
      std::uint32_t fifth = 0, std::uint32_t sixth = 0,
      std::uint32_t seventh = 0, std::uint32_t eighth = 0) noexcept;
  std::int32_t resolve_native_portrait_for_testing(
      std::int32_t identity, std::uint32_t stored_portrait,
      std::int32_t chapter_phase, std::uint8_t flags) const noexcept;
  bool set_story_portrait_context_for_testing(
      std::int32_t chapter_phase, std::uint8_t flags) noexcept;
  std::int32_t battle_actor_native_byte_for_testing(
      std::int32_t slot, std::int32_t offset) const noexcept;
  bool execute_scenario_presentation_78_for_testing(
      std::uint32_t mode_value, std::uint32_t actor_value,
      std::uint32_t parameter2, std::uint32_t parameter3,
      std::uint32_t parameter4, std::uint32_t parameter5,
      std::uint32_t direction_filter, std::uint32_t effect_kind,
      std::uint32_t value, std::uint32_t parameter9,
      std::uint32_t parameter10) noexcept;
  bool execute_terrain_33_for_testing(
      std::uint32_t x, std::uint32_t y, std::uint32_t variant,
      std::uint32_t modeA, std::uint32_t modeB) noexcept;
  bool execute_terrain_88_for_testing(
      std::uint32_t token, std::uint32_t action, std::uint32_t variant,
      std::uint32_t x, std::uint32_t y, std::uint32_t center,
      std::uint32_t quiet) noexcept;
  bool execute_actor_move_85_for_testing(
      std::uint32_t mode, std::uint32_t unit, std::uint32_t actor_index,
      std::uint32_t x, std::uint32_t y, std::uint32_t direction) noexcept;
  bool execute_map_scene_48_for_testing(
      std::uint32_t unit, std::uint32_t x, std::uint32_t y,
      std::uint32_t direction, std::uint32_t subtype) noexcept;
  bool execute_map_scene_52_for_testing(
      std::uint32_t unit, std::uint32_t subtype) noexcept;
  bool execute_effect_49_for_testing(
      std::uint32_t mode, std::uint32_t unit, std::uint32_t x0,
      std::uint32_t y0, std::uint32_t x1, std::uint32_t y1,
      std::uint32_t direction) noexcept;
  bool execute_effect_50_for_testing(
      std::uint32_t unit, std::uint32_t x, std::uint32_t y,
      std::uint32_t direction) noexcept;
  bool execute_mcall_107_for_testing(
      std::uint32_t x, std::uint32_t y, std::uint32_t dispatch,
      std::uint32_t focus) noexcept;
  bool execute_unit_visibility_27_for_testing(
      std::uint32_t unit, std::uint32_t visible) noexcept;
  bool execute_cursor_31_for_testing(std::uint32_t x,
                                     std::uint32_t y) noexcept;
  bool execute_battle_cleanup_84_for_testing() noexcept;
  bool execute_turn_limit_93_for_testing(std::uint32_t mode,
                                         std::uint32_t value) noexcept;
  bool execute_character_byte_53_for_testing(std::uint32_t unit,
                                             std::uint32_t value) noexcept;
  bool set_character_byte_for_testing(std::int32_t identity,
                                      std::int32_t offset,
                                      std::uint8_t value) noexcept;
  bool execute_character_stat_56_for_testing(
      std::uint32_t unit, std::uint32_t attribute,
      std::uint32_t operation, std::uint32_t value) noexcept;
  bool execute_character_class_82_for_testing(std::uint32_t unit,
                                              std::uint32_t class_id) noexcept;
  bool execute_character_equipment_62_for_testing(
      std::uint32_t unit, std::uint32_t item0, std::uint32_t level0,
      std::uint32_t item1, std::uint32_t level1,
      std::uint32_t item2) noexcept;
  bool execute_character_roster_59_for_testing(
      std::uint32_t unit, std::uint32_t mode,
      std::uint32_t level) noexcept;
  bool execute_level_growth_57_for_testing(std::uint32_t unit,
                                           std::uint32_t levels) noexcept;
  bool execute_control_12_for_testing() noexcept;
  bool execute_scene_mode_15_for_testing(std::uint32_t mode) noexcept;
  bool set_scene_mode_for_testing(std::uint32_t mode) noexcept;
  bool execute_scene_refresh_16_for_testing() noexcept;
  bool execute_mode_nine_17_for_testing(std::uint32_t value) noexcept;
  bool execute_scene_fade_in_28_for_testing() noexcept;
  bool execute_scene_fade_out_29_for_testing() noexcept;
  bool execute_scene_tick_wait_30_for_testing() noexcept;
  bool execute_runtime_option_40_for_testing(std::uint32_t value) noexcept;
  bool execute_audio_35_for_testing(std::uint32_t sound_id,
                                    std::uint32_t mode) noexcept;
  bool execute_audio_36_for_testing(std::uint32_t selector) noexcept;
  bool execute_effect_reset_47_for_testing() noexcept;
  bool begin_battle_removal_for_testing(std::int32_t slot,
                                        std::uint8_t parameter1,
                                        std::uint8_t parameter2) noexcept;
  std::int32_t battle_test_state_byte() const noexcept {
    return battle_state_byte_;
  }
  bool battle_test_scripted_removal_active() const noexcept {
    return battle_removal_scripted_;
  }
  std::int32_t battle_test_group_count(std::int32_t group) const noexcept {
    return group >= 0 && group <= 0xff
               ? battle_actor_group_count(static_cast<std::uint8_t>(group))
               : -1;
  }
  bool settle_battle_actor_stats_for_testing(std::int32_t slot) noexcept;
  bool execute_actor_flash_92_for_testing(std::uint16_t unit_id) noexcept;
  bool execute_battle_rectangle_flash_91_for_testing(
      std::uint32_t x0, std::uint32_t y0, std::uint32_t x1,
      std::uint32_t y1, std::uint32_t parameter) noexcept;
  std::int32_t settle_battle_side_stats_for_testing(
      std::int32_t first_slot, std::int32_t slot_limit) noexcept;
  bool set_scenario_config_byte_for_testing(std::int32_t index,
                                             std::uint8_t value) noexcept;
  bool execute_battle_strategy_effect_for_testing(
      std::int32_t owner_slot, std::int32_t target_slot,
      std::int32_t effect_id) noexcept;
  bool apply_battle_weather_selection_for_testing(
      std::uint8_t requested) noexcept;
  void update_battle_weather_for_testing(std::uint32_t now_ms) noexcept;
  bool begin_enemy_turn_for_testing() noexcept;
  bool begin_friendly_turn_for_testing() noexcept;
  std::int32_t battle_actor_unit_experience_for_testing(
      std::int32_t slot) const noexcept;
  std::int32_t battle_actor_equipment_level_for_testing(
      std::int32_t slot, std::int32_t equipment_slot) const noexcept;
  std::int32_t battle_actor_equipment_experience_for_testing(
      std::int32_t slot, std::int32_t equipment_slot) const noexcept;
  std::int32_t battle_actor_character_byte_for_testing(
      std::int32_t slot, std::int32_t offset) const noexcept;
  bool set_equipment_item_byte_for_testing(std::int32_t item,
                                             std::int32_t offset,
                                             std::uint8_t value) noexcept;
  std::int32_t equipment_item_byte_for_testing(std::int32_t item,
                                                std::int32_t offset) const noexcept;
  void begin_dialogue_for_testing(const std::string& raw,
                                  std::int32_t speaker,
                                  std::uint8_t speed,
                                  bool force_wait) noexcept;
  void begin_battle_message_for_testing(const std::string& raw,
                                        std::uint16_t first_unit,
                                        std::uint16_t second_unit) noexcept;

  bool loaded() const noexcept { return loaded_; }
  bool started() const noexcept { return started_; }
  bool scene_ready() const noexcept { return scene_ready_; }
  bool dialogue_visible() const noexcept { return dialogue_visible_; }
  std::uint32_t dialogue_serial() const noexcept { return dialogue_serial_; }
  std::int32_t dialogue_index() const noexcept {
    return static_cast<std::int32_t>(dialogue_index_);
  }
  bool choice_visible() const noexcept { return choice_visible_; }
  bool complete() const noexcept { return complete_; }
  std::int32_t script_status() const noexcept { return script_status_; }
  std::int32_t battle_session_transition_serial() const noexcept {
    return battle_session_transition_serial_;
  }
  std::int32_t ui_media_mode() const noexcept { return ui_media_mode_; }
  std::int32_t ui_media_completion_id() const noexcept {
    return ui_media_mode_ >= 0 ? ui_media_mode_ + 2 : -1;
  }
  bool ui_media_active() const noexcept { return ui_media_mode_ >= 0; }
  void finish_ui_media() noexcept;
  bool request_ui_media_for_testing(std::int32_t mode) noexcept;
  bool chapter_banner_active() const noexcept {
    return chapter_banner_phase_ >= 0;
  }
  // 0x44BAC2 battlefield-opening presentation reached from opcode 90.
  bool battle_opening_active() const noexcept {
    return battle_opening_active_;
  }
  std::uint32_t battle_opening_elapsed_ms() const noexcept {
    if (!battle_opening_active_) return 0;
    const auto elapsed = update_ms_ - battle_opening_started_ms_;
    return elapsed < kBattleOpeningDurationMs ? elapsed : kBattleOpeningDurationMs;
  }
  static constexpr std::uint32_t battle_opening_duration_ms() noexcept {
    return kBattleOpeningDurationMs;
  }
  const std::uint8_t* battle_opening_text() const noexcept;
  static std::int32_t battle_opening_text_size() noexcept;
  // 0x416E17 toggles a battle actor for three 10+10 tick native passes after
  // centering the viewport on it.
  bool script_actor_flash_active() const noexcept {
    return script_actor_flash_active_;
  }
  std::int32_t script_actor_flash_slot() const noexcept {
    return script_actor_flash_slot_;
  }
  std::uint32_t script_actor_flash_elapsed_ms() const noexcept {
    if (!script_actor_flash_active_) return 0;
    const auto elapsed = update_ms_ - script_actor_flash_started_ms_;
    return elapsed < kScriptActorFlashDurationMs
               ? elapsed
               : kScriptActorFlashDurationMs;
  }
  bool script_actor_flash_visible() const noexcept {
    if (!script_actor_flash_active_) return true;
    return (script_actor_flash_elapsed_ms() / kScriptActorFlashHalfMs) % 2 == 0;
  }
  static constexpr std::uint32_t script_actor_flash_duration_ms() noexcept {
    return kScriptActorFlashDurationMs;
  }
  bool script_battle_rectangle_flash_active() const noexcept {
    return script_battle_rectangle_flash_active_;
  }
  std::int32_t script_battle_rectangle_x0() const noexcept {
    return script_battle_rectangle_x0_;
  }
  std::int32_t script_battle_rectangle_y0() const noexcept {
    return script_battle_rectangle_y0_;
  }
  std::int32_t script_battle_rectangle_x1() const noexcept {
    return script_battle_rectangle_x1_;
  }
  std::int32_t script_battle_rectangle_y1() const noexcept {
    return script_battle_rectangle_y1_;
  }
  std::uint32_t script_battle_rectangle_elapsed_ms() const noexcept {
    if (!script_battle_rectangle_flash_active_) return 0;
    const auto elapsed = update_ms_ - script_battle_rectangle_started_ms_;
    return elapsed < kScriptBattleRectangleFlashDurationMs
               ? elapsed
               : kScriptBattleRectangleFlashDurationMs;
  }
  bool script_battle_rectangle_visible() const noexcept {
    if (!script_battle_rectangle_flash_active_) return true;
    return (script_battle_rectangle_elapsed_ms() / kScriptActorFlashHalfMs) % 2 == 0;
  }
  std::int32_t chapter_banner_phase() const noexcept {
    return chapter_banner_phase_;
  }
  std::int32_t chapter_banner_style() const noexcept {
    return chapter_banner_style_;
  }
  const char* chapter_banner_label() const noexcept;
  const char* chapter_banner_text() const noexcept {
    return chapter_banner_text_.c_str();
  }
  std::int32_t chapter_banner_text_size() const noexcept {
    return static_cast<std::int32_t>(chapter_banner_text_.size());
  }
  std::int32_t unsupported_opcode() const noexcept { return unsupported_opcode_; }

  std::int32_t map_resource() const noexcept { return map_resource_; }
  std::int32_t palette_resource() const noexcept { return palette_resource_; }
  bool palette_fade_active() const noexcept { return palette_fade_active_; }
  bool story_tick_wait_active() const noexcept { return story_tick_wait_active_; }
  std::int32_t palette_brightness() const noexcept {
    return palette_brightness_;
  }
  std::int32_t pmap_resource() const noexcept { return pmap_resource_; }
  std::int32_t scene_mode() const noexcept { return scene_mode_; }
  std::int32_t gauge() const noexcept { return gauge_; }
  std::uint32_t money() const noexcept { return money_; }
  const StoryInventoryItemState& inventory_item(std::int32_t index) const noexcept;
  std::uint8_t consumable_stock(std::int32_t item_id) const noexcept;
  std::uint8_t scenario_config_byte(std::int32_t index) const noexcept;
  std::uint32_t scenario_runtime_option_203c() const noexcept {
    return scenario_runtime_option_203c_;
  }
  std::uint8_t svcmn_e5s_byte(std::int32_t index) const noexcept;
  bool item_discovered(std::int32_t index) const noexcept;
  std::uint8_t item_definition_byte(std::int32_t item,
                                    std::int32_t offset) const noexcept;
  std::int32_t victory_reward_serial() const noexcept {
    return victory_reward_serial_;
  }
  std::uint32_t victory_reward_money() const noexcept {
    return victory_reward_money_;
  }
  std::uint8_t victory_reward_item_id(std::int32_t index) const noexcept;
  bool victory_reward_allow_drops() const noexcept {
    return victory_reward_allow_drops_;
  }
  bool victory_reward_visible() const noexcept {
    return victory_reward_visible_;
  }
  std::uint32_t victory_reward_elapsed_ms() const noexcept {
    if (!victory_reward_visible_) return 0;
    const auto elapsed = update_ms_ - victory_reward_started_ms_;
    return elapsed < victory_reward_duration_ms_
               ? elapsed
               : victory_reward_duration_ms_;
  }
  std::uint32_t victory_reward_duration_ms() const noexcept {
    return victory_reward_duration_ms_;
  }
  std::uint32_t victory_reward_remaining_ms() const noexcept {
    if (!victory_reward_visible_) return 0;
    const auto elapsed = victory_reward_elapsed_ms();
    return elapsed < victory_reward_duration_ms_
               ? victory_reward_duration_ms_ - elapsed
               : 0;
  }

  std::int32_t actor_count() const noexcept;
  const StoryActorState& actor(std::int32_t index) const noexcept;
  std::uint8_t story_portrait_flags() const noexcept {
    return story_portrait_flags_;
  }
  bool story_header_title_set() const noexcept {
    return story_header_title_set_;
  }
  const std::string& story_header_title() const noexcept {
    return story_header_title_;
  }
  bool story_header_location_set() const noexcept {
    return story_header_location_set_;
  }
  const std::string& story_header_location() const noexcept {
    return story_header_location_;
  }
  const StoryPortraitActorState& story_portrait_actor(
      std::int32_t slot) const noexcept;
  std::int32_t story_portrait_for_unit(std::uint16_t unit_id) const noexcept;
  bool story_portrait_dismissal_active() const noexcept {
    return story_portrait_dismissal_.active;
  }
  std::int32_t story_portrait_dismissal_slot() const noexcept {
    return story_portrait_dismissal_.slot;
  }
  std::int32_t story_portrait_dismissal_frame() const noexcept {
    return story_portrait_dismissal_.frame;
  }
  std::int32_t story_text_row_count() const noexcept;
  const StoryTextRowState& story_text_row(std::int32_t index) const noexcept;
  bool story_text_wait_active() const noexcept { return story_text_wait_active_; }
  bool battle_notice_active() const noexcept { return battle_notice_active_; }
  const char* battle_notice_text() const noexcept {
    return battle_notice_text_.c_str();
  }
  std::int32_t battle_notice_text_size() const noexcept {
    return static_cast<std::int32_t>(battle_notice_text_.size());
  }
  std::uint32_t battle_notice_elapsed_ms() const noexcept {
    if (!battle_notice_active_) return 0;
    const auto elapsed = update_ms_ - battle_notice_started_ms_;
    return elapsed < kBattleNoticeDurationMs ? elapsed : kBattleNoticeDurationMs;
  }
  const StoryDuelState& duel() const noexcept { return duel_; }
  std::uint32_t duel_remaining_ms() const noexcept {
    if (!duel_.active || !duel_.waiting) return 0;
    const auto remaining = duel_.next_tick_ms - update_ms_;
    return remaining < 0x80000000u ? remaining : 0;
  }
  std::int32_t duel_phase() const noexcept {
    if (!duel_.active) return 0;
    if (duel_.closing) return 3;
    return duel_.selected < 0 ? 1 : 2;
  }
  std::int32_t duel_text_elapsed_ms(std::int32_t side) const noexcept {
    if (side < 0 || side >= 2 || !duel_.active) return -1;
    const auto started = duel_.text_started_ms[static_cast<std::size_t>(side)];
    if (started == 0) return -1;
    const auto reveal_at = started + duel_.text_delay_ms[static_cast<std::size_t>(side)];
    if (update_ms_ < reveal_at) return -1;
    return static_cast<std::int32_t>(update_ms_ - reveal_at);
  }
  std::uint32_t duel_text_duration_ms(std::int32_t side) const noexcept {
    if (side < 0 || side >= 2) return 0;
    return static_cast<std::uint32_t>(
               duel_.text_delay_ms[static_cast<std::size_t>(side)]) +
        duel_.text_ticks[static_cast<std::size_t>(side)] * 50u;
  }
  std::int32_t duel_text_visible_length(std::int32_t side) const noexcept;
  std::int32_t duel_text_paragraph_start(std::int32_t side) const noexcept;
  bool battle_condition_visible() const noexcept {
    return battle_condition_.active;
  }
  bool battle_condition_available() const noexcept {
    return !battle_condition_.lines.empty();
  }
  bool show_battle_condition() noexcept;
  std::int32_t battle_condition_phase() const noexcept {
    return battle_condition_.phase;
  }
  std::uint32_t battle_condition_remaining_ms() const noexcept {
    if (!battle_condition_.active) return 0;
    const auto elapsed = update_ms_ - battle_condition_.next_tick_ms;
    return static_cast<std::int32_t>(elapsed) >= 0 ? 0 : 0u - elapsed;
  }
  std::int32_t battle_condition_row_count() const noexcept;
  const StoryBattleConditionRowState& battle_condition_row(
      std::int32_t index) const noexcept;
  std::uint8_t battle_turn_limit() const noexcept {
    return battle_turn_limit_;
  }
  const StoryBattleActorState& battle_actor(std::int32_t slot) const noexcept;
  std::int32_t battle_actor_visibility_state(std::int32_t slot) const noexcept;
  std::uint8_t battle_occupancy(std::int32_t index) const noexcept;
  std::uint8_t battle_terrain_at(std::int32_t index) const noexcept;
  std::int32_t battle_width() const noexcept { return battle_width_; }
  std::int32_t battle_height() const noexcept { return battle_height_; }
  std::int32_t battle_hover_x() const noexcept { return battle_hover_x_; }
  std::int32_t battle_hover_y() const noexcept { return battle_hover_y_; }
  std::int32_t battle_hover_slot() const noexcept { return battle_hover_slot_; }
  std::int32_t cursor_mode() const noexcept { return cursor_mode_; }
  std::int32_t battle_selected_slot() const noexcept { return battle_selected_slot_; }
  std::int32_t battle_phase() const noexcept { return battle_phase_; }
  bool battle_ai_active() const noexcept { return battle_ai_active_; }
  std::int32_t battle_ai_slot() const noexcept { return battle_ai_slot_; }
  std::int32_t battle_turn_side() const noexcept {
    return battle_ai_active_ && !battle_ai_friendly_ ? 1 : 0;
  }
  std::int32_t battle_round() const noexcept { return battle_round_; }
  // 0x44EEC5 returns 3 after the terminal battlefield branch has completed.
  // 0x42C223 turns that return into result bit 0x20, which makes 0x42BF8A
  // select the next R_xx/S_xx record.
  std::int32_t battle_state_byte() const noexcept { return battle_state_byte_; }
  bool battle_outcome_resolved() const noexcept {
    return battle_outcome_resolved_;
  }
  std::int32_t battle_outcome() const noexcept { return battle_outcome_; }
  std::int32_t last_executed_opcode() const noexcept {
    return last_executed_opcode_;
  }
  std::int32_t recent_executed_opcode(std::int32_t index) const noexcept {
    const auto size = static_cast<std::int32_t>(recent_opcodes_.size());
    const auto available = std::min(recent_opcode_count_, size);
    if (index < 0 || index >= available) {
      return -1;
    }
    const auto slot = recent_opcode_count_ >= size
                          ? (recent_opcode_count_ + index) % size
                          : index;
    return recent_opcodes_[static_cast<std::size_t>(slot)];
  }
  std::int32_t story_flag(std::int32_t index) const noexcept {
    if (index < 0 || index >= static_cast<std::int32_t>(flags_.size())) {
      return -1;
    }
    return static_cast<std::int32_t>(flags_[static_cast<std::size_t>(index)]);
  }
  bool set_story_flag_for_testing(std::int32_t index,
                                  std::uint32_t value) noexcept {
    if (index < 0 || index >= static_cast<std::int32_t>(flags_.size())) {
      return false;
    }
    flags_[static_cast<std::size_t>(index)] = value;
    return true;
  }
  bool battle_victory_target_active() const noexcept {
    return battle_outcome_enemy_active_;
  }
  std::uint16_t battle_victory_target_unit() const noexcept {
    return battle_outcome_enemy_unit_;
  }
  bool battle_defeat_target_active() const noexcept {
    return battle_outcome_friendly_active_;
  }
  std::uint16_t battle_defeat_target_unit() const noexcept {
    return battle_outcome_friendly_unit_;
  }
  bool scenario_opening_active() const noexcept {
    return scenario_opening_active_;
  }
  std::int32_t scenario_opening_stage() const noexcept {
    return scenario_opening_stage_;
  }
  bool player_command_ready() const noexcept;
  bool can_end_player_turn() const noexcept;
  bool end_player_turn() noexcept;
  bool has_unacted_friendly() const noexcept;
  bool select_next_unacted_friendly() noexcept;
  std::int32_t battle_camera_x() const noexcept { return battle_camera_x_; }
  std::int32_t battle_camera_y() const noexcept { return battle_camera_y_; }
  void set_battle_camera(std::int32_t x, std::int32_t y) noexcept;
  bool battle_camera_motion_active() const noexcept {
    return battle_camera_motion_active_;
  }
  std::int32_t battle_move_cell(std::int32_t index) const noexcept;
  std::int32_t battle_attack_cell(std::int32_t index) const noexcept;
  std::int32_t battle_actor_draw_x(std::int32_t slot) const noexcept;
  std::int32_t battle_actor_draw_y(std::int32_t slot) const noexcept;
  std::int32_t battle_actor_frame(std::int32_t slot) const noexcept;
  std::uint8_t battle_actor_affiliation(std::int32_t slot) const noexcept;
  std::uint8_t battle_actor_terrain(std::int32_t slot) const noexcept;
  std::int32_t battle_actor_experience(std::int32_t slot) const noexcept;
  std::int32_t character_attribute_rank(std::int32_t identity,
                                        std::int32_t attribute) const noexcept;
  std::int32_t class_growth_byte(std::int32_t class_id,
                                 std::int32_t offset) const noexcept;
  std::int32_t class_attribute_rank_byte(std::int32_t class_id,
                                         std::int32_t attribute) const noexcept;
  std::int32_t class_ability_gauge_type(std::int32_t class_id,
                                        std::int32_t attribute) const noexcept;
  std::int32_t class_ability_gauge_maximum(
      std::int32_t identity, std::int32_t class_id,
      std::int32_t attribute) const noexcept;
  std::int32_t class_movement(std::int32_t class_id) const noexcept;
  std::int32_t class_equipment_index(std::int32_t class_id,
                                     bool armor) const noexcept;
  std::int32_t class_attack_range(std::int32_t class_id) const noexcept;
  bool set_class_attack_range(std::int32_t class_id,
                              std::int32_t value) noexcept;
  void reset_class_attack_ranges() noexcept;
  std::int32_t battle_actor_equipment_experience(
      std::int32_t slot, std::int32_t equipment_slot) const noexcept;
  std::uint8_t battle_actor_terrain_adaptation(std::int32_t slot) const noexcept;
  std::int32_t battle_attack_target_slot() const noexcept {
    return battle_attack_target_slot_;
  }
  std::int32_t battle_attack_attacker_slot() const noexcept {
    return battle_attack_attacker_slot_;
  }
  std::int32_t battle_attack_counter_depth() const noexcept {
    return static_cast<std::int32_t>(battle_attack_counter_depth_);
  }
  std::uint32_t battle_attack_damage() const noexcept {
    return battle_attack_damage_;
  }
  std::uint32_t battle_attack_mp_damage() const noexcept {
    return battle_attack_mp_damage_;
  }
  bool battle_attack_critical() const noexcept { return battle_attack_critical_; }
  std::int32_t battle_attack_iteration() const noexcept {
    return static_cast<std::int32_t>(battle_attack_iteration_);
  }
  bool battle_attack_result_visible() const noexcept {
    return battle_attack_result_visible_;
  }
  std::int32_t battle_attack_step() const noexcept;
  std::int32_t battle_attack_frame_count() const noexcept;
  std::int32_t battle_attack_frame_step(std::int32_t index) const noexcept;
  std::int32_t battle_attack_frame_hold(std::int32_t index) const noexcept;
  std::int32_t battle_attack_attacker_visual() const noexcept;
  std::int32_t battle_attack_attacker_frame() const noexcept;
  std::int32_t battle_attack_attacker_flash_count() const noexcept;
  std::int32_t battle_attack_attacker_flash(std::int32_t index) const noexcept;
  std::int32_t battle_attack_defender_visual() const noexcept;
  std::int32_t battle_attack_defender_frame() const noexcept;
  std::int32_t battle_attack_defender_flash_count() const noexcept;
  std::int32_t battle_attack_defender_flash(std::int32_t index) const noexcept;
  bool battle_attack_defender_critical_color() const noexcept;
  std::int32_t battle_attack_defender_offset_x() const noexcept;
  std::int32_t battle_attack_defender_offset_y() const noexcept;
  std::int32_t battle_attack_defender_direction() const noexcept {
    return battle_attack_defender_direction_;
  }
  std::int32_t battle_attack_sound_serial() const noexcept {
    return battle_attack_sound_serial_;
  }
  std::int32_t battle_attack_sound_id() const noexcept {
    return battle_attack_sound_id_;
  }
  std::int32_t battle_terrain_sound_serial() const noexcept {
    return battle_terrain_sound_serial_;
  }
  std::int32_t battle_terrain_sound_id() const noexcept {
    return battle_terrain_sound_id_;
  }
  std::int32_t battle_stat_settlement_serial() const noexcept {
    return battle_stat_settlement_serial_;
  }
  std::int32_t battle_stat_settlement_slot() const noexcept {
    return battle_stat_settlement_slot_;
  }
  std::int32_t battle_stat_settlement_hp_gain() const noexcept {
    return battle_stat_settlement_hp_gain_;
  }
  std::int32_t battle_stat_settlement_mp_gain() const noexcept {
    return battle_stat_settlement_mp_gain_;
  }
  std::int32_t battle_stat_settlement_unit_experience() const noexcept {
    return battle_stat_settlement_unit_experience_;
  }
  std::int32_t battle_stat_settlement_equipment0_experience() const noexcept {
    return battle_stat_settlement_equipment0_experience_;
  }
  std::int32_t battle_stat_settlement_equipment1_experience() const noexcept {
    return battle_stat_settlement_equipment1_experience_;
  }
  std::int32_t battle_stat_settlement_hp_before() const noexcept {
    return battle_stat_settlement_hp_before_;
  }
  std::int32_t battle_stat_settlement_mp_before() const noexcept {
    return battle_stat_settlement_mp_before_;
  }
  std::int32_t battle_stat_settlement_level_before() const noexcept {
    return battle_stat_settlement_level_before_;
  }
  std::int32_t battle_stat_settlement_max_hp_before() const noexcept {
    return battle_stat_settlement_max_hp_before_;
  }
  std::int32_t battle_stat_settlement_max_mp_before() const noexcept {
    return battle_stat_settlement_max_mp_before_;
  }
  std::int32_t battle_stat_settlement_unit_experience_before() const noexcept {
    return battle_stat_settlement_unit_experience_before_;
  }
  std::int32_t battle_stat_settlement_equipment0_experience_before() const noexcept {
    return battle_stat_settlement_equipment0_experience_before_;
  }
  std::int32_t battle_stat_settlement_equipment1_experience_before() const noexcept {
    return battle_stat_settlement_equipment1_experience_before_;
  }
  std::int32_t mcall_request_serial() const noexcept {
    return mcall_request_serial_;
  }
  std::int32_t mcall_request_kind() const noexcept {
    return mcall_request_kind_;
  }
  std::int32_t mcall_request_index() const noexcept {
    return mcall_request_index_;
  }
  std::int32_t mcall_request_x() const noexcept { return mcall_request_x_; }
  std::int32_t mcall_request_y() const noexcept { return mcall_request_y_; }
  bool mcall_request_focus() const noexcept { return mcall_request_focus_; }
  bool acknowledge_mcall_request(std::int32_t serial) noexcept;
  std::int32_t battle_removal_mode() const noexcept {
    return battle_removal_mode_;
  }
  std::int32_t battle_removal_slot() const noexcept {
    return battle_removal_slot_;
  }
  std::int32_t battle_removal_frame_count() const noexcept;
  std::int32_t battle_removal_frame_offset() const noexcept {
    return static_cast<std::int32_t>(battle_removal_frame_offset_);
  }
  std::int32_t battle_removal_frame_kind(std::int32_t index) const noexcept;
  std::int32_t battle_removal_frame_number(std::int32_t index) const noexcept;
  std::int32_t battle_removal_frame_height(std::int32_t index) const noexcept;
  std::int32_t battle_removal_frame_flash_count(std::int32_t index) const noexcept;
  std::int32_t battle_removal_frame_flash(std::int32_t index,
                                           std::int32_t flash) const noexcept;
  std::int32_t battle_removal_frame_opacity(std::int32_t index) const noexcept;
  std::int32_t battle_removal_frame_hold(std::int32_t index) const noexcept;
  std::int32_t battle_removal_sound_serial() const noexcept {
    return battle_removal_sound_serial_;
  }
  std::int32_t battle_removal_sound_id() const noexcept {
    return battle_removal_sound_id_;
  }
  bool battle_action_menu_visible() const noexcept {
    return battle_action_menu_visible_;
  }
  std::int32_t battle_action_menu_x() const noexcept { return battle_action_menu_x_; }
  std::int32_t battle_action_menu_y() const noexcept { return battle_action_menu_y_; }
  std::int32_t battle_action_menu_hovered() const noexcept {
    return battle_action_menu_hovered_;
  }
  std::int32_t battle_action_menu_pressed() const noexcept {
    return battle_action_menu_pressed_;
  }
  bool battle_action_menu_control_enabled(std::int32_t control_id) const noexcept;
  bool battle_strategy_menu_visible() const noexcept {
    return battle_strategy_menu_visible_;
  }
  std::int32_t battle_strategy_menu_count() const noexcept {
    return static_cast<std::int32_t>(battle_strategy_menu_commands_.size());
  }
  std::int32_t unit_info_strategy_count(std::int32_t slot) const noexcept;
  std::int32_t unit_info_strategy_effect_id(std::int32_t slot,
                                            std::int32_t index) const noexcept;
  std::int32_t unit_info_biography_message_id(std::int32_t slot) const noexcept;
  std::int32_t battle_strategy_menu_effect_id(std::int32_t index) const noexcept;
  std::int32_t battle_strategy_menu_selected_row() const noexcept {
    return battle_strategy_menu_selected_row_;
  }
  std::int32_t battle_strategy_menu_hovered_row() const noexcept {
    return battle_strategy_menu_hovered_row_;
  }
  std::int32_t battle_strategy_menu_pressed_row() const noexcept {
    return battle_strategy_menu_pressed_row_;
  }
  std::int32_t battle_strategy_menu_scroll_row() const noexcept {
    return battle_strategy_menu_scroll_row_;
  }
  bool battle_strategy_menu_cancel_hovered() const noexcept {
    return battle_strategy_menu_cancel_hovered_;
  }
  bool battle_strategy_menu_cancel_pressed() const noexcept {
    return battle_strategy_menu_cancel_pressed_;
  }
  std::int32_t battle_strategy_menu_x() const noexcept {
    return battle_strategy_menu_x_;
  }
  std::int32_t battle_strategy_menu_y() const noexcept {
    return battle_strategy_menu_y_;
  }
  std::int32_t battle_strategy_menu_width() const noexcept {
    return battle_strategy_menu_width_;
  }
  std::int32_t battle_strategy_menu_height() const noexcept {
    return battle_strategy_menu_height_;
  }
  std::int32_t battle_strategy_menu_list_x() const noexcept {
    return battle_strategy_menu_list_x_;
  }
  std::int32_t battle_strategy_menu_list_y() const noexcept {
    return battle_strategy_menu_list_y_;
  }
  std::int32_t battle_strategy_menu_list_width() const noexcept {
    return battle_strategy_menu_list_width_;
  }
  std::int32_t battle_strategy_menu_list_height() const noexcept {
    return battle_strategy_menu_list_height_;
  }
  std::int32_t battle_strategy_menu_cancel_x() const noexcept {
    return battle_strategy_menu_cancel_x_;
  }
  std::int32_t battle_strategy_menu_cancel_y() const noexcept {
    return battle_strategy_menu_cancel_y_;
  }
  bool battle_item_menu_visible() const noexcept {
    return battle_item_menu_visible_;
  }
  bool battle_item_menu_target_active() const noexcept {
    return battle_item_menu_target_active_;
  }
  std::int32_t battle_item_menu_count() const noexcept {
    return static_cast<std::int32_t>(battle_item_menu_items_.size());
  }
  std::int32_t battle_item_menu_item(std::int32_t row) const noexcept;
  std::int32_t battle_item_menu_selected_row() const noexcept {
    return battle_item_menu_selected_row_;
  }
  std::int32_t battle_item_menu_hovered_row() const noexcept {
    return battle_item_menu_hovered_row_;
  }
  std::int32_t battle_item_menu_pressed_row() const noexcept {
    return battle_item_menu_pressed_row_;
  }
  std::int32_t battle_item_menu_scroll_row() const noexcept {
    return battle_item_menu_scroll_row_;
  }
  bool battle_item_menu_cancel_hovered() const noexcept {
    return battle_item_menu_cancel_hovered_;
  }
  bool battle_item_menu_cancel_pressed() const noexcept {
    return battle_item_menu_cancel_pressed_;
  }
  std::int32_t battle_item_menu_x() const noexcept { return battle_item_menu_x_; }
  std::int32_t battle_item_menu_y() const noexcept { return battle_item_menu_y_; }
  std::int32_t battle_item_menu_width() const noexcept { return 261; }
  std::int32_t battle_item_menu_height() const noexcept { return 278; }
  std::int32_t battle_item_menu_list_x() const noexcept { return 0; }
  std::int32_t battle_item_menu_list_y() const noexcept { return 3; }
  std::int32_t battle_item_menu_list_width() const noexcept { return 241; }
  std::int32_t battle_item_menu_list_height() const noexcept;
  std::int32_t battle_item_menu_cancel_x() const noexcept { return 177; }
  std::int32_t battle_item_menu_cancel_y() const noexcept { return 249; }
  std::int32_t battle_item_menu_row_category(std::int32_t row) const noexcept;
  std::int32_t battle_item_menu_row_icon(std::int32_t row) const noexcept;
  std::int32_t battle_item_menu_row_stock(std::int32_t row) const noexcept;
  bool battle_item_menu_row_enabled(std::int32_t row) const noexcept;
  const std::uint8_t* battle_item_menu_row_name(std::int32_t row) const noexcept;
  std::int32_t battle_item_menu_row_name_size(std::int32_t row) const noexcept;
  std::int32_t battle_item_menu_selected_item() const noexcept {
    return battle_item_menu_selected_item_;
  }
  std::int32_t battle_item_menu_target_cell(std::int32_t index) const noexcept;
  std::int32_t battle_item_menu_invalid_serial() const noexcept {
    return battle_item_menu_invalid_serial_;
  }
  std::int32_t battle_item_menu_result_serial() const noexcept {
    return battle_item_menu_result_serial_;
  }
  std::int32_t battle_item_menu_result_target() const noexcept {
    return battle_item_menu_result_target_;
  }
  std::int32_t battle_item_menu_result_hp_delta() const noexcept {
    return battle_item_menu_result_hp_delta_;
  }
  std::int32_t battle_item_menu_result_mp_delta() const noexcept {
    return battle_item_menu_result_mp_delta_;
  }
  bool scroll_battle_item_menu(std::int32_t direction) noexcept;
  bool battle_item_menu_key_down(std::int32_t virtual_key) noexcept;
  std::int32_t battle_strategy_menu_mp() const noexcept;
  std::int32_t battle_strategy_menu_max_mp() const noexcept;
  std::int32_t battle_strategy_menu_actor_slot() const noexcept {
    return battle_selected_slot_;
  }
  bool battle_strategy_detail_visible() const noexcept {
    return battle_strategy_detail_visible_;
  }
  std::int32_t battle_strategy_detail_effect_id() const noexcept {
    return battle_strategy_detail_effect_id_;
  }
  bool battle_strategy_detail_confirm_hovered() const noexcept {
    return battle_strategy_detail_confirm_hovered_;
  }
  bool battle_strategy_detail_confirm_pressed() const noexcept {
    return battle_strategy_detail_confirm_pressed_;
  }
  std::int32_t battle_strategy_detail_x() const noexcept {
    return battle_strategy_detail_x_;
  }
  std::int32_t battle_strategy_detail_y() const noexcept {
    return battle_strategy_detail_y_;
  }
  bool battle_strategy_target_active() const noexcept {
    return battle_strategy_target_active_;
  }
  std::int32_t battle_strategy_target_effect_id() const noexcept {
    return battle_strategy_target_effect_id_;
  }
  std::int32_t battle_strategy_target_relation() const noexcept {
    return battle_strategy_target_relation_;
  }
  std::int32_t battle_strategy_target_shape() const noexcept {
    return battle_strategy_target_shape_;
  }
  std::int32_t battle_strategy_invalid_serial() const noexcept {
    return battle_strategy_invalid_serial_;
  }
  std::int32_t battle_strategy_invalid_sound_id() const noexcept {
    return battle_strategy_invalid_sound_id_;
  }
  std::int32_t battle_strategy_invalid_reason() const noexcept {
    return battle_strategy_invalid_reason_;
  }
  std::int32_t battle_strategy_result_serial() const noexcept {
    return battle_strategy_result_serial_;
  }
  std::int32_t battle_strategy_result_target_count() const noexcept {
    return static_cast<std::int32_t>(battle_strategy_result_slots_.size());
  }
  std::int32_t battle_strategy_result_target_slot(
      std::int32_t index) const noexcept;
  std::int32_t battle_strategy_result_hp_delta(
      std::int32_t index) const noexcept;
  std::int32_t battle_strategy_result_mp_delta(
      std::int32_t index) const noexcept;
  std::int32_t battle_weather_effect_serial() const noexcept {
    return battle_weather_effect_serial_;
  }
  std::int32_t battle_weather_current_selector() const noexcept;
  std::int32_t battle_weather_display_index() const noexcept;
  std::int32_t battle_weather_transition_serial() const noexcept {
    return battle_weather_transition_serial_;
  }
  std::int32_t battle_weather_transition_entry() const noexcept {
    return battle_weather_transition_entry_;
  }
  std::int32_t battle_weather_frame() const noexcept {
    return battle_weather_frame_;
  }
  bool battle_weather_animation_active() const noexcept {
    return battle_weather_animation_active_;
  }
  std::int32_t battle_strategy_target_cell(std::int32_t index) const noexcept;
  std::uint32_t scenario_record_unit_id(std::int32_t index) const noexcept;
  std::int32_t scenario_record_coordinate(std::int32_t index,
                                          std::int32_t axis) const noexcept;
  std::uint32_t party_identity(std::int32_t index) const noexcept;
  bool party_selection_pending() const noexcept { return party_selection_pending_; }
  std::int32_t party_setup_mode() const noexcept { return party_setup_mode_; }
  std::int32_t party_setup_limit() const noexcept { return party_setup_limit_; }
  std::int32_t party_selection_limit() const noexcept { return party_selection_limit_; }
  std::int32_t party_selection_required() const noexcept {
    return party_selection_required_;
  }
  std::int32_t character_byte(std::int32_t identity,
                              std::int32_t offset) const noexcept;
  std::int32_t character_gauge_maximum(std::int32_t identity,
                                       std::int32_t attribute) const noexcept;
  std::int32_t party_selection_candidate_count() const noexcept {
    return static_cast<std::int32_t>(party_candidates_.size());
  }
  std::uint32_t party_selection_candidate_identity(
      std::int32_t index) const noexcept;
  std::int32_t party_selection_candidate_record_index(
      std::int32_t index) const noexcept;
  std::int32_t party_selection_candidate_portrait(
      std::int32_t index) const noexcept;
  bool party_selection_candidate_selected(std::int32_t index) const noexcept;
  std::int32_t party_selection_selected_count() const noexcept {
    return party_selected_count_;
  }
  std::uint32_t party_selection_selected_identity(
      std::int32_t slot) const noexcept;
  std::int32_t party_selection_selected_candidate(
      std::int32_t slot) const noexcept;
  std::int32_t party_selection_hovered() const noexcept {
    return party_selection_hovered_;
  }
  std::int32_t party_selection_pressed() const noexcept {
    return party_selection_pressed_;
  }
  std::int32_t party_selection_sort_selector() const noexcept {
    return party_selection_sort_selector_;
  }
  std::int32_t party_selection_sort_secondary() const noexcept {
    return party_selection_sort_secondary_;
  }
  std::int32_t party_selection_sort_row() const noexcept {
    return party_selection_sort_row_;
  }
  bool party_selection_sort_captured() const noexcept {
    return party_selection_sort_captured_;
  }
  std::int32_t party_selection_sound_serial() const noexcept {
    return party_selection_sound_serial_;
  }
  std::int32_t party_selection_sound_id() const noexcept {
    return party_selection_sound_id_;
  }
  bool party_selection_confirmation_enabled() const noexcept;
  bool set_party_selection_hovered(std::int32_t candidate) noexcept;
  bool set_party_selection_pressed(std::int32_t candidate) noexcept;
  bool set_party_selection_sort_selector(std::int32_t selector) noexcept;
  bool press_party_selection_sort_row(std::int32_t row) noexcept;
  bool hover_party_selection_sort_row(std::int32_t row) noexcept;
  bool release_party_selection_sort_row(std::int32_t row) noexcept;
  void cancel_party_selection_sort_capture() noexcept;
  bool toggle_party_selection_candidate(std::int32_t candidate) noexcept;
  bool confirm_party_selection() noexcept;
  bool cancel_party_selection() noexcept;
  bool set_party_character_availability_for_testing(
      std::uint16_t identity, bool available) noexcept;
  bool configure_party_setup_for_testing(
      std::uint32_t limit, const std::array<std::uint16_t, 5>& forced,
      const std::array<std::uint16_t, 5>& excluded) noexcept;
  bool select_party_for_testing() noexcept;
  std::int32_t average_party_level() const noexcept {
    return average_party_level_;
  }
  std::int32_t effect_count() const noexcept;
  const StoryEffectState& effect(std::int32_t index) const noexcept;
  const StoryMapEffectState& story_map_effect(std::int32_t index) const noexcept;
  std::int32_t story_map_effect_path_status() const noexcept {
    return story_map_effect_path_status_;
  }
  bool story_motion_active() const noexcept;
  std::int32_t story_motion_path_offset() const noexcept;
  std::int32_t story_motion_path_size() const noexcept;
  std::int32_t action_count() const noexcept;
  const StoryActionState& action(std::int32_t index) const noexcept;
  std::int32_t retirement_count() const noexcept;
  const StoryRetirementState& retirement(std::int32_t index) const noexcept;
  std::int32_t orientation_count() const noexcept;
  const StoryOrientationState& orientation(std::int32_t index) const noexcept;
  const char* scenario_text() const noexcept { return scenario_text_.c_str(); }
  std::int32_t scenario_text_size() const noexcept;

  std::int32_t dialogue_portrait() const noexcept { return dialogue_portrait_; }
  bool dialogue_character_active() const noexcept {
    return dialogue_character_active_;
  }
  bool dialogue_battle_text() const noexcept { return dialogue_battle_text_; }
  std::uint16_t dialogue_character_unit() const noexcept {
    return dialogue_character_unit_;
  }
  std::int32_t dialogue_panel_x() const noexcept;
  std::int32_t dialogue_panel_y() const noexcept;
  std::int32_t dialogue_panel_width() const noexcept;
  std::int32_t dialogue_panel_height() const noexcept;
  bool dialogue_left_pane() const noexcept { return dialogue_left_pane_; }
  const char* dialogue_speaker() const noexcept;
  const char* dialogue_text() const noexcept;
  std::int32_t dialogue_text_visible_length() const noexcept;
  std::int32_t dialogue_text_paragraph_start() const noexcept;
  std::uint32_t dialogue_text_duration_ms() const noexcept;
  bool dialogue_text_complete() const noexcept;

  std::int32_t choice_count() const noexcept;
  const char* choice_text(std::int32_t index) const noexcept;
  std::int32_t choice_text_size(std::int32_t index) const noexcept;
  std::int32_t choice_hovered() const noexcept { return choice_hovered_; }
  std::int32_t choice_pressed() const noexcept { return choice_pressed_; }
  std::int32_t selected_choice() const noexcept { return selected_choice_; }
  std::int32_t choice_portrait() const noexcept { return choice_portrait_; }
  std::int32_t choice_reveal_stage() const noexcept {
    if (!choice_visible_) return 0;
    const auto elapsed = update_ms_ - choice_reveal_started_ms_;
    if (elapsed >= 15u * 50u) return 0;
    return 15 - static_cast<std::int32_t>(elapsed / 50u);
  }

 private:
  struct Parameter {
    std::uint16_t tag{0};
    std::uint32_t value{0};
    std::string bytes;
  };

  struct Instruction {
    std::uint32_t offset{0};
    std::uint16_t opcode{0};
    std::vector<Parameter> arguments;
    std::vector<std::uint16_t> required_flags;
    std::vector<std::uint16_t> forbidden_flags;
  };

  struct Node {
    bool conditional{false};
    Instruction instruction;
    Instruction condition;
    std::vector<Node> body;
  };

  struct SegmentBranch {
    std::vector<Instruction> predicates;
    std::vector<Node> body;
  };

  struct DialogueLine {
    std::string speaker;
    std::string text;
  };

  struct MotionState {
    bool active{false};
    bool map_effect{false};
    std::int32_t battle_slot{-1};
    std::uint16_t unit_id{0};
    std::uint16_t direction{0xffff};
    std::vector<std::uint8_t> path;
    std::size_t path_offset{0};
    std::uint32_t next_tick_ms{0};
    bool segment_active{false};
    std::int32_t segment_start_x{0};
    std::int32_t segment_start_y{0};
    std::int32_t segment_target_x{0};
    std::int32_t segment_target_y{0};
    std::int32_t segment_progress{0};
  };

  struct StoryPortraitMotionState {
    bool active{false};
    std::int32_t slot{-1};
    std::int32_t target_x{0};
    std::int32_t target_y{0};
    std::int32_t step_x{0};
    std::int32_t step_y{0};
    std::uint32_t next_tick_ms{0};
  };

  struct StoryPortraitDismissalState {
    bool active{false};
    std::int32_t slot{-1};
    std::uint16_t unit_id{0xffff};
    std::int32_t frame{0};
    std::uint32_t next_tick_ms{0};
  };

  struct BattleConditionState {
    bool active{false};
    std::int32_t phase{0};
    std::uint32_t next_tick_ms{0};
    std::int32_t font_size{32};
    std::int32_t next_y{0};
    std::size_t line_index{0};
    std::vector<std::string> lines;
    std::vector<StoryBattleConditionRowState> rows;
  };

  struct ScenarioSetupRecord {
    std::array<std::uint8_t, kScenarioRecordSize> bytes{};
  };

  // 0x41856A retains character record pointers, while 0x409500 writes only
  // the low 12-bit identity from each record's first word.
  struct PartyCandidate {
    std::uint16_t record_index{0};
    std::uint16_t identity{0};
  };

  struct ExecutionFrame {
    const std::vector<Node>* nodes{nullptr};
    std::size_t pc{0};
    bool has_previous_condition{false};
    bool previous_condition_matched{false};
  };

  class Cursor {
   public:
    Cursor(const std::vector<std::uint8_t>& data, std::size_t start, std::size_t end) noexcept;
    bool read_u16(std::uint16_t* value) noexcept;
    bool read_u32(std::uint32_t* value) noexcept;
    bool read_string(std::string* value) noexcept;
    bool read_parameter(std::uint16_t tag, Parameter* parameter) noexcept;
    std::size_t position() const noexcept { return position_; }
    std::size_t end() const noexcept { return end_; }
    void seek(std::size_t position) noexcept { position_ = position; }
    bool at_end() const noexcept { return position_ >= end_; }

   private:
    const std::vector<std::uint8_t>& data_;
    std::size_t position_{0};
    std::size_t end_{0};
  };

  bool decode(std::string* error) noexcept;
  void reset_execution(bool preserve_common_state) noexcept;
  bool parse_segment(std::uint32_t offset, std::uint32_t end,
                     std::vector<SegmentBranch>* branches, std::string* error) noexcept;
  bool parse_predicate_and_body(std::size_t start, std::size_t end, Node* body,
                                std::vector<Instruction>* predicates, std::string* error) noexcept;
  bool parse_node_list(std::size_t start, std::size_t end, std::vector<Node>* nodes,
                       std::string* error) noexcept;
  bool parse_instruction(Cursor* cursor, Instruction* instruction) noexcept;
  bool parse_parameter(Cursor* cursor, std::uint16_t tag, Parameter* parameter) noexcept;
  static const std::vector<std::uint16_t>* formats_for(std::uint16_t opcode) noexcept;

  void run_until_block() noexcept;
  void update_chapter_banner(std::uint32_t now_ms) noexcept;
  void update_battle_opening(std::uint32_t now_ms) noexcept;
  void update_script_actor_flash(std::uint32_t now_ms) noexcept;
  bool begin_script_actor_flash(std::uint16_t unit_id) noexcept;
  void update_script_battle_rectangle_flash(std::uint32_t now_ms) noexcept;
  void update_battle_notice(std::uint32_t now_ms) noexcept;
  void update_duel(std::uint32_t now_ms) noexcept;
  bool begin_duel(std::uint16_t first, std::uint16_t second) noexcept;
  void begin_script_battle_rectangle_flash(
      std::int32_t x0, std::int32_t y0,
      std::int32_t x1, std::int32_t y1) noexcept;
  bool presentation_overlay_active() const noexcept {
    return chapter_banner_active() || battle_opening_active() ||
           script_actor_flash_active_ || script_battle_rectangle_flash_active_ ||
           battle_notice_active_ || duel_.waiting || mcall_request_kind_ != 0;
  }
  bool branch_matches(const std::vector<Instruction>& predicates) noexcept;
  bool enter_conditional(const Node& node, ExecutionFrame* frame) noexcept;
  bool condition_true(const Instruction& condition) noexcept;
  const StoryBattleActorState* battle_actor_for_unit(
      std::uint16_t unit_id) const noexcept;
  bool battle_cell_matches_unit_selector(
      std::uint16_t selector, std::uint8_t x, std::uint8_t y) const noexcept;
  bool battle_rectangle_matches_unit_selector(
      std::uint16_t selector, std::uint8_t x0, std::uint8_t y0,
      std::uint8_t x1, std::uint8_t y1) const noexcept;
  bool scenario_unit_relation(std::uint16_t first, std::uint16_t second,
                              std::uint8_t mode) const noexcept;
  bool scenario_unit_value(std::uint16_t unit_value, std::uint16_t channel,
                           std::uint32_t* value) const noexcept;
  void execute_instruction(const Instruction& instruction) noexcept;
  std::uint32_t average_available_party_level() const noexcept;
  std::uint32_t item_resale_value(std::uint8_t item_id) const noexcept;
  void grant_consumable_item(std::uint8_t item_id) noexcept;
  void insert_inventory_item(std::uint8_t item_id, std::uint8_t quantity) noexcept;
  void mark_item_discovered(std::uint8_t item_id) noexcept;
  void apply_item_grant_61(const Instruction& instruction) noexcept;
  void apply_victory_reward(const Instruction& instruction) noexcept;
  void rebuild_battle_actors() noexcept;
  void reset_battle_interaction() noexcept;
  void initialize_battle_camera() noexcept;
  void update_battle_camera(std::uint8_t direction) noexcept;
  void update_battle_interaction() noexcept;
  void update_battle_ai() noexcept;
  void begin_enemy_turn(bool initial_pass = false) noexcept;
  void finish_enemy_turn() noexcept;
  void begin_friendly_turn() noexcept;
  void finish_friendly_turn() noexcept;
  void center_battle_camera_on_side_actor() noexcept;
  bool begin_battle_ai_actor(std::int32_t slot) noexcept;
  void finish_battle_ai_actor(std::int32_t acted_slot) noexcept;
  bool execute_segment_branch(std::int32_t segment,
                              std::int32_t branch) noexcept;
  void update_scenario_opening() noexcept;
  bool apply_scripted_actor_appearance(const Instruction& instruction) noexcept;
  void apply_scripted_actor_move_85(const Instruction& instruction) noexcept;
  bool apply_scripted_actor_move_50(const Instruction& instruction) noexcept;
  bool battle_slot_is_next_actionable(std::int32_t slot) const noexcept;
  bool has_live_player_actor() const noexcept;
  bool battle_attack_reaches(
      std::int32_t attacker_slot, std::int32_t attacker_x,
      std::int32_t attacker_y, std::int32_t target_slot) const noexcept;
  std::vector<std::uint8_t> battle_ai_action_order(bool friendly) const noexcept;
  void select_battle_actor(std::int32_t slot) noexcept;
  void begin_battle_movement(std::int32_t x, std::int32_t y) noexcept;
  void finish_battle_movement_step() noexcept;
  void rebuild_battle_attack_cells(std::int32_t slot) noexcept;
  bool battle_actor_can_attack(std::int32_t slot) const noexcept;
  bool battle_actor_can_use_strategy(std::int32_t slot) const noexcept;
  std::vector<std::uint8_t> available_battle_strategy_commands(
      std::int32_t slot) const noexcept;
  bool battle_actor_can_use_item(std::int32_t slot) const noexcept;
  void open_battle_item_menu() noexcept;
  void layout_battle_item_menu() noexcept;
  void close_battle_item_menu(bool restore_action_menu) noexcept;
  std::int32_t battle_item_menu_row_at(std::int32_t client_x,
                                       std::int32_t client_y) const noexcept;
  bool begin_battle_item_target(std::int32_t row) noexcept;
  void cancel_battle_item_target(bool restore_item_menu) noexcept;
  bool select_battle_item_target(std::int32_t x, std::int32_t y) noexcept;
  bool apply_battle_item(std::int32_t item_id,
                         std::int32_t target_slot) noexcept;
  void open_battle_strategy_menu() noexcept;
  void layout_battle_strategy_menu() noexcept;
  void close_battle_strategy_menu(bool restore_action_menu) noexcept;
  void open_battle_strategy_detail(std::int32_t client_x,
                                   std::int32_t client_y) noexcept;
  void close_battle_strategy_detail() noexcept;
  bool begin_battle_strategy_target(std::int32_t row) noexcept;
  void cancel_battle_strategy_target(bool restore_action_menu) noexcept;
  bool select_battle_strategy_target(std::int32_t x, std::int32_t y) noexcept;
  void update_battle_strategy_target_hover(std::int32_t client_x,
                                           std::int32_t client_y) noexcept;
  bool execute_battle_strategy_effect(std::int32_t owner_slot,
                                      std::int32_t target_slot,
                                      std::int32_t effect_id) noexcept;
  std::int32_t native_weather_selector_index(std::int32_t selector) const noexcept;
  std::int32_t native_weather_display_index() const noexcept;
  void apply_battle_weather_selection(std::uint8_t requested) noexcept;
  void update_battle_weather(std::uint32_t now_ms) noexcept;
  bool battle_effect_terrain_eligible(std::int32_t effect_id,
                                      std::int32_t target_slot) const noexcept;
  bool battle_effect_target_eligible(std::int32_t owner_slot,
                                     std::int32_t target_slot,
                                     std::int32_t effect_id) const noexcept;
  std::int32_t battle_effect_status_group(
      std::int32_t effect_id, std::int32_t target_slot) const noexcept;
  std::vector<std::int32_t> battle_effect_target_slots(
      std::int32_t owner_slot, std::int32_t target_slot,
      std::int32_t effect_id) const noexcept;
  std::uint32_t battle_effect_accuracy(std::int32_t owner_slot,
                                       std::int32_t target_slot,
                                       std::int32_t effect_id) noexcept;
  std::uint32_t battle_effect_magnitude(std::int32_t owner_slot,
                                        std::int32_t target_slot,
                                        std::int32_t effect_id) noexcept;
  std::uint32_t battle_effect_power(std::int32_t slot,
                                    std::int32_t attribute) const noexcept;
  std::uint32_t battle_equipment_attribute_total(
      std::int32_t slot, std::int32_t attribute) const noexcept;
  void write_battle_actor_hp(std::int32_t slot,
                             std::uint32_t value) noexcept;
  void write_battle_actor_mp(std::int32_t slot,
                             std::uint32_t value) noexcept;
  void prepare_battle_action_menu() noexcept;
  void cancel_battle_interaction() noexcept;
  void begin_battle_attack(std::int32_t target_slot) noexcept;
  void resolve_battle_attack() noexcept;
  void build_battle_attack_timeline() noexcept;
  void apply_battle_attack_frame() noexcept;
  void finish_battle_attack_presentation() noexcept;
  void complete_battle_attack() noexcept;
  bool battle_attack_shape_contains(std::int32_t attacker_slot,
                                    std::int32_t target_slot) const noexcept;
  bool begin_battle_counterattack() noexcept;
  std::uint32_t character_maximum_hp(
      const std::array<std::uint8_t, 0x48>& character) const noexcept;
  std::uint32_t character_maximum_mp(
      const std::array<std::uint8_t, 0x48>& character) const noexcept;
  std::uint32_t character_equipment_attribute(
      const std::array<std::uint8_t, 0x48>& character,
      std::uint8_t attribute) const noexcept;
  bool gain_character_unit_experience(
      std::array<std::uint8_t, 0x48>* character,
      std::uint32_t total_experience) noexcept;
  bool settle_battle_actor_stats(std::int32_t slot) noexcept;
  bool begin_battle_removal(std::int32_t slot, std::uint8_t parameter1 = 0,
                            std::uint8_t parameter2 = 0) noexcept;
  void build_battle_removal_timeline(std::uint8_t mode) noexcept;
  void apply_battle_removal_frame() noexcept;
  std::vector<StoryBattleCameraStep> battle_camera_path(
      std::int32_t target_x, std::int32_t target_y, bool center) const noexcept;
  void begin_battle_removal_camera(std::int32_t slot, std::uint8_t mode) noexcept;
  void begin_battle_removal_animation() noexcept;
  void advance_battle_removal_camera() noexcept;
  void finish_battle_removal() noexcept;
  bool start_next_battle_strategy_removal() noexcept;
  void retire_battle_actor(std::int32_t slot) noexcept;
  void finish_battle_action(std::int32_t acted_slot) noexcept;
  bool execute_scenario_battle_outcome() noexcept;
  bool s00_battle_outcome(std::int32_t* branch) const noexcept;
  bool scenario_battle_outcome(std::int32_t* branch,
                               bool* victory) noexcept;
  void refresh_enemy_battle_condition() noexcept;
  void refresh_friendly_battle_condition() noexcept;
  std::int32_t battle_actor_group_count(std::uint8_t group) const noexcept;
  std::int32_t battle_actor_group_count_in_region(
      std::uint8_t group, std::uint8_t x0, std::uint8_t y0,
      std::uint8_t x1, std::uint8_t y1) const noexcept;
  void heal_all_script_actors() noexcept;
  std::uint32_t battle_random_draw() noexcept;
  bool battle_random_chance(std::uint32_t percent) noexcept;
  std::uint32_t battle_attack_chance(std::int32_t attacker_slot,
                                     std::int32_t target_slot) const noexcept;
  std::uint32_t battle_attack_repeat_chance(
      std::int32_t attacker_slot, std::int32_t target_slot) const noexcept;
  std::uint32_t battle_attack_damage_value(
      std::int32_t attacker_slot, std::int32_t target_slot) const noexcept;
  std::uint32_t battle_attack_modifier(std::int32_t slot,
                                       std::uint8_t category) const noexcept;
  std::uint8_t battle_movement_budget(std::int32_t slot) const noexcept;
  std::uint8_t battle_terrain_cost(std::int32_t slot,
                                   std::uint8_t terrain) const noexcept;
  bool battle_actor_has_equipment_category(std::int32_t slot,
                                           std::uint8_t category) const noexcept;
  std::uint16_t resolve_current_battle_unit(std::uint16_t unit_id) noexcept;
  void refresh_battle_actor_character(std::uint16_t unit_id) noexcept;
  void apply_character_byte_53(std::uint16_t unit_id,
                               std::uint8_t value) noexcept;
  void apply_character_stat_56(std::uint16_t unit_id,
                               std::uint8_t attribute,
                               std::uint8_t operation,
                               std::uint32_t value) noexcept;
  void apply_character_class_82(std::uint16_t unit_id,
                                std::uint8_t class_id) noexcept;
  void apply_character_equipment_62(std::uint16_t unit_id,
                                    std::uint8_t slot,
                                    std::uint32_t input_item,
                                    std::uint8_t stored_level) noexcept;
  void apply_character_roster_59(std::uint16_t unit_id,
                                 std::uint16_t mode,
                                 std::uint16_t level) noexcept;
  void apply_level_growth_57(std::uint16_t unit_id,
                             std::uint8_t levels) noexcept;
  void apply_class_level(std::array<std::uint8_t, 0x48>* character,
                         std::uint16_t unit_id, std::uint8_t class_value,
                         std::uint8_t level) noexcept;
  std::uint16_t resource_for_battle_actor(
      const std::array<std::uint8_t, 0x48>& character,
      std::uint8_t render_mode) const noexcept;
  void reset_scenario_setup() noexcept;
  void apply_party_setup_6(const Instruction& instruction) noexcept;
  void apply_pre_battle_setup(const Instruction& instruction) noexcept;
  void apply_scenario_records_70(const Instruction& instruction) noexcept;
  void apply_scenario_records_71(const Instruction& instruction) noexcept;
  void apply_actor_setup_72(const Instruction& instruction) noexcept;
  void apply_scenario_presentation_78(
      const Instruction& instruction) noexcept;
  void apply_terrain_33(const Instruction& instruction) noexcept;
  void apply_terrain_88(const Instruction& instruction) noexcept;
  void set_battle_terrain_overlay(
      std::uint8_t x, std::uint8_t y, std::uint8_t token,
      std::uint8_t replacement, bool center, bool quiet) noexcept;
  void restore_battle_terrain_overlay(
      std::uint8_t x, std::uint8_t y, std::uint8_t token,
      bool center) noexcept;
  bool link_scenario_unit_presentation(
      std::uint16_t unit_id, std::uint8_t mode, std::uint16_t parameter3,
      std::uint8_t parameter4, std::uint8_t parameter5) noexcept;
  void apply_party_selection_74(const Instruction& instruction) noexcept;
  bool begin_party_selection(
      const std::array<std::uint16_t, 5>& forced,
      const std::array<std::uint16_t, 5>& excluded) noexcept;
  bool commit_party_selection(
      const std::array<std::uint32_t, kPartyIdentityCapacity>& identities) noexcept;
  std::int32_t party_candidate_visible_slot(std::int32_t candidate) const noexcept;
  std::int32_t party_selected_candidate_slot(std::int32_t candidate) const noexcept;
  void clear_party_selection_ui() noexcept;
  void apply_map_object_75(const Instruction& instruction) noexcept;
  bool spawn_story_map_effect(std::uint16_t unit, std::uint16_t x,
                              std::uint16_t y, std::uint8_t facing,
                              std::uint8_t subtype) noexcept;
  bool clear_story_map_effect(std::uint16_t identity) noexcept;
  std::int32_t find_battle_actor_slot_by_unit_id(
      std::uint16_t unit_id) const noexcept;
  bool queue_scripted_retirement(std::int32_t slot, std::uint8_t parameter1,
                                 std::uint8_t parameter2) noexcept;
  bool start_next_scripted_retirement() noexcept;
  void execute_scripted_retirement(const StoryRetirementState& command) noexcept;
  void apply_map_scene_48(const Instruction& instruction) noexcept;
  void apply_effect_77(const Instruction& instruction) noexcept;
  void apply_effect_49(const Instruction& instruction) noexcept;
  void apply_actor_action_80(const Instruction& instruction) noexcept;
  void apply_retirement_83(const Instruction& instruction) noexcept;
  void apply_orientation_79(const Instruction& instruction) noexcept;
  static std::uint32_t read_setup_u32(
      const ScenarioSetupRecord& record, std::size_t offset) noexcept;
  static void write_setup_u16(ScenarioSetupRecord* record, std::size_t offset,
                              std::uint16_t value) noexcept;
  static void write_setup_u32(ScenarioSetupRecord* record, std::size_t offset,
                              std::uint32_t value) noexcept;
  void spawn_actor(std::uint16_t unit_id, std::int32_t x, std::int32_t y,
                   std::uint16_t direction) noexcept;
  void move_actor(std::uint16_t unit_id, std::int32_t x, std::int32_t y,
                  std::uint16_t direction) noexcept;
  void begin_actor_motion(std::uint16_t unit_id, std::int32_t x, std::int32_t y,
                          std::uint16_t direction) noexcept;
  bool begin_story_map_effect_motion(std::uint16_t identity,
                                     std::int32_t x, std::int32_t y,
                                     std::uint16_t direction) noexcept;
  std::uint16_t story_map_occupancy_word(std::int32_t x, std::int32_t y,
                                         std::int32_t layer) const noexcept;
  bool adjust_story_effect_position(std::int32_t* x, std::int32_t* y,
                                    std::uint16_t width,
                                    std::uint16_t height,
                                    std::uint8_t direction) const noexcept;
  bool story_effect_footprint_clear(std::int32_t x, std::int32_t y,
                                    std::uint16_t width,
                                    std::uint16_t height) const noexcept;
  bool story_effect_cell_reachable(
      std::int32_t x, std::int32_t y, std::uint16_t width,
      std::uint16_t height, std::uint16_t check_effects) const noexcept;
  std::uint8_t select_story_effect_direction(
      std::int32_t x, std::int32_t y, std::uint16_t width,
      std::uint16_t height, std::uint16_t heading,
      const std::vector<std::uint16_t>& distances) const noexcept;
  bool build_story_effect_path(
      std::uint16_t identity, std::int32_t target_x,
      std::int32_t target_y, std::uint8_t trailing,
      std::vector<std::uint8_t>* path) noexcept;
  void advance_motion_tick() noexcept;
  bool advance_story_map_effect_motion_tick(std::uint32_t now_ms) noexcept;
  bool has_story_map_effect_motion() const noexcept;
  void create_story_portrait_actor(std::uint16_t unit_id, std::int32_t x,
                                   std::int32_t y) noexcept;
  void move_story_portrait_actor(std::uint16_t unit_id, std::int32_t x,
                                 std::int32_t y) noexcept;
  void advance_story_portrait_motion_tick() noexcept;
  void begin_story_portrait_dismissal(std::uint16_t unit_id) noexcept;
  void advance_story_portrait_dismissal_tick() noexcept;
  std::int32_t find_story_portrait_actor_slot(
      std::uint16_t unit_id) const noexcept;
  void apply_story_text_44(const Instruction& instruction) noexcept;
  void finish_story_text_wait() noexcept;
  void begin_story_palette_fade(bool fade_in) noexcept;
  void update_story_palette_fade(std::uint32_t now_ms) noexcept;
  void begin_battle_condition_26(const Instruction& instruction) noexcept;
  void start_battle_condition_presentation(bool resume_script) noexcept;
  void advance_battle_condition_tick() noexcept;
  void finish_battle_condition() noexcept;
  void begin_dialogue(const std::string& raw,
                      std::int32_t speaker_override = -1) noexcept;
  void begin_battle_message(const std::string& raw,
                            std::uint16_t first_unit,
                            std::uint16_t second_unit) noexcept;
  void begin_choice(const Instruction& instruction) noexcept;
  void commit_choice(std::int32_t index) noexcept;
  void select_dialogue_line(std::size_t index) noexcept;
  void select_dialogue_line(std::size_t index,
                            std::uint32_t started_ms) noexcept;
  void advance_dialogue_page(std::uint32_t started_ms) noexcept;
  void update_dialogue_text(std::uint32_t now_ms) noexcept;
  static void project_actor(StoryActorState* actor) noexcept;
  static void project_story_map_effect(StoryMapEffectState* effect) noexcept;
  static std::uint16_t resource_for_unit(std::uint16_t unit_id) noexcept;
  std::uint16_t unit_for_speaker(const std::string& speaker) noexcept;
  static std::uint16_t resolve_portrait_for_record(
      std::uint16_t identity, std::uint32_t stored_portrait,
      std::int32_t chapter_phase, std::uint8_t flags) noexcept;
  std::uint16_t portrait_for_unit(std::uint16_t unit_id) const noexcept;
  static std::uint32_t argument_word(const Instruction& instruction, std::uint16_t tag,
                                     std::size_t occurrence = 0) noexcept;
  static const std::string* argument_string(const Instruction& instruction) noexcept;

  std::vector<std::uint8_t> raw_;
  std::vector<Node> entry_body_;
  std::vector<std::vector<SegmentBranch>> segments_;
  bool loaded_{false};
  bool continuation_start_{false};
  bool direct_scenario_party_seeded_{false};
  bool started_{false};
  bool complete_{false};
  std::int32_t script_status_{0};
  std::int32_t battle_session_transition_serial_{0};
  std::int32_t ui_media_mode_{-1};
  std::int32_t chapter_banner_phase_{-1};
  std::int32_t chapter_banner_style_{0};
  std::uint32_t chapter_banner_deadline_ms_{0};
  std::string chapter_banner_text_;
  std::int32_t chapter_phase_{0};
  static constexpr std::uint32_t kBattleOpeningDurationMs = 20u * 50u;
  bool battle_opening_active_{false};
  std::uint32_t battle_opening_started_ms_{0};
  static constexpr std::uint32_t kScriptActorFlashHalfMs = 10u * 50u;
  static constexpr std::uint32_t kScriptActorFlashDurationMs =
      6u * kScriptActorFlashHalfMs;
  static constexpr std::uint32_t kScriptBattleRectangleFlashDurationMs =
      6u * kScriptActorFlashHalfMs;
  bool script_actor_flash_active_{false};
  std::int32_t script_actor_flash_slot_{-1};
  std::uint32_t script_actor_flash_started_ms_{0};
  bool script_battle_rectangle_flash_active_{false};
  std::int32_t script_battle_rectangle_x0_{-1};
  std::int32_t script_battle_rectangle_y0_{-1};
  std::int32_t script_battle_rectangle_x1_{-1};
  std::int32_t script_battle_rectangle_y1_{-1};
  std::uint32_t script_battle_rectangle_started_ms_{0};
  std::int32_t battle_outcome_{0};
  bool battle_outcome_resolved_{false};
  std::int32_t last_executed_opcode_{-1};
  std::array<std::int32_t, 16> recent_opcodes_{};
  std::int32_t recent_opcode_count_{0};
  std::vector<StoryAudioEvent> audio_events_;
  std::size_t audio_event_index_{0};
  std::uint8_t battle_state_byte_{0};
  bool battle_outcome_enemy_active_{false};
  std::uint16_t battle_outcome_enemy_unit_{0xffff};
  bool battle_outcome_friendly_active_{true};
  std::uint16_t battle_outcome_friendly_unit_{0};
  bool scene_ready_{false};
  bool dialogue_visible_{false};
  std::uint32_t dialogue_serial_{0};
  bool dialogue_character_active_{false};
  bool dialogue_battle_text_{false};
  std::uint16_t dialogue_character_unit_{0xffff};
  bool dialogue_left_pane_{false};
  std::size_t dialogue_text_page_start_{0};
  std::uint32_t dialogue_text_started_ms_{0};
  std::uint32_t dialogue_text_complete_ms_{0};
  std::uint32_t dialogue_text_ticks_{0};
  std::uint8_t dialogue_text_speed_{0};
  bool dialogue_text_paced_{false};
  bool dialogue_text_skipped_{false};
  bool keep_dialogue_open_{true};
  std::int32_t message_speed_{1};
  std::int32_t movement_speed_{1};
  std::int32_t unsupported_opcode_{-1};
  std::int32_t scene_mode_{0};
  std::int32_t map_resource_{0};
  std::int32_t palette_resource_{0};
  bool palette_fade_active_{false};
  bool palette_fade_in_{false};
  std::int32_t palette_brightness_{100};
  bool story_tick_wait_active_{false};
  std::int32_t pmap_resource_{0};
  std::int32_t gauge_{50};
  std::uint32_t update_ms_{0};
  std::array<std::uint32_t, 512> flags_{};
  std::vector<ExecutionFrame> execution_frames_;
  MotionState motion_;
  StoryPortraitMotionState story_portrait_motion_;
  StoryPortraitDismissalState story_portrait_dismissal_;
  const Node* choice_node_{nullptr};
  std::vector<std::string> choice_options_;
  std::int32_t choice_hovered_{-1};
  std::int32_t choice_pressed_{-1};
  std::int32_t choice_pending_{-1};
  std::int32_t selected_choice_{-1};
  std::int32_t choice_portrait_{0};
  std::uint32_t choice_reveal_started_ms_{0};
  std::uint32_t choice_ready_ms_{0};
  bool choice_visible_{false};
  std::array<StoryActorState, kMaxActors> actors_{};
  std::array<StoryPortraitActorState, kMaxStoryPortraitActors>
      story_portrait_actors_{};
  std::array<StoryMapEffectState, kMaxStoryMapEffects> story_map_effects_{};
  std::int32_t story_map_effect_path_status_{-1};
  std::uint16_t story_effect_wait_identity_{0xffff};
  bool story_effect_wait_all_{false};
  std::uint16_t following_opcode_{0};
  std::vector<StoryTextRowState> story_text_rows_;
  std::int32_t story_text_x_{8};
  std::int32_t story_text_y_{0x170};
  bool story_text_wait_active_{false};
  std::uint32_t story_text_wait_deadline_ms_{0};
  static constexpr std::uint32_t kBattleNoticeDurationMs = 10u * 50u;
  bool battle_notice_active_{false};
  std::uint32_t battle_notice_started_ms_{0};
  std::string battle_notice_text_;
  StoryDuelState duel_;
  BattleConditionState battle_condition_;
  bool battle_condition_resume_script_{true};
  std::uint8_t battle_turn_limit_{0};
  std::array<StoryBattleActorState, kBattleActorCount> battle_actors_{};
  std::array<std::array<std::uint8_t, 0x48>, 0x200> characters_{};
  std::array<std::array<std::uint8_t, 0x48>, 0x200> character_sources_{};
  std::array<std::array<std::uint8_t, 0x1b>, 0x35> class_growth_{};
  std::array<std::array<std::uint8_t, 8>, 0x68> equipment_items_{};
  std::array<std::array<std::uint8_t, kItemDefinitionSize>,
             kItemDefinitionCount>
      item_definitions_{};
  bool item_definitions_loaded_{false};
  std::array<StoryInventoryItemState, kInventoryItemCount> inventory_items_{};
  std::array<std::uint8_t, kConsumableStockCount> consumable_stock_{};
  std::array<std::uint8_t, kItemDiscoveryCount> item_discovered_{};
  std::uint32_t money_{0};
  std::int32_t victory_reward_serial_{0};
  std::uint32_t victory_reward_money_{0};
  std::array<std::uint8_t, 3> victory_reward_item_ids_{{0xff, 0xff, 0xff}};
  bool victory_reward_allow_drops_{false};
  bool victory_reward_visible_{false};
  std::uint32_t victory_reward_started_ms_{0};
  std::uint32_t victory_reward_duration_ms_{0};
  std::array<std::uint8_t, 0x35> class_movement_{};
  std::array<std::array<std::uint8_t, 30>, 27> terrain_movement_{};
  std::array<std::array<std::uint8_t, 30>, 27> terrain_adaptation_{};
  std::array<std::uint8_t, 0x35> class_attack_ranges_{};
  std::array<std::uint8_t, 0x35> default_class_attack_ranges_{};
  std::array<std::array<std::uint8_t, 70>, 68>
      effect_learning_{};
  bool effect_learning_loaded_{false};
  std::array<bool, 68> battle_effect_definition_loaded_{};
  std::array<std::uint8_t, 68> battle_effect_relations_{};
  std::array<std::uint8_t, 68> battle_effect_costs_{};
  std::array<std::uint8_t, 68> battle_effect_target_shapes_{};
  std::array<std::uint8_t, 68> battle_effect_effect_shapes_{};
  std::array<std::vector<std::array<std::int8_t, 2>>, 16> target_shapes_{};
  std::array<bool, 16> target_shape_full_{};
  std::vector<std::uint8_t> battle_occupancy_;
  std::vector<std::uint8_t> battle_terrain_;
  std::vector<std::uint8_t> pmap_;
  std::uint16_t pmap_width_{0};
  std::uint16_t pmap_height_{0};
  std::uint16_t pmap_layer_count_{0};
  std::array<StoryTerrainOverlayState, 0xfa> battle_terrain_overlays_{};
  std::vector<std::uint8_t> battle_move_cells_;
  std::vector<std::uint8_t> battle_move_costs_;
  std::vector<std::uint8_t> battle_attack_cells_;
  std::vector<std::uint8_t> battle_path_;
  std::size_t battle_path_offset_{0};
  std::size_t battle_step_frame_{0};
  std::int32_t battle_hover_x_{-1};
  std::int32_t battle_hover_y_{-1};
  std::int32_t battle_hover_slot_{-1};
  std::int32_t cursor_mode_{0x0c};
  std::int32_t battle_selected_slot_{-1};
  std::uint8_t battle_selection_rotation_{0};
  std::int32_t battle_phase_{0};
  bool battle_ai_active_{false};
  bool battle_ai_friendly_{false};
  bool battle_ai_initial_pass_{false};
  std::int32_t battle_ai_slot_{-1};
  std::int32_t battle_ai_target_slot_{-1};
  std::int32_t battle_ai_target_x_{-1};
  std::int32_t battle_ai_target_y_{-1};
  std::vector<std::uint8_t> battle_ai_order_;
  std::size_t battle_ai_order_offset_{0};
  std::int32_t battle_round_{1};
  bool scenario_opening_active_{false};
  std::int32_t scenario_opening_stage_{0};
  std::int32_t battle_camera_x_{0};
  std::int32_t battle_camera_y_{0};
  std::vector<StoryBattleCameraStep> battle_camera_steps_;
  std::size_t battle_camera_step_offset_{0};
  bool battle_camera_motion_active_{false};
  std::int32_t battle_origin_x_{0};
  std::int32_t battle_origin_y_{0};
  std::uint8_t battle_origin_direction_{2};
  std::uint8_t battle_attack_defender_direction_{2};
  std::int32_t battle_destination_x_{0};
  std::int32_t battle_destination_y_{0};
  std::int32_t battle_actor_draw_x_{0};
  std::int32_t battle_actor_draw_y_{0};
  std::int32_t battle_actor_frame_{0};
  bool battle_action_menu_visible_{false};
  std::int32_t battle_action_menu_x_{0};
  std::int32_t battle_action_menu_y_{0};
  std::int32_t battle_action_menu_hovered_{-1};
  std::int32_t battle_action_menu_pressed_{-1};
  bool battle_strategy_menu_visible_{false};
  std::vector<std::uint8_t> battle_strategy_menu_commands_;
  std::int32_t battle_strategy_menu_selected_row_{-1};
  std::int32_t battle_strategy_menu_hovered_row_{-1};
  std::int32_t battle_strategy_menu_pressed_row_{-1};
  std::int32_t battle_strategy_menu_scroll_row_{0};
  bool battle_strategy_menu_cancel_hovered_{false};
  bool battle_strategy_menu_cancel_pressed_{false};
  std::int32_t battle_strategy_menu_x_{0};
  std::int32_t battle_strategy_menu_y_{0};
  std::int32_t battle_strategy_menu_width_{248};
  std::int32_t battle_strategy_menu_height_{293};
  std::int32_t battle_strategy_menu_list_x_{2};
  std::int32_t battle_strategy_menu_list_y_{20};
  std::int32_t battle_strategy_menu_list_width_{239};
  std::int32_t battle_strategy_menu_list_height_{240};
  std::int32_t battle_strategy_menu_cancel_x_{165};
  std::int32_t battle_strategy_menu_cancel_y_{264};
  bool battle_item_menu_visible_{false};
  std::vector<std::uint8_t> battle_item_menu_items_;
  std::int32_t battle_item_menu_selected_row_{-1};
  std::int32_t battle_item_menu_hovered_row_{-1};
  std::int32_t battle_item_menu_pressed_row_{-1};
  std::int32_t battle_item_menu_scroll_row_{0};
  bool battle_item_menu_cancel_hovered_{false};
  bool battle_item_menu_cancel_pressed_{false};
  std::int32_t battle_item_menu_x_{0};
  std::int32_t battle_item_menu_y_{0};
  bool battle_item_menu_target_active_{false};
  std::int32_t battle_item_menu_selected_item_{-1};
  std::vector<std::uint8_t> battle_item_menu_target_cells_;
  std::int32_t battle_item_menu_invalid_serial_{0};
  std::int32_t battle_item_menu_result_serial_{0};
  std::int32_t battle_item_menu_result_target_{-1};
  std::int32_t battle_item_menu_result_hp_delta_{0};
  std::int32_t battle_item_menu_result_mp_delta_{0};
  bool battle_strategy_detail_visible_{false};
  std::int32_t battle_strategy_detail_effect_id_{-1};
  bool battle_strategy_detail_confirm_hovered_{false};
  bool battle_strategy_detail_confirm_pressed_{false};
  std::int32_t battle_strategy_detail_x_{0};
  std::int32_t battle_strategy_detail_y_{0};
  bool battle_strategy_target_active_{false};
  std::int32_t battle_strategy_target_effect_id_{-1};
  std::int32_t battle_strategy_target_relation_{0};
  std::int32_t battle_strategy_target_shape_{0};
  std::vector<std::uint8_t> battle_strategy_target_cells_;
  std::int32_t battle_strategy_invalid_serial_{0};
  std::int32_t battle_strategy_invalid_sound_id_{-1};
  std::int32_t battle_strategy_invalid_reason_{0};
  std::int32_t battle_strategy_result_serial_{0};
  std::vector<std::int32_t> battle_strategy_result_slots_;
  std::vector<std::int32_t> battle_strategy_result_hp_deltas_;
  std::vector<std::int32_t> battle_strategy_result_mp_deltas_;
  std::int32_t battle_weather_effect_serial_{0};
  std::int32_t battle_weather_transition_serial_{0};
  std::int32_t battle_weather_transition_entry_{-1};
  std::int32_t battle_weather_frame_{0};
  bool battle_weather_animation_active_{false};
  std::uint32_t battle_weather_next_tick_ms_{0};
  std::int32_t pointer_x_{0};
  std::int32_t pointer_y_{0};
  std::int32_t pointer_screen_x_{-1};
  std::int32_t pointer_screen_y_{-1};
  std::int32_t screen_width_{0};
  std::int32_t screen_height_{0};
  std::int32_t screen_client_origin_x_{0};
  std::int32_t screen_client_origin_y_{0};
  std::uint32_t battle_next_tick_ms_{0};
  std::int32_t battle_attack_root_slot_{-1};
  std::int32_t battle_attack_attacker_slot_{-1};
  std::int32_t battle_attack_target_slot_{-1};
  std::uint32_t battle_attack_damage_{0};
  std::uint32_t battle_attack_mp_damage_{0};
  bool battle_attack_critical_{false};
  std::uint8_t battle_attack_iteration_{0};
  std::uint8_t battle_attack_counter_depth_{0};
  bool battle_attack_result_visible_{false};
  std::uint32_t battle_attack_result_ms_{0};
  std::uint32_t battle_attack_result_hold_ms_{0};
  std::vector<StoryBattleAttackPresentationFrame> battle_attack_frames_;
  std::size_t battle_attack_frame_offset_{0};
  std::int32_t battle_attack_sound_serial_{0};
  std::int32_t battle_attack_sound_id_{-1};
  std::int32_t battle_terrain_sound_serial_{0};
  std::int32_t battle_terrain_sound_id_{-1};
  std::int32_t battle_stat_settlement_serial_{0};
  std::int32_t battle_stat_settlement_slot_{-1};
  std::int32_t battle_stat_settlement_hp_gain_{0};
  std::int32_t battle_stat_settlement_mp_gain_{0};
  std::int32_t battle_stat_settlement_unit_experience_{0};
  std::int32_t battle_stat_settlement_equipment0_experience_{0};
  std::int32_t battle_stat_settlement_equipment1_experience_{0};
  std::int32_t battle_stat_settlement_hp_before_{0};
  std::int32_t battle_stat_settlement_mp_before_{0};
  std::int32_t battle_stat_settlement_level_before_{0};
  std::int32_t battle_stat_settlement_max_hp_before_{0};
  std::int32_t battle_stat_settlement_max_mp_before_{0};
  std::int32_t battle_stat_settlement_unit_experience_before_{0};
  std::int32_t battle_stat_settlement_equipment0_experience_before_{0};
  std::int32_t battle_stat_settlement_equipment1_experience_before_{0};
  std::int32_t mcall_request_serial_{0};
  std::int32_t mcall_request_kind_{0};
  std::int32_t mcall_request_index_{-1};
  std::int32_t mcall_request_x_{0};
  std::int32_t mcall_request_y_{0};
  bool mcall_request_focus_{false};
  std::int32_t mcall_prepared_index_{-1};
  std::int32_t battle_removal_slot_{-1};
  std::int32_t battle_removal_mode_{0};
  std::vector<StoryBattleRemovalFrame> battle_removal_frames_;
  std::size_t battle_removal_frame_offset_{0};
  std::int32_t battle_removal_sound_serial_{0};
  std::int32_t battle_removal_sound_id_{-1};
  std::vector<std::int32_t> battle_strategy_removal_slots_;
  std::size_t battle_strategy_removal_index_{0};
  std::int32_t battle_strategy_removal_acted_slot_{-1};
  std::uint32_t battle_attack_rng_state_{0};
  std::uint16_t battle_width_{0};
  std::uint16_t battle_height_{0};
  std::int32_t client_width_{kClientWidth};
  std::int32_t client_height_{kClientHeight};
  std::int32_t battle_view_width_{kClientWidth - kBattleViewportRightInset};
  std::int32_t battle_view_height_{kClientHeight - kBattleViewportTop};
  bool battle_data_loaded_{false};
  std::vector<std::uint8_t> combat_data_;
  bool combat_data_loaded_{false};
  std::int32_t combat_scenario_{-1};
  std::array<ScenarioSetupRecord, kScenarioRecordCount> scenario_records_{};
  std::array<std::uint32_t, kPartyIdentityCapacity> party_identities_{};
  std::array<std::uint32_t, 5> forced_party_identities_{};
  std::array<std::uint32_t, 5> excluded_party_identities_{};
  std::vector<PartyCandidate> party_candidates_;
  std::array<std::uint16_t, kPartyVisibleCandidateCount>
      party_visible_candidate_indexes_{};
  std::array<std::uint16_t, kPartySelectedCandidateCount>
      party_selected_candidate_indexes_{};
  std::vector<std::uint8_t> party_candidate_states_;
  std::int32_t party_selection_hovered_{-1};
  std::int32_t party_selection_pressed_{-1};
  std::int32_t party_selection_sort_selector_{1};
  std::int32_t party_selection_sort_secondary_{2};
  std::int32_t party_selection_sort_row_{-1};
  bool party_selection_sort_captured_{false};
  std::int32_t party_selection_sound_serial_{0};
  std::int32_t party_selection_sound_id_{-1};
  std::int32_t party_selection_required_{0};
  std::int32_t party_selection_limit_{1};
  std::int32_t party_selected_count_{0};
  std::uint8_t party_setup_limit_{1};
  std::int32_t party_setup_mode_{0};
  std::array<std::uint8_t, 0x1a0> setup_globals_{};
  std::array<std::uint8_t, 2> pre_battle_setup_{};
  std::array<std::uint8_t, 0x3d0f> scenario_config_{};
  std::uint32_t scenario_runtime_option_203c_{0};
  std::array<std::uint8_t, 0x6c> svcmn_e5s_{};
  std::uint16_t story_common_word_{0};
  std::uint32_t interpreter_row1_{0xffffffffu};
  bool story_event_latch_{false};
  std::uint8_t story_portrait_flags_{0};
  bool story_header_title_set_{false};
  std::string story_header_title_;
  bool story_header_location_set_{false};
  std::string story_header_location_;
  std::int32_t average_party_level_{1};
  std::uint8_t scenario_level_byte_{0};
  bool party_selection_pending_{false};
  std::vector<StoryEffectState> effects_;
  std::vector<StoryActionState> actions_;
  std::vector<StoryRetirementState> retirements_;
  struct PendingScriptedRetirement {
    std::int32_t slot{-1};
    std::uint8_t parameter1{0};
    std::uint8_t parameter2{0};
  };
  std::vector<PendingScriptedRetirement> pending_scripted_retirements_;
  std::size_t pending_scripted_retirement_index_{0};
  bool battle_removal_scripted_{false};
  std::int32_t battle_phase_before_scripted_removal_{0};
  std::vector<StoryOrientationState> orientations_;
  std::string scenario_text_;
  std::vector<DialogueLine> dialogue_lines_;
  std::size_t dialogue_index_{0};
  std::int32_t dialogue_portrait_{0};
  std::uint16_t dialogue_last_speaker_unit_{0xffff};
  std::int32_t dialogue_speaker_override_{-1};
  std::string display_speaker_;
};

}  // namespace caocao::game
