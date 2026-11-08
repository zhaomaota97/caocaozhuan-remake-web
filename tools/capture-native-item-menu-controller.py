"""Create a real resource-242 controller, then capture it from the host process."""
from __future__ import annotations

import argparse
import ctypes as c
from ctypes import wintypes as w
import csv
import hashlib
from importlib.util import module_from_spec, spec_from_file_location
import json
from pathlib import Path
import subprocess
import time

import frida


ROOT = Path(__file__).resolve().parents[1]
EXE = ROOT.parent / "sanguozhi" / "analysis" / "runtime-game" / "Ekd5.exe"
OUTPUT = (
    ROOT / "docs" / "reverse-engineering" /
    "native-live-ui-states-20261025" / "item-menu-controller"
)
RUNTIME_OUTPUT=ROOT/'data/mappings/native-item-menu-runtime.json'

SCRIPT = r"""
const b = Process.mainModule.base;
const user32 = Process.getModuleByName('user32.dll');
const createDialog = new NativeFunction(
  user32.getExportByName('CreateDialogParamA'), 'pointer',
  ['pointer','pointer','pointer','pointer','pointer'], 'stdcall'
);
const getDlgItem = new NativeFunction(
  user32.getExportByName('GetDlgItem'), 'pointer',
  ['pointer','int'], 'stdcall'
);
const sendMessage = new NativeFunction(
  user32.getExportByName('SendMessageA'), 'pointer',
  ['pointer','uint','pointer','pointer'], 'stdcall'
);
const setWindowPos = new NativeFunction(
  user32.getExportByName('SetWindowPos'), 'int',
  ['pointer','pointer','int','int','int','int','uint'], 'stdcall'
);
const showWindow = new NativeFunction(
  user32.getExportByName('ShowWindow'), 'int', ['pointer','int'], 'stdcall'
);
const setWindowLong = new NativeFunction(
  user32.getExportByName('SetWindowLongW'), 'pointer',
  ['pointer','int','pointer'], 'stdcall'
);
const callWindowProc = new NativeFunction(
  user32.getExportByName('CallWindowProcW'), 'pointer',
  ['pointer','pointer','uint','pointer','pointer'], 'stdcall'
);
const postMessage = new NativeFunction(
  user32.getExportByName('PostMessageW'), 'uint',
  ['pointer','uint','pointer','pointer'], 'stdcall'
);
const getFocus = new NativeFunction(
  user32.getExportByName('GetFocus'), 'pointer', [], 'stdcall'
);
const setFocus = new NativeFunction(
  user32.getExportByName('SetFocus'), 'pointer', ['pointer'], 'stdcall'
);
const getForegroundWindow = new NativeFunction(
  user32.getExportByName('GetForegroundWindow'), 'pointer', [], 'stdcall'
);
const setForegroundWindow = new NativeFunction(
  user32.getExportByName('SetForegroundWindow'), 'int',
  ['pointer'], 'stdcall'
);
const setActiveWindow = new NativeFunction(
  user32.getExportByName('SetActiveWindow'), 'pointer',
  ['pointer'], 'stdcall'
);
const invalidateRect = new NativeFunction(
  user32.getExportByName('InvalidateRect'), 'int',
  ['pointer','pointer','int'], 'stdcall'
);
const updateWindow = new NativeFunction(
  user32.getExportByName('UpdateWindow'), 'int', ['pointer'], 'stdcall'
);
const getClientRect = new NativeFunction(
  user32.getExportByName('GetClientRect'), 'int',
  ['pointer','pointer'], 'stdcall'
);
const getWindowRect = new NativeFunction(
  user32.getExportByName('GetWindowRect'), 'int',
  ['pointer','pointer'], 'stdcall'
);
const screenToClient = new NativeFunction(
  user32.getExportByName('ScreenToClient'), 'int',
  ['pointer','pointer'], 'stdcall'
);
const constructController = new NativeFunction(
  b.add(0x3e340), 'pointer', ['pointer'], 'thiscall'
);
const bindController = new NativeFunction(
  b.add(0x72a10), 'void', ['pointer','pointer'], 'thiscall'
);
const initializeCommon = new NativeFunction(
  b.add(0xcb81), 'void', ['pointer'], 'thiscall'
);
let mainWindow=ptr(0),oldWindowProc=ptr(0),fake=ptr(0),dialog=ptr(0),list=ptr(0);
let itemTableHex='', stockAll=false, created=null, selected=null, error=null;

function writeHex(address,hex){
  const bytes=new Uint8Array(hex.length/2);
  for(let i=0;i<bytes.length;i++)bytes[i]=parseInt(hex.substr(i*2,2),16);
  address.writeByteArray(bytes);
}
function createOnMainThread(){
  try{
    writeHex(b.add(0xa1140),itemTableHex);
    const common=b.add(0xb0770);initializeCommon(common);
    if(stockAll){
      for(let id=87;id<104;id++)common.add(0x26b+(id-87)).writeU8(1);
    }else{
      for(let id=87;id<90;id++)common.add(0x26b+(id-87)).writeU8(
        id===87?3:id===88?2:1
      );
    }
    fake=Memory.alloc(0x2000);fake.writeByteArray(Array(0x2000).fill(0));
    constructController(fake);bindController(fake,fake.add(0x1000));
    dialog=createDialog(b,ptr(242),ptr(0),b.add(0x6d0f8),fake);
    if(dialog.isNull())throw new Error('dialog create failed');
    setWindowPos(dialog,ptr(0),-30000,-30000,261,278,0x54);
    showWindow(dialog,5);
    list=getDlgItem(dialog,1313);
    if(list.isNull())throw new Error('list 1313 missing');
    const count=sendMessage(list,0x1004,ptr(0),ptr(0)).toInt32();
    const rowRects=[];
    for(let index=0;index<count;index++){
      const rect=Memory.alloc(16);
      rect.writeByteArray(Array(16).fill(0));
      const result=sendMessage(list,0x100e,ptr(index),rect).toInt32();
      rowRects.push({
        result,
        left:rect.readS32(),top:rect.add(4).readS32(),
        right:rect.add(8).readS32(),bottom:rect.add(12).readS32()
      });
    }
    const client=Memory.alloc(16);
    client.writeByteArray(Array(16).fill(0));
    const clientResult=getClientRect(list,client);
    const windowRect=Memory.alloc(16);
    windowRect.writeByteArray(Array(16).fill(0));
    const windowRectResult=getWindowRect(list,windowRect);
    const topLeft=Memory.alloc(8);
    topLeft.writeS32(windowRect.readS32());
    topLeft.add(4).writeS32(windowRect.add(4).readS32());
    screenToClient(dialog,topLeft);
    const dialogClient=Memory.alloc(16);
    dialogClient.writeByteArray(Array(16).fill(0));
    const dialogClientResult=getClientRect(dialog,dialogClient);
    created={
      dialog:dialog.toString(),list:list.toString(),count,
      clientResult,clientRect:{
        left:client.readS32(),top:client.add(4).readS32(),
        right:client.add(8).readS32(),bottom:client.add(12).readS32()
      },
      windowRectResult,windowRectInDialog:{
        left:topLeft.readS32(),top:topLeft.add(4).readS32(),
        right:topLeft.readS32()+windowRect.add(8).readS32()
          -windowRect.readS32(),
        bottom:topLeft.add(4).readS32()+windowRect.add(12).readS32()
          -windowRect.add(4).readS32()
      },
      dialogClientResult,dialogClientRect:{
        left:dialogClient.readS32(),top:dialogClient.add(4).readS32(),
        right:dialogClient.add(8).readS32(),
        bottom:dialogClient.add(12).readS32()
      },
      rowRects
    };
    send({event:'created',value:created});
  }catch(e){error={error:String(e),stack:e.stack};send({event:'error',value:error});}
}
function selectOnMainThread(){
  try{
    const state=Memory.alloc(0x40);
    state.writeByteArray(Array(0x40).fill(0));
    state.writeU32(0,8);
    state.writeS32(4,0);
    state.writeS32(8,0);
    state.writeU32(12,1|2);
    state.writeU32(16,1|2);
    const focusBefore=getFocus();
    const foregroundResult=setForegroundWindow(dialog);
    const activeResult=setActiveWindow(dialog);
    const previousFocus=setFocus(list);
    const clickPoint=ptr((32<<16)|20);
    const mouseDown=sendMessage(list,0x201,ptr(1),clickPoint).toInt32();
    const mouseUp=sendMessage(list,0x202,ptr(0),clickPoint).toInt32();
    const stateAfterClick=sendMessage(list,0x102c,ptr(0),ptr(3)).toInt32();
    const result=sendMessage(list,0x102b,ptr(0),state).toInt32();
    const stateAfterSet=sendMessage(list,0x102c,ptr(0),ptr(3)).toInt32();
    const item=Memory.alloc(0x40);
    item.writeByteArray(Array(0x40).fill(0));
    item.writeU32(0,8);
    item.writeS32(4,0);
    item.writeS32(8,0);
    item.writeU32(12,1|2);
    item.writeU32(16,1|2);
    const setItemResult=sendMessage(list,0x1006,ptr(0),item).toInt32();
    const stateAfterSetItem=sendMessage(
      list,0x102c,ptr(0),ptr(3)
    ).toInt32();
    const keyDown=sendMessage(list,0x100,ptr(0x28),ptr(0x0150001)).toInt32();
    const keyUp=sendMessage(list,0x101,ptr(0x28),ptr(0xc150001)).toInt32();
    invalidateRect(list,ptr(0),1);
    updateWindow(list);
    selected={
      result,target:'0',
      focusBefore:focusBefore.toString(),previousFocus:previousFocus.toString(),
      focusAfter:getFocus().toString(),
      foregroundAfter:getForegroundWindow().toString(),
      foregroundResult,mouseDown,mouseUp,
      activeResult:activeResult.toString(),
      stateAfterClick,stateAfterSet,stateAfterSetItem,setItemResult,
      keyDown,keyUp,
      itemState:sendMessage(list,0x102c,ptr(0),ptr(3)).toInt32()
    };
    send({event:'selected',value:selected});
  }catch(e){error={error:String(e),stack:e.stack};send({event:'error',value:error});}
}
const subclassProc=new NativeCallback((window,message,wparam,lparam)=>{
  if(message===0x8108){createOnMainThread();return ptr(0);}
  if(message===0x8109){selectOnMainThread();return ptr(0);}
  return callWindowProc(oldWindowProc,window,message,wparam,lparam);
},'pointer',['pointer','uint','pointer','pointer'],'stdcall');
rpc.exports={
  setItemTable:value=>{itemTableHex=value;return true;},
  setStockAll:value=>{stockAll=Boolean(value);return true;},
  install:handle=>{mainWindow=ptr(handle);
    oldWindowProc=setWindowLong(mainWindow,-4,subclassProc);return true;},
  create:()=>{postMessage(mainWindow,0x8108,ptr(0),ptr(0));return true;},
  select:()=>{postMessage(mainWindow,0x8109,ptr(0),ptr(0));return true;},
  state:()=>({created,selected,error})
};
"""


def item_table_hex() -> str:
    result=[]
    with (ROOT/'data'/'mappings'/'items.csv').open(
        encoding='utf-8-sig',newline=''
    ) as stream:
        for row in csv.DictReader(stream):
            result.append(row['runtime_hex'].replace(' ',''))
    value=''.join(result)
    if len(value)!=0x68*0x19*2:
        raise RuntimeError('Captured item table has an unexpected size')
    return value


def load_module(name:str,path:Path):
    spec=spec_from_file_location(name,path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f'Cannot load {path.name}')
    module=module_from_spec(spec);spec.loader.exec_module(module)
    return module


def main() -> None:
    parser=argparse.ArgumentParser()
    parser.add_argument('--all-stock',action='store_true')
    args=parser.parse_args()
    output_name=(
        'item-menu-controller-many' if args.all_stock
        else 'item-menu-controller'
    )
    output=(OUTPUT.parent/output_name)
    runtime_output=(
        ROOT/'data/mappings/native-item-menu-runtime-many.json'
        if args.all_stock else RUNTIME_OUTPUT
    )
    file_prefix=(
        'resource-242-controller-many' if args.all_stock
        else 'resource-242-controller'
    )
    output.mkdir(parents=True,exist_ok=True)
    capture=load_module(
        'capture_native_dialogs',ROOT/'tools'/'capture-native-dialogs.py'
    )
    table=item_table_hex()
    device=frida.get_local_device()
    pid=device.spawn([str(EXE)],cwd=str(EXE.parent))
    mute_log=output/'audio-mute.log'
    mute=subprocess.Popen(
        [
            'powershell','-NoProfile','-ExecutionPolicy','Bypass',
            '-File',str(ROOT/'tools'/'mute-windows-process-audio.ps1'),
            '-ProcessId',str(pid),'-DurationSeconds','30',
            '-LogPath',str(mute_log)
        ],
        creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0)
    )
    session=device.attach(pid)
    script=session.create_script(SCRIPT);script.load()
    script.exports_sync.set_item_table(table)
    script.exports_sync.set_stock_all(args.all_stock)
    device.resume(pid)
    user=c.WinDLL('user32',use_last_error=True)
    try:
        windows=[]
        enum_proc=c.WINFUNCTYPE(w.BOOL,w.HWND,w.LPARAM)
        def collect(window,_):
            owner=w.DWORD();user.GetWindowThreadProcessId(window,c.byref(owner))
            if owner.value!=pid:return True
            rect=w.RECT();user.GetWindowRect(window,c.byref(rect))
            windows.append(((rect.right-rect.left)*(rect.bottom-rect.top),window))
            user.ShowWindow(window,0);return True
        deadline=time.time()+20
        while not windows and time.time()<deadline:
            user.EnumWindows(enum_proc(collect),0)
            if not windows:time.sleep(0.1)
        if not windows:raise RuntimeError('No native game window')
        script.exports_sync.install(str(max(windows)[1]))
        script.exports_sync.create()
        deadline=time.time()+20
        state=script.exports_sync.state()
        while state['created'] is None and state['error'] is None and time.time()<deadline:
            time.sleep(0.05);state=script.exports_sync.state()
        if state['error']:raise RuntimeError(json.dumps(state['error']))
        if not state['created']:raise TimeoutError('Controller creation timed out')
        dialog=int(state['created']['dialog'],16)
        list_window=int(state['created']['list'],16)
        normal=output/f'{file_prefix}-normal.png'
        capture.capture_window(dialog,normal)
        normal_list=output/f'{file_prefix}-normal-list.png'
        capture.capture_window(list_window,normal_list)
        script.exports_sync.select()
        selected=None
        deadline=time.time()+10
        while selected is None and time.time()<deadline:
            state=script.exports_sync.state();selected=state['selected']
            if state['error']:raise RuntimeError(json.dumps(state['error']))
            if selected is None:time.sleep(0.05)
        selected_path=output/f'{file_prefix}-selected.png'
        capture.capture_window(dialog,selected_path)
        selected_list=output/f'{file_prefix}-selected-list.png'
        capture.capture_window(list_window,selected_list)
        user.SendMessageW.argtypes=[
            w.HWND,w.UINT,w.WPARAM,w.LPARAM
        ]
        user.SendMessageW.restype=c.c_ssize_t
        column_widths=[
            user.SendMessageW(int(state['created']['list'],16),0x101D,index,0)
            for index in range(3)
        ]
        manifest={
            'source':'real resource-242 controller 0x486710',
            'count':state['created']['count'],
            'created':state['created'],
            'selection':selected,
            'columnWidths':column_widths,
            'normalSha256':hashlib.sha256(normal.read_bytes()).hexdigest(),
            'selectedSha256':hashlib.sha256(
                selected_path.read_bytes()
            ).hexdigest(),
            'normalListSha256':hashlib.sha256(
                normal_list.read_bytes()
            ).hexdigest(),
            'selectedListSha256':hashlib.sha256(
                selected_list.read_bytes()
            ).hexdigest(),
            'normal':normal.relative_to(ROOT).as_posix(),
            'selected':selected_path.relative_to(ROOT).as_posix(),
            'normalList':normal_list.relative_to(ROOT).as_posix(),
            'selectedList':selected_list.relative_to(ROOT).as_posix(),
            'background':True,'offscreenPosition':[-30000,-30000]
        }
        (output/'manifest.json').write_text(
            json.dumps(manifest,indent=2)+'\n',encoding='utf-8'
        )
        row_rects=state['created']['rowRects']
        runtime_manifest={
            'source':'real resource-242 controller 0x486710',
            'evidence':(
                'docs/reverse-engineering/native-live-ui-states-20261025/'
                f'{output_name}/manifest.json'
            ),
            'window':[261,278],
            'listWindowRect':[0,3,241,105],
            'clientRect':[0,0,237,101],
            'minClientHeight':101,
            'listWindowBorder':4,
            'rowTops':[row['top'] for row in row_rects],
            'headerHeight':row_rects[0]['top'],
            'rowHeight':row_rects[1]['top']-row_rects[0]['top'],
            'columnWidths':column_widths,
            'selectedItemState':selected['itemState']
        }
        runtime_output.write_text(
            json.dumps(runtime_manifest,indent=2)+'\n',encoding='utf-8'
        )
        print(f'Captured real controller item menu in {output}')
    finally:
        session.detach();device.kill(pid);time.sleep(0.2)
        if mute.poll() is None:
            mute.terminate()


if __name__=='__main__':
    main()
