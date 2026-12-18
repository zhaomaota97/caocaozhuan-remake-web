$ErrorActionPreference = 'Stop'

$root = Split-Path $PSScriptRoot -Parent
$dist = Join-Path $root 'dist'
$repositoryRoot = Split-Path $root -Parent
$sharedCore = Join-Path $repositoryRoot 'shared\game_core'
$emccCandidates = @(
  $env:CAOCAO_EMCC,
  (Join-Path $env:USERPROFILE '.cache\caocao-emsdk\upstream\emscripten\emcc.exe'),
  'C:\Users\40902\.cache\caocao-emsdk\upstream\emscripten\emcc.exe'
) | Where-Object { $_ }
$emcc = $emccCandidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (-not $emcc) {
  throw 'Emscripten emcc.exe was not found. Set CAOCAO_EMCC or install emsdk.'
}

New-Item -ItemType Directory -Force -Path $dist | Out-Null
Copy-Item -LiteralPath (Join-Path $root 'web\index.html') -Destination $dist -Force
Copy-Item -LiteralPath (Join-Path $root 'web\main.js') -Destination $dist -Force
Copy-Item -LiteralPath (Join-Path $root 'web\native-scene.js') -Destination $dist -Force
Copy-Item -LiteralPath (Join-Path $root 'web\playback-clock.js') -Destination $dist -Force
Copy-Item -LiteralPath (Join-Path $root 'web\native-indexed-blend.js') -Destination $dist -Force
Copy-Item -LiteralPath (Join-Path $root 'web\native-palette-index.js') -Destination $dist -Force
Copy-Item -LiteralPath (Join-Path $root 'web\indexed-png.js') -Destination $dist -Force
Copy-Item -LiteralPath (Join-Path $root 'web\e5-container.js') -Destination $dist -Force
Copy-Item -LiteralPath (Join-Path $root 'web\style.css') -Destination $dist -Force
Copy-Item -LiteralPath (Join-Path $root 'public\assets') -Destination $dist -Recurse -Force
Copy-Item -LiteralPath (Join-Path $repositoryRoot 'data\mappings\native-ui-templates.json') `
  -Destination (Join-Path $dist 'assets\native-scene\native-ui-templates.json') -Force
Copy-Item -LiteralPath (Join-Path $repositoryRoot 'data\mappings\treasure-catalog.json') `
  -Destination (Join-Path $dist 'assets\native-scene\treasure-catalog.json') -Force
Copy-Item -LiteralPath (Join-Path $repositoryRoot 'data\mappings\imsg.csv') `
  -Destination (Join-Path $dist 'assets\native-scene\imsg.csv') -Force
Copy-Item -LiteralPath (Join-Path $repositoryRoot 'data\mappings\native-unit-info-group-faces.json') `
  -Destination (Join-Path $dist 'assets\native-scene\native-unit-info-group-faces.json') -Force
Copy-Item -LiteralPath (Join-Path $repositoryRoot 'data\mappings\native-unit-info-messages.json') `
  -Destination (Join-Path $dist 'assets\native-scene\native-unit-info-messages.json') -Force
Copy-Item -LiteralPath (Join-Path $repositoryRoot 'data\mappings\native-progress-brushes.json') `
  -Destination (Join-Path $dist 'assets\native-scene\native-progress-brushes.json') -Force
Copy-Item -LiteralPath (Join-Path $repositoryRoot 'data\rules\class-attack-ranges.json') `
  -Destination (Join-Path $dist 'assets\native-scene\class-attack-ranges.json') -Force

& (Join-Path (Split-Path $emcc -Parent) 'em++.exe') `
  '-Wl,--export=cc_engine_story_battle_outcome' `
  '-Wl,--export=cc_engine_story_battle_outcome_resolved' `
  '-Wl,--export=cc_engine_story_battle_test_state_byte' `
  '-Wl,--export=cc_engine_story_battle_test_scripted_removal_active' `
  '-Wl,--export=cc_engine_story_battle_test_group_count' `
  '-Wl,--export=cc_engine_story_last_executed_opcode' `
  '-Wl,--export=cc_engine_story_recent_executed_opcode' `
  '-Wl,--export=cc_engine_story_flag' `
  '-Wl,--export=cc_engine_story_test_set_flag' `
  '-Wl,--export=cc_engine_treasure_catalog_hovered_index' `
  '-Wl,--export=cc_engine_treasure_catalog_scroll_row' `
  '-Wl,--export=cc_engine_treasure_catalog_detail_index' `
  '-Wl,--export=cc_engine_treasure_catalog_detail_open' `
  (Join-Path $root 'src\engine.cpp') `
  '-Wl,--export=cc_engine_story_battle_test_set_actor_bytes' `
  '-Wl,--export=cc_engine_story_battle_test_actor_byte' `
  '-Wl,--export=cc_engine_story_eex_test_place_actor' `
  '-Wl,--export=cc_engine_story_eex_test_set_state' `
  '-Wl,--export=cc_engine_story_eex_test_evaluate' `
  '-Wl,--export=cc_engine_story_battle_test_execute_scenario_presentation_78' `
  '-Wl,--export=cc_engine_story_battle_test_execute_terrain_33' `
  '-Wl,--export=cc_engine_story_battle_test_execute_terrain_88' `
  '-Wl,--export=cc_engine_story_battle_test_execute_actor_move_85' `
  '-Wl,--export=cc_engine_story_battle_test_execute_rectangle_flash_91' `
  '-Wl,--export=cc_engine_story_battle_test_execute_map_scene_48' `
  '-Wl,--export=cc_engine_story_battle_test_execute_effect_49' `
  '-Wl,--export=cc_engine_story_battle_test_execute_effect_50' `
  '-Wl,--export=cc_engine_story_test_execute_mcall_107' `
  '-Wl,--export=cc_engine_story_test_execute_audio_35' `
  '-Wl,--export=cc_engine_story_test_execute_audio_36' `
  '-Wl,--export=cc_engine_story_test_execute_effect_reset_47' `
  '-Wl,--export=cc_engine_story_test_set_scenario_config_byte' `
  '-Wl,--export=cc_engine_story_battle_test_execute_strategy_effect' `
  '-Wl,--export=cc_engine_story_test_apply_weather_selection' `
  '-Wl,--export=cc_engine_story_battle_weather_effect_serial' `
  '-Wl,--export=cc_engine_story_battle_weather_current_selector' `
  '-Wl,--export=cc_engine_story_battle_weather_display_index' `
  '-Wl,--export=cc_engine_story_battle_weather_transition_serial' `
  '-Wl,--export=cc_engine_story_battle_weather_transition_entry' `
  '-Wl,--export=cc_engine_story_battle_weather_frame' `
  '-Wl,--export=cc_engine_story_battle_weather_animation_active' `
  '-Wl,--export=cc_engine_story_battle_set_effect_definition' `
  '-Wl,--export=cc_engine_story_battle_item_menu_visible' `
  '-Wl,--export=cc_engine_story_battle_item_menu_target_active' `
  '-Wl,--export=cc_engine_story_battle_item_menu_count' `
  '-Wl,--export=cc_engine_story_battle_item_menu_item' `
  '-Wl,--export=cc_engine_story_battle_item_menu_selected_row' `
  '-Wl,--export=cc_engine_story_battle_item_menu_hovered_row' `
  '-Wl,--export=cc_engine_story_battle_item_menu_pressed_row' `
  '-Wl,--export=cc_engine_story_battle_item_menu_scroll_row' `
  '-Wl,--export=cc_engine_story_battle_item_menu_cancel_hovered' `
  '-Wl,--export=cc_engine_story_battle_item_menu_cancel_pressed' `
  '-Wl,--export=cc_engine_story_battle_item_menu_x' `
  '-Wl,--export=cc_engine_story_battle_item_menu_y' `
  '-Wl,--export=cc_engine_story_battle_item_menu_width' `
  '-Wl,--export=cc_engine_story_battle_item_menu_height' `
  '-Wl,--export=cc_engine_story_battle_item_menu_list_x' `
  '-Wl,--export=cc_engine_story_battle_item_menu_list_y' `
  '-Wl,--export=cc_engine_story_battle_item_menu_list_width' `
  '-Wl,--export=cc_engine_story_battle_item_menu_list_height' `
  '-Wl,--export=cc_engine_story_battle_item_menu_cancel_x' `
  '-Wl,--export=cc_engine_story_battle_item_menu_cancel_y' `
  '-Wl,--export=cc_engine_story_battle_item_menu_row_category' `
  '-Wl,--export=cc_engine_story_battle_item_menu_row_icon' `
  '-Wl,--export=cc_engine_story_battle_item_menu_row_stock' `
  '-Wl,--export=cc_engine_story_battle_item_menu_row_enabled' `
  '-Wl,--export=cc_engine_story_battle_item_menu_row_name' `
  '-Wl,--export=cc_engine_story_battle_item_menu_row_name_size' `
  '-Wl,--export=cc_engine_story_battle_item_menu_selected_item' `
  '-Wl,--export=cc_engine_story_battle_item_menu_target_cell' `
  '-Wl,--export=cc_engine_story_battle_item_menu_invalid_serial' `
  '-Wl,--export=cc_engine_story_battle_item_menu_result_serial' `
  '-Wl,--export=cc_engine_story_battle_item_menu_result_target' `
  '-Wl,--export=cc_engine_story_battle_item_menu_result_hp_delta' `
  '-Wl,--export=cc_engine_story_battle_item_menu_result_mp_delta' `
  '-Wl,--export=cc_engine_story_battle_item_menu_scroll' `
  '-Wl,--export=cc_engine_story_battle_strategy_target_active' `
  '-Wl,--export=cc_engine_story_battle_strategy_target_effect_id' `
  '-Wl,--export=cc_engine_story_battle_strategy_target_relation' `
  '-Wl,--export=cc_engine_story_battle_strategy_target_shape' `
  '-Wl,--export=cc_engine_story_battle_strategy_invalid_serial' `
  '-Wl,--export=cc_engine_story_battle_strategy_invalid_sound_id' `
  '-Wl,--export=cc_engine_story_battle_strategy_invalid_reason' `
  '-Wl,--export=cc_engine_story_battle_strategy_result_serial' `
  '-Wl,--export=cc_engine_story_battle_strategy_result_target_count' `
  '-Wl,--export=cc_engine_story_battle_strategy_result_target_slot' `
  '-Wl,--export=cc_engine_story_battle_strategy_result_hp_delta' `
  '-Wl,--export=cc_engine_story_battle_strategy_result_mp_delta' `
  '-Wl,--export=cc_engine_story_battle_strategy_target_cell' `
  '-Wl,--export=cc_engine_story_mcall_request_serial' `
  '-Wl,--export=cc_engine_story_mcall_request_kind' `
  '-Wl,--export=cc_engine_story_mcall_request_index' `
  '-Wl,--export=cc_engine_story_mcall_request_x' `
  '-Wl,--export=cc_engine_story_mcall_request_y' `
  '-Wl,--export=cc_engine_story_mcall_request_focus' `
  '-Wl,--export=cc_engine_story_acknowledge_mcall_request' `
  '-Wl,--export=cc_engine_story_load_pmap' `
  '-Wl,--export=cc_engine_story_map_effect_count' `
  '-Wl,--export=cc_engine_story_map_effect_path_status' `
  '-Wl,--export=cc_engine_story_motion_active' `
  '-Wl,--export=cc_engine_story_motion_path_offset' `
  '-Wl,--export=cc_engine_story_motion_path_size' `
  '-Wl,--export=cc_engine_story_map_effect_active' `
  '-Wl,--export=cc_engine_story_map_effect_identity' `
  '-Wl,--export=cc_engine_story_map_effect_x' `
  '-Wl,--export=cc_engine_story_map_effect_y' `
  '-Wl,--export=cc_engine_story_map_effect_screen_x' `
  '-Wl,--export=cc_engine_story_map_effect_screen_y' `
  '-Wl,--export=cc_engine_story_map_effect_facing' `
  '-Wl,--export=cc_engine_story_map_effect_frame' `
  '-Wl,--export=cc_engine_story_map_effect_subtype' `
  '-Wl,--export=cc_engine_story_battle_terrain' `
  '-Wl,--export=cc_engine_story_battle_terrain_sound_serial' `
  '-Wl,--export=cc_engine_story_battle_terrain_sound_id' `
  '-Wl,--export=cc_engine_story_portrait_actor_count' `
  '-Wl,--export=cc_engine_story_portrait_actor_active' `
  '-Wl,--export=cc_engine_story_portrait_actor_unit' `
  '-Wl,--export=cc_engine_story_portrait_actor_portrait' `
  '-Wl,--export=cc_engine_story_portrait_flags' `
  '-Wl,--export=cc_engine_story_header_title_active' `
  '-Wl,--export=cc_engine_story_header_title' `
  '-Wl,--export=cc_engine_story_header_title_size' `
  '-Wl,--export=cc_engine_story_header_location_active' `
  '-Wl,--export=cc_engine_story_header_location' `
  '-Wl,--export=cc_engine_story_header_location_size' `
  '-Wl,--export=cc_engine_story_test_resolve_portrait' `
  '-Wl,--export=cc_engine_story_test_set_portrait_context' `
  '-Wl,--export=cc_engine_story_party_candidate_portrait' `
  '-Wl,--export=cc_engine_story_party_candidate_record_index' `
  '-Wl,--export=cc_engine_story_party_selected_candidate' `
  '-Wl,--export=cc_engine_story_portrait_actor_x' `
  '-Wl,--export=cc_engine_story_portrait_actor_y' `
  '-Wl,--export=cc_engine_story_portrait_dismissal_active' `
  '-Wl,--export=cc_engine_story_portrait_dismissal_slot' `
  '-Wl,--export=cc_engine_story_portrait_dismissal_frame' `
  '-Wl,--export=cc_engine_story_text_row_count' `
  '-Wl,--export=cc_engine_story_text_row_x' `
  '-Wl,--export=cc_engine_story_text_row_y' `
  '-Wl,--export=cc_engine_story_text_row_text' `
  '-Wl,--export=cc_engine_story_text_row_text_size' `
  '-Wl,--export=cc_engine_story_text_wait_active' `
  '-Wl,--export=cc_engine_story_battle_notice_active' `
  '-Wl,--export=cc_engine_story_battle_notice_text' `
  '-Wl,--export=cc_engine_story_battle_notice_text_size' `
  '-Wl,--export=cc_engine_story_battle_notice_elapsed_ms' `
  '-Wl,--export=cc_engine_story_duel_active' `
  '-Wl,--export=cc_engine_story_duel_selected' `
  '-Wl,--export=cc_engine_story_duel_phase' `
  '-Wl,--export=cc_engine_story_duel_remaining_ms' `
  '-Wl,--export=cc_engine_story_duel_unit' `
  '-Wl,--export=cc_engine_story_duel_portrait' `
  '-Wl,--export=cc_engine_story_duel_pose' `
  '-Wl,--export=cc_engine_story_duel_step' `
  '-Wl,--export=cc_engine_story_duel_control' `
  '-Wl,--export=cc_engine_story_duel_text' `
  '-Wl,--export=cc_engine_story_duel_text_size' `
  '-Wl,--export=cc_engine_story_battle_condition_visible' `
  '-Wl,--export=cc_engine_story_battle_condition_phase' `
  '-Wl,--export=cc_engine_story_battle_condition_remaining_ms' `
  '-Wl,--export=cc_engine_story_battle_condition_row_count' `
  '-Wl,--export=cc_engine_story_battle_condition_row_x' `
  '-Wl,--export=cc_engine_story_battle_condition_row_y' `
  '-Wl,--export=cc_engine_story_battle_condition_row_height' `
  '-Wl,--export=cc_engine_story_battle_condition_row_role' `
  '-Wl,--export=cc_engine_story_battle_condition_row_text' `
  '-Wl,--export=cc_engine_story_battle_condition_row_text_size' `
  '-Wl,--export=cc_engine_story_battle_turn_limit' `
  '-Wl,--export=cc_engine_roster_overview_friendly' `
  '-Wl,--export=cc_engine_roster_overview_row_count' `
  '-Wl,--export=cc_engine_roster_overview_row_slot' `
  '-Wl,--export=cc_engine_roster_overview_row_actor_byte' `
  '-Wl,--export=cc_engine_roster_overview_selected_row' `
  '-Wl,--export=cc_engine_roster_overview_hovered_row' `
  '-Wl,--export=cc_engine_roster_overview_scroll_row' `
  '-Wl,--export=cc_engine_roster_overview_sort_column' `
  '-Wl,--export=cc_engine_pointer_double_click' `
  '-Wl,--export=cc_engine_unit_info_unit_id' `
  '-Wl,--export=cc_engine_unit_info_roster_row' `
  '-Wl,--export=cc_engine_unit_info_actor_slot' `
  '-Wl,--export=cc_engine_unit_info_strategy_count' `
  '-Wl,--export=cc_engine_unit_info_strategy_effect_id' `
  '-Wl,--export=cc_engine_unit_info_biography_message_id' `
  '-Wl,--export=cc_engine_unit_info_page' `
  '-Wl,--export=cc_engine_unit_info_can_previous' `
  '-Wl,--export=cc_engine_unit_info_can_next' `
  '-Wl,--export=cc_engine_story_battle_actor_native_byte' `
  '-Wl,--export=cc_engine_story_class_growth_byte' `
  '-Wl,--export=cc_engine_story_character_attribute_rank' `
  '-Wl,--export=cc_engine_story_class_attribute_rank_byte' `
  '-Wl,--export=cc_engine_story_class_ability_gauge_type' `
  '-Wl,--export=cc_engine_story_class_ability_gauge_max' `
  '-Wl,--export=cc_engine_story_class_movement' `
  '-Wl,--export=cc_engine_story_class_equipment_index' `
  '-Wl,--export=cc_engine_editor_row_count' `
  '-Wl,--export=cc_engine_editor_selected_row' `
  '-Wl,--export=cc_engine_editor_hovered_row' `
  '-Wl,--export=cc_engine_editor_scroll_row' `
  '-Wl,--export=cc_engine_story_class_attack_range' `
  '-Wl,--export=cc_engine_story_set_class_attack_range' `
  '-Wl,--export=cc_engine_story_reset_class_attack_ranges' `
  '-Wl,--export=cc_engine_story_portrait_for_unit' `
  '-Wl,--export=cc_engine_story_character_byte' `
  '-Wl,--export=cc_engine_story_character_gauge_max' `
  '-Wl,--export=cc_engine_story_test_set_character_byte' `
  '-Wl,--export=cc_engine_environment_auto_maximize_enabled' `
  '-Wl,--export=cc_engine_environment_auto_minimap_enabled' `
  '-Wl,--export=cc_engine_environment_keep_dialogue_open_enabled' `
  '-Wl,--export=cc_engine_environment_message_speed' `
  '-Wl,--export=cc_engine_environment_movement_speed' `
  '-Wl,--export=cc_engine_set_host_viewport' `
  '-Wl,--export=cc_engine_auto_maximized' `
  '-Wl,--export=cc_engine_story_battle_view_width' `
  '-Wl,--export=cc_engine_story_battle_view_height' `
  '-Wl,--export=cc_engine_story_battle_view_top' `
  (Join-Path $sharedCore 'src\startup_application.cpp') `
  (Join-Path $sharedCore 'src\story_runtime.cpp') `
  (Join-Path $sharedCore 'src\story_runtime_state.cpp') `
  '-I' (Join-Path $sharedCore 'include') `
  -std=c++20 `
  -O2 `
  -sMODULARIZE=1 `
  -sEXPORT_ES6=1 `
  '-sENVIRONMENT=web,node' `
  -sFILESYSTEM=0 `
  -sALLOW_MEMORY_GROWTH=1 `
  '-sEXPORTED_FUNCTIONS=_malloc,_free,_cc_engine_reset,_cc_engine_update,_cc_engine_media_finished,_cc_engine_stage,_cc_engine_client_width,_cc_engine_client_height,_cc_engine_window_width,_cc_engine_window_height,_cc_engine_client_origin_x,_cc_engine_client_origin_y,_cc_engine_menu_x,_cc_engine_menu_y,_cc_engine_menu_width,_cc_engine_menu_height,_cc_engine_menu_visible,_cc_engine_focused,_cc_engine_menu_count,_cc_engine_menu_button_x,_cc_engine_menu_button_y,_cc_engine_menu_button_width,_cc_engine_menu_button_height,_cc_engine_menu_command,_cc_engine_menu_label,_cc_engine_top_menu_count,_cc_engine_top_menu_label,_cc_engine_top_menu_label_size,_cc_engine_top_menu_root_state,_cc_engine_top_menu_open_root,_cc_engine_top_menu_hovered_root,_cc_engine_top_menu_hovered_item,_cc_engine_top_menu_pressed_item,_cc_engine_top_menu_root_x,_cc_engine_top_menu_root_y,_cc_engine_top_menu_root_width,_cc_engine_top_menu_root_height,_cc_engine_top_menu_popup_x,_cc_engine_top_menu_popup_y,_cc_engine_top_menu_popup_width,_cc_engine_top_menu_popup_height,_cc_engine_top_menu_item_count,_cc_engine_top_menu_item_x,_cc_engine_top_menu_item_y,_cc_engine_top_menu_item_width,_cc_engine_top_menu_item_height,_cc_engine_top_menu_item_command,_cc_engine_top_menu_item_state,_cc_engine_top_menu_item_label,_cc_engine_top_menu_item_label_size,_cc_engine_top_menu_item_checked,_cc_engine_set_playback_rate,_cc_engine_native_dialog_visible,_cc_engine_native_dialog_resource,_cc_engine_native_dialog_hovered_control,_cc_engine_native_dialog_pressed_control,_cc_engine_native_dialog_close_pressed,_cc_engine_native_dialog_has_close_button,_cc_engine_small_map_visible,_cc_engine_small_map_window_x,_cc_engine_small_map_window_y,_cc_engine_small_map_window_width,_cc_engine_small_map_window_height,_cc_engine_small_map_client_x,_cc_engine_small_map_client_y,_cc_engine_small_map_client_width,_cc_engine_small_map_client_height,_cc_engine_small_map_viewport_x,_cc_engine_small_map_viewport_y,_cc_engine_small_map_viewport_width,_cc_engine_small_map_viewport_height,_cc_engine_small_map_close_x,_cc_engine_small_map_close_y,_cc_engine_small_map_close_width,_cc_engine_small_map_close_height,_cc_engine_small_map_dragging,_cc_engine_small_map_close_hovered,_cc_engine_small_map_close_pressed,_cc_engine_set_small_map_pointer,_cc_engine_native_dialog_x,_cc_engine_native_dialog_y,_cc_engine_native_dialog_width,_cc_engine_native_dialog_height,_cc_engine_native_dialog_client_x,_cc_engine_native_dialog_client_y,_cc_engine_native_dialog_client_width,_cc_engine_native_dialog_client_height,_cc_engine_native_dialog_confirm_x,_cc_engine_native_dialog_confirm_y,_cc_engine_native_dialog_confirm_width,_cc_engine_native_dialog_confirm_height,_cc_engine_native_dialog_cancel_x,_cc_engine_native_dialog_cancel_y,_cc_engine_native_dialog_cancel_width,_cc_engine_native_dialog_cancel_height,_cc_engine_native_dialog_control_x,_cc_engine_native_dialog_control_y,_cc_engine_native_dialog_control_width,_cc_engine_native_dialog_control_height,_cc_engine_native_dialog_control_state,_cc_engine_native_dialog_control_default,_cc_engine_item_overview_tab,_cc_engine_item_overview_scroll_row,_cc_engine_item_overview_selected_row,_cc_engine_item_overview_row_count,_cc_engine_item_overview_row_item,_cc_engine_item_overview_row_owner,_cc_engine_item_overview_row_level,_cc_engine_item_overview_row_experience,_cc_engine_item_overview_item_detail_open,_cc_engine_item_overview_item_detail_item_id,_cc_engine_item_overview_item_detail_level,_cc_engine_item_overview_item_detail_experience,_cc_engine_environment_combo_open,_cc_engine_environment_combo_hovered_option,_cc_engine_environment_dialogue_pattern_label,_cc_engine_environment_dialogue_pattern_label_size,_cc_engine_environment_music_enabled,_cc_engine_environment_sound_enabled,_cc_engine_window_title,_cc_engine_presentation_asset,_cc_engine_menu_asset,_cc_engine_active_video_asset,_cc_engine_active_video_x,_cc_engine_active_video_y,_cc_engine_active_video_width,_cc_engine_active_video_height,_cc_engine_set_focus,_cc_engine_set_pointer,_cc_engine_set_screen_pointer,_cc_engine_set_screen_metrics,_cc_engine_native_item_detail_origin_x,_cc_engine_native_item_detail_origin_y,_cc_engine_native_item_detail_dragging,_cc_engine_native_item_detail_visible,_cc_engine_native_item_detail_dismiss,_cc_engine_native_dialog_pointer_secondary,_cc_engine_hovered_menu,_cc_engine_pressed_menu,_cc_engine_pointer_down,_cc_engine_pointer_up,_cc_engine_cancel_pointer,_cc_engine_key_down,_cc_engine_take_command,_cc_engine_story_load,_cc_engine_story_load_queued,_cc_engine_story_seed_default_direct_scenario_party,_cc_engine_prepare_direct_scenario,_cc_engine_story_set_combat_scenario,_cc_engine_story_error,_cc_engine_story_selector,_cc_engine_queued_story_selector,_cc_engine_queued_story_asset,_cc_engine_story_loaded,_cc_engine_story_started,_cc_engine_story_scene_ready,_cc_engine_story_dialogue_visible,_cc_engine_story_choice_visible,_cc_engine_story_choice_count,_cc_engine_story_choice_portrait,_cc_engine_story_choice_hovered,_cc_engine_story_choice_pressed,_cc_engine_story_selected_choice,_cc_engine_story_choice_text,_cc_engine_story_choice_text_size,_cc_engine_story_load_battle_data,_cc_engine_story_load_combat_data,_cc_engine_story_load_effect_learning,_cc_engine_story_set_battle_map,_cc_engine_story_load_battle_terrain,_cc_engine_story_load_pmap,_cc_engine_story_battle_width,_cc_engine_story_battle_height,_cc_engine_story_battle_actor_count,_cc_engine_story_battle_actor_unit,_cc_engine_story_battle_actor_selection,_cc_engine_story_battle_actor_status,_cc_engine_story_battle_actor_render_mode,_cc_engine_story_battle_actor_x,_cc_engine_story_battle_actor_y,_cc_engine_story_battle_actor_flags,_cc_engine_story_battle_actor_direction,_cc_engine_story_battle_actor_action,_cc_engine_story_battle_actor_class,_cc_engine_story_battle_actor_level,_cc_engine_story_battle_actor_hp,_cc_engine_story_battle_actor_max_hp,_cc_engine_story_battle_actor_mp,_cc_engine_story_battle_actor_max_mp,_cc_engine_story_battle_actor_attack,_cc_engine_story_battle_actor_defense,_cc_engine_story_battle_actor_agility,_cc_engine_story_battle_actor_luck,_cc_engine_story_battle_actor_spirit,_cc_engine_story_battle_actor_status_flags,_cc_engine_story_battle_actor_affiliation,_cc_engine_story_battle_actor_terrain,_cc_engine_story_battle_actor_experience,_cc_engine_story_battle_actor_equipment_experience,_cc_engine_story_battle_actor_terrain_adaptation,_cc_engine_story_battle_actor_resource,_cc_engine_story_battle_actor_equipment,_cc_engine_story_battle_occupancy,_cc_engine_story_battle_terrain,_cc_engine_story_battle_terrain_sound_serial,_cc_engine_story_battle_terrain_sound_id,_cc_engine_story_battle_hover_x,_cc_engine_story_battle_hover_y,_cc_engine_story_battle_hover_slot,_cc_engine_story_cursor_mode,_cc_engine_story_scroll_battlefield,_cc_engine_story_battle_selected_slot,_cc_engine_story_battle_phase,_cc_engine_story_battle_ai_active,_cc_engine_story_battle_ai_slot,_cc_engine_story_battle_turn_side,_cc_engine_story_battle_round,_cc_engine_story_battle_camera_x,_cc_engine_story_battle_camera_y,_cc_engine_story_battle_move_cell,_cc_engine_story_battle_attack_cell,_cc_engine_story_battle_actor_draw_x,_cc_engine_story_battle_actor_draw_y,_cc_engine_story_battle_actor_frame,_cc_engine_story_battle_attack_step,_cc_engine_story_battle_attack_frame_count,_cc_engine_story_battle_attack_frame_step,_cc_engine_story_battle_attack_frame_hold,_cc_engine_story_battle_attack_attacker_visual,_cc_engine_story_battle_attack_attacker_frame,_cc_engine_story_battle_attack_attacker_flash_count,_cc_engine_story_battle_attack_attacker_flash,_cc_engine_story_battle_attack_defender_visual,_cc_engine_story_battle_attack_defender_frame,_cc_engine_story_battle_attack_defender_flash_count,_cc_engine_story_battle_attack_defender_flash,_cc_engine_story_battle_attack_defender_critical_color,_cc_engine_story_battle_attack_defender_offset_x,_cc_engine_story_battle_attack_defender_offset_y,_cc_engine_story_battle_attack_defender_direction,_cc_engine_story_battle_attack_sound_serial,_cc_engine_story_battle_attack_sound_id,_cc_engine_story_battle_removal_mode,_cc_engine_story_battle_removal_slot,_cc_engine_story_battle_removal_frame_count,_cc_engine_story_battle_removal_frame_offset,_cc_engine_story_battle_removal_frame_kind,_cc_engine_story_battle_removal_frame_number,_cc_engine_story_battle_removal_frame_height,_cc_engine_story_battle_removal_frame_flash_count,_cc_engine_story_battle_removal_frame_flash,_cc_engine_story_battle_removal_frame_opacity,_cc_engine_story_battle_removal_frame_hold,_cc_engine_story_battle_removal_sound_serial,_cc_engine_story_battle_removal_sound_id,_cc_engine_story_battle_attack_attacker,_cc_engine_story_battle_attack_counter_depth,_cc_engine_story_battle_attack_target,_cc_engine_story_battle_attack_damage,_cc_engine_story_battle_attack_mp_damage,_cc_engine_story_battle_attack_critical,_cc_engine_story_battle_attack_iteration,_cc_engine_story_battle_attack_result_visible,_cc_engine_story_battle_stat_settlement_serial,_cc_engine_story_battle_stat_settlement_slot,_cc_engine_story_battle_stat_settlement_hp_gain,_cc_engine_story_battle_stat_settlement_mp_gain,_cc_engine_story_battle_stat_settlement_unit_experience,_cc_engine_story_battle_stat_settlement_equipment0_experience,_cc_engine_story_battle_stat_settlement_equipment1_experience,_cc_engine_story_battle_stat_settlement_hp_before,_cc_engine_story_battle_stat_settlement_mp_before,_cc_engine_story_battle_stat_settlement_level_before,_cc_engine_story_battle_stat_settlement_max_hp_before,_cc_engine_story_battle_stat_settlement_max_mp_before,_cc_engine_story_battle_stat_settlement_unit_experience_before,_cc_engine_story_battle_stat_settlement_equipment0_experience_before,_cc_engine_story_battle_stat_settlement_equipment1_experience_before,_cc_engine_story_battle_action_menu_visible,_cc_engine_story_battle_action_menu_x,_cc_engine_story_battle_action_menu_y,_cc_engine_story_battle_action_menu_hovered,_cc_engine_story_battle_action_menu_pressed,_cc_engine_story_battle_action_menu_enabled,_cc_engine_story_battle_strategy_menu_visible,_cc_engine_story_battle_strategy_menu_count,_cc_engine_story_battle_strategy_menu_effect_id,_cc_engine_story_battle_strategy_menu_selected_row,_cc_engine_story_battle_strategy_menu_hovered_row,_cc_engine_story_battle_strategy_menu_pressed_row,_cc_engine_story_battle_strategy_menu_scroll_row,_cc_engine_story_battle_strategy_menu_cancel_hovered,_cc_engine_story_battle_strategy_menu_cancel_pressed,_cc_engine_story_battle_strategy_menu_x,_cc_engine_story_battle_strategy_menu_y,_cc_engine_story_battle_strategy_menu_width,_cc_engine_story_battle_strategy_menu_height,_cc_engine_story_battle_strategy_menu_list_x,_cc_engine_story_battle_strategy_menu_list_y,_cc_engine_story_battle_strategy_menu_list_width,_cc_engine_story_battle_strategy_menu_list_height,_cc_engine_story_battle_strategy_menu_cancel_x,_cc_engine_story_battle_strategy_menu_cancel_y,_cc_engine_story_battle_strategy_menu_mp,_cc_engine_story_battle_strategy_menu_max_mp,_cc_engine_story_battle_strategy_menu_actor_slot,_cc_engine_story_battle_strategy_detail_visible,_cc_engine_story_battle_strategy_detail_effect_id,_cc_engine_story_battle_strategy_detail_confirm_hovered,_cc_engine_story_battle_strategy_detail_confirm_pressed,_cc_engine_story_battle_strategy_detail_x,_cc_engine_story_battle_strategy_detail_y,_cc_engine_story_battle_strategy_menu_scroll,_cc_engine_story_battle_item_menu_visible,_cc_engine_story_battle_item_menu_target_active,_cc_engine_story_battle_item_menu_count,_cc_engine_story_battle_item_menu_item,_cc_engine_story_battle_item_menu_selected_row,_cc_engine_story_battle_item_menu_hovered_row,_cc_engine_story_battle_item_menu_pressed_row,_cc_engine_story_battle_item_menu_scroll_row,_cc_engine_story_battle_item_menu_cancel_hovered,_cc_engine_story_battle_item_menu_cancel_pressed,_cc_engine_story_battle_item_menu_x,_cc_engine_story_battle_item_menu_y,_cc_engine_story_battle_item_menu_width,_cc_engine_story_battle_item_menu_height,_cc_engine_story_battle_item_menu_list_x,_cc_engine_story_battle_item_menu_list_y,_cc_engine_story_battle_item_menu_list_width,_cc_engine_story_battle_item_menu_list_height,_cc_engine_story_battle_item_menu_cancel_x,_cc_engine_story_battle_item_menu_cancel_y,_cc_engine_story_battle_item_menu_row_category,_cc_engine_story_battle_item_menu_row_icon,_cc_engine_story_battle_item_menu_row_stock,_cc_engine_story_battle_item_menu_row_enabled,_cc_engine_story_battle_item_menu_row_name,_cc_engine_story_battle_item_menu_row_name_size,_cc_engine_story_battle_item_menu_selected_item,_cc_engine_story_battle_item_menu_target_cell,_cc_engine_story_battle_item_menu_invalid_serial,_cc_engine_story_battle_item_menu_result_serial,_cc_engine_story_battle_item_menu_result_target,_cc_engine_story_battle_item_menu_result_hp_delta,_cc_engine_story_battle_item_menu_result_mp_delta,_cc_engine_story_battle_item_menu_scroll,_cc_engine_story_battle_test_set_consumable_stock,_cc_engine_story_pointer_secondary,_cc_engine_story_mcall_request_serial,_cc_engine_story_mcall_request_kind,_cc_engine_story_mcall_request_index,_cc_engine_story_mcall_request_x,_cc_engine_story_mcall_request_y,_cc_engine_story_mcall_request_focus,_cc_engine_story_acknowledge_mcall_request,_cc_engine_story_battle_test_set_actor_hp,_cc_engine_story_battle_test_set_actor_mp,_cc_engine_story_battle_test_set_actor_agility,_cc_engine_story_battle_test_set_actor_equipment,_cc_engine_story_battle_test_set_actor_terrain,_cc_engine_story_battle_test_set_actor_render_mode,_cc_engine_story_battle_test_set_actor_unit,_cc_engine_story_battle_test_set_actor_class_level,_cc_engine_story_battle_test_begin_removal,_cc_engine_story_battle_test_settle_actor,_cc_engine_story_battle_test_settle_side,_cc_engine_story_battle_test_begin_enemy_turn,_cc_engine_story_battle_test_actor_experience,_cc_engine_story_battle_test_actor_equipment_level,_cc_engine_story_battle_test_actor_equipment_experience,_cc_engine_story_battle_test_actor_character_byte,_cc_engine_story_battle_test_set_equipment_item_byte,_cc_engine_story_battle_test_equipment_item_byte,_cc_engine_story_battle_test_execute_scenario_presentation_78,_cc_engine_story_battle_test_execute_terrain_33,_cc_engine_story_battle_test_execute_terrain_88,_cc_engine_story_battle_test_execute_effect_50,_cc_engine_story_test_execute_mcall_107,_cc_engine_story_complete,_cc_engine_story_unsupported_opcode,_cc_engine_story_map_resource,_cc_engine_story_palette_resource,_cc_engine_story_pmap_resource,_cc_engine_story_scene_mode,_cc_engine_story_gauge,_cc_engine_story_money,_cc_engine_story_inventory_item_id,_cc_engine_story_inventory_item_value,_cc_engine_story_inventory_item_remaining,_cc_engine_story_consumable_stock,_cc_engine_story_item_discovered,_cc_engine_story_item_definition_byte,_cc_engine_story_victory_reward_serial,_cc_engine_story_victory_reward_money,_cc_engine_story_victory_reward_item_id,_cc_engine_story_victory_reward_allow_drops,_cc_engine_story_victory_reward_visible,_cc_engine_story_victory_reward_elapsed_ms,_cc_engine_story_victory_reward_duration_ms,_cc_engine_story_scenario_record_unit,_cc_engine_story_party_identity,_cc_engine_story_party_selection_pending,_cc_engine_story_actor_count,_cc_engine_story_actor_active,_cc_engine_story_actor_unit,_cc_engine_story_actor_resource,_cc_engine_story_actor_direction,_cc_engine_story_actor_frame,_cc_engine_story_actor_x,_cc_engine_story_actor_y,_cc_engine_story_actor_cell_x,_cc_engine_story_actor_cell_y,_cc_engine_story_dialogue_portrait,_cc_engine_story_dialogue_pane_right,_cc_engine_story_dialogue_x,_cc_engine_story_dialogue_y,_cc_engine_story_dialogue_width,_cc_engine_story_dialogue_height,_cc_engine_story_dialogue_speaker,_cc_engine_story_dialogue_text,_cc_engine_story_dialogue_speaker_size,_cc_engine_story_dialogue_text_size,_cc_engine_story_advance,_cc_engine_take_audio,_cc_engine_audio_type,_cc_engine_audio_asset,_cc_engine_audio_id,_cc_engine_audio_loop,_cc_engine_story_effect_count,_cc_engine_story_effect_actor,_cc_engine_story_effect_kind,_cc_engine_story_effect_value,_cc_engine_story_action_count,_cc_engine_story_action_unit,_cc_engine_story_action_value,_cc_engine_story_retirement_count,_cc_engine_story_retirement_actor,_cc_engine_story_orientation_count,_cc_engine_story_orientation_actor,_cc_engine_story_scenario_text,_cc_engine_story_scenario_text_size,_cc_engine_roster_overview_friendly,_cc_engine_roster_overview_row_count,_cc_engine_roster_overview_row_slot,_cc_engine_roster_overview_row_actor_byte,_cc_engine_roster_overview_selected_row,_cc_engine_roster_overview_hovered_row,_cc_engine_roster_overview_scroll_row,_cc_engine_roster_overview_sort_column' `
  '-sEXPORTED_RUNTIME_METHODS=UTF8ToString,HEAPU8' `
  -o (Join-Path $dist 'caocao_core.js')

if ($LASTEXITCODE -ne 0) {
  throw "emcc failed with exit code $LASTEXITCODE"
}

Write-Output "Built WebAssembly target at $dist"
