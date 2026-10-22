# Native indexed surface blit

The common surface blit path is now ported through `0x47E09B` and its row
operations:

| Address | Operation |
| --- | --- |
| `0x47F649` | opaque row copy |
| `0x47F677` | destination AND source |
| `0x47F6B7` | destination OR source |
| `0x47F6F7` | XOR, masking destination to four bits outside mode 7 |
| `0x47F740` | nonzero-transparent copy |
| `0x47F905` | packed four-bit source expansion |

`0x47E09B` applies the current surface origin, intersects the requested
rectangle with the native clip rectangle, expands packed pixels only when the
render mode is not `7`, selects operation values `0/5`, `1`, `2`, `3`, `4` in
the original order, and emits one dirty rectangle through `0x47C883`.

The browser host provides only the indexed surface byte array, its row address
conversion and the final dirty-rectangle sink. No host code chooses clipping,
pixel visibility, row stride or blend operation.

Tests cover packed expansion, all five row operations, source strides distinct
from destination strides, clipping and one-shot flush behavior. The original
`GlobalAlloc`/`GlobalLock` lifetime remains a host allocation boundary; failure
of a browser allocation is reported instead of being converted into a silent
successful blit.
