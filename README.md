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

The development server uses `http://127.0.0.1:5173/`.

```powershell
npm run verify
```

