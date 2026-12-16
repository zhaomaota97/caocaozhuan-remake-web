#include <caocao/startup_application.hpp>

#include <cstdint>

namespace {

caocao::game::StartupApplication g_application;
caocao::game::AudioCommand g_last_audio{};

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
