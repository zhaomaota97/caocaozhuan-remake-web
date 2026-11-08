'''Capture resource-166 native tab states after the native tab insert order.'''
from __future__ import annotations

import ctypes as c
from ctypes import wintypes as w
import json
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import time

from PIL import ImageGrab


ROOT = Path(__file__).resolve().parents[1]
DIALOG_CAPTURE = ROOT / 'tools' / 'capture-native-dialogs.py'
TEMPLATES = ROOT / 'data' / 'mappings' / 'native-ui-templates.json'
OUTPUT = ROOT / 'docs/reverse-engineering/native-live-ui-states-20261025'

TCM_GETITEMCOUNT = 0x1304
TCM_GETITEMA = 0x1305
TCM_INSERTITEMA = 0x1307
TCM_GETITEMRECT = 0x130A
TCM_SETCURSEL = 0x130C
TCIF_TEXT = 0x0001
RDW_INVALIDATE = 0x0001
RDW_ERASE = 0x0004
RDW_ALLCHILDREN = 0x0080
RDW_UPDATENOW = 0x0100


class TCITEMA(c.Structure):
    _fields_ = [
        ('mask', w.UINT), ('dwState', w.UINT), ('dwStateMask', w.UINT),
        ('pszText', w.LPSTR), ('cchTextMax', c.c_int),
        ('iImage', c.c_int), ('lParam', w.LPARAM),
    ]


def load_capture_module():
    spec = spec_from_file_location('capture_native_dialogs', DIALOG_CAPTURE)
    if spec is None or spec.loader is None:
        raise RuntimeError('Cannot load capture-native-dialogs.py')
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def bind(user):
    user.CreateDialogIndirectParamW.argtypes = [
        w.HINSTANCE, c.c_void_p, w.HWND, c.c_void_p, w.LPARAM,
    ]
    user.CreateDialogIndirectParamW.restype = w.HWND
    user.GetDlgItem.argtypes = [w.HWND, c.c_int]
    user.GetDlgItem.restype = w.HWND
    user.SendMessageW.argtypes = [w.HWND, w.UINT, w.WPARAM, w.LPARAM]
    user.SendMessageW.restype = c.c_ssize_t
    user.ClientToScreen.argtypes = [w.HWND, c.POINTER(w.POINT)]
    user.SetFocus.argtypes = [w.HWND]
    user.SetForegroundWindow.argtypes = [w.HWND]
    user.SetCursorPos.argtypes = [c.c_int, c.c_int]
    user.RedrawWindow.argtypes = [w.HWND, c.c_void_p, w.HANDLE, w.UINT]


def redraw(user, window: w.HWND) -> None:
    user.RedrawWindow(
        window, None, None,
        RDW_INVALIDATE | RDW_ERASE | RDW_ALLCHILDREN | RDW_UPDATENOW,
    )
    user.UpdateWindow(window)
    time.sleep(0.15)


def capture_screen_window(window: w.HWND, path: Path) -> None:
    ImageGrab.grab(window=window).save(path)


def native_gbk_bytes(text: str) -> bytes:
    '''Undo capture-layer UTF-8-as-GBK mojibake before sending native A data.'''
    try:
        repaired = text.encode('gbk').decode('utf-8')
    except UnicodeDecodeError:
        repaired = text
    return repaired.encode('gbk')


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    capture = load_capture_module()
    user = c.WinDLL('user32', use_last_error=True)
    gdi = c.WinDLL('gdi32', use_last_error=True)
    comctl = c.WinDLL('comctl32', use_last_error=True)
    bind(user)
    init = capture.INITCOMMONCONTROLSEX(
        c.sizeof(capture.INITCOMMONCONTROLSEX), 0xFFFF
    )
    comctl.InitCommonControlsEx(c.byref(init))

    templates = json.loads(TEMPLATES.read_text(encoding='utf-8'))
    dialog = next(row for row in templates['dialogs']
                  if row['resourceId'] == 166)
    resources = capture.load_dialog_resources()
    buffer = c.create_string_buffer(resources[166])
    window = user.CreateDialogIndirectParamW(
        None, buffer, None, c.cast(capture.dialog_proc, c.c_void_p), 0
    )
    if not window:
        raise c.WinError(c.get_last_error())
    try:
        user.ShowWindow(window, 5)
        user.SetForegroundWindow(window)
        user.UpdateWindow(window)
        tab = user.GetDlgItem(window, 1029)
        if not tab:
            raise RuntimeError('Resource 166 control 1029 is missing')
        control = next(row for row in dialog['controls'] if row['id'] == 1029)
        for item in control['nativeTabItems']:
            text = c.create_string_buffer(native_gbk_bytes(item['text']))
            native_item = TCITEMA()
            native_item.mask = TCIF_TEXT
            native_item.pszText = c.cast(text, w.LPSTR)
            native_item.cchTextMax = 64
            inserted = user.SendMessageW(
                tab, TCM_INSERTITEMA, item['index'],
                c.cast(c.byref(native_item), c.c_void_p).value,
            )
            if inserted != item['index']:
                raise RuntimeError(
                    f'Tab insert {item[index]} returned {inserted}'
                )
        count = user.SendMessageW(tab, TCM_GETITEMCOUNT, 0, 0)
        if count != len(control['nativeTabItems']):
            raise RuntimeError(f'Native tab count is {count}')
        inserted_text = []
        for index in range(count):
            text = c.create_string_buffer(64)
            read_item = TCITEMA()
            read_item.mask = TCIF_TEXT
            read_item.pszText = c.cast(text, w.LPSTR)
            read_item.cchTextMax = 64
            ok = user.SendMessageW(
                tab, TCM_GETITEMA, index,
                c.cast(c.byref(read_item), c.c_void_p).value,
            )
            inserted_text.append({
                'ok': bool(ok), 'text': text.value.decode('gbk'),
            })
        if any(not row['ok'] or not row['text'] for row in inserted_text):
            raise RuntimeError(f'Native tab text readback failed: {inserted_text}')

        manifest = {
            'source': 'Ekd5.exe', 'resourceId': 166, 'controlId': 1029,
            'tabItems': control['nativeTabItems'], 'insertedText': inserted_text,
            'captures': [],
        }
        rects: list[list[list[int]]] = []
        for selected in range(count):
            old = user.SendMessageW(tab, TCM_SETCURSEL, selected, 0)
            redraw(user, window)
            item_rects: list[list[int]] = []
            for index in range(count):
                rect = w.RECT()
                ok = user.SendMessageW(
                    tab, TCM_GETITEMRECT, index,
                    c.cast(c.byref(rect), c.c_void_p).value,
                )
                if not ok:
                    raise RuntimeError(f'TCM_GETITEMRECT failed for {index}')
                item_rects.append([
                    rect.left, rect.top, rect.right - rect.left,
                    rect.bottom - rect.top,
                ])
            rects.append(item_rects)
            path = OUTPUT / f'tab-166-selected-{selected}.png'
            tab_path = OUTPUT / f'tab-166-control-selected-{selected}.png'
            capture_screen_window(window, path)
            capture.capture_window(tab, tab_path)
            width, height = ImageGrab.grab(window=window).size
            manifest['captures'].append({
                'selected': selected, 'previous': old,
                'capture': path.name, 'width': width, 'height': height,
                'controlCapture': tab_path.name,
                'itemRects': item_rects,
            })

        # Hover an inactive item while item zero remains selected. This
        # distinguishes the selected page from the focused/hovered item.
        user.SendMessageW(tab, TCM_SETCURSEL, 0, 0)
        rect = w.RECT()
        user.SendMessageW(
            tab, TCM_GETITEMRECT, 1,
            c.cast(c.byref(rect), c.c_void_p).value,
        )
        point = w.POINT((rect.left + rect.right) // 2,
                        (rect.top + rect.bottom) // 2)
        user.ClientToScreen(tab, c.byref(point))
        user.SetCursorPos(point.x, point.y)
        user.SendMessageW(
            tab, 0x0200, 0, (point.y << 16) | (point.x & 0xffff)
        )
        user.SetFocus(tab)
        redraw(user, window)
        hover_path = OUTPUT / 'tab-166-selected-0-hover-1-focused.png'
        hover_control_path = (
            OUTPUT / 'tab-166-control-selected-0-hover-1-focused.png'
        )
        capture_screen_window(window, hover_path)
        capture.capture_window(tab, hover_control_path)
        manifest['captures'].append({
            'selected': 0, 'hover': 1, 'focused': True,
            'capture': hover_path.name,
            'controlCapture': hover_control_path.name,
        })
        manifest['selectionItemRects'] = rects
        (OUTPUT / 'tab-166-states.json').write_text(
            json.dumps(manifest, ensure_ascii=False, indent=2) + '\n',
            encoding='utf-8',
        )
    finally:
        user.DestroyWindow(window)
    print(f'Captured resource-166 tab states in {OUTPUT}')


if __name__ == '__main__':
    main()
