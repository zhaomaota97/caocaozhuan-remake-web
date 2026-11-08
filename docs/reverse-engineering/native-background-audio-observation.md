# Native background audio observation

The native observer's `--background` mode must be silent without changing the
game's audio code or the system-wide output volume. The process-specific audio
watcher in `tools/mute-windows-process-audio.ps1` now handles all active render
endpoints rather than only the default console endpoint. A game can create its
DirectSound session on a multimedia endpoint that differs from the current
default endpoint, so matching one endpoint was not sufficient evidence.

For every session whose `IAudioSessionControl2.GetProcessId` equals the target
`Ekd5.exe` process, the watcher sets master volume to zero and mute, then reads
both values back. A session is reported as matched only when the readback is
`mute=true` and volume zero; failure is logged instead of being treated as a
successful mute. The process ID accessor uses the native COM signature
`GetProcessId(out uint)`.

The running watcher is polled continuously because DirectSound may create or
recreate its session after startup or track changes.

Reproduction:

```text
powershell -NoProfile -NonInteractive -ExecutionPolicy Bypass \
  -File tools/mute-windows-process-audio.ps1 -ProcessName Ekd5 \
  -PollMilliseconds 200 -DurationSeconds 64800 \
  -LogPath analysis/audio-mute-watcher-safe.log
```

The short background-load check in
`analysis/live-startup-20261028-113508/audio-mute.log` records the process
session transitioning from `matched=0` to `matched=1` after volume/mute
readback. The game process is terminated and the hidden desktop is closed when
the bounded observation ends; the system-wide audio endpoint is never muted.

## The audio carrier process is not always Ekd5

A live check on 2026-10-28 found no Ekd5 process while GameViewer still owned an
active, unmuted render session. An Ekd5-only watcher can therefore report no
error and still leave the remotely displayed native game audible. Identify the
session by process and playback state instead of assuming the observer process
name owns it.

Enumerate every active render session with:

```text
powershell -NoProfile -NonInteractive -ExecutionPolicy Bypass -File tools/mute-windows-process-audio.ps1 -ListSessions
```

The observation showed GameViewer pid 16844 in state 1 with mute false and
volume 1. A process-scoped mute changed it to mute true and volume 0 while the
unrelated CloudMusic sessions remained unmuted. The readback is recorded in
analysis/audio-mute-gameviewer.log. A hidden GameViewer watcher then confirmed
matched=16844:1 in analysis/audio-mute-gameviewer-watch.log.

The watcher now defaults to both `Ekd5` and the `GameViewer*` carrier-process
family. An explicit `-ProcessName` argument still replaces that default, and a
process-scoped `-ProcessId` remains available for an observed session owner.
This closes the case where the observer process had exited or the game audio had
moved to the carrier while the watcher was still monitoring only `Ekd5`.

After the widening on 2026-10-28, the hidden watcher recorded
`matched=16844:1,8708:0,8568:0,6412:0`; the matching GameViewer render session
read back `mute=True` and `volume=0`. A simultaneous session enumeration showed
no audible process-owned stream escaping the mute. Future reports of residual
audio must be checked with `-ListSessions` while the playback is actually
active, because the session owner can change over a game process lifetime.
