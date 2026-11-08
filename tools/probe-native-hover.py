"""Probe the original battle hover windows without injecting into the process."""
from __future__ import annotations

import ctypes
import json
import subprocess
import time
from ctypes import wintypes
from pathlib import Path
from PIL import ImageGrab


ROOT = Path(__file__).resolve().parents[1]
GAME = ROOT.parent / "sanguozhi" / "analysis" / "runtime-game"
USER = ctypes.windll.user32
KERNEL = ctypes.windll.kernel32
WNDENUMPROC = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
KERNEL.OpenProcess.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
KERNEL.OpenProcess.restype = wintypes.HANDLE
KERNEL.VirtualAllocEx.argtypes = [
    wintypes.HANDLE,
    ctypes.c_void_p,
    ctypes.c_size_t,
    wintypes.DWORD,
    wintypes.DWORD,
]
KERNEL.VirtualAllocEx.restype = ctypes.c_void_p
KERNEL.VirtualFreeEx.argtypes = [
    wintypes.HANDLE,
    ctypes.c_void_p,
    ctypes.c_size_t,
    wintypes.DWORD,
]
KERNEL.WriteProcessMemory.argtypes = [
    wintypes.HANDLE,
    ctypes.c_void_p,
    ctypes.c_void_p,
    ctypes.c_size_t,
    ctypes.POINTER(ctypes.c_size_t),
]
KERNEL.ReadProcessMemory.argtypes = [
    wintypes.HANDLE,
    ctypes.c_void_p,
    ctypes.c_void_p,
    ctypes.c_size_t,
    ctypes.POINTER(ctypes.c_size_t),
]
USER.SendMessageW.argtypes = [
    wintypes.HWND,
    wintypes.UINT,
    ctypes.c_size_t,
    ctypes.c_ssize_t,
]
USER.SendMessageW.restype = ctypes.c_ssize_t
USER.PostMessageW.argtypes = [
    wintypes.HWND,
    wintypes.UINT,
    ctypes.c_size_t,
    ctypes.c_ssize_t,
]
USER.PostMessageW.restype = wintypes.BOOL
USER.GetDlgItem.argtypes = [wintypes.HWND, ctypes.c_int]
USER.GetDlgItem.restype = wintypes.HWND
USER.GetWindowLongW.argtypes = [wintypes.HWND, ctypes.c_int]
USER.GetWindowLongW.restype = wintypes.LONG
USER.SetWindowPos.argtypes = [
    wintypes.HWND,
    wintypes.HWND,
    ctypes.c_int,
    ctypes.c_int,
    ctypes.c_int,
    ctypes.c_int,
    wintypes.UINT,
]

LVM_GETITEMCOUNT = 0x1004
LVM_GETITEMRECT = 0x100E
LVM_SETITEMSTATE = 0x102B
LVM_ENSUREVISIBLE = 0x1013
LVIF_STATE = 0x0008
LVIS_SELECTED = 0x0002
LVIS_FOCUSED = 0x0001
WS_VISIBLE = 0x10000000


def read_process(process: int, address: int, size: int) -> bytes:
    process_handle = KERNEL.OpenProcess(0x0010 | 0x0020 | 0x0008, False, process)
    if not process_handle:
        raise ctypes.WinError()
    buffer = ctypes.create_string_buffer(size)
    read = ctypes.c_size_t()
    try:
        if not KERNEL.ReadProcessMemory(
            process_handle,
            address,
            ctypes.addressof(buffer),
            size,
            ctypes.byref(read),
        ):
            raise ctypes.WinError()
        return buffer.raw[: read.value]
    finally:
        KERNEL.CloseHandle(process_handle)


def windows_for_pid(pid: int) -> list[dict]:
    result: list[dict] = []

    def visit(hwnd, _lparam):
        owner = wintypes.DWORD()
        USER.GetWindowThreadProcessId(hwnd, ctypes.byref(owner))
        if owner.value != pid:
            return True
        title = ctypes.create_unicode_buffer(256)
        cls = ctypes.create_unicode_buffer(128)
        rect = wintypes.RECT()
        USER.GetWindowTextW(hwnd, title, 256)
        USER.GetClassNameW(hwnd, cls, 128)
        USER.GetWindowRect(hwnd, ctypes.byref(rect))
        result.append(
            {
                "hwnd": int(hwnd),
                "title": title.value,
                "class_name": cls.value,
                "visible": bool(USER.IsWindowVisible(hwnd)),
                "rect": [rect.left, rect.top, rect.right, rect.bottom],
            }
        )
        return True

    USER.EnumWindows(WNDENUMPROC(visit), 0)
    return result


def children(hwnd: int) -> list[dict]:
    result: list[dict] = []

    def visit(child, _lparam):
        title = ctypes.create_unicode_buffer(256)
        cls = ctypes.create_unicode_buffer(128)
        rect = wintypes.RECT()
        USER.GetWindowTextW(child, title, 256)
        USER.GetClassNameW(child, cls, 128)
        USER.GetWindowRect(child, ctypes.byref(rect))
        result.append(
            {
                "hwnd": int(child),
                "id": int(USER.GetDlgCtrlID(child)),
                "title": title.value,
                "class_name": cls.value,
                "visible": bool(USER.IsWindowVisible(child)),
                "enabled": bool(USER.IsWindowEnabled(child)),
                "rect": [rect.left, rect.top, rect.right, rect.bottom],
            }
        )
        return True

    USER.EnumChildWindows(hwnd, WNDENUMPROC(visit), 0)
    return result


def wait_for(factory, predicate, timeout=20):
    deadline = time.time() + timeout
    while time.time() < deadline:
        value = factory()
        if predicate(value):
            return value
        time.sleep(0.2)
    return factory()


def click_control(handle: int) -> None:
    USER.SendMessageW(handle, 0x00F5, 0, 0)


def list_item_count(handle: int) -> int:
    return int(USER.SendMessageW(handle, LVM_GETITEMCOUNT, 0, 0))


def select_list_row(process: int, handle: int, row: int) -> dict:
    process_handle = KERNEL.OpenProcess(0x0010 | 0x0020 | 0x0008, False, process)
    if not process_handle:
        raise ctypes.WinError()
    remote = KERNEL.VirtualAllocEx(process_handle, None, 0x1000, 0x3000, 0x04)
    if not remote:
        raise ctypes.WinError()
    try:
        item = ctypes.create_string_buffer(60)
        item[0:4] = LVIF_STATE.to_bytes(4, "little")
        item[4:8] = row.to_bytes(4, "little")
        item[12:16] = (LVIS_SELECTED | LVIS_FOCUSED).to_bytes(4, "little")
        item[16:20] = (LVIS_SELECTED | LVIS_FOCUSED).to_bytes(4, "little")
        written = ctypes.c_size_t()
        KERNEL.WriteProcessMemory(
            process_handle,
            remote,
            ctypes.addressof(item),
            len(item),
            ctypes.byref(written),
        )
        USER.SendMessageW(handle, 0x102B, row, int(remote))
    finally:
        KERNEL.VirtualFreeEx(process_handle, remote, 0, 0x8000)
        KERNEL.CloseHandle(process_handle)
    USER.SendMessageW(handle, 0x1013, row, 1)
    rect = ctypes.create_string_buffer(16)
    process_handle = KERNEL.OpenProcess(0x0010 | 0x0020 | 0x0008, False, process)
    remote = KERNEL.VirtualAllocEx(process_handle, None, 0x1000, 0x3000, 0x04)
    try:
        USER.SendMessageW(handle, LVM_GETITEMRECT, row, int(remote))
        read = ctypes.c_size_t()
        KERNEL.ReadProcessMemory(
            process_handle,
            remote,
            ctypes.addressof(rect),
            len(rect),
            ctypes.byref(read),
        )
    finally:
        KERNEL.VirtualFreeEx(process_handle, remote, 0, 0x8000)
        KERNEL.CloseHandle(process_handle)
    bounds = [int.from_bytes(rect[i : i + 4], "little", signed=True) for i in (0, 4, 8, 12)]
    x = (bounds[0] + bounds[2]) // 2
    y = (bounds[1] + bounds[3]) // 2
    point = (y << 16) | (x & 0xFFFF)
    for message, wparam in (
        (0x0201, 1),
        (0x0202, 0),
        (0x0201, 1),
        (0x0203, 1),
        (0x0202, 0),
    ):
        USER.PostMessageW(handle, message, wparam, point)
        time.sleep(0.08)
    return {"bounds": bounds, "point": [x, y]}


def notify_list_double_click(
    process: int, parent: int, list_view: int, control_id: int, row: int
) -> None:
    process_handle = KERNEL.OpenProcess(0x0010 | 0x0020 | 0x0008, False, process)
    if not process_handle:
        raise ctypes.WinError()
    remote = KERNEL.VirtualAllocEx(process_handle, None, 0x1000, 0x3000, 0x04)
    if not remote:
        raise ctypes.WinError()
    try:
        notify = ctypes.create_string_buffer(48)
        notify[0:4] = list_view.to_bytes(4, "little")
        notify[4:8] = control_id.to_bytes(4, "little")
        notify[8:12] = (-3).to_bytes(4, "little", signed=True)
        notify[12:16] = row.to_bytes(4, "little")
        written = ctypes.c_size_t()
        KERNEL.WriteProcessMemory(
            process_handle,
            remote,
            ctypes.addressof(notify),
            len(notify),
            ctypes.byref(written),
        )
        USER.SendMessageW(parent, 0x004E, control_id, int(remote))
    finally:
        KERNEL.VirtualFreeEx(process_handle, remote, 0, 0x8000)
        KERNEL.CloseHandle(process_handle)


def send_battle_hover(hwnd: int, x: int, y: int) -> None:
    point = (y << 16) | (x & 0xFFFF)
    USER.SendMessageW(hwnd, 0x200, 0, point)


def send_battle_click(hwnd: int, x: int, y: int, right: bool = False) -> None:
    point = (y << 16) | (x & 0xFFFF)
    if right:
        messages = ((0x0204, 2), (0x0205, 0))
    else:
        messages = ((0x0201, 1), (0x0202, 0))
    for message, wparam in messages:
        USER.SendMessageW(hwnd, message, wparam, point)
        time.sleep(0.08)


def park_window(hwnd: int) -> None:
    USER.SetWindowPos(
        hwnd,
        0,
        -3000,
        -3000,
        0,
        0,
        0x0001 | 0x0002 | 0x0004,
    )
    USER.ShowWindow(hwnd, 5)


def main() -> None:
    process = subprocess.Popen(
        [str(GAME / "Ekd5.exe")],
        cwd=GAME,
    )
    report: dict = {"pid": process.pid, "steps": []}
    try:
        main_window = wait_for(
            lambda: sorted(
                [
                    window
                    for window in windows_for_pid(process.pid)
                    if not window["title"].upper().endswith(".AVI")
                    and window["rect"][2] - window["rect"][0] >= 150
                ],
                key=lambda window: (
                    window["rect"][2] - window["rect"][0]
                )
                * (window["rect"][3] - window["rect"][1]),
                reverse=True,
            ),
            lambda rows: bool(rows),
        ).pop()
        load_button = None
        for _ in range(100):
            current_windows = sorted(
                [
                    window
                    for window in windows_for_pid(process.pid)
                    if not window["title"].upper().endswith(".AVI")
                ],
                key=lambda window: (
                    window["rect"][2] - window["rect"][0]
                )
                * (window["rect"][3] - window["rect"][1]),
                reverse=True,
            )
            for window in current_windows:
                direct = int(USER.GetDlgItem(window["hwnd"], 1028) or 0)
                if direct:
                    main_window = window
                    load_button = {
                        "hwnd": direct,
                        "id": 1028,
                        "class_name": "Button",
                    }
                    break
            if load_button:
                break
            if current_windows:
                target_window = current_windows[0]
                target = target_window["hwnd"]
                for key in (0x0D, 0x20):
                    USER.PostMessageW(target, 0x100, key, 0)
                    USER.PostMessageW(target, 0x101, key, 0)
                left, top, right, bottom = target_window["rect"]
                point = (
                    ((top + bottom) // 2 << 16)
                    | (((left + right) // 2) & 0xFFFF)
                )
                USER.PostMessageW(target, 0x201, 1, point)
                USER.PostMessageW(target, 0x202, 0, point)
            time.sleep(0.2)
        if load_button is None:
            raise RuntimeError("load button not found")
        park_window(main_window["hwnd"])
        click_control(load_button["hwnd"])
        report["steps"].append({"load_button": load_button})

        save_dialog = wait_for(
            lambda: [
                window
                for window in windows_for_pid(process.pid)
                if window["class_name"] == "#32770"
                and window["title"] in {"\u8bfb\u53d6\u8fdb\u5ea6", "\u8bfb\u53d6"}
            ],
            lambda rows: bool(rows),
        ).pop()
        park_window(save_dialog["hwnd"])
        list_view = wait_for(
            lambda: [
                control
                for control in children(save_dialog["hwnd"])
                if control["class_name"] == "SysListView32"
                and control["id"] == 1487
            ],
            lambda rows: bool(rows),
        ).pop()
        item_count = list_item_count(list_view["hwnd"])
        selected = (
            select_list_row(
                process.pid,
                list_view["hwnd"],
                0,
            )
            if item_count > 0
            else None
        )
        report["steps"].append(
            {
                "save_dialog": save_dialog,
                "dialog_controls": children(save_dialog["hwnd"]),
                "list_view": list_view,
                "item_count": item_count,
                "selection": selected,
            }
        )
        notify_list_double_click(
            process.pid,
            save_dialog["hwnd"],
            list_view["hwnd"],
            list_view["id"],
            0,
        )
        USER.SendMessageW(list_view["hwnd"], 0x0007, list_view["hwnd"], 0)
        USER.PostMessageW(list_view["hwnd"], 0x0100, 0x0D, 0)
        USER.PostMessageW(list_view["hwnd"], 0x0101, 0x0D, 0)

        confirm = wait_for(
            lambda: [
                window
                for window in windows_for_pid(process.pid)
                if window["class_name"] == "#32770"
                and window["title"] == "\u8bfb\u53d6"
            ],
            lambda rows: bool(rows),
        )
        if confirm:
            dialog = confirm[-1]
            yes_button = next(
                (
                    control
                    for control in children(dialog["hwnd"])
                    if control["id"] == 6 and control["class_name"] == "Button"
                ),
                None,
            )
            if yes_button:
                click_control(yes_button["hwnd"])
            report["steps"].append({"confirm": dialog, "yes": yes_button})

        battle = wait_for(
            lambda: [
                window
                for window in windows_for_pid(process.pid)
                if any(
                    control["class_name"] == "HexMapName"
                    for control in children(window["hwnd"])
                )
            ],
            lambda rows: bool(rows),
            timeout=30,
        )
        if battle:
            window = battle[-1]
            for attempt in range(600):
                actor_snapshot = read_process(
                    process.pid, 0x004B2C50, 0x73 * 0x24
                )
                if any(
                    actor_snapshot[index * 0x24 + 0x0C] == 2
                    and int.from_bytes(
                        actor_snapshot[index * 0x24 + 0x10:
                                      index * 0x24 + 0x14],
                        "little",
                    ) > 0
                    for index in range(0x73)
                ):
                    break
                if attempt % 20 == 0:
                    USER.PostMessageW(window["hwnd"], 0x0100, 0x0D, 0)
                    USER.PostMessageW(window["hwnd"], 0x0101, 0x0D, 0)
                time.sleep(0.1)
            park_window(window["hwnd"])
            time.sleep(0.5)
            rect = wintypes.RECT()
            USER.GetClientRect(window["hwnd"], ctypes.byref(rect))
            hover_samples = []
            for y in range(56, rect.bottom, 24):
                for x in range(8, rect.right, 24):
                    send_battle_hover(window["hwnd"], x, y)
                    time.sleep(0.01)
                    name_put = int(USER.GetDlgItem(window["hwnd"], 0x434) or 0)
                    if (
                        not name_put
                        or not (USER.GetWindowLongW(name_put, -16) & WS_VISIBLE)
                    ):
                        continue
                    name_rect = wintypes.RECT()
                    USER.GetWindowRect(name_put, ctypes.byref(name_rect))
                    point = wintypes.POINT(x, y)
                    USER.ClientToScreen(window["hwnd"], ctypes.byref(point))
                    hover_samples.append(
                        {
                            "client": [x, y],
                            "screen": [point.x, point.y],
                            "name_put": [
                                name_rect.left,
                                name_rect.top,
                                name_rect.right,
                                name_rect.bottom,
                            ],
                        }
                    )
                    if len(hover_samples) >= 8:
                        break
                if len(hover_samples) >= 8:
                    break
            runtime = read_process(process.pid, 0x00497000, 0x2000)
            mouse_x = int.from_bytes(runtime[0xFB0 - 0x0000 + 0x18:0xFB0 + 0x1A], "little")
            mouse_y = int.from_bytes(runtime[0xFB0 + 0x1C:0xFB0 + 0x1E], "little")
            selected_actor = int.from_bytes(runtime[0x1078:0x107A], "little")
            label_pointer = int.from_bytes(runtime[0xA108:0xA10C], "little")
            actor_objects = []
            actor_bytes = read_process(process.pid, 0x004B2C50, 0x73 * 0x24)
            actor_diagnostics = []
            for index in range(0x73):
                record = actor_bytes[index * 0x24 : (index + 1) * 0x24]
                unit_id = int.from_bytes(record[0:2], "little")
                hp = int.from_bytes(record[0x10:0x14], "little")
                if unit_id not in (0, 0xFFFF) or hp:
                    actor_diagnostics.append(
                        {
                            "index": index,
                            "unit_id": unit_id,
                            "status_class": record[0x0C],
                            "cell": [record[0x06], record[0x07]],
                            "hp": hp,
                            "flags": record[0x0D],
                            "side_byte": record[0x05],
                        }
                    )
            view = read_process(process.pid, 0x004B4250, 0x54)
            camera_x = int.from_bytes(view[0x04:0x08], "little")
            camera_y = int.from_bytes(view[0x08:0x0C], "little")
            for index in range(0x73):
                record = actor_bytes[index * 0x24 : (index + 1) * 0x24]
                status = record[0x0C]
                hp = int.from_bytes(record[0x10:0x14], "little")
                if status != 2 or not hp:
                    continue
                actor_objects.append(
                    {
                        "index": index,
                        "status": status,
                        "cell_x": record[0x06],
                        "cell_y": record[0x07],
                        "word08": int.from_bytes(record[0x08:0x0A], "little"),
                        "screen_x": record[0x06] * 0x30 - camera_x + 0x18,
                        "screen_y": 0x38 + record[0x07] * 0x30 - camera_y + 0x18,
                        "type": record[0x05],
                    }
                )
            report["steps"].append(
                {
                    "battle": window,
                    "client_rect": [
                        rect.left,
                        rect.top,
                        rect.right,
                        rect.bottom,
                    ],
                    "hover_samples": hover_samples,
                    "runtime": {
                        "mouse": [mouse_x, mouse_y],
                        "selected_actor": selected_actor,
                        "label_pointer": label_pointer,
                        "actor_objects": actor_objects,
                        "actor_diagnostics": actor_diagnostics,
                    },
                    "controls": children(window["hwnd"]),
                }
            )
            selected_actor = next(
                (
                    actor
                    for actor in actor_objects
                if actor["type"] < 0x23
                    and actor["screen_x"] != 0xFFFF
                    and actor["screen_y"] != 0xFFFF
                ),
                None,
            )
            if selected_actor is not None:
                click_x = selected_actor["screen_x"]
                click_y = selected_actor["screen_y"]
                before_windows = {
                    row["hwnd"] for row in windows_for_pid(process.pid)
                }
                send_battle_click(window["hwnd"], click_x, click_y)
                time.sleep(0.5)
                send_battle_click(window["hwnd"], click_x, click_y)
                time.sleep(0.7)
                after_left = windows_for_pid(process.pid)
                try:
                    ImageGrab.grab(window=window["hwnd"]).save(
                        ROOT / "test-results/native-action-menu.png"
                    )
                except OSError as exc:
                    report["action_menu_capture_error"] = str(exc)
                send_battle_click(window["hwnd"], click_x, click_y, right=True)
                time.sleep(0.8)
                after_right = windows_for_pid(process.pid)
                report["steps"].append(
                    {
                        "action_menu_probe": {
                            "click": [click_x, click_y],
                            "selected_actor": selected_actor,
                            "new_after_left": [
                                row for row in after_left
                                if row["hwnd"] not in before_windows
                            ],
                            "windows_after_left": after_left,
                            "new_after_right": [
                                row for row in after_right
                                if row["hwnd"] not in before_windows
                            ],
                            "windows_after_right": after_right,
                            "right_dialog_controls": [
                                {
                                    "window": row,
                                    "controls": children(row["hwnd"]),
                                }
                                for row in after_right
                                if row["class_name"] == "#32770"
                                and row["visible"]
                            ],
                        }
                    }
                )
    finally:
        KERNEL.TerminateProcess(process._handle, 0)
        output = ROOT / "test-results" / "native-hover-probe.json"
        output.parent.mkdir(exist_ok=True)
        output.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
        print(output)


if __name__ == "__main__":
    main()
