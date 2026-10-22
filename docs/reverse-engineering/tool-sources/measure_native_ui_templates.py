"""Instantiate hidden original Win32 templates to measure their native geometry."""
import argparse
import ctypes as c
from ctypes import wintypes as w
import json
from pathlib import Path
import pefile
REPO=Path(__file__).resolve().parents[3]
parser=argparse.ArgumentParser()
parser.add_argument('--exe',type=Path,default=REPO.parent/'sanguozhi'/'Ekd5.exe')
parser.add_argument(
 '--source',type=Path,default=REPO/'data/mappings/native-ui-templates.json'
)
parser.add_argument('--output',type=Path)
parser.add_argument('--dpi-aware',action='store_true')
args=parser.parse_args()
user=c.windll.user32;kernel=c.windll.kernel32;common=c.windll.comctl32;gdi=c.windll.gdi32
if args.dpi_aware:user.SetProcessDPIAware()
class Init(c.Structure):_fields_=[('size',w.DWORD),('classes',w.DWORD)]
class LVITEMW(c.Structure):
 _fields_=[
  ('mask',w.UINT),('iItem',c.c_int),('iSubItem',c.c_int),
  ('state',w.UINT),('stateMask',w.UINT),('pszText',w.LPWSTR),
  ('cchTextMax',c.c_int),('iImage',c.c_int),('lParam',w.LPARAM),
  ('iIndent',c.c_int),('iGroupId',c.c_int),('cColumns',w.UINT),
  ('puColumns',c.c_void_p),('piColFmt',c.c_void_p),('iGroup',c.c_int)
 ]
class TCITEMW(c.Structure):
 _fields_=[
  ('mask',w.UINT),('dwState',w.DWORD),('dwStateMask',w.DWORD),
  ('pszText',w.LPWSTR),('cchTextMax',c.c_int),('iImage',c.c_int),
  ('lParam',w.LPARAM)
 ]
init=Init(c.sizeof(Init),0xffff);common.InitCommonControlsEx(c.byref(init))
callbackType=c.WINFUNCTYPE(c.c_ssize_t,w.HWND,w.UINT,w.WPARAM,w.LPARAM)
@callbackType
def proc(hwnd,msg,wp,lp):return 0
user.CreateDialogIndirectParamW.argtypes=[w.HINSTANCE,c.c_void_p,w.HWND,callbackType,w.LPARAM];user.CreateDialogIndirectParamW.restype=w.HWND
user.CreateWindowExW.argtypes=[
 w.DWORD,w.LPCWSTR,w.LPCWSTR,w.DWORD,c.c_int,c.c_int,c.c_int,c.c_int,
 w.HWND,w.HMENU,w.HINSTANCE,w.LPVOID
]
user.CreateWindowExW.restype=w.HWND
user.GetDlgItem.argtypes=[w.HWND,c.c_int];user.GetDlgItem.restype=w.HWND
user.GetWindowRect.argtypes=[w.HWND,c.POINTER(w.RECT)];user.GetClientRect.argtypes=[w.HWND,c.POINTER(w.RECT)]
user.MapDialogRect.argtypes=[w.HWND,c.POINTER(w.RECT)];user.DestroyWindow.argtypes=[w.HWND]
user.ScreenToClient.argtypes=[w.HWND,c.POINTER(w.POINT)]
user.ClientToScreen.argtypes=[w.HWND,c.POINTER(w.POINT)]
user.SendMessageW.argtypes=[w.HWND,w.UINT,w.WPARAM,w.LPARAM]
user.SendMessageW.restype=c.c_ssize_t
common.ImageList_Create.argtypes=[c.c_int,c.c_int,w.UINT,c.c_int,c.c_int]
common.ImageList_Create.restype=c.c_void_p
common.ImageList_Destroy.argtypes=[c.c_void_p]
pe=pefile.PE(str(args.exe));doc=json.loads(args.source.read_text(encoding='utf-8'))
doc['systemColors']={name:user.GetSysColor(index) for index,name in {
 0:'scrollbar',1:'background',2:'activeCaption',3:'inactiveCaption',
 4:'menu',5:'window',6:'windowFrame',7:'menuText',8:'windowText',
 9:'captionText',10:'activeBorder',11:'inactiveBorder',
 12:'appWorkspace',13:'highlight',14:'highlightText',15:'buttonFace',
 16:'buttonShadow',17:'grayText',18:'buttonText',
 19:'inactiveCaptionText',20:'buttonHighlight',21:'buttonDarkShadow',
 22:'buttonLight',23:'infoText',24:'infoBackground'
}.items()}
resources={}
for kind in pe.DIRECTORY_ENTRY_RESOURCE.entries:
 if kind.id==5:
  for name in kind.directory.entries:
   entry=name.directory.entries[0].data.struct;resources[name.id if name.id is not None else str(name.name)]=pe.get_data(entry.OffsetToData,entry.Size)
ui_parent=user.CreateWindowExW(
 0,'STATIC','native-ui-template-parent',0,0,0,1,1,None,None,None,None
)
child_dialogs={178,179,200,205,284,297,334,347}
for dialog in doc['dialogs']:
 key=dialog['resourceId'] if dialog['resourceId'] is not None else dialog['resourceName']
 for field in ('measurementError','nativeClientPixels','nativeWindowPixels',
               'nativeClientOriginPixels','dialogBasePixels'):
  dialog.pop(field,None)
 for control in dialog['controls']:control.pop('nativeRectPixels',None)
 raw=c.create_string_buffer(resources[key])
 parent=ui_parent if dialog['resourceId'] in child_dialogs else None
 hwnd=user.CreateDialogIndirectParamW(None,raw,parent,proc,0)
 if not hwnd:
  dialog['measurementError']=kernel.GetLastError();continue
 try:
  client=w.RECT();window=w.RECT();scale=w.RECT(0,0,4,8);client_origin=w.POINT(0,0)
  user.GetClientRect(hwnd,c.byref(client));user.GetWindowRect(hwnd,c.byref(window));user.MapDialogRect(hwnd,c.byref(scale))
  user.ClientToScreen(hwnd,c.byref(client_origin))
  dialog['nativeClientPixels']=[client.right,client.bottom];dialog['nativeWindowPixels']=[window.right-window.left,window.bottom-window.top]
  dialog['nativeClientOriginPixels']=[client_origin.x-window.left,client_origin.y-window.top]
  dialog['dialogBasePixels']=[scale.right,scale.bottom]
  for control in dialog['controls']:
   if control['id'] in (65535,4294967295):continue
   child=user.GetDlgItem(hwnd,control['id'])
   if child:
    rect=w.RECT();user.GetWindowRect(child,c.byref(rect));point=w.POINT(rect.left,rect.top);user.ScreenToClient(hwnd,c.byref(point))
    control['nativeRectPixels']=[point.x,point.y,rect.right-rect.left,rect.bottom-rect.top]
    if control.get('windowClass')=='SysListView32':
     child_dc=user.GetDC(child)
     image_height=(9*gdi.GetDeviceCaps(child_dc,90))//72+1
     image_list=common.ImageList_Create(1,image_height,0,0,0)
     image_pointer=c.cast(image_list,c.c_void_p).value or 0
     user.SendMessageW(child,0x1003,1,image_pointer)
     user.ReleaseDC(child,child_dc)
     label=c.create_unicode_buffer('X')
     item=LVITEMW();item.mask=1;item.iItem=0;item.pszText=c.cast(label,w.LPWSTR)
     item_pointer=c.cast(c.byref(item),c.c_void_p).value or 0
     inserted=user.SendMessageW(child,0x104d,0,item_pointer)
     if inserted>=0:
      item_rect=w.RECT();item_rect.left=0
      rect_pointer=c.cast(c.byref(item_rect),c.c_void_p).value or 0
      measured=user.SendMessageW(child,0x100e,0,rect_pointer)
      if measured:
       control['nativeItemHeightPixels']=item_rect.bottom-item_rect.top
      if image_list:common.ImageList_Destroy(image_list)
    if control.get('windowClass')=='SysTabControl32' and dialog['resourceId']==166:
     tab_items=[]
     for index,text in enumerate(('能力','装备','策略','武将列传','部队特性')):
      label=c.create_unicode_buffer(text)
      tab=TCITEMW();tab.mask=1;tab.pszText=c.cast(label,w.LPWSTR)
      tab_pointer=c.cast(c.byref(tab),c.c_void_p).value or 0
      user.SendMessageW(child,0x133e,index,tab_pointer)
      tab_rect=w.RECT()
      item_rect_pointer=c.cast(c.byref(tab_rect),c.c_void_p).value or 0
      if user.SendMessageW(child,0x130a,index,item_rect_pointer):
       tab_items.append(dict(index=index,text=text,rect=[
        tab_rect.left,tab_rect.top,tab_rect.right-tab_rect.left,
        tab_rect.bottom-tab_rect.top
       ]))
     control['nativeTabItems']=tab_items
     selection_rects=[]
     for selected in range(5):
      user.SendMessageW(child,0x130c,selected,0)
      state=[]
      for item in tab_items:
       tab_rect=w.RECT()
       item_rect_pointer=c.cast(c.byref(tab_rect),c.c_void_p).value or 0
       if user.SendMessageW(child,0x130a,item['index'],item_rect_pointer):
        state.append([
         tab_rect.left,tab_rect.top,tab_rect.right-tab_rect.left,
         tab_rect.bottom-tab_rect.top
        ])
      selection_rects.append(state)
     control['nativeTabSelectionRects']=selection_rects
     user.SendMessageW(child,0x130c,0,0)
     display_rect=w.RECT(0,0,control['nativeRectPixels'][2],
                         control['nativeRectPixels'][3])
     display_pointer=c.cast(c.byref(display_rect),c.c_void_p).value or 0
     user.SendMessageW(child,0x1328,0,display_pointer)
     control['nativeTabDisplayRect']=[
      display_rect.left,display_rect.top,display_rect.right-display_rect.left,
      display_rect.bottom-display_rect.top
     ]
 finally:user.DestroyWindow(hwnd)
if ui_parent:user.DestroyWindow(ui_parent)
for path in [args.output or args.source]:
 path.write_text(json.dumps(doc,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(f"Measured {sum('nativeClientPixels' in d for d in doc['dialogs'])}/{len(doc['dialogs'])} hidden original dialog templates; failures retained explicitly")
for dialog in doc['dialogs']:
 if dialog['resourceId']==279:print(json.dumps(dialog,ensure_ascii=True))
