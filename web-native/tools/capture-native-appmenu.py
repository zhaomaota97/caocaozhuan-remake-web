"""Capture clean Win32 APPMENU popup surfaces for the Web renderer.

The earlier screen-grab assets included pixels from unrelated desktop windows.
This tool captures the live #32768 menu window itself with PrintWindow, so the
result contains only the native menu surface.
"""
from __future__ import annotations

import ctypes as c
from ctypes import wintypes as w
from importlib.util import module_from_spec, spec_from_file_location
import json
import os
from pathlib import Path
import time

from PIL import Image


ROOT = Path(__file__).resolve().parents[2]
NATIVE_ROOT = Path(os.environ.get(
    "CAOCAO_NATIVE_REPO",
    Path.home() / "Desktop" / "caocaozhuan-native-port",
))
OUTPUT = ROOT / "web-native" / "public" / "assets" / "native-scene" / "native-menu"
MEASURE_PATH = NATIVE_ROOT / "tools" / "measure-native-menu.py"
WNDENUMPROC = c.WINFUNCTYPE(w.BOOL, w.HWND, w.LPARAM)


def load_measure():
    spec = spec_from_file_location("measure_native_menu", MEASURE_PATH)
    if spec is None or spec.loader is None:
        raise RuntimeError(f"Cannot load {MEASURE_PATH}")
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def bind_capture(user, gdi):
    user.EnumThreadWindows.argtypes = [w.DWORD, WNDENUMPROC, w.LPARAM]
    user.EnumThreadWindows.restype = w.BOOL
    user.GetClassNameW.argtypes = [w.HWND, w.LPWSTR, c.c_int]
    user.GetClassNameW.restype = c.c_int
    user.GetWindowRect.argtypes = [w.HWND, c.POINTER(w.RECT)]
    user.GetWindowRect.restype = w.BOOL
    user.PrintWindow.argtypes = [w.HWND, w.HDC, w.UINT]
    user.PrintWindow.restype = w.BOOL
    user.RedrawWindow.argtypes = [w.HWND, w.LPVOID, w.HRGN, w.UINT]
    user.RedrawWindow.restype = w.BOOL
    user.UpdateWindow.argtypes = [w.HWND]
    user.UpdateWindow.restype = w.BOOL
    gdi.CreateCompatibleDC.argtypes = [w.HDC]
    gdi.CreateCompatibleDC.restype = w.HDC
    gdi.CreateCompatibleBitmap.argtypes = [w.HDC, c.c_int, c.c_int]
    gdi.CreateCompatibleBitmap.restype = w.HBITMAP
    gdi.SelectObject.argtypes = [w.HDC, w.HGDIOBJ]
    gdi.SelectObject.restype = w.HGDIOBJ
    gdi.DeleteObject.argtypes = [w.HGDIOBJ]
    gdi.DeleteDC.argtypes = [w.HDC]


def find_menu_window(user):
    matches = []

    @WNDENUMPROC
    def visit(window, _parameter):
        buffer = c.create_unicode_buffer(128)
        user.GetClassNameW(window, buffer, len(buffer))
        if buffer.value == "#32768":
            matches.append(window)
            return False
        return True

    user.EnumThreadWindows(
        c.windll.kernel32.GetCurrentThreadId(), visit, 0,
    )
    return matches[0] if matches else None


def capture_window(measure, user, gdi, window, path: Path) -> dict:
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
        info = measure.BITMAPINFOHEADER()
        info.biSize = c.sizeof(measure.BITMAPINFOHEADER)
        info.biWidth = width
        info.biHeight = -height
        info.biPlanes = 1
        info.biBitCount = 32
        info.biCompression = 0
        pixels = (c.c_ubyte * (width * height * 4))()
        if gdi.GetDIBits(
            memory, bitmap, 0, height, pixels, c.byref(info), 0,
        ) != height:
            raise c.WinError(c.get_last_error())
        Image.frombuffer(
            "RGBA", (width, height), pixels, "raw", "BGRA", 0, 1,
        ).copy().save(path)
    finally:
        gdi.SelectObject(memory, previous)
        gdi.DeleteObject(bitmap)
        gdi.DeleteDC(memory)
        user.ReleaseDC(None, screen)
    return {
        "windowRect": [rect.left, rect.top, width, height],
        "capture": path.relative_to(ROOT).as_posix(),
    }


def main() -> None:
    if not MEASURE_PATH.is_file():
        raise FileNotFoundError(MEASURE_PATH)
    OUTPUT.mkdir(parents=True, exist_ok=True)
    measure = load_measure()
    user, gdi, kernel = measure.bind()
    bind_capture(user, gdi)
    module = kernel.LoadLibraryExW(str(measure.EXE), None, 0x2)
    if not module:
        raise c.WinError(c.get_last_error())
    menu = user.LoadMenuW(module, "APPMENU")
    if not menu:
        raise c.WinError(c.get_last_error())
    window = user.CreateWindowExW(
        0, "STATIC", "native-appmenu-surface", 0x00CF0000,
        20, 20, 640, 440, None, menu, None, None,
    )
    if not window:
        raise c.WinError(c.get_last_error())

    manifest = {"source": str(measure.EXE), "resource": "APPMENU", "popups": []}
    timer_type = c.WINFUNCTYPE(
        None, w.HWND, w.UINT, c.c_size_t, w.DWORD,
    )
    try:
        user.ShowWindow(window, 5)
        user.UpdateWindow(window)
        user.SetMenu(window, menu)
        user.DrawMenuBar(window)
        time.sleep(0.2)
        user.SetCursorPos(10, 10)

        for root_index in range(user.GetMenuItemCount(menu)):
            popup = user.GetSubMenu(menu, root_index)
            if not popup:
                continue
            phase = {"value": 0}
            state = {}

            @timer_type
            def on_timer(
                _window, _message, _timer, _time,
                popup=popup, root_index=root_index, phase=phase, state=state,
            ):
                if phase["value"] == 0:
                    popup_window = find_menu_window(user)
                    if not popup_window:
                        raise RuntimeError("Win32 popup menu window was not found")
                    user.RedrawWindow(popup_window, None, None, 0x0085)
                    user.UpdateWindow(popup_window)
                    normal = OUTPUT / f"appmenu-{root_index}-normal.png"
                    state["normal"] = capture_window(
                        measure, user, gdi, popup_window, normal,
                    )
                    rect = measure.RECT()
                    user.GetMenuItemRect(
                        window, popup, 0, c.byref(rect),
                    )
                    user.SetCursorPos(
                        (rect.left + rect.right) // 2,
                        (rect.top + rect.bottom) // 2,
                    )
                    phase["value"] = 1
                    return

                popup_window = find_menu_window(user)
                if not popup_window:
                    raise RuntimeError("Win32 popup menu window disappeared")
                user.RedrawWindow(popup_window, None, None, 0x0085)
                user.UpdateWindow(popup_window)
                hover = OUTPUT / f"appmenu-{root_index}-hover.png"
                state["hover"] = capture_window(
                    measure, user, gdi, popup_window, hover,
                )
                manifest["popups"].append({
                    "rootIndex": root_index,
                    **state,
                })
                user.SetCursorPos(10, 10)
                user.EndMenu()

            timer = user.SetTimer(window, 200 + root_index, 180, on_timer)
            user.TrackPopupMenu(
                popup, 0x0180, 40 + root_index * 120, 60,
                0, window, None,
            )
            user.KillTimer(window, timer)

        (OUTPUT / "manifest.json").write_text(
            json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        print(f"Captured APPMENU surfaces in {OUTPUT}")
    finally:
        user.DestroyWindow(window)
        user.DestroyMenu(menu)
        kernel.FreeLibrary(module)


if __name__ == "__main__":
    main()
