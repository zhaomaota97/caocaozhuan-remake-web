$ErrorActionPreference = 'Stop'

$root = Split-Path $PSScriptRoot -Parent
$dist = Join-Path $root 'dist'
$repositoryRoot = Split-Path $root -Parent
$sharedCore = Join-Path $repositoryRoot 'shared\game_core'
$emccCandidates = @(
  (Join-Path $env:USERPROFILE '.cache\caocao-emsdk\upstream\emscripten\emcc.exe'),
  'C:\Users\40902\.cache\caocao-emsdk\upstream\emscripten\emcc.exe'
)
$emcc = $emccCandidates | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
if (-not $emcc) {
  throw 'Emscripten emcc.exe was not found. Set CAOCAO_EMCC or install emsdk.'
}

New-Item -ItemType Directory -Force -Path $dist | Out-Null
Copy-Item -LiteralPath (Join-Path $root 'web\index.html') -Destination $dist -Force
Copy-Item -LiteralPath (Join-Path $root 'web\main.js') -Destination $dist -Force
Copy-Item -LiteralPath (Join-Path $root 'web\native-scene.js') -Destination $dist -Force
Copy-Item -LiteralPath (Join-Path $root 'web\native-save.js') -Destination $dist -Force
Copy-Item -LiteralPath (Join-Path $root 'web\style.css') -Destination $dist -Force
Copy-Item -LiteralPath (Join-Path $root 'public\assets') -Destination $dist -Recurse -Force
Copy-Item -LiteralPath (Join-Path $repositoryRoot 'data\mappings\item-catalog.json') `
  -Destination (Join-Path $dist 'assets\native-scene\item-catalog.json') -Force
Copy-Item -LiteralPath (Join-Path $repositoryRoot 'data\mappings\treasure-catalog.json') `
  -Destination (Join-Path $dist 'assets\native-scene\treasure-catalog.json') -Force
Copy-Item -LiteralPath (Join-Path $repositoryRoot 'data\mappings\terrain-names.json') `
  -Destination (Join-Path $dist 'assets\native-scene\terrain-names.json') -Force
Copy-Item -LiteralPath (Join-Path $repositoryRoot 'data\mappings\native-terrain-gdi-glyphs.json') `
  -Destination (Join-Path $dist 'assets\native-scene\native-terrain-gdi-glyphs.json') -Force
Copy-Item -LiteralPath (Join-Path $repositoryRoot 'data\mappings\native-terrain-header-glyphs.json') `
  -Destination (Join-Path $dist 'assets\native-scene\native-terrain-header-glyphs.json') -Force
Copy-Item -LiteralPath (Join-Path $repositoryRoot 'data\mappings\native-save-headers.json') `
  -Destination (Join-Path $dist 'assets\native-scene\native-save-headers.json') -Force
New-Item -ItemType Directory -Force -Path (Join-Path $dist 'assets\native-save') | Out-Null
Copy-Item -Path (Join-Path $repositoryRoot 'public\assets\native-extracted\runtime-game\SV??[DSE].E5S') `
  -Destination (Join-Path $dist 'assets\native-save') -Force
Copy-Item -LiteralPath (Join-Path $repositoryRoot 'public\assets\ui\dll\itemicon') `
  -Destination (Join-Path $dist 'assets\ui\dll\itemicon') -Recurse -Force
Copy-Item -LiteralPath (Join-Path $repositoryRoot 'public\assets\ui\dll\mapatr') `
  -Destination (Join-Path $dist 'assets\ui\dll\mapatr') -Recurse -Force

& (Join-Path (Split-Path $emcc -Parent) 'em++.exe') `
  (Join-Path $root 'src\engine.cpp') `
  (Join-Path $sharedCore 'src\startup_application.cpp') `
  (Join-Path $sharedCore 'src\story_runtime.cpp') `
  '-I' (Join-Path $sharedCore 'include') `
  -std=c++20 `
  -O2 `
  -sMODULARIZE=1 `
  -sEXPORT_ES6=1 `
  '-sENVIRONMENT=web,node' `
  -sFILESYSTEM=0 `
  -sALLOW_MEMORY_GROWTH=0 `
  '-sEXPORTED_FUNCTIONS=_malloc,_free,_cc_engine_reset,_cc_engine_update,_cc_engine_media_finished,_cc_engine_stage,_cc_engine_client_width,_cc_engine_client_height,_cc_engine_window_width,_cc_engine_window_height,_cc_engine_client_origin_x,_cc_engine_client_origin_y,_cc_engine_menu_x,_cc_engine_menu_y,_cc_engine_menu_width,_cc_engine_menu_height,_cc_engine_menu_visible,_cc_engine_focused,_cc_engine_presentation_suspended,_cc_engine_main_window_mode,_cc_engine_menu_count,_cc_engine_menu_button_x,_cc_engine_menu_button_y,_cc_engine_menu_button_width,_cc_engine_menu_button_height,_cc_engine_menu_command,_cc_engine_menu_label,_cc_engine_top_menu_count,_cc_engine_top_menu_label,_cc_engine_top_menu_root_x,_cc_engine_top_menu_root_y,_cc_engine_top_menu_root_width,_cc_engine_top_menu_root_height,_cc_engine_top_menu_popup_x,_cc_engine_top_menu_popup_y,_cc_engine_top_menu_popup_width,_cc_engine_top_menu_popup_height,_cc_engine_top_menu_popup_item_count,_cc_engine_top_menu_popup_item_x,_cc_engine_top_menu_popup_item_y,_cc_engine_top_menu_popup_item_width,_cc_engine_top_menu_popup_item_height,_cc_engine_top_menu_popup_item_command,_cc_engine_top_menu_popup_item_enabled,_cc_engine_top_menu_root,_cc_engine_top_menu_hovered_root,_cc_engine_top_menu_hovered_item,_cc_engine_top_menu_pressed_item,_cc_engine_window_title,_cc_engine_presentation_asset,_cc_engine_menu_asset,_cc_engine_active_video_asset,_cc_engine_active_video_x,_cc_engine_active_video_y,_cc_engine_active_video_width,_cc_engine_active_video_height,_cc_engine_set_focus,_cc_engine_set_pointer,_cc_engine_hovered_menu,_cc_engine_pressed_menu,_cc_engine_speed_multiplier,_cc_engine_pointer_down,_cc_engine_pointer_up,_cc_engine_cancel_pointer,_cc_engine_take_command,_cc_engine_take_pointer_consumed,_cc_engine_story_load,_cc_engine_story_load_queued,_cc_engine_story_error,_cc_engine_story_selector,_cc_engine_queued_story_selector,_cc_engine_queued_story_asset,_cc_engine_story_loaded,_cc_engine_story_started,_cc_engine_story_scene_ready,_cc_engine_story_dialogue_visible,_cc_engine_story_choice_visible,_cc_engine_story_choice_count,_cc_engine_story_choice_portrait,_cc_engine_story_choice_hovered,_cc_engine_story_choice_pressed,_cc_engine_story_selected_choice,_cc_engine_story_choice_text,_cc_engine_story_choice_text_size,_cc_engine_story_load_battle_data,_cc_engine_story_load_effect_learning,_cc_engine_story_set_battle_map,_cc_engine_story_load_battle_terrain,_cc_engine_story_battle_width,_cc_engine_story_battle_height,_cc_engine_story_battle_actor_count,_cc_engine_story_battle_actor_unit,_cc_engine_story_battle_actor_selection,_cc_engine_story_battle_actor_status,_cc_engine_story_battle_actor_render_mode,_cc_engine_story_battle_actor_x,_cc_engine_story_battle_actor_y,_cc_engine_story_battle_actor_flags,_cc_engine_story_battle_actor_direction,_cc_engine_story_battle_actor_action,_cc_engine_story_battle_actor_class,_cc_engine_story_battle_actor_level,_cc_engine_story_battle_actor_hp,_cc_engine_story_battle_actor_max_hp,_cc_engine_story_battle_actor_mp,_cc_engine_story_battle_actor_max_mp,_cc_engine_story_battle_actor_resource,_cc_engine_story_battle_actor_equipment,_cc_engine_story_battle_occupancy,_cc_engine_story_battle_hover_x,_cc_engine_story_battle_hover_y,_cc_engine_story_battle_hover_slot,_cc_engine_story_battle_selected_slot,_cc_engine_story_battle_phase,_cc_engine_story_battle_camera_x,_cc_engine_story_battle_camera_y,_cc_engine_story_battle_camera_rectangle_active,_cc_engine_story_apply_camera_rectangle,_cc_engine_story_battle_range_flash_active,_cc_engine_story_battle_range_flash_visible,_cc_engine_story_battle_range_flash_phase,_cc_engine_story_battle_range_flash_left,_cc_engine_story_battle_range_flash_top,_cc_engine_story_battle_range_flash_right,_cc_engine_story_battle_range_flash_bottom,_cc_engine_story_battle_move_cell,_cc_engine_story_battle_attack_cell,_cc_engine_story_battle_actor_draw_x,_cc_engine_story_battle_actor_draw_y,_cc_engine_story_battle_actor_frame,_cc_engine_story_battle_actor_experience,_cc_engine_story_battle_actor_attribute,_cc_engine_story_battle_actor_name,_cc_engine_story_battle_actor_name_size,_cc_engine_story_battle_unit_information_visible,_cc_engine_story_battle_unit_information_slot,_cc_engine_story_battle_unit_information_x,_cc_engine_story_battle_unit_information_y,_cc_engine_story_battle_unit_information_terrain,_cc_engine_story_battle_unit_information_adaptation,_cc_engine_story_battle_unit_information_experience,_cc_engine_story_battle_unit_information_footer_kind,_cc_engine_story_battle_unit_information_name,_cc_engine_story_battle_unit_information_name_size,_cc_engine_story_battle_action_menu_visible,_cc_engine_story_battle_action_menu_x,_cc_engine_story_battle_action_menu_y,_cc_engine_story_battle_action_menu_hovered,_cc_engine_story_battle_action_menu_pressed,_cc_engine_story_battle_action_menu_enabled,_cc_engine_story_class_attack_range,_cc_engine_story_set_class_attack_range,_cc_engine_story_class_count,_cc_engine_story_item_count,_cc_engine_story_item_category,_cc_engine_story_terrain_adaptation,_cc_engine_story_terrain_cost,_cc_engine_native_dialog_resource,_cc_engine_native_dialog_tab,_cc_engine_native_dialog_x,_cc_engine_native_dialog_y,_cc_engine_native_dialog_width,_cc_engine_native_dialog_height,_cc_engine_native_dialog_hovered_control,_cc_engine_native_dialog_pressed_control,_cc_engine_native_dialog_roster_friendly,_cc_engine_native_dialog_list_count,_cc_engine_native_dialog_list_slot,_cc_engine_native_dialog_list_hovered_row,_cc_engine_native_dialog_list_selected_row,_cc_engine_native_dialog_list_scroll_row,_cc_engine_native_dialog_list_visible_rows,_cc_engine_scroll_native_dialog_list,_cc_engine_class_editor_visible,_cc_engine_class_editor_x,_cc_engine_class_editor_y,_cc_engine_class_editor_width,_cc_engine_class_editor_height,_cc_engine_class_editor_class_count,_cc_engine_class_editor_selected_class,_cc_engine_class_editor_hovered_row,_cc_engine_class_editor_scroll_row,_cc_engine_class_editor_visible_rows,_cc_engine_class_editor_hovered_control,_cc_engine_class_editor_pressed_control,_cc_engine_scroll_class_editor,_cc_engine_close_class_editor,_cc_engine_story_pointer_secondary,_cc_engine_story_complete,_cc_engine_story_unsupported_opcode,_cc_engine_story_map_resource,_cc_engine_story_palette_resource,_cc_engine_story_pmap_resource,_cc_engine_story_scene_mode,_cc_engine_story_gauge,_cc_engine_story_scenario_record_unit,_cc_engine_story_party_identity,_cc_engine_story_party_selection_pending,_cc_engine_story_actor_count,_cc_engine_story_actor_active,_cc_engine_story_actor_unit,_cc_engine_story_actor_resource,_cc_engine_story_actor_direction,_cc_engine_story_actor_frame,_cc_engine_story_actor_x,_cc_engine_story_actor_y,_cc_engine_story_actor_cell_x,_cc_engine_story_actor_cell_y,_cc_engine_story_dialogue_portrait,_cc_engine_story_dialogue_pane_right,_cc_engine_story_dialogue_x,_cc_engine_story_dialogue_y,_cc_engine_story_dialogue_width,_cc_engine_story_dialogue_height,_cc_engine_story_dialogue_speaker,_cc_engine_story_dialogue_text,_cc_engine_story_dialogue_speaker_size,_cc_engine_story_dialogue_text_size,_cc_engine_story_advance,_cc_engine_take_audio,_cc_engine_audio_type,_cc_engine_audio_asset,_cc_engine_audio_id,_cc_engine_audio_loop,_cc_engine_story_effect_count,_cc_engine_story_effect_actor,_cc_engine_story_effect_kind,_cc_engine_story_effect_value,_cc_engine_story_action_count,_cc_engine_story_action_unit,_cc_engine_story_action_value,_cc_engine_story_retirement_count,_cc_engine_story_retirement_actor,_cc_engine_story_orientation_count,_cc_engine_story_orientation_actor,_cc_engine_story_scenario_text,_cc_engine_story_scenario_text_size' `
  '-Wl,--export=cc_engine_native_dialog_message,--export=cc_engine_native_dialog_message_x,--export=cc_engine_native_dialog_message_y,--export=cc_engine_native_dialog_message_width,--export=cc_engine_native_dialog_message_height,--export=cc_engine_native_dialog_confirm_button_x,--export=cc_engine_native_dialog_confirm_button_y,--export=cc_engine_native_dialog_confirm_button_width,--export=cc_engine_native_dialog_confirm_button_height' `
  '-Wl,--export=cc_engine_story_save_level,--export=cc_engine_story_save_map_id,--export=cc_engine_story_character_bytes,--export=cc_engine_story_battle_actor_bytes,--export=cc_engine_story_battle_occupancy_bytes,--export=cc_engine_story_scenario_record_bytes,--export=cc_engine_story_script_flag,--export=cc_engine_story_import_save_characters,--export=cc_engine_story_import_save_battle,--export=cc_engine_story_import_save_scenario_records,--export=cc_engine_story_import_save_script_flags' `
  '-sEXPORTED_RUNTIME_METHODS=UTF8ToString,HEAPU8' `
  -o (Join-Path $dist 'caocao_core.js')

if ($LASTEXITCODE -ne 0) {
  throw "emcc failed with exit code $LASTEXITCODE"
}

Write-Output "Built WebAssembly target at $dist"
