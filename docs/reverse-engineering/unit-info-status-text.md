# Unit-information status text

Original `0x478A0F` populates control `1443` in dialog resource `166`.
The function reads actor record `0x4B2C50 + slot*0x24`; slot `0xFF` writes
the native `正常` string from `0x486D00`.

Status masks are appended in native order:

| Mask at `+0x1E` | Label |
| ---: | --- |
| `0x08` | `混乱` |
| `0x02` | `麻痹` |
| `0x10` | `中毒` |
| `0x04` | `禁咒` |

The function then checks actor bytes `+0x18`, `+0x1A`, `+0x19`, `+0x1B`,
and `+0x1C` for attack, spirit, defense, agility, and morale. Values below
three append `减少`, value three appends nothing, and values above three
append `增加`. Actor flag `+0x0D & 0x02` appends `行动完毕`.

The Web `acted` projection follows this same mask. Actor flag bit `4` does not
mean `行动完毕`; a save-load matrix covers flags `0/2/4/6` and requires
`false/true/false/true`.

The original appends one space after every status or changed attribute, then
another space before `行动完毕`; outputs can therefore contain trailing or
double spaces. `nativeUnitInfoStatusText` preserves those bytes exactly.

`tools/probe-native-unit-info-status-text.py` captures 69 rows from the
suspended original executable by hooking `SetWindowTextA`. Cases cover all
16 status-mask combinations, every stat boundary, both action-flag states,
and the no-actor branch. `tests/unit/unit-info.test.ts` compares every row.

The main dialog's `0x478688` actor lookup also hides control `1015` when
`0x477ADC` returns no battle slot. It displays controls `1323/1074` only
when `0x409500` returns unit id zero; the Web view now follows both branches.
