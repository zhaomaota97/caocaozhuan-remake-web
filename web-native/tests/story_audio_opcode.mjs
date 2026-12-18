import assert from "node:assert/strict";
import createEngineModule from "../dist/caocao_core.js";

const engine = await createEngineModule();
engine._cc_engine_reset(1000);

const takeAudio = () => {
  assert.equal(engine._cc_engine_take_audio(), 1);
  return {
    type: engine._cc_engine_audio_type(),
    asset: engine.UTF8ToString(engine._cc_engine_audio_asset()),
    id: engine._cc_engine_audio_id(),
    loop: engine._cc_engine_audio_loop(),
  };
};

assert.equal(engine._cc_engine_story_test_execute_audio_35(200, 0), 1);
assert.deepEqual(takeAudio(), {
  type: 3,
  asset: "assets/audio/native/se_e_00.wav",
  id: 200,
  loop: 1,
});

assert.equal(engine._cc_engine_story_test_execute_audio_35(106, 1), 1);
assert.deepEqual(takeAudio(), {
  type: 3,
  asset: "assets/audio/native/se_m_06.wav",
  id: 106,
  loop: 0,
});

assert.equal(engine._cc_engine_story_test_execute_audio_35(202, 255), 1);
assert.deepEqual(takeAudio(), {
  type: 4,
  asset: "",
  id: -1,
  loop: 0,
});

assert.equal(engine._cc_engine_story_test_execute_audio_36(16), 1);
assert.deepEqual(takeAudio(), {
  type: 1,
  asset: "assets/audio/bgm/18-AudioTrack 18.mp3",
  id: 18,
  loop: 1,
});

assert.equal(engine._cc_engine_story_test_execute_audio_36(255), 1);
assert.deepEqual(takeAudio(), {
  type: 2,
  asset: "",
  id: -1,
  loop: 0,
});

assert.equal(engine._cc_engine_take_audio(), 0);
console.log("PASS: EEX opcodes 35 and 36 queue native sound and CD-audio commands");
