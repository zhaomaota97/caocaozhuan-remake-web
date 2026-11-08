# Native column-list controller

`0x4676EF` is the current-selection update path used by the native column
list controllers. It reads the first dword of the selected record through
`0x45F670`, sends `0x1003` with `wParam=1` and that value as `lParam` to the
controller HWND at `+0x10`, then calls `0x466548`.

`0x41C3C0` now returns the `LVM_GETITEMCOUNT (0x1004)` result instead of
discarding it. `0x46400E` consumes that result and only sends
`LVM_GETTOPINDEX (0x1027)` when the count is nonzero.

`0x464FEF` resets list dwords `+0x0C/+0x10`, byte `+0x14`, and allocation
fields `+0x18/+0x1C/+0x20`. A nonzero former `+0x18` value is released through
`0x481020` after the first three resets and before the allocation fields are
cleared.

List selection now follows the original state/notification chain:

- `0x463ECD` walks parent windows while `WS_CHILD` is set, rejects a nonzero
  suppression field `+0x20`, and requires no modal owner on the root;
- `0x464535` scans `LVM_GETITEMSTATE (0x102C)` with mask `2`, re-queries
  `LVM_GETITEMCOUNT`, and returns `0xFFFFFFFF` on exhaustion;
- `0x464F8E` sends `LVM_SETITEMSTATE (0x102B)` with state `0`/mask `3`, then
  calls virtual slot `+0x30` with `0xFFFFFFFF`;
- `0x463FDA` sends `LVM_FINDITEM (0x100D)` with `LVFI_STRING` and the original
  text pointer.

The browser host supplies only window ownership queries, common-control
message delivery and the virtual dispatch sink.

`0x46A77F` is the sibling owner gate using counter field `+0x2C`.
`0x464060` sends `LVM_FINDITEM`, then `LVM_REDRAWITEMS (0x1015)` with the
found index in both arguments before `UpdateWindow`. `0x46CB68` preserves the
`0xFFFFFFFF` direct-difference branch and the virtual slot `+0x54` call order
for non-sentinel values.

`0x463DFA` finds the requested text, locks the list, sends
`LVM_DELETEITEM (0x1008)` and `LVM_UPDATE (0x102A)`, then unlocks. `0x46CFC3`
invokes comparator slot `+0x1C` and negates the result only when its reverse
dword is nonzero.

`0x46CD90` formats virtual slot `+0x54` comparison results: `0xFF` becomes
`--`, other results use decimal text, and results `1/2/3` select state masks
`0x100003D/0x100005B/0x1000026` before the default `0x100001E`.

This generic formatter pair is not the terrain chart controller. The terrain
vtable at `0x487488` maps `+0x54/+0x58` to `0x46CC12/0x46CC75`; the latter
uses the captured CP936 adaptation symbols and must not be replaced with the
decimal `0x46CD90` path.

`0x466548` supplies the original thirteen column types:

| Type | Label | Align |
|---:|---|---:|
| 0 | `名称` | left |
| 1 | `Lv` | right |
| 2 | `Exp` | right |
| 3 | `属性` | center |
| 4 | `攻击` | center |
| 5 | `效果` | right |
| 6 | `价格` | right |
| 7 | `总数` | right |
| 8 | `装备` | center |
| 9 | `卖价` | right |
| 10 | `特殊效果` | center |
| 11 | `库存` | right |
| 12 | `持有者` | center |

Before each `LVM_SETCOLUMN` (`0x101B`), the native function calls the already
ported `0x4640CD` width fitter. The latter samples each column through
`LVM_GETITEMWIDTH` (`0x101D`), computes right-to-left `MulDiv` widths, assigns
the remainder to column zero, and writes widths through `0x101E`.

The browser port retains the table, HWND offset, message identifiers, repeated
fit call and call order. Actual HWND dispatch, client-rectangle query and GDI
measurement remain host adapters.
