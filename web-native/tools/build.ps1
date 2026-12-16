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
Copy-Item -LiteralPath (Join-Path $root 'web\style.css') -Destination $dist -Force
Copy-Item -LiteralPath (Join-Path $root 'public\assets') -Destination $dist -Recurse -Force

& $emcc `
  (Join-Path $root 'src\engine.cpp') `
  (Join-Path $sharedCore 'src\startup_application.cpp') `
  '-I' (Join-Path $sharedCore 'include') `
  -std=c++20 `
  -O2 `
  -sMODULARIZE=1 `
  -sEXPORT_ES6=1 `
  '-sENVIRONMENT=web,node' `
  -sFILESYSTEM=0 `
  -sALLOW_MEMORY_GROWTH=0 `
  '-sEXPORTED_FUNCTIONS=_cc_engine_reset,_cc_engine_update,_cc_engine_media_finished,_cc_engine_stage,_cc_engine_client_width,_cc_engine_client_height,_cc_engine_window_width,_cc_engine_window_height,_cc_engine_client_origin_x,_cc_engine_client_origin_y,_cc_engine_menu_x,_cc_engine_menu_y,_cc_engine_menu_width,_cc_engine_menu_height,_cc_engine_menu_visible,_cc_engine_focused,_cc_engine_menu_count,_cc_engine_menu_button_x,_cc_engine_menu_button_y,_cc_engine_menu_button_width,_cc_engine_menu_button_height,_cc_engine_menu_command,_cc_engine_menu_label,_cc_engine_top_menu_count,_cc_engine_top_menu_label,_cc_engine_window_title,_cc_engine_presentation_asset,_cc_engine_menu_asset,_cc_engine_active_video_asset,_cc_engine_active_video_x,_cc_engine_active_video_y,_cc_engine_active_video_width,_cc_engine_active_video_height,_cc_engine_set_focus,_cc_engine_set_pointer,_cc_engine_hovered_menu,_cc_engine_pressed_menu,_cc_engine_pointer_down,_cc_engine_pointer_up,_cc_engine_cancel_pointer,_cc_engine_take_command,_cc_engine_take_audio,_cc_engine_audio_type,_cc_engine_audio_asset,_cc_engine_audio_id,_cc_engine_audio_loop' `
  -sEXPORTED_RUNTIME_METHODS=UTF8ToString `
  -o (Join-Path $dist 'caocao_core.js')

if ($LASTEXITCODE -ne 0) {
  throw "emcc failed with exit code $LASTEXITCODE"
}

Write-Output "Built WebAssembly target at $dist"
