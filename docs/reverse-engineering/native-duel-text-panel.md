# Native duel text panel

`0x4431AF` is registered as `nativePresentDuelText4431af`.

Pane 0 reads controller fields `+0x1C/+0x20`; pane 1 reads `+0x48/+0x4C`.
The visible base is `0x270x0x80` at controller `+0x68/+0x70`, with pane 1
shifted down by `0x100`.

Empty text restores the corresponding base resource. Nonempty text:

1. selects draw value `4`, parameter `0x12`;
2. begins presentation;
3. draws a 16x16 icon and two 16x40 strips;
4. paints the pattern between base `+0x10` and `+0x130`;
5. renders paragraphs of at most three rows at 20-pixel spacing;
6. issues the native paint messages, cursor visibility and `0x42C646`
   paragraph wait.

Paragraph speeds are `5` ticks for mode zero, otherwise config byte `+0x10`
selecting `5/12/20`.

Messages, indexed resources, glyph rasterization, cursor drawing and pumps are
host adapters. Pane field selection, resource coordinates, line count and
spacing, text state and branch order remain native.

`tests/unit/duel-text-panel.test.ts` verifies the first asset/text sequence,
cursor pacing, paragraph wait and empty-text restore.
