"""Capture active and inactive native dialog captions."""
from __future__ import annotations

import ctypes as c
from ctypes import wintypes as w
from importlib.util import module_from_spec,spec_from_file_location
import json
from pathlib import Path
import time
from PIL import ImageGrab



ROOT=Path(__file__).resolve().parents[1]
OUTPUT=(
    ROOT / 'docs' / 'reverse-engineering' /
    'native-live-ui-states-20261025' / 'modal-nonclient'
)
RESOURCE=166
WM_NCACTIVATE=0x0086
RDW_INVALIDATE=0x0001
RDW_UPDATENOW=0x0100
RDW_FRAME=0x0400


def load_module(name:str,path:Path):
    spec=spec_from_file_location(name,path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f'Cannot load {path.name}')
    module=module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def main() -> None:
    OUTPUT.mkdir(parents=True,exist_ok=True)
    capture=load_module('capture_native_dialogs',ROOT/'tools'/'capture-native-dialogs.py')
    user=c.WinDLL('user32',use_last_error=True)
    user.CreateDesktopW.argtypes=[
        w.LPCWSTR,w.LPCWSTR,c.c_void_p,w.DWORD,w.DWORD,c.c_void_p
    ]
    user.CreateDesktopW.restype=w.HANDLE
    user.SetThreadDesktop.argtypes=[w.HANDLE]
    user.SetThreadDesktop.restype=w.BOOL
    user.CloseDesktop.argtypes=[w.HANDLE]
    user.CloseDesktop.restype=w.BOOL
    user.SetForegroundWindow.argtypes=[w.HWND]
    user.BringWindowToTop.argtypes=[w.HWND]
    user.SetActiveWindow.argtypes=[w.HWND]
    user.SetFocus.argtypes=[w.HWND]
    user.SetCursorPos.argtypes=[c.c_int,c.c_int]
    user.mouse_event.argtypes=[
        w.DWORD,w.DWORD,w.DWORD,w.DWORD,c.c_size_t
    ]
    user.CreateDialogIndirectParamW.argtypes=[
        w.HINSTANCE,c.c_void_p,w.HWND,capture.DIALOG_PROC,w.LPARAM
    ]
    user.CreateDialogIndirectParamW.restype=w.HWND
    user.ShowWindow.argtypes=[w.HWND,c.c_int]
    user.SetWindowPos.argtypes=[
        w.HWND,w.HWND,c.c_int,c.c_int,c.c_int,c.c_int,w.UINT
    ]
    user.SendMessageW.argtypes=[w.HWND,w.UINT,w.WPARAM,w.LPARAM]
    user.SendMessageW.restype=c.c_ssize_t
    user.PostMessageW.argtypes=[w.HWND,w.UINT,w.WPARAM,w.LPARAM]
    user.PostMessageW.restype=w.BOOL
    user.GetWindowRect.argtypes=[w.HWND,c.POINTER(w.RECT)]
    user.RedrawWindow.argtypes=[w.HWND,c.c_void_p,w.HANDLE,w.UINT]
    user.UpdateWindow.argtypes=[w.HWND]
    user.DestroyWindow.argtypes=[w.HWND]
    desktop_name=f'CodexModalCapture-{time.time_ns()}'
    desktop=user.CreateDesktopW(desktop_name,None,None,0,0x10000000,None)
    if not desktop or not user.SetThreadDesktop(desktop):
        raise RuntimeError('Unable to create isolated modal-capture desktop')
    resources=capture.load_dialog_resources()
    templates=json.loads(
        (ROOT/'data'/'mappings'/'native-ui-templates.json').read_text(
            encoding='utf-8'
        )
    )
    states=[]
    for dialog in templates['dialogs']:
        origin=dialog.get('nativeClientOriginPixels')
        if not origin or origin[1]<12:
            continue
        key=(
            dialog['resourceId'] if dialog['resourceId'] is not None
            else dialog['resourceName']
        )
        buffer=c.create_string_buffer(resources[key])
        window=user.CreateDialogIndirectParamW(
            None,buffer,None,capture.dialog_proc,0
        )
        if not window:
            states.append({'resourceId':dialog['resourceId'],
                'error':c.get_last_error()})
            continue
        try:
            user.SetWindowPos(window,0,-30000,-30000,0,0,0x55)
            user.ShowWindow(window,4)
            label=(
                str(dialog['resourceId'])
                if dialog['resourceId'] is not None
                else dialog['resourceName']
            )
            for state,active in (('active',1),('inactive',0)):
                user.SendMessageW(window,WM_NCACTIVATE,active,0)
                user.RedrawWindow(
                    window,None,None,
                    RDW_INVALIDATE|RDW_FRAME|RDW_UPDATENOW
                )
                user.UpdateWindow(window)
                time.sleep(0.12)
                path=OUTPUT/f'resource-{label}-{state}.png'
                width,height=capture.capture_window(window,path)
                states.append({
                    'resourceId':dialog['resourceId'],
                    'resourceName':dialog['resourceName'],
                    'title':dialog['title'],'state':state,
                    'width':width,'height':height,
                    'captionHeight':origin[1],
                    'capture':path.relative_to(ROOT).as_posix()
                })
            if dialog['resourceId']==RESOURCE:
                user.SetWindowPos(window,0,100,100,0,0,0x15)
                user.ShowWindow(window,5)
                user.BringWindowToTop(window)
                user.SetForegroundWindow(window)
                user.SetActiveWindow(window)
                user.SetFocus(window)
                time.sleep(0.2)
                rect=w.RECT();user.GetWindowRect(window,c.byref(rect))
                close_x=rect.right-15
                close_y=rect.top+max(1,origin[1]//2)
                user.SetCursorPos(close_x,close_y)
                user.mouse_event(2,0,0,0,0)
                time.sleep(0.3)
                path=OUTPUT/f'resource-{label}-close-pressed.png'
                width,height=capture.capture_window(window,path)
                screen_path=OUTPUT/f'resource-{label}-close-pressed-screen.png'
                ImageGrab.grab(window=window).save(screen_path)
                user.SetCursorPos(rect.left-20,rect.top-20)
                user.mouse_event(4,0,0,0,0)
                states.append({
                    'resourceId':dialog['resourceId'],
                    'resourceName':dialog['resourceName'],
                    'title':dialog['title'],'state':'close-pressed',
                    'width':width,'height':height,
                    'captionHeight':origin[1],
                    'capture':path.relative_to(ROOT).as_posix(),
                    'screenCapture':screen_path.relative_to(ROOT).as_posix()
                })
        finally:
            user.DestroyWindow(window)
    (OUTPUT/'manifest.json').write_text(json.dumps({
        'source':'native Win32 dialog non-client rendering',
        'background':True,'isolatedDesktop':True,
        'offscreenPosition':[-30000,-30000],
        'closePressedPosition':[100,100],
        'closePressedResourceId':RESOURCE,
        'capturedFramedDialogs':len({
            row.get('resourceId') or row.get('resourceName')
            for row in states if 'capture' in row
        }),'states':states
    },ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(f'Captured modal non-client states in {OUTPUT}')


if __name__=='__main__':
    main()
