import assert from 'node:assert/strict';
import createEngineModule from '../dist/caocao_core.js';

const engine = await createEngineModule();

function utf8Bytes(value) {
  const bytes = new TextEncoder().encode(value);
  const pointer = engine._malloc(bytes.length + 1);
  engine.HEAPU8.set(bytes, pointer);
  engine.HEAPU8[pointer + bytes.length] = 0;
  return pointer;
}

function beginDialogue(text, speed, forceWait = false, speaker = 0) {
  const pointer = utf8Bytes(text);
  engine._cc_engine_story_test_begin_dialogue(
    pointer, speaker, speed, forceWait ? 1 : 0,
  );
  engine._free(pointer);
}

function state() {
  return {
    visible: engine._cc_engine_story_dialogue_visible(),
    start: engine._cc_engine_story_dialogue_text_paragraph_start(),
    length: engine._cc_engine_story_dialogue_text_visible_length(),
    complete: engine._cc_engine_story_dialogue_text_complete(),
  };
}

engine._cc_engine_reset(0);
engine._cc_engine_story_test_update(1_000);
const firstPage = 'ABCDEFGH\nIJKLMNOP\nQRSTUVWX\n';
const secondPage = 'YELLOW\nSECOND\nTHIRD';
beginDialogue(firstPage + secondPage, 1);
assert.deepEqual(state(), { visible: 1, start: 0, length: 0, complete: 0 });
engine._cc_engine_story_test_update(1_050);
assert.deepEqual(state(), { visible: 1, start: 0, length: 1, complete: 0 });

engine._cc_engine_story_advance();
assert.deepEqual(state(), {
  visible: 1,
  start: 0,
  length: firstPage.length,
  complete: 1,
});

engine._cc_engine_story_advance();
assert.deepEqual(state(), {
  visible: 1,
  start: firstPage.length,
  length: 0,
  complete: 0,
});
engine._cc_engine_story_test_update(1_100);
assert.equal(state().length, 1);

engine._cc_engine_reset(0);
engine._cc_engine_story_test_update(2_000);
beginDialogue('A\nB\nC\nD', 1);
engine._cc_engine_story_advance();
assert.equal(state().length, 6);
engine._cc_engine_story_test_update(2_499);
assert.equal(state().start, 0);
engine._cc_engine_story_test_update(2_500);
assert.deepEqual([state().start, state().length], [6, 0]);
engine._cc_engine_story_test_update(2_550);
assert.equal(state().length, 1);
engine._cc_engine_story_test_update(3_050);
assert.equal(state().visible, 0);

engine._cc_engine_reset(0);
engine._cc_engine_story_test_update(4_000);
beginDialogue('A\nB\nC\nD', 1, true);
engine._cc_engine_story_advance();
engine._cc_engine_story_test_update(8_000);
assert.equal(state().start, 0);
assert.equal(engine._cc_engine_story_cursor_mode(), 3);
engine._cc_engine_story_advance();
assert.equal(state().start, 6);

engine._cc_engine_reset(0);
engine._cc_engine_story_test_update(5_000);
beginDialogue('A\nB\nC\nD', 0, true);
assert.deepEqual([state().length, state().complete], [6, 1],
  'config speed zero draws the whole page immediately');
engine._cc_engine_story_test_update(9_000);
assert.equal(state().start, 0, '0x800 still blocks the next page with speed zero');
engine._cc_engine_story_advance();
assert.deepEqual([state().start, state().length, state().complete], [6, 1, 1],
  'the blocking gate does not turn off instant page drawing');

engine._cc_engine_reset(0);
engine._cc_engine_story_test_update(6_000);
beginDialogue('A\nB\nC\nD\nE', 0, false, 0xffff);
assert.equal(engine._cc_engine_story_dialogue_character_active(), 0);
assert.deepEqual(
  [
    engine._cc_engine_story_dialogue_x(),
    engine._cc_engine_story_dialogue_y(),
    engine._cc_engine_story_dialogue_width(),
    engine._cc_engine_story_dialogue_height(),
  ],
  [160, 159, 336, 144],
);
assert.deepEqual([state().start, state().length], [0, 8],
  'the free-text branch uses the original four-row page');
engine._cc_engine_story_test_update(6_750);
assert.deepEqual([state().start, state().length], [8, 1],
  'the free-text branch advances after its 15-tick wait');

console.log('PASS: native story dialogue paging, click semantics and speed timing');
