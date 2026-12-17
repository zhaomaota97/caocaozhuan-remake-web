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
Copy-Item -LiteralPath (Join-Path $root 'web\style.css') -Destination $dist -Force
Copy-Item -LiteralPath (Join-Path $root 'public\assets') -Destination $dist -Recurse -Force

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
  '-sEXPORTED_FUNCTIONS=_malloc,_free,_cc_engine_reset,_cc_engine_update,_cc_engine_media_finished,_cc_engine_stage,_cc_engine_client_width,_cc_engine_client_height,_cc_engine_window_width,_cc_engine_window_height,_cc_engine_client_origin_x,_cc_engine_client_origin_y,_cc_engine_menu_x,_cc_engine_menu_y,_cc_engine_menu_width,_cc_engine_menu_height,_cc_engine_menu_visible,_cc_engine_focused,_cc_engine_menu_count,_cc_engine_menu_button_x,_cc_engine_menu_button_y,_cc_engine_menu_button_width,_cc_engine_menu_button_height,_cc_engine_menu_command,_cc_engine_menu_label,_cc_engine_top_menu_count,_cc_engine_top_menu_label,_cc_engine_window_title,_cc_engine_presentation_asset,_cc_engine_menu_asset,_cc_engine_active_video_asset,_cc_engine_active_video_x,_cc_engine_active_video_y,_cc_engine_active_video_width,_cc_engine_active_video_height,_cc_engine_set_focus,_cc_engine_set_pointer,_cc_engine_hovered_menu,_cc_engine_pressed_menu,_cc_engine_pointer_down,_cc_engine_pointer_up,_cc_engine_cancel_pointer,_cc_engine_take_command,_cc_engine_story_load,_cc_engine_story_load_queued,_cc_engine_story_error,_cc_engine_story_selector,_cc_engine_queued_story_selector,_cc_engine_queued_story_asset,_cc_engine_story_loaded,_cc_engine_story_started,_cc_engine_story_scene_ready,_cc_engine_story_dialogue_visible,_cc_engine_story_choice_visible,_cc_engine_story_choice_count,_cc_engine_story_choice_portrait,_cc_engine_story_choice_hovered,_cc_engine_story_choice_pressed,_cc_engine_story_selected_choice,_cc_engine_story_choice_text,_cc_engine_story_choice_text_size,_cc_engine_story_load_battle_data,_cc_engine_story_load_effect_learning,_cc_engine_story_set_battle_map,_cc_engine_story_load_battle_terrain,_cc_engine_story_battle_width,_cc_engine_story_battle_height,_cc_engine_story_battle_actor_count,_cc_engine_story_battle_actor_unit,_cc_engine_story_battle_actor_selection,_cc_engine_story_battle_actor_status,_cc_engine_story_battle_actor_render_mode,_cc_engine_story_battle_actor_x,_cc_engine_story_battle_actor_y,_cc_engine_story_battle_actor_flags,_cc_engine_story_battle_actor_direction,_cc_engine_story_battle_actor_action,_cc_engine_story_battle_actor_class,_cc_engine_story_battle_actor_level,_cc_engine_story_battle_actor_hp,_cc_engine_story_battle_actor_max_hp,_cc_engine_story_battle_actor_mp,_cc_engine_story_battle_actor_max_mp,_cc_engine_story_battle_actor_resource,_cc_engine_story_battle_actor_equipment,_cc_engine_story_battle_occupancy,_cc_engine_story_battle_hover_x,_cc_engine_story_battle_hover_y,_cc_engine_story_battle_hover_slot,_cc_engine_story_battle_selected_slot,_cc_engine_story_battle_phase,_cc_engine_story_battle_camera_x,_cc_engine_story_battle_camera_y,_cc_engine_story_battle_move_cell,_cc_engine_story_battle_attack_cell,_cc_engine_story_battle_actor_draw_x,_cc_engine_story_battle_actor_draw_y,_cc_engine_story_battle_actor_frame,_cc_engine_story_battle_action_menu_visible,_cc_engine_story_battle_action_menu_x,_cc_engine_story_battle_action_menu_y,_cc_engine_story_battle_action_menu_hovered,_cc_engine_story_battle_action_menu_pressed,_cc_engine_story_battle_action_menu_enabled,_cc_engine_story_pointer_secondary,_cc_engine_story_complete,_cc_engine_story_unsupported_opcode,_cc_engine_story_map_resource,_cc_engine_story_palette_resource,_cc_engine_story_pmap_resource,_cc_engine_story_scene_mode,_cc_engine_story_gauge,_cc_engine_story_scenario_record_unit,_cc_engine_story_party_identity,_cc_engine_story_party_selection_pending,_cc_engine_story_actor_count,_cc_engine_story_actor_active,_cc_engine_story_actor_unit,_cc_engine_story_actor_resource,_cc_engine_story_actor_direction,_cc_engine_story_actor_frame,_cc_engine_story_actor_x,_cc_engine_story_actor_y,_cc_engine_story_actor_cell_x,_cc_engine_story_actor_cell_y,_cc_engine_story_dialogue_portrait,_cc_engine_story_dialogue_pane_right,_cc_engine_story_dialogue_x,_cc_engine_story_dialogue_y,_cc_engine_story_dialogue_width,_cc_engine_story_dialogue_height,_cc_engine_story_dialogue_speaker,_cc_engine_story_dialogue_text,_cc_engine_story_dialogue_speaker_size,_cc_engine_story_dialogue_text_size,_cc_engine_story_advance,_cc_engine_take_audio,_cc_engine_audio_type,_cc_engine_audio_asset,_cc_engine_audio_id,_cc_engine_audio_loop,_cc_engine_story_effect_count,_cc_engine_story_effect_actor,_cc_engine_story_effect_kind,_cc_engine_story_effect_value,_cc_engine_story_action_count,_cc_engine_story_action_unit,_cc_engine_story_action_value,_cc_engine_story_retirement_count,_cc_engine_story_retirement_actor,_cc_engine_story_orientation_count,_cc_engine_story_orientation_actor,_cc_engine_story_scenario_text,_cc_engine_story_scenario_text_size' `
  '-sEXPORTED_RUNTIME_METHODS=UTF8ToString,HEAPU8' `
  -o (Join-Path $dist 'caocao_core.js')

if ($LASTEXITCODE -ne 0) {
  throw "emcc failed with exit code $LASTEXITCODE"
}

Write-Output "Built WebAssembly target at $dist"
