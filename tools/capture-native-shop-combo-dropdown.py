"""Capture the resource-327 ComboBox drop-down list off-screen."""
from __future__ import annotations

import argparse
import ctypes as c
from ctypes import wintypes as w
from importlib.util import module_from_spec,spec_from_file_location
import json
from pathlib import Path
import time


ROOT=Path(__file__).resolve().parents[1]
OUTPUT=(
    ROOT / 'docs' / 'reverse-engineering' /
    'native-live-ui-states-20261025' / 'shop-combo'
)
RESOURCE=327
CONTROL=1098
CB_ADDSTRING=0x0143
CB_GETCOUNT=0x0146
CB_GETCURSEL=0x0147
CB_SHOWDROPDOWN=0x014F


class COMBOBOXINFO(c.Structure):
    _fields_=[
        ('cbSize',w.DWORD),('rcItem',w.RECT),('rcButton',w.RECT),
        ('stateButton',w.DWORD),('hwndCombo',w.HWND),('hwndItem',w.HWND),
        ('hwndList',w.HWND)
    ]


def load_module(name:str,path:Path):
    spec=spec_from_file_location(name,path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f'Cannot load {path.name}')
    module=module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def main() -> None:
    global RESOURCE
    parser=argparse.ArgumentParser()
    parser.add_argument('--resource',type=int,choices=(327,328),default=327)
    args=parser.parse_args()
    RESOURCE=args.resource
    OUTPUT.mkdir(parents=True,exist_ok=True)
    capture=load_module('capture_native_dialogs',ROOT/'tools'/'capture-native-dialogs.py')
    user=c.WinDLL('user32',use_last_error=True)
    user.CreateDialogIndirectParamW.argtypes=[
        w.HINSTANCE,c.c_void_p,w.HWND,capture.DIALOG_PROC,w.LPARAM
    ]
    user.CreateDialogIndirectParamW.restype=w.HWND
    user.GetDlgItem.argtypes=[w.HWND,c.c_int]
    user.GetDlgItem.restype=w.HWND
    user.SendMessageW.argtypes=[w.HWND,w.UINT,w.WPARAM,w.LPARAM]
    user.SendMessageW.restype=c.c_ssize_t
    user.GetComboBoxInfo.argtypes=[w.HWND,c.POINTER(COMBOBOXINFO)]
    user.GetComboBoxInfo.restype=w.BOOL
    user.ShowWindow.argtypes=[w.HWND,c.c_int]
    user.SetWindowPos.argtypes=[
        w.HWND,w.HWND,c.c_int,c.c_int,c.c_int,c.c_int,w.UINT
    ]
    user.UpdateWindow.argtypes=[w.HWND]
    user.EnableWindow.argtypes=[w.HWND,w.BOOL]
    user.EnableWindow.restype=w.BOOL
    user.DestroyWindow.argtypes=[w.HWND]
    resources=capture.load_dialog_resources()
    buffer=c.create_string_buffer(resources[RESOURCE])
    dialog=user.CreateDialogIndirectParamW(None,buffer,None,capture.dialog_proc,0)
    if not dialog:
        raise c.WinError(c.get_last_error())
    list_window=0
    try:
        user.SetWindowPos(dialog,0,-30000,-30000,0,0,0x55)
        user.ShowWindow(dialog,4)
        combo=user.GetDlgItem(dialog,CONTROL)
        if not combo:raise RuntimeError('ComboBox control 1098 is missing')
        for index,label in enumerate(('Role A','Role B','Role C','Role D')):
            text=c.create_string_buffer(label.encode('gbk'))
            result=user.SendMessageW(
                combo,CB_ADDSTRING,0,c.cast(text,c.c_void_p).value
            )
            if result<0:raise RuntimeError(f'CB_ADDSTRING failed: {result}')
        user.SendMessageW(combo,0x0153,0xffffffff,14)
        user.SendMessageW(combo,0x014E,0,0)
        user.UpdateWindow(combo)
        capture.capture_window(
            combo,OUTPUT/f'resource-{RESOURCE}-combo-enabled.png'
        )
        user.EnableWindow(combo,False)
        user.UpdateWindow(combo)
        capture.capture_window(
            combo,OUTPUT/f'resource-{RESOURCE}-combo-disabled.png'
        )
        user.EnableWindow(combo,True)
        user.UpdateWindow(combo)
        info=COMBOBOXINFO();info.cbSize=c.sizeof(COMBOBOXINFO)
        if not user.GetComboBoxInfo(combo,c.byref(info)):
            raise c.WinError(c.get_last_error())
        list_window=info.hwndList
        user.SendMessageW(combo,CB_SHOWDROPDOWN,1,0)
        user.UpdateWindow(dialog)
        if list_window:user.UpdateWindow(list_window)
        time.sleep(0.3)
        capture.capture_window(
            dialog,OUTPUT/f'resource-{RESOURCE}-combo-open.png'
        )
        list_size=None
        if list_window:
            list_size=list(capture.capture_window(
                list_window,OUTPUT/f'resource-{RESOURCE}-combo-list.png'
            ))
        manifest={
            'source':'native resource-327 owner-draw ComboBox',
            'resourceId':RESOURCE,'controlId':CONTROL,
            'background':True,'offscreenPosition':[-30000,-30000],
            'combo':combo,'listWindow':list_window,
            'enabledCapture':f'resource-{RESOURCE}-combo-enabled.png',
            'disabledCapture':f'resource-{RESOURCE}-combo-disabled.png',
            'listSize':list_size,
            'count':user.SendMessageW(combo,CB_GETCOUNT,0,0),
            'selected':user.SendMessageW(combo,CB_GETCURSEL,0,0),
            'rcItem':[info.rcItem.left,info.rcItem.top,
                info.rcItem.right-info.rcItem.left,
                info.rcItem.bottom-info.rcItem.top],
            'rcButton':[info.rcButton.left,info.rcButton.top,
                info.rcButton.right-info.rcButton.left,
                info.rcButton.bottom-info.rcButton.top]
        }
        manifest_name='manifest.json' if RESOURCE==327 else f'manifest-{RESOURCE}.json'
        (OUTPUT/manifest_name).write_text(
            json.dumps(manifest,indent=2)+'\n',encoding='utf-8'
        )
    finally:
        user.DestroyWindow(dialog)
    print(f'Captured native shop ComboBox dropdown in {OUTPUT}')


if __name__=='__main__':
    main()
