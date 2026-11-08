"""Render the original Win32 dialog resources to PNG reference captures."""
from __future__ import annotations

import ctypes as c
from ctypes import wintypes as w
import json
from pathlib import Path
import time

import pefile
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
EXE = ROOT.parent / "sanguozhi" / "Ekd5.exe"
TEMPLATES = ROOT / "data" / "mappings" / "native-ui-templates.json"
OUTPUT = ROOT / "docs" / "reverse-engineering" / \
    "native-dialog-references"

user32 = c.WinDLL("user32", use_last_error=True)
gdi32 = c.WinDLL("gdi32", use_last_error=True)
comctl32 = c.WinDLL("comctl32", use_last_error=True)


class INITCOMMONCONTROLSEX(c.Structure):
    _fields_ = [("dwSize", w.DWORD), ("dwICC", w.DWORD)]


class BITMAPINFOHEADER(c.Structure):
    _fields_ = [
        ("biSize", w.DWORD), ("biWidth", w.LONG), ("biHeight", w.LONG),
        ("biPlanes", w.WORD), ("biBitCount", w.WORD),
        ("biCompression", w.DWORD), ("biSizeImage", w.DWORD),
        ("biXPelsPerMeter", w.LONG), ("biYPelsPerMeter", w.LONG),
        ("biClrUsed", w.DWORD), ("biClrImportant", w.DWORD),
    ]


DIALOG_PROC = c.WINFUNCTYPE(
    c.c_ssize_t, w.HWND, w.UINT, w.WPARAM, w.LPARAM
)


@DIALOG_PROC
def dialog_proc(_window, _message, _wparam, _lparam):
    return 0


def resource_key(entry) -> int | str:
    return entry.id if entry.id is not None else str(entry.name)


def load_dialog_resources() -> dict[int | str, bytes]:
    pe = pefile.PE(str(EXE))
    result: dict[int | str, bytes] = {}
    for kind in pe.DIRECTORY_ENTRY_RESOURCE.entries:
        if kind.id != 5:
            continue
        for entry in kind.directory.entries:
            data = entry.directory.entries[0].data.struct
            result[resource_key(entry)] = pe.get_data(
                data.OffsetToData, data.Size
            )
    pe.close()
    return result


def capture_window(window: w.HWND, path: Path) -> tuple[int, int]:
    rect = w.RECT()
    if not user32.GetWindowRect(window, c.byref(rect)):
        raise c.WinError(c.get_last_error())
    width = rect.right - rect.left
    height = rect.bottom - rect.top
    screen = user32.GetDC(None)
    memory = gdi32.CreateCompatibleDC(screen)
    bitmap = gdi32.CreateCompatibleBitmap(screen, width, height)
    previous = gdi32.SelectObject(memory, bitmap)
    try:
        if not user32.PrintWindow(window, memory, 2):
            raise c.WinError(c.get_last_error())
        info = BITMAPINFOHEADER()
        info.biSize = c.sizeof(BITMAPINFOHEADER)
        info.biWidth = width
        info.biHeight = -height
        info.biPlanes = 1
        info.biBitCount = 32
        info.biCompression = 0
        pixels = (c.c_ubyte * (width * height * 4))()
        copied = gdi32.GetDIBits(
            memory, bitmap, 0, height, pixels,
            c.byref(info), 0
        )
        if copied != height:
            raise c.WinError(c.get_last_error())
        image = Image.frombuffer(
            "RGBA", (width, height), pixels, "raw", "BGRA", 0, 1
        ).copy()
        image.save(path)
        return width, height
    finally:
        gdi32.SelectObject(memory, previous)
        gdi32.DeleteObject(bitmap)
        gdi32.DeleteDC(memory)
        user32.ReleaseDC(None, screen)


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    init = INITCOMMONCONTROLSEX(
        c.sizeof(INITCOMMONCONTROLSEX), 0xFFFF
    )
    comctl32.InitCommonControlsEx(c.byref(init))
    user32.CreateDialogIndirectParamW.argtypes = [
        w.HINSTANCE, c.c_void_p, w.HWND, DIALOG_PROC, w.LPARAM,
    ]
    user32.CreateDialogIndirectParamW.restype = w.HWND
    user32.GetWindowRect.argtypes = [w.HWND, c.POINTER(w.RECT)]
    user32.PrintWindow.argtypes = [w.HWND, w.HDC, w.UINT]
    user32.GetDC.argtypes = [w.HWND]
    user32.GetDC.restype = w.HDC
    user32.ReleaseDC.argtypes = [w.HWND, w.HDC]
    user32.ShowWindow.argtypes = [w.HWND, c.c_int]
    user32.SetForegroundWindow.argtypes = [w.HWND]
    user32.UpdateWindow.argtypes = [w.HWND]
    user32.RedrawWindow.argtypes = [
        w.HWND, c.c_void_p, w.HANDLE, w.UINT,
    ]
    user32.DestroyWindow.argtypes = [w.HWND]
    gdi32.CreateCompatibleDC.argtypes = [w.HDC]
    gdi32.CreateCompatibleDC.restype = w.HDC
    gdi32.CreateCompatibleBitmap.argtypes = [w.HDC, c.c_int, c.c_int]
    gdi32.CreateCompatibleBitmap.restype = w.HBITMAP
    gdi32.SelectObject.argtypes = [w.HDC, w.HGDIOBJ]
    gdi32.SelectObject.restype = w.HGDIOBJ
    gdi32.GetDIBits.argtypes = [
        w.HDC, w.HBITMAP, w.UINT, w.UINT, c.c_void_p,
        c.POINTER(BITMAPINFOHEADER), w.UINT,
    ]
    gdi32.DeleteObject.argtypes = [w.HGDIOBJ]
    gdi32.DeleteDC.argtypes = [w.HDC]

    resources = load_dialog_resources()
    templates = json.loads(TEMPLATES.read_text(encoding="utf-8"))
    child_ids = {178, 179, 200, 205, 284, 297, 334, 347}
    parent = user32.CreateWindowExW(
        0, "STATIC", "native-dialog-parent", 0,
        0, 0, 1, 1, None, None, None, None
    )
    captures = []
    try:
        for dialog in templates["dialogs"]:
            key = (
                dialog["resourceId"]
                if dialog["resourceId"] is not None
                else dialog["resourceName"]
            )
            buffer = c.create_string_buffer(resources[key])
            owner = parent if dialog["resourceId"] in child_ids else None
            window = user32.CreateDialogIndirectParamW(
                None, buffer, owner, dialog_proc, 0
            )
            if not window:
                captures.append({
                    "resourceId": dialog["resourceId"],
                    "resourceName": dialog["resourceName"],
                    "error": c.get_last_error(),
                })
                continue
            try:
                user32.ShowWindow(window, 5)
                user32.SetForegroundWindow(window)
                user32.UpdateWindow(window)
                user32.RedrawWindow(window, None, None, 0x185)
                time.sleep(0.15)
                label = (
                    str(dialog["resourceId"])
                    if dialog["resourceId"] is not None
                    else dialog["resourceName"]
                )
                path = OUTPUT / f"{label}.png"
                width, height = capture_window(window, path)
                captures.append({
                    "resourceId": dialog["resourceId"],
                    "resourceName": dialog["resourceName"],
                    "capture": path.relative_to(ROOT).as_posix(),
                    "width": width,
                    "height": height,
                })
            finally:
                user32.DestroyWindow(window)
    finally:
        if parent:
            user32.DestroyWindow(parent)
    (OUTPUT / "manifest.json").write_text(
        json.dumps({
            "source": EXE.name,
            "captures": captures,
        }, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Captured {sum('capture' in row for row in captures)}"
          f"/{len(captures)} original dialog resources")


if __name__ == "__main__":
    main()
