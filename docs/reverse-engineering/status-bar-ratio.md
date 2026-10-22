# Native status-bar ratio

`0x45111C` selects its denominator by status-bar kind:

- kind `0`: maximum getter `0x40721B`;
- kind `1`: maximum getter `0x40724A`;
- kinds `2` and all others: denominator `100`.

For kind `2`, an input low byte of `0xFF` is replaced by `100` before the
percentage is calculated. The function then truncates `value * 100 / maximum`
and converts the percentage to the native `0..128` scale with another
truncating division by `100`.

The Web port keeps the getter calls restricted to kinds zero and one and
retains the sentinel behavior for kind two.

`0x45119F` and `0x450ED5` now preserve the bar transaction separately:
128x8 gauge clear, resource icon draw, ratio fill, end-drawing, then text.
The paired path retains variant 3/4 value swapping and the `0x100/0x80/0x40`
icon offset order.
