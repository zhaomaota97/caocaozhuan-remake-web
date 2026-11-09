# EEX opcode 45 row predicate

## Native evidence

The dispatcher maps decimal opcode `45` to `0x004119E7`. The handler is
`__cdecl`; x86 disassembly confirms the argument is loaded from `[ebp+8]`
before each internal call. The complete predicate order is:

1. `0x004183F7(interpreter,2)` consumes the tag-2 parameter. Low word
   `0x8000` returns status `5` immediately.
2. `0x0042A910(0x004B0770)` reads the common-record low word. If bit `0x20`
   is clear, the handler returns `0`.
3. `0x0041004D(interpreter,1,&value,4)` copies four bytes from interpreter
   row-table index 1.
4. The handler compares the row value's low word with the consumed parameter's
   low word and returns `1` or `0`.

Evidence:

- `docs/native-main/pseudocode/004119e7.c`
- `docs/native-main/pseudocode/0042a910.c`
- `docs/native-main/pseudocode/0041004d.c`
- x86 instructions `004119ed..00411a53` in the captured `Ekd5.exe`

This is not a free-form numeric comparison. The common-record bit is a hard
gate and the actual value always comes from row-table index 1.

## R_36 branch data

The captured `R_36.eex` branches `1/1` through `1/7` share opcode-2 marker
bytes `cd e6 bc d2 c7 d0 bb bb` and then contain opcode 45 with these values:

| branch | opcode-45 value |
|---:|---:|
| 1 | 20 |
| 2 | 19 |
| 3 | 6 |
| 4 | 15 |
| 5 | 1 |
| 6 | 12 |
| 7 | 23 |

The slot-2 native queue snapshot from
`analysis/live-startup-20261027-225240/load-slot2-story-queue-after-load.json`
contains eight interpreter rows. Row index 1 begins with `0xFFFFFFFF`, so its
low word is `0xFFFF`. Consequently none of those seven values matches at load;
branch `1/7` is the saved cursor's containing branch, not an immediately
executable body.

## Row-1 writer chain

`0x417966` allocates the eight interpreter rows through `0x40FE1F` using the
length table at `0x004865F0`. The captured lengths are
`4,4,8,12,4,4,4,0`; `0x417980 -> 0x40FF90` then fills each row with `0xFF`,
which explains the initial `0xFFFFFFFF` row-1 value.

The parameterized writer is the scene-object path:

```text
0x4299BD selected effect record
  identity = word(+0x3A) & 0x0FFF
  -> 0x429733(1, identity)
     -> 0x4181DD(identity)
        common word |= 0x20
        0x410077(interpreter, 1, identity, 4)
        0x4180C1(interpreter)
        common word = saved word
```

The x86 call site at `0x429AC4..0x429ACB` pushes both the selector `1` and the
identity before calling `0x429733`. `0x4181DD` reads that second argument from
its caller frame and cleans it with `ret 4`. `0x418194` is the inverse path:
it clears common bit `0x20` and writes `0xFFFF` to row 1.

The R_36 values line up with campaign object identities: the slot-2 scene has
object unit IDs `15,12,1,23,19,20,0`. Selecting unit IDs
`20,19,15,1,12,23` therefore maps to branches `1,2,4,5,6,7`; value `6` maps
to branch 3 but is not present in the captured slot-2 visible-object list.
This establishes the writer's data source without inventing a branch-selection
heuristic.

## Web binding

`eexEventHost()` previously threw for opcode 45, which made the campaign branch
scanner report it as unsupported. It now invokes the already-registered native
port `nativeEexConfigModePredicateHandler` (`0x004119E7`) with:

- the parsed tag-2 value;
- whether common-record bit `0x20` is set;
- the captured runtime row-1 value.

Campaign loads initialize row 1 to `0xFFFFFFFF`, matching the live slot-2
queue probe. `nativeCampaignBranchState()` exposes both `row1Value` and
`commonFlags` so later work can distinguish "handler evaluated false" from
"handler was unsupported".

`tests/unit/eex-predicates.test.ts` covers the flag gate, low-word comparison,
upper-word masking and `0x8000` sentinel. `tests/unit/r36-campaign-branches.test.ts`
fixes all seven branch values. The campaign-save E2E requires
`unsupportedPredicates=[]` for slot 2 while the branch remains pending.

The native row writer helpers themselves are ported and covered:
`nativeSelectSceneRecord429733`, `nativeSelectSceneWithParameter4181dd` and
`nativeInitializeBranchSlot418194`. Campaign Canvas now runs the native
selection geometry through `nativeSelectHoveredTerrain` (`0x429D71`): records
are searched backwards with their `+0x1E/+0x20` screen origin and native
`48x64` rectangle. The hit `effectIndex` and identity are forwarded to
`selectNativeCampaignObject`, which applies `0x4268BC` (`identity & 0xFFF`),
sets common bit `0x20`, writes row 1, selects the pending EEX branch, and
restores the common word.

The slot-2 E2E clicks every visible object that has an R_36 branch and
verifies:

- identities `1014,1013,100F,1001,100C,1017` select effect indices
  `3,6,4,1,2,5` respectively;
- row 1 receives the masked unit values `14,13,0F,1,0C,17`;
- R_36 branches `1/1,1/2,1/4,1/5,1/6,1/7` execute;
- each branch's dialogue is presented.

The full identity `0x1014` must not be written to row 1: `0x4268BC` truncates
it to `0x0014`, which is the value opcode 45 compares.

The slot-2 scene does not contain identity `6`, so branch `1/3` is exercised
through the same `selectNativeCampaignObject` entry with an explicit synthetic
identity `6` and effect index `0xFFFF`. The E2E verifies row 1 becomes `6`,
branch `1/3` executes and presents `&夏侯渊` dialogue. This proves branch
semantics but is not claimed as existing-scene object evidence.

## Real slot-9 selector closure (2026-11-08)

The real-object gap is now closed. The slot-9 runtime was loaded through
`0x41AC86` to `mode=2/configMap=21`, then a physical posted click was placed at
client `(400,264)` inside scene record 4's native rectangle
`(376,232)-(424,296)`. The record carries identity `0x1006`.

The live chain is:

```text
0x41A0A4 gate
  -> 0x429D71 selectedIndex=4
  -> 0x42896A renderIndex=4
  -> 0x429733(0,0xFFFF) cleanup, return 0x29998
  -> primary action
  -> 0x429733(1,6) commit, return 0x29AD0
  -> 0x4181DD
  -> 0x410077(interpreter,1,&6,4)
```

The row writer changed interpreter row 1 from `0xFFFFFFFF` to `6` without
changing common flags (`63520` before and after). The next EEX scan executed
the predicate at cursor `5664`: the opcode-45 call received
`expected=6,row1Value=6`, returned `1`, and the interpreter executed branch
body opcode `20` at cursor `5674`. The Web focused E2E loads the same slot-9
save, clicks the real `0x1006` Canvas object, and verifies row 1 becomes `6`,
the selected object index is `4`, R_02 branch `3:2` executes, and the trace
reaches offset `5674` opcode `20`.

Evidence:

- `analysis/live-slot9-real-commit-20261108-0930.json`
- `analysis/live-startup-20261108-092401/events.jsonl`
- `analysis/live-slot9-selector-commit-validation.json`
- `tools/verify-live-slot9-selector-commit.py`
- `tests/e2e/native-save-roster.spec.ts`

The verifier checks the hover rectangle, selector-0 and selector-1 caller
return addresses, the row writer before/after values, opcode-45 result and the
following branch-body opcode. Its result is `passed: true`.

### Post-body rescan and replay

The branch body ending at opcode `0/5852` is not a terminal campaign state.
The native branch-2 capture `analysis/live-startup-20261108-013932` shows the
next input returning to `2/5479`, then `7/5492`, then scanning branch
predicates from branch 1 onward. Because row 1 remains `6` and common bit
`0x20` remains set while the selection transaction is active, branch `3:2`
matches again and re-enters body opcode `20/5674` before ending at `0/5852`.

Web previously restored common flags and stopped after the first body. It now:

- holds the selected-object common word across the multi-branch control
  boundary and restores it only when the script changes or battle starts;
- returns to branch 0 on the next resumption instead of permanently skipping
  the selected branch;
- traces every predicate through its opcode-0 terminator, while suppressing
  predicate side effects after a branch has already failed.

The real-object slot-9 E2E now verifies the first body
`20/5674 -> 0/5852`, then the next resumption sequence
`2/5479,7/5492,0/5494,2/5587,45/5600,0/5606,2/5651,45/5664,0/5670,
20/5674,0/5852`, row 1 `6` and common flags `0x8020`. The focused test passed
twice and the R_36/R_02 branch-matrix E2Es remain green. Evidence:
`analysis/live-slot9-branch2-post-body-web-validation.json`.

The same real-object control boundary is now checked on R_36 branch `1:1`.
After body opcode `20/5015`, the next input starts at
`2/4884,7/4897,0/4899`, scans to branch 1 at
`2/4992,45/5005,0/5011`, and retains row 1 `0x14` plus common flags `0x8020`.
The six-branch R_36 matrix and this continuation pass together. Evidence:
`analysis/live-r36-post-body-web-validation.json` and
`analysis/live-startup-20261108-004831`.

### Duplicate identity resolution

A controlled slot-9 scene duplicates identity `0x1006` from index `4` onto
index `5`. Clicking the second object at `(448,240)` still selects native index
`4`: `0x429D71` calls `0x42896A(identity)`, which scans the 128-entry PMAPOBJ
table from index zero and returns the first active matching identity.

Web previously wrote the hovered record's own render index. The registered
`nativeSelectHoveredTerrain` path now resolves the lowest active render index
with the matching 16-bit identity before writing slot, name and render index.
This preserves the native duplicate-object result and also keeps the selector
commit and row writer on the first matching object.

The complementary inactive case sets index 4 to identity `0x1006` with flags
`0x0001`, while index 5 remains active with the same identity. Clicking index 5
now selects index 5, proving that `0x42896A` skips the inactive earlier record
instead of always choosing the lowest numeric index.

Evidence:

- `analysis/live-slot9-duplicate-identity-20261108-0950.json`
- `analysis/live-slot9-duplicate-identity-validation.json`
- `analysis/live-slot9-inactive-duplicate-20261108-1005.json`
- `analysis/live-slot9-inactive-duplicate-validation.json`
- `tools/verify-live-slot9-duplicate-identity.py`
- `tests/unit/name-tooltip.test.ts`
- `tests/e2e/native-save-roster.spec.ts`

### Post-body resume scan/yield

The R_36 branch `1:1` post-body capture distinguishes the input boundaries:

- a real-object post-body restart scans branch predicates through
  `2/4884, 7/4897, 0/4899, 2/4992, 45/5005, 0/5011` and yields with the
  selected body pending;
- the body opcode `20/5015` starts on the following input;
- the synthetic `0xFFFF` branch-1/3 selection retains its captured behavior of
  entering the selected body on the same resume input.

Web previously ran the selected `1:1` body during the scan pass. That consumed
the first dialogue and left `resumeNativeCampaignSave()` awaiting a click, so
the captured restart prefix never returned. The queue boundary now carries the
input-transaction source explicitly: a later standalone resume scans
predicates and yields after selection, while a resume reached from the same
native object-selection or sortie transaction continues into the selected
body. `lastCampaignObjectIndex` is diagnostic state, not a control-flow input;
using `0xFFFF` identity as a proxy also classified unrelated resume inputs
incorrectly.

Evidence:

- `analysis/live-r36-branch1-continuation-validation.json`;
- `analysis/live-r36-post-body-web-validation.json`;
- `analysis/live-startup-20261108-004831`;
- `tests/e2e/native-save-roster.spec.ts`.

## Remaining boundary

All six visible slot-2 object identities reach their expected branches. The
slot-9 real-object capture exercises the formerly missing identity-`6`/branch
`1/3` path without a synthetic selection. Duplicate and inactive identities
resolve through the first active table index, including out-of-order view
lists, and all 314 shipped predicate sites execute the registered handler with
gate/match/mismatch inputs. No known opcode-45 implementation gap remains;
uncaptured later story/PMAPOBJ/battle continuation is tracked by the general
scenario/AI progression boundary.

## Shipped R/S-script inventory

`tools/audit-eex-opcode45.ts` parses every shipped `R_NN.EEX` and `S_NN.EEX`
and walks branch predicates, nested conditions and bodies. The checked corpus
contains all 117 scripts, 314 opcode-45 sites, exactly one numeric argument per
site, and no `0x8000` sentinel. Every site is in a branch-predicate position;
no occurrences are nested in a body or condition. All 314 sites are in R
scripts, so extending the audit to S scripts proves that no battle-script
opcode-45 path was previously omitted by the filter.

The parameter distribution is `1..24` plus isolated values `32` (`R_14` 3/7)
and `193` (`R_13` 5/7). `tests/unit/eex-opcode45-inventory.test.ts` pins the
file/site counts, placement, argument cardinality and complete value histogram.
This closes the shipped script-shape inventory, not the dynamic post-branch
battle/EEX continuation, which still requires native execution evidence.
