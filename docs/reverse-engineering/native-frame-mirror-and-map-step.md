# Native frame mirror and map-step helpers

## Horizontal frame mirror

`0x41EDF7` reverses one contiguous indexed row. `0x41EE53` applies it to every
row while advancing source and destination by the native 16-bit width.

The port keeps the unsigned 16-bit width and row-loop order:

```text
for row in 0..height-1:
  copy source[row, width-1] .. source[row, 0]
    to destination[row, 0] .. destination[row, width-1]
```

The browser host supplies the source and destination indexed arrays. No Canvas
operation performs the mirror, so unit and combat sheets use the same byte
semantics as the native image path.

## Resource-view base

`0x40E090` calls `0x47FA40(view,0,0,4)`. Callers consume the returned EAX
value even though the decompiler labels the wrapper `void`. The port returns
the delegated pointer and preserves the view-limit and mode behavior.

## Eight-direction map step

`0x4359F5` initializes a two-byte map-position record once, copies the input
position, then adds the recovered eight-direction delta:

| Direction | dx | dy |
|---:|---:|---:|
| 0 | 0 | -1 |
| 1 | 1 | 0 |
| 2 | 0 | 1 |
| 3 | -1 | 0 |
| 4 | 1 | -1 |
| 5 | 1 | 1 |
| 6 | -1 | 1 |
| 7 | -1 | -1 |

Both coordinates wrap to eight bits. If either coordinate is outside the map,
only `x` is written as `0xFF`; `y` retains its stepped value. This asymmetry is
kept explicitly because later native code tests `x == 0xFF`.
