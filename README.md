# Cao Cao Zhuan Native Web Port

A clean, function-level Web port of the original `Ekd5.exe`.

## Architecture

- `src/native/`: addressable native state and direct function translations.
- `src/host/`: browser adapters for rendering, input, audio, storage, and time.
- `src/app/`: application composition only.
- `data/`: migrated native data and generated coverage metadata.
- `docs/native-main/`: recovered function index, call graph, and pseudocode.
- `docs/reverse-engineering/`: captured native validation evidence.
- `tests/fixtures/`: native output fixtures used as port oracles.

The old remake is not imported by runtime code. It is retained only as an
external source of already captured evidence and converted assets.

## Development

```powershell
npm install
npm run dev
```

The development server uses `http://127.0.0.1:5175/`.

For battle debugging, open `http://127.0.0.1:5175/?debug=1`. The debug panel
can skip story/dialogue presentation without skipping the underlying EEX
commands, and can overlay actor slots, animation indices and coordinates.
The same behavior can be requested directly with `?skipStory=1` and
`?coords=1`.

The native shell hides the scenario/story selectors during normal play. Add
`?chrome=1` to restore that inspector, or combine all temporary controls with:

```text
http://127.0.0.1:5175/?debug=1&chrome=1&skipStory=1
```

```powershell
npm run verify
```

