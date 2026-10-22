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
