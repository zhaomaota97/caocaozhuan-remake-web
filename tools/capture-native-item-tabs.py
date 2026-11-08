'''Capture resource-325 item-overview tab geometry from native controls.'''
from __future__ import annotations

import ctypes as c
from ctypes import wintypes as w
from importlib.util import module_from_spec, spec_from_file_location
import json
from pathlib import Path

from PIL import ImageGrab


ROOT = Path(__file__).resolve().parents[1]
TAB_TOOL = ROOT / 'tools' / 'capture-native-tab-states.py'
OUTPUT = ROOT / 'docs/reverse-engineering/native-live-ui-states-20261025'
RESOURCE = 325
CONTROL = 1029
LABELS = ('\u6b66\u5668\u4e00\u89c8', '\u9053\u5177\u4e00\u89c8')


def load_module(name: str, path: Path):
    spec = spec_from_file_location(name, path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f'Cannot load {path.name}')
    module = module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    tab_capture = load_module('capture_native_tab_states', TAB_TOOL)
    capture = tab_capture.load_capture_module()
    user = c.WinDLL('user32', use_last_error=True)
    comctl = c.WinDLL('comctl32', use_last_error=True)
    tab_capture.bind(user)
    init = capture.INITCOMMONCONTROLSEX(
        c.sizeof(capture.INITCOMMONCONTROLSEX), 0xFFFF
    )
    comctl.InitCommonControlsEx(c.byref(init))
    resources = capture.load_dialog_resources()
    buffer = c.create_string_buffer(resources[RESOURCE])
    window = user.CreateDialogIndirectParamW(
        None, buffer, None, c.cast(capture.dialog_proc, c.c_void_p), 0
    )
    if not window:
        raise c.WinError(c.get_last_error())
    try:
        user.ShowWindow(window, 5)
        user.SetForegroundWindow(window)
        user.UpdateWindow(window)
        tab = user.GetDlgItem(window, CONTROL)
        if not tab:
            raise RuntimeError('Resource 325 control 1029 is missing')
        for index, label in enumerate(LABELS):
            text = c.create_string_buffer(tab_capture.native_gbk_bytes(label))
            item = tab_capture.TCITEMA()
            item.mask = tab_capture.TCIF_TEXT
            item.pszText = c.cast(text, w.LPSTR)
            item.cchTextMax = 64
            inserted = user.SendMessageW(
                tab, tab_capture.TCM_INSERTITEMA, index,
                c.cast(c.byref(item), c.c_void_p).value,
            )
            if inserted != index:
                raise RuntimeError(f'Tab insert {index} returned {inserted}')
        count = user.SendMessageW(tab, tab_capture.TCM_GETITEMCOUNT, 0, 0)
        if count != len(LABELS):
            raise RuntimeError(f'Native item-tab count is {count}')
        manifest = {
            'source': 'Ekd5.exe', 'resourceId': RESOURCE,
            'controlId': CONTROL, 'labels': list(LABELS), 'captures': [],
        }
        rects = []
        for selected in range(count):
            old = user.SendMessageW(tab, tab_capture.TCM_SETCURSEL, selected, 0)
            tab_capture.redraw(user, window)
            item_rects = []
            for index in range(count):
                rect = w.RECT()
                ok = user.SendMessageW(
                    tab, tab_capture.TCM_GETITEMRECT, index,
                    c.cast(c.byref(rect), c.c_void_p).value,
                )
                if not ok:
                    raise RuntimeError(f'TCM_GETITEMRECT failed for {index}')
                item_rects.append([
                    rect.left, rect.top, rect.right - rect.left,
                    rect.bottom - rect.top,
                ])
            rects.append(item_rects)
            path = OUTPUT / f'tab-325-selected-{selected}.png'
            control_path = OUTPUT / f'tab-325-control-selected-{selected}.png'
            tab_capture.capture_screen_window(window, path)
            capture.capture_window(tab, control_path)
            manifest['captures'].append({
                'selected': selected, 'previous': old,
                'capture': path.name, 'controlCapture': control_path.name,
                'size': ImageGrab.grab(window=window).size,
                'itemRects': item_rects,
            })
        manifest['selectionItemRects'] = rects
        (OUTPUT / 'tab-325-states.json').write_text(
            json.dumps(manifest, ensure_ascii=False, indent=2) + '\n',
            encoding='utf-8',
        )
    finally:
        user.DestroyWindow(window)
    print(f'Captured resource-325 tab states in {OUTPUT}')


if __name__ == '__main__':
    main()
