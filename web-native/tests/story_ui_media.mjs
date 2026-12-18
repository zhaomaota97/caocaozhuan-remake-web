import assert from "node:assert/strict";
import createEngineModule from "../dist/caocao_core.js";

const engine = await createEngineModule();

// Advance the reconstructed startup transaction to the application menu. The
// four story AVI modes only exist after stage 3; checking them while the startup
// PRESS.AVI is active would merely repeat the stage-0 rectangle.
engine._cc_engine_reset(1000);
engine._cc_engine_media_finished(0, 2000);
engine._cc_engine_update(5000);
engine._cc_engine_media_finished(1, 6000);
assert.equal(engine._cc_engine_stage(), 3);

const activeVideo = () => ({
  asset: engine.UTF8ToString(engine._cc_engine_active_video_asset()),
  rect: [
    engine._cc_engine_active_video_x(),
    engine._cc_engine_active_video_y(),
    engine._cc_engine_active_video_width(),
    engine._cc_engine_active_video_height(),
  ],
});

const expected = [
  ["assets/video/Logo.webm", [160, 100, 320, 240]],
  ["assets/video/Open.webm", [160, 100, 320, 240]],
  ["assets/video/End.webm", [160, 100, 320, 240]],
  ["assets/video/Press.webm", [64, 28, 512, 384]],
];

for (const [mode, [asset, rect]] of expected.entries()) {
  assert.equal(engine._cc_engine_story_test_request_ui_media(mode), 1);
  assert.equal(engine._cc_engine_story_ui_media_mode(), mode);
  assert.equal(engine._cc_engine_story_ui_media_completion_id(), mode + 2);
  assert.deepEqual(activeVideo(), { asset, rect });
}

assert.equal(engine._cc_engine_story_test_request_ui_media(4), 0);
assert.equal(engine._cc_engine_story_ui_media_mode(), 3);
assert.equal(engine._cc_engine_story_ui_media_completion_id(), 5);
assert.deepEqual(activeVideo(), {
  asset: "assets/video/Press.webm",
  rect: [64, 28, 512, 384],
});

console.log("PASS: native story AVI modes 0-3 match their assets and rectangles");
