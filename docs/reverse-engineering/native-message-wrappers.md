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
