import ctypes,json,argparse
from ctypes import wintypes
U=ctypes.windll.user32
CB=ctypes.WINFUNCTYPE(wintypes.BOOL,wintypes.HWND,wintypes.LPARAM)
DCB=ctypes.WINFUNCTYPE(wintypes.BOOL,wintypes.LPWSTR,wintypes.LPARAM)
U.OpenWindowStationW.restype=wintypes.HANDLE
U.OpenDesktopW.restype=wintypes.HANDLE
U.SendMessageW.restype=ctypes.c_ssize_t
U.PostMessageW.restype=wintypes.BOOL

def label(hwnd,kind):
    out=ctypes.create_unicode_buffer(256)
    getter=U.GetWindowTextW if kind=="text" else U.GetClassNameW
    getter(hwnd,out,256)
    return out.value

def rect(hwnd):
    value=wintypes.RECT()
    U.GetWindowRect(hwnd,ctypes.byref(value))
    return [value.left,value.top,value.right,value.bottom]

parser=argparse.ArgumentParser()
parser.add_argument("--process-id",type=int,required=True)
parser.add_argument("--control-id",type=int)
parser.add_argument("--index",type=int,default=0)
parser.add_argument("--toolbar-command",type=int)
parser.add_argument("--window-command",type=int)
parser.add_argument("--target-class")
parser.add_argument("--target-hwnd",type=int)
parser.add_argument("--dialog-control-id",type=int)
parser.add_argument("--client-x",type=int)
parser.add_argument("--client-y",type=int)
args=parser.parse_args()

station=U.OpenWindowStationW("WinSta0",False,0x37F)
if not station:
    raise ctypes.WinError()
names=[]
def collect_desktop(name,_):
    if name.startswith("CodexNativePort-"):
        names.append(name)
    return True
U.EnumDesktopsW(station,DCB(collect_desktop),0)
if not names:
    raise RuntimeError("no isolated desktop is open")
name=sorted(names)[-1]
desktop=U.OpenDesktopW(name,0,False,0x1FF)
if not U.SetThreadDesktop(desktop):
    raise ctypes.WinError()

roots=[]
root_rows=[]
def find_root(hwnd,_):
    pid=wintypes.DWORD()
    U.GetWindowThreadProcessId(hwnd,ctypes.byref(pid))
    if pid.value==args.process_id:
        roots.append(hwnd)
        root_rows.append({
            "hwnd":int(hwnd),"text":label(hwnd,"text"),
            "class":label(hwnd,"class"),"rect":rect(hwnd),
            "visible":bool(U.IsWindowVisible(hwnd))
        })
    return True
U.EnumDesktopWindows(desktop,CB(find_root),0)

controls=[]
def find_control(hwnd,_):
    control_id=int(U.GetDlgCtrlID(hwnd))
    control_class=label(hwnd,"class")
    wanted=(
        (args.target_class is not None and control_class==args.target_class)
        or (args.control_id is not None and control_id==args.control_id)
    )
    if wanted:
        controls.append({
            "id":control_id,"hwnd":int(hwnd),"text":label(hwnd,"text"),
            "class":control_class,"rect":rect(hwnd)
        })
    return True
for root in roots:
    U.EnumChildWindows(root,CB(find_control),0)
controls.sort(key=lambda row:(row["rect"][1],row["rect"][0]))
toolbar_result=None
window_command_result=None
if args.window_command is not None:
    candidates=[
        row for row in root_rows
        if row["visible"]
        and row["class"] not in {
            "UAC Input Indicator","UAC_InputIndicatorOverlayWnd",
            "Touch Tooltip Window","tooltips_class32",
        }
    ]
    root=max(
        candidates,
        key=lambda row: max(0,row["rect"][2]-row["rect"][0])
            * max(0,row["rect"][3]-row["rect"][1]),
        default=None,
    )
    if root is None:
        raise IndexError("visible process root window not found")
    window_command_result={
        "hwnd":root["hwnd"],
        "command":args.window_command,
        "queued":bool(U.PostMessageW(
            root["hwnd"],0x0111,args.window_command,0
        ))
    }
if args.toolbar_command is not None:
    toolbar=next(
        (row for row in controls if row["class"]=="ToolbarWindow32"),
        None
    )
    if toolbar is None:
        raise IndexError("ToolbarWindow32 not found")
    U.SendMessageW.argtypes=[
        wintypes.HWND,wintypes.UINT,wintypes.WPARAM,wintypes.LPARAM
    ]
    U.SendMessageW.restype=ctypes.c_ssize_t
    index=int(U.SendMessageW(
        toolbar["hwnd"],0x419,args.toolbar_command,0
    ))
    if index<0:
        raise IndexError(
            f'toolbar command {args.toolbar_command} not found'
        )
    rect_buffer=ctypes.create_string_buffer(16)
    if not U.SendMessageW(
        toolbar["hwnd"],0x41d,index,ctypes.addressof(rect_buffer)
    ):
        raise RuntimeError("TB_GETITEMRECT failed")
    left,top,right,bottom=(
        int.from_bytes(rect_buffer.raw[0:4],"little",signed=True),
        int.from_bytes(rect_buffer.raw[4:8],"little",signed=True),
        int.from_bytes(rect_buffer.raw[8:12],"little",signed=True),
        int.from_bytes(rect_buffer.raw[12:16],"little",signed=True)
    )
    x=(left+right)//2
    y=(top+bottom)//2
    point=(y<<16)|(x&0xffff)
    results=[]
    for message,wparam in ((0x200,0),(0x201,1),(0x202,0)):
        results.append(int(U.SendMessageW(
            toolbar["hwnd"],message,wparam,point
        )))
    toolbar_result={
        "toolbar":toolbar,"command":args.toolbar_command,"index":index,
        "rect":[left,top,right,bottom],"client":[x,y],
        "messageResults":results
    }
mouse_target=None
if args.target_hwnd:
    mouse_target={"hwnd":args.target_hwnd,"class":"direct-hwnd","rect":[]}
elif args.target_class:
    mouse_target=next(
        (row for row in controls if row["class"]==args.target_class),None
    )
    if mouse_target is None:
        raise IndexError(f'class {args.target_class} not found')
selected=None
result=None
dialog_control=None
if args.target_hwnd and args.dialog_control_id is not None:
    control=int(U.GetDlgItem(args.target_hwnd,args.dialog_control_id))
    if not control:
        raise IndexError(
            f'dialog control {args.dialog_control_id} not found'
        )
    clicked=int(U.PostMessageW(control,0x00F5,0,0))
    parent_command=int(U.PostMessageW(
        args.target_hwnd,0x0111,1,control
    ))
    dialog_control={
        "dialog":args.target_hwnd,
        "id":args.dialog_control_id,
        "hwnd":control,
        "clicked":clicked,
        "parentCommand":parent_command
    }
if args.control_id is not None:
    if not 0<=args.index<len(controls):
        raise IndexError(f"control {args.control_id} index {args.index} missing")
    selected=controls[args.index]
    result=int(U.PostMessageW(selected["hwnd"],0x00F5,0,0))
if mouse_target and args.client_x is not None and args.client_y is not None:
    point=(args.client_y<<16)|(args.client_x&0xffff)
    for message,wparam in ((0x200,0),(0x201,1),(0x202,0)):
        U.SendMessageW(mouse_target["hwnd"],message,wparam,point)
print(json.dumps({
    "desktop":name,"roots":len(roots),"rootWindows":root_rows,
    "controls":controls,
    "selected":selected,"result":result,"toolbar":toolbar_result,
    "windowCommand":window_command_result,
    "dialogControl":dialog_control,
    "mouseTarget":mouse_target
},ensure_ascii=False,indent=2))
