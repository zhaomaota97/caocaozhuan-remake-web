# Native column-list controller

`0x4676EF` is the current-selection update path used by the native column
list controllers. It reads the first dword of the selected record through
`0x45F670`, sends `0x1003` with `wParam=1` and that value as `lParam` to the
controller HWND at `+0x10`, then calls the native column refresh path
`0x466548`.

The browser port retains the record lookup, message identifier and call order.
The HWND dispatch and GDI column measurement sink remain host adapters. The
shared `0x466548` column-state table and width redistribution are still listed
as incomplete; this wrapper does not claim that the host refresh implements
them.
