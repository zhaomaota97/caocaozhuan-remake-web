# Native save-list initialization

`0x41A518` is ported as `nativeInitializeSaveList`. The native list setup
sequence is:

1. replace the three-column type array with `[0,1,2]`;
2. measure `No.99` and `Lv.99`, adding the native `12` pixels;
3. assign column `2` the remaining client width;
4. read D and S header partitions for slots `0..9`;
5. decode version/level/mode/title/battle/turn and format the slot text;
6. create the ListView image list;
7. issue ten native bitmap-change notifications.

Mode `3` uses `%s - %s - (第%2d回合)`, mode `4` uses
`%s - %s - 战斗结束`, and other nonempty versions use `%s  %s`. Version zero
uses the pointed string at `0x48B514`, `未使用保存进度`.

The file open/read, font measurement, ListView geometry and actual bitmap
storage are host boundaries. The E partition is not read by `0x41A518`; the
function consumes only the D header and S turn partition.

Tests cover column installation and widths, all ten slot reads, one populated
slot, nine empty slots, description formatting, ImageList creation and ten
bitmap notifications.
