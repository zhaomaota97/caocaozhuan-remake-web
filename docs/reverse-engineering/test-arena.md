# Native test arena

Open `/?arena=1&debug=1&skipStory=1` to run the development battle fixture.
The shortcut is also available in the debug panel.

The arena uses the captured `S_00` map, native actor and character records,
the normal combat controller, strategy controllers and turn reset path. It is
a test fixture, not a replacement gameplay mode:

- only Cao Cao (`unitId 0`, battle slot `0`) and one enemy are visible;
- all other actor records are hidden and marked inactive;
- the two visible actors are placed at adjacent cells `(7,7)` and `(8,7)`;
- damage and resource calculations execute normally;
- after each damage writeback both visible actors' current HP is restored to
  their native maximum;
- ending the player turn executes only the enemy AI side, then increments the
  native turn counter and resets both actors for Cao Cao's next turn;
- all 68 non-placeholder effect definitions (`0..67`) are exposed as strategies;
- consumable IDs `87..103` are initialized to stock `255` in the native common
  record.

Scenario opening scripts, victory events, defeat events and the allied-NPC AI
side are intentionally bypassed while this fixture is active. All damage,
effect magnitude, target eligibility, action order and turn-state writes still
use the registered native functions.
