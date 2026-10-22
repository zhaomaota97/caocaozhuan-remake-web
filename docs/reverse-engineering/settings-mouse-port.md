# Native settings mouse state

The mouse interaction portion of the settings dialog is ported in
`src/native/functions/settingsMouse.ts`.

| Address | Behavior |
| --- | --- |
| `0x45DF3C` | hit-test the two native row rectangles |
| `0x45DFA6` | capture settings window and set pressed row |
| `0x45E002` | update hover row only while settings window is captured |
| `0x45E063` | release capture, select row and apply speed |

The row state byte is record `+0x104`. A hit outside both rectangles returns
`0xFF`. `0x45DFA6` calls capture, writes the row, updates bold state and redraws
in that order.

`0x45E063` preserves the native speed behavior:

1. increment speeds `2..5`, wrapping values above `5` back to `2`;
2. store the same value in the secondary speed field;
3. overwrite the current speed from the selected row table;
4. apply speed, refresh the list and redraw.

Win32 capture/release and drawing remain host sinks.
