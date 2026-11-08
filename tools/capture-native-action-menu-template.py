"""Capture resource-279 button states through the native game process."""
from __future__ import annotations

import ctypes as c
from ctypes import wintypes as w
import json
from pathlib import Path
import time

import frida
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
EXE = ROOT.parent / "sanguozhi" / "analysis" / "runtime-game" / "Ekd5.exe"
OUTPUT = ROOT / "docs" / "reverse-engineering" / \
    "native-live-ui-states-20261025" / "action-menu-template"


class BITMAPINFOHEADER(c.Structure):
    _fields_ = [
        ("biSize", w.DWORD), ("biWidth", w.LONG), ("biHeight", w.LONG),
        ("biPlanes", w.WORD), ("biBitCount", w.WORD),
        ("biCompression", w.DWORD), ("biSizeImage", w.DWORD),
        ("biXPelsPerMeter", w.LONG), ("biYPelsPerMeter", w.LONG),
        ("biClrUsed", w.DWORD), ("biClrImportant", w.DWORD),
    ]


user32 = c.WinDLL("user32", use_last_error=True)
gdi32 = c.WinDLL("gdi32", use_last_error=True)
user32.GetWindowRect.argtypes = [w.HWND, c.POINTER(w.RECT)]
user32.PrintWindow.argtypes = [w.HWND, w.HDC, w.UINT]
user32.GetDC.argtypes = [w.HWND]
user32.GetDC.restype = w.HDC
user32.ReleaseDC.argtypes = [w.HWND, w.HDC]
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


def capture_window(window: int,path,crop=None) -> None:
    rect=w.RECT()
    if not user32.GetWindowRect(window,c.byref(rect)):
        raise c.WinError(c.get_last_error())
    width=rect.right-rect.left
    height=rect.bottom-rect.top
    screen=user32.GetDC(None)
    memory=gdi32.CreateCompatibleDC(screen)
    bitmap=gdi32.CreateCompatibleBitmap(screen,width,height)
    previous=gdi32.SelectObject(memory,bitmap)
    try:
        if not user32.PrintWindow(window,memory,2):
            raise c.WinError(c.get_last_error())
        info=BITMAPINFOHEADER()
        info.biSize=c.sizeof(BITMAPINFOHEADER)
        info.biWidth=width
        info.biHeight=-height
        info.biPlanes=1
        info.biBitCount=32
        info.biCompression=0
        pixels=(c.c_ubyte*(width*height*4))()
        if gdi32.GetDIBits(
            memory,bitmap,0,height,pixels,c.byref(info),0
        )!=height:
            raise c.WinError(c.get_last_error())
        image=Image.frombuffer(
            "RGBA",(width,height),pixels,"raw","BGRA",0,1
        ).copy()
        if crop:image=image.crop(crop)
        image.save(path)
    finally:
        gdi32.SelectObject(memory,previous)
        gdi32.DeleteObject(bitmap)
        gdi32.DeleteDC(memory)
        user32.ReleaseDC(None,screen)
SCRIPT = r"""
const b=Process.mainModule.base;
const exportByName=name=>Process.getModuleByName('user32.dll')
  .getExportByName(name);
const createDialog=new NativeFunction(exportByName('CreateDialogParamA'),
  'pointer',['pointer','pointer','pointer','pointer','pointer'],'stdcall');
const defWindowProc=new NativeFunction(exportByName('DefWindowProcA'),'pointer',
  ['pointer','uint','pointer','pointer'],'stdcall');
const drawAction=new NativeFunction(b.add(0x5bd05),'void',
  ['pointer','pointer'],'mscdecl');
const gdi=Process.getModuleByName('gdi32.dll');
const createBitmap=new NativeFunction(
  gdi.getExportByName('CreateBitmap'),'pointer',
  ['int','int','uint','uint','pointer'],'stdcall');
const getBitmapBits=new NativeFunction(
  gdi.getExportByName('GetBitmapBits'),'long',
  ['pointer','long','pointer'],'stdcall');
const createSolidBrush=new NativeFunction(
  gdi.getExportByName('CreateSolidBrush'),'pointer',['uint'],'stdcall');
const initializeActionIcons=new NativeFunction(b.add(0xb701),'void',[],'mscdecl');
const setWindowLong=new NativeFunction(exportByName('SetWindowLongW'),'pointer',
  ['pointer','int','pointer'],'stdcall');
const callWindowProc=new NativeFunction(exportByName('CallWindowProcW'),'pointer',
  ['pointer','pointer','uint','pointer','pointer'],'stdcall');
const postMessage=new NativeFunction(exportByName('PostMessageW'),'uint',
  ['pointer','uint','pointer','pointer'],'stdcall');
const sendMessageA=new NativeFunction(exportByName('SendMessageA'),'pointer',
  ['pointer','uint','pointer','pointer'],'stdcall');
const setFocus=new NativeFunction(exportByName('SetFocus'),'pointer',
  ['pointer'],'stdcall');
const getFocus=new NativeFunction(exportByName('GetFocus'),'pointer',[],
  'stdcall');
const enableWindow=new NativeFunction(exportByName('EnableWindow'),'int',
  ['pointer','int'],'stdcall');
const getTextFaceA=new NativeFunction(Process.getModuleByName('gdi32.dll')
  .getExportByName('GetTextFaceA'),'int',['pointer','int','pointer'],'stdcall');
const getTextMetricsA=new NativeFunction(Process.getModuleByName('gdi32.dll')
  .getExportByName('GetTextMetricsA'),'bool',['pointer','pointer'],'stdcall');
const getTextExtent=new NativeFunction(Process.getModuleByName('gdi32.dll')
  .getExportByName('GetTextExtentPoint32A'),'bool',
  ['pointer','pointer','int','pointer'],'stdcall');
const getObjectA=new NativeFunction(Process.getModuleByName('gdi32.dll')
  .getExportByName('GetObjectA'),'int',
  ['pointer','int','pointer'],'stdcall');
const createCompatibleDC=new NativeFunction(Process.getModuleByName('gdi32.dll')
  .getExportByName('CreateCompatibleDC'),'pointer',['pointer'],'stdcall');
const selectObject=new NativeFunction(Process.getModuleByName('gdi32.dll')
  .getExportByName('SelectObject'),'pointer',['pointer','pointer'],'stdcall');
const deleteObject=new NativeFunction(Process.getModuleByName('gdi32.dll')
  .getExportByName('DeleteObject'),'int',['pointer'],'stdcall');
const deleteDC=new NativeFunction(Process.getModuleByName('gdi32.dll')
  .getExportByName('DeleteDC'),'int',['pointer'],'stdcall');
const getDC=new NativeFunction(exportByName('GetDC'),'pointer',['pointer'],
  'stdcall');
const getDlgItem=new NativeFunction(exportByName('GetDlgItem'),'pointer',
  ['pointer','int'],'stdcall');
const getClientRect=new NativeFunction(exportByName('GetClientRect'),'int',
  ['pointer','pointer'],'stdcall');
const fillRect=new NativeFunction(exportByName('FillRect'),'int',
  ['pointer','pointer','pointer'],'stdcall');
const getWindowLongA=new NativeFunction(exportByName('GetWindowLongA'),'int',
  ['pointer','int'],'stdcall');
const releaseDC=new NativeFunction(exportByName('ReleaseDC'),'int',
  ['pointer','pointer'],'stdcall');
const drawIconEx=new NativeFunction(exportByName('DrawIconEx'),'int',
  ['pointer','int','int','pointer','int','int','uint','pointer','pointer',
   'uint'],'stdcall');
const imageListCount=new NativeFunction(Process.getModuleByName('comctl32.dll')
  .getExportByName('ImageList_GetImageCount'),'int',['pointer'],'stdcall');
const imageListGetIcon=new NativeFunction(Process.getModuleByName('comctl32.dll')
  .getExportByName('ImageList_GetIcon'),'pointer',
  ['pointer','int','uint'],'stdcall');
const imageListSize=new NativeFunction(b.add(0xb7eb),'void',
  ['pointer','pointer','pointer'],'thiscall');
const getLastError=new NativeFunction(Process.getModuleByName('kernel32.dll')
  .getExportByName('GetLastError'),'uint',[],'stdcall');
const skipMedia=new NativeCallback(()=>1,'uint',
  ['pointer','pointer','uint','int','int','int','pointer','int'],'thiscall');
Interceptor.replace(b.add(0x1f4bd),skipMedia);Interceptor.flush();
let actionDialog=ptr(0);
try{
  Interceptor.attach(exportByName('ShowWindow'),{onEnter(args){
    if(actionDialog.isNull()||!args[0].equals(actionDialog))args[1]=ptr(0);
  }});
  const denyForeground=new NativeCallback(()=>0,'int',['pointer'],'stdcall');
  Interceptor.replace(exportByName('SetForegroundWindow'),denyForeground);
  Interceptor.replace(exportByName('BringWindowToTop'),denyForeground);
  Interceptor.flush();
}catch(e){send({event:'background-hook-error',error:String(e)});}
let createRequested=false,creatingActionMenu=false;
let tabDialog=ptr(0),tabControl=ptr(0);
const dialogProc=new NativeCallback((window,message,wparam,lparam)=>{
  if(message===0x0110)return ptr(1);
  try{
    if(message===0x002b&&!lparam.isNull()){
      drawAction(lparam.add(24).readPointer(),lparam.add(20).readPointer());
      return ptr(1);
    }
  }catch(e){send({event:'draw-error',error:String(e)});}
  return defWindowProc(window,message,wparam,lparam);
},'pointer',['pointer','uint','pointer','pointer'],'stdcall');
let mainWindow=ptr(0),oldWindowProc=ptr(0);
let retainedIcons=[];
const subclassProc=new NativeCallback((window,message,wparam,lparam)=>{
  if(message===0x8101){
    createActionMenuOnMainThread();
    return ptr(0);
  }
  if(message===0x8102){
    probeTabKeyboardOnMainThread();
    return ptr(0);
  }
  if(message===0x8103){
    captureButtonPaintOnMainThread();
    return ptr(0);
  }
  return callWindowProc(oldWindowProc,window,message,wparam,lparam);
},'pointer',['pointer','uint','pointer','pointer'],'stdcall');
function createActionMenuOnMainThread(){
  if(!createRequested||creatingActionMenu||!actionDialog.isNull())return;
  creatingActionMenu=true;
  try{
    initializeActionIcons();
    actionDialog=createDialog(b,ptr(279),ptr(0),dialogProc,ptr(0));
    send({event:'action-menu-created',handle:actionDialog.toString(),
      error:getLastError()});
  }finally{creatingActionMenu=false;}
}
let buttonPaintResults=null,buttonPaintComplete=false;
function captureButtonPaintOnMainThread(){
  if(buttonPaintComplete||actionDialog.isNull())return;
  try{
    buttonPaintResults=[];
    for(const id of [0x507,0x508,0x509,0x50b]){
      const button=getDlgItem(actionDialog,id);
      const rect=Memory.alloc(16);getClientRect(button,rect);
      const width=Math.max(83,rect.readS32(8));
      const height=Math.max(21,rect.readS32(12));
      const memory=createCompatibleDC(ptr(0));
      const bitmap=createBitmap(width,height,1,32,ptr(0));
      if(bitmap.isNull())throw new Error(
        `CreateBitmap failed memory=${memory} bitmap=${bitmap} error=${getLastError()}`);
      const previous=selectObject(memory,bitmap);
      const fill=Memory.alloc(16);fill.writeS32(0,0);fill.writeS32(4,0);
      fill.writeS32(8,width);fill.writeS32(12,height);
      const brush=createSolidBrush(0x00f0f0f0);
      fillRect(memory,fill,brush);deleteObject(brush);
      drawAction(memory,button);
      const bits=Memory.alloc(width*height*4);
      getBitmapBits(bitmap,width*height*4,bits);
      const pixels=[];
      for(let y=0;y<height;y++)for(let x=0;x<width;x++)pixels.push(
        bits.add((y*width+x)*4).readU32()&0xffffff);
      selectObject(memory,previous);deleteObject(bitmap);deleteDC(memory);
      buttonPaintResults.push({id,button:button.toString(),
        style:(getWindowLongA(button,-16)>>>0),width,height,pixels});
    }
  }catch(e){buttonPaintResults={error:String(e),stack:e.stack};}
  buttonPaintComplete=true;
  send({event:'button-direct-paint',result:buttonPaintResults});
}
let tabKeyboardResult=null;
function probeTabKeyboardOnMainThread(){
  if(!tabKeyboardResult)try{
    tabDialog=createDialog(b,ptr(166),ptr(0),dialogProc,ptr(0));
    tabControl=getDlgItem(tabDialog,1029);
    const labelBytes=[[0xc4,0xdc,0xc1,0xa6],[0xd7,0xb0,0xb1,0xb8],
      [0xb2,0xdf,0xc2,0xd4],[0xce,0xe4,0xbd,0xab,0xc1,0xd0,0xb4,0xab],
      [0xb2,0xbf,0xb6,0xd3,0xcc,0xd8,0xd0,0xd4]];
    const labelPointers=[],inserted=[];
    for(let index=0;index<5;index++){
      const bytes=labelBytes[index],text=Memory.alloc(bytes.length+1);
      text.writeByteArray([...bytes,0]);labelPointers.push({text,len:bytes.length});
      const item=Memory.alloc(28);item.writeByteArray(Array(28).fill(0));
      item.writeU32(0,1);item.add(12).writePointer(text);
      item.writeS32(16,bytes.length);item.writeS32(20,-1);
      inserted.push(sendMessageA(tabControl,0x1307,ptr(index),item).toInt32());
    }
    const hfont=sendMessageA(tabControl,0x31,ptr(0),ptr(0));
    const screen=getDC(ptr(0));const memory=createCompatibleDC(screen);
    const previousFont=selectObject(memory,hfont);
    const face=Memory.alloc(128);getTextFaceA(memory,128,face);
    const metricsPtr=Memory.alloc(60);getTextMetricsA(memory,metricsPtr);
    const logFont=Memory.alloc(92);logFont.writeByteArray(Array(92).fill(0));
    getObjectA(hfont,92,logFont);
    const extents=labelPointers.map(label=>{const size=Memory.alloc(8);
      getTextExtent(memory,label.text,label.len,size);
      return [size.readS32(0),size.readS32(4)];});
    selectObject(memory,previousFont);deleteDC(memory);releaseDC(ptr(0),screen);
    const selected=()=>sendMessageA(tabControl,0x130B,ptr(0),ptr(0)).toInt32();
    const choose=index=>sendMessageA(tabControl,0x130C,ptr(index),ptr(0));
    const key=vk=>{sendMessageA(tabControl,0x100,ptr(vk),ptr(0));
      sendMessageA(tabControl,0x101,ptr(vk),ptr(0));return selected();};
    setFocus(tabControl);
    const focusMatches=getFocus().equals(tabControl);
    const tests={};
    const cases={left:0x25,up:0x26,right:0x27,down:0x28,home:0x24,end:0x23};
    for(const name in cases){
      choose(2);tests[name]=key(cases[name]);
    }
    choose(0);tests.leftWrap=key(0x25);
    choose(4);tests.rightWrap=key(0x27);
    const readState=index=>{const info=Memory.alloc(28);
      info.writeByteArray(Array(28).fill(0));
      info.writeU32(0,8);info.writeU32(8,4);
      const ok=sendMessageA(tabControl,0x1305,ptr(index),info).toInt32();
      return {ok,state:info.readU32(4)};
    };
    const stateBeforeDisable=readState(2);
    const disable=Memory.alloc(28);disable.writeByteArray(Array(28).fill(0));
    disable.writeU32(0,8);disable.writeU32(4,4);disable.writeU32(8,4);
    const disableResult=sendMessageA(tabControl,0x1306,ptr(2),
      disable).toInt32();
    const stateAfterDisable=readState(2);
    choose(1);tests.rightSkipsDisabled=key(0x27);
    choose(3);tests.leftSkipsDisabled=key(0x25);
    enableWindow(tabControl,0);choose(1);
    tests.rightWhenControlDisabled=key(0x27);
    enableWindow(tabControl,1);
    const rects=[];
    for(let index=0;index<5;index++){
      const rect=Memory.alloc(16);rect.writeByteArray(Array(16).fill(0));
      const ok=sendMessageA(tabControl,0x130A,ptr(index),rect).toInt32();
      rects.push({ok,rect:[rect.readS32(0),rect.readS32(4),
        rect.readS32(8),rect.readS32(12)]});
    }
    tabKeyboardResult={inserted,count:sendMessageA(
      tabControl,0x1304,ptr(0),ptr(0)).toInt32(),focusMatches,
      font:{handle:hfont.toString(),face:face.readAnsiString(),
        metrics:Array.from({length:15},(_,i)=>metricsPtr.add(i*4).readS32()),
        logFont:{height:logFont.readS32(0),width:logFont.readS32(4),
          weight:logFont.readS32(16),charset:logFont.add(23).readU8(),
          face:logFont.add(28).readAnsiString()},extents},
      stateBeforeDisable,disableResult,stateAfterDisable,tests,rects};
  }catch(e){tabKeyboardResult={error:String(e),stack:e.stack};}
  send({event:'tab-keyboard-probe',result:tabKeyboardResult});
}
Interceptor.attach(b.add(0x7eac4),{onEnter(){
  createActionMenuOnMainThread();
}});
rpc.exports={moduleBase:()=>b.toString(),createActionMenu:()=>{
  createRequested=true;return true;
},installCreator:handle=>{
  mainWindow=ptr(handle);createRequested=true;
  oldWindowProc=setWindowLong(mainWindow,-4,subclassProc);
  postMessage(mainWindow,0x8101,ptr(0),ptr(0));
  return {window:mainWindow.toString(),oldWindowProc:oldWindowProc.toString()};
},probeTabKeyboard:()=>{postMessage(mainWindow,0x8102,ptr(0),ptr(0));
  return true;},tabKeyboard:()=>tabKeyboardResult,
probeButtonPaint:()=>{buttonPaintResults=null;buttonPaintComplete=false;
  postMessage(mainWindow,0x8103,ptr(0),ptr(0));
  return true;},buttonPaint:()=>({complete:buttonPaintComplete,
    result:buttonPaintResults}),
actionHandle:()=>({handle:actionDialog.toString(),
  error:getLastError(),imageList:b.add(0x92e1c).readPointer().toString(),
  imageCount:imageListCount(b.add(0x92e1c).readPointer())}),
iconHandles:()=>{const list=b.add(0x92e1c).readPointer();
  retainedIcons=Array.from({length:4},(_,index)=>imageListGetIcon(list,index,0));
  return retainedIcons.map(icon=>icon.toString());},
drawDiagnosticIcons:()=>{const button=getDlgItem(actionDialog,2);
  const hdc=getDC(button);
  const results=[];for(let index=0;index<retainedIcons.length;index++)results.push(drawIconEx(hdc,
    8+index*18,2,retainedIcons[index],16,16,0,ptr(0),ptr(0),3));
  releaseDC(button,hdc);return results;}};
"""


def main() -> None:
    OUTPUT.mkdir(parents=True, exist_ok=True)
    user = c.WinDLL("user32", use_last_error=True)
    user.SetWindowPos.argtypes = [
        w.HWND,w.HWND,c.c_int,c.c_int,c.c_int,c.c_int,w.UINT
    ]
    user.IsWindowVisible.argtypes = [w.HWND]
    user.IsWindowVisible.restype = w.BOOL
    user.GetWindowThreadProcessId.argtypes = [w.HWND,
                                               c.POINTER(w.DWORD)]
    user.GetWindowTextW.argtypes = [w.HWND, w.LPWSTR, c.c_int]
    user.GetClassNameW.argtypes = [w.HWND, w.LPWSTR, c.c_int]
    user.GetWindowRect.argtypes = [w.HWND, c.POINTER(w.RECT)]
    user.GetDlgItem.argtypes = [w.HWND, c.c_int]
    user.GetDlgItem.restype = w.HWND
    user.SendMessageW.argtypes = [w.HWND, w.UINT, w.WPARAM, w.LPARAM]
    user.SendMessageW.restype = c.c_ssize_t
    window_proc = c.WINFUNCTYPE(w.BOOL, w.HWND, w.LPARAM)
    device = frida.get_local_device()
    pid = device.spawn([str(EXE)], cwd=str(EXE.parent))
    session = device.attach(pid)
    messages: list[dict] = []
    hwnd = None
    try:
        script = session.create_script(SCRIPT)
        def on_message(message: dict, _data: bytes | None) -> None:
            messages.append(message)
            payload=message.get("payload",{})
            if payload.get("event")=="button-direct-paint":
                result=payload.get("result")
                summary=(
                    [{"id":row["id"],"size":[row["width"],row["height"]]}
                     for row in result]
                    if isinstance(result,list) else result
                )
                print({"event":"button-direct-paint","result":summary},flush=True)
            else:
                print(message, flush=True)

        script.on("message", on_message)
        script.load()
        device.resume(pid)
        time.sleep(2)
        alive = any(process.pid == pid
                    for process in device.enumerate_processes())
        if not alive:
            raise RuntimeError(f"native process {pid} exited before capture")
        game_windows: list[tuple[int, int]] = []

        def find_game_window(window: int, _param: int) -> bool:
            owner = w.DWORD()
            user.GetWindowThreadProcessId(window, c.byref(owner))
            if owner.value == pid:
                rect = w.RECT()
                user.GetWindowRect(window, c.byref(rect))
                area = (rect.right - rect.left) * (rect.bottom - rect.top)
                game_windows.append((area, window))
            return True

        user.EnumWindows(window_proc(find_game_window), 0)
        if not game_windows:
            raise RuntimeError(f"native process {pid} has no top-level window")
        main_window = max(game_windows)[1]
        for _area,window in game_windows:
            user.ShowWindow(window,0)
        install = script.exports_sync.install_creator(str(main_window))
        print(install, flush=True)
        script.exports_sync.create_action_menu()
        result = {"handle": "0x0", "error": 0}
        deadline = time.time() + 10
        while time.time() < deadline and hwnd is None:
            result = script.exports_sync.action_handle()
            candidate = int(result["handle"], 16)
            if candidate:
                hwnd = candidate
            else:
                time.sleep(0.1)
        if not hwnd:
            raise RuntimeError(
                f"CreateDialogParamA(resource 279) failed: {result['error']}"
            )
        visible_game_windows: list[int] = []

        def collect_visible(window: int, _param: int) -> bool:
            owner = w.DWORD()
            user.GetWindowThreadProcessId(window,c.byref(owner))
            if (owner.value==pid and window!=hwnd
                    and user.IsWindowVisible(window)):
                visible_game_windows.append(window)
            return True

        user.EnumWindows(window_proc(collect_visible),0)
        if visible_game_windows:
            raise RuntimeError(
                f"background mode left game windows visible: "
                f"{visible_game_windows}"
            )
        if not user.SetWindowPos(hwnd,0,-30000,-30000,0,0,0x55):
            raise c.WinError(c.get_last_error())
        user.RedrawWindow(hwnd, None, None, 0x185)
        user.UpdateWindow(hwnd)
        time.sleep(0.4)

        controls = []
        enum_proc = c.WINFUNCTYPE(w.BOOL, w.HWND, w.LPARAM)

        def collect_control(control: int, _param: int) -> bool:
            rect = w.RECT()
            user.GetWindowRect(control, c.byref(rect))
            controls.append({
                "handle": control,
                "id": user.GetDlgCtrlID(control),
                "rect": [rect.left, rect.top, rect.right, rect.bottom],
            })
            return True

        user.EnumChildWindows(hwnd, enum_proc(collect_control), 0)
        buttons = [row for row in controls
                   if row["id"] in {0x507, 0x508, 0x509, 0x50B}]
        for button in buttons:
            user.EnableWindow(button["handle"], True)
        user.RedrawWindow(hwnd, None, None, 0x185)
        user.UpdateWindow(hwnd)

        direct_paint_manifest=[]

        def capture_direct_paint(name: str) -> None:
            script.exports_sync.probe_button_paint()
            entries=None
            deadline=time.time()+5
            while time.time()<deadline and not entries:
                state=script.exports_sync.button_paint()
                if state.get("complete"):entries=state.get("result")
                else:time.sleep(0.05)
            if not entries or isinstance(entries,dict):
                raise RuntimeError(f"Direct button paint failed: {entries}")
            for entry in entries:
                width,height=entry["width"],entry["height"]
                rgba=[]
                for color in entry["pixels"]:
                    rgba.append((
                        (color>>16)&0xff,(color>>8)&0xff,color&0xff,255
                    ))
                path=OUTPUT / (
                    f"resource-279-direct-paint-{name}-{entry['id']:X}.png"
                )
                image=Image.new("RGBA",(width,height))
                image.putdata(rgba)
                image.save(path)
                direct_paint_manifest.append({
                    "state":name,"control":entry["id"],
                    "size":[width,height],
                    "capture":path.relative_to(ROOT).as_posix()
                })

        capture_direct_paint("enabled")
        for button in buttons:
            if button["id"] in {0x507,0x509}:
                user.EnableWindow(button["handle"],False)
        user.RedrawWindow(hwnd,None,None,0x185)
        user.UpdateWindow(hwnd)
        capture_direct_paint("attack-item-disabled")
        for button in buttons:
            user.EnableWindow(button["handle"],False)
        user.RedrawWindow(hwnd,None,None,0x185)
        user.UpdateWindow(hwnd)
        capture_direct_paint("all-disabled")
        for button in buttons:
            user.EnableWindow(button["handle"],True)
        user.RedrawWindow(hwnd,None,None,0x185)
        user.UpdateWindow(hwnd)

        icon_handles = script.exports_sync.icon_handles()

        manifest = {"background": True, "visibleGameWindows": [],
                    "offscreenPosition": [-30000,-30000],
                    "window": hwnd,
                    "controls": controls, "states": []}
        client_crop=(3,3,86,119)
        capture_window(hwnd,OUTPUT / "resource-279-normal.png",client_crop)
        for button in buttons:
            label = f"resource-279-control-{button['id']:X}"
            for state in ("normal", "hover", "pressed", "disabled"):
                if state == "disabled":
                    user.EnableWindow(button["handle"], False)
                    user.RedrawWindow(hwnd, None, None, 0x185)
                    user.UpdateWindow(hwnd)
                    time.sleep(0.2)
                elif state == "hover":
                    user.RedrawWindow(hwnd, None, None, 0x185)
                    user.UpdateWindow(hwnd)
                    time.sleep(0.25)
                elif state == "pressed":
                    user.SendMessageW(button["handle"],0x00F3,1,0)
                    user.UpdateWindow(hwnd)
                    time.sleep(0.2)
                path = OUTPUT / f"{label}-{state}.png"
                capture_window(button["handle"],path)
                manifest["states"].append({
                    "control": button["id"], "state": state,
                    "capture": path.relative_to(ROOT).as_posix()
                })
                if state == "pressed":
                    user.SendMessageW(button["handle"],0x00F3,0,0)
                if state == "disabled":
                    user.EnableWindow(button["handle"], True)
                user.RedrawWindow(hwnd, None, None, 0x185)
                user.UpdateWindow(hwnd)
        script.exports_sync.probe_tab_keyboard()
        tab_keyboard = None
        deadline=time.time()+5
        while time.time()<deadline and tab_keyboard is None:
            tab_keyboard=script.exports_sync.tab_keyboard()
            if tab_keyboard is None:time.sleep(0.05)
        manifest["tabKeyboard"]=tab_keyboard
        diagnostic_results = script.exports_sync.draw_diagnostic_icons()
        time.sleep(0.1)
        capture_window(
            hwnd,OUTPUT / "resource-279-diagnostic-icons.png",client_crop
        )
        (OUTPUT / "manifest.json").write_text(
            json.dumps({"result": result, "iconHandles": icon_handles,
                        "diagnosticIconResults": diagnostic_results,
                       "directButtonPaint": direct_paint_manifest,
                        "messages": messages, **manifest},
                       ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8"
        )
    finally:
        if hwnd:
            user.DestroyWindow(hwnd)
        try:
            session.detach()
        finally:
            device.kill(pid)
    print(f"Captured native action-menu template in {OUTPUT}")


if __name__ == "__main__":
    main()
