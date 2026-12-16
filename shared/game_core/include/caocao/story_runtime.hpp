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

// R_00 is a native EEX program. The decoder below is a bounded, lossless port
// of the recovered cursor and format tables (docs/reverse-engineering/
// tool-sources/export_eex_bodies.py and export_eex_predicates.py). The runtime
// owns command selection and scene state; the browser host only supplies
// resource bytes and paints the resulting indexed surfaces.
class StoryRuntime {
 public:
  static constexpr std::int32_t kMaxActors = 16;
  static constexpr std::int32_t kClientWidth = 640;
  static constexpr std::int32_t kClientHeight = 440;

  bool load(const std::uint8_t* data, std::size_t size, std::string* error = nullptr);
  bool load_continuation(const std::uint8_t* data, std::size_t size,
                         std::string* error = nullptr);
  void reset() noexcept;
  void start() noexcept;
  void update(std::uint32_t now_ms) noexcept;
  void advance_dialogue() noexcept;
  void set_pointer(std::int32_t client_x, std::int32_t client_y) noexcept;
  void pointer_down() noexcept;
  void pointer_up() noexcept;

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
  std::array<std::uint32_t, 512> flags_{};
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
  std::vector<DialogueLine> dialogue_lines_;
  std::size_t dialogue_index_{0};
  std::int32_t dialogue_portrait_{0};
  std::string display_speaker_;
};

}  // namespace caocao::game
