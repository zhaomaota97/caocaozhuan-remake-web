#include <caocao/story_runtime.hpp>

#include <algorithm>
#include <cstring>
#include <functional>
#include <memory>
#include <unordered_set>

namespace caocao::game {
namespace {

constexpr std::array<std::uint8_t, 4> kStateMagic{{'C', 'C', 'W', 'S'}};
constexpr std::uint16_t kStateVersion = 33;
constexpr std::uint32_t kInvalidReference = 0xffffffffu;

class Writer {
 public:
  explicit Writer(std::vector<std::uint8_t>* output) : output_(*output) {}
  void u8(std::uint8_t value) { output_.push_back(value); }
  void flag(bool value) { u8(value ? 1 : 0); }
  void u16(std::uint16_t value) {
    u8(static_cast<std::uint8_t>(value));
    u8(static_cast<std::uint8_t>(value >> 8));
  }
  void u32(std::uint32_t value) {
    for (std::uint32_t shift = 0; shift < 32; shift += 8) {
      u8(static_cast<std::uint8_t>(value >> shift));
    }
  }
  void i32(std::int32_t value) { u32(static_cast<std::uint32_t>(value)); }
  void bytes(const std::uint8_t* data, std::size_t size) {
    output_.insert(output_.end(), data, data + size);
  }
  void string(const std::string& value) {
    u32(static_cast<std::uint32_t>(value.size()));
    output_.insert(output_.end(), value.begin(), value.end());
  }

 private:
  std::vector<std::uint8_t>& output_;
};

class Reader {
 public:
  Reader(const std::uint8_t* data, std::size_t size) : data_(data), size_(size) {}
  bool u8(std::uint8_t* value) {
    if (value == nullptr || position_ >= size_) return false;
    *value = data_[position_++];
    return true;
  }
  bool flag(bool* value) {
    std::uint8_t raw = 0;
    if (value == nullptr || !u8(&raw) || raw > 1) return false;
    *value = raw != 0;
    return true;
  }
  bool u16(std::uint16_t* value) {
    if (value == nullptr || position_ + 2 > size_) return false;
    *value = static_cast<std::uint16_t>(data_[position_]) |
             static_cast<std::uint16_t>(data_[position_ + 1] << 8);
    position_ += 2;
    return true;
  }
  bool u32(std::uint32_t* value) {
    if (value == nullptr || position_ + 4 > size_) return false;
    *value = static_cast<std::uint32_t>(data_[position_]) |
             (static_cast<std::uint32_t>(data_[position_ + 1]) << 8) |
             (static_cast<std::uint32_t>(data_[position_ + 2]) << 16) |
             (static_cast<std::uint32_t>(data_[position_ + 3]) << 24);
    position_ += 4;
    return true;
  }
  bool i32(std::int32_t* value) {
    std::uint32_t raw = 0;
    if (value == nullptr || !u32(&raw)) return false;
    *value = static_cast<std::int32_t>(raw);
    return true;
  }
  bool i8(std::int8_t* value) {
    std::uint8_t raw = 0;
    if (value == nullptr || !u8(&raw)) return false;
    *value = static_cast<std::int8_t>(raw);
    return true;
  }
  bool i16(std::int16_t* value) {
    std::uint16_t raw = 0;
    if (value == nullptr || !u16(&raw)) return false;
    *value = static_cast<std::int16_t>(raw);
    return true;
  }
  bool bytes(std::uint8_t* data, std::size_t size) {
    if ((size != 0 && data == nullptr) || position_ > size_ ||
        size > size_ - position_) {
      return false;
    }
    if (size == 0) return true;
    std::memcpy(data, data_ + position_, size);
    position_ += size;
    return true;
  }
  bool string(std::string* value) {
    std::uint32_t size = 0;
    if (value == nullptr || !u32(&size) || position_ > size_ ||
        size > size_ - position_) {
      return false;
    }
    value->assign(reinterpret_cast<const char*>(data_ + position_), size);
    position_ += size;
    return true;
  }
  bool done() const { return position_ == size_; }

 private:
  const std::uint8_t* data_{nullptr};
  std::size_t size_{0};
  std::size_t position_{0};
};

template <typename T, std::size_t N, typename Callable>
void write_array(Writer* writer, const std::array<T, N>& values,
                 Callable&& write) {
  for (const auto& value : values) write(value);
}

template <typename T, std::size_t N, typename Callable>
bool read_array(Reader* reader, std::array<T, N>* values,
                Callable&& read) {
  if (values == nullptr) return false;
  for (auto& value : *values) if (!read(&value)) return false;
  return true;
}

}  // namespace

bool StoryRuntime::save_state(std::vector<std::uint8_t>* data,
                              std::string* error) const {
  if (data == nullptr) {
    if (error != nullptr) *error = "null save-state output";
    return false;
  }
  if (!loaded_ || raw_.empty()) {
    if (error != nullptr) *error = "story runtime is not loaded";
    return false;
  }

  std::vector<std::uint8_t> output;
  Writer writer(&output);
  writer.bytes(kStateMagic.data(), kStateMagic.size());
  writer.u16(kStateVersion);
  writer.u8(static_cast<std::uint8_t>(std::clamp(scene_mode_, 0, 255)));
  writer.u8(static_cast<std::uint8_t>(std::clamp(average_party_level_, 0, 255)));
  writer.u8(static_cast<std::uint8_t>(std::clamp(map_resource_, 0, 255)));
  writer.u8(0);
  writer.u32(static_cast<std::uint32_t>(std::max(battle_round_, 0)));
  const std::string title;
  writer.u16(static_cast<std::uint16_t>(title.size()));
  writer.u16(static_cast<std::uint16_t>(std::min<std::size_t>(
      scenario_text_.size(), 0xffff)));
  writer.bytes(reinterpret_cast<const std::uint8_t*>(scenario_text_.data()),
               std::min<std::size_t>(scenario_text_.size(), 0xffff));
  writer.u32(static_cast<std::uint32_t>(raw_.size()));
  writer.bytes(raw_.data(), raw_.size());

  writer.flag(loaded_);
  writer.flag(continuation_start_);
  writer.flag(started_);
  writer.flag(complete_);
  writer.flag(scene_ready_);
  writer.flag(dialogue_visible_);
  writer.flag(dialogue_left_pane_);
  writer.i32(unsupported_opcode_);
  writer.i32(scene_mode_);
  writer.i32(map_resource_);
  writer.i32(palette_resource_);
  writer.i32(pmap_resource_);
  writer.i32(gauge_);
  writer.u32(update_ms_);
  write_array(&writer, flags_, [&](const std::uint32_t value) {
    writer.u32(value);
  });

  std::vector<const std::vector<Node>*> node_lists;
  std::unordered_set<const std::vector<Node>*> seen_lists;
  std::vector<const Node*> nodes;
  std::unordered_set<const Node*> seen_nodes;
  std::function<void(const std::vector<Node>&)> collect =
      [&](const std::vector<Node>& list) {
        if (!seen_lists.insert(&list).second) return;
        node_lists.push_back(&list);
        for (const auto& node : list) {
          if (seen_nodes.insert(&node).second) nodes.push_back(&node);
          collect(node.body);
        }
      };
  collect(entry_body_);
  for (const auto& segment : segments_) {
    for (const auto& branch : segment) collect(branch.body);
  }
  const auto reference_for_list = [&](const std::vector<Node>* list) {
    const auto found = std::find(node_lists.begin(), node_lists.end(), list);
    return found == node_lists.end()
               ? kInvalidReference
               : static_cast<std::uint32_t>(found - node_lists.begin());
  };
  const auto reference_for_node = [&](const Node* node) {
    const auto found = std::find(nodes.begin(), nodes.end(), node);
    return found == nodes.end()
               ? kInvalidReference
               : static_cast<std::uint32_t>(found - nodes.begin());
  };
  writer.u32(static_cast<std::uint32_t>(execution_frames_.size()));
  for (const auto& frame : execution_frames_) {
    writer.u32(reference_for_list(frame.nodes));
    writer.u32(static_cast<std::uint32_t>(frame.pc));
    writer.flag(frame.has_previous_condition);
    writer.flag(frame.previous_condition_matched);
  }

  writer.flag(motion_.active);
  writer.u16(motion_.unit_id);
  writer.u32(static_cast<std::uint32_t>(motion_.path.size()));
  writer.bytes(motion_.path.data(), motion_.path.size());
  writer.u32(static_cast<std::uint32_t>(motion_.path_offset));
  writer.u32(motion_.next_tick_ms);
  writer.i32(motion_.battle_slot);
  writer.u16(motion_.direction);
  writer.u32(reference_for_node(choice_node_));
  writer.u32(static_cast<std::uint32_t>(choice_options_.size()));
  for (const auto& option : choice_options_) writer.string(option);
  writer.i32(choice_hovered_);
  writer.i32(choice_pressed_);
  writer.i32(choice_pending_);
  writer.i32(selected_choice_);
  writer.i32(choice_portrait_);
  writer.u32(choice_reveal_started_ms_);
  writer.u32(choice_ready_ms_);
  writer.flag(choice_visible_);

  write_array(&writer, actors_, [&](const StoryActorState& actor) {
    writer.flag(actor.active);
    writer.u16(actor.unit_id);
    writer.u16(actor.direction);
    writer.u16(actor.resource);
    writer.u8(actor.frame);
    writer.i32(actor.cell_x);
    writer.i32(actor.cell_y);
    writer.i32(actor.screen_x);
    writer.i32(actor.screen_y);
  });
  write_array(&writer, battle_actors_, [&](const StoryBattleActorState& actor) {
    writer.u16(actor.slot);
    writer.u16(actor.unit_id);
    writer.u8(actor.selection);
    writer.u8(actor.status_class);
    writer.u8(actor.render_mode);
    writer.u8(actor.x);
    writer.u8(actor.y);
    writer.u8(actor.flags);
    writer.u8(actor.direction);
    writer.u8(actor.action_mode);
    writer.u8(actor.class_id);
    writer.u8(actor.level);
    writer.u32(actor.hp);
    writer.u32(actor.max_hp);
    writer.u32(actor.mp);
    writer.u32(actor.max_mp);
    writer.u16(actor.attack);
    writer.u16(actor.defense);
    writer.u16(actor.agility);
    writer.u16(actor.luck);
    writer.u16(actor.spirit);
    writer.u8(actor.status_flags);
    writer.u16(actor.resource);
    writer.bytes(actor.equipment.data(), actor.equipment.size());
    writer.bytes(actor.bytes.data(), actor.bytes.size());
  });
  for (const auto& character : characters_) {
    writer.bytes(character.data(), character.size());
  }
  for (const auto& character : character_sources_) {
    writer.bytes(character.data(), character.size());
  }

  const auto write_bytes_vector = [&](const std::vector<std::uint8_t>& values) {
    writer.u32(static_cast<std::uint32_t>(values.size()));
    if (!values.empty()) writer.bytes(values.data(), values.size());
  };
  write_bytes_vector(battle_occupancy_);
  write_bytes_vector(battle_terrain_);
  write_bytes_vector(battle_move_cells_);
  write_bytes_vector(battle_move_costs_);
  write_bytes_vector(battle_attack_cells_);
  write_bytes_vector(battle_path_);
  writer.u32(static_cast<std::uint32_t>(battle_path_offset_));
  writer.u32(static_cast<std::uint32_t>(battle_step_frame_));
  writer.i32(battle_hover_x_);
  writer.i32(battle_hover_y_);
  writer.i32(battle_hover_slot_);
  writer.i32(battle_selected_slot_);
  writer.u8(battle_selection_rotation_);
  writer.i32(battle_phase_);
  writer.flag(battle_ai_active_);
  writer.i32(battle_ai_slot_);
  writer.i32(battle_ai_target_slot_);
  writer.i32(battle_ai_target_x_);
  writer.i32(battle_ai_target_y_);
  write_bytes_vector(battle_ai_order_);
  writer.u32(static_cast<std::uint32_t>(battle_ai_order_offset_));
  writer.i32(battle_round_);
  writer.i32(battle_camera_x_);
  writer.i32(battle_camera_y_);
  writer.u32(static_cast<std::uint32_t>(battle_camera_steps_.size()));
  for (const auto& step : battle_camera_steps_) {
    writer.i32(step.x);
    writer.i32(step.y);
  }
  writer.u32(static_cast<std::uint32_t>(battle_camera_step_offset_));
  writer.flag(battle_camera_motion_active_);
  writer.i32(battle_origin_x_);
  writer.i32(battle_origin_y_);
  writer.u8(battle_origin_direction_);
  writer.u8(battle_attack_defender_direction_);
  writer.i32(battle_destination_x_);
  writer.i32(battle_destination_y_);
  writer.i32(battle_actor_draw_x_);
  writer.i32(battle_actor_draw_y_);
  writer.i32(battle_actor_frame_);
  writer.flag(battle_action_menu_visible_);
  writer.i32(battle_action_menu_x_);
  writer.i32(battle_action_menu_y_);
  writer.i32(battle_action_menu_hovered_);
  writer.i32(battle_action_menu_pressed_);
  writer.flag(battle_strategy_menu_visible_);
  write_bytes_vector(battle_strategy_menu_commands_);
  writer.i32(battle_strategy_menu_selected_row_);
  writer.i32(battle_strategy_menu_hovered_row_);
  writer.i32(battle_strategy_menu_pressed_row_);
  writer.i32(battle_strategy_menu_scroll_row_);
  writer.flag(battle_strategy_menu_cancel_hovered_);
  writer.flag(battle_strategy_menu_cancel_pressed_);
  writer.i32(battle_strategy_menu_x_);
  writer.i32(battle_strategy_menu_y_);
  writer.i32(battle_strategy_menu_width_);
  writer.i32(battle_strategy_menu_height_);
  writer.i32(battle_strategy_menu_list_x_);
  writer.i32(battle_strategy_menu_list_y_);
  writer.i32(battle_strategy_menu_list_width_);
  writer.i32(battle_strategy_menu_list_height_);
  writer.i32(battle_strategy_menu_cancel_x_);
  writer.i32(battle_strategy_menu_cancel_y_);
  writer.flag(battle_strategy_detail_visible_);
  writer.i32(battle_strategy_detail_effect_id_);
  writer.flag(battle_strategy_detail_confirm_hovered_);
  writer.flag(battle_strategy_detail_confirm_pressed_);
  writer.i32(battle_strategy_detail_x_);
  writer.i32(battle_strategy_detail_y_);
  writer.flag(battle_strategy_target_active_);
  writer.i32(battle_strategy_target_effect_id_);
  writer.i32(battle_strategy_target_relation_);
  writer.i32(battle_strategy_target_shape_);
  write_bytes_vector(battle_strategy_target_cells_);
  writer.u32(battle_next_tick_ms_);
  writer.i32(battle_attack_root_slot_);
  writer.i32(battle_attack_attacker_slot_);
  writer.i32(battle_attack_target_slot_);
  writer.u32(battle_attack_damage_);
  writer.u32(battle_attack_mp_damage_);
  writer.flag(battle_attack_critical_);
  writer.u8(battle_attack_iteration_);
  writer.u8(battle_attack_counter_depth_);
  writer.flag(battle_attack_result_visible_);
  writer.u32(battle_attack_result_ms_);
  writer.u32(battle_attack_result_hold_ms_);
  writer.u32(static_cast<std::uint32_t>(battle_attack_frames_.size()));
  for (const auto& frame : battle_attack_frames_) {
    writer.u8(frame.step);
    writer.u8(frame.attacker_visual);
    writer.u8(static_cast<std::uint8_t>(frame.attacker_frame));
    writer.bytes(frame.attacker_flash.data(), frame.attacker_flash.size());
    writer.u8(frame.attacker_flash_count);
    writer.u8(frame.defender_visual);
    writer.u8(static_cast<std::uint8_t>(frame.defender_frame));
    writer.bytes(frame.defender_flash.data(), frame.defender_flash.size());
    writer.u8(frame.defender_flash_count);
    writer.flag(frame.defender_critical_color);
    writer.u8(static_cast<std::uint8_t>(frame.defender_offset_x));
    writer.u8(static_cast<std::uint8_t>(frame.defender_offset_y));
    writer.u8(frame.hold_ticks);
    writer.u16(static_cast<std::uint16_t>(frame.sound));
    writer.flag(frame.mark_target_injured);
  }
  writer.u32(static_cast<std::uint32_t>(battle_attack_frame_offset_));
  writer.i32(battle_attack_sound_serial_);
  writer.i32(battle_attack_sound_id_);
  writer.i32(battle_stat_settlement_serial_);
  writer.i32(battle_stat_settlement_slot_);
  writer.i32(battle_stat_settlement_hp_gain_);
  writer.i32(battle_stat_settlement_mp_gain_);
  writer.i32(battle_stat_settlement_unit_experience_);
  writer.i32(battle_stat_settlement_equipment0_experience_);
  writer.i32(battle_stat_settlement_equipment1_experience_);
  writer.i32(battle_stat_settlement_hp_before_);
  writer.i32(battle_stat_settlement_mp_before_);
  writer.i32(battle_stat_settlement_level_before_);
  writer.i32(battle_stat_settlement_max_hp_before_);
  writer.i32(battle_stat_settlement_max_mp_before_);
  writer.i32(battle_stat_settlement_unit_experience_before_);
  writer.i32(battle_stat_settlement_equipment0_experience_before_);
  writer.i32(battle_stat_settlement_equipment1_experience_before_);
  writer.i32(battle_removal_slot_);
  writer.i32(battle_removal_mode_);
  writer.u32(static_cast<std::uint32_t>(battle_removal_frames_.size()));
  for (const auto& frame : battle_removal_frames_) {
    writer.u8(frame.kind);
    writer.u8(frame.frame);
    writer.u8(frame.height);
    writer.bytes(frame.flash.data(), frame.flash.size());
    writer.u8(frame.flash_count);
    writer.u8(frame.opacity);
    writer.u8(frame.hold_ticks);
    writer.u16(static_cast<std::uint16_t>(frame.sound));
  }
  writer.u32(static_cast<std::uint32_t>(battle_removal_frame_offset_));
  writer.i32(battle_removal_sound_serial_);
  writer.i32(battle_removal_sound_id_);
  writer.u32(battle_attack_rng_state_);
  writer.u16(battle_width_);
  writer.u16(battle_height_);
  writer.i32(combat_scenario_);

  for (const auto& record : scenario_records_) {
    writer.bytes(record.bytes.data(), record.bytes.size());
  }
  for (const auto value : party_identities_) writer.u32(value);
  for (const auto value : forced_party_identities_) writer.u32(value);
  for (const auto value : excluded_party_identities_) writer.u32(value);
  writer.bytes(setup_globals_.data(), setup_globals_.size());
  writer.bytes(pre_battle_setup_.data(), pre_battle_setup_.size());
  writer.bytes(scenario_config_.data(), scenario_config_.size());
  writer.i32(average_party_level_);
  writer.u8(scenario_level_byte_);
  writer.flag(party_selection_pending_);
  writer.u8(party_setup_limit_);
  writer.i32(party_setup_mode_);
  writer.u32(static_cast<std::uint32_t>(party_candidates_.size()));
  for (const auto& candidate : party_candidates_) {
    writer.u16(candidate.record_index);
    writer.u16(candidate.identity);
  }
  writer.u32(static_cast<std::uint32_t>(party_candidate_states_.size()));
  writer.bytes(party_candidate_states_.data(), party_candidate_states_.size());
  for (const auto index : party_visible_candidate_indexes_) writer.u16(index);
  for (const auto index : party_selected_candidate_indexes_) writer.u16(index);
  writer.i32(party_selection_hovered_);
  writer.i32(party_selection_pressed_);
  writer.i32(party_selection_required_);
  writer.i32(party_selection_limit_);
  writer.i32(party_selected_count_);
  writer.i32(party_selection_sort_selector_);

  writer.u32(static_cast<std::uint32_t>(effects_.size()));
  for (const auto& effect : effects_) {
    writer.u32(effect.mode);
    writer.u32(effect.actor_id);
    writer.u32(effect.target_slot);
    writer.u8(effect.kind);
    writer.u8(effect.value);
    writer.u8(effect.x0);
    writer.u8(effect.y0);
    writer.u8(effect.x1);
    writer.u8(effect.y1);
    writer.u8(effect.direction);
    writer.flag(effect.area);
  }
  writer.u32(static_cast<std::uint32_t>(actions_.size()));
  for (const auto& action : actions_) {
    writer.u16(action.unit_id);
    writer.u8(action.action);
    writer.flag(action.wait_before);
    writer.flag(action.wait_after);
  }
  writer.u32(static_cast<std::uint32_t>(retirements_.size()));
  for (const auto& retirement : retirements_) {
    writer.u16(retirement.actor_id);
    writer.u8(retirement.parameter1);
    writer.u8(retirement.parameter2);
    writer.u8(retirement.x0);
    writer.u8(retirement.y0);
    writer.u8(retirement.x1);
    writer.u8(retirement.y1);
    writer.u8(retirement.direction);
    writer.flag(retirement.area);
  }
  writer.u32(static_cast<std::uint32_t>(orientations_.size()));
  for (const auto& orientation : orientations_) {
    writer.u16(orientation.dialog_id);
    writer.u16(orientation.actor_id);
    writer.u8(orientation.mode);
    for (const auto flag_value : orientation.flags) writer.flag(flag_value);
  }
  writer.string(scenario_text_);
  writer.u32(static_cast<std::uint32_t>(dialogue_lines_.size()));
  for (const auto& line : dialogue_lines_) {
    writer.string(line.speaker);
    writer.string(line.text);
  }
  writer.u32(static_cast<std::uint32_t>(dialogue_index_));
  writer.i32(dialogue_portrait_);
  writer.string(display_speaker_);
  writer.flag(dialogue_character_active_);
  writer.u16(dialogue_character_unit_);
  writer.u32(static_cast<std::uint32_t>(dialogue_text_page_start_));
  writer.u32(dialogue_text_started_ms_);
  writer.u32(dialogue_text_complete_ms_);
  writer.u32(dialogue_text_ticks_);
  writer.u8(dialogue_text_speed_);
  writer.flag(dialogue_text_paced_);
  writer.flag(dialogue_text_skipped_);
  writer.flag(dialogue_battle_text_);
  writer.u32(money_);
  writer.u32(static_cast<std::uint32_t>(victory_reward_serial_));
  writer.u32(victory_reward_money_);
  writer.bytes(victory_reward_item_ids_.data(),
               victory_reward_item_ids_.size());
  writer.flag(victory_reward_allow_drops_);
  writer.flag(victory_reward_visible_);
  writer.u32(victory_reward_started_ms_);
  writer.u32(victory_reward_duration_ms_);
  for (const auto& item : inventory_items_) {
    writer.u8(item.item_id);
    writer.u8(item.value);
    writer.u8(item.remaining);
  }
  writer.bytes(consumable_stock_.data(), consumable_stock_.size());
  writer.bytes(item_discovered_.data(), item_discovered_.size());
  writer.u32(static_cast<std::uint32_t>(script_status_));
  writer.u8(static_cast<std::uint8_t>(battle_outcome_));
  writer.flag(battle_outcome_resolved_);
  write_array(&writer, story_portrait_actors_,
              [&](const StoryPortraitActorState& actor) {
                writer.u16(actor.unit_id);
                writer.i32(actor.x);
                writer.i32(actor.y);
              });
  writer.flag(story_portrait_motion_.active);
  writer.i32(story_portrait_motion_.slot);
  writer.i32(story_portrait_motion_.target_x);
  writer.i32(story_portrait_motion_.target_y);
  writer.i32(story_portrait_motion_.step_x);
  writer.i32(story_portrait_motion_.step_y);
  writer.u32(story_portrait_motion_.next_tick_ms);
  writer.u32(static_cast<std::uint32_t>(story_text_rows_.size()));
  for (const auto& row : story_text_rows_) {
    writer.i32(row.x);
    writer.i32(row.y);
    writer.string(row.text);
  }
  writer.i32(story_text_x_);
  writer.i32(story_text_y_);
  writer.flag(story_text_wait_active_);
  writer.u32(story_text_wait_deadline_ms_);
  writer.flag(story_portrait_dismissal_.active);
  writer.i32(story_portrait_dismissal_.slot);
  writer.u16(story_portrait_dismissal_.unit_id);
  writer.i32(story_portrait_dismissal_.frame);
  writer.u32(story_portrait_dismissal_.next_tick_ms);
  writer.u8(battle_turn_limit_);
  writer.flag(battle_condition_.active);
  writer.i32(battle_condition_.phase);
  writer.u32(battle_condition_.next_tick_ms);
  writer.i32(battle_condition_.font_size);
  writer.i32(battle_condition_.next_y);
  writer.u32(static_cast<std::uint32_t>(battle_condition_.line_index));
  writer.u32(static_cast<std::uint32_t>(battle_condition_.lines.size()));
  for (const auto& line : battle_condition_.lines) writer.string(line);
  writer.u32(static_cast<std::uint32_t>(battle_condition_.rows.size()));
  for (const auto& row : battle_condition_.rows) {
    writer.i32(row.x);
    writer.i32(row.y);
    writer.i32(row.height);
    writer.u8(row.role);
    writer.string(row.text);
  }
  writer.flag(motion_.map_effect);
  writer.flag(battle_removal_scripted_);
  writer.i32(battle_phase_before_scripted_removal_);
  writer.u32(static_cast<std::uint32_t>(pending_scripted_retirements_.size()));
  for (const auto& pending : pending_scripted_retirements_) {
    writer.i32(pending.slot);
    writer.u8(pending.parameter1);
    writer.u8(pending.parameter2);
  }
  writer.u32(static_cast<std::uint32_t>(pending_scripted_retirement_index_));
  writer.u32(static_cast<std::uint32_t>(story_map_effects_.size()));
  for (const auto& effect : story_map_effects_) {
    writer.flag(effect.active);
    writer.u16(effect.identity);
    writer.u16(effect.x);
    writer.u16(effect.y);
    writer.u8(effect.facing);
    writer.u8(effect.subtype);
    writer.i32(effect.screen_x);
    writer.i32(effect.screen_y);
    writer.u8(effect.frame);
    writer.u16(effect.animation_index);
    writer.flag(effect.moving);
    writer.u32(static_cast<std::uint32_t>(effect.path.size()));
    writer.bytes(effect.path.data(), effect.path.size());
    writer.u32(effect.path_offset);
    writer.u32(effect.next_tick_ms);
  }
  writer.u16(story_effect_wait_identity_);
  writer.flag(story_effect_wait_all_);
  writer.u8(battle_state_byte_);
  writer.flag(battle_outcome_enemy_active_);
  writer.u16(battle_outcome_enemy_unit_);
  writer.flag(battle_outcome_friendly_active_);
  writer.u16(battle_outcome_friendly_unit_);
  writer.u16(story_common_word_);
  writer.u32(interpreter_row1_);
  writer.flag(story_event_latch_);
  writer.u8(story_portrait_flags_);
  writer.flag(story_header_title_set_);
  writer.string(story_header_title_);
  writer.flag(story_header_location_set_);
  writer.string(story_header_location_);
  writer.flag(battle_notice_active_);
  writer.u32(battle_notice_started_ms_);
  writer.string(battle_notice_text_);
  writer.flag(duel_.active);
  writer.flag(duel_.waiting);
  writer.flag(duel_.closing);
  writer.u32(duel_.next_tick_ms);
  for (std::size_t side = 0; side < duel_.units.size(); ++side) {
    writer.u16(duel_.units[side]);
    writer.u8(duel_.poses[side]);
    writer.u8(duel_.steps[side]);
    writer.u8(duel_.controls[side]);
    writer.string(duel_.text[side]);
  }
  writer.i32(duel_.selected);
  for (std::size_t side = 0; side < duel_.units.size(); ++side) {
    writer.u32(duel_.text_started_ms[side]);
    writer.u16(duel_.text_delay_ms[side]);
    writer.u32(duel_.text_ticks[side]);
    writer.u8(duel_.text_speed[side]);
  }
  writer.i32(battle_strategy_result_serial_);
  writer.u32(static_cast<std::uint32_t>(battle_strategy_result_slots_.size()));
  for (std::size_t index = 0; index < battle_strategy_result_slots_.size(); ++index) {
    writer.i32(battle_strategy_result_slots_[index]);
    writer.i32(index < battle_strategy_result_hp_deltas_.size()
                   ? battle_strategy_result_hp_deltas_[index]
                   : 0);
    writer.i32(index < battle_strategy_result_mp_deltas_.size()
                   ? battle_strategy_result_mp_deltas_[index]
                   : 0);
  }
  writer.i32(battle_weather_effect_serial_);
  writer.i32(battle_weather_transition_serial_);
  writer.i32(battle_weather_transition_entry_);
  writer.i32(battle_weather_frame_);
  writer.flag(battle_weather_animation_active_);
  writer.u32(battle_weather_next_tick_ms_);
  writer.i32(battle_session_transition_serial_);
  writer.u32(scenario_runtime_option_203c_);
  writer.bytes(svcmn_e5s_.data(), svcmn_e5s_.size());
  writer.bytes(class_attack_ranges_.data(), class_attack_ranges_.size());
  writer.flag(battle_condition_resume_script_);

  *data = std::move(output);
  if (error != nullptr) error->clear();
  return true;
}

bool StoryRuntime::load_state(const std::uint8_t* data, std::size_t size,
                              std::string* error) {
  if (data == nullptr || size < 32) {
    if (error != nullptr) *error = "truncated save state";
    return false;
  }
  Reader reader(data, size);
  std::array<std::uint8_t, 4> magic{};
  std::uint16_t version = 0;
  std::uint8_t ignored_u8 = 0;
  std::uint32_t ignored_u32 = 0;
  std::uint16_t title_size = 0;
  std::uint16_t battle_name_size = 0;
  if (!reader.bytes(magic.data(), magic.size()) || magic != kStateMagic ||
      !reader.u16(&version) ||
      (version != 1 && version != 2 && version != 3 && version != 4 &&
       version != 5 && version != 6 && version != 7 && version != 8 &&
       version != 9 && version != 10 && version != 11 && version != 12 &&
       version != 13 && version != 14 && version != 15 &&
       version != 16 && version != 17 && version != 18 &&
       version != 19 && version != 20 && version != 21 && version != 22 &&
       version != 23 && version != 24 && version != 25 && version != 26 &&
       version != 27 && version != 28 && version != 29 && version != 30 &&
       version != 31 && version != 32 && version != kStateVersion)) {
    if (error != nullptr) *error = "unsupported save-state header";
    return false;
  }
  for (int index = 0; index < 4; ++index) {
    if (!reader.u8(&ignored_u8)) return false;
  }
  if (!reader.u32(&ignored_u32) || !reader.u16(&title_size) ||
      !reader.u16(&battle_name_size) || title_size > 256 ||
      battle_name_size > 512) {
    if (error != nullptr) *error = "invalid save-state label";
    return false;
  }
  std::array<std::uint8_t, 256> title_bytes{};
  std::array<std::uint8_t, 512> battle_name_bytes{};
  std::uint32_t raw_size = 0;
  if (!reader.bytes(title_bytes.data(), title_size) ||
      !reader.bytes(battle_name_bytes.data(), battle_name_size) ||
      !reader.u32(&raw_size) || raw_size == 0 ||
      raw_size > 16u * 1024u * 1024u) {
    if (error != nullptr) *error = "invalid save-state payload";
    return false;
  }
  std::vector<std::uint8_t> raw(raw_size);
  if (!reader.bytes(raw.data(), raw.size())) {
    if (error != nullptr) *error = "truncated EEX payload";
    return false;
  }

  // Stage into an empty runtime. Copying a fully decoded StoryRuntime first
  // duplicates its entire EEX syntax tree and can exhaust the bounded WASM
  // heap before validation even begins. The immutable battle tables below are
  // host-loaded data and are not part of the save-state payload, so preserve
  // only those while decoding into a fresh runtime.
  auto staged_storage = std::make_unique<StoryRuntime>();
  StoryRuntime& staged = *staged_storage;
  staged.class_growth_ = class_growth_;
  staged.equipment_items_ = equipment_items_;
  staged.item_definitions_ = item_definitions_;
  staged.item_definitions_loaded_ = item_definitions_loaded_;
  staged.class_movement_ = class_movement_;
  staged.terrain_movement_ = terrain_movement_;
  staged.terrain_adaptation_ = terrain_adaptation_;
  staged.class_attack_ranges_ = class_attack_ranges_;
  staged.default_class_attack_ranges_ = default_class_attack_ranges_;
  staged.effect_learning_ = effect_learning_;
  staged.effect_learning_loaded_ = effect_learning_loaded_;
  staged.target_shapes_ = target_shapes_;
  staged.target_shape_full_ = target_shape_full_;
  staged.battle_data_loaded_ = battle_data_loaded_;
  staged.combat_data_ = combat_data_;
  staged.combat_data_loaded_ = combat_data_loaded_;
  if (!staged.load(raw.data(), raw.size(), error)) return false;
  // Scenario target records belong to the native E partition rather than the
  // EEX payload. Keep the host-supplied configuration across save decoding.
  staged.battle_outcome_enemy_active_ = battle_outcome_enemy_active_;
  staged.battle_outcome_enemy_unit_ = battle_outcome_enemy_unit_;
  staged.battle_outcome_friendly_active_ = battle_outcome_friendly_active_;
  staged.battle_outcome_friendly_unit_ = battle_outcome_friendly_unit_;
  std::uint32_t value_u32 = 0;
  std::uint16_t value_u16 = 0;
  std::uint8_t value_u8 = 0;
  if (!reader.flag(&staged.loaded_) ||
      !reader.flag(&staged.continuation_start_) ||
      !reader.flag(&staged.started_) || !reader.flag(&staged.complete_) ||
      !reader.flag(&staged.scene_ready_) ||
      !reader.flag(&staged.dialogue_visible_) ||
      !reader.flag(&staged.dialogue_left_pane_) ||
      !reader.i32(&staged.unsupported_opcode_) ||
      !reader.i32(&staged.scene_mode_) || !reader.i32(&staged.map_resource_) ||
      !reader.i32(&staged.palette_resource_) ||
      !reader.i32(&staged.pmap_resource_) || !reader.i32(&staged.gauge_) ||
      !reader.u32(&staged.update_ms_)) {
    if (error != nullptr) *error = "truncated story state";
    return false;
  }
  if (!read_array<std::uint32_t, 512>(&reader, &staged.flags_,
                                      [&](std::uint32_t* target) {
                                        return reader.u32(target);
                                      })) {
    if (error != nullptr) *error = "truncated story flags";
    return false;
  }

  std::vector<const std::vector<StoryRuntime::Node>*> node_lists;
  std::unordered_set<const std::vector<StoryRuntime::Node>*> seen_lists;
  std::vector<const StoryRuntime::Node*> nodes;
  std::unordered_set<const StoryRuntime::Node*> seen_nodes;
  std::function<void(const std::vector<StoryRuntime::Node>&)> collect =
      [&](const std::vector<StoryRuntime::Node>& list) {
        if (!seen_lists.insert(&list).second) return;
        node_lists.push_back(&list);
        for (const auto& node : list) {
          if (seen_nodes.insert(&node).second) nodes.push_back(&node);
          collect(node.body);
        }
      };
  collect(staged.entry_body_);
  for (const auto& segment : staged.segments_) {
    for (const auto& branch : segment) collect(branch.body);
  }
  std::uint32_t frame_count = 0;
  if (!reader.u32(&frame_count) || frame_count > 0x10000u) {
    if (error != nullptr) *error = "invalid execution stack";
    return false;
  }
  staged.execution_frames_.clear();
  for (std::uint32_t index = 0; index < frame_count; ++index) {
    std::uint32_t reference = 0;
    std::uint32_t pc = 0;
    if (!reader.u32(&reference) || !reader.u32(&pc) ||
        reference >= node_lists.size() || pc > node_lists[reference]->size()) {
      if (error != nullptr) *error = "invalid execution frame";
      return false;
    }
    StoryRuntime::ExecutionFrame frame{node_lists[reference], pc};
    if (version >= 4 &&
        (!reader.flag(&frame.has_previous_condition) ||
         !reader.flag(&frame.previous_condition_matched))) {
      if (error != nullptr) *error = "truncated conditional execution frame";
      return false;
    }
    staged.execution_frames_.push_back(frame);
  }
  if (!reader.flag(&staged.motion_.active) ||
      !reader.u16(&staged.motion_.unit_id) || !reader.u32(&value_u32) ||
      value_u32 > 0x100000u) {
    if (error != nullptr) *error = "invalid motion state";
    return false;
  }
  staged.motion_.path.resize(value_u32);
  std::uint32_t path_offset = 0;
  if (!reader.bytes(staged.motion_.path.data(), staged.motion_.path.size()) ||
      !reader.u32(&path_offset) ||
      !reader.u32(&staged.motion_.next_tick_ms) ||
      (version >= 32 &&
       (!reader.i32(&staged.motion_.battle_slot) ||
        !reader.u16(&staged.motion_.direction))) ||
      !reader.u32(&value_u32)) {
    if (error != nullptr) *error = "truncated motion state";
    return false;
  }
  if (version < 32) {
    staged.motion_.battle_slot = -1;
    staged.motion_.direction = 0xffff;
  }
  staged.motion_.path_offset = path_offset;
  if (value_u32 != kInvalidReference &&
      (value_u32 >= nodes.size() || nodes[value_u32] == nullptr)) {
    if (error != nullptr) *error = "invalid choice reference";
    return false;
  }
  staged.choice_node_ = value_u32 == kInvalidReference ? nullptr : nodes[value_u32];
  if (!reader.u32(&value_u32) || value_u32 > 0x10000u) {
    if (error != nullptr) *error = "invalid choice list";
    return false;
  }
  staged.choice_options_.resize(value_u32);
  for (auto& option : staged.choice_options_) {
    if (!reader.string(&option)) return false;
  }
  if (!reader.i32(&staged.choice_hovered_) ||
      !reader.i32(&staged.choice_pressed_) ||
      !reader.i32(&staged.choice_pending_) ||
      !reader.i32(&staged.selected_choice_) ||
      (version >= 25 && !reader.i32(&staged.choice_portrait_)) ||
      (version >= 25 && !reader.u32(&staged.choice_reveal_started_ms_)) ||
      !reader.u32(&staged.choice_ready_ms_) ||
      !reader.flag(&staged.choice_visible_)) {
    if (error != nullptr) *error = "truncated choice state";
    return false;
  }
  if (version < 25) staged.choice_portrait_ = 0;

  if (!read_array<StoryActorState, StoryRuntime::kMaxActors>(
          &reader, &staged.actors_, [&](StoryActorState* actor) {
            return reader.flag(&actor->active) && reader.u16(&actor->unit_id) &&
                   reader.u16(&actor->direction) &&
                   reader.u16(&actor->resource) && reader.u8(&actor->frame) &&
                   reader.i32(&actor->cell_x) && reader.i32(&actor->cell_y) &&
                   reader.i32(&actor->screen_x) && reader.i32(&actor->screen_y);
          })) {
    if (error != nullptr) *error = "truncated actor state";
    return false;
  }
  if (!read_array<StoryBattleActorState, StoryRuntime::kBattleActorCount>(
          &reader, &staged.battle_actors_,
          [&](StoryBattleActorState* actor) {
            return reader.u16(&actor->slot) && reader.u16(&actor->unit_id) &&
                   reader.u8(&actor->selection) &&
                   reader.u8(&actor->status_class) &&
                   reader.u8(&actor->render_mode) && reader.u8(&actor->x) &&
                   reader.u8(&actor->y) && reader.u8(&actor->flags) &&
                   reader.u8(&actor->direction) &&
                   reader.u8(&actor->action_mode) &&
                   reader.u8(&actor->class_id) && reader.u8(&actor->level) &&
                   reader.u32(&actor->hp) && reader.u32(&actor->max_hp) &&
                   reader.u32(&actor->mp) && reader.u32(&actor->max_mp) &&
                   reader.u16(&actor->attack) && reader.u16(&actor->defense) &&
                   reader.u16(&actor->agility) && reader.u16(&actor->luck) &&
                   reader.u16(&actor->spirit) &&
                   reader.u8(&actor->status_flags) &&
                   reader.u16(&actor->resource) &&
                   reader.bytes(actor->equipment.data(), actor->equipment.size()) &&
                   reader.bytes(actor->bytes.data(), actor->bytes.size());
          })) {
    if (error != nullptr) *error = "truncated battle actor state";
    return false;
  }
  for (auto& character : staged.characters_) {
    if (!reader.bytes(character.data(), character.size())) {
      if (error != nullptr) *error = "truncated character state";
      return false;
    }
  }
  for (auto& character : staged.character_sources_) {
    if (!reader.bytes(character.data(), character.size())) {
      if (error != nullptr) *error = "truncated character source state";
      return false;
    }
  }

  const auto read_bytes_vector = [&](std::vector<std::uint8_t>* values) {
    std::uint32_t count = 0;
    if (!reader.u32(&count) || count > 64u * 1024u * 1024u) return false;
    values->resize(count);
    return reader.bytes(values->data(), values->size());
  };
  if (!read_bytes_vector(&staged.battle_occupancy_) ||
      !read_bytes_vector(&staged.battle_terrain_) ||
      !read_bytes_vector(&staged.battle_move_cells_) ||
      !read_bytes_vector(&staged.battle_move_costs_) ||
      !read_bytes_vector(&staged.battle_attack_cells_) ||
      !read_bytes_vector(&staged.battle_path_) || !reader.u32(&value_u32)) {
    if (error != nullptr) *error = "truncated battlefield state";
    return false;
  }
  staged.battle_path_offset_ = value_u32;
  if (!reader.u32(&value_u32)) return false;
  staged.battle_step_frame_ = value_u32;
  if (!reader.i32(&staged.battle_hover_x_) ||
      !reader.i32(&staged.battle_hover_y_) ||
      !reader.i32(&staged.battle_hover_slot_) ||
      !reader.i32(&staged.battle_selected_slot_) ||
      !reader.u8(&staged.battle_selection_rotation_) ||
      !reader.i32(&staged.battle_phase_) ||
      !reader.flag(&staged.battle_ai_active_) ||
      !reader.i32(&staged.battle_ai_slot_) ||
      !reader.i32(&staged.battle_ai_target_slot_) ||
      !reader.i32(&staged.battle_ai_target_x_) ||
      !reader.i32(&staged.battle_ai_target_y_) ||
      !read_bytes_vector(&staged.battle_ai_order_) ||
      !reader.u32(&value_u32)) {
    if (error != nullptr) *error = "truncated battle interaction state";
    return false;
  }
  staged.battle_ai_order_offset_ = value_u32;
  if (!reader.i32(&staged.battle_round_) ||
      !reader.i32(&staged.battle_camera_x_) ||
      !reader.i32(&staged.battle_camera_y_) || !reader.u32(&value_u32) ||
      value_u32 > 0x10000u) {
    if (error != nullptr) *error = "invalid camera state";
    return false;
  }
  staged.battle_camera_steps_.resize(value_u32);
  for (auto& step : staged.battle_camera_steps_) {
    if (!reader.i32(&step.x) || !reader.i32(&step.y)) return false;
  }
  if (!reader.u32(&value_u32)) return false;
  staged.battle_camera_step_offset_ = value_u32;
  if (!reader.flag(&staged.battle_camera_motion_active_) ||
      !reader.i32(&staged.battle_origin_x_) ||
      !reader.i32(&staged.battle_origin_y_) ||
      !reader.u8(&staged.battle_origin_direction_) ||
      !reader.u8(&staged.battle_attack_defender_direction_) ||
      !reader.i32(&staged.battle_destination_x_) ||
      !reader.i32(&staged.battle_destination_y_) ||
      !reader.i32(&staged.battle_actor_draw_x_) ||
      !reader.i32(&staged.battle_actor_draw_y_) ||
      !reader.i32(&staged.battle_actor_frame_) ||
      !reader.flag(&staged.battle_action_menu_visible_) ||
      !reader.i32(&staged.battle_action_menu_x_) ||
      !reader.i32(&staged.battle_action_menu_y_) ||
      !reader.i32(&staged.battle_action_menu_hovered_) ||
      !reader.i32(&staged.battle_action_menu_pressed_)) {
    return false;
  }
  if (version >= 27) {
    if (!reader.flag(&staged.battle_strategy_menu_visible_) ||
        !reader.u32(&value_u32) || value_u32 > 0x44u) {
      return false;
    }
    staged.battle_strategy_menu_commands_.resize(value_u32);
    if (!reader.bytes(staged.battle_strategy_menu_commands_.data(),
                      staged.battle_strategy_menu_commands_.size()) ||
        !reader.i32(&staged.battle_strategy_menu_selected_row_) ||
        !reader.i32(&staged.battle_strategy_menu_hovered_row_) ||
        !reader.i32(&staged.battle_strategy_menu_pressed_row_) ||
        !reader.i32(&staged.battle_strategy_menu_scroll_row_) ||
        !reader.flag(&staged.battle_strategy_menu_cancel_hovered_) ||
        !reader.flag(&staged.battle_strategy_menu_cancel_pressed_) ||
        !reader.i32(&staged.battle_strategy_menu_x_) ||
        !reader.i32(&staged.battle_strategy_menu_y_) ||
        !reader.i32(&staged.battle_strategy_menu_width_) ||
        !reader.i32(&staged.battle_strategy_menu_height_) ||
        !reader.i32(&staged.battle_strategy_menu_list_x_) ||
        !reader.i32(&staged.battle_strategy_menu_list_y_) ||
        !reader.i32(&staged.battle_strategy_menu_list_width_) ||
        !reader.i32(&staged.battle_strategy_menu_list_height_) ||
        !reader.i32(&staged.battle_strategy_menu_cancel_x_) ||
        !reader.i32(&staged.battle_strategy_menu_cancel_y_)) {
      return false;
    }
  } else {
    staged.battle_strategy_menu_visible_ = false;
    staged.battle_strategy_menu_commands_.clear();
    staged.battle_strategy_menu_selected_row_ = -1;
    staged.battle_strategy_menu_hovered_row_ = -1;
    staged.battle_strategy_menu_pressed_row_ = -1;
    staged.battle_strategy_menu_scroll_row_ = 0;
    staged.battle_strategy_menu_cancel_hovered_ = false;
    staged.battle_strategy_menu_cancel_pressed_ = false;
    staged.battle_strategy_menu_x_ = 0;
    staged.battle_strategy_menu_y_ = 0;
    staged.battle_strategy_menu_width_ = 248;
    staged.battle_strategy_menu_height_ = 293;
    staged.battle_strategy_menu_list_x_ = 2;
    staged.battle_strategy_menu_list_y_ = 20;
    staged.battle_strategy_menu_list_width_ = 239;
    staged.battle_strategy_menu_list_height_ = 240;
    staged.battle_strategy_menu_cancel_x_ = 165;
    staged.battle_strategy_menu_cancel_y_ = 264;
  }
  if (version >= 28) {
    if (!reader.flag(&staged.battle_strategy_detail_visible_) ||
        !reader.i32(&staged.battle_strategy_detail_effect_id_) ||
        !reader.flag(&staged.battle_strategy_detail_confirm_hovered_) ||
        !reader.flag(&staged.battle_strategy_detail_confirm_pressed_) ||
        !reader.i32(&staged.battle_strategy_detail_x_) ||
        !reader.i32(&staged.battle_strategy_detail_y_) ||
        !reader.flag(&staged.battle_strategy_target_active_) ||
        !reader.i32(&staged.battle_strategy_target_effect_id_) ||
        !reader.i32(&staged.battle_strategy_target_relation_) ||
        !reader.i32(&staged.battle_strategy_target_shape_) ||
        !reader.u32(&value_u32) || value_u32 > 0x100000u) {
      return false;
    }
    staged.battle_strategy_target_cells_.resize(value_u32);
    if (!reader.bytes(staged.battle_strategy_target_cells_.data(),
                      staged.battle_strategy_target_cells_.size())) {
      return false;
    }
  } else {
    staged.battle_strategy_detail_visible_ = false;
    staged.battle_strategy_detail_effect_id_ = -1;
    staged.battle_strategy_detail_confirm_hovered_ = false;
    staged.battle_strategy_detail_confirm_pressed_ = false;
    staged.battle_strategy_detail_x_ = 0;
    staged.battle_strategy_detail_y_ = 0;
    staged.battle_strategy_target_active_ = false;
    staged.battle_strategy_target_effect_id_ = -1;
    staged.battle_strategy_target_relation_ = 0;
    staged.battle_strategy_target_shape_ = 0;
    staged.battle_strategy_target_cells_.clear();
  }
  if (
      !reader.u32(&staged.battle_next_tick_ms_) ||
      !reader.i32(&staged.battle_attack_root_slot_) ||
      !reader.i32(&staged.battle_attack_attacker_slot_) ||
      !reader.i32(&staged.battle_attack_target_slot_) ||
      !reader.u32(&staged.battle_attack_damage_) ||
      !reader.u32(&staged.battle_attack_mp_damage_) ||
      !reader.flag(&staged.battle_attack_critical_) ||
      !reader.u8(&staged.battle_attack_iteration_) ||
      !reader.u8(&staged.battle_attack_counter_depth_) ||
      !reader.flag(&staged.battle_attack_result_visible_) ||
      !reader.u32(&staged.battle_attack_result_ms_) ||
      !reader.u32(&staged.battle_attack_result_hold_ms_) ||
      !reader.u32(&value_u32) || value_u32 > 0x100000u) {
    if (error != nullptr) *error = "truncated battle action state";
    return false;
  }

  staged.battle_attack_frames_.resize(value_u32);
  for (auto& frame : staged.battle_attack_frames_) {
    if (!reader.u8(&frame.step) || !reader.u8(&frame.attacker_visual) ||
        !reader.i8(&frame.attacker_frame) ||
        !reader.bytes(frame.attacker_flash.data(), frame.attacker_flash.size()) ||
        !reader.u8(&frame.attacker_flash_count) ||
        !reader.u8(&frame.defender_visual) ||
        !reader.i8(&frame.defender_frame) ||
        !reader.bytes(frame.defender_flash.data(), frame.defender_flash.size()) ||
        !reader.u8(&frame.defender_flash_count) ||
        !reader.flag(&frame.defender_critical_color) ||
        !reader.i8(&frame.defender_offset_x) ||
        !reader.i8(&frame.defender_offset_y) ||
        !reader.u8(&frame.hold_ticks) || !reader.i16(&frame.sound) ||
        !reader.flag(&frame.mark_target_injured)) {
      if (error != nullptr) *error = "truncated attack presentation";
      return false;
    }
  }
  if (!reader.u32(&value_u32)) return false;
  staged.battle_attack_frame_offset_ = value_u32;
  if (!reader.i32(&staged.battle_attack_sound_serial_) ||
      !reader.i32(&staged.battle_attack_sound_id_) ||
      !reader.i32(&staged.battle_stat_settlement_serial_) ||
      !reader.i32(&staged.battle_stat_settlement_slot_) ||
      !reader.i32(&staged.battle_stat_settlement_hp_gain_) ||
      !reader.i32(&staged.battle_stat_settlement_mp_gain_) ||
      !reader.i32(&staged.battle_stat_settlement_unit_experience_) ||
      !reader.i32(&staged.battle_stat_settlement_equipment0_experience_) ||
      !reader.i32(&staged.battle_stat_settlement_equipment1_experience_)) {
    return false;
  }
  if (version >= 2 &&
      (!reader.i32(&staged.battle_stat_settlement_hp_before_) ||
       !reader.i32(&staged.battle_stat_settlement_mp_before_) ||
       !reader.i32(&staged.battle_stat_settlement_level_before_) ||
       !reader.i32(&staged.battle_stat_settlement_max_hp_before_) ||
       !reader.i32(&staged.battle_stat_settlement_max_mp_before_) ||
       !reader.i32(&staged.battle_stat_settlement_unit_experience_before_) ||
       !reader.i32(&staged.battle_stat_settlement_equipment0_experience_before_) ||
       !reader.i32(&staged.battle_stat_settlement_equipment1_experience_before_))) {
    return false;
  }
  if (version < 2) {
    const auto slot = staged.battle_stat_settlement_slot_;
    if (slot >= 0 && slot < static_cast<std::int32_t>(staged.battle_actors_.size())) {
      const auto& actor = staged.battle_actors_[slot];
      const auto& character = staged.characters_[actor.unit_id & 0x1ff];
      staged.battle_stat_settlement_hp_before_ = static_cast<std::int32_t>(actor.hp);
      staged.battle_stat_settlement_mp_before_ = static_cast<std::int32_t>(actor.mp);
      staged.battle_stat_settlement_level_before_ = actor.level;
      staged.battle_stat_settlement_max_hp_before_ =
          static_cast<std::int32_t>(actor.max_hp);
      staged.battle_stat_settlement_max_mp_before_ =
          static_cast<std::int32_t>(actor.max_mp);
      staged.battle_stat_settlement_unit_experience_before_ = character[0x2d];
      staged.battle_stat_settlement_equipment0_experience_before_ = character[0x30];
      staged.battle_stat_settlement_equipment1_experience_before_ = character[0x33];
    }
  }
  if (!reader.i32(&staged.battle_removal_slot_) ||
      !reader.i32(&staged.battle_removal_mode_) ||
      !reader.u32(&value_u32) || value_u32 > 0x100000u) {
    if (error != nullptr) *error = "truncated removal state";
    return false;
  }
  staged.battle_removal_frames_.resize(value_u32);
  for (auto& frame : staged.battle_removal_frames_) {
    if (!reader.u8(&frame.kind) || !reader.u8(&frame.frame) ||
        !reader.u8(&frame.height) ||
        !reader.bytes(frame.flash.data(), frame.flash.size()) ||
        !reader.u8(&frame.flash_count) || !reader.u8(&frame.opacity) ||
        !reader.u8(&frame.hold_ticks) || !reader.i16(&frame.sound)) {
      if (error != nullptr) *error = "truncated removal presentation";
      return false;
    }
  }
  if (!reader.u32(&value_u32)) return false;
  staged.battle_removal_frame_offset_ = value_u32;
  if (!reader.i32(&staged.battle_removal_sound_serial_) ||
      !reader.i32(&staged.battle_removal_sound_id_)) {
    if (error != nullptr) *error = "truncated battle globals";
    return false;
  }
  if (!reader.u32(&staged.battle_attack_rng_state_) ||
      !reader.u16(&staged.battle_width_) ||
      !reader.u16(&staged.battle_height_) ||
      !reader.i32(&staged.combat_scenario_)) {
    if (error != nullptr) *error = "truncated battle globals";
    return false;
  }

  for (auto& record : staged.scenario_records_) {
    if (!reader.bytes(record.bytes.data(), record.bytes.size())) {
      if (error != nullptr) *error = "truncated scenario records";
      return false;
    }
  }
  for (auto& value : staged.party_identities_) {
    if (!reader.u32(&value)) return false;
  }
  for (auto& value : staged.forced_party_identities_) {
    if (!reader.u32(&value)) return false;
  }
  for (auto& value : staged.excluded_party_identities_) {
    if (!reader.u32(&value)) return false;
  }
  if (!reader.bytes(staged.setup_globals_.data(), staged.setup_globals_.size()) ||
      !reader.bytes(staged.pre_battle_setup_.data(), staged.pre_battle_setup_.size()) ||
      !reader.bytes(staged.scenario_config_.data(), staged.scenario_config_.size()) ||
      !reader.i32(&staged.average_party_level_) ||
      !reader.u8(&staged.scenario_level_byte_) ||
      !reader.flag(&staged.party_selection_pending_)) {
    if (error != nullptr) *error = "truncated scenario state";
    return false;
  }
  if (version >= 9) {
    if (!reader.u8(&staged.party_setup_limit_) ||
        !reader.i32(&staged.party_setup_mode_) ||
        !reader.u32(&value_u32) || value_u32 > StoryRuntime::kPartyCandidateCapacity) {
      if (error != nullptr) *error = "truncated party-selection state";
      return false;
    }
    staged.party_candidates_.resize(value_u32);
    for (auto& candidate : staged.party_candidates_) {
      if (!reader.u16(&candidate.record_index) ||
          !reader.u16(&candidate.identity)) {
        return false;
      }
    }
    if (!reader.u32(&value_u32) ||
        value_u32 != staged.party_candidates_.size()) {
      return false;
    }
    staged.party_candidate_states_.resize(value_u32);
    if (!reader.bytes(staged.party_candidate_states_.data(),
                      staged.party_candidate_states_.size())) {
      return false;
    }
    for (auto& index : staged.party_visible_candidate_indexes_) {
      if (!reader.u16(&index)) return false;
    }
    for (auto& index : staged.party_selected_candidate_indexes_) {
      if (!reader.u16(&index)) return false;
    }
    if (!reader.i32(&staged.party_selection_hovered_) ||
        !reader.i32(&staged.party_selection_pressed_) ||
        !reader.i32(&staged.party_selection_required_) ||
        !reader.i32(&staged.party_selection_limit_) ||
        !reader.i32(&staged.party_selected_count_)) {
      return false;
    }
    if (version >= 10 &&
        !reader.i32(&staged.party_selection_sort_selector_)) {
      return false;
    }
    const auto candidate_count = static_cast<std::int32_t>(
        staged.party_candidates_.size());
    if (staged.party_selection_hovered_ < -1 ||
        staged.party_selection_hovered_ >= candidate_count ||
        staged.party_selection_pressed_ < -1 ||
        staged.party_selection_pressed_ >= candidate_count ||
        staged.party_selection_required_ < 0 ||
        staged.party_selection_required_ > candidate_count ||
        staged.party_selection_limit_ < 0 ||
        staged.party_selection_limit_ > candidate_count ||
        (staged.party_selection_sort_selector_ != 1 &&
         staged.party_selection_sort_selector_ != 2) ||
        staged.party_selected_count_ < 0 ||
        staged.party_selected_count_ >
            static_cast<std::int32_t>(staged.party_selected_candidate_indexes_.size()) ||
        staged.party_selection_pending_ !=
            (!staged.party_candidates_.empty() || staged.party_selection_limit_ > 0)) {
      return false;
    }
    for (const auto index : staged.party_visible_candidate_indexes_) {
      if (index != 0xffff && index >= candidate_count) return false;
    }
    for (const auto index : staged.party_selected_candidate_indexes_) {
      if (index != 0xffff && index >= candidate_count) return false;
    }
  } else {
    // Versions 1..8 had only the pending flag; migrate that partial state to
    // the native closed-dialog sentinel.
    staged.clear_party_selection_ui();
  }

  if (!reader.u32(&value_u32) || value_u32 > 0x100000u) return false;
  staged.effects_.resize(value_u32);
  for (auto& effect : staged.effects_) {
    if (!reader.u32(&effect.mode) || !reader.u32(&effect.actor_id) ||
        !reader.u32(&effect.target_slot) || !reader.u8(&effect.kind) ||
        !reader.u8(&effect.value) || !reader.u8(&effect.x0) ||
        !reader.u8(&effect.y0) || !reader.u8(&effect.x1) ||
        !reader.u8(&effect.y1) || !reader.u8(&effect.direction) ||
        !reader.flag(&effect.area)) {
      return false;
    }
  }
  if (!reader.u32(&value_u32) || value_u32 > 0x100000u) return false;
  staged.actions_.resize(value_u32);
  for (auto& action : staged.actions_) {
    if (!reader.u16(&action.unit_id) || !reader.u8(&action.action) ||
        !reader.flag(&action.wait_before) || !reader.flag(&action.wait_after)) {
      return false;
    }
  }
  if (!reader.u32(&value_u32) || value_u32 > 0x100000u) return false;
  staged.retirements_.resize(value_u32);
  for (auto& retirement : staged.retirements_) {
    if (!reader.u16(&retirement.actor_id) ||
        !reader.u8(&retirement.parameter1) ||
        !reader.u8(&retirement.parameter2) || !reader.u8(&retirement.x0) ||
        !reader.u8(&retirement.y0) || !reader.u8(&retirement.x1) ||
        !reader.u8(&retirement.y1) || !reader.u8(&retirement.direction) ||
        !reader.flag(&retirement.area)) {
      return false;
    }
  }
  if (!reader.u32(&value_u32) || value_u32 > 0x100000u) return false;
  staged.orientations_.resize(value_u32);
  for (auto& orientation : staged.orientations_) {
    if (!reader.u16(&orientation.dialog_id) ||
        !reader.u16(&orientation.actor_id) || !reader.u8(&orientation.mode)) {
      return false;
    }
    for (auto& flag_value : orientation.flags) {
      if (!reader.flag(&flag_value)) return false;
    }
  }
  if (!reader.string(&staged.scenario_text_) || !reader.u32(&value_u32) ||
      value_u32 > 0x100000u) {
    return false;
  }
  staged.dialogue_lines_.resize(value_u32);
  for (auto& line : staged.dialogue_lines_) {
    if (!reader.string(&line.speaker) || !reader.string(&line.text)) {
      return false;
    }
  }
  if (!reader.u32(&value_u32)) return false;
  staged.dialogue_index_ = value_u32;
  if (!reader.i32(&staged.dialogue_portrait_) ||
      !reader.string(&staged.display_speaker_)) {
    return false;
  }
  if (version >= 23) {
    std::uint32_t page_start = 0;
    if (!reader.flag(&staged.dialogue_character_active_) ||
        (version >= 24 && !reader.u16(&staged.dialogue_character_unit_)) ||
        !reader.u32(&page_start) ||
        !reader.u32(&staged.dialogue_text_started_ms_) ||
        !reader.u32(&staged.dialogue_text_complete_ms_) ||
        !reader.u32(&staged.dialogue_text_ticks_) ||
        !reader.u8(&staged.dialogue_text_speed_) ||
        !reader.flag(&staged.dialogue_text_paced_) ||
        !reader.flag(&staged.dialogue_text_skipped_)) {
      return false;
    }
    staged.dialogue_text_page_start_ = page_start;
    if (version < 24) staged.dialogue_character_unit_ = 0xffff;
    if (version >= 26 && !reader.flag(&staged.dialogue_battle_text_)) {
      return false;
    }
    if (version < 26) staged.dialogue_battle_text_ = false;
  } else if (staged.dialogue_visible_) {
    // Version 22 saved the complete text immediately. Preserve that visible
    // state when loading an older page instead of replaying it as unread.
    staged.dialogue_text_skipped_ = true;
    staged.dialogue_character_active_ = true;
    staged.dialogue_character_unit_ = 0xffff;
    staged.dialogue_text_speed_ = 3;
    staged.dialogue_text_paced_ = false;
    staged.dialogue_text_complete_ms_ = 0;
  }
  if (version >= 3) {
    if (!reader.u32(&staged.money_) || !reader.u32(&value_u32) ||
        !reader.u32(&staged.victory_reward_money_) ||
        !reader.bytes(staged.victory_reward_item_ids_.data(),
                      staged.victory_reward_item_ids_.size()) ||
        !reader.flag(&staged.victory_reward_allow_drops_) ||
        !reader.flag(&staged.victory_reward_visible_) ||
        !reader.u32(&staged.victory_reward_started_ms_) ||
        !reader.u32(&staged.victory_reward_duration_ms_)) return false;
    staged.victory_reward_serial_ = static_cast<std::int32_t>(value_u32);
    for (auto& item : staged.inventory_items_) {
      if (!reader.u8(&item.item_id) || !reader.u8(&item.value) ||
          !reader.u8(&item.remaining)) return false;
    }
    if (!reader.bytes(staged.consumable_stock_.data(),
                      staged.consumable_stock_.size()) ||
        !reader.bytes(staged.item_discovered_.data(),
                      staged.item_discovered_.size())) return false;
  }
  if (version >= 4) {
    if (!reader.u32(&value_u32) || value_u32 > 0x7fffffffu ||
        !reader.u8(&value_u8) || value_u8 > 2 ||
        !reader.flag(&staged.battle_outcome_resolved_)) return false;
    staged.script_status_ = static_cast<std::int32_t>(value_u32);
    staged.battle_outcome_ = static_cast<std::int32_t>(value_u8);
  }
  if (version >= 5) {
    if (!read_array<StoryPortraitActorState,
                    StoryRuntime::kMaxStoryPortraitActors>(
            &reader, &staged.story_portrait_actors_,
            [&](StoryPortraitActorState* actor) {
              return reader.u16(&actor->unit_id) && reader.i32(&actor->x) &&
                     reader.i32(&actor->y);
            }) ||
        !reader.flag(&staged.story_portrait_motion_.active) ||
        !reader.i32(&staged.story_portrait_motion_.slot) ||
        !reader.i32(&staged.story_portrait_motion_.target_x) ||
        !reader.i32(&staged.story_portrait_motion_.target_y) ||
        !reader.i32(&staged.story_portrait_motion_.step_x) ||
        !reader.i32(&staged.story_portrait_motion_.step_y) ||
        !reader.u32(&staged.story_portrait_motion_.next_tick_ms)) {
      return false;
    }
    if (staged.story_portrait_motion_.active &&
        (staged.story_portrait_motion_.slot < 0 ||
         staged.story_portrait_motion_.slot >=
             StoryRuntime::kMaxStoryPortraitActors)) {
      return false;
    }
  }
  if (version >= 6) {
    if (!reader.u32(&value_u32) || value_u32 > 0x100000u) return false;
    staged.story_text_rows_.resize(value_u32);
    for (auto& row : staged.story_text_rows_) {
      if (!reader.i32(&row.x) || !reader.i32(&row.y) ||
          !reader.string(&row.text)) {
        return false;
      }
    }
    if (!reader.i32(&staged.story_text_x_) ||
        !reader.i32(&staged.story_text_y_) ||
        !reader.flag(&staged.story_text_wait_active_) ||
        !reader.u32(&staged.story_text_wait_deadline_ms_)) {
      return false;
    }
  }
  if (version >= 7) {
    if (!reader.flag(&staged.story_portrait_dismissal_.active) ||
        !reader.i32(&staged.story_portrait_dismissal_.slot) ||
        !reader.u16(&staged.story_portrait_dismissal_.unit_id) ||
        !reader.i32(&staged.story_portrait_dismissal_.frame) ||
        !reader.u32(&staged.story_portrait_dismissal_.next_tick_ms)) {
      return false;
    }
    if (staged.story_portrait_dismissal_.frame < 0 ||
        staged.story_portrait_dismissal_.frame >= 0x10) {
      return false;
    }
    if (staged.story_portrait_dismissal_.active &&
        (staged.story_portrait_dismissal_.slot < 0 ||
         staged.story_portrait_dismissal_.slot >=
             StoryRuntime::kMaxStoryPortraitActors)) {
      return false;
    }
  }
  if (version >= 8) {
    if (!reader.u8(&staged.battle_turn_limit_) ||
        !reader.flag(&staged.battle_condition_.active) ||
        !reader.i32(&staged.battle_condition_.phase) ||
        !reader.u32(&staged.battle_condition_.next_tick_ms) ||
        !reader.i32(&staged.battle_condition_.font_size) ||
        !reader.i32(&staged.battle_condition_.next_y)) {
      return false;
    }
    if (!reader.u32(&value_u32) || value_u32 > 0x100000u) return false;
    staged.battle_condition_.line_index = value_u32;
    if (!reader.u32(&value_u32) || value_u32 > 0x1000u) return false;
    staged.battle_condition_.lines.resize(value_u32);
    for (auto& line : staged.battle_condition_.lines) {
      if (!reader.string(&line)) return false;
    }
    if (!reader.u32(&value_u32) || value_u32 > 0x1000u) return false;
    staged.battle_condition_.rows.resize(value_u32);
    for (auto& row : staged.battle_condition_.rows) {
      if (!reader.i32(&row.x) || !reader.i32(&row.y) ||
          !reader.i32(&row.height) || !reader.u8(&row.role) ||
          !reader.string(&row.text)) {
        return false;
      }
    }
    if (staged.battle_condition_.active &&
        (staged.battle_condition_.phase < 1 ||
         staged.battle_condition_.phase > 4 ||
         staged.battle_condition_.line_index >
             staged.battle_condition_.lines.size())) {
      return false;
    }
  }
  if (version >= 11) {
    if (!reader.flag(&staged.motion_.map_effect) ||
        !reader.flag(&staged.battle_removal_scripted_) ||
        !reader.i32(&staged.battle_phase_before_scripted_removal_) ||
        !reader.u32(&value_u32) || value_u32 > 0x10000u) {
      return false;
    }
    staged.pending_scripted_retirements_.resize(value_u32);
    for (auto& pending : staged.pending_scripted_retirements_) {
      if (!reader.i32(&pending.slot) || !reader.u8(&pending.parameter1) ||
          !reader.u8(&pending.parameter2)) {
        return false;
      }
    }
    if (!reader.u32(&value_u32)) return false;
    staged.pending_scripted_retirement_index_ = value_u32;
    if (staged.pending_scripted_retirement_index_ >
        staged.pending_scripted_retirements_.size()) {
      return false;
    }
    if (!reader.u32(&value_u32) ||
        value_u32 != staged.story_map_effects_.size()) {
      return false;
    }
    for (auto& effect : staged.story_map_effects_) {
      if (!reader.flag(&effect.active) || !reader.u16(&effect.identity) ||
          !reader.u16(&effect.x) || !reader.u16(&effect.y) ||
          !reader.u8(&effect.facing) || !reader.u8(&effect.subtype)) {
        return false;
      }
      if (version >= 12 &&
          (!reader.i32(&effect.screen_x) ||
           !reader.i32(&effect.screen_y) || !reader.u8(&effect.frame))) {
        return false;
      }
      if (version >= 14 && !reader.u16(&effect.animation_index)) {
        return false;
      }
      if (version == 11) project_story_map_effect(&effect);
      if (version >= 13) {
        if (!reader.flag(&effect.moving) || !reader.u32(&value_u32) ||
            value_u32 > 0x400u) {
          return false;
        }
        effect.path.resize(value_u32);
        if (!reader.bytes(effect.path.data(), effect.path.size()) ||
            !reader.u32(&effect.path_offset) ||
            !reader.u32(&effect.next_tick_ms) ||
            effect.path_offset > effect.path.size()) {
          return false;
        }
      }
    }
    if (version >= 13 &&
        (!reader.u16(&staged.story_effect_wait_identity_) ||
         !reader.flag(&staged.story_effect_wait_all_))) {
      return false;
    }
    if (version >= 15 && !reader.u8(&staged.battle_state_byte_)) {
      return false;
    }
    if (version >= 16 &&
        (!reader.flag(&staged.battle_outcome_enemy_active_) ||
         !reader.u16(&staged.battle_outcome_enemy_unit_) ||
         !reader.flag(&staged.battle_outcome_friendly_active_) ||
         !reader.u16(&staged.battle_outcome_friendly_unit_))) {
      return false;
    }
    if (version >= 17 &&
        (!reader.u16(&staged.story_common_word_) ||
         !reader.u32(&staged.interpreter_row1_) ||
         !reader.flag(&staged.story_event_latch_))) {
      return false;
    }
    if (version >= 18 && !reader.u8(&staged.story_portrait_flags_)) {
      return false;
    }
    if (version >= 19 &&
        (!reader.flag(&staged.story_header_title_set_) ||
         !reader.string(&staged.story_header_title_) ||
         !reader.flag(&staged.story_header_location_set_) ||
         !reader.string(&staged.story_header_location_))) {
      return false;
    }
    if (version >= 20 &&
        (!reader.flag(&staged.battle_notice_active_) ||
         !reader.u32(&staged.battle_notice_started_ms_) ||
         !reader.string(&staged.battle_notice_text_))) {
      return false;
    }
    if (version >= 21 &&
        (!reader.flag(&staged.duel_.active) ||
         !reader.flag(&staged.duel_.waiting) ||
         !reader.flag(&staged.duel_.closing) ||
         !reader.u32(&staged.duel_.next_tick_ms))) {
      return false;
    }
    if (version >= 21) {
      for (std::size_t side = 0; side < staged.duel_.units.size(); ++side) {
        if (!reader.u16(&staged.duel_.units[side]) ||
            !reader.u8(&staged.duel_.poses[side]) ||
            !reader.u8(&staged.duel_.steps[side]) ||
            !reader.u8(&staged.duel_.controls[side]) ||
            !reader.string(&staged.duel_.text[side])) {
          return false;
        }
      }
      if (!reader.i32(&staged.duel_.selected)) return false;
    }
    if (version >= 22) {
      for (std::size_t side = 0; side < staged.duel_.units.size(); ++side) {
        if (!reader.u32(&staged.duel_.text_started_ms[side]) ||
            !reader.u16(&staged.duel_.text_delay_ms[side]) ||
            !reader.u32(&staged.duel_.text_ticks[side]) ||
            !reader.u8(&staged.duel_.text_speed[side])) {
          return false;
        }
      }
    }
    if (version >= 29) {
      if (!reader.i32(&staged.battle_strategy_result_serial_) ||
          !reader.u32(&value_u32) || value_u32 > StoryRuntime::kBattleActorCount) {
        return false;
      }
      staged.battle_strategy_result_slots_.resize(value_u32);
      staged.battle_strategy_result_hp_deltas_.resize(value_u32);
      staged.battle_strategy_result_mp_deltas_.resize(value_u32);
      for (std::size_t index = 0; index < value_u32; ++index) {
        auto& slot = staged.battle_strategy_result_slots_[index];
        if (!reader.i32(&slot) ||
            !reader.i32(&staged.battle_strategy_result_hp_deltas_[index]) ||
            !reader.i32(&staged.battle_strategy_result_mp_deltas_[index]) ||
            slot < 0 || slot >= StoryRuntime::kBattleActorCount) {
          return false;
        }
      }
      if (!reader.i32(&staged.battle_weather_effect_serial_) ||
          !reader.i32(&staged.battle_weather_transition_serial_) ||
          !reader.i32(&staged.battle_weather_transition_entry_) ||
          !reader.i32(&staged.battle_weather_frame_) ||
          !reader.flag(&staged.battle_weather_animation_active_) ||
          !reader.u32(&staged.battle_weather_next_tick_ms_) ||
          staged.battle_weather_frame_ < 0 ||
          staged.battle_weather_frame_ > 3 ||
          staged.battle_weather_transition_entry_ < -1) {
        return false;
      }
    }
    if (version >= 30 &&
        (!reader.i32(&staged.battle_session_transition_serial_) ||
         !reader.u32(&staged.scenario_runtime_option_203c_) ||
         !reader.bytes(staged.svcmn_e5s_.data(), staged.svcmn_e5s_.size()))) {
      return false;
    }
    if (version >= 31 &&
        !reader.bytes(staged.class_attack_ranges_.data(),
                      staged.class_attack_ranges_.size())) {
      return false;
    }
    if (version >= 33 &&
        !reader.flag(&staged.battle_condition_resume_script_)) {
      return false;
    }
    if (version < 33) staged.battle_condition_resume_script_ = true;
  }
  if (!reader.done()) {
    if (error != nullptr) *error = "trailing or truncated save state";
    return false;
  }

  // PMAP.E5 is a resident native resource, not part of the save page. Loading
  // a story snapshot must not discard the resource already supplied by the
  // scene host, because subsequent 0x429266 paths depend on its dimensions.
  staged.dialogue_last_speaker_unit_ =
      staged.dialogue_visible_ &&
              staged.dialogue_index_ < staged.dialogue_lines_.size()
          ? staged.unit_for_speaker(
                staged.dialogue_lines_[staged.dialogue_index_].speaker)
          : 0xffff;
  staged.pmap_ = pmap_;
  staged.pmap_width_ = pmap_width_;
  staged.pmap_height_ = pmap_height_;
  staged.pmap_layer_count_ = pmap_layer_count_;
  staged.rebuild_battle_attack_cells(staged.battle_selected_slot_);
  *this = std::move(staged);
  staged_storage.reset();
  if (error != nullptr) error->clear();
  return true;
}

}  // namespace caocao::game
