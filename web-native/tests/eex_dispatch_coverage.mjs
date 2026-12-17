import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

// 0x4109EF dispatches opcodes 0..0x6B. Opcode 0 is the root terminator,
// opcode 1 is reserved, and opcode 3 is the else arm handled before the
// predicate evaluator. Every other opcode must be reachable through either
// execute_instruction() or condition_true().
const nativeOpcodes = Array.from({length: 0x6c}, (_, opcode) => opcode);
const controlOpcodes = new Set([0, 1, 3]);
const expectedPredicates = new Set([
  2, 4, 5, 7, 19, 37, 38, 45, 46, 54, 55, 60, 63, 64, 65, 66, 67, 94,
]);

const source = await readFile(
  new URL('../../shared/game_core/src/story_runtime.cpp', import.meta.url),
  'utf8',
);

function functionBody(startMarker, endMarker) {
  const start = source.indexOf(startMarker);
  assert.notEqual(start, -1, `missing ${startMarker}`);
  const end = source.indexOf(endMarker, start + startMarker.length);
  assert.notEqual(end, -1, `missing ${endMarker}`);
  return source.slice(start, end);
}

const actionBody = functionBody(
  'void StoryRuntime::execute_instruction',
  'bool StoryRuntime::acknowledge_mcall_request',
);
const predicateBody = functionBody(
  'bool StoryRuntime::condition_true',
  'std::uint32_t StoryRuntime::read_setup_u32',
);

const actions = new Set(
  [...actionBody.matchAll(/case\s+(0x[0-9a-f]+|\d+)\s*:/gi)]
    .map(match => Number(match[1])),
);
const predicates = new Set(
  [...predicateBody.matchAll(/condition\.opcode\s*==\s*(0x[0-9a-f]+|\d+)/gi)]
    .map(match => Number(match[1])),
);

assert.deepEqual(
  [...predicates].sort((a, b) => a - b),
  [...expectedPredicates].sort((a, b) => a - b),
  'condition_true predicate coverage changed',
);
assert.deepEqual(
  nativeOpcodes.filter(opcode =>
    !controlOpcodes.has(opcode) &&
    !actions.has(opcode) &&
    !predicates.has(opcode)),
  [],
  'native EEX opcodes have no shared-core action or predicate path',
);

for (const opcode of actions) {
  assert.ok(opcode >= 0 && opcode < 0x6c, `out-of-range action ${opcode}`);
}
for (const opcode of predicates) {
  assert.ok(opcode >= 0 && opcode < 0x6c, `out-of-range predicate ${opcode}`);
}

console.log(
  `PASS: all ${nativeOpcodes.length} native EEX opcodes have shared-core coverage`,
);
