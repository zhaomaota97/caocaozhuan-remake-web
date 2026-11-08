"""Measure the original APPMENU bar and popup rectangles and capture popups."""
from __future__ import annotations

import ctypes as c
from ctypes import wintypes as w
import json
from pathlib import Path
import time

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
EXE = ROOT.parent / "sanguozhi" / "Ekd5.exe"
OUTPUT = ROOT / "public" / "assets" / "native-ui"
MANIFEST = ROOT / "data" / "mappings" / "native-appmenu.json"
TEMPLATES = ROOT / "data" / "mappings" / "native-ui-templates.json"


class RECT(c.Structure):
    _fields_ = [
        ("left", w.LONG), ("top", w.LONG),
        ("right", w.LONG), ("bottom", w.LONG),
    ]


class MENUBARINFO(c.Structure):
    _fields_ = [
        ("cbSize", w.DWORD),
        ("rcBar", RECT),
        ("hMenu", w.HANDLE),
        ("hwndMenu", w.HWND),
        ("fBarFocused", w.BOOL),
        ("fFocused", w.BOOL),
        ("fUnused", w.BOOL),
    ]


class MENUITEMINFOW(c.Structure):
    _fields_ = [
        ("cbSize", w.UINT), ("fMask", w.UINT), ("fType", w.UINT),
        ("fState", w.UINT), ("wID", w.UINT), ("hSubMenu", w.HMENU),
        ("hbmpChecked", w.HBITMAP), ("hbmpUnchecked", w.HBITMAP),
        ("dwItemData", c.c_size_t), ("dwTypeData", w.LPWSTR),
        ("cch", w.UINT), ("hbmpItem", w.HBITMAP),
    ]


class BITMAPINFOHEADER(c.Structure):
    _fields_ = [
        ("biSize", w.DWORD), ("biWidth", w.LONG), ("biHeight", w.LONG),
        ("biPlanes", w.WORD), ("biBitCount", w.WORD),
        ("biCompression", w.DWORD), ("biSizeImage", w.DWORD),
        ("biXPelsPerMeter", w.LONG), ("biYPelsPerMeter", w.LONG),
        ("biClrUsed", w.DWORD), ("biClrImportant", w.DWORD),
    ]


def bind():
    user = c.WinDLL("user32", use_last_error=True)
    gdi = c.WinDLL("gdi32", use_last_error=True)
    kernel = c.WinDLL("kernel32", use_last_error=True)
    kernel.LoadLibraryExW.argtypes = [w.LPCWSTR, w.HANDLE, w.DWORD]
    kernel.LoadLibraryExW.restype = w.HMODULE
    kernel.FreeLibrary.argtypes = [w.HMODULE]
    user.LoadMenuW.argtypes = [w.HINSTANCE, w.LPCWSTR]
    user.LoadMenuW.restype = w.HMENU
    user.DestroyMenu.argtypes = [w.HMENU]
    user.CreateWindowExW.argtypes = [
        w.DWORD, w.LPCWSTR, w.LPCWSTR, w.DWORD,
        c.c_int, c.c_int, c.c_int, c.c_int,
        w.HWND, w.HMENU, w.HINSTANCE, w.LPVOID,
    ]
    user.CreateWindowExW.restype = w.HWND
    user.SetMenu.argtypes = [w.HWND, w.HMENU]
    user.DrawMenuBar.argtypes = [w.HWND]
    user.GetMenu.argtypes = [w.HWND]
    user.GetMenu.restype = w.HMENU
    user.GetSubMenu.argtypes = [w.HMENU, c.c_int]
    user.GetSubMenu.restype = w.HMENU
    user.GetMenuItemCount.argtypes = [w.HMENU]
    user.GetMenuItemCount.restype = c.c_int
    user.GetMenuItemRect.argtypes = [
        w.HWND, w.HMENU, w.UINT, c.POINTER(RECT),
    ]
    user.GetMenuItemRect.restype = w.BOOL
    user.GetMenuItemInfoW.argtypes = [
        w.HMENU, w.UINT, w.BOOL, c.POINTER(MENUITEMINFOW),
    ]
    user.GetMenuItemInfoW.restype = w.BOOL
    user.GetMenuBarInfo.argtypes = [
        w.HWND, w.LONG, w.LONG, c.POINTER(MENUBARINFO),
    ]
    user.GetMenuBarInfo.restype = w.BOOL
    user.TrackPopupMenu.argtypes = [
        w.HMENU, w.UINT, c.c_int, c.c_int, c.c_int,
        w.HWND, c.c_void_p,
    ]
    user.TrackPopupMenu.restype = w.BOOL
    user.SetTimer.argtypes = [
        w.HWND, c.c_size_t, w.UINT, c.c_void_p,
    ]
    user.SetTimer.restype = c.c_size_t
    user.KillTimer.argtypes = [w.HWND, c.c_size_t]
    user.EndMenu.argtypes = []
    user.ShowWindow.argtypes = [w.HWND, c.c_int]
    user.UpdateWindow.argtypes = [w.HWND]
    user.DestroyWindow.argtypes = [w.HWND]
    user.GetDC.argtypes = [w.HWND]
    user.GetDC.restype = w.HDC
    user.ReleaseDC.argtypes = [w.HWND, w.HDC]
    gdi.CreateCompatibleDC.argtypes = [w.HDC]
    gdi.CreateCompatibleDC.restype = w.HDC
    gdi.CreateCompatibleBitmap.argtypes = [w.HDC, c.c_int, c.c_int]
    gdi.CreateCompatibleBitmap.restype = w.HBITMAP
    gdi.SelectObject.argtypes = [w.HDC, w.HGDIOBJ]
    gdi.SelectObject.restype = w.HGDIOBJ
    gdi.BitBlt.argtypes = [
        w.HDC, c.c_int, c.c_int, c.c_int, c.c_int,
        w.HDC, c.c_int, c.c_int, w.DWORD,
    ]
    gdi.GetDIBits.argtypes = [
        w.HDC, w.HBITMAP, w.UINT, w.UINT, c.c_void_p,
        c.POINTER(BITMAPINFOHEADER), w.UINT,
    ]
    gdi.DeleteObject.argtypes = [w.HGDIOBJ]
    gdi.DeleteDC.argtypes = [w.HDC]
    return user, gdi, kernel


def capture_rect(user, gdi, rect: RECT, path: Path) -> None:
    width = rect.right - rect.left
    height = rect.bottom - rect.top
    screen = user.GetDC(None)
    memory = gdi.CreateCompatibleDC(screen)
    bitmap = gdi.CreateCompatibleBitmap(screen, width, height)
    previous = gdi.SelectObject(memory, bitmap)
    try:
        if not gdi.BitBlt(
            memory, 0, 0, width, height,
            screen, rect.left, rect.top, 0x00CC0020,
        ):
            raise c.WinError(c.get_last_error())
        info = BITMAPINFOHEADER()
        info.biSize = c.sizeof(BITMAPINFOHEADER)
        info.biWidth = width
        info.biHeight = -height
        info.biPlanes = 1
        info.biBitCount = 32
        info.biCompression = 0
        pixels = (c.c_ubyte * (width * height * 4))()
        if gdi.GetDIBits(
            memory, bitmap, 0, height, pixels, c.byref(info), 0
        ) != height:
            raise c.WinError(c.get_last_error())
        Image.frombuffer(
            "RGBA", (width, height), pixels, "raw", "BGRA", 0, 1
        ).copy().save(path)
    finally:
        gdi.SelectObject(memory, previous)
        gdi.DeleteObject(bitmap)
        gdi.DeleteDC(memory)
        user.ReleaseDC(None, screen)


def item_info(user, menu: int, index: int, window=None) -> dict:
    text_buffer = c.create_unicode_buffer(512)
    info = MENUITEMINFOW()
    info.cbSize = c.sizeof(MENUITEMINFOW)
    info.fMask = 0x1 | 0x2 | 0x4 | 0x40
    info.dwTypeData = c.cast(text_buffer, w.LPWSTR)
    info.cch = len(text_buffer)
    if not user.GetMenuItemInfoW(menu, index, True, c.byref(info)):
        raise c.WinError(c.get_last_error())
    rect = RECT()
    measured = bool(user.GetMenuItemRect(
        window, menu, index, c.byref(rect)
    ))
    return {
        "index": index,
        "id": info.wID,
        "type": info.fType,
        "state": info.fState,
        "text": text_buffer.value,
        "submenu": bool(info.hSubMenu),
        "rect": [rect.left, rect.top, rect.right - rect.left,
                 rect.bottom - rect.top] if measured else None,
    }


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    user, gdi, kernel = bind()
    module = kernel.LoadLibraryExW(str(EXE), None, 0x2)
    if not module:
        raise c.WinError(c.get_last_error())
    menu = user.LoadMenuW(module, "APPMENU")
    if not menu:
        raise c.WinError(c.get_last_error())
    window = user.CreateWindowExW(
        0, "STATIC", "native-appmenu", 0x00CF0000,
        20, 20, 640, 440, None, menu, None, None,
    )
    if not window:
        raise c.WinError(c.get_last_error())
    user.ShowWindow(window, 5)
    user.UpdateWindow(window)
    user.SetMenu(window, menu)
    user.DrawMenuBar(window)
    time.sleep(0.2)

    bar = MENUBARINFO()
    bar.cbSize = c.sizeof(MENUBARINFO)
    user.GetMenuBarInfo(window, -3, 0, c.byref(bar))
    roots = [item_info(user, menu, index, window)
             for index in range(user.GetMenuItemCount(menu))]
    root_rects = [root["rect"] for root in roots if root["rect"]]
    bar_rect = [
        min(rect[0] for rect in root_rects) - 20,
        min(rect[1] for rect in root_rects) - 20,
        max(rect[0] + rect[2] for rect in root_rects)
        - min(rect[0] for rect in root_rects),
        max(rect[3] for rect in root_rects),
    ] if root_rects else [0, 0, 0, 0]
    popups = []
    timer_storage = {}
    timer_type = c.WINFUNCTYPE(
        None, w.HWND, w.UINT, c.c_size_t, w.DWORD
    )

    for index, root in enumerate(roots):
        popup = user.GetSubMenu(menu, index)
        if not popup:
            continue
        item_count = user.GetMenuItemCount(popup)
        captured = []

        @timer_type
        def on_timer(
            _window, _message, _timer, _time,
            popup=popup, item_count=item_count, captured=captured,
        ):
            for item_index in range(item_count):
                rect = RECT()
                if user.GetMenuItemRect(
                    window, popup, item_index, c.byref(rect)
                ):
                    captured.append({
                        "index": item_index,
                        "rect": [
                            rect.left, rect.top,
                            rect.right - rect.left,
                            rect.bottom - rect.top,
                        ],
                    })
            if captured:
                left = min(row["rect"][0] for row in captured)
                top = min(row["rect"][1] for row in captured)
                right = max(
                    row["rect"][0] + row["rect"][2] for row in captured
                )
                bottom = max(
                    row["rect"][1] + row["rect"][3] for row in captured
                )
                path = OUTPUT / f"appmenu-{index}.png"
                capture_rect(
                    user, gdi,
                    RECT(left, top, right, bottom), path
                )
                timer_storage["capture"] = (
                    path.relative_to(ROOT).as_posix()
                )
            user.EndMenu()

        timer = user.SetTimer(window, 100 + index, 120, on_timer)
        user.TrackPopupMenu(
            popup, 0x0180,
            40 + index * 120, 60, 0, window, None,
        )
        user.KillTimer(window, timer)
        popups.append({
            "rootIndex": index,
            "rootText": root["text"],
            "capture": timer_storage.get("capture"),
            "items": [
                {
                    **item_info(user, popup, item_index),
                    **({
                        "rect": captured[item_index]["rect"]
                    } if item_index < len(captured) else {})
                }
                for item_index in range(item_count)
            ],
        })
        timer_storage.clear()

    templates = json.loads(TEMPLATES.read_text(encoding="utf-8"))
    resource = next(
        menu for menu in templates.get("menus", [])
        if menu.get("resourceName") == "APPMENU"
    )
    for index, root in enumerate(roots):
        source = resource.get("items", [])[index]
        if source:
            root["text"] = source.get("text", root["text"])
    for popup in popups:
        source = resource.get("items", [])[popup["rootIndex"]]
        children = {
            child.get("id"): child.get("text", "")
            for child in source.get("children", []) if child.get("id")
        }
        for item in popup["items"]:
            if item["id"] in children:
                item["text"] = children[item["id"]]
        popup["rootText"] = roots[popup["rootIndex"]]["text"]

    MANIFEST.write_text(
        json.dumps({
            "source": EXE.name,
            "resource": "APPMENU",
            "barRect": bar_rect,
            "roots": roots,
            "popups": popups,
        }, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    user.DestroyWindow(window)
    user.DestroyMenu(menu)
    kernel.FreeLibrary(module)
    print(
        f"Measured APPMENU: {len(roots)} roots, "
        f"{sum(len(popup['items']) for popup in popups)} popup items"
    )


if __name__ == "__main__":
    main()
