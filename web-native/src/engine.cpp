#include <caocao/startup_application.hpp>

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

void cc_engine_pointer_down() noexcept { g_application.pointer_down(); }

void cc_engine_pointer_up() noexcept { g_application.pointer_up(); }

void cc_engine_cancel_pointer() noexcept { g_application.cancel_pointer(); }

std::int32_t cc_engine_take_command() noexcept { return g_application.take_command(); }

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
