"""Capture resource-325 owner-drawn tab text without showing a window."""
from __future__ import annotations

import ctypes as c
from ctypes import wintypes as w
from importlib.util import module_from_spec,spec_from_file_location
import json
from pathlib import Path
import struct
import time

import frida


ROOT = Path(__file__).resolve().parents[1]
EXE = ROOT.parent / 'sanguozhi' / 'analysis' / 'runtime-game' / 'Ekd5.exe'
OUTPUT = (
    ROOT / 'docs' / 'reverse-engineering' /
    'native-live-ui-states-20261025'
)


def load_module(name:str,path:Path):
    spec=spec_from_file_location(name,path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f'Cannot load {path.name}')
    module=module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


SCRIPT = r"""
const b=Process.mainModule.base;
const exportByName=name=>Process.getModuleByName('user32.dll')
  .getExportByName(name);
const createDialog=new NativeFunction(exportByName('CreateDialogParamA'),
  'pointer',['pointer','pointer','pointer','pointer','pointer'],'stdcall');
const defWindowProc=new NativeFunction(exportByName('DefWindowProcA'),'pointer',
  ['pointer','uint','pointer','pointer'],'stdcall');
const drawTab=new NativeFunction(b.add(0x71fde),'void',
  ['pointer','int','pointer'],'mscdecl');
const setWindowLong=new NativeFunction(exportByName('SetWindowLongW'),'pointer',
  ['pointer','int','pointer'],'stdcall');
const callWindowProc=new NativeFunction(exportByName('CallWindowProcW'),'pointer',
  ['pointer','pointer','uint','pointer','pointer'],'stdcall');
const postMessage=new NativeFunction(exportByName('PostMessageW'),'uint',
  ['pointer','uint','pointer','pointer'],'stdcall');
const getDlgItem=new NativeFunction(exportByName('GetDlgItem'),'pointer',
  ['pointer','int'],'stdcall');
const getLastError=new NativeFunction(Process.getModuleByName('kernel32.dll')
  .getExportByName('GetLastError'),'uint',[],'stdcall');
try{
  const denyShow=new NativeCallback(()=>0,'int',['pointer','int'],'stdcall');
  Interceptor.replace(exportByName('ShowWindow'),denyShow);
  const denyForeground=new NativeCallback(()=>0,'int',['pointer'],'stdcall');
  Interceptor.replace(exportByName('SetForegroundWindow'),denyForeground);
  Interceptor.replace(exportByName('BringWindowToTop'),denyForeground);
  Interceptor.flush();
}catch(e){send({event:'background-hook-error',error:String(e)});}
const dialogProc=new NativeCallback((window,message,wparam,lparam)=>{
  if(message===0x0110)return ptr(1);
  if(message===0x002b&&!lparam.isNull()&&lparam.readU32()===0x65){
    send({event:'tab-drawitem',item:lparam.add(8).readU32()});
    drawTab(lparam,1,ptr(0));
    return ptr(1);
  }
  return defWindowProc(window,message,wparam,lparam);
},'pointer',['pointer','uint','pointer','pointer'],'stdcall');
let mainWindow=ptr(0),oldWindowProc=ptr(0),dialog=ptr(0),result=null;
const subclassProc=new NativeCallback((window,message,wparam,lparam)=>{
  if(message===0x8104){
    if(dialog.isNull())try{
      dialog=createDialog(b,ptr(325),ptr(0),dialogProc,ptr(0));
      const control=getDlgItem(dialog,1029);
      result={handle:dialog.toString(),control:control.toString(),
        error:getLastError()};
    }catch(e){result={error:String(e),stack:e.stack};}
    send({event:'tab-owner-draw-created',result});
    return ptr(0);
  }
  return callWindowProc(oldWindowProc,window,message,wparam,lparam);
},'pointer',['pointer','uint','pointer','pointer'],'stdcall');
rpc.exports={
  installCreator:handle=>{
    mainWindow=ptr(handle);
    oldWindowProc=setWindowLong(mainWindow,-4,subclassProc);
    return {window:mainWindow.toString(),oldWindowProc:oldWindowProc.toString()};
  },
  create:()=>{postMessage(mainWindow,0x8104,ptr(0),ptr(0));return true;},
  result:()=>result
};
"""


def main() -> None:
    OUTPUT.mkdir(parents=True,exist_ok=True)
    capture=load_module(
        'capture_action_menu',
        ROOT / 'tools' / 'capture-native-action-menu-template.py'
    )
    user=c.WinDLL('user32',use_last_error=True)
    user.SetWindowPos.argtypes=[
        w.HWND,w.HWND,c.c_int,c.c_int,c.c_int,c.c_int,w.UINT
    ]
    user.SetWindowPos.restype=w.BOOL
    user.ShowWindow.argtypes=[w.HWND,c.c_int]
    user.ShowWindow.restype=w.BOOL
    user.RedrawWindow.argtypes=[w.HWND,c.c_void_p,w.HWND,w.UINT]
    user.RedrawWindow.restype=w.BOOL
    user.UpdateWindow.argtypes=[w.HWND]
    user.UpdateWindow.restype=w.BOOL
    user.GetWindowThreadProcessId.argtypes=[w.HWND,c.POINTER(w.DWORD)]
    user.GetWindowRect.argtypes=[w.HWND,c.POINTER(w.RECT)]
    user.GetDlgItem.argtypes=[w.HWND,c.c_int]
    user.GetDlgItem.restype=w.HWND
    user.SendMessageW.argtypes=[w.HWND,w.UINT,w.WPARAM,w.LPARAM]
    user.SendMessageW.restype=c.c_ssize_t
    user.DestroyWindow.argtypes=[w.HWND]
    user.DestroyWindow.restype=w.BOOL
    kernel32=c.WinDLL('kernel32',use_last_error=True)
    kernel32.OpenProcess.argtypes=[w.DWORD,w.BOOL,w.DWORD]
    kernel32.OpenProcess.restype=w.HANDLE
    kernel32.VirtualAllocEx.argtypes=[
        w.HANDLE,c.c_void_p,c.c_size_t,w.DWORD,w.DWORD
    ]
    kernel32.VirtualAllocEx.restype=c.c_void_p
    kernel32.WriteProcessMemory.argtypes=[
        w.HANDLE,c.c_void_p,c.c_void_p,c.c_size_t,c.POINTER(c.c_size_t)
    ]
    kernel32.ReadProcessMemory.argtypes=[
        w.HANDLE,c.c_void_p,c.c_void_p,c.c_size_t,c.POINTER(c.c_size_t)
    ]
    kernel32.VirtualFreeEx.argtypes=[w.HANDLE,c.c_void_p,c.c_size_t,w.DWORD]
    device=frida.get_local_device()
    pid=device.spawn([str(EXE)],cwd=str(EXE.parent))
    session=device.attach(pid)
    messages=[]
    dialog=0
    process=0
    remote=0
    try:
        script=session.create_script(SCRIPT)
        script.on('message',lambda message,_data:messages.append(message))
        script.load()
        device.resume(pid)
        time.sleep(2)
        windows=[]
        window_proc=c.WINFUNCTYPE(w.BOOL,w.HWND,w.LPARAM)
        def collect_window(window,_param):
            owner=w.DWORD()
            user.GetWindowThreadProcessId(window,c.byref(owner))
            if owner.value==pid:
                windows.append(window)
                user.ShowWindow(window,0)
            return True
        user.EnumWindows(window_proc(collect_window),0)
        if not windows:
            raise RuntimeError(f'Native process {pid} has no top-level window')
        script.exports_sync.install_creator(str(max(windows)))
        script.exports_sync.create()
        created=None
        deadline=time.time()+10
        while time.time()<deadline and created is None:
            created=script.exports_sync.result()
            if created is None:time.sleep(0.05)
        if not created or not created.get('handle') or created.get('error'):
            raise RuntimeError(f'Resource-325 creation failed: {created}')
        dialog=int(created['handle'],16)
        control=user.GetDlgItem(dialog,1029)
        if not control:
            raise RuntimeError('Resource-325 control 1029 is missing')
        process=kernel32.OpenProcess(0x1F0FFF,False,pid)
        if not process:
            raise c.WinError(c.get_last_error())
        remote=kernel32.VirtualAllocEx(process,None,0x1000,0x3000,0x04)
        if not remote:
            raise c.WinError(c.get_last_error())
        labels=('武器一览'.encode('gbk'),'道具一览'.encode('gbk'))
        struct_address=remote
        read_buffer=remote+0x300
        user.SendMessageW(control,0x1309,0,0)
        inserted=[]
        for index,label in enumerate(labels):
            text_address=remote+0x100+index*0x40
            written=c.c_size_t()
            if not kernel32.WriteProcessMemory(
                process,c.c_void_p(text_address),label,len(label)+1,
                c.byref(written)
            ):
                raise c.WinError(c.get_last_error())
            item=struct.pack(
                '<IIIIiiI',1,0,0,text_address,64,-1,0
            )
            if not kernel32.WriteProcessMemory(
                process,c.c_void_p(struct_address),item,len(item),
                c.byref(written)
            ):
                raise c.WinError(c.get_last_error())
            inserted.append(user.SendMessageW(
                control,0x1307,index,struct_address
            ))
        item=struct.pack('<IIIIiiI',1,0,0,read_buffer,64,-1,0)
        written=c.c_size_t()
        kernel32.WriteProcessMemory(
            process,c.c_void_p(struct_address),item,len(item),
            c.byref(written)
        )
        readbacks=[]
        for index in range(2):
            ok=user.SendMessageW(control,0x1305,index,struct_address)
            raw=c.create_string_buffer(64)
            kernel32.ReadProcessMemory(
                process,c.c_void_p(read_buffer),raw,64,c.byref(written)
            )
            readbacks.append({'ok':ok,'raw':raw.raw[:16].hex()})
        user.SendMessageW(control,0x130C,0,0)
        item_rects=[]
        rect_address=remote+0x200
        for index in range(2):
            ok=user.SendMessageW(control,0x130A,index,rect_address)
            raw_rect=c.create_string_buffer(16)
            kernel32.ReadProcessMemory(
                process,c.c_void_p(rect_address),raw_rect,16,
                c.byref(written)
            )
            left,top,right,bottom=struct.unpack('<iiii',raw_rect.raw)
            item_rects.append({
                'ok':ok,'rect':[left,top,right-left,bottom-top]
            })
        if not user.SetWindowPos(dialog,0,-30000,-30000,0,0,0x55):
            raise c.WinError(c.get_last_error())
        user.ShowWindow(dialog,4)
        dialog_rect=w.RECT()
        control_rect=w.RECT()
        user.GetWindowRect(dialog,c.byref(dialog_rect))
        user.GetWindowRect(control,c.byref(control_rect))
        control_origin=[
            control_rect.left-dialog_rect.left,
            control_rect.top-dialog_rect.top
        ]
        states=[]
        for selected in range(2):
            previous=user.SendMessageW(control,0x130C,selected,0)
            user.RedrawWindow(dialog,None,None,0x185)
            user.UpdateWindow(dialog)
            time.sleep(0.25)
            path=OUTPUT / f'tab-325-owner-draw-selected-{selected}.png'
            capture.capture_window(dialog,path)
            states.append({
                'selected':selected,'previous':previous,
                'capture':path.relative_to(ROOT).as_posix()
            })
        user.ShowWindow(dialog,0)
        manifest={
            'source':'Ekd5.exe','resourceId':325,'controlId':1029,
            'labels':['武器一览','道具一览'],'created':created,
            'remoteItemReadbacks':readbacks,'remoteInserted':inserted,
            'itemRects':item_rects,'controlOrigin':control_origin,
            'background':True,'offscreenPosition':[-30000,-30000],
            'states':states,'messages':messages,
            'evidence':[
                'docs/native-main/pseudocode/00471fde.c',
                'docs/native-main/pseudocode/00472000.c'
            ]
        }
        (OUTPUT / 'tab-325-owner-draw-states.json').write_text(
            json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',
            encoding='utf-8'
        )
    finally:
        if dialog:
            user.ShowWindow(dialog,0)
            user.DestroyWindow(dialog)
        if remote:
            kernel32.VirtualFreeEx(process,c.c_void_p(remote),0,0x8000)
        if process:
            kernel32.CloseHandle(process)
        try:
            session.detach()
        finally:
            device.kill(pid)
    print(f'Captured resource-325 owner-draw tab text in {OUTPUT}')


if __name__=='__main__':
    main()
