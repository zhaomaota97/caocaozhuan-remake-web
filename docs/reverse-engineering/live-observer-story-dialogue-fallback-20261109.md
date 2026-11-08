# Live observer story-dialogue fallback (2026-11-09)

The 13-14 turn replay reached the player boundary and posted command `109`, but
the observable `0x42C733` story-wait enter event did not fire on the following
`S_01` pre-battle dialogue. The native game was not stalled: saved frames show
a valid centered dialogue panel and no modal error. The collector therefore
held `story_battle_text_wait_active` false and `--advance-battle-text` did not
send input.

This is an observation-harness boundary, not evidence of a game defect. The
observer now has a bounded visual fallback used only when all of these are
true:

- `--advance-battle-text` is enabled;
- command `109` has been posted;
- the post-command snapshot has not yet been accepted;
- the native wait hook has not reported an active wait.

`story_dialogue_panel_visible` captures the game window and detects a long
bright horizontal run in the normalized center-region occupied by native story
panels. The fallback sends the same `pulse_native_left_button` transaction as
the hook-driven path. Parity evidence remains based on native state, actor and
event traces; the screenshot check only prevents the collector from waiting
forever for input.

Fallback input also requires `--force-native-input-window`, because
`pulse_native_left_button` uses the Frida `primeChoiceInput` RPC installed by
that hook block. A run without it exits with `unable to find method
primeChoiceInput`; that is a collector-parameter error and is explicitly
excluded.

Validation:

- `analysis/story-dialogue-panel-fallback-validation.json`: post-command
  dialogue frame detected; two no-dialogue battle frames and the pre-battle
  root surface rejected.
- `analysis/live-startup-20261109-005403/EXCLUDED.md`: the stalled run is
  retained as diagnostic evidence only.
- `python -m py_compile docs/reverse-engineering/tool-sources/observe_live_game.py`

The corrected replay is restarted from the byte-identical slot-6 save with the
same fixed seed and fallback enabled.
