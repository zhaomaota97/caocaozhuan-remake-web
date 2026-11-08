# Native audio control port

Evidence:

- `docs/native-main/pseudocode/00474777.c`
- `docs/native-main/pseudocode/004746ad.c`
- `docs/native-main/pseudocode/004746ca.c`
- `docs/native-main/pseudocode/004746ff.c`
- `docs/native-main/pseudocode/00474a07.c`
- `docs/native-main/pseudocode/00474458.c`
- `docs/native-main/pseudocode/00474531.c`
- `docs/native-main/pseudocode/004745b1.c`
- `docs/native-main/pseudocode/004745fe.c`
- `docs/native-main/pseudocode/0040205e.c`
- `data/mappings/native-sound-mapping-validation.json`

## Sound controller

`0x474777` reads the low word of the common record at `0x004B0770`.
The sound path runs only when bit `0x1000` is set and the sound object's busy
field at `+4` is zero.

The native ID ranges are:

| IDs | file |
|---:|---|
| `0..42` | `SE00.WAV..SE42.WAV` |
| `100..136` | `SE_M_00.WAV..SE_M_36.WAV` |
| `200..208` | `SE_E_00.WAV..SE_E_08.WAV` |

All other IDs return zero before changing sound state. The captured probe
uses `0xFFFF` mode and records flags `3`; static branches establish flags
`0x13` for `SND_NOSTOP` and `0x0B` for the mode-zero loop path.

The wrappers retain their native call order:

- `0x4746AD` calls `0x474777(id,1,1)` and ignores its result.
- `0x4746CA` calls `0x474777(id,0,0)` and sets object `+4` on success.
- `0x4746FF` forwards a nonstandard repeat count.
- `0x474A07` mode zero stops twice through the outer stop and the mode-zero
  branch, mode `1` uses the forced `0xFFFF` wrapper, and mode `0xFF` stops.
- `0x40205E` stops the shared sound object, then requests sound
  `record +0x10 + 100` through the forced `0xFFFF` wrapper. The inner wrapper
  performs the native second stop before playback.

`BrowserNativeSoundHost` is the `sndPlaySoundA` sink. It implements the
`NOSTOP`, loop and stop flags over one Web Audio source and resolves IDs
through the native filename table above.

`0x465392` is ported as the UI refresh wrapper over `0x4746AD`: it invokes
the shared sound object with ID `0` and the native `NOSTOP` retry path without
writing the current-sound field.

## CD-audio controller

`0x4745B1` rejects tracks at or above `0x16`, writes the selection byte to
common-record `+4` before checking the music flag, and invokes `0x474458`
only when bit `0x2000` is set. `0x474458` checks the CD device, returns
without interruption when the requested track is already current, otherwise
stops and starts the requested track. `0x4744D4` stops playback and clears
the current track.

The browser host exposes the CD-drive query, playback query, stop and track
start sinks through HTML audio. Native track selection and all state writes
remain in `NativeMusicState`.

## Remaining host boundaries

`CDAudioPlayTrack`'s mode argument is forwarded by the native controller but
HTML audio has no equivalent startup mode. Browser code ignores that mode at
the host sink. Actual CD-drive discovery is likewise represented by a
host-owned availability result.
