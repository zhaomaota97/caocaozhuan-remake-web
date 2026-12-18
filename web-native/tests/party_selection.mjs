import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import createEngineModule from "../dist/caocao_core.js";

const engine = await createEngineModule();
const battleData = await readFile(
  new URL("../public/assets/native-scene/battle-data.bin", import.meta.url),
);
const battleDataPointer = engine._malloc(battleData.length);
engine.HEAPU8.set(battleData, battleDataPointer);
assert.equal(
  engine._cc_engine_story_load_battle_data(battleDataPointer, battleData.length),
  1,
  engine.UTF8ToString(engine._cc_engine_story_error()),
);
engine._free(battleDataPointer);

const characterOffset = (identity) => 24 + identity * 0x48;
const unavailable = (identity) => battleData[characterOffset(identity) + 0x2a];
const classOf = (identity) => battleData[characterOffset(identity) + 0x2b];
const levelOf = (identity) => battleData[characterOffset(identity) + 0x2c];
const classOrder = [
  25, 0, 18, 13, 3, 4, 1, 2, 7, 15, 14, 6, 12, 16,
  17, 5, 11, 8, 10, 9, 19, 20, 23, 24, 21, 22, 26,
];
const weaponClass = (identity) => {
  const value = classOf(identity);
  return value < 0x27
    ? Math.trunc(value / 3)
    : value < 0x35 ? value - 0x1a : 0x1b;
};
const weaponOrder = (identity) => {
  const value = classOf(identity);
  const found = classOrder.indexOf(weaponClass(identity));
  return (0x1b - found) * 3 + (value < 0x27 ? value % 3 : 0);
};
const expectedOrder = (identities) => [...identities].sort((first, second) =>
  levelOf(first) - levelOf(second) ||
  weaponOrder(first) - weaponOrder(second),
);
const configure = (limit, forced, excluded) => {
  assert.equal(
    engine._cc_engine_story_party_test_configure(
      limit,
      ...forced,
      ...excluded,
    ),
    1,
  );
};
const configureAvailability = (available) => {
  for (let identity = 0; identity < 512; identity += 1) {
    assert.equal(
      engine._cc_engine_story_party_test_set_character_available(
        identity,
        available.includes(identity) ? 1 : 0,
      ),
      1,
    );
  }
};
const noForced = [0, 0, 0, 0, 0];
const noExclusions = [0xffff, 0xffff, 0xffff, 0xffff, 0xffff];

// S00: no forced identity, all exclusions non-zero, and a limit of one. The
// implicit character-zero candidate makes the chooser unnecessary.
configureAvailability([]);
configure(1, noForced, [0xffff, 0xffff, 0xffff, 0xffff, 0xffff]);
assert.equal(engine._cc_engine_story_party_test_select(), 1);
assert.equal(engine._cc_engine_story_party_selection_pending(), 0);
assert.equal(engine._cc_engine_story_party_identity(0), 0);
assert.equal(engine._cc_engine_story_party_identity(1), 0xffff);

// The native S45 candidate set closes the level pass followed by the default
// weapon/class pass. The raw scan is 0,1,2,4,..., while the native display is
// 0,1,4,2,5,7,8,11,10,12,13,14,15,17,18.
const nativeCandidates = [0, 1, 4, 2, 5, 7, 8, 11, 10, 12, 13, 14, 15, 17, 18];
configureAvailability(nativeCandidates);
configure(3, noForced, noExclusions);
assert.equal(engine._cc_engine_story_party_test_select(), 1);
assert.equal(engine._cc_engine_story_party_selection_pending(), 1);
assert.equal(engine._cc_engine_story_party_selection_required(), 1);
assert.equal(engine._cc_engine_story_party_selection_limit(), 3);
assert.equal(engine._cc_engine_story_party_candidate_count(), nativeCandidates.length);
for (const identity of nativeCandidates) {
  assert.equal(
    engine._cc_engine_story_character_byte(identity, 0x2b),
    classOf(identity),
  );
  assert.equal(
    engine._cc_engine_story_character_byte(identity, 0x2c),
    levelOf(identity),
  );
}
assert.equal(engine._cc_engine_story_character_byte(-1, 0x2b), -1);
assert.equal(engine._cc_engine_story_character_byte(512, 0x2b), -1);
assert.equal(engine._cc_engine_story_character_byte(0, 0x48), -1);
const displayOrder = expectedOrder(
  [...nativeCandidates].sort((first, second) => first - second),
);
assert.deepEqual(
  Array.from(
    { length: engine._cc_engine_story_party_candidate_count() },
    (_, index) => engine._cc_engine_story_party_candidate_identity(index),
  ),
  displayOrder,
);
assert.equal(engine._cc_engine_story_party_selected_count(), 1);
assert.equal(
  engine._cc_engine_story_party_selected_identity(0),
  displayOrder[0],
);
assert.equal(engine._cc_engine_story_party_confirm_enabled(), 0);
assert.equal(
  engine._cc_engine_story_party_toggle(displayOrder.indexOf(1)),
  1,
);
assert.equal(engine._cc_engine_story_party_sound_id(), 0x0f);
assert.equal(engine._cc_engine_story_party_sound_serial(), 1);
assert.equal(engine._cc_engine_story_party_confirm_enabled(), 1);
assert.equal(
  engine._cc_engine_story_party_toggle(displayOrder.indexOf(4)),
  1,
);
assert.equal(engine._cc_engine_story_party_toggle(displayOrder.indexOf(2)), 0);
assert.equal(engine._cc_engine_story_party_selected_count(), 3);
assert.equal(engine._cc_engine_story_party_confirm_enabled(), 1);
assert.equal(engine._cc_engine_story_party_sort_selector(), 1);
const selectedBeforeSort = [0, 1, 2].map((slot) =>
  engine._cc_engine_story_party_selected_identity(slot));
assert.equal(engine._cc_engine_story_party_press_sort_row(0), 1);
assert.equal(engine._cc_engine_story_party_sort_row(), 0);
assert.equal(engine._cc_engine_story_party_sort_captured(), 1);
assert.equal(engine._cc_engine_story_party_hover_sort_row(-1), 1);
assert.equal(engine._cc_engine_story_party_sort_row(), -1);
assert.equal(engine._cc_engine_story_party_release_sort_row(-1), 1);
assert.equal(engine._cc_engine_story_party_sort_captured(), 0);
assert.equal(engine._cc_engine_story_party_sort_selector(), 1);
assert.equal(engine._cc_engine_story_party_press_sort_row(1), 1);
assert.equal(engine._cc_engine_story_party_release_sort_row(1), 1);
assert.equal(engine._cc_engine_story_party_sort_selector(), 2);
assert.equal(engine._cc_engine_story_party_sort_secondary(), 2);
assert.deepEqual(
  [0, 1, 2].map((slot) => engine._cc_engine_story_party_selected_identity(slot)),
  selectedBeforeSort,
);
assert.equal(engine._cc_engine_story_party_press_sort_row(1), 1);
assert.equal(engine._cc_engine_story_party_release_sort_row(1), 1);
assert.equal(engine._cc_engine_story_party_sort_selector(), 2);
assert.equal(engine._cc_engine_story_party_sort_secondary(), 3);
assert.equal(engine._cc_engine_story_party_press_sort_row(0), 1);
assert.equal(engine._cc_engine_story_party_release_sort_row(0), 1);
assert.equal(engine._cc_engine_story_party_sort_selector(), 1);
assert.equal(engine._cc_engine_story_party_confirm(), 1);
assert.equal(engine._cc_engine_story_party_selection_pending(), 0);
assert.deepEqual(
  [0, 1, 2, 3].map((index) => engine._cc_engine_story_party_identity(index)),
  [displayOrder[0], 1, 4, 0xffff],
);

// Candidate portraits use the retained character record, not the low-12
// display identity or a JavaScript approximation of 0x4075A7.
configureAvailability([0, 1, 4, 8, 0x23]);
configure(5, noForced, noExclusions);
assert.equal(engine._cc_engine_story_party_test_select(), 1);
const candidateIndex = (identity) => {
  const count = engine._cc_engine_story_party_candidate_count();
  return Array.from({ length: count }, (_, index) => index).find((index) =>
    engine._cc_engine_story_party_candidate_identity(index) === identity);
};
const recordIndex = (identity) => {
  for (let index = 0; index < 512; index += 1) {
    const low = engine._cc_engine_story_character_byte(index, 0);
    const high = engine._cc_engine_story_character_byte(index, 1);
    if (((low | (high << 8)) & 0x0fff) === identity) return index;
  }
  return -1;
};
for (const identity of [1, 4, 8, 0x23]) {
  const record = recordIndex(identity);
  assert.ok(record >= 0);
  assert.equal(engine._cc_engine_story_test_set_character_byte(record, 4, 20), 1);
  assert.equal(engine._cc_engine_story_test_set_character_byte(record, 5, 0), 1);
  assert.equal(engine._cc_engine_story_test_set_character_byte(record, 6, 0), 1);
  assert.equal(engine._cc_engine_story_test_set_character_byte(record, 7, 0), 1);
}
assert.equal(engine._cc_engine_story_test_set_portrait_context(0, 0), 1);
assert.equal(
  engine._cc_engine_story_party_candidate_portrait(candidateIndex(0)), 0,
);
assert.equal(
  engine._cc_engine_story_party_candidate_portrait(candidateIndex(1)), 0xdf,
);
assert.equal(
  engine._cc_engine_story_party_candidate_portrait(candidateIndex(0x23)), 27,
);
assert.equal(
  engine._cc_engine_story_party_candidate_portrait(candidateIndex(8)), 27,
);
assert.equal(
  engine._cc_engine_story_party_candidate_portrait(candidateIndex(4)), 27,
);
assert.equal(engine._cc_engine_story_test_set_portrait_context(2, 3), 1);
assert.equal(
  engine._cc_engine_story_party_candidate_portrait(candidateIndex(0)), 7,
);
assert.equal(engine._cc_engine_story_test_set_portrait_context(0, 0x10), 1);
assert.equal(
  engine._cc_engine_story_party_candidate_portrait(candidateIndex(0x23)), 0xd6,
);
assert.equal(engine._cc_engine_story_portrait_for_unit(0x23), 0xd6);
assert.equal(engine._cc_engine_story_test_set_portrait_context(0, 0x20), 1);
assert.equal(
  engine._cc_engine_story_party_candidate_portrait(candidateIndex(8)), 0xe2,
);
assert.equal(engine._cc_engine_story_test_set_portrait_context(0, 0x40), 1);
assert.equal(
  engine._cc_engine_story_party_candidate_portrait(candidateIndex(4)), 0xe3,
);
assert.equal(engine._cc_engine_story_test_set_portrait_context(0, 0x84), 1);
assert.equal(
  engine._cc_engine_story_party_candidate_portrait(candidateIndex(1)), 0xe0,
);
assert.equal(engine._cc_engine_story_test_set_portrait_context(0, 0x80), 1);
assert.equal(
  engine._cc_engine_story_party_candidate_portrait(candidateIndex(1)), 27,
);

// Forced records still pass through the character +0x2A availability gate;
// exclusions apply to the subsequent 0..511 scan.
configureAvailability([2, 3, 4]);
configure(4, [3, 2, 0, 0, 0], [0, 4, 0xffff, 0xffff, 0xffff]);
assert.equal(engine._cc_engine_story_party_test_select(), 1);
assert.equal(engine._cc_engine_story_party_selection_pending(), 1);
assert.equal(engine._cc_engine_story_party_selection_required(), 2);
assert.equal(engine._cc_engine_story_party_selection_limit(), 2);
assert.deepEqual(
  [0, 1].map((index) => engine._cc_engine_story_party_selected_identity(index)),
  expectedOrder([3, 2]),
);
assert.equal(engine._cc_engine_story_party_confirm_enabled(), 1);

configureAvailability([1, 2, 3]);
configure(2, noForced, noExclusions);
assert.equal(engine._cc_engine_story_party_test_select(), 1);
assert.equal(engine._cc_engine_story_party_cancel(), 1);
assert.equal(engine._cc_engine_story_party_selection_pending(), 0);
assert.equal(engine._cc_engine_story_party_identity(0), 0xffff);

// 0x41856A stores the character record pointer separately from the low-12
// identity used for party writeback. The Web candidate UI must read the exact
// record rather than assuming identity === record index.
configureAvailability([4]);
assert.equal(engine._cc_engine_story_test_set_character_byte(4, 0, 0x23), 1);
assert.equal(engine._cc_engine_story_test_set_character_byte(4, 1, 1), 1);
assert.equal(engine._cc_engine_story_test_set_character_byte(4, 0x2c, 0x55), 1);
configure(2, noForced, noExclusions);
assert.equal(engine._cc_engine_story_party_test_select(), 1);
const distinctIdentityCandidate = candidateIndex(0x123);
assert.ok(distinctIdentityCandidate >= 0);
const distinctCandidateIdentity =
  engine._cc_engine_story_party_candidate_identity(distinctIdentityCandidate);
const distinctCandidateRecord =
  engine._cc_engine_story_party_candidate_record_index(distinctIdentityCandidate);
assert.equal(distinctCandidateIdentity, 0x123);
assert.equal(
  distinctCandidateRecord, 4,
);
assert.notEqual(distinctCandidateIdentity, distinctCandidateRecord);
assert.equal(
  engine._cc_engine_story_character_byte(
    distinctCandidateRecord, 0x2c,
  ),
  0x55,
);
assert.ok(engine._cc_engine_story_party_selected_candidate(0) >= 0);

console.log("PASS: native party candidate collection, ordering, limits and writeback");
