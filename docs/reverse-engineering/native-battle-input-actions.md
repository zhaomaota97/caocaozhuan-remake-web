# Native battle mouse actions

The Web battle host now models hover, primary-click and secondary-click as
separate native paths.

## Hover

- Battlefield unit hover uses the original `MARK` cursor entry (`MARKER_CURSOR`)
  already used by the selected-unit cursor.
- Action-menu hover uses the native button face state. Pointer entry selects
  the control; leaving clears it.
- Pointer movement does not invent a UI sound. No native `WM_MOUSEMOVE` path
  observed so far calls the sound wrapper.

## Primary click

Canvas `WM_LBUTTONDOWN` behavior is limited to button `0`. Action-menu buttons
show the native sunken/down state on pointer down and invoke their command on
release.

Primary activation uses the already ported `0x465392 -> 0x4746AD` path, which
plays native sound ID `0`. This is supported by the captured live event:

```text
sndPlaySoundA SE00.WAV flags=19
0x47493d -> 0x4746c4 -> 0x4653a5 -> 0x41acb4
```

The `0x4653A5` frame is inside the `0x465392` UI update wrapper and the caller
is a native list activation.

## Secondary click

Secondary click no longer enters the primary tile action. It follows a
cancel/close path:

1. Close the active native dialog or action mode.
2. If a living battlefield unit is under the cursor, open its information
   dialog.
3. Otherwise clear the current selection.
4. Play sound ID `1` on cancellation.

Sound `1` is the terminal no-selection branch in the native target selector
`0x45533D`. A complete per-control right-click sound trace remains a separate
dynamic-validation item; the browser port does not claim that every Win32
control sends the same cancel sound.

## Verification

`tests/e2e/s00-load.spec.ts` checks:

- action-menu hover state;
- left pointer-down state and sound `0`;
- right-click action-menu cancellation and sound `1`;
- battlefield unit hover marker;
- right-click unit information opening.
