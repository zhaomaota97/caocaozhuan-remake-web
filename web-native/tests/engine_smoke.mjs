import assert from "node:assert/strict";
import createEngineModule from "../dist/caocao_core.js";

const engine = await createEngineModule();
engine._cc_engine_reset(1000);

assert.equal(engine._cc_engine_stage(), 0, "PRESS.AVI owns the first stage");
assert.equal(engine._cc_engine_client_width(), 640);
assert.equal(engine._cc_engine_client_height(), 440);
assert.equal(engine._cc_engine_window_width(), 646);
assert.equal(engine._cc_engine_window_height(), 489);
assert.equal(engine._cc_engine_menu_count(), 4);
assert.equal(engine._cc_engine_top_menu_count(), 5);

engine._cc_engine_media_finished(0, 2000);
assert.equal(engine._cc_engine_stage(), 1, "PRESS completion selects LOGO.E5[12]");
engine._cc_engine_update(4999);
assert.equal(engine._cc_engine_stage(), 1, "third-wave still holds for 3000 ms");
engine._cc_engine_update(5000);
assert.equal(engine._cc_engine_stage(), 2, "LOGO.AVI follows the 3000 ms hold");

engine._cc_engine_media_finished(1, 6000);
assert.equal(engine._cc_engine_stage(), 3, "LOGO completion opens the application menu");
assert.equal(engine._cc_engine_menu_visible(), 1);
assert.equal(engine._cc_engine_take_audio(), 1);
assert.equal(engine._cc_engine_audio_type(), 1);
assert.equal(engine._cc_engine_audio_id(), 18);
assert.equal(engine._cc_engine_audio_loop(), 1);
assert.equal(engine.UTF8ToString(engine._cc_engine_audio_asset()), "assets/audio/bgm/18-AudioTrack 18.mp3");

const firstX = engine._cc_engine_menu_button_x(0) + 1;
const firstY = engine._cc_engine_menu_button_y(0) + 1;
engine._cc_engine_set_pointer(firstX, firstY);
assert.equal(engine._cc_engine_hovered_menu(), 0);
engine._cc_engine_pointer_down();
assert.equal(engine._cc_engine_pressed_menu(), 0);
engine._cc_engine_pointer_up();
assert.equal(engine._cc_engine_take_command(), 1027);
assert.equal(engine._cc_engine_stage(), 4);
assert.equal(engine._cc_engine_menu_visible(), 0);

assert.equal(engine._cc_engine_take_audio(), 1);
assert.equal(engine._cc_engine_audio_type(), 3, "resource-193 click emits UI sound zero");
assert.equal(engine._cc_engine_audio_id(), 0);
assert.equal(engine._cc_engine_take_audio(), 1);
assert.equal(engine._cc_engine_audio_type(), 2, "new game stops startup track 0x12");

engine._cc_engine_set_focus(0);
engine._cc_engine_set_pointer(firstX, firstY);
assert.equal(engine._cc_engine_hovered_menu(), -1);

console.log("PASS: shared C++ startup transaction, media timing, audio and menu input");
