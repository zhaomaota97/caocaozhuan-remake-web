#include <caocao/startup_application.hpp>

#include <emscripten/emscripten.h>

#include <cstdint>
#include <cstring>
#include <memory>
#include <string>

namespace {

caocao::game::StartupApplication g_application;
caocao::game::AudioCommand g_last_audio{};
std::string g_story_error;

const char* text_or_empty(const char* text) noexcept { return text != nullptr ? text : ""; }

}  // namespace

extern "C" {

void cc_engine_reset(std::uint32_t now_ms) noexcept { g_application.reset(now_ms); }

void cc_engine_update(std::uint32_t now_ms) noexcept { g_application.update(now_ms); }

void cc_engine_media_finished(std::int32_t media, std::uint32_t now_ms) noexcept {
  g_application.media_finished(media, now_ms);
}

std::int32_t cc_engine_stage() noexcept {
  return static_cast<std::int32_t>(g_application.stage());
}

std::int32_t cc_engine_client_width() noexcept { return g_application.client_width(); }

std::int32_t cc_engine_client_height() noexcept { return g_application.client_height(); }

std::int32_t cc_engine_window_width() noexcept { return g_application.window_width(); }

std::int32_t cc_engine_window_height() noexcept { return g_application.window_height(); }

std::int32_t cc_engine_client_origin_x() noexcept { return g_application.client_origin_x(); }

std::int32_t cc_engine_client_origin_y() noexcept { return g_application.client_origin_y(); }

std::int32_t cc_engine_menu_x() noexcept { return g_application.application_menu_rect().x; }

std::int32_t cc_engine_menu_y() noexcept { return g_application.application_menu_rect().y; }

std::int32_t cc_engine_menu_width() noexcept {
  return g_application.application_menu_rect().width;
}

std::int32_t cc_engine_menu_height() noexcept {
  return g_application.application_menu_rect().height;
}

std::int32_t cc_engine_menu_visible() noexcept { return g_application.menu_visible() ? 1 : 0; }

std::int32_t cc_engine_focused() noexcept { return g_application.focused() ? 1 : 0; }

std::int32_t cc_engine_presentation_suspended() noexcept {
  return g_application.presentation_suspended() ? 1 : 0;
}

std::int32_t cc_engine_main_window_mode() noexcept {
  return g_application.main_window_mode();
}

std::int32_t cc_engine_menu_count() noexcept {
  return caocao::game::StartupApplication::kApplicationMenuCount;
}

std::int32_t cc_engine_menu_button_x(std::int32_t index) noexcept {
  return g_application.application_menu_button(index).x;
}

std::int32_t cc_engine_menu_button_y(std::int32_t index) noexcept {
  return g_application.application_menu_button(index).y;
}

std::int32_t cc_engine_menu_button_width(std::int32_t index) noexcept {
  return g_application.application_menu_button(index).width;
}

std::int32_t cc_engine_menu_button_height(std::int32_t index) noexcept {
  return g_application.application_menu_button(index).height;
}

std::int32_t cc_engine_menu_command(std::int32_t index) noexcept {
  return g_application.application_menu_command(index);
}

const char* cc_engine_menu_label(std::int32_t index) noexcept {
  return g_application.application_menu_label(index);
}

std::int32_t cc_engine_top_menu_count() noexcept {
  return caocao::game::StartupApplication::kTopMenuCount;
}

const char* cc_engine_top_menu_label(std::int32_t index) noexcept {
  return g_application.top_menu_label(index);
}

std::int32_t cc_engine_top_menu_root_x(std::int32_t index) noexcept {
  return g_application.top_menu_root_rect(index).x;
}

std::int32_t cc_engine_top_menu_root_y(std::int32_t index) noexcept {
  return g_application.top_menu_root_rect(index).y;
}

std::int32_t cc_engine_top_menu_root_width(std::int32_t index) noexcept {
  return g_application.top_menu_root_rect(index).width;
}

std::int32_t cc_engine_top_menu_root_height(std::int32_t index) noexcept {
  return g_application.top_menu_root_rect(index).height;
}

std::int32_t cc_engine_top_menu_popup_x(std::int32_t root) noexcept {
  return g_application.top_menu_popup_rect(root).x;
}

std::int32_t cc_engine_top_menu_popup_y(std::int32_t root) noexcept {
  return g_application.top_menu_popup_rect(root).y;
}

std::int32_t cc_engine_top_menu_popup_width(std::int32_t root) noexcept {
  return g_application.top_menu_popup_rect(root).width;
}

std::int32_t cc_engine_top_menu_popup_height(std::int32_t root) noexcept {
  return g_application.top_menu_popup_rect(root).height;
}

std::int32_t cc_engine_top_menu_popup_item_count(std::int32_t root) noexcept {
  return g_application.top_menu_popup_item_count(root);
}

std::int32_t cc_engine_top_menu_popup_item_x(std::int32_t root,
                                             std::int32_t item) noexcept {
  return g_application.top_menu_popup_item_rect(root, item).x;
}

std::int32_t cc_engine_top_menu_popup_item_y(std::int32_t root,
                                             std::int32_t item) noexcept {
  return g_application.top_menu_popup_item_rect(root, item).y;
}

std::int32_t cc_engine_top_menu_popup_item_width(std::int32_t root,
                                                 std::int32_t item) noexcept {
  return g_application.top_menu_popup_item_rect(root, item).width;
}

std::int32_t cc_engine_top_menu_popup_item_height(std::int32_t root,
                                                  std::int32_t item) noexcept {
  return g_application.top_menu_popup_item_rect(root, item).height;
}

std::int32_t cc_engine_top_menu_popup_item_command(std::int32_t root,
                                                   std::int32_t item) noexcept {
  return g_application.top_menu_popup_item_command(root, item);
}

std::int32_t cc_engine_top_menu_popup_item_enabled(std::int32_t root,
                                                   std::int32_t item) noexcept {
  return g_application.top_menu_popup_item_enabled(root, item) ? 1 : 0;
}

std::int32_t cc_engine_top_menu_root() noexcept {
  return g_application.top_menu_root();
}

std::int32_t cc_engine_top_menu_hovered_root() noexcept {
  return g_application.top_menu_hovered_root();
}

std::int32_t cc_engine_top_menu_hovered_item() noexcept {
  return g_application.top_menu_hovered_item();
}

std::int32_t cc_engine_top_menu_pressed_item() noexcept {
  return g_application.top_menu_pressed_item();
}

const char* cc_engine_window_title() noexcept { return g_application.window_title(); }

const char* cc_engine_presentation_asset() noexcept {
  return text_or_empty(g_application.presentation_asset());
}

const char* cc_engine_menu_asset() noexcept { return g_application.menu_asset(); }

const char* cc_engine_active_video_asset() noexcept {
  return text_or_empty(g_application.active_video_asset());
}

std::int32_t cc_engine_active_video_x() noexcept {
  return g_application.active_video_rect().x;
}

std::int32_t cc_engine_active_video_y() noexcept {
  return g_application.active_video_rect().y;
}

std::int32_t cc_engine_active_video_width() noexcept {
  return g_application.active_video_rect().width;
}

std::int32_t cc_engine_active_video_height() noexcept {
  return g_application.active_video_rect().height;
}

void cc_engine_set_focus(std::int32_t focused) noexcept {
  g_application.set_focus(focused != 0);
}

void cc_engine_set_pointer(std::int32_t x, std::int32_t y) noexcept {
  g_application.set_pointer(x, y);
}

std::int32_t cc_engine_hovered_menu() noexcept { return g_application.hovered_menu(); }

std::int32_t cc_engine_pressed_menu() noexcept { return g_application.pressed_menu(); }

std::int32_t cc_engine_speed_multiplier() noexcept {
  return g_application.speed_multiplier();
}

void cc_engine_pointer_down() noexcept { g_application.pointer_down(); }

void cc_engine_pointer_up() noexcept { g_application.pointer_up(); }

void cc_engine_cancel_pointer() noexcept { g_application.cancel_pointer(); }

std::int32_t cc_engine_take_command() noexcept { return g_application.take_command(); }

std::int32_t cc_engine_take_pointer_consumed() noexcept {
  return g_application.take_pointer_consumed() ? 1 : 0;
}

std::int32_t cc_engine_story_load(const std::uint8_t* data, std::int32_t size) noexcept {
  g_story_error.clear();
  return g_application.story().load(data, static_cast<std::size_t>(size),
                                   std::addressof(g_story_error)) ? 1 : 0;
}

std::int32_t cc_engine_story_load_queued(const std::uint8_t* data,
                                         std::int32_t size) noexcept {
  g_story_error.clear();
  return g_application.load_queued_story(data, static_cast<std::size_t>(size),
                                         std::addressof(g_story_error))
             ? 1
             : 0;
}

const char* cc_engine_story_error() noexcept { return g_story_error.c_str(); }

std::int32_t cc_engine_story_selector() noexcept {
  return g_application.story_selector();
}

std::int32_t cc_engine_queued_story_selector() noexcept {
  return g_application.queued_story_selector();
}

const char* cc_engine_queued_story_asset() noexcept {
  return g_application.queued_story_asset();
}

std::int32_t cc_engine_story_loaded() noexcept {
  return g_application.story().loaded() ? 1 : 0;
}

std::int32_t cc_engine_story_started() noexcept {
  return g_application.story().started() ? 1 : 0;
}

std::int32_t cc_engine_story_scene_ready() noexcept {
  return g_application.story().scene_ready() ? 1 : 0;
}

std::int32_t cc_engine_story_dialogue_visible() noexcept {
  return g_application.story().dialogue_visible() ? 1 : 0;
}

std::int32_t cc_engine_story_choice_visible() noexcept {
  return g_application.story().choice_visible() ? 1 : 0;
}

std::int32_t cc_engine_story_complete() noexcept {
  return g_application.story().complete() ? 1 : 0;
}

std::int32_t cc_engine_story_unsupported_opcode() noexcept {
  return g_application.story().unsupported_opcode();
}

std::int32_t cc_engine_story_map_resource() noexcept {
  return g_application.story().map_resource();
}

std::int32_t cc_engine_story_palette_resource() noexcept {
  return g_application.story().palette_resource();
}

std::int32_t cc_engine_story_pmap_resource() noexcept {
  return g_application.story().pmap_resource();
}

std::int32_t cc_engine_story_scene_mode() noexcept {
  return g_application.story().scene_mode();
}

std::int32_t cc_engine_story_gauge() noexcept {
  return g_application.story().gauge();
}

std::int32_t cc_engine_story_scenario_record_unit(std::int32_t index) noexcept {
  return static_cast<std::int32_t>(
      g_application.story().scenario_record_unit_id(index));
}

std::int32_t cc_engine_story_party_identity(std::int32_t index) noexcept {
  return static_cast<std::int32_t>(g_application.story().party_identity(index));
}

std::int32_t cc_engine_story_party_selection_pending() noexcept {
  return g_application.story().party_selection_pending() ? 1 : 0;
}

std::int32_t cc_engine_story_effect_count() noexcept {
  return g_application.story().effect_count();
}

std::int32_t cc_engine_story_effect_actor(std::int32_t index) noexcept {
  return static_cast<std::int32_t>(g_application.story().effect(index).actor_id);
}

std::int32_t cc_engine_story_effect_kind(std::int32_t index) noexcept {
  return g_application.story().effect(index).kind;
}

std::int32_t cc_engine_story_effect_value(std::int32_t index) noexcept {
  return g_application.story().effect(index).value;
}

std::int32_t cc_engine_story_action_count() noexcept {
  return g_application.story().action_count();
}

std::int32_t cc_engine_story_action_unit(std::int32_t index) noexcept {
  return g_application.story().action(index).unit_id;
}

std::int32_t cc_engine_story_action_value(std::int32_t index) noexcept {
  return g_application.story().action(index).action;
}

std::int32_t cc_engine_story_retirement_count() noexcept {
  return g_application.story().retirement_count();
}

std::int32_t cc_engine_story_retirement_actor(std::int32_t index) noexcept {
  return g_application.story().retirement(index).actor_id;
}

std::int32_t cc_engine_story_orientation_count() noexcept {
  return g_application.story().orientation_count();
}

std::int32_t cc_engine_story_orientation_actor(std::int32_t index) noexcept {
  return g_application.story().orientation(index).actor_id;
}

const char* cc_engine_story_scenario_text() noexcept {
  return g_application.story().scenario_text();
}

std::int32_t cc_engine_story_scenario_text_size() noexcept {
  return g_application.story().scenario_text_size();
}

std::int32_t cc_engine_story_actor_count() noexcept {
  return g_application.story().actor_count();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_save_level() noexcept {
  return g_application.story().save_level();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_save_map_id() noexcept {
  return g_application.story().save_map_id();
}

EMSCRIPTEN_KEEPALIVE const std::uint8_t* cc_engine_story_character_bytes(
    std::int32_t index) noexcept {
  return g_application.story().character_bytes(index);
}

EMSCRIPTEN_KEEPALIVE const std::uint8_t* cc_engine_story_battle_actor_bytes(
    std::int32_t slot) noexcept {
  return g_application.story().battle_actor_bytes(slot);
}

EMSCRIPTEN_KEEPALIVE const std::uint8_t* cc_engine_story_battle_occupancy_bytes()
    noexcept {
  return g_application.story().battle_occupancy_bytes();
}

EMSCRIPTEN_KEEPALIVE const std::uint8_t* cc_engine_story_scenario_record_bytes(
    std::int32_t index) noexcept {
  return g_application.story().scenario_record_bytes(index);
}

EMSCRIPTEN_KEEPALIVE std::uint32_t cc_engine_story_script_flag(
    std::int32_t index) noexcept {
  return g_application.story().script_flag(index);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_import_save_characters(
    const std::uint8_t* data, std::int32_t size) noexcept {
  return g_application.story().import_native_save_characters(
      data, static_cast<std::size_t>(size)) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_import_save_battle(
    const std::uint8_t* actors, std::int32_t actor_size,
    const std::uint8_t* occupancy, std::int32_t occupancy_size) noexcept {
  return g_application.story().import_native_save_battle(
      actors, static_cast<std::size_t>(actor_size), occupancy,
      static_cast<std::size_t>(occupancy_size)) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t
cc_engine_story_import_save_scenario_records(
    const std::uint8_t* data, std::int32_t size) noexcept {
  return g_application.story().import_native_save_scenario_records(
      data, static_cast<std::size_t>(size)) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_import_save_script_flags(
    const std::uint8_t* data, std::int32_t size) noexcept {
  return g_application.story().import_native_save_script_flags(
      data, static_cast<std::size_t>(size)) ? 1 : 0;
}

std::int32_t cc_engine_story_actor_active(std::int32_t index) noexcept {
  return g_application.story().actor(index).active ? 1 : 0;
}

std::int32_t cc_engine_story_actor_unit(std::int32_t index) noexcept {
  return g_application.story().actor(index).unit_id;
}

std::int32_t cc_engine_story_actor_resource(std::int32_t index) noexcept {
  return g_application.story().actor(index).resource;
}

std::int32_t cc_engine_story_actor_direction(std::int32_t index) noexcept {
  return g_application.story().actor(index).direction;
}

std::int32_t cc_engine_story_actor_frame(std::int32_t index) noexcept {
  return g_application.story().actor(index).frame;
}

std::int32_t cc_engine_story_actor_x(std::int32_t index) noexcept {
  return g_application.story().actor(index).screen_x;
}

std::int32_t cc_engine_story_actor_y(std::int32_t index) noexcept {
  return g_application.story().actor(index).screen_y;
}

std::int32_t cc_engine_story_actor_cell_x(std::int32_t index) noexcept {
  return g_application.story().actor(index).cell_x;
}

std::int32_t cc_engine_story_actor_cell_y(std::int32_t index) noexcept {
  return g_application.story().actor(index).cell_y;
}

std::int32_t cc_engine_story_dialogue_portrait() noexcept {
  return g_application.story().dialogue_portrait();
}

std::int32_t cc_engine_story_dialogue_pane_right() noexcept {
  return g_application.story().dialogue_left_pane() ? 0 : 1;
}

std::int32_t cc_engine_story_dialogue_x() noexcept {
  return g_application.story().dialogue_panel_x();
}

std::int32_t cc_engine_story_dialogue_y() noexcept {
  return g_application.story().dialogue_panel_y();
}

std::int32_t cc_engine_story_dialogue_width() noexcept {
  return g_application.story().dialogue_panel_width();
}

std::int32_t cc_engine_story_dialogue_height() noexcept {
  return g_application.story().dialogue_panel_height();
}

const char* cc_engine_story_dialogue_speaker() noexcept {
  return text_or_empty(g_application.story().dialogue_speaker());
}

const char* cc_engine_story_dialogue_text() noexcept {
  return text_or_empty(g_application.story().dialogue_text());
}

std::int32_t cc_engine_story_dialogue_speaker_size() noexcept {
  return static_cast<std::int32_t>(std::strlen(cc_engine_story_dialogue_speaker()));
}

std::int32_t cc_engine_story_dialogue_text_size() noexcept {
  return static_cast<std::int32_t>(std::strlen(cc_engine_story_dialogue_text()));
}

void cc_engine_story_advance() noexcept { g_application.story().advance_dialogue(); }

std::int32_t cc_engine_story_choice_count() noexcept {
  return g_application.story().choice_count();
}

std::int32_t cc_engine_story_choice_portrait() noexcept {
  return g_application.story().choice_portrait();
}

std::int32_t cc_engine_story_choice_hovered() noexcept {
  return g_application.story().choice_hovered();
}

std::int32_t cc_engine_story_choice_pressed() noexcept {
  return g_application.story().choice_pressed();
}

std::int32_t cc_engine_story_selected_choice() noexcept {
  return g_application.story().selected_choice();
}

const char* cc_engine_story_choice_text(std::int32_t index) noexcept {
  return text_or_empty(g_application.story().choice_text(index));
}

std::int32_t cc_engine_story_choice_text_size(std::int32_t index) noexcept {
  return g_application.story().choice_text_size(index);
}

std::int32_t cc_engine_story_load_battle_data(const std::uint8_t* data,
                                               std::int32_t size) noexcept {
  g_story_error.clear();
  return g_application.story().load_battle_data(
             data, static_cast<std::size_t>(size), std::addressof(g_story_error))
             ? 1
             : 0;
}

std::int32_t cc_engine_story_load_effect_learning(
    const std::uint8_t* data, std::int32_t size) noexcept {
  return g_application.story().load_effect_learning(
             data, static_cast<std::size_t>(size))
             ? 1
             : 0;
}

void cc_engine_story_set_battle_map(std::uint16_t width,
                                    std::uint16_t height) noexcept {
  g_application.story().set_battle_map(width, height);
}

std::int32_t cc_engine_story_load_battle_terrain(
    const std::uint8_t* data, std::int32_t size, std::uint16_t width,
    std::uint16_t height) noexcept {
  return g_application.story().load_battle_terrain(
             data, static_cast<std::size_t>(size), width, height)
             ? 1
             : 0;
}

std::int32_t cc_engine_story_battle_width() noexcept {
  return g_application.story().battle_width();
}

std::int32_t cc_engine_story_battle_height() noexcept {
  return g_application.story().battle_height();
}

std::int32_t cc_engine_story_battle_actor_count() noexcept {
  return static_cast<std::int32_t>(caocao::game::StoryRuntime::kBattleActorCount);
}

std::int32_t cc_engine_story_battle_actor_unit(std::int32_t slot) noexcept {
  return g_application.story().battle_actor(slot).unit_id;
}

std::int32_t cc_engine_story_battle_actor_selection(std::int32_t slot) noexcept {
  return g_application.story().battle_actor(slot).selection;
}

std::int32_t cc_engine_story_battle_actor_status(std::int32_t slot) noexcept {
  return g_application.story().battle_actor(slot).status_class;
}

std::int32_t cc_engine_story_battle_actor_render_mode(std::int32_t slot) noexcept {
  return g_application.story().battle_actor(slot).render_mode;
}

std::int32_t cc_engine_story_battle_actor_x(std::int32_t slot) noexcept {
  return g_application.story().battle_actor(slot).x;
}

std::int32_t cc_engine_story_battle_actor_y(std::int32_t slot) noexcept {
  return g_application.story().battle_actor(slot).y;
}

std::int32_t cc_engine_story_battle_actor_flags(std::int32_t slot) noexcept {
  return g_application.story().battle_actor(slot).flags;
}

std::int32_t cc_engine_story_battle_actor_direction(std::int32_t slot) noexcept {
  return g_application.story().battle_actor(slot).direction;
}

std::int32_t cc_engine_story_battle_actor_action(std::int32_t slot) noexcept {
  return g_application.story().battle_actor(slot).action_mode;
}

std::int32_t cc_engine_story_battle_actor_class(std::int32_t slot) noexcept {
  return g_application.story().battle_actor(slot).class_id;
}

std::int32_t cc_engine_story_battle_actor_level(std::int32_t slot) noexcept {
  return g_application.story().battle_actor(slot).level;
}

std::int32_t cc_engine_story_battle_actor_hp(std::int32_t slot) noexcept {
  return static_cast<std::int32_t>(g_application.story().battle_actor(slot).hp);
}

std::int32_t cc_engine_story_battle_actor_max_hp(std::int32_t slot) noexcept {
  return static_cast<std::int32_t>(g_application.story().battle_actor(slot).max_hp);
}

std::int32_t cc_engine_story_battle_actor_mp(std::int32_t slot) noexcept {
  return static_cast<std::int32_t>(g_application.story().battle_actor(slot).mp);
}

std::int32_t cc_engine_story_battle_actor_max_mp(std::int32_t slot) noexcept {
  return static_cast<std::int32_t>(g_application.story().battle_actor(slot).max_mp);
}

std::int32_t cc_engine_story_battle_actor_resource(std::int32_t slot) noexcept {
  return g_application.story().battle_actor(slot).resource;
}

std::int32_t cc_engine_story_battle_actor_equipment(std::int32_t slot,
                                                     std::int32_t index) noexcept {
  return index >= 0 && index < 3
             ? g_application.story().battle_actor(slot).equipment[index]
             : 0xff;
}

std::int32_t cc_engine_story_battle_occupancy(std::int32_t index) noexcept {
  return g_application.story().battle_occupancy(index);
}

std::int32_t cc_engine_story_battle_hover_x() noexcept {
  return g_application.story().battle_hover_x();
}

std::int32_t cc_engine_story_battle_hover_y() noexcept {
  return g_application.story().battle_hover_y();
}

std::int32_t cc_engine_story_battle_hover_slot() noexcept {
  return g_application.story().battle_hover_slot();
}

std::int32_t cc_engine_story_battle_selected_slot() noexcept {
  return g_application.story().battle_selected_slot();
}

std::int32_t cc_engine_story_battle_phase() noexcept {
  return g_application.story().battle_phase();
}

std::int32_t cc_engine_story_battle_camera_x() noexcept {
  return g_application.story().battle_camera_x();
}

std::int32_t cc_engine_story_battle_camera_y() noexcept {
  return g_application.story().battle_camera_y();
}

std::int32_t cc_engine_story_battle_camera_rectangle_active() noexcept {
  return g_application.story().battle_camera_rectangle_active() ? 1 : 0;
}

std::int32_t cc_engine_story_apply_camera_rectangle(
    std::int32_t left, std::int32_t top, std::int32_t right,
    std::int32_t bottom, std::int32_t mode) noexcept {
  return g_application.story().apply_native_camera_rectangle(
             static_cast<std::uint16_t>(left),
             static_cast<std::uint16_t>(top),
             static_cast<std::uint16_t>(right),
             static_cast<std::uint16_t>(bottom),
             static_cast<std::uint16_t>(mode))
             ? 1
             : 0;
}

std::int32_t cc_engine_story_battle_range_flash_active() noexcept {
  return g_application.story().battle_range_flash_active() ? 1 : 0;
}

std::int32_t cc_engine_story_battle_range_flash_visible() noexcept {
  return g_application.story().battle_range_flash_visible() ? 1 : 0;
}

std::int32_t cc_engine_story_battle_range_flash_phase() noexcept {
  return g_application.story().battle_range_flash_phase();
}

std::int32_t cc_engine_story_battle_range_flash_left() noexcept {
  return g_application.story().battle_range_flash_left();
}

std::int32_t cc_engine_story_battle_range_flash_top() noexcept {
  return g_application.story().battle_range_flash_top();
}

std::int32_t cc_engine_story_battle_range_flash_right() noexcept {
  return g_application.story().battle_range_flash_right();
}

std::int32_t cc_engine_story_battle_range_flash_bottom() noexcept {
  return g_application.story().battle_range_flash_bottom();
}

std::int32_t cc_engine_story_battle_move_cell(std::int32_t index) noexcept {
  return g_application.story().battle_move_cell(index);
}

std::int32_t cc_engine_story_battle_attack_cell(std::int32_t index) noexcept {
  return g_application.story().battle_attack_cell(index);
}

std::int32_t cc_engine_story_battle_actor_draw_x(std::int32_t slot) noexcept {
  return g_application.story().battle_actor_draw_x(slot);
}

std::int32_t cc_engine_story_battle_actor_draw_y(std::int32_t slot) noexcept {
  return g_application.story().battle_actor_draw_y(slot);
}

std::int32_t cc_engine_story_battle_actor_frame(std::int32_t slot) noexcept {
  return g_application.story().battle_actor_frame(slot);
}

std::int32_t cc_engine_story_battle_actor_experience(std::int32_t slot) noexcept {
  return g_application.story().battle_actor_experience(slot);
}

std::int32_t cc_engine_story_battle_actor_attribute(std::int32_t slot,
                                                     std::int32_t attribute) noexcept {
  return g_application.story().battle_actor_attribute(slot, attribute);
}

const char* cc_engine_story_battle_actor_name(std::int32_t slot) noexcept {
  return g_application.story().battle_actor_name(slot);
}

std::int32_t cc_engine_story_battle_actor_name_size(std::int32_t slot) noexcept {
  return g_application.story().battle_actor_name_size(slot);
}

std::int32_t cc_engine_story_battle_unit_information_visible() noexcept {
  return g_application.story().battle_unit_information_visible() ? 1 : 0;
}

std::int32_t cc_engine_story_battle_unit_information_slot() noexcept {
  return g_application.story().battle_unit_information_slot();
}

std::int32_t cc_engine_story_battle_unit_information_x() noexcept {
  return g_application.story().battle_unit_information_x();
}

std::int32_t cc_engine_story_battle_unit_information_y() noexcept {
  return g_application.story().battle_unit_information_y();
}

std::int32_t cc_engine_story_battle_unit_information_terrain() noexcept {
  return g_application.story().battle_unit_information_terrain();
}

std::int32_t cc_engine_story_battle_unit_information_adaptation() noexcept {
  return g_application.story().battle_unit_information_adaptation();
}

std::int32_t cc_engine_story_battle_unit_information_experience() noexcept {
  return g_application.story().battle_unit_information_experience();
}

std::int32_t cc_engine_story_battle_unit_information_footer_kind() noexcept {
  return g_application.story().battle_unit_information_footer_kind();
}

const char* cc_engine_story_battle_unit_information_name() noexcept {
  return text_or_empty(g_application.story().battle_unit_information_name());
}

std::int32_t cc_engine_story_battle_unit_information_name_size() noexcept {
  return g_application.story().battle_unit_information_name_size();
}

std::int32_t cc_engine_story_battle_action_menu_visible() noexcept {
  return g_application.story().battle_action_menu_visible() ? 1 : 0;
}

std::int32_t cc_engine_story_battle_action_menu_x() noexcept {
  return g_application.story().battle_action_menu_x();
}

std::int32_t cc_engine_story_battle_action_menu_y() noexcept {
  return g_application.story().battle_action_menu_y();
}

std::int32_t cc_engine_story_battle_action_menu_hovered() noexcept {
  return g_application.story().battle_action_menu_hovered();
}

std::int32_t cc_engine_story_battle_action_menu_pressed() noexcept {
  return g_application.story().battle_action_menu_pressed();
}

std::int32_t cc_engine_story_battle_action_menu_enabled(
    std::int32_t control_id) noexcept {
  return g_application.story().battle_action_menu_control_enabled(control_id)
             ? 1
             : 0;
}

std::int32_t cc_engine_story_class_attack_range(
    std::int32_t class_id) noexcept {
  return g_application.story().class_attack_range(class_id);
}

std::int32_t cc_engine_story_set_class_attack_range(
    std::int32_t class_id, std::int32_t range) noexcept {
  return g_application.story().set_class_attack_range(class_id, range) ? 1 : 0;
}

std::int32_t cc_engine_story_class_count() noexcept {
  return caocao::game::StoryRuntime::kClassCount;
}

std::int32_t cc_engine_story_item_count() noexcept {
  return g_application.story().item_count();
}

std::int32_t cc_engine_story_item_category(std::int32_t item_id) noexcept {
  return g_application.story().item_category(item_id);
}

std::int32_t cc_engine_story_terrain_adaptation(
    std::int32_t movement_type, std::int32_t terrain_id) noexcept {
  return g_application.story().terrain_adaptation(movement_type, terrain_id);
}

std::int32_t cc_engine_story_terrain_cost(
    std::int32_t movement_type, std::int32_t terrain_id) noexcept {
  return g_application.story().terrain_cost(movement_type, terrain_id);
}

std::int32_t cc_engine_native_dialog_resource() noexcept {
  return g_application.native_dialog_resource();
}

std::int32_t cc_engine_native_dialog_tab() noexcept {
  return g_application.native_dialog_tab();
}

std::int32_t cc_engine_native_dialog_x() noexcept {
  return g_application.native_dialog_rect().x;
}

std::int32_t cc_engine_native_dialog_y() noexcept {
  return g_application.native_dialog_rect().y;
}

std::int32_t cc_engine_native_dialog_width() noexcept {
  return g_application.native_dialog_rect().width;
}

std::int32_t cc_engine_native_dialog_height() noexcept {
  return g_application.native_dialog_rect().height;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_native_dialog_message_x() noexcept {
  return g_application.native_dialog_message_rect().x;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_native_dialog_message_y() noexcept {
  return g_application.native_dialog_message_rect().y;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_native_dialog_message_width() noexcept {
  return g_application.native_dialog_message_rect().width;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_native_dialog_message_height() noexcept {
  return g_application.native_dialog_message_rect().height;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_native_dialog_confirm_button_x() noexcept {
  return g_application.native_dialog_confirm_button_rect().x;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_native_dialog_confirm_button_y() noexcept {
  return g_application.native_dialog_confirm_button_rect().y;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_native_dialog_confirm_button_width() noexcept {
  return g_application.native_dialog_confirm_button_rect().width;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_native_dialog_confirm_button_height() noexcept {
  return g_application.native_dialog_confirm_button_rect().height;
}

std::int32_t cc_engine_native_dialog_hovered_control() noexcept {
  return g_application.native_dialog_hovered_control();
}

std::int32_t cc_engine_native_dialog_pressed_control() noexcept {
  return g_application.native_dialog_pressed_control();
}

std::int32_t cc_engine_native_dialog_roster_friendly() noexcept {
  return g_application.native_dialog_roster_friendly() ? 1 : 0;
}

std::int32_t cc_engine_native_dialog_list_count() noexcept {
  return g_application.native_dialog_row_count();
}

std::int32_t cc_engine_native_dialog_list_slot(std::int32_t row) noexcept {
  return g_application.native_dialog_row_slot(row);
}

std::int32_t cc_engine_native_dialog_list_hovered_row() noexcept {
  return g_application.native_dialog_hovered_row();
}

std::int32_t cc_engine_native_dialog_list_selected_row() noexcept {
  return g_application.native_dialog_selected_row();
}

std::int32_t cc_engine_native_dialog_list_scroll_row() noexcept {
  return g_application.native_dialog_list_scroll_row();
}

std::int32_t cc_engine_native_dialog_list_visible_rows() noexcept {
  return g_application.native_dialog_list_visible_rows();
}

void cc_engine_scroll_native_dialog_list(std::int32_t rows) noexcept {
  g_application.scroll_native_dialog_list(rows);
}

EMSCRIPTEN_KEEPALIVE const char* cc_engine_native_dialog_title() noexcept {
  return g_application.native_dialog_title();
}

EMSCRIPTEN_KEEPALIVE const char* cc_engine_native_dialog_prompt() noexcept {
  return g_application.native_dialog_prompt();
}

EMSCRIPTEN_KEEPALIVE const char* cc_engine_native_dialog_confirm_message() noexcept {
  return g_application.native_dialog_confirm_message();
}

EMSCRIPTEN_KEEPALIVE const char* cc_engine_native_dialog_message() noexcept {
  return g_application.native_dialog_message();
}

EMSCRIPTEN_KEEPALIVE void cc_engine_set_native_save_slot(
    std::int32_t slot, std::int32_t version, std::int32_t level,
    std::int32_t mode, std::int32_t turn, const char* title,
    const char* battle_name) noexcept {
  g_application.set_native_save_slot(slot, version, level, mode, turn, title,
                                     battle_name);
}

EMSCRIPTEN_KEEPALIVE const char* cc_engine_native_save_slot_description(
    std::int32_t slot) noexcept {
  return g_application.native_save_slot_description(slot);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_native_save_slot_version(
    std::int32_t slot) noexcept {
  return g_application.native_save_slot_version(slot);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_native_save_slot_level(
    std::int32_t slot) noexcept {
  return g_application.native_save_slot_level(slot);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_native_save_slot_mode(
    std::int32_t slot) noexcept {
  return g_application.native_save_slot_mode(slot);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_native_save_slot_turn(
    std::int32_t slot) noexcept {
  return g_application.native_save_slot_turn(slot);
}

EMSCRIPTEN_KEEPALIVE const char* cc_engine_native_save_slot_title(
    std::int32_t slot) noexcept {
  return g_application.native_save_slot_title(slot);
}

EMSCRIPTEN_KEEPALIVE const char* cc_engine_native_save_slot_battle_name(
    std::int32_t slot) noexcept {
  return g_application.native_save_slot_battle_name(slot);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_take_native_storage_request() noexcept {
  return g_application.take_native_storage_request();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_native_storage_request_slot() noexcept {
  return g_application.native_storage_request_slot();
}

EMSCRIPTEN_KEEPALIVE void cc_engine_finish_native_storage_request(
    std::int32_t success) noexcept {
  g_application.finish_native_storage_request(success != 0);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_take_close_request() noexcept {
  return g_application.take_close_request() ? 1 : 0;
}

std::int32_t cc_engine_class_editor_visible() noexcept {
  return g_application.class_editor_visible() ? 1 : 0;
}

std::int32_t cc_engine_class_editor_x() noexcept {
  return g_application.class_editor_rect().x;
}

std::int32_t cc_engine_class_editor_y() noexcept {
  return g_application.class_editor_rect().y;
}

std::int32_t cc_engine_class_editor_width() noexcept {
  return g_application.class_editor_rect().width;
}

std::int32_t cc_engine_class_editor_height() noexcept {
  return g_application.class_editor_rect().height;
}

std::int32_t cc_engine_class_editor_class_count() noexcept {
  return g_application.class_editor_class_count();
}

std::int32_t cc_engine_class_editor_selected_class() noexcept {
  return g_application.class_editor_selected_class();
}

std::int32_t cc_engine_class_editor_hovered_row() noexcept {
  return g_application.class_editor_hovered_row();
}

std::int32_t cc_engine_class_editor_scroll_row() noexcept {
  return g_application.class_editor_scroll_row();
}

std::int32_t cc_engine_class_editor_visible_rows() noexcept {
  return g_application.class_editor_list_visible_rows();
}

std::int32_t cc_engine_class_editor_hovered_control() noexcept {
  return g_application.class_editor_hovered_control();
}

std::int32_t cc_engine_class_editor_pressed_control() noexcept {
  return g_application.class_editor_pressed_control();
}

void cc_engine_scroll_class_editor(std::int32_t rows) noexcept {
  g_application.scroll_class_editor(rows);
}

void cc_engine_close_class_editor() noexcept {
  g_application.close_class_editor();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_settings_visible() noexcept {
  return g_application.settings_visible() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_settings_x() noexcept {
  return g_application.settings_window_rect().x;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_settings_y() noexcept {
  return g_application.settings_window_rect().y;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_settings_width() noexcept {
  return g_application.settings_window_rect().width;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_settings_height() noexcept {
  return g_application.settings_window_rect().height;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_settings_client_x() noexcept {
  return g_application.settings_window_rect().x + 8;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_settings_client_y() noexcept {
  return g_application.settings_window_rect().y + 31;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_settings_control_x(std::int32_t control) noexcept {
  return g_application.settings_control_rect(control).x;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_settings_control_y(std::int32_t control) noexcept {
  return g_application.settings_control_rect(control).y;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_settings_control_width(std::int32_t control) noexcept {
  return g_application.settings_control_rect(control).width;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_settings_control_height(std::int32_t control) noexcept {
  return g_application.settings_control_rect(control).height;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_settings_checked(std::int32_t control) noexcept {
  return g_application.settings_checked(control) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_settings_message_speed() noexcept {
  return g_application.settings_message_speed();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_settings_movement_speed() noexcept {
  return g_application.settings_movement_speed();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_settings_dialogue_pattern() noexcept {
  return g_application.settings_dialogue_pattern();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_settings_hovered_control() noexcept {
  return g_application.settings_hovered_control();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_settings_pressed_control() noexcept {
  return g_application.settings_pressed_control();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_settings_combo_open() noexcept {
  return g_application.settings_combo_open() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_settings_combo_hovered_row() noexcept {
  return g_application.settings_combo_hovered_row();
}

void cc_engine_story_pointer_secondary() noexcept {
  g_application.story().pointer_secondary();
}

std::int32_t cc_engine_take_audio() noexcept {
  return g_application.take_audio(g_last_audio) ? 1 : 0;
}

std::int32_t cc_engine_audio_type() noexcept {
  return static_cast<std::int32_t>(g_last_audio.type);
}

const char* cc_engine_audio_asset() noexcept { return text_or_empty(g_last_audio.asset); }

std::int32_t cc_engine_audio_id() noexcept { return g_last_audio.id; }

std::int32_t cc_engine_audio_loop() noexcept { return g_last_audio.loop ? 1 : 0; }

}  // extern "C"
