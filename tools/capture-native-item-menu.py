"""Capture resource-242 ListView rows through the native dialog template."""
from __future__ import annotations

import ctypes as c
from ctypes import wintypes as w
from importlib.util import module_from_spec, spec_from_file_location
import hashlib
import json
from pathlib import Path
import time

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = (
    ROOT / "docs" / "reverse-engineering" /
    "native-live-ui-states-20261025" / "item-menu"
)
RESOURCE = 242
LIST_CONTROL = 1313


class INITCOMMONCONTROLSEX(c.Structure):
    _fields_ = [("dwSize", w.DWORD), ("dwICC", w.DWORD)]


class LVCOLUMN(c.Structure):
    _fields_ = [
        ("mask", w.UINT), ("fmt", c.c_int), ("cx", c.c_int),
        ("pszText", c.c_char_p), ("cchTextMax", c.c_int),
        ("iSubItem", c.c_int), ("iImage", c.c_int), ("iOrder", c.c_int)
    ]


class LVITEM(c.Structure):
    _fields_ = [
        ("mask", w.UINT), ("iItem", c.c_int), ("iSubItem", c.c_int),
        ("state", w.UINT), ("stateMask", w.UINT),
        ("pszText", c.c_char_p), ("cchTextMax", c.c_int),
        ("iImage", c.c_int), ("lParam", w.LPARAM),
        ("iIndent", c.c_int), ("iGroupId", c.c_int),
        ("cColumns", w.UINT), ("puColumns", c.POINTER(w.UINT)),
        ("piColFmt", c.POINTER(c.c_int)), ("iGroup", c.c_int)
    ]


def load_module(name: str, path: Path):
    spec = spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load {path.name}")
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def capture_window_flag0(capture, window: int, path: Path) -> tuple[int, int]:
    user = c.WinDLL("user32", use_last_error=True)
    gdi = c.WinDLL("gdi32", use_last_error=True)
    rect = w.RECT()
    if not user.GetWindowRect(window, c.byref(rect)):
        raise c.WinError(c.get_last_error())
    width = rect.right - rect.left
    height = rect.bottom - rect.top
    screen = user.GetDC(None)
    memory = gdi.CreateCompatibleDC(screen)
    bitmap = gdi.CreateCompatibleBitmap(screen, width, height)
    previous = gdi.SelectObject(memory, bitmap)
    try:
        if not user.PrintWindow(window, memory, 0):
            raise c.WinError(c.get_last_error())
        info = capture.BITMAPINFOHEADER()
        info.biSize = c.sizeof(capture.BITMAPINFOHEADER)
        info.biWidth = width
        info.biHeight = -height
        info.biPlanes = 1
        info.biBitCount = 32
        info.biCompression = 0
        pixels = (c.c_ubyte * (width * height * 4))()
        if gdi.GetDIBits(memory, bitmap, 0, height, pixels, c.byref(info), 0) != height:
            raise c.WinError(c.get_last_error())
        Image.frombuffer(
            "RGBA", (width, height), pixels, "raw", "BGRA", 0, 1
        ).copy().save(path)
        return width, height
    finally:
        gdi.SelectObject(memory, previous)
        gdi.DeleteObject(bitmap)
        gdi.DeleteDC(memory)
        user.ReleaseDC(None, screen)


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    capture = load_module(
        "capture_native_dialogs",
        ROOT / "tools" / "capture-native-dialogs.py"
    )
    user = c.WinDLL("user32", use_last_error=True)
    gdi = c.WinDLL("gdi32", use_last_error=True)
    comctl = c.WinDLL("comctl32", use_last_error=True)
    init = INITCOMMONCONTROLSEX(c.sizeof(INITCOMMONCONTROLSEX), 0xFFFF)
    comctl.InitCommonControlsEx(c.byref(init))
    comctl.ImageList_Create.argtypes = [
        c.c_int, c.c_int, w.UINT, c.c_int, c.c_int
    ]
    comctl.ImageList_Create.restype = w.HANDLE
    comctl.ImageList_Add.argtypes = [w.HANDLE, w.HANDLE, w.HANDLE]
    comctl.ImageList_Add.restype = c.c_int
    comctl.ImageList_Destroy.argtypes = [w.HANDLE]
    comctl.ImageList_Destroy.restype = w.BOOL
    gdi.CreateBitmap.argtypes = [
        c.c_int, c.c_int, w.UINT, w.UINT, c.c_void_p
    ]
    gdi.CreateBitmap.restype = w.HBITMAP
    gdi.DeleteObject.argtypes = [w.HGDIOBJ]
    user.CreateDialogIndirectParamW.argtypes = [
        w.HINSTANCE, c.c_void_p, w.HWND, capture.DIALOG_PROC, w.LPARAM
    ]
    user.CreateDialogIndirectParamW.restype = w.HWND
    user.GetDlgItem.argtypes = [w.HWND, c.c_int]
    user.GetDlgItem.restype = w.HWND
    user.SendMessageW.argtypes = [w.HWND, w.UINT, w.WPARAM, w.LPARAM]
    user.SendMessageW.restype = c.c_ssize_t
    user.SetWindowPos.argtypes = [
        w.HWND, w.HWND, c.c_int, c.c_int, c.c_int, c.c_int, w.UINT
    ]
    user.ShowWindow.argtypes = [w.HWND, c.c_int]
    user.UpdateWindow.argtypes = [w.HWND]
    user.SetCursorPos.argtypes = [c.c_int, c.c_int]
    user.SetFocus.argtypes = [w.HWND]
    user.SetFocus.restype = w.HWND
    user.SetActiveWindow.argtypes = [w.HWND]
    user.SetActiveWindow.restype = w.HWND
    user.SetForegroundWindow.argtypes = [w.HWND]
    user.SetForegroundWindow.restype = w.BOOL
    user.BringWindowToTop.argtypes = [w.HWND]
    user.BringWindowToTop.restype = w.BOOL
    user.DestroyWindow.argtypes = [w.HWND]

    resources = capture.load_dialog_resources()
    buffer = c.create_string_buffer(resources[RESOURCE])
    dialog = user.CreateDialogIndirectParamW(
        None, buffer, None, capture.dialog_proc, 0
    )
    if not dialog:
        raise c.WinError(c.get_last_error())
    try:
        user.SetWindowPos(dialog, 0, -30000, -30000, 0, 0, 0x55)
        user.ShowWindow(dialog, 5)
        user.BringWindowToTop(dialog)
        foreground_result = user.SetForegroundWindow(dialog)
        active_result = user.SetActiveWindow(dialog)
        control = user.GetDlgItem(dialog, LIST_CONTROL)
        if not control:
            raise RuntimeError("Resource-242 ListView 1313 is missing")
        font = user.SendMessageW(control, 0x31, 0, 0)
        if font:
            user.SendMessageW(control, 0x30, font, 1)
        icon_bitmap = gdi.CreateBitmap(16, 16, 1, 32, None)
        image_list = comctl.ImageList_Create(16, 16, 0x20, 1, 1)
        image_add = -1
        if image_list:
            image_add = comctl.ImageList_Add(image_list, icon_bitmap, 0)
            user.SendMessageW(control, 0x1003, 1, image_list)
        texts = (b"Gold", b"Potion", b"Herb")
        columns = (b"Item", b"Stock")
        column_results = []
        for index, label in enumerate(columns):
            column = LVCOLUMN()
            column.mask = 0x0001 | 0x0002 | 0x0004
            column.pszText = label
            column.cx = 185 if index == 0 else 60
            column.iSubItem = index
            result = user.SendMessageW(
                control, 0x1061, index,
                c.cast(c.byref(column), c.c_void_p).value
            )
            column_results.append(result)
        inserted = []
        for index, label in enumerate(texts):
            item = LVITEM()
            item.mask = 0x0001
            item.iItem = index
            item.iSubItem = 0
            item.pszText = label
            inserted.append(user.SendMessageW(
                control, 0x1007, 0,
                c.cast(c.byref(item), c.c_void_p).value
            ))
            stock = LVITEM()
            stock.mask = 0x0001
            stock.iItem = index
            stock.iSubItem = 1
            stock.pszText = str(index + 1).encode()
            user.SendMessageW(
                control, 0x102C, index,
                c.cast(c.byref(stock), c.c_void_p).value
            )
        user.UpdateWindow(dialog)
        user.UpdateWindow(control)
        time.sleep(0.2)
        normal = OUTPUT / "resource-242-list-normal.png"
        normal_size = capture.capture_window(control, normal)

        focus_before = user.SetFocus(control)
        selected_item = LVITEM()
        selected_item.mask = 0x0008
        selected_item.state = 0x0001 | 0x0002
        selected_item.stateMask = 0x0001 | 0x0002
        selected_result = user.SendMessageW(
            control, 0x102B, 0,
            c.cast(c.byref(selected_item), c.c_void_p).value
        )
        user.UpdateWindow(control)
        time.sleep(0.2)
        selected = OUTPUT / "resource-242-list-selected.png"
        selected_size = capture.capture_window(control, selected)
        selected_flag0 = OUTPUT / "resource-242-list-selected-flag0.png"
        selected_flag0_size = capture_window_flag0(
            capture, control, selected_flag0
        )

        item_rect = w.RECT()
        user.SendMessageW(
            control, 0x100E, 0,
            c.cast(c.byref(item_rect), c.c_void_p).value
        )
        user.SetCursorPos(
            item_rect.left + 20,
            item_rect.top + (item_rect.bottom-item_rect.top)//2
        )
        user.UpdateWindow(control)
        time.sleep(0.25)
        hovered = OUTPUT / "resource-242-list-hover.png"
        hovered_size = capture.capture_window(control, hovered)

        manifest = {
            "source": "resource 242; ListView 1313; system LVS_REPORT",
            "controller": {
                "dialogProc": "0x0046D0F8",
                "listMessageProc": "0x00464A97",
                "rowPainter": "0x0046776A",
                "backgroundPainter": "0x00464599/0x004646AF",
                "columnTypes": [0, 4, 11],
                "rowHeight": 18
            },
            "background": True,
            "offscreenPosition": [-30000, -30000],
            "resourceId": RESOURCE,
            "controlId": LIST_CONTROL,
            "style": user.GetWindowLongW(control, -16) & 0xffffffff,
            "itemCount": user.SendMessageW(control, 0x1004, 0, 0),
            "itemSpacing": user.SendMessageW(control, 0x1033, 0, 0),
            "imageList": int(image_list or 0),
            "imageAdd": image_add,
            "columns": column_results,
            "inserted": inserted,
            "selectedResult": selected_result,
            "foregroundResult": foreground_result,
            "activeResult": int(active_result or 0),
            "focusBefore": int(focus_before or 0),
            "itemRect": [
                item_rect.left, item_rect.top,
                item_rect.right-item_rect.left,
                item_rect.bottom-item_rect.top
            ],
            "states": [
                {"state": "normal", "size": normal_size,
                 "sha256": hashlib.sha256(normal.read_bytes()).hexdigest(),
                 "capture": normal.relative_to(ROOT).as_posix()},
                {"state": "selected", "size": selected_size,
                 "sha256": hashlib.sha256(selected.read_bytes()).hexdigest(),
                 "capture": selected.relative_to(ROOT).as_posix()},
                {"state": "hover", "size": hovered_size,
                 "sha256": hashlib.sha256(hovered.read_bytes()).hexdigest(),
                 "capture": hovered.relative_to(ROOT).as_posix()}
            ],
            "diagnostics": [
                {"state": "selected-flag0", "size": selected_flag0_size,
                 "sha256": hashlib.sha256(selected_flag0.read_bytes()).hexdigest(),
                 "capture": selected_flag0.relative_to(ROOT).as_posix(),
                 "note": "PrintWindow flag 0 omits the system background pass"}
            ]
        }
        (OUTPUT / "manifest.json").write_text(
            json.dumps(manifest, indent=2) + "\n", encoding="utf-8"
        )
        print(f"Captured resource-242 item-menu states in {OUTPUT}")
    finally:
        user.DestroyWindow(dialog)
        if 'icon_bitmap' in locals() and icon_bitmap:
            gdi.DeleteObject(icon_bitmap)
        if 'image_list' in locals() and image_list:
            comctl.ImageList_Destroy(image_list)


if __name__ == "__main__":
    main()
