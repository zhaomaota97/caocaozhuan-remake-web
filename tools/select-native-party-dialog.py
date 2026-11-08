import argparse
import ctypes
import json
import time
from ctypes import wintypes


USER = ctypes.windll.user32
KERNEL = ctypes.windll.kernel32
KERNEL.OpenProcess.argtypes = [wintypes.DWORD, wintypes.BOOL, wintypes.DWORD]
KERNEL.OpenProcess.restype = wintypes.HANDLE
KERNEL.ReadProcessMemory.argtypes = [
    wintypes.HANDLE, ctypes.c_void_p, ctypes.c_void_p,
    ctypes.c_size_t, ctypes.POINTER(ctypes.c_size_t)
]
KERNEL.WriteProcessMemory.argtypes = [
    wintypes.HANDLE, ctypes.c_void_p, ctypes.c_void_p,
    ctypes.c_size_t, ctypes.POINTER(ctypes.c_size_t)
]
KERNEL.CloseHandle.argtypes = [wintypes.HANDLE]
CALLBACK = ctypes.WINFUNCTYPE(
    wintypes.BOOL, wintypes.HWND, wintypes.LPARAM
)
DESKTOP_CALLBACK = ctypes.WINFUNCTYPE(
    wintypes.BOOL, wintypes.LPWSTR, wintypes.LPARAM
)


def text_value(hwnd, kind):
    output = ctypes.create_unicode_buffer(256)
    getter = USER.GetWindowTextW if kind == "text" else USER.GetClassNameW
    getter(hwnd, output, 256)
    return output.value


def window_rect(hwnd):
    rect = wintypes.RECT()
    USER.GetWindowRect(hwnd, ctypes.byref(rect))
    return [rect.left, rect.top, rect.right, rect.bottom]


def read_memory(process_id, address, size):
    handle = KERNEL.OpenProcess(0x0038, False, process_id)
    if not handle:
        raise ctypes.WinError()
    output = ctypes.create_string_buffer(size)
    read = ctypes.c_size_t()
    try:
        if not KERNEL.ReadProcessMemory(
            handle, ctypes.c_void_p(address), output, size, ctypes.byref(read)
        ):
            raise ctypes.WinError()
        return output.raw[:read.value]
    finally:
        KERNEL.CloseHandle(handle)


def write_memory(process_id, address, data):
    handle = KERNEL.OpenProcess(0x0038, False, process_id)
    if not handle:
        raise ctypes.WinError()
    raw = bytes(data)
    output = ctypes.create_string_buffer(raw, len(raw))
    written = ctypes.c_size_t()
    try:
        if not KERNEL.WriteProcessMemory(
            handle, ctypes.c_void_p(address), output, len(raw),
            ctypes.byref(written)
        ):
            raise ctypes.WinError()
        return written.value
    finally:
        KERNEL.CloseHandle(handle)


def latest_port_desktop():
    station = USER.OpenWindowStationW("WinSta0", False, 0x37F)
    if not station:
        raise ctypes.WinError()
    names = []

    def collect(name, _):
        if name.startswith("CodexNativePort-"):
            names.append(name)
        return True

    USER.EnumDesktopsW(station, DESKTOP_CALLBACK(collect), 0)
    if not names:
        raise RuntimeError("No isolated native-port desktop is open")
    return max(names)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--process-id", type=int, required=True)
    parser.add_argument("--count", type=int, default=7)
    parser.add_argument("--game-base", type=lambda value: int(value, 0),
                        default=0x00400000)
    parser.add_argument("--no-confirm", action="store_true")
    args = parser.parse_args()

    desktop_name = latest_port_desktop()
    desktop = USER.OpenDesktopW(desktop_name, 0, False, 0x1FF)
    if not USER.SetThreadDesktop(desktop):
        raise ctypes.WinError()

    roots = []

    def find_root(hwnd, _):
        process_id = wintypes.DWORD()
        USER.GetWindowThreadProcessId(hwnd, ctypes.byref(process_id))
        if process_id.value == args.process_id:
            roots.append(int(hwnd))
        return True

    USER.EnumDesktopWindows(desktop, CALLBACK(find_root), 0)
    party_dialog = None
    selection_window = None
    confirm_window = None
    children = []

    def find_child(hwnd, _):
        nonlocal selection_window, confirm_window
        process_id = wintypes.DWORD()
        USER.GetWindowThreadProcessId(hwnd, ctypes.byref(process_id))
        if process_id.value != args.process_id:
            return True
        control_id = int(USER.GetDlgCtrlID(hwnd))
        class_name = text_value(hwnd, "class")
        visible = bool(USER.IsWindowVisible(hwnd))
        row = {
            "hwnd": int(hwnd),
            "id": control_id,
            "class": class_name,
            "visible": visible,
            "rect": window_rect(hwnd),
        }
        children.append(row)
        if class_name == "ButaiSlct" and visible:
            selection_window = row
        if control_id == 1 and class_name == "Button":
            confirm_window = row
        return True

    for root in roots:
        title = text_value(root, "text")
        class_name = text_value(root, "class")
        if "选择武将" not in title and class_name != "#32770":
            continue
        USER.EnumChildWindows(root, CALLBACK(find_child), 0)
        if selection_window is not None:
            party_dialog = {"hwnd": root, "title": title,
                            "class": class_name, "rect": window_rect(root)}
            break
    if selection_window is None:
        raise RuntimeError("Native party-selection dialog is not open")

    state_pointer = int.from_bytes(
        read_memory(args.process_id, args.game_base + 0xB5E84, 4), "little"
    )
    if state_pointer == 0:
        raise RuntimeError("Native party-selection state pointer is null")

    def selection_state():
        return read_memory(args.process_id, state_pointer, 0x214)

    state = selection_state()
    selected_count = int.from_bytes(state[0x108:0x10C], "little")
    clicks = []
    for position in range(30):
        if selected_count >= args.count:
            break
        candidate = state[0x0A + position]
        if candidate >= 30:
            continue
        selected = int.from_bytes(
            state[0x8C + candidate * 4:0x90 + candidate * 4], "little"
        )
        if selected:
            continue
        x = (position % 7) * 0x38 + 8 + 28
        y = (position // 7) * 0x48 + 8 + 32
        point = (y << 16) | (x & 0xFFFF)
        USER.SendMessageW(selection_window["hwnd"], 0x0200, 0, point)
        USER.SendMessageW(selection_window["hwnd"], 0x0201, 1, point)
        time.sleep(0.05)
        USER.SendMessageW(selection_window["hwnd"], 0x0202, 0, point)
        time.sleep(0.08)
        state = selection_state()
        selected_count = int.from_bytes(state[0x108:0x10C], "little")
        clicks.append({
            "position": position,
            "candidate": candidate,
            "x": x,
            "y": y,
            "selectedCount": selected_count,
        })

    confirmed = False
    if (not args.no_confirm and selected_count >= args.count
            and confirm_window and confirm_window["visible"]
            and USER.IsWindowEnabled(confirm_window["hwnd"])):
        USER.PostMessageW(confirm_window["hwnd"], 0x00F5, 0, 0)
        USER.PostMessageW(party_dialog["hwnd"], 0x0111, 1,
                          confirm_window["hwnd"])
        confirmed = True

    print(json.dumps({
        "desktop": desktop_name,
        "partyDialog": party_dialog,
        "selectionWindow": selection_window,
        "confirmWindow": confirm_window,
        "statePointer": hex(state_pointer),
        "targetCount": args.count,
        "selectedCount": selected_count,
        "clicks": clicks,
        "confirmed": confirmed,
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
