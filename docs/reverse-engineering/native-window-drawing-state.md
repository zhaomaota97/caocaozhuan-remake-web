# Native window drawing state

The root message pump now delegates to separately ported drawing-state
functions:

| Address | Behavior |
| --- | --- |
| `0x47C883` | Immediate draw or deferred x/y/width/height dirty union |
| `0x47D1A5` | Read current surface width and height |
| `0x47D1CA` | Set draw mode and mode-zero-to-three submask |
| `0x47D239` | Set secondary draw value and 4-bit parameter adjustment |

The native per-surface arrays remain explicit: dimensions, dirty rectangles,
mode, mask, value and two mode parameters. Browser drawing is only invoked
through the `flush` host boundary for the immediate path.
