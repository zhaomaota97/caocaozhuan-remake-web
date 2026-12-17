import assert from 'node:assert/strict';
import createEngineModule from '../dist/caocao_core.js';

const engine = await createEngineModule();
engine._cc_engine_story_set_battle_map(8, 8);

const setState = (common = 0, row1 = 0xffffffff, latch = 0, mode = 3) => {
  assert.equal(
    engine._cc_engine_story_eex_test_set_state(common, row1, latch, mode),
    1,
  );
};
const place = (slot, unit, x, y, status = 2, hp = 100, action = 3) => {
  assert.equal(
    engine._cc_engine_story_eex_test_place_actor(
      slot, unit, x, y, status, hp, action,
    ),
    1,
  );
};
const evaluate = (opcode, ...args) => {
  while (args.length < 8) args.push(0);
  const result = engine._cc_engine_story_eex_test_evaluate(opcode, ...args);
  assert.equal(engine._cc_engine_story_unsupported_opcode(), -1);
  return result === 1;
};

setState();
place(0, 100, 2, 3);
place(35, 101, 5, 5);

// 0x411B50 / 0x45B371 coordinate selector.
assert.equal(evaluate(37, 0x400, 2, 3), true);
assert.equal(evaluate(37, 0x400, 2, 4), false);
assert.equal(evaluate(37, 0x401, 2, 3), true);
assert.equal(evaluate(37, 0x402, 2, 3), false);
assert.equal(evaluate(37, 100, 2, 3), true);
assert.equal(evaluate(37, 101, 5, 5), true);
assert.equal(evaluate(37, 0x402, 5, 5), true);
assert.equal(evaluate(37, 0xffff, 2, 3), false);

// 0x411C36 / 0x45B4A5 inclusive rectangle selector.
assert.equal(evaluate(38, 0x400, 2, 3, 5, 5), true);
assert.equal(evaluate(38, 0x402, 2, 3, 4, 4), false);
assert.equal(evaluate(38, 0x400, 5, 5, 2, 3), false);

// 0x4112E9 unit HP channel and comparison operators.
assert.equal(evaluate(54, 100, 7, 100, 2), true);
assert.equal(evaluate(54, 100, 7, 101, 1), true);
assert.equal(evaluate(54, 100, 7, 100, 0), true);
assert.equal(evaluate(54, 100, 7, 101, 0), false);
assert.equal(evaluate(54, 0x201, 7, 0, 2), false);

// 0x4119E7 requires common bit 0x20 and compares low(row1).
setState(0x20, 0x1234abcd);
assert.equal(evaluate(45, 0xabcd), true);
assert.equal(evaluate(45, 0x1234), false);
setState(0, 0x1234abcd);
assert.equal(evaluate(45, 0xabcd), false);

// 0x4116EE / 0x41C330 reads config byte +0x10 in runtime mode 3.
setState(0, 0xffffffff, 0, 3);
assert.equal(evaluate(64, 0), true);
assert.equal(evaluate(64, 1), false);
setState(0, 0xffffffff, 0, 2);
assert.equal(evaluate(64, 0), false);

// 0x415C46 consumes the one-shot event flag.
setState(0, 0xffffffff, 1, 3);
assert.equal(evaluate(7), true);
assert.equal(evaluate(7), false);

// 0x411A54 / 0x45AFCA adjacent coordinate-selector relation.
setState();
place(0, 0, 1, 1, 2, 100, 7);
place(36, 101, 2, 1, 2, 100, 3);
assert.equal(evaluate(46, 0, 0x400, 1), true);
assert.equal(evaluate(46, 0, 0x402, 1), true);
assert.equal(evaluate(46, 0, 0x401, 1), false);
assert.equal(evaluate(46, 0, 0, 0), false);

// 0x41149D / 0x44C8E6 faction counts, operators and optional region.
setState();
place(0, 0, 1, 1, 2, 100, 7);
place(1, 1, 2, 1, 2, 100, 7);
place(35, 101, 5, 5, 2, 100, 3);
place(36, 102, 6, 5, 3, 0, 3);
assert.equal(evaluate(65, 4, 2, 2, 0, 0, 0, 7, 7), true);
assert.equal(evaluate(65, 5, 1, 2, 0, 0, 0, 7, 7), true);
assert.equal(evaluate(65, 6, 3, 2, 0, 0, 0, 7, 7), true);
assert.equal(evaluate(65, 6, 1, 0, 1, 1, 1, 2, 1), true);
assert.equal(evaluate(65, 5, 1, 0, 1, 1, 1, 2, 1), false);
assert.equal(evaluate(65, 0xffff, 3, 0, 0, 0, 0, 7, 7), true);

setState();
for (const opcode of [2, 5, 19, 63, 66, 67]) {
  evaluate(opcode, 0, 0, 0, 0);
}

console.log('PASS: all shipped native EEX branch predicate families');
