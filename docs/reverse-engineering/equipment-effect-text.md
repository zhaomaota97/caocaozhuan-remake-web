# Equipment effect text

The unit-information equipment page uses the original formatter chain:

```text
0x40C812 effect-category selector
  -> 0x4621BB local value text
  -> 0x461EF3 secondary effect text
  -> 0x462005 unit-info effect text
```

`0x462174` is the separate additional-effect formatter used elsewhere.
The implementations are registered under those exact native addresses in
`src/native/functions/miscNativeFunctions.ts` and
`src/native/functions/unitInfo.ts`.

The wrapping equipment-page controller `0x476EAB` is registered as a partial
native port. It supplies the three full item labels, level/experience bytes,
icon indexes, and effect text. ImageList creation and GDI painting remain host
sinks. The two experience controls `1422/1423` come from `0x477697`, which
uses `experience / 100` and the original bar renderer
`0x4613F3/0x46146F`.

The executable string table provides the following format strings:

| Address | Bytes | Text |
| --- | --- | --- |
| `0x48E660` | `25 73 20 28 25 73 29` | `%s (%s)` |
| `0x48E668` | `25 73 20 25 73` | `%s %s` |
| `0x48E670` | `25 73 20 2B 25 75` | `%s +%u` |
| `0x48E678` | `25 73 20 2B 25 75` | `%s +%u` |
| `0x48E680` | `25 73 20 2B 25 75` | `%s +%u` |

The primary labels at `0x486AE0`, `0x486B00`, and `0x486AF0` decode from
GBK as `攻击力`, `防御力`, and `精神力`. The fallback buffers at
`0x4B68FC`, `0x4B6900`, and `0x4B6904` are zero-filled `.data` virtual
storage in `Ekd5.exe`, so their no-item output is an empty string.

`tools/probe-native-equipment-effect-text.py` loads all 104 original
25-byte item definitions through native `0x40C537`, then calls
`0x462005` and `0x462174` in a suspended original process. The captured
fixture contains 729 rows: every item at stored levels
`0, 1, 2, 3, 9, 10, 255`, plus item index `0xFF`. The Web functions match
the complete fixture in `tests/unit/unit-info.test.ts`.

`0x4620FF` now provides the compact equipment value text. Item index `0xFF`
returns `--`; non-slot attributes delegate to `0x4621BB`; slot classes use
`0x40C674` at the supplied stored level and format the result as `+%d`.

`0x4693CD` formats signed values for other UI fields: zero produces an empty
string, non-positive values use `%d`, and positive values use `+%d`.

Synthetic effect-category indexes outside the native switch range are
rejected explicitly. They do not occur in the 104 original definitions;
the original default branch leaves its local output buffer uninitialized.
