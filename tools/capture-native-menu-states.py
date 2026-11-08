"""Capture live native APPMENU hover and pressed states on Win32."""
from __future__ import annotations

import ctypes as c
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
from ctypes import wintypes as w
import time


ROOT = Path(__file__).resolve().parents[1]
MEASURE = ROOT / "tools" / "measure-native-menu.py"
OUTPUT = ROOT / "docs/reverse-engineering/native-live-ui-states-20261025"

spec = spec_from_file_location("measure_native_menu", MEASURE)
if spec is None or spec.loader is None:
    raise RuntimeError("Cannot load measure-native-menu.py")
measure = module_from_spec(spec)
spec.loader.exec_module(measure)


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    user, gdi, kernel = measure.bind()
    module = kernel.LoadLibraryExW(str(measure.EXE), None, 0x2)
    if not module:
        raise c.WinError(c.get_last_error())
    menu = user.LoadMenuW(module, "APPMENU")
    if not menu:
        raise c.WinError(c.get_last_error())
    window = user.CreateWindowExW(
        0, "STATIC", "native-appmenu-states", 0x00CF0000,
        20, 20, 640, 440, None, menu, None, None,
    )
    if not window:
        raise c.WinError(c.get_last_error())
    try:
        user.ShowWindow(window, 5)
        user.UpdateWindow(window)
        user.SetMenu(window, menu)
        user.DrawMenuBar(window)
        time.sleep(0.2)
        roots = [
            measure.item_info(user, menu, index, window)
            for index in range(user.GetMenuItemCount(menu))
        ]
        for root_index, root in enumerate(roots):
            left, top, width, height = root["rect"]
            measure.capture_rect(
                user, gdi,
                measure.RECT(left, top, left + width, top + height),
                OUTPUT / f"appmenu-root-{root_index}-normal.png",
            )
        timer_type = c.WINFUNCTYPE(
            None, w.HWND, w.UINT, c.c_size_t, w.DWORD
        )
        for root_index, root in enumerate(roots):
            popup = user.GetSubMenu(menu, root_index)
            if not popup:
                continue
            item_count = user.GetMenuItemCount(popup)
            phase = {"value": 0}
            captured = []

            @timer_type
            def on_timer(
                _window, _message, _timer, _time,
                popup=popup, item_count=item_count,
                root=root, root_index=root_index,
                phase=phase, captured=captured,
            ):
                if phase["value"] == 0:
                    captured.clear()
                    for item_index in range(item_count):
                        rect = measure.RECT()
                        if user.GetMenuItemRect(
                            window, popup, item_index, c.byref(rect)
                        ):
                            captured.append({
                                "index": item_index,
                                "rect": (rect.left, rect.top,
                                         rect.right, rect.bottom),
                            })
                    if captured:
                        left, top, right, bottom = captured[0]["rect"]
                        user.SetCursorPos((left + right) // 2,
                                          (top + bottom) // 2)
                    phase["value"] = 1
                    return

                item_rects = [
                    row["rect"] for row in captured if row["rect"]
                ]
                root_rect = root["rect"]
                if item_rects:
                    left = min([root_rect[0]] + [r[0] for r in item_rects])
                    top = min([root_rect[1]] + [r[1] for r in item_rects])
                    right = max([root_rect[0] + root_rect[2]]
                                + [r[2] for r in item_rects])
                    bottom = max([root_rect[1] + root_rect[3]]
                                 + [r[3] for r in item_rects])
                    target = OUTPUT / f"appmenu-{root_index}-{phase['value']}.png"
                    measure.capture_rect(
                        user, gdi,
                        measure.RECT(left, top, right, bottom), target,
                    )
                left, top, width, height = root_rect
                measure.capture_rect(
                    user, gdi,
                    measure.RECT(left, top, left + width, top + height),
                    OUTPUT / f"appmenu-root-{root_index}-focused.png",
                )
                if phase["value"] == 1:
                    user.mouse_event(2, 0, 0, 0, 0)
                    phase["value"] = 2
                    return
                user.SetCursorPos(10, 10)
                user.mouse_event(4, 0, 0, 0, 0)
                user.EndMenu()

            timer = user.SetTimer(window, 100 + root_index, 120, on_timer)
            user.TrackPopupMenu(
                popup, 0x0180, 40 + root_index * 120, 60,
                0, window, None,
            )
            user.KillTimer(window, timer)
    finally:
        user.DestroyWindow(window)
        user.DestroyMenu(menu)
        kernel.FreeLibrary(module)
    print(f"Captured APPMENU states in {OUTPUT}")


if __name__ == "__main__":
    main()
