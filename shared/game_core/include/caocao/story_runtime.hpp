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

struct StoryActionState {
  std::uint16_t unit_id{0xffff};
  std::uint8_t action{0};
  bool wait_before{false};
  bool wait_after{false};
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
  std::uint16_t resource{0};
  std::array<std::uint8_t, 3> equipment{{0xff, 0xff, 0xff}};
  std::array<std::uint8_t, 0x24> bytes{};
};

// R_00 is a native EEX program. The decoder below is a bounded, lossless port
// of the recovered cursor and format tables (docs/reverse-engineering/
// tool-sources/export_eex_bodies.py and export_eex_predicates.py). The runtime
// owns command selection and scene state; the browser host only supplies
// resource bytes and paints the resulting indexed surfaces.
class StoryRuntime {
 public:
  static constexpr std::int32_t kMaxActors = 16;
  static constexpr std::size_t kScenarioRecordCount = 0x73;
  static constexpr std::size_t kScenarioRecordSize = 0x40;
  static constexpr std::size_t kBattleActorCount = 0x73;
  static constexpr std::size_t kPartyIdentityCapacity = 16;
  static constexpr std::int32_t kClassCount = 0x35;
  static constexpr std::int32_t kClientWidth = 640;
  static constexpr std::int32_t kClientHeight = 440;

  bool load(const std::uint8_t* data, std::size_t size, std::string* error = nullptr);
  bool load_battle_data(const std::uint8_t* data, std::size_t size,
                        std::string* error = nullptr);
  bool load_effect_learning(const std::uint8_t* data, std::size_t size) noexcept;
  void set_battle_map(std::uint16_t width, std::uint16_t height) noexcept;
  bool load_battle_terrain(const std::uint8_t* data, std::size_t size,
                           std::uint16_t width, std::uint16_t height) noexcept;
  bool load_continuation(const std::uint8_t* data, std::size_t size,
                         std::string* error = nullptr);
  // Native save restore boundaries. The host owns partition framing and calls
  // these methods with the exact 0x48/0x24/0x40 record tables recovered from
  // 0x409188, 0x44F6E6 and 0x417A54.
  bool import_native_save_characters(const std::uint8_t* data,
                                     std::size_t size) noexcept;
  bool import_native_save_battle(const std::uint8_t* actors,
                                 std::size_t actor_size,
                                 const std::uint8_t* occupancy,
                                 std::size_t occupancy_size) noexcept;
  bool import_native_save_scenario_records(const std::uint8_t* data,
                                           std::size_t size) noexcept;
  bool import_native_save_script_flags(const std::uint8_t* data,
                                       std::size_t size) noexcept;
  const std::uint8_t* character_bytes(std::int32_t index) const noexcept;
  const std::uint8_t* battle_actor_bytes(std::int32_t slot) const noexcept;
  const std::uint8_t* battle_occupancy_bytes() const noexcept;
  const std::uint8_t* scenario_record_bytes(std::int32_t index) const noexcept;
  std::uint32_t script_flag(std::int32_t index) const noexcept;
  std::int32_t save_level() const noexcept {
    return static_cast<std::int32_t>(average_party_level_);
  }
  std::int32_t save_map_id() const noexcept {
    return battle_width_ != 0 ? map_resource_ : 0;
  }
  void reset() noexcept;
  void start() noexcept;
  void update(std::uint32_t now_ms) noexcept;
  void advance_dialogue() noexcept;
  void set_pointer(std::int32_t client_x, std::int32_t client_y) noexcept;
  void pointer_down() noexcept;
  void pointer_up() noexcept;
  void pointer_secondary() noexcept;

  bool loaded() const noexcept { return loaded_; }
  bool started() const noexcept { return started_; }
  bool scene_ready() const noexcept { return scene_ready_; }
  bool dialogue_visible() const noexcept { return dialogue_visible_; }
  bool choice_visible() const noexcept { return choice_visible_; }
  bool complete() const noexcept { return complete_; }
  std::int32_t unsupported_opcode() const noexcept { return unsupported_opcode_; }

  std::int32_t map_resource() const noexcept { return map_resource_; }
  std::int32_t palette_resource() const noexcept { return palette_resource_; }
  std::int32_t pmap_resource() const noexcept { return pmap_resource_; }
  std::int32_t scene_mode() const noexcept { return scene_mode_; }
  std::int32_t gauge() const noexcept { return gauge_; }

  std::int32_t actor_count() const noexcept;
  const StoryActorState& actor(std::int32_t index) const noexcept;
  const StoryBattleActorState& battle_actor(std::int32_t slot) const noexcept;
  std::uint8_t battle_occupancy(std::int32_t index) const noexcept;
  std::int32_t battle_width() const noexcept { return battle_width_; }
  std::int32_t battle_height() const noexcept { return battle_height_; }
  std::int32_t class_attack_range(std::int32_t class_id) const noexcept;
  bool set_class_attack_range(std::int32_t class_id,
                              std::int32_t range) noexcept;
  std::int32_t item_count() const noexcept {
    return static_cast<std::int32_t>(equipment_items_.size());
  }
  std::int32_t item_category(std::int32_t item_id) const noexcept {
    return item_id >= 0 && item_id < item_count()
               ? equipment_items_[static_cast<std::size_t>(item_id)][1]
               : -1;
  }
  std::int32_t terrain_adaptation(std::int32_t movement_type,
                                  std::int32_t terrain_id) const noexcept {
    return movement_type >= 0 &&
                   movement_type < static_cast<std::int32_t>(terrain_movement_.size()) &&
                   terrain_id >= 0 && terrain_id < 30
               ? terrain_movement_[static_cast<std::size_t>(movement_type)]
                                  [static_cast<std::size_t>(terrain_id)]
               : -1;
  }
  std::int32_t terrain_cost(std::int32_t movement_type,
                            std::int32_t terrain_id) const noexcept {
    return movement_type >= 0 &&
                   movement_type < static_cast<std::int32_t>(terrain_movement_.size()) &&
                   terrain_id >= 0 && terrain_id < 30
               ? terrain_movement_[static_cast<std::size_t>(movement_type)]
                                  [static_cast<std::size_t>(0x1e + terrain_id)]
               : -1;
  }
  std::int32_t battle_hover_x() const noexcept { return battle_hover_x_; }
  std::int32_t battle_hover_y() const noexcept { return battle_hover_y_; }
  std::int32_t battle_hover_slot() const noexcept { return battle_hover_slot_; }
  std::int32_t battle_selected_slot() const noexcept { return battle_selected_slot_; }
  std::int32_t battle_phase() const noexcept { return battle_phase_; }
  std::int32_t battle_camera_x() const noexcept { return battle_camera_x_; }
  std::int32_t battle_camera_y() const noexcept { return battle_camera_y_; }
  bool battle_camera_rectangle_active() const noexcept {
    return battle_camera_rectangle_active_;
  }
  bool center_battle_camera_rectangle(std::uint16_t native_parameter) noexcept;
  bool apply_native_camera_rectangle(std::uint16_t left, std::uint16_t top,
                                     std::uint16_t right,
                                     std::uint16_t bottom,
                                     std::uint16_t mode) noexcept;
  bool battle_range_flash_active() const noexcept {
    return battle_range_flash_active_;
  }
  bool battle_range_flash_visible() const noexcept {
    return battle_range_flash_active_ && (battle_range_flash_phase_ & 1) == 0;
  }
  std::int32_t battle_range_flash_phase() const noexcept {
    return battle_range_flash_phase_;
  }
  std::int32_t battle_range_flash_left() const noexcept {
    return battle_range_flash_left_;
  }
  std::int32_t battle_range_flash_top() const noexcept {
    return battle_range_flash_top_;
  }
  std::int32_t battle_range_flash_right() const noexcept {
    return battle_range_flash_right_;
  }
  std::int32_t battle_range_flash_bottom() const noexcept {
    return battle_range_flash_bottom_;
  }
  std::int32_t battle_move_cell(std::int32_t index) const noexcept;
  std::int32_t battle_attack_cell(std::int32_t index) const noexcept;
  std::int32_t battle_actor_draw_x(std::int32_t slot) const noexcept;
  std::int32_t battle_actor_draw_y(std::int32_t slot) const noexcept;
  std::int32_t battle_actor_frame(std::int32_t slot) const noexcept;
  std::int32_t battle_actor_experience(std::int32_t slot) const noexcept;
  std::int32_t battle_actor_attribute(std::int32_t slot,
                                      std::int32_t attribute) const noexcept;
  const char* battle_actor_name(std::int32_t slot) const noexcept;
  std::int32_t battle_actor_name_size(std::int32_t slot) const noexcept;
  bool battle_unit_information_visible() const noexcept;
  std::int32_t battle_unit_information_slot() const noexcept;
  std::int32_t battle_unit_information_x() const noexcept;
  std::int32_t battle_unit_information_y() const noexcept;
  std::int32_t battle_unit_information_terrain() const noexcept;
  std::int32_t battle_unit_information_adaptation() const noexcept;
  std::int32_t battle_unit_information_experience() const noexcept;
  std::int32_t battle_unit_information_footer_kind() const noexcept;
  const char* battle_unit_information_name() const noexcept;
  std::int32_t battle_unit_information_name_size() const noexcept;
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
  std::uint32_t scenario_record_unit_id(std::int32_t index) const noexcept;
  std::uint32_t party_identity(std::int32_t index) const noexcept;
  bool party_selection_pending() const noexcept { return party_selection_pending_; }
  std::int32_t effect_count() const noexcept;
  const StoryEffectState& effect(std::int32_t index) const noexcept;
  std::int32_t action_count() const noexcept;
  const StoryActionState& action(std::int32_t index) const noexcept;
  std::int32_t retirement_count() const noexcept;
  const StoryRetirementState& retirement(std::int32_t index) const noexcept;
  std::int32_t orientation_count() const noexcept;
  const StoryOrientationState& orientation(std::int32_t index) const noexcept;
  const char* scenario_text() const noexcept { return scenario_text_.c_str(); }
  std::int32_t scenario_text_size() const noexcept;

  std::int32_t dialogue_portrait() const noexcept { return dialogue_portrait_; }
  std::int32_t dialogue_panel_x() const noexcept;
  std::int32_t dialogue_panel_y() const noexcept;
  std::int32_t dialogue_panel_width() const noexcept { return 432; }
  std::int32_t dialogue_panel_height() const noexcept { return 96; }
  bool dialogue_left_pane() const noexcept { return dialogue_left_pane_; }
  const char* dialogue_speaker() const noexcept;
  const char* dialogue_text() const noexcept;

  std::int32_t choice_count() const noexcept;
  const char* choice_text(std::int32_t index) const noexcept;
  std::int32_t choice_text_size(std::int32_t index) const noexcept;
  std::int32_t choice_hovered() const noexcept { return choice_hovered_; }
  std::int32_t choice_pressed() const noexcept { return choice_pressed_; }
  std::int32_t selected_choice() const noexcept { return selected_choice_; }
  std::int32_t choice_portrait() const noexcept { return 0; }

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
    std::uint16_t unit_id{0};
    std::vector<std::uint8_t> path;
    std::size_t path_offset{0};
    std::uint32_t next_tick_ms{0};
  };

  struct ScenarioSetupRecord {
    std::array<std::uint8_t, kScenarioRecordSize> bytes{};
  };

  struct ExecutionFrame {
    const std::vector<Node>* nodes{nullptr};
    std::size_t pc{0};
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
  bool branch_matches(const std::vector<Instruction>& predicates) noexcept;
  bool enter_conditional(const Node& node) noexcept;
  bool condition_true(const Instruction& condition) noexcept;
  void execute_instruction(const Instruction& instruction) noexcept;
  void rebuild_battle_actors() noexcept;
  void synchronize_battle_actor_from_bytes(
      StoryBattleActorState* actor) noexcept;
  void reset_battle_interaction() noexcept;
  void begin_battle_range_flash(std::int32_t left, std::int32_t top,
                                std::int32_t right,
                                std::int32_t bottom) noexcept;
  void update_battle_range_flash() noexcept;
  void initialize_battle_camera() noexcept;
  void update_battle_camera(std::uint8_t direction) noexcept;
  void apply_camera_rectangle_91(const Instruction& instruction) noexcept;
  void update_battle_interaction() noexcept;
  void select_battle_actor(std::int32_t slot) noexcept;
  void begin_battle_movement(std::int32_t x, std::int32_t y) noexcept;
  void finish_battle_movement_step() noexcept;
  void rebuild_battle_attack_cells(std::int32_t slot) noexcept;
  bool battle_actor_can_attack(std::int32_t slot) const noexcept;
  bool battle_actor_can_use_strategy(std::int32_t slot) const noexcept;
  void prepare_battle_action_menu() noexcept;
  void cancel_battle_interaction() noexcept;
  std::uint8_t battle_movement_budget(std::int32_t slot) const noexcept;
  std::uint8_t battle_terrain_cost(std::int32_t slot,
                                   std::uint8_t terrain) const noexcept;
  bool battle_actor_has_equipment_category(std::int32_t slot,
                                           std::uint8_t category) const noexcept;
  void apply_class_level(std::array<std::uint8_t, 0x48>* character,
                         std::uint16_t unit_id, std::uint8_t class_value,
                         std::uint8_t level) noexcept;
  std::uint16_t resource_for_battle_actor(
      const std::array<std::uint8_t, 0x48>& character,
      std::uint8_t render_mode) const noexcept;
  void reset_scenario_setup() noexcept;
  void apply_pre_battle_setup(const Instruction& instruction) noexcept;
  void apply_scenario_records_70(const Instruction& instruction) noexcept;
  void apply_scenario_records_71(const Instruction& instruction) noexcept;
  void apply_actor_setup_72(const Instruction& instruction) noexcept;
  void apply_party_selection_74(const Instruction& instruction) noexcept;
  void apply_map_object_75(const Instruction& instruction) noexcept;
  void apply_effect_77(const Instruction& instruction) noexcept;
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
  void advance_motion_tick() noexcept;
  void begin_dialogue(const std::string& raw) noexcept;
  void begin_choice(const Instruction& instruction) noexcept;
  void commit_choice(std::int32_t index) noexcept;
  void select_dialogue_line(std::size_t index) noexcept;
  static void project_actor(StoryActorState* actor) noexcept;
  static std::uint16_t resource_for_unit(std::uint16_t unit_id) noexcept;
  static std::uint16_t unit_for_speaker(const std::string& speaker) noexcept;
  static std::uint16_t portrait_for_unit(std::uint16_t unit_id) noexcept;
  static std::uint32_t argument_word(const Instruction& instruction, std::uint16_t tag,
                                     std::size_t occurrence = 0) noexcept;
  static const std::string* argument_string(const Instruction& instruction) noexcept;

  std::vector<std::uint8_t> raw_;
  std::vector<Node> entry_body_;
  std::vector<std::vector<SegmentBranch>> segments_;
  bool loaded_{false};
  bool continuation_start_{false};
  bool started_{false};
  bool complete_{false};
  bool scene_ready_{false};
  bool dialogue_visible_{false};
  bool dialogue_left_pane_{false};
  std::int32_t unsupported_opcode_{-1};
  std::int32_t scene_mode_{0};
  std::int32_t map_resource_{0};
  std::int32_t palette_resource_{0};
  std::int32_t pmap_resource_{0};
  std::int32_t gauge_{50};
  std::uint32_t update_ms_{0};
  std::array<std::uint32_t, 0x800> flags_{};
  std::vector<ExecutionFrame> execution_frames_;
  MotionState motion_;
  const Node* choice_node_{nullptr};
  std::vector<std::string> choice_options_;
  std::int32_t choice_hovered_{-1};
  std::int32_t choice_pressed_{-1};
  std::int32_t choice_pending_{-1};
  std::int32_t selected_choice_{-1};
  std::uint32_t choice_ready_ms_{0};
  bool choice_visible_{false};
  std::array<StoryActorState, kMaxActors> actors_{};
  std::array<StoryBattleActorState, kBattleActorCount> battle_actors_{};
  std::array<std::array<std::uint8_t, 0x48>, 0x200> characters_{};
  std::array<std::array<std::uint8_t, 0x48>, 0x200> character_sources_{};
  std::array<std::array<std::uint8_t, 0x1b>, 0x35> class_growth_{};
  std::array<std::array<std::uint8_t, 8>, 0x68> equipment_items_{};
  std::array<std::uint8_t, 0x35> class_movement_{};
  // 0x4AE4E0 rows contain 30 adaptation bytes followed by 30 movement costs.
  std::array<std::array<std::uint8_t, 0x3c>, 27> terrain_movement_{};
  std::array<std::uint8_t, 0x35> class_attack_ranges_{};
  std::array<std::array<std::uint8_t, 70>, 68>
      effect_learning_{};
  bool effect_learning_loaded_{false};
  std::array<std::vector<std::array<std::int8_t, 2>>, 16> target_shapes_{};
  std::array<bool, 16> target_shape_full_{};
  std::vector<std::uint8_t> battle_occupancy_;
  std::vector<std::uint8_t> battle_terrain_;
  std::vector<std::uint8_t> battle_move_cells_;
  std::vector<std::uint8_t> battle_move_costs_;
  std::vector<std::uint8_t> battle_attack_cells_;
  std::vector<std::uint8_t> battle_path_;
  std::size_t battle_path_offset_{0};
  std::size_t battle_step_frame_{0};
  std::int32_t battle_hover_x_{-1};
  std::int32_t battle_hover_y_{-1};
  std::int32_t battle_hover_slot_{-1};
  std::int32_t battle_selected_slot_{-1};
  std::int32_t battle_phase_{0};
  std::int32_t battle_camera_x_{0};
  std::int32_t battle_camera_y_{0};
  bool battle_camera_rectangle_active_{false};
  std::uint8_t battle_camera_rectangle_left_{0};
  std::uint8_t battle_camera_rectangle_top_{0};
  std::uint8_t battle_camera_rectangle_right_{0};
  std::uint8_t battle_camera_rectangle_bottom_{0};
  bool battle_range_flash_active_{false};
  std::int32_t battle_range_flash_phase_{0};
  std::int32_t battle_range_flash_left_{0};
  std::int32_t battle_range_flash_top_{0};
  std::int32_t battle_range_flash_right_{0};
  std::int32_t battle_range_flash_bottom_{0};
  std::uint32_t battle_range_flash_next_tick_ms_{0};
  std::int32_t battle_origin_x_{0};
  std::int32_t battle_origin_y_{0};
  std::uint8_t battle_origin_direction_{2};
  std::int32_t battle_destination_x_{0};
  std::int32_t battle_destination_y_{0};
  std::int32_t battle_actor_draw_x_{0};
  std::int32_t battle_actor_draw_y_{0};
  std::int32_t battle_actor_frame_{0};
  mutable std::array<char, 9> battle_unit_information_name_{};
  mutable std::array<char, 9> battle_actor_name_{};
  bool battle_action_menu_visible_{false};
  std::int32_t battle_action_menu_x_{0};
  std::int32_t battle_action_menu_y_{0};
  std::int32_t battle_action_menu_hovered_{-1};
  std::int32_t battle_action_menu_pressed_{-1};
  std::uint32_t battle_next_tick_ms_{0};
  std::uint16_t battle_width_{0};
  std::uint16_t battle_height_{0};
  bool battle_data_loaded_{false};
  std::array<ScenarioSetupRecord, kScenarioRecordCount> scenario_records_{};
  std::array<std::uint32_t, kPartyIdentityCapacity> party_identities_{};
  std::array<std::uint32_t, 5> forced_party_identities_{};
  std::array<std::uint32_t, 5> excluded_party_identities_{};
  std::array<std::uint8_t, 0x1a0> setup_globals_{};
  std::array<std::uint8_t, 2> pre_battle_setup_{};
  std::array<std::uint8_t, 0x3d0f> scenario_config_{};
  std::int32_t average_party_level_{1};
  std::uint8_t scenario_level_byte_{0};
  bool party_selection_pending_{false};
  std::vector<StoryEffectState> effects_;
  std::vector<StoryActionState> actions_;
  std::vector<StoryRetirementState> retirements_;
  std::vector<StoryOrientationState> orientations_;
  std::string scenario_text_;
  std::vector<DialogueLine> dialogue_lines_;
  std::size_t dialogue_index_{0};
  std::int32_t dialogue_portrait_{0};
  std::string display_speaker_;
};

}  // namespace caocao::game
