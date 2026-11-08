# Stat fruit controller

Native `0x41D080` passes 1,125/1,125 controlled calls. Original initializer,
eligibility, getters/setters, saturation and actor state updater `0x43F98E`
execute. Target selection and item presentation are replaced; stock dispatch
is outside the probe. No native UI/audio runs.

Categories 70/71/72/73/74 map to attribute indexes 0/2/1/3/4. Each increases
unit base byte `+0x15+index` and rank byte `+0x21+index` by floor(itemValue/2),
capped at 255 and 50 respectively. Actor attribute state `+0x18+index`
becomes 3 when previously below 3, otherwise 6, even for zero gain. Other
attribute fields remain unchanged. This state change is required for later
native battle getter recalculation; treating a fruit as a bare fixed stat
increase is incomplete.

The initial growth value is read from the item-record pointer stored at action
`+0x14`, matching native `0x41D080 -> 0x41DD70(*(int*)(action+0x14))`. Passing
the item ID from action byte zero is not equivalent: the browser host now
resolves the live `0x4A1140 + itemId * 0x19` record pointer instead. The unit
test supplies that pointer explicitly and the real browser stat-fruit test
continues to verify the same gain and stock writeback.

Matrix: five categories, values 0/1/2/5/255, stats 10/254/255, ranks 24/49/50,
states 0/2/3/4/6. Web state rules match all outputs. A real manual-item browser
path verifies base stat `10 -> 11`, rank `24 -> 25`, attribute state `0 -> 3`,
stock `1 -> 0` and the acted transition through `0x41D080`. The broader manual
item matrix also verifies the experience and promotion neighbours. Exact
native notification pixels remain part of the general item-presentation
coverage rather than this state-controller claim.
Reproduce: `python tools/verify_stat_fruit_controller_native.py` in the
reverse workspace. Evidence: `native-stat-fruit-controller.json`.
