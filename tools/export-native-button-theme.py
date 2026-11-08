"""Export the active system BUTTON theme states used by the native dialogs."""
from __future__ import annotations

import ctypes
from ctypes import wintypes
import hashlib
import json
from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "public" / "assets" / "native-ui"
MANIFEST = ROOT / "data" / "mappings" / "native-button-theme.json"
WIDTH = 83
HEIGHT = 21


class RECT(ctypes.Structure):
    _fields_ = [
        ("left", wintypes.LONG),
        ("top", wintypes.LONG),
        ("right", wintypes.LONG),
        ("bottom", wintypes.LONG),
    ]


class BITMAPINFOHEADER(ctypes.Structure):
    _fields_ = [
        ("biSize", wintypes.DWORD),
        ("biWidth", wintypes.LONG),
        ("biHeight", wintypes.LONG),
        ("biPlanes", wintypes.WORD),
        ("biBitCount", wintypes.WORD),
        ("biCompression", wintypes.DWORD),
        ("biSizeImage", wintypes.DWORD),
        ("biXPelsPerMeter", wintypes.LONG),
        ("biYPelsPerMeter", wintypes.LONG),
        ("biClrUsed", wintypes.DWORD),
        ("biClrImportant", wintypes.DWORD),
    ]


def draw_state(
    theme: int, part: int, state: int, width: int, height: int,
    user32: ctypes.WinDLL, gdi32: ctypes.WinDLL,
    uxtheme: ctypes.WinDLL
) -> Image.Image:
    screen = user32.GetDC(None)
    memory = gdi32.CreateCompatibleDC(screen)
    bitmap = gdi32.CreateCompatibleBitmap(screen, width, height)
    previous = gdi32.SelectObject(memory, bitmap)
    try:
        brush = gdi32.CreateSolidBrush(0x00F0F0F0)
        target = RECT(0, 0, width, height)
        user32.FillRect(memory, ctypes.byref(target), brush)
        gdi32.DeleteObject(brush)
        result = uxtheme.DrawThemeBackground(
            theme, memory, part, state, ctypes.byref(target), None
        )
        if result != 0:
            raise ctypes.WinError(ctypes.get_last_error())
        info = BITMAPINFOHEADER()
        info.biSize = ctypes.sizeof(BITMAPINFOHEADER)
        info.biWidth = width
        info.biHeight = -height
        info.biPlanes = 1
        info.biBitCount = 32
        info.biCompression = 0
        pixels = (ctypes.c_ubyte * (width * height * 4))()
        copied = gdi32.GetDIBits(
            memory, bitmap, 0, height, pixels, ctypes.byref(info), 0
        )
        if copied != height:
            raise ctypes.WinError(ctypes.get_last_error())
        return Image.frombuffer(
            "RGBA", (width, height), pixels, "raw", "BGRA", 0, 1
        ).copy()
    finally:
        gdi32.SelectObject(memory, previous)
        gdi32.DeleteObject(bitmap)
        gdi32.DeleteDC(memory)
        user32.ReleaseDC(None, screen)


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    user32 = ctypes.WinDLL("user32", use_last_error=True)
    gdi32 = ctypes.WinDLL("gdi32", use_last_error=True)
    uxtheme = ctypes.WinDLL("uxtheme", use_last_error=True)
    user32.GetDC.argtypes = [wintypes.HWND]
    user32.GetDC.restype = wintypes.HDC
    user32.ReleaseDC.argtypes = [wintypes.HWND, wintypes.HDC]
    gdi32.CreateCompatibleDC.argtypes = [wintypes.HDC]
    gdi32.CreateCompatibleDC.restype = wintypes.HDC
    gdi32.CreateCompatibleBitmap.argtypes = [wintypes.HDC, ctypes.c_int, ctypes.c_int]
    gdi32.CreateCompatibleBitmap.restype = wintypes.HBITMAP
    gdi32.CreateSolidBrush.argtypes = [wintypes.COLORREF]
    gdi32.CreateSolidBrush.restype = wintypes.HBRUSH
    gdi32.SelectObject.argtypes = [wintypes.HDC, wintypes.HGDIOBJ]
    gdi32.SelectObject.restype = wintypes.HGDIOBJ
    gdi32.GetDIBits.argtypes = [
        wintypes.HDC, wintypes.HBITMAP, wintypes.UINT, wintypes.UINT,
        ctypes.c_void_p, ctypes.POINTER(BITMAPINFOHEADER), wintypes.UINT,
    ]
    gdi32.DeleteObject.argtypes = [wintypes.HGDIOBJ]
    gdi32.DeleteDC.argtypes = [wintypes.HDC]
    uxtheme.OpenThemeData.argtypes = [wintypes.HWND, wintypes.LPCWSTR]
    uxtheme.OpenThemeData.restype = ctypes.c_void_p
    uxtheme.CloseThemeData.argtypes = [ctypes.c_void_p]
    uxtheme.DrawThemeBackground.argtypes = [
        ctypes.c_void_p, wintypes.HDC, ctypes.c_int, ctypes.c_int,
        ctypes.POINTER(RECT), ctypes.POINTER(RECT),
    ]
    uxtheme.DrawThemeBackground.restype = ctypes.c_long

    user32.FillRect.argtypes = [
        wintypes.HDC, ctypes.POINTER(RECT), wintypes.HBRUSH,
    ]
    theme = uxtheme.OpenThemeData(None, "BUTTON")
    if not theme:
        raise RuntimeError("BUTTON theme is unavailable")
    states = {
        "normal": 1,
        "hot": 2,
        "pressed": 3,
        "disabled": 4,
        "defaulted": 5,
        "defaulted-animated": 6,
    }
    assets = []
    try:
        for name, state in states.items():
            image = draw_state(
                theme, 1, state, WIDTH, HEIGHT, user32, gdi32, uxtheme
            )
            path = OUTPUT / f"button-{name}.png"
            image.save(path)
            assets.append({
                "state": name,
                "themeState": state,
                "asset": f"/assets/native-ui/{path.name}",
                "width": WIDTH,
                "height": HEIGHT,
                "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
            })
        control_groups = {}
        for group, part, labels in [
            ("checkbox", 3, ["unchecked", "checked"]),
            ("radio", 2, ["unchecked", "checked"]),
        ]:
            states_for_group = []
            state_values = {
                "unchecked-normal":1,"unchecked-hot":2,
                "unchecked-pressed":3,"unchecked-disabled":4,
                "checked-normal":5,"checked-hot":6,
                "checked-pressed":7,"checked-disabled":8,
            }
            for name, state in state_values.items():
                if not any(name.startswith(label) for label in labels):
                    continue
                image = draw_state(
                    theme, part, state, 13, 13, user32, gdi32, uxtheme
                )
                path = OUTPUT / f"{group}-{name}.png"
                image.save(path)
                states_for_group.append({
                    "state": name,
                    "themeState": state,
                    "asset": f"/assets/native-ui/{path.name}",
                    "width": 13,
                    "height": 13,
                    "sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
                })
            control_groups[group] = {
                "part": part,
                "states": states_for_group,
            }
    finally:
        uxtheme.CloseThemeData(theme)
    MANIFEST.write_text(
        json.dumps({
            "themeClass": "BUTTON",
            "part": "BP_PUSHBUTTON",
            "nineSlice": [6, 6, 6, 6],
            "states": assets,
            "controlGroups": control_groups,
        }, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Exported {len(assets)} native BUTTON theme states")


if __name__ == "__main__":
    main()
