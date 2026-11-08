# Native post-save notice closure

## Native evidence

`0x41B16A` writes the save partitions and then calls `0x474B78` with
`DAT_0048B5F4` before `0x41AC86` closes the save-list dialog. A live isolated
desktop run captured the resulting modal client as a `119x86` resource-`0x153`
notice:

- title: `\u786e\u8ba4`
- message: `\u4fdd\u5b58\u5b8c\u6bd5\u3002`
- button: `OK`
- screenshot: `analysis/native-save-notice-20261103.png`
- event trace: `analysis/live-startup-20261103-195923/events.jsonl`

The list dialog remained behind the notice while it was open. The save-list was
only closed after the notice was acknowledged, matching the
`0x474B78 -> 0x41AC86 EndDialog` order.

## Web closure

The Web save callback now waits on the registered resource-`339` notice after
`saveToSlot` completes. It uses the same `\u786e\u8ba4` title,
`\u4fdd\u5b58\u5b8c\u6bd5\u3002` message and single OK button, then returns to
`nativeActivateSaveLoadRow` so `0x41AC86` closes the list. The focused
save/load E2E verifies the notice state, resource id and dismissal order before
the subsequent load. Its captured page is
`analysis/web-save-notice-20261103.png`.

The client pixels are also checked directly. The initial implementation placed
the 32x32 icon from transformed DLU values, shifting it two pixels left and one
pixel up, and overpainted the client pattern with a synthetic gray/white edge.
The confirm renderer now uses the captured `nativeRectPixels` for the icon and
leaves the native system-face pattern intact at the client boundary. The
`119x86` Web client surface is now `0` differing pixels out of `10234` against
`analysis/native-save-notice-20261103.png`; the diff artifact is
`analysis/save-notice-client-diff-20261103.png`.

The native observer also recognizes the save list by its static prompt text as
well as its window title. This keeps save evidence collection stable when a
localized hidden desktop exposes the dialog through a different title encoding.

## Save-list client closure

The save list had a larger visual drift than the success notice. The Web row
painter used solid white cells, black text, an alternating even/odd surface,
wrong pattern phase, one-pixel text displacement, a 153-pixel border instead
of the live 143-pixel viewport, missing column separators, and a cancel button
nine pixels too low. The live capture establishes:

- list client geometry `(6,23)-(350,176)`, with the visible framed rows ending
  at `y=165`;
- ten 14-pixel rows at `y=25..164`;
- native `normalEven` tile colors for every normal row, with phase anchored to
  the client origin;
- selected row palette indices `20/21/22 = #BD3825/#AE3422/#A03020`;
- normal text color `#202020` and native dialog-glyph cell placement;
- separators at `x=49/50` and `x=91/92`;
- cancel button at `(275,173,75,21)` without the synthetic focus outline.

The Web save-list client is now `0` differing pixels out of `71200` against
`analysis/live-startup-20261103-195923/window-50-2.png`. The generated Web
capture is `analysis/web-save-dialog-client-20261103.png` and the final diff is
`analysis/save-dialog-client-diff-20261103.png`.

The same pass covered the load dialog. Its selected row uses the native blue
ListView surface (`#1271AA/#11689D/#106090`), while save uses the red palette;
the two modes must not share a selected-row brush. With row 0 selected, the Web
load client matches `analysis/native-load-dialog-20261103.png` at `0` differing
pixels over all `71200` pixels. The generated capture is
`analysis/web-load-dialog-client-20261103.png`.

