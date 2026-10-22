# Native message and confirmation wrappers

`0x474BD7` is the shared formatted error-message wrapper. It runs the native
`wvsprintfA` path, then displays the resulting GBK text with title
`三国志曹操传 执行错误` and flags `0x2030`. The title bytes were read directly
from `0x48E894`; the formatter reuses the already ported `0x40E56B/0x40FAA0`
implementation.

Two confirmation wrappers use the common modal controller:

| Address | Resource | Result |
| --- | ---: | --- |
| `0x474B0F` | `0x154` | returns whether the dialog result is `6` |
| `0x474B78` | `0x153` | ignores the dialog result |

Both initialize a fresh six-dword controller state through `0x475600` before
calling `0x46F982`. When `0x474B0F` receives a null text pointer it substitutes
the native default pointer `0x48E848`.

The host remains responsible for the actual message-box/ConfirmDialog
presentation and file/message pump. Tests verify formatted text, exact title,
flags, default pointer and resource/result branches.

## Legacy formatted message path

`0x42F699` uses the older game-local formatter at `0x42F190` rather than
`wvsprintfA`. It supports one-digit widths `%1..%8s`, `%1..%8u` and `%w`;
the last conversion emits GBK full-width digits through `0x42F114`.
`0x42F090` appends ordinary unsigned decimal digits, and `0x47FCA0` appends a
NUL-terminated byte string.

The mode dispatch is preserved:

| Mode | Native action |
|---:|---|
| `0` | resource-`0x153` notice |
| `1` | resource-`0x154` confirmation and return its boolean result |
| `2` | centered transient text surface |

Every mode formats first, drains messages, flushes the second native message
pass, invokes the dialog adapter, then sends `WM_LBUTTONUP` to the main window.
`0x40EBD7` is also ported as the `MoveToXY` wrapper, calling horizontal
`0x40EB54` before vertical `0x40EB97`.

Malformed unterminated format streams and buffer overflow were not assigned
new behavior: the port raises an explicit range error instead of reading past
the native buffer.
