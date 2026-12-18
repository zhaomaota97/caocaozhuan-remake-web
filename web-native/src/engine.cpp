#include <caocao/startup_application.hpp>

#include <emscripten.h>

#include <cstdint>
#include <cstring>
#include <memory>
#include <string>
#include <vector>

namespace {

caocao::game::StartupApplication g_application;
caocao::game::AudioCommand g_last_audio{};
std::string g_story_error;
std::vector<std::uint8_t> g_save_state;

const char* text_or_empty(const char* text) noexcept { return text != nullptr ? text : ""; }
const char* text_or_empty(const std::uint8_t* text) noexcept {
  return text != nullptr ? reinterpret_cast<const char*>(text) : "";
}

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

EMSCRIPTEN_KEEPALIVE void cc_engine_set_host_viewport(
    std::int32_t width, std::int32_t height) noexcept {
  g_application.set_host_viewport(width, height);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_auto_maximized() noexcept {
  return g_application.auto_maximized() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_view_width() noexcept {
  return g_application.story().battle_view_width();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_view_height() noexcept {
  return g_application.story().battle_view_height();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_view_top() noexcept {
  return caocao::game::StoryRuntime::kBattleViewportTop;
}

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

std::int32_t cc_engine_top_menu_label_size(std::int32_t index) noexcept {
  return g_application.top_menu_label_size(index);
}

std::int32_t cc_engine_top_menu_root_state(std::int32_t index) noexcept {
  return g_application.top_menu_root_state(index);
}

std::int32_t cc_engine_top_menu_open_root() noexcept {
  return g_application.top_menu_open_root();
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

std::int32_t cc_engine_top_menu_item_count(std::int32_t root) noexcept {
  return g_application.top_menu_item_count(root);
}

std::int32_t cc_engine_top_menu_item_x(std::int32_t root,
                                       std::int32_t index) noexcept {
  return g_application.top_menu_item_rect(root, index).x;
}

std::int32_t cc_engine_top_menu_item_y(std::int32_t root,
                                       std::int32_t index) noexcept {
  return g_application.top_menu_item_rect(root, index).y;
}

std::int32_t cc_engine_top_menu_item_width(std::int32_t root,
                                           std::int32_t index) noexcept {
  return g_application.top_menu_item_rect(root, index).width;
}

std::int32_t cc_engine_top_menu_item_height(std::int32_t root,
                                            std::int32_t index) noexcept {
  return g_application.top_menu_item_rect(root, index).height;
}

std::int32_t cc_engine_top_menu_item_command(std::int32_t root,
                                             std::int32_t index) noexcept {
  return g_application.top_menu_item_command(root, index);
}

std::int32_t cc_engine_top_menu_item_state(std::int32_t root,
                                           std::int32_t index) noexcept {
  return g_application.top_menu_item_state(root, index);
}

const char* cc_engine_top_menu_item_label(std::int32_t root,
                                          std::int32_t index) noexcept {
  return g_application.top_menu_item_label(root, index);
}

std::int32_t cc_engine_top_menu_item_label_size(std::int32_t root,
                                                std::int32_t index) noexcept {
  return g_application.top_menu_item_label_size(root, index);
}

std::int32_t cc_engine_top_menu_item_checked(std::int32_t root,
                                             std::int32_t index) noexcept {
  return g_application.top_menu_item_checked(root, index) ? 1 : 0;
}

void cc_engine_set_playback_rate(std::int32_t rate) noexcept {
  g_application.set_playback_rate(rate);
}

std::int32_t cc_engine_native_dialog_visible() noexcept {
  return g_application.native_dialog_visible() ? 1 : 0;
}

std::int32_t cc_engine_native_dialog_resource() noexcept {
  return g_application.native_dialog_resource();
}

std::int32_t cc_engine_native_dialog_hovered_control() noexcept {
  return g_application.native_dialog_hovered_control();
}

std::int32_t cc_engine_native_dialog_pressed_control() noexcept {
  return g_application.native_dialog_pressed_control();
}

std::int32_t cc_engine_native_dialog_close_pressed() noexcept {
  return g_application.native_dialog_close_pressed() ? 1 : 0;
}

std::int32_t cc_engine_native_dialog_has_close_button() noexcept {
  return g_application.native_dialog_has_close_button() ? 1 : 0;
}

std::int32_t cc_engine_small_map_visible() noexcept {
  return g_application.small_map_visible() ? 1 : 0;
}

std::int32_t cc_engine_small_map_window_x() noexcept {
  return g_application.small_map_window_rect().x;
}

std::int32_t cc_engine_small_map_window_y() noexcept {
  return g_application.small_map_window_rect().y;
}

std::int32_t cc_engine_small_map_window_width() noexcept {
  return g_application.small_map_window_rect().width;
}

std::int32_t cc_engine_small_map_window_height() noexcept {
  return g_application.small_map_window_rect().height;
}

std::int32_t cc_engine_small_map_client_x() noexcept {
  return g_application.small_map_client_rect().x;
}

std::int32_t cc_engine_small_map_client_y() noexcept {
  return g_application.small_map_client_rect().y;
}

std::int32_t cc_engine_small_map_client_width() noexcept {
  return g_application.small_map_client_rect().width;
}

std::int32_t cc_engine_small_map_client_height() noexcept {
  return g_application.small_map_client_rect().height;
}

std::int32_t cc_engine_small_map_viewport_x() noexcept {
  return g_application.small_map_viewport_rect().x;
}

std::int32_t cc_engine_small_map_viewport_y() noexcept {
  return g_application.small_map_viewport_rect().y;
}

std::int32_t cc_engine_small_map_viewport_width() noexcept {
  return g_application.small_map_viewport_rect().width;
}

std::int32_t cc_engine_small_map_viewport_height() noexcept {
  return g_application.small_map_viewport_rect().height;
}

std::int32_t cc_engine_small_map_close_x() noexcept {
  return g_application.small_map_close_rect().x;
}

std::int32_t cc_engine_small_map_close_y() noexcept {
  return g_application.small_map_close_rect().y;
}

std::int32_t cc_engine_small_map_close_width() noexcept {
  return g_application.small_map_close_rect().width;
}

std::int32_t cc_engine_small_map_close_height() noexcept {
  return g_application.small_map_close_rect().height;
}

std::int32_t cc_engine_small_map_dragging() noexcept {
  return g_application.small_map_dragging() ? 1 : 0;
}

std::int32_t cc_engine_small_map_close_hovered() noexcept {
  return g_application.small_map_close_hovered() ? 1 : 0;
}

std::int32_t cc_engine_small_map_close_pressed() noexcept {
  return g_application.small_map_close_pressed() ? 1 : 0;
}

void cc_engine_set_small_map_pointer(std::int32_t x,
                                     std::int32_t y) noexcept {
  g_application.set_small_map_pointer(x, y);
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

std::int32_t cc_engine_native_dialog_client_x() noexcept {
  return g_application.native_dialog_client_rect().x;
}

std::int32_t cc_engine_native_dialog_client_y() noexcept {
  return g_application.native_dialog_client_rect().y;
}

std::int32_t cc_engine_native_dialog_client_width() noexcept {
  return g_application.native_dialog_client_rect().width;
}

std::int32_t cc_engine_native_dialog_client_height() noexcept {
  return g_application.native_dialog_client_rect().height;
}

EMSCRIPTEN_KEEPALIVE void cc_engine_set_native_dialog_message_width(
    std::int32_t width) noexcept {
  g_application.set_native_dialog_message_width(width);
}

std::int32_t cc_engine_native_dialog_confirm_x() noexcept {
  return g_application.native_dialog_confirm_rect().x;
}

std::int32_t cc_engine_native_dialog_confirm_y() noexcept {
  return g_application.native_dialog_confirm_rect().y;
}

std::int32_t cc_engine_native_dialog_confirm_width() noexcept {
  return g_application.native_dialog_confirm_rect().width;
}

std::int32_t cc_engine_native_dialog_confirm_height() noexcept {
  return g_application.native_dialog_confirm_rect().height;
}

std::int32_t cc_engine_native_dialog_cancel_x() noexcept {
  return g_application.native_dialog_cancel_rect().x;
}

std::int32_t cc_engine_native_dialog_cancel_y() noexcept {
  return g_application.native_dialog_cancel_rect().y;
}

std::int32_t cc_engine_native_dialog_cancel_width() noexcept {
  return g_application.native_dialog_cancel_rect().width;
}

std::int32_t cc_engine_native_dialog_cancel_height() noexcept {
  return g_application.native_dialog_cancel_rect().height;
}

std::int32_t cc_engine_native_dialog_control_x(std::int32_t control_id) noexcept {
  return g_application.native_dialog_control_rect(control_id).x;
}

std::int32_t cc_engine_native_dialog_control_y(std::int32_t control_id) noexcept {
  return g_application.native_dialog_control_rect(control_id).y;
}

std::int32_t cc_engine_native_dialog_control_width(
    std::int32_t control_id) noexcept {
  return g_application.native_dialog_control_rect(control_id).width;
}

std::int32_t cc_engine_native_dialog_control_height(
    std::int32_t control_id) noexcept {
  return g_application.native_dialog_control_rect(control_id).height;
}

std::int32_t cc_engine_native_dialog_control_state(
    std::int32_t control_id) noexcept {
  return g_application.native_dialog_control_state(control_id);
}

std::int32_t cc_engine_native_dialog_control_default(
    std::int32_t control_id) noexcept {
  return g_application.native_dialog_control_default(control_id) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_scroll_native_dialog(
    std::int32_t direction) noexcept {
  return g_application.scroll_native_dialog(direction) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_item_overview_tab() noexcept {
  return g_application.item_overview_tab();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_item_overview_row_count() noexcept {
  return g_application.item_overview_row_count();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_item_overview_row_item(
    std::int32_t row) noexcept {
  return g_application.item_overview_row_item(row);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_item_overview_row_owner(
    std::int32_t row) noexcept {
  return g_application.item_overview_row_owner(row);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_item_overview_row_level(
    std::int32_t row) noexcept {
  return g_application.item_overview_row_level(row);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_item_overview_row_experience(
    std::int32_t row) noexcept {
  return g_application.item_overview_row_experience(row);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_item_overview_selected_row() noexcept {
  return g_application.item_overview_selected_row();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_item_overview_scroll_row() noexcept {
  return g_application.item_overview_scroll_row();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_item_overview_hovered_tab() noexcept {
  return g_application.item_overview_hovered_tab();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_item_overview_hovered_row() noexcept {
  return g_application.item_overview_hovered_row();
}

EMSCRIPTEN_KEEPALIVE std::int32_t
cc_engine_item_overview_item_detail_open() noexcept {
  return g_application.item_overview_item_detail_open() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t
cc_engine_item_overview_item_detail_item_id() noexcept {
  return g_application.item_overview_item_detail_item_id();
}

EMSCRIPTEN_KEEPALIVE std::int32_t
cc_engine_item_overview_item_detail_level() noexcept {
  return g_application.item_overview_item_detail_level();
}

EMSCRIPTEN_KEEPALIVE std::int32_t
cc_engine_item_overview_item_detail_experience() noexcept {
  return g_application.item_overview_item_detail_experience();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_terrain_overview_selected_row() noexcept {
  return g_application.terrain_overview_selected_row();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_terrain_overview_scroll_row() noexcept {
  return g_application.terrain_overview_scroll_row();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_terrain_overview_hovered_row() noexcept {
  return g_application.terrain_overview_hovered_row();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_treasure_catalog_hovered_index() noexcept {
  return g_application.treasure_catalog_hovered_index();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_treasure_catalog_scroll_row() noexcept {
  return g_application.treasure_catalog_scroll_row();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_treasure_catalog_detail_index() noexcept {
  return g_application.treasure_catalog_detail_index();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_treasure_catalog_detail_open() noexcept {
  return g_application.treasure_catalog_detail_open() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_roster_overview_friendly() noexcept {
  return g_application.roster_overview_friendly() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_roster_overview_row_count() noexcept {
  return g_application.roster_overview_row_count();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_roster_overview_row_slot(
    std::int32_t row) noexcept {
  return g_application.roster_overview_row_slot(row);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_roster_overview_row_actor_byte(
    std::int32_t row, std::int32_t offset) noexcept {
  return g_application.roster_overview_row_actor_byte(row, offset);
}

EMSCRIPTEN_KEEPALIVE std::int32_t
cc_engine_roster_overview_selected_row() noexcept {
  return g_application.roster_overview_selected_row();
}

EMSCRIPTEN_KEEPALIVE std::int32_t
cc_engine_roster_overview_hovered_row() noexcept {
  return g_application.roster_overview_hovered_row();
}

EMSCRIPTEN_KEEPALIVE std::int32_t
cc_engine_roster_overview_scroll_row() noexcept {
  return g_application.roster_overview_scroll_row();
}

EMSCRIPTEN_KEEPALIVE std::int32_t
cc_engine_roster_overview_sort_column() noexcept {
  return g_application.roster_overview_sort_column();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_unit_info_unit_id() noexcept {
  return g_application.unit_info_unit_id();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_unit_info_roster_row() noexcept {
  return g_application.unit_info_roster_row();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_unit_info_actor_slot() noexcept {
  return g_application.unit_info_actor_slot();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_unit_info_strategy_count(
    std::int32_t slot) noexcept {
  return g_application.story().unit_info_strategy_count(slot);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_unit_info_strategy_effect_id(
    std::int32_t slot, std::int32_t index) noexcept {
  return g_application.story().unit_info_strategy_effect_id(slot, index);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_unit_info_biography_message_id(
    std::int32_t slot) noexcept {
  return g_application.story().unit_info_biography_message_id(slot);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_unit_info_page() noexcept {
  return g_application.unit_info_page();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_unit_info_hovered_item() noexcept {
  return g_application.unit_info_hovered_item();
}

EMSCRIPTEN_KEEPALIVE std::int32_t
cc_engine_unit_info_item_detail_open() noexcept {
  return g_application.unit_info_item_detail_open() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t
cc_engine_unit_info_item_detail_item_id() noexcept {
  return g_application.unit_info_item_detail_item_id();
}

EMSCRIPTEN_KEEPALIVE std::int32_t
cc_engine_unit_info_item_detail_level() noexcept {
  return g_application.unit_info_item_detail_level();
}

EMSCRIPTEN_KEEPALIVE std::int32_t
cc_engine_unit_info_item_detail_experience() noexcept {
  return g_application.unit_info_item_detail_experience();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_unit_info_can_previous() noexcept {
  return g_application.unit_info_can_previous() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_unit_info_can_next() noexcept {
  return g_application.unit_info_can_next() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_save_dialog_selected_row() noexcept {
  return g_application.save_dialog_selected_row();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_save_dialog_hovered_row() noexcept {
  return g_application.save_dialog_hovered_row();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_pending_save_action() noexcept {
  return g_application.pending_save_action();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_pending_save_slot() noexcept {
  return g_application.pending_save_slot();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_save_state() noexcept {
  g_story_error.clear();
  g_save_state.clear();
  return g_application.save_story_state(&g_save_state, &g_story_error) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::uint8_t* cc_engine_story_save_state_data() noexcept {
  return g_save_state.empty() ? nullptr : g_save_state.data();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_save_state_size() noexcept {
  return static_cast<std::int32_t>(g_save_state.size());
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_load_state(const std::uint8_t* data,
                                        std::int32_t size) noexcept {
  g_story_error.clear();
  return g_application.load_story_state(
             data, static_cast<std::size_t>(size), &g_story_error)
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE void cc_engine_complete_save(std::int32_t success) noexcept {
  g_application.complete_save(success != 0);
}

std::int32_t cc_engine_environment_combo_open() noexcept {
  return g_application.environment_combo_open() ? 1 : 0;
}

std::int32_t cc_engine_environment_combo_hovered_option() noexcept {
  return g_application.environment_combo_hovered_option();
}

const char* cc_engine_environment_dialogue_pattern_label(
    std::int32_t index) noexcept {
  return text_or_empty(
      g_application.environment_dialogue_pattern_label(index));
}

std::int32_t cc_engine_environment_dialogue_pattern_label_size(
    std::int32_t index) noexcept {
  return g_application.environment_dialogue_pattern_label_size(index);
}

std::int32_t cc_engine_environment_music_enabled() noexcept {
  return g_application.environment_music_enabled() ? 1 : 0;
}

std::int32_t cc_engine_environment_sound_enabled() noexcept {
  return g_application.environment_sound_enabled() ? 1 : 0;
}

std::int32_t cc_engine_environment_auto_maximize_enabled() noexcept {
  return g_application.environment_auto_maximize_enabled() ? 1 : 0;
}

std::int32_t cc_engine_environment_auto_minimap_enabled() noexcept {
  return g_application.environment_auto_minimap_enabled() ? 1 : 0;
}

std::int32_t cc_engine_environment_keep_dialogue_open_enabled() noexcept {
  return g_application.environment_keep_dialogue_open_enabled() ? 1 : 0;
}

std::int32_t cc_engine_environment_message_speed() noexcept {
  return g_application.environment_message_speed();
}

std::int32_t cc_engine_environment_movement_speed() noexcept {
  return g_application.environment_movement_speed();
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

EMSCRIPTEN_KEEPALIVE void cc_engine_set_screen_pointer(
    std::int32_t x, std::int32_t y) noexcept {
  g_application.set_screen_pointer(x, y);
}

EMSCRIPTEN_KEEPALIVE void cc_engine_set_screen_metrics(
    std::int32_t width, std::int32_t height, std::int32_t window_x,
    std::int32_t window_y) noexcept {
  g_application.set_screen_metrics(width, height, window_x, window_y);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_native_item_detail_origin_x() noexcept {
  return g_application.native_item_detail_origin_x();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_native_item_detail_origin_y() noexcept {
  return g_application.native_item_detail_origin_y();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_native_item_detail_dragging() noexcept {
  return g_application.native_item_detail_dragging() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_native_item_detail_visible() noexcept {
  return g_application.native_item_detail_visible() ? 1 : 0;
}

std::int32_t cc_engine_hovered_menu() noexcept { return g_application.hovered_menu(); }

std::int32_t cc_engine_pressed_menu() noexcept { return g_application.pressed_menu(); }

void cc_engine_pointer_down() noexcept { g_application.pointer_down(); }

void cc_engine_pointer_up() noexcept { g_application.pointer_up(); }

EMSCRIPTEN_KEEPALIVE void cc_engine_pointer_double_click() noexcept {
  g_application.pointer_double_click();
}

void cc_engine_cancel_pointer() noexcept { g_application.cancel_pointer(); }

int cc_engine_native_item_detail_dismiss() noexcept {
  return g_application.dismiss_native_item_detail() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t
cc_engine_native_dialog_pointer_secondary() noexcept {
  return g_application.native_dialog_pointer_secondary() ? 1 : 0;
}

std::int32_t cc_engine_key_down(std::int32_t virtual_key) noexcept {
  return g_application.key_down(virtual_key) ? 1 : 0;
}

std::int32_t cc_engine_take_command() noexcept { return g_application.take_command(); }

std::int32_t cc_engine_story_load(const std::uint8_t* data, std::int32_t size) noexcept {
  g_story_error.clear();
  return g_application.story().load(data, static_cast<std::size_t>(size),
                                   std::addressof(g_story_error)) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_load_scenario_targets(
    const std::uint8_t* data, std::int32_t size) noexcept {
  g_story_error.clear();
  return g_application.story().load_scenario_targets(
             data, static_cast<std::size_t>(size),
             std::addressof(g_story_error))
             ? 1
             : 0;
}

std::int32_t cc_engine_story_load_queued(const std::uint8_t* data,
                                         std::int32_t size) noexcept {
  g_story_error.clear();
  return g_application.load_queued_story(data, static_cast<std::size_t>(size),
                                         std::addressof(g_story_error))
             ? 1
             : 0;
}

void cc_engine_story_seed_default_direct_scenario_party() noexcept {
  g_application.story().seed_default_direct_scenario_party();
}

std::int32_t cc_engine_prepare_direct_scenario(std::int32_t scenario) noexcept {
  return g_application.prepare_direct_scenario(scenario) ? 1 : 0;
}

void cc_engine_story_set_combat_scenario(std::int32_t scenario) noexcept {
  g_application.story().set_combat_scenario(scenario);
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

EMSCRIPTEN_KEEPALIVE std::uint32_t cc_engine_story_dialogue_serial() noexcept {
  return g_application.story().dialogue_serial();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_dialogue_index() noexcept {
  return g_application.story().dialogue_index();
}

std::int32_t cc_engine_story_choice_visible() noexcept {
  return g_application.story().choice_visible() ? 1 : 0;
}

std::int32_t cc_engine_story_complete() noexcept {
  return g_application.story().complete() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_player_command_ready() noexcept {
  return g_application.story().player_command_ready() ? 1 : 0;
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

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_palette_fade_active() noexcept {
  return g_application.story().palette_fade_active() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_palette_brightness() noexcept {
  return g_application.story().palette_brightness();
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

EMSCRIPTEN_KEEPALIVE std::uint32_t cc_engine_story_money() noexcept {
  return g_application.story().money();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_inventory_item_id(
    std::int32_t index) noexcept {
  return g_application.story().inventory_item(index).item_id;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_inventory_item_value(
    std::int32_t index) noexcept {
  return g_application.story().inventory_item(index).value;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_inventory_item_remaining(
    std::int32_t index) noexcept {
  return g_application.story().inventory_item(index).remaining;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_consumable_stock(
    std::int32_t item_id) noexcept {
  return g_application.story().consumable_stock(item_id);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_config_byte(
    std::int32_t index) noexcept {
  return g_application.story().scenario_config_byte(index);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_item_discovered(
    std::int32_t index) noexcept {
  return g_application.story().item_discovered(index) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_item_definition_byte(
    std::int32_t item, std::int32_t offset) noexcept {
  return g_application.story().item_definition_byte(item, offset);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_victory_reward_serial() noexcept {
  return g_application.story().victory_reward_serial();
}

EMSCRIPTEN_KEEPALIVE std::uint32_t cc_engine_story_victory_reward_money() noexcept {
  return g_application.story().victory_reward_money();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_victory_reward_item_id(
    std::int32_t index) noexcept {
  return g_application.story().victory_reward_item_id(index);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_victory_reward_allow_drops() noexcept {
  return g_application.story().victory_reward_allow_drops() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_victory_reward_visible() noexcept {
  return g_application.story().victory_reward_visible() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::uint32_t cc_engine_story_victory_reward_elapsed_ms() noexcept {
  return g_application.story().victory_reward_elapsed_ms();
}

EMSCRIPTEN_KEEPALIVE std::uint32_t cc_engine_story_victory_reward_duration_ms() noexcept {
  return g_application.story().victory_reward_duration_ms();
}

std::int32_t cc_engine_story_scenario_record_unit(std::int32_t index) noexcept {
  return static_cast<std::int32_t>(
      g_application.story().scenario_record_unit_id(index));
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_scenario_record_coordinate(
    std::int32_t index, std::int32_t axis) noexcept {
  return g_application.story().scenario_record_coordinate(index, axis);
}

std::int32_t cc_engine_story_party_identity(std::int32_t index) noexcept {
  return static_cast<std::int32_t>(g_application.story().party_identity(index));
}

std::int32_t cc_engine_story_party_selection_pending() noexcept {
  return g_application.story().party_selection_pending() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_setup_mode() noexcept {
  return g_application.story().party_setup_mode();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_setup_limit() noexcept {
  return g_application.story().party_setup_limit();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_selection_limit() noexcept {
  return g_application.story().party_selection_limit();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_selection_required() noexcept {
  return g_application.story().party_selection_required();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_character_byte(
    std::int32_t identity, std::int32_t offset) noexcept {
  return g_application.story().character_byte(identity, offset);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_character_gauge_max(
    std::int32_t identity, std::int32_t attribute) noexcept {
  return g_application.story().character_gauge_maximum(identity, attribute);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_candidate_count() noexcept {
  return g_application.story().party_selection_candidate_count();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_candidate_identity(
    std::int32_t index) noexcept {
  return static_cast<std::int32_t>(
      g_application.story().party_selection_candidate_identity(index));
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_candidate_portrait(
    std::int32_t index) noexcept {
  return g_application.story().party_selection_candidate_portrait(index);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_candidate_record_index(
    std::int32_t index) noexcept {
  return g_application.story().party_selection_candidate_record_index(index);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_candidate_selected(
    std::int32_t index) noexcept {
  return g_application.story().party_selection_candidate_selected(index) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_selected_count() noexcept {
  return g_application.story().party_selection_selected_count();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_selected_identity(
    std::int32_t slot) noexcept {
  return static_cast<std::int32_t>(
      g_application.story().party_selection_selected_identity(slot));
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_selected_candidate(
    std::int32_t slot) noexcept {
  return g_application.story().party_selection_selected_candidate(slot);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_hovered() noexcept {
  return g_application.story().party_selection_hovered();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_pressed() noexcept {
  return g_application.story().party_selection_pressed();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_sort_selector() noexcept {
  return g_application.story().party_selection_sort_selector();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_set_sort_selector(
    std::int32_t selector) noexcept {
  return g_application.story().set_party_selection_sort_selector(selector)
      ? 1
      : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_sort_secondary() noexcept {
  return g_application.story().party_selection_sort_secondary();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_sort_row() noexcept {
  return g_application.story().party_selection_sort_row();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_sort_captured() noexcept {
  return g_application.story().party_selection_sort_captured() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_press_sort_row(
    std::int32_t row) noexcept {
  return g_application.story().press_party_selection_sort_row(row) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_hover_sort_row(
    std::int32_t row) noexcept {
  return g_application.story().hover_party_selection_sort_row(row) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_release_sort_row(
    std::int32_t row) noexcept {
  return g_application.story().release_party_selection_sort_row(row) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE void cc_engine_story_party_cancel_sort_capture() noexcept {
  g_application.story().cancel_party_selection_sort_capture();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_sound_serial() noexcept {
  return g_application.story().party_selection_sound_serial();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_sound_id() noexcept {
  return g_application.story().party_selection_sound_id();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_confirm_enabled() noexcept {
  return g_application.story().party_selection_confirmation_enabled() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_set_hovered(
    std::int32_t candidate) noexcept {
  return g_application.story().set_party_selection_hovered(candidate) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_set_pressed(
    std::int32_t candidate) noexcept {
  return g_application.story().set_party_selection_pressed(candidate) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_toggle(
    std::int32_t candidate) noexcept {
  return g_application.story().toggle_party_selection_candidate(candidate) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_confirm() noexcept {
  return g_application.story().confirm_party_selection() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_cancel() noexcept {
  return g_application.story().cancel_party_selection() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_test_set_character_available(
    std::int32_t identity, std::int32_t available) noexcept {
  return identity >= 0 && identity <= 0x1ff &&
                 g_application.story().set_party_character_availability_for_testing(
                     static_cast<std::uint16_t>(identity), available != 0)
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_test_configure(
    std::int32_t limit, std::int32_t forced0, std::int32_t forced1,
    std::int32_t forced2, std::int32_t forced3, std::int32_t forced4,
    std::int32_t excluded0, std::int32_t excluded1,
    std::int32_t excluded2, std::int32_t excluded3,
    std::int32_t excluded4) noexcept {
  const std::array<std::uint16_t, 5> forced{{
      static_cast<std::uint16_t>(forced0),
      static_cast<std::uint16_t>(forced1),
      static_cast<std::uint16_t>(forced2),
      static_cast<std::uint16_t>(forced3),
      static_cast<std::uint16_t>(forced4),
  }};
  const std::array<std::uint16_t, 5> excluded{{
      static_cast<std::uint16_t>(excluded0),
      static_cast<std::uint16_t>(excluded1),
      static_cast<std::uint16_t>(excluded2),
      static_cast<std::uint16_t>(excluded3),
      static_cast<std::uint16_t>(excluded4),
  }};
  return g_application.story().configure_party_setup_for_testing(
             static_cast<std::uint32_t>(limit), forced, excluded)
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_party_test_select() noexcept {
  return g_application.story().select_party_for_testing() ? 1 : 0;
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

std::int32_t cc_engine_story_map_effect_count() noexcept {
  return static_cast<std::int32_t>(
      caocao::game::StoryRuntime::kMaxStoryMapEffects);
}

std::int32_t cc_engine_story_map_effect_path_status() noexcept {
  return g_application.story().story_map_effect_path_status();
}

std::int32_t cc_engine_story_motion_active() noexcept {
  return g_application.story().story_motion_active() ? 1 : 0;
}

std::int32_t cc_engine_story_motion_path_offset() noexcept {
  return g_application.story().story_motion_path_offset();
}

std::int32_t cc_engine_story_motion_path_size() noexcept {
  return g_application.story().story_motion_path_size();
}

std::int32_t cc_engine_story_map_effect_active(std::int32_t index) noexcept {
  return g_application.story().story_map_effect(index).active ? 1 : 0;
}

std::int32_t cc_engine_story_map_effect_identity(std::int32_t index) noexcept {
  return g_application.story().story_map_effect(index).identity;
}

std::int32_t cc_engine_story_map_effect_x(std::int32_t index) noexcept {
  return g_application.story().story_map_effect(index).x;
}

std::int32_t cc_engine_story_map_effect_y(std::int32_t index) noexcept {
  return g_application.story().story_map_effect(index).y;
}

std::int32_t cc_engine_story_map_effect_screen_x(
    std::int32_t index) noexcept {
  return g_application.story().story_map_effect(index).screen_x;
}

std::int32_t cc_engine_story_map_effect_screen_y(
    std::int32_t index) noexcept {
  return g_application.story().story_map_effect(index).screen_y;
}

std::int32_t cc_engine_story_map_effect_facing(std::int32_t index) noexcept {
  return g_application.story().story_map_effect(index).facing;
}

std::int32_t cc_engine_story_map_effect_frame(std::int32_t index) noexcept {
  return g_application.story().story_map_effect(index).frame;
}

std::int32_t cc_engine_story_map_effect_subtype(std::int32_t index) noexcept {
  return g_application.story().story_map_effect(index).subtype;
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

std::int32_t cc_engine_story_portrait_actor_count() noexcept {
  return caocao::game::StoryRuntime::kMaxStoryPortraitActors;
}

std::int32_t cc_engine_story_portrait_actor_active(std::int32_t slot) noexcept {
  return g_application.story().story_portrait_actor(slot).unit_id != 0xffff ? 1 : 0;
}

std::int32_t cc_engine_story_portrait_actor_unit(std::int32_t slot) noexcept {
  return g_application.story().story_portrait_actor(slot).unit_id;
}

std::int32_t cc_engine_story_portrait_actor_portrait(std::int32_t slot) noexcept {
  const auto unit = g_application.story().story_portrait_actor(slot).unit_id;
  return unit == 0xffff ? -1 : g_application.story().story_portrait_for_unit(unit);
}

std::int32_t cc_engine_story_portrait_flags() noexcept {
  return g_application.story().story_portrait_flags();
}

std::int32_t cc_engine_story_header_title_active() noexcept {
  return g_application.story().story_header_title_set() ? 1 : 0;
}

const char* cc_engine_story_header_title() noexcept {
  return g_application.story().story_header_title().c_str();
}

std::int32_t cc_engine_story_header_title_size() noexcept {
  return static_cast<std::int32_t>(
      g_application.story().story_header_title().size());
}

std::int32_t cc_engine_story_header_location_active() noexcept {
  return g_application.story().story_header_location_set() ? 1 : 0;
}

const char* cc_engine_story_header_location() noexcept {
  return g_application.story().story_header_location().c_str();
}

std::int32_t cc_engine_story_header_location_size() noexcept {
  return static_cast<std::int32_t>(
      g_application.story().story_header_location().size());
}

std::int32_t cc_engine_story_test_resolve_portrait(
    std::int32_t identity, std::uint32_t stored_portrait,
    std::int32_t chapter_phase, std::int32_t flags) noexcept {
  return g_application.story().resolve_native_portrait_for_testing(
      identity, stored_portrait, chapter_phase,
      static_cast<std::uint8_t>(flags));
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_set_portrait_context(
    std::int32_t chapter_phase, std::int32_t flags) noexcept {
  return g_application.story().set_story_portrait_context_for_testing(
             chapter_phase, static_cast<std::uint8_t>(flags))
             ? 1
             : 0;
}

std::int32_t cc_engine_story_portrait_actor_x(std::int32_t slot) noexcept {
  return g_application.story().story_portrait_actor(slot).x;
}

std::int32_t cc_engine_story_portrait_actor_y(std::int32_t slot) noexcept {
  return g_application.story().story_portrait_actor(slot).y;
}

std::int32_t cc_engine_story_portrait_dismissal_active() noexcept {
  return g_application.story().story_portrait_dismissal_active() ? 1 : 0;
}

std::int32_t cc_engine_story_portrait_dismissal_slot() noexcept {
  return g_application.story().story_portrait_dismissal_slot();
}

std::int32_t cc_engine_story_portrait_dismissal_frame() noexcept {
  return g_application.story().story_portrait_dismissal_frame();
}

std::int32_t cc_engine_story_text_row_count() noexcept {
  return g_application.story().story_text_row_count();
}

std::int32_t cc_engine_story_text_row_x(std::int32_t index) noexcept {
  return g_application.story().story_text_row(index).x;
}

std::int32_t cc_engine_story_text_row_y(std::int32_t index) noexcept {
  return g_application.story().story_text_row(index).y;
}

const char* cc_engine_story_text_row_text(std::int32_t index) noexcept {
  return g_application.story().story_text_row(index).text.c_str();
}

std::int32_t cc_engine_story_text_row_text_size(std::int32_t index) noexcept {
  return static_cast<std::int32_t>(
      g_application.story().story_text_row(index).text.size());
}

std::int32_t cc_engine_story_text_wait_active() noexcept {
  return g_application.story().story_text_wait_active() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_notice_active() noexcept {
  return g_application.story().battle_notice_active() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE const char* cc_engine_story_battle_notice_text() noexcept {
  return g_application.story().battle_notice_text();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_notice_text_size() noexcept {
  return g_application.story().battle_notice_text_size();
}

EMSCRIPTEN_KEEPALIVE std::uint32_t cc_engine_story_battle_notice_elapsed_ms() noexcept {
  return g_application.story().battle_notice_elapsed_ms();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_duel_active() noexcept {
  return g_application.story().duel().active ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_duel_selected() noexcept {
  return g_application.story().duel().selected;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_duel_phase() noexcept {
  return g_application.story().duel_phase();
}

EMSCRIPTEN_KEEPALIVE std::uint32_t cc_engine_story_duel_remaining_ms() noexcept {
  return g_application.story().duel_remaining_ms();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_duel_unit(std::int32_t side) noexcept {
  if (side < 0 || side >= 2) return 0xffff;
  return g_application.story().duel().units[side];
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_duel_portrait(std::int32_t side) noexcept {
  if (side < 0 || side >= 2) return -1;
  const auto unit = g_application.story().duel().units[side];
  return unit == 0xffff ? -1 : g_application.story().story_portrait_for_unit(unit);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_duel_pose(std::int32_t side) noexcept {
  if (side < 0 || side >= 2) return 0;
  return g_application.story().duel().poses[side];
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_duel_step(std::int32_t side) noexcept {
  if (side < 0 || side >= 2) return 0;
  return g_application.story().duel().steps[side];
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_duel_control(std::int32_t side) noexcept {
  if (side < 0 || side >= 2) return 0;
  return g_application.story().duel().controls[side];
}

EMSCRIPTEN_KEEPALIVE const char* cc_engine_story_duel_text(std::int32_t side) noexcept {
  if (side < 0 || side >= 2) return nullptr;
  return g_application.story().duel().text[side].c_str();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_duel_text_size(std::int32_t side) noexcept {
  if (side < 0 || side >= 2) return 0;
  return static_cast<std::int32_t>(g_application.story().duel().text[side].size());
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_duel_text_elapsed_ms(
    std::int32_t side) noexcept {
  return g_application.story().duel_text_elapsed_ms(side);
}

EMSCRIPTEN_KEEPALIVE std::uint32_t cc_engine_story_duel_text_duration_ms(
    std::int32_t side) noexcept {
  return g_application.story().duel_text_duration_ms(side);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_duel_text_visible_length(
    std::int32_t side) noexcept {
  return g_application.story().duel_text_visible_length(side);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_duel_text_paragraph_start(
    std::int32_t side) noexcept {
  return g_application.story().duel_text_paragraph_start(side);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_condition_visible() noexcept {
  return g_application.story().battle_condition_visible() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_condition_phase() noexcept {
  return g_application.story().battle_condition_phase();
}

EMSCRIPTEN_KEEPALIVE std::uint32_t cc_engine_story_battle_condition_remaining_ms() noexcept {
  return g_application.story().battle_condition_remaining_ms();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_condition_row_count() noexcept {
  return g_application.story().battle_condition_row_count();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_condition_row_x(
    std::int32_t index) noexcept {
  return g_application.story().battle_condition_row(index).x;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_condition_row_y(
    std::int32_t index) noexcept {
  return g_application.story().battle_condition_row(index).y;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_condition_row_height(
    std::int32_t index) noexcept {
  return g_application.story().battle_condition_row(index).height;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_condition_row_role(
    std::int32_t index) noexcept {
  return g_application.story().battle_condition_row(index).role;
}

EMSCRIPTEN_KEEPALIVE const char* cc_engine_story_battle_condition_row_text(
    std::int32_t index) noexcept {
  return g_application.story().battle_condition_row(index).text.c_str();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_condition_row_text_size(
    std::int32_t index) noexcept {
  return static_cast<std::int32_t>(
      g_application.story().battle_condition_row(index).text.size());
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_turn_limit() noexcept {
  return g_application.story().battle_turn_limit();
}

std::int32_t cc_engine_story_dialogue_portrait() noexcept {
  return g_application.story().dialogue_portrait();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_dialogue_character_unit() noexcept {
  return g_application.story().dialogue_character_unit();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_dialogue_character_active() noexcept {
  return g_application.story().dialogue_character_active() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_dialogue_battle_text() noexcept {
  return g_application.story().dialogue_battle_text() ? 1 : 0;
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

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_dialogue_text_visible_length() noexcept {
  return g_application.story().dialogue_text_visible_length();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_dialogue_text_paragraph_start() noexcept {
  return g_application.story().dialogue_text_paragraph_start();
}

EMSCRIPTEN_KEEPALIVE std::uint32_t cc_engine_story_dialogue_text_duration_ms() noexcept {
  return g_application.story().dialogue_text_duration_ms();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_dialogue_text_complete() noexcept {
  return g_application.story().dialogue_text_complete() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE void cc_engine_story_test_begin_dialogue(
    const char* raw, std::int32_t speaker, std::int32_t speed,
    std::int32_t force_wait) noexcept {
  if (raw == nullptr) return;
  g_application.story().begin_dialogue_for_testing(
      raw, speaker, static_cast<std::uint8_t>(speed), force_wait != 0);
}

EMSCRIPTEN_KEEPALIVE void cc_engine_story_test_begin_battle_message(
    const char* raw, std::int32_t first_unit, std::int32_t second_unit) noexcept {
  if (raw == nullptr) return;
  g_application.story().begin_battle_message_for_testing(
      raw, static_cast<std::uint16_t>(first_unit & 0xffff),
      static_cast<std::uint16_t>(second_unit & 0xffff));
}

EMSCRIPTEN_KEEPALIVE void cc_engine_story_test_update(std::uint32_t now_ms) noexcept {
  g_application.story().update(now_ms);
}

void cc_engine_story_advance() noexcept { g_application.story().advance_dialogue(); }

std::int32_t cc_engine_story_choice_count() noexcept {
  return g_application.story().choice_count();
}

std::int32_t cc_engine_story_choice_portrait() noexcept {
  return g_application.story().choice_portrait();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_choice_reveal_stage() noexcept {
  return g_application.story().choice_reveal_stage();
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

std::int32_t cc_engine_story_load_combat_data(const std::uint8_t* data,
                                               std::int32_t size) noexcept {
  g_story_error.clear();
  return g_application.story().load_combat_data(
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

std::int32_t cc_engine_story_battle_set_effect_definition(
    std::int32_t effect_id, std::int32_t relation, std::int32_t cost,
    std::int32_t target_shape, std::int32_t effect_shape) noexcept {
  return g_application.story().set_battle_effect_definition(
             effect_id, relation, cost, target_shape, effect_shape)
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

std::int32_t cc_engine_story_load_pmap(const std::uint8_t* data,
                                       std::int32_t size) noexcept {
  return g_application.story().load_pmap(
             data, static_cast<std::size_t>(size))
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

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_actor_visibility_state(
    std::int32_t slot) noexcept {
  return g_application.story().battle_actor_visibility_state(slot);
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
  return g_application.story().battle_actor(slot).bytes[0x0d];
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

std::int32_t cc_engine_story_battle_actor_attack(std::int32_t slot) noexcept {
  return g_application.story().battle_actor(slot).attack;
}

std::int32_t cc_engine_story_battle_actor_defense(std::int32_t slot) noexcept {
  return g_application.story().battle_actor(slot).defense;
}

std::int32_t cc_engine_story_battle_actor_agility(std::int32_t slot) noexcept {
  return g_application.story().battle_actor(slot).agility;
}

std::int32_t cc_engine_story_battle_actor_luck(std::int32_t slot) noexcept {
  return g_application.story().battle_actor(slot).luck;
}

std::int32_t cc_engine_story_battle_actor_spirit(std::int32_t slot) noexcept {
  return g_application.story().battle_actor(slot).spirit;
}

std::int32_t cc_engine_story_battle_actor_status_flags(
    std::int32_t slot) noexcept {
  return g_application.story().battle_actor(slot).status_flags;
}

EMSCRIPTEN_KEEPALIVE std::int32_t
cc_engine_story_battle_actor_native_byte(std::int32_t slot,
                                         std::int32_t offset) noexcept {
  if (offset < 0 || offset >= 0x24) return -1;
  return g_application.story().battle_actor(slot)
      .bytes[static_cast<std::size_t>(offset)];
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_class_growth_byte(
    std::int32_t class_id, std::int32_t offset) noexcept {
  return g_application.story().class_growth_byte(class_id, offset);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_character_attribute_rank(
    std::int32_t identity, std::int32_t attribute) noexcept {
  return g_application.story().character_attribute_rank(identity, attribute);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_class_attribute_rank_byte(
    std::int32_t class_id, std::int32_t attribute) noexcept {
  return g_application.story().class_attribute_rank_byte(class_id, attribute);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_class_ability_gauge_type(
    std::int32_t class_id, std::int32_t attribute) noexcept {
  return g_application.story().class_ability_gauge_type(class_id, attribute);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_class_ability_gauge_max(
    std::int32_t identity, std::int32_t class_id,
    std::int32_t attribute) noexcept {
  return g_application.story().class_ability_gauge_maximum(
      identity, class_id, attribute);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_class_movement(
    std::int32_t class_id) noexcept {
  return g_application.story().class_movement(class_id);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_class_equipment_index(
    std::int32_t class_id, std::int32_t armor) noexcept {
  return g_application.story().class_equipment_index(class_id, armor != 0);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_editor_row_count() noexcept {
  return caocao::game::StartupApplication::kClassAttackRangeRowCount;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_editor_selected_row() noexcept {
  return g_application.editor_selected_row();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_editor_hovered_row() noexcept {
  return g_application.editor_hovered_row();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_editor_scroll_row() noexcept {
  return g_application.editor_scroll_row();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_class_attack_range(
    std::int32_t class_id) noexcept {
  return g_application.story().class_attack_range(class_id);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_set_class_attack_range(
    std::int32_t class_id, std::int32_t value) noexcept {
  return g_application.story().set_class_attack_range(class_id, value) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE void cc_engine_story_reset_class_attack_ranges() noexcept {
  g_application.story().reset_class_attack_ranges();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_portrait_for_unit(
    std::int32_t unit_id) noexcept {
  return unit_id >= 0 && unit_id < 0x200
             ? g_application.story().story_portrait_for_unit(
                   static_cast<std::uint16_t>(unit_id))
             : -1;
}

std::int32_t cc_engine_story_battle_actor_terrain_adaptation(
    std::int32_t slot) noexcept {
  return g_application.story().battle_actor_terrain_adaptation(slot);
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

std::int32_t cc_engine_story_battle_terrain(std::int32_t index) noexcept {
  return g_application.story().battle_terrain_at(index);
}

std::int32_t cc_engine_story_battle_terrain_sound_serial() noexcept {
  return g_application.story().battle_terrain_sound_serial();
}

std::int32_t cc_engine_story_battle_terrain_sound_id() noexcept {
  return g_application.story().battle_terrain_sound_id();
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

std::int32_t cc_engine_story_cursor_mode() noexcept {
  return g_application.story().cursor_mode();
}

std::int32_t cc_engine_story_scroll_battlefield(std::int32_t horizontal,
                                                std::int32_t vertical) noexcept {
  if (g_application.top_menu_open_root() >= 0 ||
      g_application.native_dialog_visible()) {
    return 0;
  }
  return g_application.story().scroll_battlefield_camera(horizontal, vertical) ? 1 : 0;
}

std::int32_t cc_engine_story_battle_selected_slot() noexcept {
  return g_application.story().battle_selected_slot();
}

std::int32_t cc_engine_story_battle_phase() noexcept {
  return g_application.story().battle_phase();
}

std::int32_t cc_engine_story_battle_ai_active() noexcept {
  return g_application.story().battle_ai_active() ? 1 : 0;
}

std::int32_t cc_engine_story_battle_ai_slot() noexcept {
  return g_application.story().battle_ai_slot();
}

std::int32_t cc_engine_story_battle_turn_side() noexcept {
  return g_application.story().battle_turn_side();
}

std::int32_t cc_engine_story_battle_round() noexcept {
  return g_application.story().battle_round();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_outcome() noexcept {
  return g_application.story().battle_outcome();
}

EMSCRIPTEN_KEEPALIVE std::int32_t
cc_engine_story_battle_outcome_resolved() noexcept {
  return g_application.story().battle_outcome_resolved() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_last_executed_opcode() noexcept {
  return g_application.story().last_executed_opcode();
}

EMSCRIPTEN_KEEPALIVE std::int32_t
cc_engine_story_recent_executed_opcode(std::int32_t index) noexcept {
  return g_application.story().recent_executed_opcode(index);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_flag(std::int32_t index) noexcept {
  return g_application.story().story_flag(index);
}

EMSCRIPTEN_KEEPALIVE std::int32_t
cc_engine_story_test_set_flag(std::int32_t index, std::uint32_t value) noexcept {
  return g_application.story().set_story_flag_for_testing(index, value) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_victory_target_active() noexcept {
  return g_application.story().battle_victory_target_active() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_victory_target_unit() noexcept {
  return g_application.story().battle_victory_target_unit();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_defeat_target_active() noexcept {
  return g_application.story().battle_defeat_target_active() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_defeat_target_unit() noexcept {
  return g_application.story().battle_defeat_target_unit();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_scenario_opening_active() noexcept {
  return g_application.story().scenario_opening_active() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_scenario_opening_stage() noexcept {
  return g_application.story().scenario_opening_stage();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_chapter_banner_active() noexcept {
  return g_application.story().chapter_banner_active() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_chapter_banner_phase() noexcept {
  return g_application.story().chapter_banner_phase();
}

EMSCRIPTEN_KEEPALIVE const char* cc_engine_story_chapter_banner_label() noexcept {
  return g_application.story().chapter_banner_label();
}

EMSCRIPTEN_KEEPALIVE const char* cc_engine_story_chapter_banner_text() noexcept {
  return g_application.story().chapter_banner_text();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_chapter_banner_text_size() noexcept {
  return g_application.story().chapter_banner_text_size();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_opening_active() noexcept {
  return g_application.story().battle_opening_active() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::uint32_t cc_engine_story_battle_opening_elapsed_ms() noexcept {
  return g_application.story().battle_opening_elapsed_ms();
}

EMSCRIPTEN_KEEPALIVE std::uint32_t cc_engine_story_battle_opening_duration_ms() noexcept {
  return caocao::game::StoryRuntime::battle_opening_duration_ms();
}

EMSCRIPTEN_KEEPALIVE const std::uint8_t* cc_engine_story_battle_opening_text() noexcept {
  return g_application.story().battle_opening_text();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_opening_text_size() noexcept {
  return caocao::game::StoryRuntime::battle_opening_text_size();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_script_actor_flash_active() noexcept {
  return g_application.story().script_actor_flash_active() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_script_actor_flash_slot() noexcept {
  return g_application.story().script_actor_flash_slot();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_script_actor_flash_visible() noexcept {
  return g_application.story().script_actor_flash_visible() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::uint32_t cc_engine_story_script_actor_flash_elapsed_ms() noexcept {
  return g_application.story().script_actor_flash_elapsed_ms();
}

EMSCRIPTEN_KEEPALIVE std::uint32_t cc_engine_story_script_actor_flash_duration_ms() noexcept {
  return caocao::game::StoryRuntime::script_actor_flash_duration_ms();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_script_rectangle_flash_active() noexcept {
  return g_application.story().script_battle_rectangle_flash_active() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_script_rectangle_flash_visible() noexcept {
  return g_application.story().script_battle_rectangle_visible() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_script_rectangle_flash_x0() noexcept {
  return g_application.story().script_battle_rectangle_x0();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_script_rectangle_flash_y0() noexcept {
  return g_application.story().script_battle_rectangle_y0();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_script_rectangle_flash_x1() noexcept {
  return g_application.story().script_battle_rectangle_x1();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_script_rectangle_flash_y1() noexcept {
  return g_application.story().script_battle_rectangle_y1();
}

EMSCRIPTEN_KEEPALIVE std::uint32_t cc_engine_story_script_rectangle_flash_elapsed_ms() noexcept {
  return g_application.story().script_battle_rectangle_elapsed_ms();
}

std::int32_t cc_engine_story_battle_camera_x() noexcept {
  return g_application.story().battle_camera_x();
}

std::int32_t cc_engine_story_battle_camera_y() noexcept {
  return g_application.story().battle_camera_y();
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

std::int32_t cc_engine_story_battle_actor_affiliation(std::int32_t slot) noexcept {
  return g_application.story().battle_actor_affiliation(slot);
}

std::int32_t cc_engine_story_battle_actor_terrain(std::int32_t slot) noexcept {
  return g_application.story().battle_actor_terrain(slot);
}

std::int32_t cc_engine_story_battle_actor_experience(std::int32_t slot) noexcept {
  return g_application.story().battle_actor_experience(slot);
}

std::int32_t cc_engine_story_battle_actor_equipment_experience(
    std::int32_t slot, std::int32_t equipment_slot) noexcept {
  return g_application.story().battle_actor_equipment_experience(
      slot, equipment_slot);
}

std::int32_t cc_engine_story_battle_attack_step() noexcept {
  return g_application.story().battle_attack_step();
}

std::int32_t cc_engine_story_battle_attack_frame_count() noexcept {
  return g_application.story().battle_attack_frame_count();
}

std::int32_t cc_engine_story_battle_attack_frame_step(std::int32_t index) noexcept {
  return g_application.story().battle_attack_frame_step(index);
}

std::int32_t cc_engine_story_battle_attack_frame_hold(std::int32_t index) noexcept {
  return g_application.story().battle_attack_frame_hold(index);
}

std::int32_t cc_engine_story_battle_attack_attacker_visual() noexcept {
  return g_application.story().battle_attack_attacker_visual();
}

std::int32_t cc_engine_story_battle_attack_attacker_frame() noexcept {
  return g_application.story().battle_attack_attacker_frame();
}

std::int32_t cc_engine_story_battle_attack_attacker_flash_count() noexcept {
  return g_application.story().battle_attack_attacker_flash_count();
}

std::int32_t cc_engine_story_battle_attack_attacker_flash(
    std::int32_t index) noexcept {
  return g_application.story().battle_attack_attacker_flash(index);
}

std::int32_t cc_engine_story_battle_attack_defender_visual() noexcept {
  return g_application.story().battle_attack_defender_visual();
}

std::int32_t cc_engine_story_battle_attack_defender_frame() noexcept {
  return g_application.story().battle_attack_defender_frame();
}

std::int32_t cc_engine_story_battle_attack_defender_flash_count() noexcept {
  return g_application.story().battle_attack_defender_flash_count();
}

std::int32_t cc_engine_story_battle_attack_defender_flash(
    std::int32_t index) noexcept {
  return g_application.story().battle_attack_defender_flash(index);
}

std::int32_t cc_engine_story_battle_attack_defender_critical_color() noexcept {
  return g_application.story().battle_attack_defender_critical_color() ? 1 : 0;
}

std::int32_t cc_engine_story_battle_attack_defender_offset_x() noexcept {
  return g_application.story().battle_attack_defender_offset_x();
}

std::int32_t cc_engine_story_battle_attack_defender_offset_y() noexcept {
  return g_application.story().battle_attack_defender_offset_y();
}

std::int32_t cc_engine_story_battle_attack_defender_direction() noexcept {
  return g_application.story().battle_attack_defender_direction();
}

std::int32_t cc_engine_story_battle_attack_sound_serial() noexcept {
  return g_application.story().battle_attack_sound_serial();
}

std::int32_t cc_engine_story_battle_attack_sound_id() noexcept {
  return g_application.story().battle_attack_sound_id();
}

std::int32_t cc_engine_story_battle_removal_mode() noexcept {
  return g_application.story().battle_removal_mode();
}

std::int32_t cc_engine_story_battle_removal_slot() noexcept {
  return g_application.story().battle_removal_slot();
}

std::int32_t cc_engine_story_battle_removal_frame_count() noexcept {
  return g_application.story().battle_removal_frame_count();
}

std::int32_t cc_engine_story_battle_removal_frame_offset() noexcept {
  return g_application.story().battle_removal_frame_offset();
}

std::int32_t cc_engine_story_battle_removal_frame_kind(
    std::int32_t index) noexcept {
  return g_application.story().battle_removal_frame_kind(index);
}

std::int32_t cc_engine_story_battle_removal_frame_number(
    std::int32_t index) noexcept {
  return g_application.story().battle_removal_frame_number(index);
}

std::int32_t cc_engine_story_battle_removal_frame_height(
    std::int32_t index) noexcept {
  return g_application.story().battle_removal_frame_height(index);
}

std::int32_t cc_engine_story_battle_removal_frame_flash_count(
    std::int32_t index) noexcept {
  return g_application.story().battle_removal_frame_flash_count(index);
}

std::int32_t cc_engine_story_battle_removal_frame_flash(
    std::int32_t index, std::int32_t flash) noexcept {
  return g_application.story().battle_removal_frame_flash(index, flash);
}

std::int32_t cc_engine_story_battle_removal_frame_opacity(
    std::int32_t index) noexcept {
  return g_application.story().battle_removal_frame_opacity(index);
}

std::int32_t cc_engine_story_battle_removal_frame_hold(
    std::int32_t index) noexcept {
  return g_application.story().battle_removal_frame_hold(index);
}

std::int32_t cc_engine_story_battle_removal_sound_serial() noexcept {
  return g_application.story().battle_removal_sound_serial();
}

std::int32_t cc_engine_story_battle_removal_sound_id() noexcept {
  return g_application.story().battle_removal_sound_id();
}

std::int32_t cc_engine_story_battle_attack_target() noexcept {
  return g_application.story().battle_attack_target_slot();
}

std::int32_t cc_engine_story_battle_attack_attacker() noexcept {
  return g_application.story().battle_attack_attacker_slot();
}

std::int32_t cc_engine_story_battle_attack_counter_depth() noexcept {
  return g_application.story().battle_attack_counter_depth();
}

std::int32_t cc_engine_story_battle_attack_damage() noexcept {
  return static_cast<std::int32_t>(g_application.story().battle_attack_damage());
}

std::int32_t cc_engine_story_battle_attack_mp_damage() noexcept {
  return static_cast<std::int32_t>(g_application.story().battle_attack_mp_damage());
}

std::int32_t cc_engine_story_battle_attack_critical() noexcept {
  return g_application.story().battle_attack_critical() ? 1 : 0;
}

std::int32_t cc_engine_story_battle_attack_iteration() noexcept {
  return g_application.story().battle_attack_iteration();
}

std::int32_t cc_engine_story_battle_attack_result_visible() noexcept {
  return g_application.story().battle_attack_result_visible() ? 1 : 0;
}

std::int32_t cc_engine_story_battle_stat_settlement_serial() noexcept {
  return g_application.story().battle_stat_settlement_serial();
}

std::int32_t cc_engine_story_battle_stat_settlement_slot() noexcept {
  return g_application.story().battle_stat_settlement_slot();
}

std::int32_t cc_engine_story_battle_stat_settlement_hp_gain() noexcept {
  return g_application.story().battle_stat_settlement_hp_gain();
}

std::int32_t cc_engine_story_battle_stat_settlement_mp_gain() noexcept {
  return g_application.story().battle_stat_settlement_mp_gain();
}

std::int32_t cc_engine_story_battle_stat_settlement_unit_experience() noexcept {
  return g_application.story().battle_stat_settlement_unit_experience();
}

std::int32_t cc_engine_story_battle_stat_settlement_equipment0_experience() noexcept {
  return g_application.story().battle_stat_settlement_equipment0_experience();
}

std::int32_t cc_engine_story_battle_stat_settlement_equipment1_experience() noexcept {
  return g_application.story().battle_stat_settlement_equipment1_experience();
}

std::int32_t cc_engine_story_battle_stat_settlement_hp_before() noexcept {
  return g_application.story().battle_stat_settlement_hp_before();
}

std::int32_t cc_engine_story_battle_stat_settlement_mp_before() noexcept {
  return g_application.story().battle_stat_settlement_mp_before();
}

std::int32_t cc_engine_story_battle_stat_settlement_level_before() noexcept {
  return g_application.story().battle_stat_settlement_level_before();
}

std::int32_t cc_engine_story_battle_stat_settlement_max_hp_before() noexcept {
  return g_application.story().battle_stat_settlement_max_hp_before();
}

std::int32_t cc_engine_story_battle_stat_settlement_max_mp_before() noexcept {
  return g_application.story().battle_stat_settlement_max_mp_before();
}

std::int32_t cc_engine_story_battle_stat_settlement_unit_experience_before() noexcept {
  return g_application.story().battle_stat_settlement_unit_experience_before();
}

std::int32_t cc_engine_story_battle_stat_settlement_equipment0_experience_before() noexcept {
  return g_application.story().battle_stat_settlement_equipment0_experience_before();
}

std::int32_t cc_engine_story_battle_stat_settlement_equipment1_experience_before() noexcept {
  return g_application.story().battle_stat_settlement_equipment1_experience_before();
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

std::int32_t cc_engine_story_battle_item_menu_visible() noexcept {
  return g_application.story().battle_item_menu_visible() ? 1 : 0;
}

std::int32_t cc_engine_story_battle_item_menu_target_active() noexcept {
  return g_application.story().battle_item_menu_target_active() ? 1 : 0;
}

std::int32_t cc_engine_story_battle_item_menu_count() noexcept {
  return g_application.story().battle_item_menu_count();
}

std::int32_t cc_engine_story_battle_item_menu_item(std::int32_t row) noexcept {
  return g_application.story().battle_item_menu_item(row);
}

std::int32_t cc_engine_story_battle_item_menu_selected_row() noexcept {
  return g_application.story().battle_item_menu_selected_row();
}

std::int32_t cc_engine_story_battle_item_menu_hovered_row() noexcept {
  return g_application.story().battle_item_menu_hovered_row();
}

std::int32_t cc_engine_story_battle_item_menu_pressed_row() noexcept {
  return g_application.story().battle_item_menu_pressed_row();
}

std::int32_t cc_engine_story_battle_item_menu_scroll_row() noexcept {
  return g_application.story().battle_item_menu_scroll_row();
}

std::int32_t cc_engine_story_battle_item_menu_cancel_hovered() noexcept {
  return g_application.story().battle_item_menu_cancel_hovered() ? 1 : 0;
}

std::int32_t cc_engine_story_battle_item_menu_cancel_pressed() noexcept {
  return g_application.story().battle_item_menu_cancel_pressed() ? 1 : 0;
}

std::int32_t cc_engine_story_battle_item_menu_x() noexcept {
  return g_application.story().battle_item_menu_x();
}

std::int32_t cc_engine_story_battle_item_menu_y() noexcept {
  return g_application.story().battle_item_menu_y();
}

std::int32_t cc_engine_story_battle_item_menu_width() noexcept {
  return g_application.story().battle_item_menu_width();
}

std::int32_t cc_engine_story_battle_item_menu_height() noexcept {
  return g_application.story().battle_item_menu_height();
}

std::int32_t cc_engine_story_battle_item_menu_list_x() noexcept {
  return g_application.story().battle_item_menu_list_x();
}

std::int32_t cc_engine_story_battle_item_menu_list_y() noexcept {
  return g_application.story().battle_item_menu_list_y();
}

std::int32_t cc_engine_story_battle_item_menu_list_width() noexcept {
  return g_application.story().battle_item_menu_list_width();
}

std::int32_t cc_engine_story_battle_item_menu_list_height() noexcept {
  return g_application.story().battle_item_menu_list_height();
}

std::int32_t cc_engine_story_battle_item_menu_cancel_x() noexcept {
  return g_application.story().battle_item_menu_cancel_x();
}

std::int32_t cc_engine_story_battle_item_menu_cancel_y() noexcept {
  return g_application.story().battle_item_menu_cancel_y();
}

std::int32_t cc_engine_story_battle_item_menu_row_category(
    std::int32_t row) noexcept {
  return g_application.story().battle_item_menu_row_category(row);
}

std::int32_t cc_engine_story_battle_item_menu_row_icon(
    std::int32_t row) noexcept {
  return g_application.story().battle_item_menu_row_icon(row);
}

std::int32_t cc_engine_story_battle_item_menu_row_stock(
    std::int32_t row) noexcept {
  return g_application.story().battle_item_menu_row_stock(row);
}

std::int32_t cc_engine_story_battle_item_menu_row_enabled(
    std::int32_t row) noexcept {
  return g_application.story().battle_item_menu_row_enabled(row) ? 1 : 0;
}

const char* cc_engine_story_battle_item_menu_row_name(
    std::int32_t row) noexcept {
  return text_or_empty(
      g_application.story().battle_item_menu_row_name(row));
}

std::int32_t cc_engine_story_battle_item_menu_row_name_size(
    std::int32_t row) noexcept {
  return g_application.story().battle_item_menu_row_name_size(row);
}

std::int32_t cc_engine_story_battle_item_menu_selected_item() noexcept {
  return g_application.story().battle_item_menu_selected_item();
}

std::int32_t cc_engine_story_battle_item_menu_target_cell(
    std::int32_t index) noexcept {
  return g_application.story().battle_item_menu_target_cell(index);
}

std::int32_t cc_engine_story_battle_item_menu_invalid_serial() noexcept {
  return g_application.story().battle_item_menu_invalid_serial();
}

std::int32_t cc_engine_story_battle_item_menu_result_serial() noexcept {
  return g_application.story().battle_item_menu_result_serial();
}

std::int32_t cc_engine_story_battle_item_menu_result_target() noexcept {
  return g_application.story().battle_item_menu_result_target();
}

std::int32_t cc_engine_story_battle_item_menu_result_hp_delta() noexcept {
  return g_application.story().battle_item_menu_result_hp_delta();
}

std::int32_t cc_engine_story_battle_item_menu_result_mp_delta() noexcept {
  return g_application.story().battle_item_menu_result_mp_delta();
}

std::int32_t cc_engine_story_battle_item_menu_scroll(
    std::int32_t direction) noexcept {
  return g_application.story().scroll_battle_item_menu(direction) ? 1 : 0;
}

std::int32_t cc_engine_story_battle_strategy_menu_visible() noexcept {
  return g_application.story().battle_strategy_menu_visible() ? 1 : 0;
}

std::int32_t cc_engine_story_battle_strategy_menu_count() noexcept {
  return g_application.story().battle_strategy_menu_count();
}

std::int32_t cc_engine_story_battle_strategy_menu_effect_id(
    std::int32_t index) noexcept {
  return g_application.story().battle_strategy_menu_effect_id(index);
}

std::int32_t cc_engine_story_battle_strategy_menu_selected_row() noexcept {
  return g_application.story().battle_strategy_menu_selected_row();
}

std::int32_t cc_engine_story_battle_strategy_menu_hovered_row() noexcept {
  return g_application.story().battle_strategy_menu_hovered_row();
}

std::int32_t cc_engine_story_battle_strategy_menu_pressed_row() noexcept {
  return g_application.story().battle_strategy_menu_pressed_row();
}

std::int32_t cc_engine_story_battle_strategy_menu_scroll_row() noexcept {
  return g_application.story().battle_strategy_menu_scroll_row();
}

std::int32_t cc_engine_story_battle_strategy_menu_cancel_hovered() noexcept {
  return g_application.story().battle_strategy_menu_cancel_hovered() ? 1 : 0;
}

std::int32_t cc_engine_story_battle_strategy_menu_cancel_pressed() noexcept {
  return g_application.story().battle_strategy_menu_cancel_pressed() ? 1 : 0;
}

std::int32_t cc_engine_story_battle_strategy_menu_x() noexcept {
  return g_application.story().battle_strategy_menu_x();
}

std::int32_t cc_engine_story_battle_strategy_menu_y() noexcept {
  return g_application.story().battle_strategy_menu_y();
}

std::int32_t cc_engine_story_battle_strategy_menu_width() noexcept {
  return g_application.story().battle_strategy_menu_width();
}

std::int32_t cc_engine_story_battle_strategy_menu_height() noexcept {
  return g_application.story().battle_strategy_menu_height();
}

std::int32_t cc_engine_story_battle_strategy_menu_list_x() noexcept {
  return g_application.story().battle_strategy_menu_list_x();
}

std::int32_t cc_engine_story_battle_strategy_menu_list_y() noexcept {
  return g_application.story().battle_strategy_menu_list_y();
}

std::int32_t cc_engine_story_battle_strategy_menu_list_width() noexcept {
  return g_application.story().battle_strategy_menu_list_width();
}

std::int32_t cc_engine_story_battle_strategy_menu_list_height() noexcept {
  return g_application.story().battle_strategy_menu_list_height();
}

std::int32_t cc_engine_story_battle_strategy_menu_cancel_x() noexcept {
  return g_application.story().battle_strategy_menu_cancel_x();
}

std::int32_t cc_engine_story_battle_strategy_menu_cancel_y() noexcept {
  return g_application.story().battle_strategy_menu_cancel_y();
}

std::int32_t cc_engine_story_battle_strategy_menu_mp() noexcept {
  return g_application.story().battle_strategy_menu_mp();
}

std::int32_t cc_engine_story_battle_strategy_menu_max_mp() noexcept {
  return g_application.story().battle_strategy_menu_max_mp();
}

std::int32_t cc_engine_story_battle_strategy_menu_actor_slot() noexcept {
  return g_application.story().battle_strategy_menu_actor_slot();
}

std::int32_t cc_engine_story_battle_strategy_detail_visible() noexcept {
  return g_application.story().battle_strategy_detail_visible() ? 1 : 0;
}

std::int32_t cc_engine_story_battle_strategy_detail_effect_id() noexcept {
  return g_application.story().battle_strategy_detail_effect_id();
}

std::int32_t cc_engine_story_battle_strategy_detail_confirm_hovered() noexcept {
  return g_application.story().battle_strategy_detail_confirm_hovered() ? 1 : 0;
}

std::int32_t cc_engine_story_battle_strategy_detail_confirm_pressed() noexcept {
  return g_application.story().battle_strategy_detail_confirm_pressed() ? 1 : 0;
}

std::int32_t cc_engine_story_battle_strategy_detail_x() noexcept {
  return g_application.story().battle_strategy_detail_x();
}

std::int32_t cc_engine_story_battle_strategy_detail_y() noexcept {
  return g_application.story().battle_strategy_detail_y();
}

std::int32_t cc_engine_story_battle_strategy_target_active() noexcept {
  return g_application.story().battle_strategy_target_active() ? 1 : 0;
}

std::int32_t cc_engine_story_battle_strategy_target_effect_id() noexcept {
  return g_application.story().battle_strategy_target_effect_id();
}

std::int32_t cc_engine_story_battle_strategy_target_relation() noexcept {
  return g_application.story().battle_strategy_target_relation();
}

std::int32_t cc_engine_story_battle_strategy_target_shape() noexcept {
  return g_application.story().battle_strategy_target_shape();
}

std::int32_t cc_engine_story_battle_strategy_invalid_serial() noexcept {
  return g_application.story().battle_strategy_invalid_serial();
}

std::int32_t cc_engine_story_battle_strategy_invalid_sound_id() noexcept {
  return g_application.story().battle_strategy_invalid_sound_id();
}

std::int32_t cc_engine_story_battle_strategy_invalid_reason() noexcept {
  return g_application.story().battle_strategy_invalid_reason();
}

std::int32_t cc_engine_story_battle_strategy_result_serial() noexcept {
  return g_application.story().battle_strategy_result_serial();
}

std::int32_t cc_engine_story_battle_strategy_result_target_count() noexcept {
  return g_application.story().battle_strategy_result_target_count();
}

std::int32_t cc_engine_story_battle_strategy_result_target_slot(
    std::int32_t index) noexcept {
  return g_application.story().battle_strategy_result_target_slot(index);
}

std::int32_t cc_engine_story_battle_strategy_result_hp_delta(
    std::int32_t index) noexcept {
  return g_application.story().battle_strategy_result_hp_delta(index);
}

std::int32_t cc_engine_story_battle_strategy_result_mp_delta(
    std::int32_t index) noexcept {
  return g_application.story().battle_strategy_result_mp_delta(index);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_weather_effect_serial() noexcept {
  return g_application.story().battle_weather_effect_serial();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_weather_current_selector() noexcept {
  return g_application.story().battle_weather_current_selector();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_weather_display_index() noexcept {
  return g_application.story().battle_weather_display_index();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_weather_transition_serial() noexcept {
  return g_application.story().battle_weather_transition_serial();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_weather_transition_entry() noexcept {
  return g_application.story().battle_weather_transition_entry();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_weather_frame() noexcept {
  return g_application.story().battle_weather_frame();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_weather_animation_active() noexcept {
  return g_application.story().battle_weather_animation_active() ? 1 : 0;
}

std::int32_t cc_engine_story_battle_strategy_target_cell(
    std::int32_t index) noexcept {
  return g_application.story().battle_strategy_target_cell(index);
}

std::int32_t cc_engine_story_battle_strategy_menu_scroll(
    std::int32_t direction) noexcept {
  return g_application.story().scroll_battle_strategy_menu(direction) ? 1 : 0;
}

void cc_engine_story_pointer_secondary() noexcept {
  g_application.story().pointer_secondary();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_mcall_request_serial() noexcept {
  return g_application.story().mcall_request_serial();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_mcall_request_kind() noexcept {
  return g_application.story().mcall_request_kind();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_mcall_request_index() noexcept {
  return g_application.story().mcall_request_index();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_mcall_request_x() noexcept {
  return g_application.story().mcall_request_x();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_mcall_request_y() noexcept {
  return g_application.story().mcall_request_y();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_mcall_request_focus() noexcept {
  return g_application.story().mcall_request_focus() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_acknowledge_mcall_request(
    std::int32_t serial) noexcept {
  return g_application.story().acknowledge_mcall_request(serial) ? 1 : 0;
}

std::int32_t cc_engine_story_battle_test_set_actor_hp(
    std::int32_t slot, std::uint32_t hp) noexcept {
  return g_application.story().set_battle_actor_hp_for_testing(slot, hp) ? 1 : 0;
}

std::int32_t cc_engine_story_battle_test_set_actor_mp(
    std::int32_t slot, std::uint32_t mp) noexcept {
  return g_application.story().set_battle_actor_mp_for_testing(slot, mp) ? 1 : 0;
}

std::int32_t cc_engine_story_battle_test_set_consumable_stock(
    std::int32_t item_id, std::int32_t stock) noexcept {
  return g_application.story().set_consumable_stock_for_testing(
             item_id, static_cast<std::uint8_t>(stock))
             ? 1
             : 0;
}

std::int32_t cc_engine_story_battle_test_set_actor_agility(
    std::int32_t slot, std::uint32_t agility) noexcept {
  return g_application.story().set_battle_actor_agility_for_testing(
             slot, static_cast<std::uint16_t>(agility))
             ? 1
             : 0;
}

std::int32_t cc_engine_story_battle_test_set_actor_equipment(
    std::int32_t slot, std::int32_t equipment_slot,
    std::uint32_t item) noexcept {
  return g_application.story().set_battle_actor_equipment_for_testing(
             slot, equipment_slot, static_cast<std::uint16_t>(item))
             ? 1
             : 0;
}

std::int32_t cc_engine_story_battle_test_set_actor_terrain(
    std::int32_t slot, std::int32_t terrain) noexcept {
  return g_application.story().set_battle_actor_terrain_for_testing(
             slot, static_cast<std::uint8_t>(terrain))
             ? 1
             : 0;
}

std::int32_t cc_engine_story_battle_test_set_actor_render_mode(
    std::int32_t slot, std::int32_t render_mode) noexcept {
  return g_application.story().set_battle_actor_render_mode_for_testing(
             slot, static_cast<std::uint8_t>(render_mode))
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_test_execute_actor_flash_92(
    std::int32_t unit_id) noexcept {
  return g_application.story().execute_actor_flash_92_for_testing(
             static_cast<std::uint16_t>(unit_id))
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_test_execute_rectangle_flash_91(
    std::uint32_t x0, std::uint32_t y0, std::uint32_t x1,
    std::uint32_t y1, std::uint32_t parameter) noexcept {
  return g_application.story().execute_battle_rectangle_flash_91_for_testing(
             x0, y0, x1, y1, parameter)
             ? 1
             : 0;
}

std::int32_t cc_engine_story_battle_test_set_actor_unit(
    std::int32_t slot, std::int32_t unit_id) noexcept {
  return g_application.story().set_battle_actor_unit_for_testing(
             slot, static_cast<std::uint16_t>(unit_id))
             ? 1
             : 0;
}

std::int32_t cc_engine_story_battle_test_set_actor_class_level(
    std::int32_t slot, std::int32_t class_id, std::int32_t level) noexcept {
  return g_application.story().set_battle_actor_class_level_for_testing(
             slot, static_cast<std::uint8_t>(class_id),
             static_cast<std::uint8_t>(level))
             ? 1
             : 0;
}

std::int32_t cc_engine_story_battle_test_set_actor_bytes(
    std::int32_t slot, const std::uint8_t* bytes,
    std::int32_t size) noexcept {
  return g_application.story().set_battle_actor_native_bytes_for_testing(
             slot, bytes, static_cast<std::size_t>(size))
             ? 1
             : 0;
}

std::int32_t cc_engine_story_battle_test_actor_byte(
    std::int32_t slot, std::int32_t offset) noexcept {
  return g_application.story().battle_actor_native_byte_for_testing(
      slot, offset);
}

std::int32_t cc_engine_story_eex_test_place_actor(
    std::int32_t slot, std::int32_t unit_id, std::int32_t x,
    std::int32_t y, std::int32_t status_class, std::uint32_t hp,
    std::int32_t action_mode) noexcept {
  return g_application.story().place_battle_actor_for_testing(
             slot, static_cast<std::uint16_t>(unit_id),
             static_cast<std::uint8_t>(x), static_cast<std::uint8_t>(y),
             static_cast<std::uint8_t>(status_class), hp,
             static_cast<std::uint8_t>(action_mode))
             ? 1
             : 0;
}

std::int32_t cc_engine_story_eex_test_set_state(
    std::int32_t common_word, std::uint32_t interpreter_row1,
    std::int32_t event_latch, std::int32_t runtime_mode) noexcept {
  return g_application.story().set_eex_predicate_state_for_testing(
             static_cast<std::uint16_t>(common_word), interpreter_row1,
             event_latch != 0, static_cast<std::uint8_t>(runtime_mode))
             ? 1
             : 0;
}

std::int32_t cc_engine_story_eex_test_evaluate(
    std::int32_t opcode, std::uint32_t first, std::uint32_t second,
    std::uint32_t third, std::uint32_t fourth,
    std::uint32_t fifth, std::uint32_t sixth,
    std::uint32_t seventh, std::uint32_t eighth) noexcept {
  return g_application.story().evaluate_eex_predicate_for_testing(
      opcode, first, second, third, fourth, fifth, sixth, seventh, eighth);
}

std::int32_t cc_engine_story_battle_test_execute_scenario_presentation_78(
    std::uint32_t mode_value, std::uint32_t actor_value,
    std::uint32_t parameter2, std::uint32_t parameter3,
    std::uint32_t parameter4, std::uint32_t parameter5,
    std::uint32_t direction_filter, std::uint32_t effect_kind,
    std::uint32_t value, std::uint32_t parameter9,
    std::uint32_t parameter10) noexcept {
  return g_application.story().execute_scenario_presentation_78_for_testing(
             mode_value, actor_value, parameter2, parameter3, parameter4,
             parameter5, direction_filter, effect_kind, value, parameter9,
             parameter10)
             ? 1
             : 0;
}

std::int32_t cc_engine_story_battle_test_execute_terrain_33(
    std::uint32_t x, std::uint32_t y, std::uint32_t variant,
    std::uint32_t mode_a, std::uint32_t mode_b) noexcept {
  return g_application.story().execute_terrain_33_for_testing(
             x, y, variant, mode_a, mode_b)
             ? 1
             : 0;
}

std::int32_t cc_engine_story_battle_test_execute_terrain_88(
    std::uint32_t token, std::uint32_t action, std::uint32_t variant,
    std::uint32_t x, std::uint32_t y, std::uint32_t center,
    std::uint32_t quiet) noexcept {
  return g_application.story().execute_terrain_88_for_testing(
             token, action, variant, x, y, center, quiet)
             ? 1
             : 0;
}

std::int32_t cc_engine_story_battle_test_execute_actor_move_85(
    std::uint32_t mode, std::uint32_t unit, std::uint32_t actor_index,
    std::uint32_t x, std::uint32_t y, std::uint32_t direction) noexcept {
  return g_application.story().execute_actor_move_85_for_testing(
             mode, unit, actor_index, x, y, direction)
             ? 1
             : 0;
}

std::int32_t cc_engine_story_battle_test_execute_map_scene_48(
    std::uint32_t unit, std::uint32_t x, std::uint32_t y,
    std::uint32_t direction, std::uint32_t subtype) noexcept {
  return g_application.story().execute_map_scene_48_for_testing(
             unit, x, y, direction, subtype)
             ? 1
             : 0;
}

std::int32_t cc_engine_story_battle_test_execute_effect_49(
    std::uint32_t mode, std::uint32_t unit, std::uint32_t x0,
    std::uint32_t y0, std::uint32_t x1, std::uint32_t y1,
    std::uint32_t direction) noexcept {
  return g_application.story().execute_effect_49_for_testing(
             mode, unit, x0, y0, x1, y1, direction)
             ? 1
             : 0;
}

std::int32_t cc_engine_story_battle_test_execute_effect_50(
    std::uint32_t unit, std::uint32_t x, std::uint32_t y,
    std::uint32_t direction) noexcept {
  return g_application.story().execute_effect_50_for_testing(
             unit, x, y, direction)
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_execute_mcall_107(
    std::int32_t x, std::int32_t y, std::int32_t dispatch,
    std::int32_t focus) noexcept {
  return g_application.story().execute_mcall_107_for_testing(
             x, y, dispatch, focus)
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_execute_unit_visibility_27(
    std::int32_t unit, std::int32_t visible) noexcept {
  return g_application.story().execute_unit_visibility_27_for_testing(
             unit, visible)
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_execute_cursor_31(
    std::int32_t x, std::int32_t y) noexcept {
  return g_application.story().execute_cursor_31_for_testing(x, y)
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_execute_battle_cleanup_84() noexcept {
  return g_application.story().execute_battle_cleanup_84_for_testing()
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_execute_turn_limit_93(
    std::int32_t mode, std::int32_t value) noexcept {
  return g_application.story().execute_turn_limit_93_for_testing(mode, value)
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_execute_character_byte_53(
    std::int32_t unit, std::int32_t value) noexcept {
  return g_application.story().execute_character_byte_53_for_testing(unit, value)
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_set_character_byte(
    std::int32_t identity, std::int32_t offset,
    std::int32_t value) noexcept {
  return g_application.story().set_character_byte_for_testing(
             identity, offset, static_cast<std::uint8_t>(value))
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_execute_character_stat_56(
    std::int32_t unit, std::int32_t attribute,
    std::int32_t operation, std::uint32_t value) noexcept {
  return g_application.story().execute_character_stat_56_for_testing(
             static_cast<std::uint32_t>(unit),
             static_cast<std::uint32_t>(attribute),
             static_cast<std::uint32_t>(operation), value)
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_execute_character_class_82(
    std::int32_t unit, std::int32_t class_id) noexcept {
  return g_application.story()
                 .execute_character_class_82_for_testing(unit, class_id)
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t
cc_engine_story_test_execute_character_equipment_62(
    std::int32_t unit, std::uint32_t item0, std::uint32_t level0,
    std::uint32_t item1, std::uint32_t level1,
    std::uint32_t item2) noexcept {
  return g_application.story()
                 .execute_character_equipment_62_for_testing(
                     static_cast<std::uint32_t>(unit), item0, level0,
                     item1, level1, item2)
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_execute_character_roster_59(
    std::int32_t unit, std::uint32_t mode, std::uint32_t level) noexcept {
  return g_application.story()
                 .execute_character_roster_59_for_testing(
                     static_cast<std::uint32_t>(unit), mode, level)
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_execute_level_growth_57(
    std::int32_t unit, std::int32_t levels) noexcept {
  return g_application.story().execute_level_growth_57_for_testing(unit, levels)
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_execute_control_12() noexcept {
  return g_application.story().execute_control_12_for_testing() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_execute_scene_mode_15(
    std::int32_t mode) noexcept {
  return g_application.story().execute_scene_mode_15_for_testing(
             static_cast<std::uint32_t>(mode))
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_set_scene_mode(
    std::int32_t mode) noexcept {
  return g_application.story().set_scene_mode_for_testing(
             static_cast<std::uint32_t>(mode))
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_execute_scene_refresh_16() noexcept {
  return g_application.story().execute_scene_refresh_16_for_testing() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_execute_mode_nine_17(
    std::int32_t value) noexcept {
  return g_application.story().execute_mode_nine_17_for_testing(
             static_cast<std::uint32_t>(value))
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_execute_fade_in_28()
    noexcept {
  return g_application.story().execute_scene_fade_in_28_for_testing() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_execute_fade_out_29()
    noexcept {
  return g_application.story().execute_scene_fade_out_29_for_testing() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_execute_tick_wait_30()
    noexcept {
  return g_application.story().execute_scene_tick_wait_30_for_testing() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_tick_wait_active() noexcept {
  return g_application.story().story_tick_wait_active() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_execute_runtime_option_40(
    std::int32_t value) noexcept {
  return g_application.story().execute_runtime_option_40_for_testing(
             static_cast<std::uint32_t>(value))
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_execute_audio_35(
    std::int32_t sound_id, std::uint32_t mode) noexcept {
  return g_application.story().execute_audio_35_for_testing(
             static_cast<std::uint32_t>(sound_id), mode)
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_execute_audio_36(
    std::uint32_t selector) noexcept {
  return g_application.story().execute_audio_36_for_testing(selector) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_execute_effect_reset_47()
    noexcept {
  return g_application.story().execute_effect_reset_47_for_testing() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_execute_map_scene_52(
    std::uint32_t unit, std::uint32_t subtype) noexcept {
  return g_application.story().execute_map_scene_52_for_testing(unit, subtype)
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_script_status() noexcept {
  return g_application.story().script_status();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_session_transition_serial() noexcept {
  return g_application.story().battle_session_transition_serial();
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_ui_media_mode() noexcept {
  return g_application.story().ui_media_mode();
}

EMSCRIPTEN_KEEPALIVE std::int32_t
cc_engine_story_ui_media_completion_id() noexcept {
  return g_application.story().ui_media_completion_id();
}

EMSCRIPTEN_KEEPALIVE std::int32_t
cc_engine_story_test_request_ui_media(std::int32_t mode) noexcept {
  return g_application.story().request_ui_media_for_testing(mode) ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_scenario_runtime_option_203c() noexcept {
  return static_cast<std::int32_t>(g_application.story().scenario_runtime_option_203c());
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_svcmn_e5s_byte(
    std::int32_t index) noexcept {
  return g_application.story().svcmn_e5s_byte(index);
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_set_scenario_config_byte(
    std::int32_t index, std::int32_t value) noexcept {
  return g_application.story().set_scenario_config_byte_for_testing(
             index, static_cast<std::uint8_t>(value))
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_test_execute_strategy_effect(
    std::int32_t owner_slot, std::int32_t target_slot,
    std::int32_t effect_id) noexcept {
  return g_application.story().execute_battle_strategy_effect_for_testing(
             owner_slot, target_slot, effect_id)
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_test_apply_weather_selection(
    std::int32_t requested) noexcept {
  return g_application.story().apply_battle_weather_selection_for_testing(
             static_cast<std::uint8_t>(requested))
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE void cc_engine_story_test_update_weather(
    std::uint32_t now_ms) noexcept {
  g_application.story().update_battle_weather_for_testing(now_ms);
}

std::int32_t cc_engine_story_battle_test_begin_removal(
    std::int32_t slot, std::int32_t parameter1,
    std::int32_t parameter2) noexcept {
  return g_application.story().begin_battle_removal_for_testing(
             slot, static_cast<std::uint8_t>(parameter1),
             static_cast<std::uint8_t>(parameter2))
             ? 1
             : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_test_state_byte() noexcept {
  return g_application.story().battle_test_state_byte();
}

EMSCRIPTEN_KEEPALIVE std::int32_t
cc_engine_story_battle_test_scripted_removal_active() noexcept {
  return g_application.story().battle_test_scripted_removal_active() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_test_group_count(
    std::int32_t group) noexcept {
  return g_application.story().battle_test_group_count(group);
}

std::int32_t cc_engine_story_battle_test_settle_actor(
    std::int32_t slot) noexcept {
  return g_application.story().settle_battle_actor_stats_for_testing(slot) ? 1 : 0;
}

std::int32_t cc_engine_story_battle_test_settle_side(
    std::int32_t first_slot, std::int32_t slot_limit) noexcept {
  return g_application.story().settle_battle_side_stats_for_testing(
      first_slot, slot_limit);
}

std::int32_t cc_engine_story_battle_test_begin_enemy_turn() noexcept {
  return g_application.story().begin_enemy_turn_for_testing() ? 1 : 0;
}

EMSCRIPTEN_KEEPALIVE std::int32_t cc_engine_story_battle_test_begin_friendly_turn() noexcept {
  return g_application.story().begin_friendly_turn_for_testing() ? 1 : 0;
}

std::int32_t cc_engine_story_battle_test_actor_experience(
    std::int32_t slot) noexcept {
  return g_application.story().battle_actor_unit_experience_for_testing(slot);
}

std::int32_t cc_engine_story_battle_test_actor_equipment_level(
    std::int32_t slot, std::int32_t equipment_slot) noexcept {
  return g_application.story().battle_actor_equipment_level_for_testing(
      slot, equipment_slot);
}

std::int32_t cc_engine_story_battle_test_actor_equipment_experience(
    std::int32_t slot, std::int32_t equipment_slot) noexcept {
  return g_application.story().battle_actor_equipment_experience_for_testing(
      slot, equipment_slot);
}

std::int32_t cc_engine_story_battle_test_actor_character_byte(
    std::int32_t slot, std::int32_t offset) noexcept {
  return g_application.story().battle_actor_character_byte_for_testing(
      slot, offset);
}

std::int32_t cc_engine_story_battle_test_set_equipment_item_byte(
    std::int32_t item, std::int32_t offset, std::int32_t value) noexcept {
  return g_application.story().set_equipment_item_byte_for_testing(
             item, offset, static_cast<std::uint8_t>(value))
             ? 1
             : 0;
}

std::int32_t cc_engine_story_battle_test_equipment_item_byte(
    std::int32_t item, std::int32_t offset) noexcept {
  return g_application.story().equipment_item_byte_for_testing(item, offset);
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
