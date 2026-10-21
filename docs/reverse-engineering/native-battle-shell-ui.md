# Native battle shell UI

The default Web presentation now uses one 4:3 battle surface. The non-native
inspector, scenario selectors and HTML command buttons are hidden unless the
page is opened with `?chrome=1` for debugging.

The top strip is drawn from the original `ToolbarWindow32` resources:

- bitmap resource `302`, exported as `strip.png`;
- twelve 24x24 icon cells;
- button commands from the `0x48EA78` table and `battle-toolbar.json`;
- native command order including the three separators.

Toolbar hit regions are 24 pixels per button and 8 pixels per separator. Save,
load, unit information, environment settings and end-turn map to commands
`101`, `102`, `105`, `107` and `109`.

The battle map preview occupies `(384,0,288,56)` in the Web surface to match
the captured original first-scene window. `HexMapName` and `HexTurnName` use
their recovered native rectangles below it.

The previous HTML phase banner remains outside the normal presentation path.
The battle shell visual baselines are:

- `test-results/s00-native-port.png` for pre-opening state;
- `test-results/s00-battle-shell.png` for the loaded battle surface;
- `test-results/s00-action-menu.png` for the 110x154 native action layout
  positioned through `0x45B930` and `0x45B9BB`;
- `test-results/s00-strategy-menu.png` for the 322x382 strategy-list dialog;
- `test-results/s00-unit-info.png` for the 372x414 unit-information dialog;
- `test-results/s00-story-dialogue.png` for the native `640x80` message box
  scaled from the `(0,360)` virtual viewport position;
- `test-results/s00-settings-dialog.png` for the 326-pixel settings surface;
- `test-results/s00-save-dialog.png` for the 474x278 save/load dialog.

The item and strategy menus are mutually exclusive with the action menu. A
closed strategy/item list can no longer be followed by `refreshActionMenu`
redrawing both dialogs at once.

The story dialogue host derives its fixed overlay from the live battle-canvas
rectangle: left and width follow the canvas, top is `75%` of canvas height and
height is `1/6` of canvas height. This maps the native `(0,360,640,80)` message
box into the current canvas instead of attaching it to the browser viewport.
