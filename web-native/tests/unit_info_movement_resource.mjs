import assert from 'node:assert/strict';
import {
  nativeBattleUnitMovementResource,
} from '../web/native-scene.js';

// 0x406947 / 0x406A75 maps known unit ids to the base UNIT_MOV banks. Unit
// 0xFE is not in that switch, so class 0 falls back to bank 5.
const record = new Uint8Array(0x48);
record[0] = 0xfe;
record[0x2b] = 0;

assert.equal(nativeBattleUnitMovementResource(record, 2, 0, true), 15);
assert.equal(nativeBattleUnitMovementResource(record, 2, 1, true), 16);
assert.equal(nativeBattleUnitMovementResource(record, 2, 2, true), 17);
assert.equal(
  nativeBattleUnitMovementResource(record, 2, 3, true), 17,
  '0x477B62 clamps actor category 3 to the third bank',
);
assert.equal(
  nativeBattleUnitMovementResource(record, 0xff, 0, true), 15,
  '0xFF actor lookup uses the unindexed three-bank base',
);
assert.equal(
  nativeBattleUnitMovementResource(record, 2, 0, false), 15,
  'non-battle mode also uses the unindexed three-bank base',
);

// Known unit ids such as unit 0 use the 0x28 base and enter the +0x44 bank
// regardless of the battle-mode category branch.
record[0] = 0;
record[1] = 0;
record[0x2b] = 0;
assert.equal(nativeBattleUnitMovementResource(record, 2, 0, true), 0x6c);
assert.equal(nativeBattleUnitMovementResource(record, 2, 0, false), 0x6c);

console.log('unit-info movement resource selection matches 0x477B62');
