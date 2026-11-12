"""Observe a bounded actual GUI startup in the existing isolated game copy."""
import ctypes
import argparse
import csv
import hashlib
import subprocess
from ctypes import wintypes
import json
import threading
import time
from pathlib import Path
from PIL import Image,ImageGrab
import frida

WORKSPACE=Path(__file__).resolve().parents[3]
ORIGINAL_ROOT=WORKSPACE.parent/'sanguozhi'

class BITMAPINFOHEADER(ctypes.Structure):
    _fields_=[
        ('biSize',wintypes.DWORD),('biWidth',wintypes.LONG),
        ('biHeight',wintypes.LONG),('biPlanes',wintypes.WORD),
        ('biBitCount',wintypes.WORD),('biCompression',wintypes.DWORD),
        ('biSizeImage',wintypes.DWORD),('biXPelsPerMeter',wintypes.LONG),
        ('biYPelsPerMeter',wintypes.LONG),('biClrUsed',wintypes.DWORD),
        ('biClrImportant',wintypes.DWORD)
    ]

class BITMAPINFO(ctypes.Structure):
    _fields_=[('bmiHeader',BITMAPINFOHEADER),('bmiColors',wintypes.DWORD*3)]

def capture_window_gdi(hwnd,print_window=False,client_only=True):
    rect=wintypes.RECT()
    if not ctypes.windll.user32.GetWindowRect(hwnd,ctypes.byref(rect)):
        raise OSError('GetWindowRect failed')
    width=rect.right-rect.left
    height=rect.bottom-rect.top
    if width<=0 or height<=0:raise OSError('window has no drawable area')
    user=ctypes.windll.user32;gdi=ctypes.windll.gdi32
    user.GetWindowDC.argtypes=[wintypes.HWND];user.GetWindowDC.restype=wintypes.HDC
    user.ReleaseDC.argtypes=[wintypes.HWND,wintypes.HDC]
    user.PrintWindow.argtypes=[wintypes.HWND,wintypes.HDC,wintypes.UINT]
    user.PrintWindow.restype=wintypes.BOOL
    gdi.CreateCompatibleDC.argtypes=[wintypes.HDC];gdi.CreateCompatibleDC.restype=wintypes.HDC
    gdi.CreateCompatibleBitmap.argtypes=[wintypes.HDC,ctypes.c_int,ctypes.c_int]
    gdi.CreateCompatibleBitmap.restype=wintypes.HBITMAP
    gdi.SelectObject.argtypes=[wintypes.HDC,wintypes.HGDIOBJ]
    gdi.SelectObject.restype=wintypes.HGDIOBJ
    gdi.BitBlt.argtypes=[wintypes.HDC,ctypes.c_int,ctypes.c_int,ctypes.c_int,
                         ctypes.c_int,wintypes.HDC,ctypes.c_int,ctypes.c_int,
                         wintypes.DWORD]
    gdi.BitBlt.restype=wintypes.BOOL
    gdi.GetDIBits.argtypes=[wintypes.HDC,wintypes.HBITMAP,wintypes.UINT,
                            wintypes.UINT,ctypes.c_void_p,ctypes.POINTER(BITMAPINFO),
                            wintypes.UINT]
    gdi.GetDIBits.restype=ctypes.c_int
    gdi.DeleteObject.argtypes=[wintypes.HGDIOBJ]
    gdi.DeleteDC.argtypes=[wintypes.HDC]
    source=user.GetWindowDC(hwnd)
    if not source:raise OSError('GetWindowDC failed')
    memory=gdi.CreateCompatibleDC(source)
    bitmap=gdi.CreateCompatibleBitmap(source,width,height)
    if not memory or not bitmap:
        if bitmap:gdi.DeleteObject(bitmap)
        if memory:gdi.DeleteDC(memory)
        user.ReleaseDC(hwnd,source)
        raise OSError('GDI capture allocation failed')
    previous=gdi.SelectObject(memory,bitmap)
    try:
        if print_window:
            copied=bool(user.PrintWindow(hwnd,memory,2 if client_only else 0))
        else:
            copied=bool(gdi.BitBlt(memory,0,0,width,height,source,0,0,0x00CC0020))
        if not copied:raise OSError('PrintWindow/BitBlt failed')
        info=BITMAPINFO()
        info.bmiHeader.biSize=ctypes.sizeof(BITMAPINFOHEADER)
        info.bmiHeader.biWidth=width
        info.bmiHeader.biHeight=height
        info.bmiHeader.biPlanes=1
        info.bmiHeader.biBitCount=32
        info.bmiHeader.biCompression=0
        buffer=ctypes.create_string_buffer(width*height*4)
        if gdi.GetDIBits(memory,bitmap,0,height,buffer,ctypes.byref(info),0)!=height:
            raise OSError('GetDIBits failed')
        return Image.frombuffer(
            'RGB',(width,height),bytes(buffer),'raw','BGRX',0,-1
        )
    finally:
        if previous:gdi.SelectObject(memory,previous)
        gdi.DeleteObject(bitmap);gdi.DeleteDC(memory);user.ReleaseDC(hwnd,source)

def capture_client_gdi(hwnd):
    user=ctypes.windll.user32;gdi=ctypes.windll.gdi32
    client=wintypes.RECT()
    if not user.GetClientRect(hwnd,ctypes.byref(client)):
        raise OSError('GetClientRect failed')
    width=client.right-client.left
    height=client.bottom-client.top
    if width<=0 or height<=0:raise OSError('client has no drawable area')
    user.GetDC.argtypes=[wintypes.HWND];user.GetDC.restype=wintypes.HDC
    user.ReleaseDC.argtypes=[wintypes.HWND,wintypes.HDC]
    gdi.CreateCompatibleDC.argtypes=[wintypes.HDC]
    gdi.CreateCompatibleDC.restype=wintypes.HDC
    gdi.CreateCompatibleBitmap.argtypes=[wintypes.HDC,ctypes.c_int,ctypes.c_int]
    gdi.CreateCompatibleBitmap.restype=wintypes.HBITMAP
    gdi.SelectObject.argtypes=[wintypes.HDC,wintypes.HGDIOBJ]
    gdi.SelectObject.restype=wintypes.HGDIOBJ
    gdi.BitBlt.argtypes=[wintypes.HDC,ctypes.c_int,ctypes.c_int,ctypes.c_int,
                         ctypes.c_int,wintypes.HDC,ctypes.c_int,ctypes.c_int,
                         wintypes.DWORD]
    gdi.BitBlt.restype=wintypes.BOOL
    gdi.GetDIBits.argtypes=[wintypes.HDC,wintypes.HBITMAP,wintypes.UINT,
                            wintypes.UINT,ctypes.c_void_p,
                            ctypes.POINTER(BITMAPINFO),wintypes.UINT]
    gdi.GetDIBits.restype=ctypes.c_int
    gdi.DeleteObject.argtypes=[wintypes.HGDIOBJ]
    gdi.DeleteDC.argtypes=[wintypes.HDC]
    source=user.GetDC(hwnd)
    if not source:raise OSError('GetDC failed')
    memory=gdi.CreateCompatibleDC(source)
    bitmap=gdi.CreateCompatibleBitmap(source,width,height)
    if not memory or not bitmap:
        if bitmap:gdi.DeleteObject(bitmap)
        if memory:gdi.DeleteDC(memory)
        user.ReleaseDC(hwnd,source)
        raise OSError('client GDI capture allocation failed')
    previous=gdi.SelectObject(memory,bitmap)
    try:
        if not gdi.BitBlt(memory,0,0,width,height,source,0,0,0x00CC0020):
            raise OSError('client BitBlt failed')
        info=BITMAPINFO()
        info.bmiHeader.biSize=ctypes.sizeof(BITMAPINFOHEADER)
        info.bmiHeader.biWidth=width
        info.bmiHeader.biHeight=height
        info.bmiHeader.biPlanes=1
        info.bmiHeader.biBitCount=32
        info.bmiHeader.biCompression=0
        buffer=ctypes.create_string_buffer(width*height*4)
        if gdi.GetDIBits(memory,bitmap,0,height,buffer,ctypes.byref(info),0)!=height:
            raise OSError('client GetDIBits failed')
        return Image.frombuffer(
            'RGB',(width,height),bytes(buffer),'raw','BGRX',0,-1
        )
    finally:
        if previous:gdi.SelectObject(memory,previous)
        gdi.DeleteObject(bitmap);gdi.DeleteDC(memory);user.ReleaseDC(hwnd,source)

def capture_window(hwnd,method='grab'):
    if method=='print':return capture_window_gdi(hwnd,True)
    if method=='print-full':return capture_window_gdi(hwnd,True,False)
    if method=='bitblt':return capture_window_gdi(hwnd,False)
    if method=='client':return capture_client_gdi(hwnd)
    return ImageGrab.grab(window=hwnd)

def story_dialogue_panel_visible(image):
    # Bounded input-probe fallback. Parity still comes from native traces.
    width,height=image.size
    left=int(width*.24)
    right=int(width*.72)
    top=int(height*.28)
    bottom=int(height*.52)
    step=2
    sampled_width=max(1,(right-left+step-1)//step)
    required=max(8,int(sampled_width*.35))
    for y in range(top,bottom,step):
        bright=0
        for x in range(left,right,step):
            red,green,blue=image.getpixel((x,y))
            if red>210 and green>210 and blue>170:
                bright+=1
        if bright>=required:
            return True
    return False


class STARTUPINFOW(ctypes.Structure):
    _fields_=[
        ('cb',wintypes.DWORD),('lpReserved',wintypes.LPWSTR),
        ('lpDesktop',wintypes.LPWSTR),('lpTitle',wintypes.LPWSTR),
        ('dwX',wintypes.DWORD),('dwY',wintypes.DWORD),
        ('dwXSize',wintypes.DWORD),('dwYSize',wintypes.DWORD),
        ('dwXCountChars',wintypes.DWORD),('dwYCountChars',wintypes.DWORD),
        ('dwFillAttribute',wintypes.DWORD),('dwFlags',wintypes.DWORD),
        ('wShowWindow',wintypes.WORD),('cbReserved2',wintypes.WORD),
        ('lpReserved2',ctypes.c_void_p),('hStdInput',wintypes.HANDLE),
        ('hStdOutput',wintypes.HANDLE),('hStdError',wintypes.HANDLE)
    ]


class PROCESS_INFORMATION(ctypes.Structure):
    _fields_=[
        ('hProcess',wintypes.HANDLE),('hThread',wintypes.HANDLE),
        ('dwProcessId',wintypes.DWORD),('dwThreadId',wintypes.DWORD)
    ]


def spawn_on_isolated_desktop(user,kernel,exe,cwd):
    # Start Ekd5 on a private desktop so it cannot disturb the user.
    generic_all=0x10000000
    create_suspended=0x4
    user.CreateDesktopW.argtypes=[
        wintypes.LPCWSTR,wintypes.LPCWSTR,ctypes.c_void_p,wintypes.DWORD,
        wintypes.DWORD,ctypes.c_void_p
    ]
    user.CreateDesktopW.restype=wintypes.HANDLE
    user.SetThreadDesktop.argtypes=[wintypes.HANDLE]
    user.SetThreadDesktop.restype=wintypes.BOOL
    user.CloseDesktop.argtypes=[wintypes.HANDLE]
    user.CloseDesktop.restype=wintypes.BOOL
    kernel.CreateProcessW.argtypes=[
        wintypes.LPCWSTR,wintypes.LPWSTR,ctypes.c_void_p,ctypes.c_void_p,
        wintypes.BOOL,wintypes.DWORD,ctypes.c_void_p,wintypes.LPCWSTR,
        ctypes.POINTER(STARTUPINFOW),ctypes.POINTER(PROCESS_INFORMATION)
    ]
    kernel.CreateProcessW.restype=wintypes.BOOL
    kernel.ResumeThread.argtypes=[wintypes.HANDLE]
    kernel.ResumeThread.restype=wintypes.DWORD
    kernel.CloseHandle.argtypes=[wintypes.HANDLE]
    desktop_name=f'CodexNativePort-{time.time_ns()}'
    desktop=user.CreateDesktopW(
        desktop_name,None,None,0,generic_all,None
    )
    if not desktop:
        return None
    if not user.SetThreadDesktop(desktop):
        user.CloseDesktop(desktop)
        return None
    startup=STARTUPINFOW()
    startup.cb=ctypes.sizeof(startup)
    startup.lpDesktop=desktop_name
    process=PROCESS_INFORMATION()
    command_line=ctypes.create_unicode_buffer(str(exe))
    if not kernel.CreateProcessW(
        str(exe),command_line,None,None,False,create_suspended,None,
        str(cwd),ctypes.byref(startup),ctypes.byref(process)
    ):
        user.CloseDesktop(desktop)
        raise OSError('CreateProcessW failed on isolated desktop')
    return {
        'pid':process.dwProcessId,'desktop':desktop,
        'process':process.hProcess,'thread':process.hThread
    }


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--open-load',action='store_true')
    parser.add_argument('--start-new',action='store_true')
    parser.add_argument('--advance-story',action='store_true',help='periodically press Enter/Space after starting a new game')
    parser.add_argument(
        '--advance-story-on-native-wait',action='store_true',
        help='with --advance-story, synthesize input only while the native '
             'story-wait hook is active'
    )
    parser.add_argument(
        '--advance-story-stall-timeout',type=float,default=15,
        help='with --advance-story-on-native-wait, retry one story input after '
             'this many idle seconds before the native battle becomes ready; '
             '0 disables the fallback'
    )
    parser.add_argument('--advance-story-until-player',action='store_true',help='keep advancing story dialogue until the native player deployment slots become controllable')
    parser.add_argument('--campaign-player-ready',action='store_true',help='after a loaded campaign scene transitions to the player side, derive readiness from active controlled actors instead of the S00 deployment cells')
    parser.add_argument('--advance-story-after-player',type=float,default=0,help='continue battle-text input for this many seconds after deployment; never clicks an idle battlefield')
    parser.add_argument('--new-game-final-snapshot-delay',type=float,default=5,help='wait this many seconds after the native deployment boundary before the final full-state snapshot')
    parser.add_argument(
        '--advance-battle-text',action='store_true',
        help='send ENTER while the pre-player battle AI may be waiting on combat text')
    parser.add_argument('--select-player-slot',type=int,choices=range(0x73),help='after the first player turn settles, click this native actor slot once')
    parser.add_argument('--select-player-delay',type=float,default=0,help='extra seconds after the final new-game snapshot before clicking --select-player-slot')
    parser.add_argument('--select-player-click-count',type=int,default=3,help='maximum battle/dialogue advances before the selected unit action controller is observed')
    parser.add_argument('--select-player-idle-delay',type=float,default=3,help='required native presentation and EEX idle time before selecting a unit')
    parser.add_argument('--select-player-actor-table-oracle',help='115x0x24 native actor table that must match before the selection click')
    parser.add_argument('--advance-story-interval',type=float,default=3,help='seconds between story input attempts')
    parser.add_argument('--advance-story-delay',type=float,default=2,help='seconds to wait before the first story input attempt')
    parser.add_argument('--advance-story-click',default='320,380',help='client x,y for each story advance click')
    parser.add_argument('--advance-story-choice-click',default='320,215',help='client x,y used to select the first native story choice')
    parser.add_argument('--story-command-index',type=int,help='after the story command delay, BM_CLICK this left-to-right visible resource-297 command button')
    parser.add_argument('--story-command-delay',type=float,default=300.0,help='seconds after story start before --story-command-index is used')
    parser.add_argument(
        '--open-party-by-toolbar',action='store_true',
        help='BM_CLICK resource-297 command 1387 as soon as the live toolbar exposes it'
    )
    parser.add_argument('--confirm-loaded-party',action='store_true',help='confirm the native party-selection dialog opened by a loaded campaign scene')
    parser.add_argument('--select-party-candidates',type=int,help='select up to this many candidate cards in the native party-selection dialog')
    parser.add_argument(
        '--capture-party-states',action='store_true',
        help='capture initial, enabled-confirm and both sort-hover party states'
    )
    parser.add_argument(
        '--trace-party-sort',action='store_true',
        help='trace resource-236 sort-row text and surface-copy calls'
    )
    parser.add_argument('--load-slot',type=int,choices=range(10))
    parser.add_argument('--save-slot',type=int,choices=range(10),help='activate this slot after the native save dialog opens')
    parser.add_argument('--seconds',type=int,default=35)
    parser.add_argument('--poll-interval',type=float,default=1.0,help='seconds between observer loop iterations')
    parser.add_argument('--capture-unit-action-frames',action='store_true',help='capture a short native frame sequence when 0x45778F begins')
    parser.add_argument(
        '--capture-unit-action-runtime-snapshots',action='store_true',
        help='with action frame capture, dump frame-time runtime state for the first three frames'
    )
    parser.add_argument(
        '--capture-unit-action-runtime-snapshot-unit',type=int,
        help='only snapshot frame-time runtime state for this unit id'
    )
    parser.add_argument(
        '--capture-unit-action-runtime-snapshot-action',type=int,
        help='only snapshot frame-time runtime state for this action id'
    )
    parser.add_argument(
        '--capture-unit-action-blit-buffers',action='store_true',
        help='capture complete source buffers passed to 0x45137C during action animation'
    )
    parser.add_argument(
        '--capture-unit-action-blit-unit',type=int,
        help='only capture action blit buffers for this unit id'
    )
    parser.add_argument(
        '--capture-unit-action-blit-action',type=int,
        help='only capture action blit buffers for this action id'
    )
    parser.add_argument('--invoke-unit-actions',default='',help='comma-separated unitId:action[:direction] values; duration hashes exact 0x45137C inputs')
    parser.add_argument(
        '--force-invoke-unit-actions',action='store_true',
        help='diagnostic override: invoke requested actions once the battle '
             'actor table is ready even if the player-boundary probe did not settle'
    )
    parser.add_argument(
        '--invoke-unit-action-delay',type=float,default=6,
        help='seconds to wait after the ready boundary before invoking unit actions'
    )
    parser.add_argument('--confirm-load',action='store_true')
    parser.add_argument('--confirm-save',action='store_true',help='confirm the native save overwrite prompt')
    parser.add_argument('--cancel-save',action='store_true',help='cancel the native save confirmation prompt')
    parser.add_argument('--capture-control-states',action='store_true',help='capture native confirmation focus/hover/pressed/disabled states')
    parser.add_argument('--capture-settings-states',action='store_true',help='capture native KANKYOU checkbox/radio/combo states')
    parser.add_argument('--capture-save-list-states',action='store_true',help='capture native save ListView row states')
    parser.add_argument('--capture-dialog-list-id',type=int,help='capture row states for this native dialog ListView id')
    parser.add_argument('--capture-action-menu',action='store_true',help='select slot zero and capture the native action menu')
    parser.add_argument(
        '--capture-native-range-surface',action='store_true',
        help='dump the indexed battlefield surface after the first 0x45218F range pass'
    )
    parser.add_argument('--action-menu-command',type=int,help='after opening the action menu, click this native control id')
    parser.add_argument(
        '--capture-action-menu-button-states',action='store_true',
        help='capture normal/hover/pressed states for the resource-279 buttons'
    )
    parser.add_argument('--capture-unit-info-tabs',action='store_true',help='right-click a live actor and capture resource-166 tab text states')
    parser.add_argument(
        '--capture-unit-info-pages',action='store_true',
        help='click every resource-166 tab so the native parent switches pages'
    )
    parser.add_argument(
        '--capture-unit-info-child-surfaces',action='store_true',
        help='capture resource-166 SoldierFace/SoldierChar/Effect paint '
             'surfaces at native 0x47F41B BitBlt time'
    )
    parser.add_argument('--trace-dialog-text',action='store_true',help='trace native HDC text face, metrics and DrawTextEx contents')
    parser.add_argument('--capture-app-menu',action='store_true',help='open and capture APPMENU root/popup states')
    parser.add_argument('--move-test',action='store_true')
    parser.add_argument('--save-test',action='store_true',help='send Ctrl+S once after battle load')
    parser.add_argument('--probe-toolbar',action='store_true',help='click each battle toolbar button once')
    parser.add_argument('--save-command',action='store_true',help='post native save WM_COMMAND 101 once')
    parser.add_argument('--direct-commands',default='',help='comma-separated WM_COMMAND ids sent to the battle root without probing toolbar')
    parser.add_argument('--direct-command-delay',type=float,default=0,help='wait this many seconds after the battle surface appears before opening dialogs')
    parser.add_argument('--direct-command-snapshot-delay',type=float,help='snapshot the battle actor table this many seconds after direct commands')
    parser.add_argument('--seed-inventory',action='store_true',help='seed three native 0x4B0770+0x13 equipment triples before direct commands')
    parser.add_argument('--seed-movement-table',action='store_true',help='seed the verified Data.e5 movement table into 0x4AE4E0 before direct commands')
    parser.add_argument('--trace-list-row-colors',action='store_true',help='trace controller color fields in native 0x464599')
    parser.add_argument('--trace-party-table',action='store_true',help='record native 0x48B350 scenario party identities')
    parser.add_argument('--trace-ai-actions',action='store_true',help='trace native AI effect, attack and damage functions')
    parser.add_argument(
        '--trace-ai-attacks',action='store_true',
        help='trace only AI actor, attack, damage and effect boundaries without Stalker or memory-access monitors'
    )
    parser.add_argument(
        '--trace-ai-attacks-at-confirmation-index',type=int,
        help='install the lightweight AI trace when this player command confirmation opens'
    )
    parser.add_argument(
        '--trace-attack-chance',action='store_true',
        help='trace only ordinary-attack 0x43B50D chance and 0x43BC4B damage results'
    )
    parser.add_argument(
        '--probe-ordinary-pair',metavar='ATTACKER:TARGET',
        help='probe 0x43BC4B base damage for one slot pair at each player boundary'
    )
    parser.add_argument('--trace-rng-calls',action='store_true',help='trace RNG call sites without the heavy AI hooks')
    parser.add_argument('--trace-turn-state',action='store_true',help='trace the native turn/weather state machine without Stalker')
    parser.add_argument(
        '--trace-player-action',action='store_true',
        help='trace the 0x44E1D3 AutoDLL continuation, cursor selection and primary/secondary action branches'
    )
    parser.add_argument(
        '--trace-surface-calls',action='store_true',
        help='trace clipped/captured battlefield surface calls around 0x45218F and 0x47E09B'
    )
    parser.add_argument('--trace-common-writes',action='store_true',help='trace native writes to common +0x12 and the +0x280..+0x2A7 tail')
    parser.add_argument('--trace-name-cache',action='store_true',help='trace 0x407757 character display-name cache formatting')
    parser.add_argument(
        '--trace-character-field',action='append',default=[],
        metavar='INDEX:OFFSET',
        help='trace the supported +0x2D experience writers, e.g. 2:0x2d'
    )
    parser.add_argument(
        '--trace-actor-hp-slot',type=int,
        help='trace native 0x43F6CD HP writes for one battle actor slot'
    )
    parser.add_argument('--trace-weather-write',action='store_true',help='trace only the weather selector and turn-session call sites')
    parser.add_argument('--watch-battle-state-write',action='store_true',help='guard the battle-state page and report writes')
    parser.add_argument(
        '--trace-battle-state-writes',action='store_true',
        help='install the native battle-state write monitor immediately after module load'
    )
    parser.add_argument('--trace-battle-text',action='store_true',help='trace native battle text panel calls, arguments and callers')
    parser.add_argument('--capture-choice-dissolve',action='store_true',help='capture every complete native choice-panel portrait stage from 0x42FD5A')
    parser.add_argument('--invoke-choice-panel',action='store_true',help='with --capture-choice-dissolve, invoke 0x42DE12 after the battle surface is ready instead of waiting for a natural story choice')
    parser.add_argument('--trace-effect-render',action='store_true',help='trace native scene/effect render entry addresses')
    parser.add_argument('--force-unavailable-selected',action='store_true',help='force the resource list availability query false for selected-row capture')
    parser.add_argument('--seed-active-player',action='store_true',help='activate one existing friendly 0x4B2C50 actor for action-menu capture')
    parser.add_argument('--seed-active-slot',type=int,help='prefer this native actor slot for --seed-active-player')
    parser.add_argument('--seed-active-clear-acted',action='store_true',help='clear only actor flag bit 2 for action-menu probing')
    parser.add_argument('--seed-roster-snapshot',help='directory containing native snapshot-roster.bin and snapshot-actors.bin')
    parser.add_argument('--skip-intro',action='store_true')
    parser.add_argument('--background',action='store_true',help='keep Ekd5 windows hidden, mute its sessions on every active render endpoint and avoid foreground activation')
    parser.add_argument('--window-capture',choices=['grab','print','print-full','bitblt','client','none'],default='grab',help='capture backend for periodic game-window images')
    parser.add_argument('--window-size',help='resize the isolated game window to WIDTHxHEIGHT before player selection')
    parser.add_argument('--game-root',type=Path,help='isolated native game runtime directory')
    parser.add_argument('--force-load-dispatch',action='store_true',help='after slot selection, probe native load completion dispatcher')
    parser.add_argument('--complete-load-rpc',action='store_true',help='after slot selection, invoke native 0x41AC86 through the dialog object')
    parser.add_argument('--complete-save-rpc',action='store_true',help='invoke native 0x41AC86 on the save dialog with the requested slot')
    parser.add_argument('--select-load-row-rpc',action='store_true',help='after slot selection, invoke native 0x464E1F row selection and let its notification chain load')
    parser.add_argument('--capture-loaded-runtime',action='store_true',help='dump mode/map, actor, globals and 0x4AF490 world state after load')
    parser.add_argument('--capture-new-game-runtime',action='store_true',help='dump runtime state when the post-story battle toolbar and map label appear')
    parser.add_argument('--trace-actor-table',action='store_true',help='record active battle actors once per observer second')
    parser.add_argument('--capture-battle-frame',action='store_true',help='save the loaded native battle window for visual differentials')
    parser.add_argument('--capture-target-resource-banks',action='store_true',help='dump the live 0x4AE4C8 surface and 0x4AEB50 palette banks after the battle surface appears')
    parser.add_argument('--invoke-target-resource-panel',action='store_true',help='invoke native 0x450984 for one visible friendly actor and dump the rendered 0x6900 surface')
    parser.add_argument(
        '--invoke-unit-information-row',nargs='?',const=1,type=int,
        default=None,
        help='invoke native 0x441488 with this row mode (default 1 when the flag has no value) and report its current surface diff'
    )
    parser.add_argument('--target-panel-object-id',type=int,default=0,help='object id passed to 0x450984')
    parser.add_argument('--target-panel-source-slot',type=int,choices=range(0x73),help='active controlled actor slot used as the 0x4404BD source instead of the first active slot')
    parser.add_argument('--target-panel-effect-id',type=int,default=0,help='effect or item id passed to 0x441488')
    parser.add_argument(
        '--invoke-full-action-preview',action='store_true',
        help='force the non-first-slot diagnostic through the full 0x441488 input loop'
    )
    parser.add_argument('--target-panel-hp-change',type=int,default=1,help='0x450984 HP delta argument')
    parser.add_argument('--target-panel-mp-change',type=int,default=0,help='0x450984 MP delta argument')
    parser.add_argument('--target-panel-status-change',type=int,default=0,help='0x450984 status delta argument')
    parser.add_argument('--target-panel-item-growth-0',type=int,default=0,help='0x450984 first item-growth argument')
    parser.add_argument('--target-panel-item-growth-1',type=int,default=0,help='0x450984 second item-growth argument')
    parser.add_argument('--target-panel-final-flag',type=int,default=0,help='0x450984 final four/eight-tick flag')
    parser.add_argument('--capture-battle-sequence-count',type=int,default=0,help='number of loaded battle frames to save')
    parser.add_argument('--capture-battle-sequence-interval',type=float,default=.2,help='seconds between battle sequence frames')
    parser.add_argument('--allow-non-battle-load',action='store_true',help='record a successful story/campaign load without requiring battle dimensions')
    parser.add_argument('--trace-story-load',action='store_true',help='trace the story script queue after a non-battle save load')
    parser.add_argument('--post-load-command',type=int,help='post this WM_COMMAND after the completed load snapshot')
    parser.add_argument('--post-load-snapshot-delay',type=float,default=20,help='wait this many seconds before the post-command snapshot')
    parser.add_argument('--post-load-followup-command',type=int,help='post this WM_COMMAND after the first post-load snapshot')
    parser.add_argument('--post-load-followup-delay',type=float,default=0,help='wait this many seconds after the first post-load snapshot before the follow-up command')
    parser.add_argument('--post-load-followup-snapshot-delay',type=float,default=20,help='wait this many seconds after the follow-up command before its snapshot')
    parser.add_argument('--post-player-command',type=int,help='post this WM_COMMAND after the campaign first-player snapshot')
    parser.add_argument('--post-player-command-delay',type=float,default=0,help='wait this many seconds after the first-player snapshot before posting the command')
    parser.add_argument('--post-player-command-direct',action='store_true',help='post the command directly to the root WM_COMMAND handler instead of synthesizing a toolbar click')
    parser.add_argument('--post-player-command-retry-delay',type=float,default=0,help='if nonzero, retry an unacknowledged post-player command after this many seconds')
    parser.add_argument('--post-player-snapshot-delay',type=float,default=30,help='wait this many seconds after the post-player command before its snapshot')
    parser.add_argument(
        '--post-player-followup-command',type=int,
        help='post this WM_COMMAND after the first post-player snapshot'
    )
    parser.add_argument(
        '--post-player-followup-delay',type=float,default=0,
        help='seconds to wait before the post-player follow-up command'
    )
    parser.add_argument(
        '--post-player-followup-snapshot-delay',type=float,default=30,
        help='seconds to wait after the follow-up command before its snapshot'
    )
    parser.add_argument(
        '--post-player-followup-count',type=int,default=1,
        help='repeat the post-player follow-up command/snapshot this many times'
    )
    parser.add_argument(
        '--stop-after-post-player-followups',action='store_true',
        help='exit as soon as the final requested follow-up snapshot is written'
    )
    parser.add_argument(
        '--require-post-player-turn-advance',action='store_true',
        help='defer each post-player snapshot until the native turn byte advances'
    )
    parser.add_argument(
        '--post-player-command-no-confirmation',action='store_true',
        help='allow turn-advance stability without a confirmation dialog'
    )
    parser.add_argument(
        '--post-player-stable-samples',type=int,default=3,
        help='with --require-post-player-turn-advance, require this many equal native turn/RNG/actor samples before accepting a snapshot'
    )
    parser.add_argument(
        '--raw-player-snapshot',action='store_true',
        help='capture player-turn regions by raw ReadProcessMemory access'
    )
    parser.add_argument(
        '--post-player-command-via-send-message',action='store_true',
        help='deliver WM_COMMAND synchronously if PostMessage is not queued'
    )
    parser.add_argument('--post-load-followup-clicks',type=int,default=0,help='send this many explicit battle-advance clicks after the follow-up command')
    parser.add_argument('--post-load-followup-click-interval',type=float,default=5,help='seconds between explicit follow-up battle clicks')
    parser.add_argument('--post-load-followup-send-message',action='store_true',help='also deliver synchronous mouse messages to the battle window')
    parser.add_argument('--force-native-input-window',action='store_true',help='activate 0x4B6A68 on the game input thread before 0x4263C5 polls it')
    parser.add_argument('--disable-native-exception-trace',action='store_true',help='do not install the Frida exception callback during long native gameplay runs')
    parser.add_argument('--seed-rng',type=lambda value:int(value,0),help='set native 0x48ECD4 immediately before the post-load command')
    parser.add_argument(
        '--seed-new-game-rng',type=lambda value:int(value,0),
        help='set native 0x48ECD4 when the new-game battle runtime becomes ready')
    args=parser.parse_args()
    character_trace_fields=[]
    for specification in args.trace_character_field:
        try:
            index_text,offset_text=specification.split(':',1)
            index,offset=int(index_text,0),int(offset_text,0)
        except (ValueError,TypeError):
            parser.error(f'invalid --trace-character-field {specification!r}')
        if not 0<=index<0x200 or offset!=0x2d:
            parser.error(f'--trace-character-field out of range: {specification!r}')
        character_trace_fields.append([index,offset])
    # A non-battle save loads a campaign scene, not the S00 deployment branch.
    # Its controlled actors are therefore not guaranteed to occupy slots
    # 15/16/17. Treat the explicit campaign-load path as opting into the
    # party-derived readiness predicate when story advancement is requested.
    if (args.allow_non_battle_load and args.advance_story_until_player
            and not args.campaign_player_ready):
        args.campaign_player_ready=True
    # Campaign readiness is gated by the AutoDLL continuation loop. Install the
    # actor-input trace automatically whenever a player selection is requested;
    # otherwise the Frida flag can never become true and the observer falls
    # through to an unbounded unrelated EEX poll.
    if (args.select_player_slot is not None
            and not args.trace_player_action):
        args.trace_player_action=True
    # Requesting party candidates explicitly requires the campaign sortie
    # control to open resource 236 first. Auto-enable that existing input path
    # so a long story run cannot stop on the four-command campaign screen.
    if (args.select_party_candidates is not None
            and not args.open_party_by_toolbar):
        args.open_party_by_toolbar=True
    if (args.select_party_candidates is not None
            and not args.confirm_loaded_party):
        # Selecting the requested cards is a prepare-only operation unless the
        # same transaction confirms the native dialog. Without this, the
        # observer remains on the enabled confirm button indefinitely.
        args.confirm_loaded_party=True
    game_base=0;input_cursor_address=0;load_opened=False;slot_selected=False;save_slot_selected=False;load_confirmed=False;save_confirmed=False;native_slot=None;move_tested=False;direct_sent=False;battle_root_hwnd=0;post_load_command_sent=False;post_player_command_sent=False;post_player_command_sent_at=0;post_player_command_retries=0;post_player_turn_before=None;post_player_rng_before=None;post_player_snapshot_taken=False;post_player_followup_index=0;post_player_followup_command_sent=False;post_player_followup_command_sent_at=0;post_player_followup_command_retries=0;post_player_followup_turn_before=None;post_player_followup_rng_before=None;post_player_followup_snapshot_taken=False;post_player_command_confirmed=False;post_player_followup_command_confirmed=False;post_player_followup_confirmation_count=0;post_player_followup_confirmation_deferred=False;post_player_followup_terminal_confirmation=False;post_player_stability_key=None;post_player_stability_signature=None;post_player_stability_samples=0;player_action_trace_stopped=False;ai_attack_trace_at_confirmation_installed=False;post_load_confirmations=set();battle_sequence_captured=False;battle_loaded_for_capture=False
    party_dialog_last_seen_at=0.0
    party_dialog=None
    windows=[]
    party_confirmation_sent=False
    requested_window_size=None
    if args.window_size:
        requested_window_size=tuple(
            int(value) for value in args.window_size.lower().split('x',1)
        )
        if (len(requested_window_size)!=2
                or min(requested_window_size)<100):
            raise ValueError('window size must be WIDTHxHEIGHT')
    window_resized=False
    select_actor_table_oracle=None
    if args.select_player_actor_table_oracle:
        select_actor_table_oracle=Path(
            args.select_player_actor_table_oracle
        ).read_bytes()
        if len(select_actor_table_oracle)!=0x73*0x24:
            raise ValueError('selection actor-table oracle must be 4140 bytes')
    battle_ready=False;battle_surface_detected=False;native_battle_ready=False;save_init_ready=False;snapshot_taken=False
    target_resource_banks_captured=False
    target_resource_panel_invoked=False
    target_resource_panel_due=None
    new_game_player_ready=False;new_game_player_ready_at=0
    new_game_player_snapshot_taken=False
    new_game_player_final_snapshot_taken=False
    new_game_player_selection_done=False
    new_game_action_path_observed=False
    new_game_action_loop_active=False
    story_choice_panel_active=False
    story_choice_panel_character=None
    story_choice_surface=None
    story_battle_text_wait_active=False
    story_battle_text_wait_generation=0
    native_battle_text_rendered=False
    last_battle_text_click_generation=-1
    battle_text_candidate_index=0
    campaign_player_stability_signature=None
    campaign_player_stability_samples=0
    campaign_player_gate_signature=None
    campaign_player_pending_signature=None
    battle_phase_transition_active=False
    last_battle_phase_turn=0
    last_battle_phase_enemy=0
    new_game_player_phase_ready=False
    new_game_player_miss_recorded=False
    new_game_selection_gate_wait_at=0
    last_story_presentation_activity=time.time()
    last_battle_action_activity=time.time()
    unit_action_capture_until=0
    unit_action_capture_pending=False
    unit_action_source_count=0
    unit_action_capture_index=0
    unit_action_capture_active=False
    unit_action_capture_prefix='sequence'
    requested_unit_actions=[]
    for action_item in args.invoke_unit_actions.split(','):
        action_item=action_item.strip()
        if not action_item:continue
        parts=action_item.split(':')
        if len(parts) not in (2,3):
            raise ValueError(f'invalid unit action {action_item!r}')
        requested_unit_actions.append((
            int(parts[0]),int(parts[1]),
            int(parts[2]) if len(parts)==3 else None
        ))
    requested_unit_actions_done=not requested_unit_actions
    capture_game_root_hwnd=0
    movement_table_seeded=False;battle_surface_detected_at=0
    direct_snapshot_due=None;direct_snapshot_label=''
    last_eex_activity=time.time()
    start_new_requested=args.start_new;eex_observed=False
    roster_snapshot_seeded=False
    settings_states_scheduled=False;save_list_states_scheduled=False;action_menu_tested=False
    action_menu_delay_until=None;action_menu_scheduled=False
    unit_info_states_scheduled=False
    dialog_list_states_scheduled=False;app_menu_tested=False
    dismissed_media_errors=set()
    loaded_party_confirmed=False;party_character_table_captured=False
    party_sort_trace_started=False;party_sort_paint_requested=False
    party_sort_hover_sent=False
    party_state_captures=set()
    party_open_sent=False;party_open_last_sent_at=0
    story_started=False;story_started_at=0;story_target_missing_recorded=False
    last_story_advance=0;last_battle_text_advance=0;last_choice_advance=0
    story_command_sent=False
    story_click_x,story_click_y=map(int,args.advance_story_click.split(','))
    story_choice_x,story_choice_y=map(
        int,args.advance_story_choice_click.split(',')
    )
    output=WORKSPACE/'analysis'/('live-startup-'+time.strftime('%Y%m%d-%H%M%S'))
    output.mkdir(parents=True)
    lab=(args.game_root or ORIGINAL_ROOT/'analysis/runtime-game').resolve()
    device=frida.get_local_device()
    user=ctypes.windll.user32
    user.SendMessageW.argtypes=[
        wintypes.HWND,wintypes.UINT,wintypes.WPARAM,wintypes.LPARAM
    ]
    user.SendMessageW.restype=ctypes.c_ssize_t
    kernel=ctypes.windll.kernel32
    isolated=None
    audio_mute_process=None
    if args.background:
        isolated=spawn_on_isolated_desktop(
            user,kernel,lab/'Ekd5.exe',lab
        )
    if isolated is not None:
        pid=isolated['pid']
    else:
        pid=device.spawn([str(lab/'Ekd5.exe')],cwd=str(lab))
    if args.background:
        audio_mute_process=subprocess.Popen(
            [
                'powershell','-NoProfile','-NonInteractive',
                '-ExecutionPolicy','Bypass','-File',
                str(WORKSPACE/'tools/mute-windows-process-audio.ps1'),
                '-ProcessId',str(pid),'-IncludeProcessTree',
                '-LogPath',str(output/'audio-mute.log')
            ],
            stdin=subprocess.DEVNULL,stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,creationflags=0x08000000,
        )
    session=None;detached=threading.Event()
    user.GetWindowThreadProcessId.argtypes=[wintypes.HWND,ctypes.POINTER(wintypes.DWORD)]
    user.GetWindowTextW.argtypes=[wintypes.HWND,wintypes.LPWSTR,ctypes.c_int]
    user.GetWindowRect.argtypes=[wintypes.HWND,ctypes.POINTER(wintypes.RECT)]
    user.GetDlgCtrlID.argtypes=[wintypes.HWND]
    user.GetDlgItem.argtypes=[wintypes.HWND,ctypes.c_int]
    user.GetDlgItem.restype=wintypes.HWND
    user.IsWindowVisible.argtypes=[wintypes.HWND]
    user.IsWindowVisible.restype=wintypes.BOOL
    user.GetWindowLongW.argtypes=[wintypes.HWND,ctypes.c_int]
    user.GetWindowLongW.restype=wintypes.LONG
    user.GetClientRect.argtypes=[
        wintypes.HWND,ctypes.POINTER(wintypes.RECT)
    ]
    user.GetClientRect.restype=wintypes.BOOL
    user.ClientToScreen.argtypes=[
        wintypes.HWND,ctypes.POINTER(wintypes.POINT)
    ]
    user.ClientToScreen.restype=wintypes.BOOL
    user.SetCursorPos.argtypes=[ctypes.c_int,ctypes.c_int]
    user.SetCursorPos.restype=wintypes.BOOL
    user.MoveWindow.argtypes=[
        wintypes.HWND,ctypes.c_int,ctypes.c_int,ctypes.c_int,
        ctypes.c_int,wintypes.BOOL
    ]
    user.MoveWindow.restype=wintypes.BOOL
    user.PostMessageW.argtypes=[wintypes.HWND,wintypes.UINT,
                                wintypes.WPARAM,wintypes.LPARAM]
    user.PostMessageW.restype=wintypes.BOOL
    kernel.OpenProcess.argtypes=[wintypes.DWORD,wintypes.BOOL,wintypes.DWORD]
    kernel.OpenProcess.restype=wintypes.HANDLE
    kernel.ReadProcessMemory.argtypes=[wintypes.HANDLE,ctypes.c_void_p,
                                       ctypes.c_void_p,ctypes.c_size_t,
                                       ctypes.POINTER(ctypes.c_size_t)]
    kernel.WriteProcessMemory.argtypes=[wintypes.HANDLE,ctypes.c_void_p,
                                        ctypes.c_void_p,ctypes.c_size_t,
                                        ctypes.POINTER(ctypes.c_size_t)]
    kernel.CloseHandle.argtypes=[wintypes.HANDLE]
    kernel.TerminateProcess.argtypes=[wintypes.HANDLE,wintypes.UINT]
    kernel.TerminateProcess.restype=wintypes.BOOL
    def read_game_memory(address,size):
        handle=kernel.OpenProcess(0x0038,False,pid)
        if not handle:raise OSError('OpenProcess failed')
        buffer=ctypes.create_string_buffer(size);read=ctypes.c_size_t()
        try:
            if not kernel.ReadProcessMemory(handle,ctypes.c_void_p(address),buffer,
                                            size,ctypes.byref(read)):
                raise OSError('ReadProcessMemory failed')
            return buffer.raw[:read.value]
        finally:
            kernel.CloseHandle(handle)
    def write_game_memory(address,data):
        handle=kernel.OpenProcess(0x0038,False,pid)
        if not handle:raise OSError('OpenProcess failed')
        raw=bytes(data)
        buffer=ctypes.create_string_buffer(raw,len(raw));written=ctypes.c_size_t()
        try:
            if not kernel.WriteProcessMemory(handle,ctypes.c_void_p(address),buffer,
                                             len(raw),ctypes.byref(written)):
                raise OSError('WriteProcessMemory failed')
            return written.value
        finally:
            kernel.CloseHandle(handle)
    def capture_raw_player_state(prefix):
        regions={
            'characters':(0xa1b68,0x9000),
            'common':(0xb0770,0x2a8),
            'actor-records':(0xb2c50,0x73*0x24),
            'state':(0xb3d08,0x4f2),
            'map-view':(0xb4250,0x54),
            'battle-globals':(0xb3d08,0x930)
        }
        files={}
        for name,(offset,size) in regions.items():
            filename=f'{prefix}{name}.bin'
            (output/filename).write_bytes(
                read_game_memory(game_base+offset,size)
            )
            files[name]=filename
        state=read_game_memory(game_base+0xb3d08,0x24)
        dimensions=read_game_memory(game_base+0xb422c,2)
        return {
            'width':dimensions[0] if len(dimensions)>0 else 0,
            'height':dimensions[1] if len(dimensions)>1 else 0,
            'map':state[0] if state else 0,
            'raw':files
        }
    def seed_movement_table():
        nonlocal movement_table_seeded
        rules=json.loads((WORKSPACE/'data/rules/terrain-movement.json').read_text(
            encoding='utf-8'))
        size=0x40*0x3c
        table=bytearray(read_game_memory(game_base+0xae4e0,size))
        if len(table)!=size:
            table.extend([0xff]*(size-len(table)))
        for row in rules:
            for terrain,cost in enumerate(row['costs']):
                table[row['movementType']*0x3c+0x1e+terrain]=cost&0xff
        written=write_game_memory(game_base+0xae4e0,table)
        record(dict(event='seed-movement-table',address=hex(game_base+0xae4e0),
                    bytes_written=written,rows=len(rules)))
        movement_table_seeded=True
    def actor_client_point(slot):
        actor=read_game_memory(game_base+0xb2c50+slot*0x24,0x24)
        view=read_game_memory(game_base+0xb4250+4,8)
        camera_x=int.from_bytes(view[0:4],'little',signed=True)
        camera_y=int.from_bytes(view[4:8],'little',signed=True)
        x=actor[6];y=actor[7]
        return {'slot':slot,'x':x,'y':y,'status':actor[0x0c],
                'hp':int.from_bytes(actor[0x10:0x14],'little'),
                'clientX':(x-int(camera_x/0x30))*0x30+0x18,
                'clientY':0x38+(y-int(camera_y/0x30))*0x30+0x18}
    def party_identities():
        raw=read_game_memory(game_base+0x8b350,4*16)
        identities=[]
        for offset in range(0,len(raw),4):
            value=int.from_bytes(raw[offset:offset+4],'little')
            if value==0xffff:break
            identities.append(value&0xfff)
        return identities
    def active_player_client_point():
        table=read_game_memory(game_base+0xb2c50,0x73*0x24)
        view=read_game_memory(game_base+0xb4250+4,8)
        camera_x=int.from_bytes(view[0:4],'little',signed=True)
        camera_y=int.from_bytes(view[4:8],'little',signed=True)
        controlled=set(party_identities())
        # New-game S00 does not populate the campaign party table. Its
        # controlled actors are the deployment slots observed by 0x42B95E,
        # not identities 0/15/16/17.
        fallback_slots={0,15,16,17} if not controlled else set()
        if args.select_player_slot is not None:
            fallback_slots.add(args.select_player_slot)
        for slot in range(0x73):
            actor=table[slot*0x24:(slot+1)*0x24]
            identity=int.from_bytes(actor[0:4],'little')&0xfff
            if (controlled and identity not in controlled
                    and slot not in fallback_slots):continue
            if not controlled and slot not in fallback_slots:continue
            if actor[0x0c]!=2 or actor[5]>=0x23:continue
            hp=int.from_bytes(actor[0x10:0x14],'little')
            if hp<=0:continue
            x=actor[6];y=actor[7]
            return {'slot':slot,'identity':identity,'x':x,'y':y,
                    'status':2,'hp':hp,
                'clientX':(x-int(camera_x/0x30))*0x30+0x18,
                'clientY':0x38+(y-int(camera_y/0x30))*0x30+0x18}
        # Resource-166 inspection is read-only. If controller membership is
        # unavailable in the current script phase, use the first visible
        # non-enemy living actor so the UI probe can still capture its dialog.
        for slot in range(0x73):
            actor=table[slot*0x24:(slot+1)*0x24]
            if actor[5]>=0x23 or actor[0x0c]!=2:continue
            hp=int.from_bytes(actor[0x10:0x14],'little')
            if hp<=0:continue
            x=actor[6];y=actor[7]
            return {'slot':slot,'identity':int.from_bytes(
                actor[0:4],'little')&0xfff,'x':x,'y':y,
                'status':2,'hp':hp,'controlSource':'native-friendly-fallback',
                'clientX':(x-int(camera_x/0x30))*0x30+0x18,
                'clientY':0x38+(y-int(camera_y/0x30))*0x30+0x18}
        return {'slot':-1,'status':0,'hp':0,'clientX':24,'clientY':80}
    def seed_active_player():
        table=read_game_memory(game_base+0xb2c50,0x73*0x24)
        controlled=set(party_identities())
        fallback_slots={0,15,16,17} if not controlled else set()
        if args.select_player_slot is not None:
            fallback_slots.add(args.select_player_slot)
        candidates=[]
        for slot in range(0x73):
            actor=table[slot*0x24:(slot+1)*0x24]
            if actor[5]>=0x23 or actor[6]>=40 or actor[7]>=40:continue
            hp=int.from_bytes(actor[0x10:0x14],'little')
            identity=int.from_bytes(actor[0:4],'little')&0xfff
            candidates.append({'slot':slot,'identity':identity,
                               'controlled':(
                                   identity in controlled
                                   or slot in fallback_slots
                               ),
                               'x':actor[6],'y':actor[7],
                               'status':actor[0x0c],'hp':hp,
                               'flags':actor[0x0d]})
        candidates.sort(key=lambda row:(row['x']==0 and row['y']==0,
                                         row['status']!=2,row['hp']<=0,
                                         not row['controlled'],
                                         bool(row['flags']&0x0e),
                                         row['slot']))
        if not candidates:
            record(dict(event='seed-active-player-error',
                        stage='no-friendly-candidates',
                        party_identities=sorted(controlled)))
            return None
        chosen=next((
            candidate for candidate in candidates
            if candidate['slot']==args.seed_active_slot
        ),candidates[0])
        if not chosen['controlled'] and args.load_slot is not None:
            # actionMenuFocused skips the optional party-table trace. The
            # explicit seed-active-player probe may therefore use the native
            # first-friendly actor as a deterministic UI target, while
            # recording that this was a probe fallback rather than claiming
            # controller membership.
            chosen=dict(chosen,controlled=True,
                        controlSource='native-friendly-actor-fallback')
        if chosen['controlled']:
            address=game_base+0xb2c50+chosen['slot']*0x24
            flags_before=read_game_memory(address+0x0d,1)[0]
            if chosen['status']==2 and chosen['hp']>0:
                flags_after=(flags_before&~0x02
                             if args.seed_active_clear_acted
                             else flags_before)
                if flags_after!=flags_before:
                    write_game_memory(address+0x0d,bytes((flags_after,)))
            else:
                write_game_memory(address+0x0c,b'\x02\x00\x00\x00')
                if chosen['hp']<=0:
                    write_game_memory(address+0x10,(1).to_bytes(4,'little'))
                flags_after=flags_before&~0x0e
                write_game_memory(address+0x0d,bytes((flags_after,)))
            result=actor_client_point(chosen['slot'])
            record(dict(event='seed-active-player',slot=chosen['slot'],
                        point=result,flags_before=flags_before,
                        flags_after=flags_after,
                        party_identities=sorted(controlled),
                        candidates=candidates[:12]))
            return result
        record(dict(event='seed-active-player-error',
                    stage='no-controlled-actor',
                    party_identities=sorted(controlled),
                    candidates=candidates[:20]))
        return None
    def seed_roster_snapshot():
        nonlocal roster_snapshot_seeded
        if not args.seed_roster_snapshot or roster_snapshot_seeded:return
        folder=Path(args.seed_roster_snapshot)
        if not folder.is_absolute():folder=WORKSPACE/folder
        roster=(folder/'snapshot-roster.bin').read_bytes()
        actors=(folder/'snapshot-actors.bin').read_bytes()
        result=script.exports_sync.load_roster_snapshot(
            list(roster),list(actors)
        )
        roster_snapshot_seeded=True
        record(dict(event='seed-roster-snapshot',
                    source=str(folder.relative_to(WORKSPACE))
                    if folder.is_relative_to(WORKSPACE) else str(folder),
                    rosterBytes=len(roster),actorBytes=len(actors),
                    friendly=len(result['friendly']),
                    enemy=len(result['enemy']),rows=result))
    def bring_to_front(hwnd):
        current=kernel.GetCurrentThreadId()
        target=user.GetWindowThreadProcessId(hwnd,None)
        foreground=user.GetForegroundWindow()
        foreground_thread=user.GetWindowThreadProcessId(foreground,None)
        attached=user.AttachThreadInput(current,target,True) if target else False
        foreground_attached=(user.AttachThreadInput(current,foreground_thread,True)
                             if foreground_thread and foreground_thread!=target else False)
        try:
            user.ShowWindow(hwnd,5)
            user.BringWindowToTop(hwnd)
            user.SetForegroundWindow(hwnd)
            user.SetActiveWindow(hwnd)
            user.SetFocus(hwnd)
            time.sleep(.15)
        finally:
            if foreground_attached:
                user.AttachThreadInput(current,foreground_thread,False)
            if attached:user.AttachThreadInput(current,target,False)
    def move_window_offscreen(hwnd):
        user.SetWindowPos(
            hwnd,0,-32000,-32000,0,0,
            0x0001|0x0004|0x0010,  # NOSIZE | NOZORDER | NOACTIVATE
        )
    def park_window(hwnd):
        # Hiding a native AVI/game window stops its presentation and can make
        # the original process exit. Keep the message pump and painting alive,
        # but park the visible top-level window outside the desktop.
        user.ShowWindow(hwnd,4)
        move_window_offscreen(hwnd)
    def find_main_menu_start_control():
        candidates=[]
        def inspect(hwnd,_):
            owner=wintypes.DWORD()
            user.GetWindowThreadProcessId(hwnd,ctypes.byref(owner))
            if owner.value!=pid:return True
            button=user.GetDlgItem(hwnd,1027)
            if not button:return True
            cls=ctypes.create_unicode_buffer(128)
            user.GetClassNameW(button,cls,128)
            if cls.value!='Button':return True
            title=ctypes.create_unicode_buffer(256)
            user.GetWindowTextW(hwnd,title,256)
            rect=wintypes.RECT();user.GetWindowRect(hwnd,ctypes.byref(rect))
            candidates.append({
                'parent':int(hwnd),'button':int(button),
                'parentTitle':title.value,
                'rect':[rect.left,rect.top,rect.right,rect.bottom]
            })
            return True
        user.EnumWindows(callback_type(inspect),0)
        return candidates[0] if candidates else None
    def find_game_root():
        candidates=[]
        def inspect(hwnd,_):
            owner=wintypes.DWORD()
            user.GetWindowThreadProcessId(hwnd,ctypes.byref(owner))
            if owner.value!=pid:return True
            title=ctypes.create_unicode_buffer(256)
            cls=ctypes.create_unicode_buffer(128)
            user.GetWindowTextW(hwnd,title,256)
            user.GetClassNameW(hwnd,cls,128)
            if cls.value!='\u4e09\u56fd\u5fd7\u66f9\u64cd\u4f20':
                return True
            rect=wintypes.RECT();user.GetWindowRect(hwnd,ctypes.byref(rect))
            candidates.append({
                'hwnd':int(hwnd),'title':title.value,
                'class_name':cls.value,
                'rect':[rect.left,rect.top,rect.right,rect.bottom]
            })
            return True
        user.EnumWindows(callback_type(inspect),0)
        return candidates[0] if candidates else None
    def battle_text_window_state(target):
        # Read the native battle-text/practice window state without pixels.
        rows=[]
        def inspect(hwnd,_):
            owner=wintypes.DWORD()
            user.GetWindowThreadProcessId(hwnd,ctypes.byref(owner))
            if owner.value!=pid:
                return True
            cls=ctypes.create_unicode_buffer(128)
            user.GetClassNameW(hwnd,cls,128)
            if cls.value not in {'Practice','PracMesBox'}:
                return True
            style=user.GetWindowLongW(hwnd,-16)
            rows.append({
                'hwnd':int(hwnd),'kind':cls.value,
                'visible':bool(user.IsWindowVisible(hwnd)),
                'wsVisible':bool(style & 0x10000000)
            })
            return True
        user.EnumChildWindows(target['hwnd'],callback_type(inspect),0)
        return {
            'visible':any(row['visible'] for row in rows),
            'windows':rows
        }
    def battle_input_surface_ready():
        target=find_game_root()
        if target is None:
            return False
        return not battle_text_window_state(target)['visible']
    def pulse_native_left_button(client_x,client_y):
        # The isolated desktop has no foreground HWND, so hardware
        # mouse_event/PostMessage do not produce the native 1 -> 3 button edge
        # observed by 0x4263C5. Emulate that host input edge only at an
        # explicitly gated story/selection point, then restore the resting 3
        # state used by the original input record.
        primed=script.exports_sync.prime_choice_input(
            int(client_x),int(client_y),1
        )
        time.sleep(.25)
        record_address=int(str(primed['record']),16)
        released=write_game_memory(
            record_address+0x28,
            (3).to_bytes(4,'little',signed=True)
        )
        return {
            'client':[client_x,client_y],
            'releaseBytes':released,
            'pressed':primed
        }
    def actor_player_rows_match(current,oracle):
        if len(current)!=0x73*0x24 or len(oracle)!=0x73*0x24:
            return False
        controlled_slots={0,15,16,17}
        if args.select_player_slot is not None:
            controlled_slots.add(args.select_player_slot)
        for slot in controlled_slots:
            start=slot*0x24
            if current[start:start+0x24]!=oracle[start:start+0x24]:
                return False
        return True
    def action_menu_window_state():
        # Resource 279 is a native #32770 dialog with the four command
        # controls observed by the action-menu verifier.  A fresh selection
        # oracle is only meaningful while that dialog is absent; otherwise a
        # stray story click may already have opened the menu.
        dialogs=[]
        required_controls={1287,1288,1289,1291}
        def inspect(hwnd,_):
            owner=wintypes.DWORD()
            user.GetWindowThreadProcessId(hwnd,ctypes.byref(owner))
            if owner.value!=pid or not user.IsWindowVisible(hwnd):
                return True
            cls=ctypes.create_unicode_buffer(128)
            user.GetClassNameW(hwnd,cls,128)
            if cls.value!='#32770':
                return True
            control_ids=set()
            def inspect_control(child,_):
                control_ids.add(int(user.GetDlgCtrlID(child)))
                return True
            user.EnumChildWindows(
                hwnd,callback_type(inspect_control),0
            )
            rect=wintypes.RECT()
            user.GetWindowRect(hwnd,ctypes.byref(rect))
            dialogs.append({
                'hwnd':int(hwnd),
                'rect':[rect.left,rect.top,rect.right,rect.bottom],
                'controlIds':sorted(control_ids),
                'isActionMenu':required_controls.issubset(control_ids)
            })
            return True
        user.EnumWindows(callback_type(inspect),0)
        return {
            'visible':any(row['isActionMenu'] for row in dialogs),
            'windows':dialogs
        }
    callback_type=ctypes.WINFUNCTYPE(wintypes.BOOL,wintypes.HWND,wintypes.LPARAM)
    with (output/'events.jsonl').open('w',encoding='utf-8') as log:
        log_lock=threading.Lock()
        def capture_unit_action_sequence(hwnd):
            nonlocal unit_action_capture_active,unit_action_capture_index,unit_action_capture_prefix
            if isolated is not None:
                if not user.SetThreadDesktop(isolated['desktop']):
                    unit_action_capture_active=False
                    return
            deadline=time.time()+1.5
            try:
                while time.time()<deadline and unit_action_capture_index<48:
                    if (args.capture_unit_action_runtime_snapshots
                            and (args.capture_unit_action_runtime_snapshot_unit
                                 is None
                                 or unit_action_capture_prefix.split('-')[0]==
                                     str(args.capture_unit_action_runtime_snapshot_unit))
                            and (args.capture_unit_action_runtime_snapshot_action
                                 is None
                                 or unit_action_capture_prefix.split('-')[1]==
                                     str(args.capture_unit_action_runtime_snapshot_action))
                            and unit_action_capture_index<3):
                        try:
                            snapshot_prefix=(
                                f'action-{unit_action_capture_prefix}-'
                                f'frame-{unit_action_capture_index:03d}-pre-'
                            )
                            snapshot_result=script.exports_sync.snapshot(
                                snapshot_prefix
                            )
                            record(dict(
                                event='native-unit-action-runtime-snapshot',
                                index=unit_action_capture_index,timing='pre',
                                prefix=snapshot_prefix,
                                result=snapshot_result
                            ))
                        except Exception as exc:
                            record(dict(
                                event='native-unit-action-runtime-snapshot-error',
                                index=unit_action_capture_index,timing='pre',
                                error=repr(exc)
                            ))
                    image=capture_window(hwnd,args.window_capture)
                    name=(
                        f'native-unit-action-{unit_action_capture_prefix}-'
                        f'{unit_action_capture_index:03d}.png'
                    )
                    image.save(output/name)
                    record(dict(
                        event='native-unit-action-capture',
                        index=unit_action_capture_index,
                        capture=name,size=list(image.size)
                    ))
                    if (args.capture_unit_action_runtime_snapshots
                            and (args.capture_unit_action_runtime_snapshot_unit
                                 is None
                                 or unit_action_capture_prefix.split('-')[0]==
                                     str(args.capture_unit_action_runtime_snapshot_unit))
                            and (args.capture_unit_action_runtime_snapshot_action
                                 is None
                                 or unit_action_capture_prefix.split('-')[1]==
                                     str(args.capture_unit_action_runtime_snapshot_action))
                            and unit_action_capture_index<3):
                        try:
                            snapshot_prefix=(
                                f'action-{unit_action_capture_prefix}-'
                                f'frame-{unit_action_capture_index:03d}-post-'
                            )
                            snapshot_result=script.exports_sync.snapshot(
                                snapshot_prefix
                            )
                            record(dict(
                                event='native-unit-action-runtime-snapshot',
                                index=unit_action_capture_index,timing='post',
                                prefix=snapshot_prefix,
                                result=snapshot_result
                            ))
                        except Exception as exc:
                            record(dict(
                                event='native-unit-action-runtime-snapshot-error',
                                index=unit_action_capture_index,timing='post',
                                error=repr(exc)
                            ))
                    unit_action_capture_index+=1
                    time.sleep(.03)
            except Exception as exc:
                record(dict(
                    event='native-unit-action-capture-error',
                    error=repr(exc)
                ))
            finally:
                unit_action_capture_active=False
        def record(item,data=None):
            nonlocal native_slot,battle_ready,native_battle_ready,save_init_ready,last_eex_activity,eex_observed,new_game_player_ready,new_game_player_ready_at,new_game_player_snapshot_taken,new_game_player_final_snapshot_taken,new_game_player_selection_done,new_game_action_path_observed,new_game_action_loop_active,story_choice_panel_active,story_choice_panel_character,story_choice_surface,story_battle_text_wait_active,story_battle_text_wait_generation,native_battle_text_rendered,battle_phase_transition_active,last_battle_phase_turn,last_battle_phase_enemy,new_game_player_phase_ready,new_game_player_miss_recorded,new_game_selection_gate_wait_at,last_story_presentation_activity,last_battle_action_activity,unit_action_capture_until,unit_action_capture_index,unit_action_capture_active,unit_action_capture_prefix,unit_action_capture_pending,unit_action_source_count
            payload=item.get('payload',{})
            timestamped=payload if isinstance(payload,dict) and payload else item
            timestamped.setdefault('observedAt',time.time())
            if str(payload.get('event','')).startswith('eex'):
                last_eex_activity=time.time();eex_observed=True
            if payload.get('event') in {'native-entry','native-return'}:
                try:
                    if int(payload.get('rva',-1)) in {
                        0x38308,0x3ad1c,0x44d427,0x44e851,0x44eec5,
                        0x3dde3,0x3d538,0x4541a9,0x4d092
                    }:
                        last_battle_action_activity=time.time()
                except (TypeError,ValueError):
                    pass
            if payload.get('event')=='native-entry' and payload.get('rva')==0x1ad06:
                native_slot=int(payload['arg0'],16)
            if payload.get('event')=='native-return' and payload.get('rva')==0x4d092:
                battle_ready=True;native_battle_ready=True
            if (payload.get('event')=='native-action-path-enter'
                    and payload.get('label') in {'43dde3','43d538','4541a9'}):
                new_game_action_path_observed=True
            if (payload.get('event')=='native-player-action'
                    and payload.get('label')=='autodll-continuation'):
                new_game_action_loop_active=True
                last_battle_action_activity=time.time()
            if payload.get('event')=='native-player-action-return':
                new_game_action_loop_active=False
                last_battle_action_activity=time.time()
            if (args.capture_unit_action_frames
                    and payload.get('event')=='native-surface-trace'
                    and payload.get('name')=='unit-action-animation'):
                unit_action_capture_prefix=(
                    str(payload.get('unitId',-1))+'-'+
                    str(payload.get('actionType',-1))
                )
                unit_action_capture_index=0
                unit_action_capture_pending=True
            if (args.capture_unit_action_frames
                    and payload.get('event')=='native-unit-action-frame'
                    and (payload.get('backtrace') or [None])[0]!='0x3ec16'
                    and unit_action_capture_pending
                    and not unit_action_capture_active
                    and capture_game_root_hwnd):
                unit_action_capture_pending=False
                unit_action_capture_active=True
                threading.Thread(
                    target=capture_unit_action_sequence,
                    args=(capture_game_root_hwnd,),daemon=True
                ).start()
            if payload.get('event')=='story-choice-panel-enter':
                story_choice_panel_active=True
                story_choice_panel_character=payload.get('characterIndex')
                story_choice_surface=[
                    payload.get('surfaceWidth'),payload.get('surfaceHeight')
                ]
                last_story_presentation_activity=time.time()
            if payload.get('event')=='story-choice-panel-return':
                story_choice_panel_active=False
                story_choice_panel_character=None
                last_story_presentation_activity=time.time()
            if payload.get('event') in {
                'story-battle-text-wait-enter',
                'native-battle-text-input-wait',
                'native-story-wait-enter'
            }:
                story_battle_text_wait_active=True
                story_battle_text_wait_generation+=1
                last_story_presentation_activity=time.time()
            if payload.get('event') in {
                'story-battle-text-wait-return',
                'native-story-wait-return'
            }:
                story_battle_text_wait_active=False
                native_battle_text_rendered=False
                last_story_presentation_activity=time.time()
            if payload.get('event')=='native-battle-text-enter':
                native_battle_text_rendered=True
                last_story_presentation_activity=time.time()
            if payload.get('event')=='battle-phase-transition':
                battle_phase_transition_active=True
                last_battle_phase_turn=int(payload.get('turn',0))
                last_battle_phase_enemy=int(payload.get('enemy',0))
                last_story_presentation_activity=time.time()
            if payload.get('event')=='battle-phase-transition-return':
                battle_phase_transition_active=False
                if (last_battle_phase_turn>=2
                        and last_battle_phase_enemy==0):
                    new_game_player_phase_ready=True
                last_story_presentation_activity=time.time()
            if payload.get('event')=='save-buffer-init-followup' and payload.get('save_buffer') not in (None,'0x0','0x00000000'):
                save_init_ready=True
            auto_confirm_wrapper=(
                (args.confirm_load and not load_confirmed)
                or args.confirm_save or args.cancel_save
            )
            if payload.get('event')=='confirm-wrapper-enter' and auto_confirm_wrapper:
                command=7 if args.cancel_save else 6
                target=int(payload['hwnd'],16)
                payload['confirmation_action']=dict(
                    command=command,method='resource-340-child-button',
                    scheduled=True,target=target
                )
                threading.Thread(
                    target=dismiss_confirmation,
                    args=(target,command,args.background),
                    daemon=True
                ).start()
            if data is not None and payload.get('event')=='runtime-snapshot':
                kind=payload['kind']
                if kind not in {
                    'roster','characters','common','actors','actor-records',
                    'terrain','state','artwork','map-view','effect-table',
                    'scene-palette','display-palette','battle-objects',
                    'occupancy','marker-layer','working-surface'
                }:raise ValueError('Unknown snapshot kind')
                prefix=payload.get('prefix','')
                name=f'{prefix}snapshot-{kind}.bin';(output/name).write_bytes(data);payload['dump']=name
            if data is not None and payload.get('event')=='native-ui-pattern-dump':
                name='native-ui-button-pattern-48x48.bin'
                (output/name).write_bytes(data);payload['dump']=name
            if (data is not None
                    and payload.get('event')==
                    'native-unit-action-frame-buffer'):
                try:
                    width=int(payload['width'])
                    height=int(payload['height'])
                    raw=bytes(data)
                    if len(raw)!=width*height:
                        raise ValueError(
                            f'action blit has {len(raw)} bytes, expected '
                            f'{width*height}'
                        )
                    name=(
                        f"native-unit-action-blit-{payload['unitId']}-"
                        f"{payload['actionType']}-{payload['blitIndex']:04d}.bin"
                    )
                    (output/name).write_bytes(raw)
                    payload['binary']=name
                except Exception as exc:
                    payload['buffer_error']=repr(exc)
            if (data is not None
                    and payload.get('event') in {
                        'native-unit-action-blit-source',
                        'native-unit-action-final-source',
                    }):
                width=int(payload['width'])
                height=int(payload['height'])
                raw=bytes(data)
                if len(raw)==width*height:
                    prefix=(
                        'native-unit-action-final-source-'
                        if payload.get('event')=='native-unit-action-final-source'
                        else 'native-unit-action-source-'
                    )
                    name=(
                        prefix+
                        f'{unit_action_source_count:04d}.bin'
                    )
                    (output/name).write_bytes(raw)
                    payload['binary']=name
                    unit_action_source_count+=1
            if data is not None and payload.get('event')=='choice-native-surface':
                try:
                    stage=int(payload['stage'])
                    width=int(payload['width']);height=int(payload['height'])
                    raw=bytes(data)
                    if len(raw)!=width*height:
                        raise ValueError(f'surface has {len(raw)} bytes, expected {width*height}')
                    stem=f'choice-surface-stage-{stage:02d}.png'
                    (output/f'choice-surface-stage-{stage:02d}.bin').write_bytes(raw)
                    palette=payload['palette']
                    if len(palette)<1024:raise ValueError('surface palette is truncated')
                    rgb=[]
                    for index in range(256):
                        blue,green,red=palette[index*4:index*4+3]
                        rgb.extend((red,green,blue))
                    indexed=Image.frombytes('P',(width,height),raw)
                    indexed.putpalette(rgb)
                    indexed.convert('RGB').save(output/stem)
                    flipped=indexed.transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert('RGB')
                    flipped.save(output/f'choice-surface-stage-{stage:02d}-flipped.png')
                    payload['surface']=stem
                    payload['surfaceFlipped']=f'choice-surface-stage-{stage:02d}-flipped.png'
                except Exception as exc:
                    payload['surface_error']=repr(exc)
            if data is not None and payload.get('event')=='native-range-surface':
                try:
                    stage=str(payload.get('stage','initial'))
                    stem=('native-range-surface' if stage=='initial'
                          else f'native-range-surface-{stage}')
                    width=int(payload['width']);height=int(payload['height'])
                    raw=bytes(data)
                    if len(raw)!=width*height:
                        raise ValueError(f'surface has {len(raw)} bytes, expected {width*height}')
                    (output/f'{stem}.bin').write_bytes(raw)
                    palette=payload['palette']
                    rgb=[]
                    for index in range(256):
                        blue,green,red=palette[index*4:index*4+3]
                        rgb.extend((red,green,blue))
                    indexed=Image.frombytes('P',(width,height),raw)
                    indexed.putpalette(rgb)
                    indexed.convert('RGB').save(output/f'{stem}.png')
                    indexed.transpose(Image.Transpose.FLIP_TOP_BOTTOM).convert(
                        'RGB'
                    ).save(output/f'{stem}-flipped.png')
                    payload['surface']=f'{stem}.png'
                    payload['surfaceFlipped']=f'{stem}-flipped.png'
                    payload['binary']=f'{stem}.bin'
                except Exception as exc:
                    payload['surface_error']=repr(exc)
            if (data is not None
                    and payload.get('event')==
                    'native-action-preview-return-surface'):
                try:
                    mode=int(payload.get('rowMode',-1))
                    stem=f'native-action-preview-return-surface-mode{mode}'
                    width=int(payload['width']);height=int(payload['height'])
                    raw=bytes(data)
                    if len(raw)!=width*height:
                        raise ValueError(
                            f'preview return surface has {len(raw)} bytes, '
                            f'expected {width*height}'
                        )
                    (output/f'{stem}.bin').write_bytes(raw)
                    palette=payload['palette']
                    rgb=[]
                    for index in range(256):
                        blue,green,red=palette[index*4:index*4+3]
                        rgb.extend((red,green,blue))
                    indexed=Image.frombytes('P',(width,height),raw)
                    indexed.putpalette(rgb)
                    indexed.convert('RGB').save(output/f'{stem}.png')
                    indexed.transpose(
                        Image.Transpose.FLIP_TOP_BOTTOM
                    ).convert('RGB').save(output/f'{stem}-flipped.png')
                    payload['surface']=f'{stem}.png'
                    payload['surfaceFlipped']=f'{stem}-flipped.png'
                    payload['binary']=f'{stem}.bin'
                except Exception as exc:
                    payload['surface_error']=repr(exc)
            if payload.get('event')=='unit-information-row-window-ready':
                try:
                    root=find_game_root()
                    hwnd=int(root['hwnd']) if root is not None else int(capture_game_root_hwnd)
                    if not hwnd:
                        raise RuntimeError('game root window is missing')
                    rect=None
                    if root is not None:
                        rect=root['rect']
                    else:
                        native_rect=wintypes.RECT()
                        user.GetWindowRect(hwnd,ctypes.byref(native_rect))
                        rect=[
                            native_rect.left,native_rect.top,
                            native_rect.right,native_rect.bottom
                        ]
                    capture_error=None
                    try:
                        image=capture_window(hwnd,args.window_capture)
                    except Exception as exc:
                        capture_error=repr(exc)
                        image=ImageGrab.grab(window=hwnd)
                    path=output/'unit-information-row-window.png'
                    image.save(path)
                    def capture_full_client_after_row():
                        try:
                            try:
                                delayed_image=capture_window(hwnd,args.window_capture)
                            except Exception:
                                delayed_image=ImageGrab.grab(window=hwnd)
                            delayed_path=output/'unit-information-row-full-window.png'
                            delayed_image.save(delayed_path)
                            record(dict(event='unit-information-row-full-window',
                                image=delayed_path.name,size=list(delayed_image.size)))
                        except Exception as exc:
                            record(dict(event='unit-information-row-full-window-error',
                                error=repr(exc)))
                    threading.Timer(0.15,capture_full_client_after_row).start()
                    payload['window']=dict(
                        hwnd=hex(hwnd),rect=rect,
                        image=path.name,size=list(image.size),
                        fallback_error=capture_error
                    )
                except Exception as exc:
                    payload['window_error']=repr(exc)
            if data is not None and payload.get('event')=='unit-information-row-native-window':
                try:
                    width=int(payload['width']);height=int(payload['height'])
                    raw=bytes(data)
                    if len(raw)!=width*height*4:
                        raise ValueError(
                            f'native window has {len(raw)} bytes, expected '
                            f'{width*height*4}'
                        )
                    image=Image.frombuffer(
                        'RGB',(width,height),raw,'raw','BGRX',0,1
                    )
                    path=output/'unit-information-row-window.png'
                    image.save(path)
                    payload['image']=path.name
                    hwnd=int(payload.get('hwnd') or capture_game_root_hwnd or 0)
                    if hwnd:
                        def capture_full_client_after_native_row():
                            try:
                                delayed=script.exports_sync.capture_client_window(hwnd)
                                delayed_width=int(delayed['width'])
                                delayed_height=int(delayed['height'])
                                delayed_raw=bytes(delayed['bytes'])
                                delayed_image=Image.frombuffer(
                                    'RGB',(delayed_width,delayed_height),
                                    delayed_raw,'raw','BGRX',0,1
                                )
                                delayed_path=output/'unit-information-row-full-window.png'
                                delayed_image.save(delayed_path)
                                record(dict(event='unit-information-row-full-window',
                                    image=delayed_path.name,size=list(delayed_image.size)))
                            except Exception as exc:
                                record(dict(event='unit-information-row-full-window-error',
                                    error=repr(exc)))
                        threading.Timer(0.15,capture_full_client_after_native_row).start()
                except Exception as exc:
                    payload['image_error']=repr(exc)
            if data is not None and payload.get('event')=='unit-information-text-window':
                try:
                    width=int(payload['width']);height=int(payload['height'])
                    raw=bytes(data)
                    if len(raw)!=width*height*4:
                        raise ValueError(
                            f'native text window has {len(raw)} bytes, expected '
                            f'{width*height*4}'
                        )
                    image=Image.frombuffer(
                        'RGB',(width,height),raw,'raw','BGRX',0,1
                    )
                    index=int(payload['index'])
                    path=output/f'unit-information-text-frame-{index:02d}.png'
                    image.save(path)
                    payload['image']=path.name
                except Exception as exc:
                    payload['image_error']=repr(exc)
            if data is not None and payload.get('event')=='unit-info-child-surface':
                try:
                    width=int(payload['width']);height=int(payload['height'])
                    raw=bytes(data)
                    if len(raw)!=width*height*4:
                        raise ValueError(
                            f'native child surface has {len(raw)} bytes, '
                            f'expected {width*height*4}'
                        )
                    image=Image.frombuffer(
                        'RGB',(width,height),raw,'raw','BGRX',0,1
                    )
                    index=int(payload['index'])
                    class_name=str(payload['className'])
                    tab=int(payload.get('tab',-1))
                    name=(f'native-unit-info-child-blit-{index:04d}-'
                          f'tab{tab}-{class_name}.png')
                    image.save(output/name)
                    payload['image']=name
                except Exception as exc:
                    payload['image_error']=repr(exc)
            if data is not None and payload.get('event')=='unit-info-child-resource':
                try:
                    container=str(payload['container'])
                    index=int(payload['index'])
                    suffix='unit-mov' if container=='UNIT_MOV.E5' else 'hitarea'
                    name=(f'native-unit-info-child-resource-{suffix}-'
                          f'{index:04d}.bin')
                    (output/name).write_bytes(bytes(data))
                    payload['data']=name
                except Exception as exc:
                    payload['data_error']=repr(exc)
            choice_capture_event=payload.get('event')
            if (args.capture_choice_dissolve and choice_capture_event in {
                    'choice-dissolve-frame','choice-panel-background',
                    'choice-row-pressed'}):
                try:
                    root_hwnd=capture_game_root_hwnd
                    if not root_hwnd:
                        root=find_game_root()
                        root_hwnd=int(root['hwnd']) if root is not None else 0
                    if root_hwnd:
                        if choice_capture_event=='choice-dissolve-frame':
                            stage=int(payload.get('stage',0))
                            name=f'choice-dissolve-stage-{stage:02d}.png'
                        elif choice_capture_event=='choice-panel-background':
                            name='choice-panel-background.png'
                        else:
                            name='choice-row-pressed.png'
                        capture_errors=[]
                        for method in ('print','bitblt'):
                            try:
                                capture_window(root_hwnd,method).save(output/name)
                            except Exception as exc:
                                capture_errors.append(f'{method}: {exc!r}')
                            else:
                                payload['capture']=name
                                payload['capture_method']=method
                                payload['window_hwnd']=root_hwnd
                                break
                        else:
                            payload['capture_error']='; '.join(capture_errors)
                    else:
                        payload['capture_error']='game root missing'
                except Exception as exc:
                    payload['capture_error']=repr(exc)
            with log_lock:
                log.write(json.dumps(item,ensure_ascii=False)+'\n');log.flush()
        if audio_mute_process is not None:
            record(dict(event='native-audio-session-watcher-started',
                        processId=pid,watcherProcessId=audio_mute_process.pid))
        def dismiss_confirmation(parent,command,background):
            time.sleep(.25)
            dialogs=[]
            def find_other_root(hwnd,_):
                owner=wintypes.DWORD();user.GetWindowThreadProcessId(hwnd,ctypes.byref(owner))
                if owner.value!=pid:return True
                if not (user.GetDlgItem(hwnd,6) and user.GetDlgItem(hwnd,7)
                        and user.GetDlgItem(hwnd,1332)):return True
                dialogs.append(hwnd)
                return True
            user.EnumWindows(callback_type(find_other_root),0)
            parent_dialogs=[hwnd for hwnd in dialogs
                if user.GetParent(hwnd)==parent or user.GetWindow(hwnd,4)==parent]
            dialog=(parent_dialogs or dialogs or [None])[0]
            button=user.GetDlgItem(dialog,command) if dialog else None
            result=dict(event='confirmation-dispatch',parent=parent,dialog=dialog,
                        command=command,button=int(button) if button else None,
                        background=background,delivered=False)
            if dialog and button:
                try:
                    rect=wintypes.RECT();user.GetWindowRect(dialog,ctypes.byref(rect))
                    result['rect']=[rect.left,rect.top,rect.right,rect.bottom]
                    image=ImageGrab.grab(window=dialog)
                    image.save(output/f'native-confirm-{command}.png')
                    result['capture']=f'native-confirm-{command}.png'
                    if args.capture_control_states:
                        user.SetFocus(button);time.sleep(.2)
                        ImageGrab.grab(window=dialog).save(
                            output/'native-confirm-focused.png'
                        )
                        user.EnableWindow(button,False);time.sleep(.2)
                        ImageGrab.grab(window=dialog).save(
                            output/'native-confirm-disabled.png'
                        )
                        user.EnableWindow(button,True);time.sleep(.2)
                        try:
                            result['pattern_dump']=script.exports_sync.dumpbuttonpattern()
                        except Exception as exc:
                            result['pattern_dump_error']=repr(exc)
                except OSError as exc:
                    result['capture_error']=str(exc)
                if background:
                    result['delivered']=bool(user.PostMessageW(button,0xF5,0,0))
                else:
                    user.ShowWindow(dialog,5);user.SetForegroundWindow(dialog)
                    time.sleep(.1)
                    rect=wintypes.RECT();user.GetWindowRect(button,ctypes.byref(rect))
                    x=(rect.left+rect.right)//2;y=(rect.top+rect.bottom)//2
                    result['screen']=[x,y]
                    user.SetCursorPos(x,y)
                    if args.capture_control_states:
                        time.sleep(.3)
                        ImageGrab.grab(window=dialog).save(
                            output/'native-confirm-hover.png'
                        )
                        user.mouse_event(2,0,0,0,0);time.sleep(.2)
                        ImageGrab.grab(window=dialog).save(
                            output/'native-confirm-pressed.png'
                        )
                        user.mouse_event(4,0,0,0,0)
                    else:
                        user.mouse_event(2,0,0,0,0);user.mouse_event(4,0,0,0,0)
                    result['delivered']=True
            record(result)
        def capture_unit_info_tabs(main_window):
            try:
                # The direct-open/capture worker runs outside the main observer
                # thread. On the isolated desktop it must bind the same desktop
                # before ImageGrab/PrintWindow can see resource 166.
                if (isolated is not None and not user.SetThreadDesktop(
                        isolated['desktop']
                )):
                    record(dict(
                        event='unit-info-tab-capture-error',
                        stage='set-thread-desktop',
                        error='SetThreadDesktop failed'
                    ))
                    return
                deadline=time.time()+180
                while True:
                    if args.seed_active_player:
                        point=seed_active_player()
                    else:
                        point=active_player_client_point()
                    if (args.capture_unit_info_pages
                            or (point and point.get('status')==2
                                and point.get('hp',0)>0)):
                        break
                    if time.time()>=deadline:
                        record(dict(
                            event='unit-info-tab-capture-error',
                            stage='actor',point=point
                        ))
                        return
                    time.sleep(2)
                # A first-turn banner can still own native input immediately
                # after the actor table becomes visible. Let its animation
                # drain before issuing the unit-context click.
                time.sleep(4)
                direct=None
                if args.capture_unit_info_pages:
                    try:
                        direct=script.exports_sync.open_unit_info_dialog()
                        record(dict(
                            event='unit-info-direct-open',point=point,
                            result=direct
                        ))
                    except Exception as exc:
                        record(dict(
                            event='unit-info-direct-open-error',
                            error=repr(exc)
                        ))
                if direct and direct.get('visible') and direct.get('tab'):
                    tab=int(direct['tab'],0)
                else:
                    bring_to_front(main_window['hwnd'])
                    screen_point=wintypes.POINT(
                        point['clientX'],point['clientY']
                    )
                    user.ClientToScreen(
                        main_window['hwnd'],ctypes.byref(screen_point)
                    )
                    user.SetCursorPos(screen_point.x,screen_point.y)
                    for _ in range(2):
                        user.mouse_event(8,0,0,0,0)
                        time.sleep(.35)
                        user.mouse_event(16,0,0,0,0)
                        time.sleep(.6)
                    user.RedrawWindow.argtypes=[
                        wintypes.HWND,ctypes.c_void_p,wintypes.HANDLE,
                        wintypes.UINT
                    ]
                    found=[]
                    def find_tab(hwnd,_):
                        if user.GetDlgCtrlID(hwnd)!=1029:
                            return True
                        cls=ctypes.create_unicode_buffer(128)
                        user.GetClassNameW(hwnd,cls,128)
                        if cls.value=='SysTabControl32':
                            found.append(hwnd)
                        return True
                    for _ in range(40):
                        found.clear()
                        def inspect_root(root,_):
                            owner=wintypes.DWORD()
                            user.GetWindowThreadProcessId(
                                root,ctypes.byref(owner)
                            )
                            if owner.value==pid:
                                user.EnumChildWindows(
                                    root,callback_type(find_tab),0
                                )
                            return True
                        user.EnumWindows(callback_type(inspect_root),0)
                        if found:break
                        time.sleep(.2)
                    if not found:
                        record(dict(event='unit-info-tab-capture-error',
                                    stage='find-control',point=point))
                        return
                    tab=found[0]
                captures=[]
                for selected in range(5):
                    user.SendMessageW(tab,0x130c,selected,0)
                    user.RedrawWindow(
                        tab,None,None,
                        0x0001|0x0004|0x0080|0x0100
                    )
                    user.UpdateWindow(tab)
                    time.sleep(.3)
                    path=output/f'native-unit-info-tab-selected-{selected}.png'
                    ImageGrab.grab(window=tab).save(path)
                    captures.append(path.name)
                record(dict(event='unit-info-tab-capture',point=point,
                            tab_hwnd=int(tab),captures=captures))
                if args.capture_unit_info_pages:
                    # TCM_SETCURSEL changes only the control. A real item
                    # click sends TCN_SELCHANGE to the resource-166 parent,
                    # which invokes 0x4790DA and swaps the actual child page.
                    # Capture the parent dialog, not the tab strip.
                    user.GetParent.argtypes=[wintypes.HWND]
                    user.GetParent.restype=wintypes.HWND
                    user.GetWindowRect.argtypes=[
                        wintypes.HWND,ctypes.POINTER(wintypes.RECT)
                    ]
                    user.GetWindowRect.restype=wintypes.BOOL
                    user.IsWindowVisible.argtypes=[wintypes.HWND]
                    user.IsWindowVisible.restype=wintypes.BOOL
                    dialog=user.GetParent(tab)
                    if not dialog:
                        raise RuntimeError(
                            'unit-info parent window is unavailable'
                        )

                    def child_snapshot():
                        rows=[]
                        def collect(hwnd,_):
                            rect=wintypes.RECT()
                            user.GetWindowRect(hwnd,ctypes.byref(rect))
                            cls=ctypes.create_unicode_buffer(128)
                            user.GetClassNameW(hwnd,cls,128)
                            text_length=int(user.SendMessageW(hwnd,0x000e,0,0))
                            if text_length>0:
                                text_buffer=ctypes.create_unicode_buffer(
                                    text_length+1
                                )
                                user.SendMessageW(
                                    hwnd,0x000d,text_length+1,
                                    ctypes.addressof(text_buffer)
                                )
                                text=text_buffer.value
                            else:
                                text=''
                            rows.append({
                                'hwnd':int(hwnd),
                                'id':int(user.GetDlgCtrlID(hwnd)),
                                'class':cls.value,
                                'text':text,
                                'visible':bool(user.IsWindowVisible(hwnd)),
                                'rect':[rect.left,rect.top,
                                        rect.right,rect.bottom]
                            })
                            return True
                        user.EnumChildWindows(
                            dialog,callback_type(collect),0
                        )
                        return rows

                    def capture_page(selected):
                        if selected==4:
                            try:
                                record(dict(
                                    event='unit-info-traits-page-initialize',
                                    selected=selected,
                                    result=script.exports_sync
                                        .initialize_unit_info_traits_page()
                                ))
                            except Exception as exc:
                                record(dict(
                                    event='unit-info-traits-page-initialize-error',
                                    selected=selected,error=repr(exc)
                                ))
                        # Custom-painted child windows can retain their cached
                        # surface across a tab switch even though the parent
                        # dialog is repainted. Force each active native custom
                        # child through WM_PAINT before taking the page image;
                        # the Frida 0x47F41B hook records the actual BitBlt
                        # source for portrait/movement/attack-range oracles.
                        custom_windows=[]
                        for child in child_snapshot():
                            if child['class'] not in {
                                    'SoldierFace','SoldierChar','Effect'}:
                                continue
                            previous=bool(user.ShowWindow(child['hwnd'],5))
                            custom_windows.append((child['hwnd'],previous))
                            user.InvalidateRect(child['hwnd'],None,True)
                            user.UpdateWindow(child['hwnd'])
                        time.sleep(.05)
                        path=(output/
                            f'native-unit-info-page-dialog-{selected}.png')
                        last_error=None
                        captured_methods=[]
                        for method in ('grab','bitblt','print'):
                            try:
                                image=capture_window(dialog,method)
                                method_path=(output/
                                    f'native-unit-info-page-dialog-{selected}-'
                                    f'{method}.png')
                                image.save(method_path)
                                captured_methods.append(method_path.name)
                                if not path.exists():
                                    image.save(path)
                            except OSError as exc:
                                last_error=exc
                        if not captured_methods:
                            raise last_error or OSError(
                                'unit-info page capture failed'
                            )
                        background_captures=[]
                        page_candidates=[
                            child for child in child_snapshot()
                            if (child['visible'] and child['class']=='#32770'
                                and child['rect'][2]-child['rect'][0]==144
                                and child['rect'][3]-child['rect'][1]==231)
                        ]
                        if page_candidates:
                            page_window=page_candidates[-1]['hwnd']
                            user.IsChild.argtypes=[wintypes.HWND,wintypes.HWND]
                            user.IsChild.restype=wintypes.BOOL
                            hidden_children=[]
                            for child in child_snapshot():
                                if (not child['visible']
                                        or child['hwnd']==page_window
                                        or not user.IsChild(
                                            page_window,child['hwnd'])):
                                    continue
                                hidden_children.append((
                                    child['hwnd'],
                                    bool(user.ShowWindow(child['hwnd'],0))
                                ))
                            user.InvalidateRect(page_window,None,True)
                            user.UpdateWindow(page_window)
                            for source,prefix in (
                                (page_window,'page'),
                                (dialog,'dialog'),
                            ):
                                try:
                                    name=(f'native-unit-info-background-'
                                          f'{selected}-{prefix}.png')
                                    capture_window(source,'grab').save(output/name)
                                    background_captures.append(name)
                                except OSError:
                                    pass
                            for hwnd,was_visible in hidden_children:
                                if was_visible:user.ShowWindow(hwnd,5)
                            user.InvalidateRect(page_window,None,True)
                            user.UpdateWindow(page_window)
                            record(dict(
                                event='unit-info-background-capture',
                                selected=selected,page=page_window,
                                captures=background_captures,
                                restoredChildren=len(hidden_children)
                            ))
                        rect=wintypes.RECT()
                        if user.GetWindowRect(dialog,ctypes.byref(rect)):
                            try:
                                ImageGrab.grab(bbox=(
                                    rect.left,rect.top,rect.right,rect.bottom
                                )).save(output/
                                    f'native-unit-info-page-screen-{selected}.png'
                                )
                            except OSError:
                                pass
                        for child in child_snapshot():
                            if not child['visible'] or child['class'] not in (
                                    'SoldierChar','Effect'):
                                continue
                            left,top,right,bottom=child['rect']
                            try:
                                ImageGrab.grab(bbox=(
                                    left,top,right,bottom
                                )).save(output/
                                    f'native-unit-info-page-{selected}-'
                                    f'child-{child["id"]}.png'
                                )
                            except OSError:
                                pass
                        if args.capture_unit_info_child_surfaces:
                            group_index=0
                            for child in child_snapshot():
                                if (not child['visible']
                                        or child['class']!='Button'
                                        or child['id']!=65535):
                                    continue
                                for method in ('grab','bitblt','print'):
                                    try:
                                        capture_window(
                                            child['hwnd'],method
                                        ).save(output/
                                            f'native-unit-info-groupbox-'
                                            f'{selected}-{group_index}-'
                                            f'{method}.png')
                                    except OSError:
                                        pass
                                group_index+=1
                            for static_index,child in enumerate(
                                    child_snapshot()):
                                if (not child['visible']
                                        or child['class']!='Static'):
                                    continue
                                name=('native-unit-info-static-'
                                      +str(selected)+'-'
                                      +str(static_index)+'-'
                                      +str(child.get('id'))+'-grab.png')
                                try:
                                    capture_window(child['hwnd'],'grab').save(
                                        output/name
                                    )
                                except OSError:
                                    pass
                            if selected==4:
                                static_ids={
                                    1016,1018,1140,1377,1009,1378,1379,
                                    1380,1446,1447,1448,1449
                                }
                                for static_index,child in enumerate(
                                        child_snapshot()):
                                    if (not child['visible']
                                            or child['class']!='Static'
                                            or child['id'] not in static_ids):
                                        continue
                                    for method in ('grab','print'):
                                        try:
                                            name=(
                                                'native-unit-info-static-4-'
                                                +str(child.get('id'))+'-'
                                                +method+'.png'
                                            )
                                            capture_window(
                                                child['hwnd'],method
                                            ).save(output/name)
                                        except OSError:
                                            pass
                            if selected in (3,4):
                                target=next((child for child in child_snapshot()
                                    if child['visible']
                                    and child['class']=='Static'
                                    and child['id']==1446),None)
                                if target is not None:
                                    hwnd=target['hwnd']
                                    user.GetWindowTextW.argtypes=[
                                        wintypes.HWND,wintypes.LPWSTR,
                                        ctypes.c_int
                                    ]
                                    user.GetWindowTextW.restype=ctypes.c_int
                                    user.SetWindowTextW.argtypes=[
                                        wintypes.HWND,wintypes.LPCWSTR
                                    ]
                                    text_buffer=ctypes.create_unicode_buffer(
                                        512
                                    )
                                    user.GetWindowTextW(hwnd,text_buffer,512)
                                    original_text=text_buffer.value
                                    user.SetWindowTextW(hwnd,'')
                                    user.InvalidateRect(hwnd,None,True)
                                    user.UpdateWindow(hwnd)
                                    try:
                                        name=(f'native-unit-info-static-'
                                              f'background-{selected}-1446.png')
                                        capture_window(hwnd,'grab').save(
                                            output/name
                                        )
                                        capture_window(dialog,'grab').save(
                                            output/f'native-unit-info-static-'
                                            f'background-{selected}-1446-'
                                            'dialog.png'
                                        )
                                    except OSError:
                                        pass
                                    user.SetWindowTextW(hwnd,original_text)
                                    user.InvalidateRect(hwnd,None,True)
                                    user.UpdateWindow(hwnd)
                        for hwnd,was_visible in custom_windows:
                            if not was_visible:
                                user.ShowWindow(hwnd,0)
                        return {'capture':path.name,
                                'methods':captured_methods}

                    def capture_window_state(name):
                        path=output/f'native-unit-info-window-{name}.png'
                        for method in ('grab','bitblt','print'):
                            try:
                                capture_window(dialog,method).save(path)
                                break
                            except OSError:
                                continue
                        else:
                            raise OSError('unit-info window capture failed')
                        rect=wintypes.RECT()
                        if user.GetWindowRect(dialog,ctypes.byref(rect)):
                            try:
                                ImageGrab.grab(bbox=(
                                    rect.left,rect.top,rect.right,rect.bottom
                                )).save(
                                    output/f'native-unit-info-screen-{name}.png'
                                )
                            except OSError:
                                pass
                        return path.name

                    # Establish page zero through the same WM_COMMAND path the
                    # native tab parent handles after TCN_SELCHANGE.
                    user.SendMessageW(tab,0x130c,0,0)
                    user.UpdateWindow(tab)
                    user.SendMessageW(
                        dialog,0x111,(0xFDD9<<16)|0x405,tab
                    )
                    time.sleep(.4)
                    page_captures=[]
                    page_states=[]
                    active_capture=capture_window_state('active')
                    user.SendMessageW(dialog,0x86,0,0)
                    user.RedrawWindow(
                        dialog,None,None,
                        0x0001|0x0004|0x0080|0x0100
                    )
                    user.UpdateWindow(dialog)
                    time.sleep(.2)
                    inactive_capture=capture_window_state('inactive')
                    user.SendMessageW(dialog,0x86,1,0)
                    user.RedrawWindow(
                        dialog,None,None,
                        0x0001|0x0004|0x0080|0x0100
                    )
                    user.UpdateWindow(dialog)
                    page_captures.append(capture_page(0))
                    page_states.append({
                        'selected':0,
                        'current':int(user.SendMessageW(tab,0x130b,0,0)),
                        'children':child_snapshot()
                    })
                    for selected in range(1,5):
                        # These are the measured owner-draw item rectangles used
                        # by the resource-166 capture. Cross-process
                        # TCM_GETITEMRECT can block on this legacy comctl32
                        # subclass, so the verified geometry is the stable
                        # probe input while native hit-testing still owns the
                        # resulting tab change.
                        layout_0=[
                            (2,20,49,18),(51,20,49,18),
                            (100,20,48,18),(2,2,73,18),(75,2,73,18)
                        ]
                        layout_3=[
                            (2,2,49,18),(51,2,49,18),
                            (100,2,48,18),(2,20,73,18),(75,20,73,18)
                        ]
                        current=int(user.SendMessageW(tab,0x130b,0,0))
                        x,y,width,height=(
                            layout_3 if current>=3 else layout_0
                        )[selected]
                        rect=(x,y,x+width,y+height)
                        rect_ready=False
                        click_x=(rect[0]+rect[2])//2
                        click_y=(rect[1]+rect[3])//2
                        client_point=(click_y<<16)|(click_x&0xffff)
                        user.PostMessageW(tab,0x201,1,client_point)
                        time.sleep(.08)
                        user.PostMessageW(tab,0x202,0,client_point)
                        for _ in range(40):
                            if int(user.SendMessageW(tab,0x130b,0,0))==selected:
                                break
                            time.sleep(.05)
                        current=int(user.SendMessageW(tab,0x130b,0,0))
                        selection_source='posted-mouse'
                        if current!=selected:
                            # Background isolated windows do not receive global
                            # cursor activation reliably. Preserve the native
                            # TCN_SELCHANGE path explicitly rather than taking a
                            # screenshot of an unchanged page.
                            user.SendMessageW(tab,0x130c,selected,0)
                            user.SendMessageW(
                                dialog,0x111,
                                (0xFDD9<<16)|0x405,tab
                            )
                            selection_source='tcm-selchange'
                            for _ in range(40):
                                if int(user.SendMessageW(
                                        tab,0x130b,0,0
                                ))==selected:
                                    break
                                time.sleep(.05)
                        time.sleep(.45)
                        page_captures.append(capture_page(selected))
                        page_states.append({
                            'selected':selected,
                            'current':int(user.SendMessageW(tab,0x130b,0,0)),
                            'selectionSource':selection_source,
                            'itemRect':list(rect),'itemRectReady':bool(rect_ready),
                            'children':child_snapshot()
                        })
                    record(dict(
                        event='unit-info-page-capture',point=point,
                        dialog_hwnd=int(dialog),tab_hwnd=int(tab),
                        direct_open=direct,captures=page_captures,
                        windowCaptures=[active_capture,inactive_capture],
                        page_states=page_states
                    ))
                    try:
                        script.exports_sync.close_unit_info_dialog()
                    except Exception:
                        user.ShowWindow(dialog,0)
            except Exception as exc:
                record(dict(event='unit-info-tab-capture-error',
                            stage='capture',error=repr(exc)))
        def capture_settings_states(dialog,controls):
            captures=[]
            try:
                user.SendMessageW.argtypes=[wintypes.HWND,wintypes.UINT,wintypes.WPARAM,wintypes.LPARAM]
                user.SendMessageW.restype=ctypes.c_ssize_t
                by_id={control['id']:control for control in controls}
                dialog_hwnd=dialog['hwnd']
                user.ShowWindow(dialog_hwnd,5);user.SetForegroundWindow(dialog_hwnd)
                time.sleep(.2)
                def capture(name,window=dialog_hwnd):
                    path=output/f'native-settings-{name}.png'
                    last_error=None
                    for method in ('print','bitblt','grab'):
                        try:
                            capture_window(window,method).save(path)
                            break
                        except OSError as exc:
                            last_error=exc
                    else:
                        raise last_error or OSError('settings capture failed')
                    captures.append(name)
                capture('normal')
                checkbox=by_id.get(1036);radio=by_id.get(1033);combo=by_id.get(1488)
                if checkbox:
                    capture('checkbox-control-checked',checkbox['hwnd'])
                    user.SetFocus(checkbox['hwnd']);time.sleep(.2);capture('checkbox-focused')
                    rect=wintypes.RECT();user.GetWindowRect(checkbox['hwnd'],ctypes.byref(rect))
                    x=(rect.left+rect.right)//2;y=(rect.top+rect.bottom)//2
                    user.SetCursorPos(x,y);time.sleep(.2);capture('checkbox-hover')
                    user.SendMessageW(checkbox['hwnd'],0xF3,1,0)
                    time.sleep(.2);capture('checkbox-pressed')
                    capture('checkbox-control-pressed',checkbox['hwnd'])
                    user.SendMessageW(checkbox['hwnd'],0xF3,0,0)
                    user.EnableWindow(checkbox['hwnd'],False);time.sleep(.2)
                    capture('checkbox-disabled');user.EnableWindow(checkbox['hwnd'],True)
                    user.SendMessageW(checkbox['hwnd'],0xF5,0,0)
                    time.sleep(.2);capture('checkbox-unchecked')
                    capture('checkbox-control-unchecked',checkbox['hwnd'])
                    checked=user.SendMessageW(checkbox['hwnd'],0xF0,0,0)
                    record(dict(event='settings-checkbox-state',
                                checked=int(checked)))
                    user.SendMessageW(checkbox['hwnd'],0xF5,0,0)
                    time.sleep(.2)
                if radio:
                    user.SetFocus(radio['hwnd']);time.sleep(.2);capture('radio-focused')
                    user.SendMessageW(radio['hwnd'],0xF3,1,0)
                    time.sleep(.2);capture('radio-pressed')
                    user.SendMessageW(radio['hwnd'],0xF3,0,0)
                    user.EnableWindow(radio['hwnd'],False);time.sleep(.2)
                    capture('radio-disabled');user.EnableWindow(radio['hwnd'],True)
                if combo:
                    user.SetFocus(combo['hwnd']);time.sleep(.2)
                    combo_rect=wintypes.RECT()
                    user.GetWindowRect(combo['hwnd'],ctypes.byref(combo_rect))
                    user.SetCursorPos(combo_rect.right-8,
                        (combo_rect.top+combo_rect.bottom)//2)
                    user.mouse_event(2,0,0,0,0);user.mouse_event(4,0,0,0,0)
                    time.sleep(.3)
                    popup_windows=[]
                    def find_popup(hwnd,_):
                        owner=wintypes.DWORD()
                        user.GetWindowThreadProcessId(hwnd,ctypes.byref(owner))
                        if owner.value==pid and user.IsWindowVisible(hwnd):
                            cls=ctypes.create_unicode_buffer(128)
                            user.GetClassNameW(hwnd,cls,128)
                            popup_rect=wintypes.RECT()
                            user.GetWindowRect(hwnd,ctypes.byref(popup_rect))
                            popup_windows.append({'hwnd':int(hwnd),
                                                  'class_name':cls.value,
                                                  'rect':[popup_rect.left,
                                                          popup_rect.top,
                                                          popup_rect.right,
                                                          popup_rect.bottom]})
                        return True
                    user.EnumWindows(callback_type(find_popup),0)
                    rect=wintypes.RECT();user.GetWindowRect(dialog_hwnd,ctypes.byref(rect))
                    screen_height=user.GetSystemMetrics(1)
                    image=ImageGrab.grab(bbox=(rect.left,rect.top,rect.right,
                                               min(screen_height,rect.bottom+120)))
                    image.save(output/'native-settings-combo-open.png')
                    ImageGrab.grab().save(output/'native-settings-combo-open-full.png')
                    captures.append('combo-open')
                    popup=next((row for row in popup_windows
                                if row['class_name']=='ComboLBox'),None)
                    if popup:
                        left,top,right,bottom=popup['rect']
                        user.SetCursorPos((left+right)//2,top+2+12+6)
                        time.sleep(.3)
                        ImageGrab.grab().save(
                            output/'native-settings-combo-hover-full.png'
                        )
                        captures.append('combo-hover')
                    record(dict(event='settings-combo-open',windows=popup_windows,
                                combo_rect=[combo_rect.left,combo_rect.top,
                                            combo_rect.right,combo_rect.bottom]))
                    user.SetCursorPos(combo_rect.right-8,
                        (combo_rect.top+combo_rect.bottom)//2)
                    user.mouse_event(2,0,0,0,0);user.mouse_event(4,0,0,0,0)
                record(dict(event='settings-state-capture',captures=captures,
                            controls=list(by_id)))
            except Exception as exc:
                record(dict(event='settings-state-capture-error',error=repr(exc),
                            captures=captures))
        def capture_save_list_states(dialog,list_control,label='save'):
            captures=[]
            try:
                user.SendMessageW.argtypes=[wintypes.HWND,wintypes.UINT,wintypes.WPARAM,wintypes.LPARAM]
                user.SendMessageW.restype=ctypes.c_ssize_t
                hwnd=list_control['hwnd']
                bounds=script.exports_sync.row_rect(str(hwnd),0)
                point=wintypes.POINT((bounds[0]+bounds[2])//2,
                                     (bounds[1]+bounds[3])//2)
                user.ClientToScreen(wintypes.HWND(hwnd),ctypes.byref(point))
                if not args.background:
                    user.ShowWindow(dialog['hwnd'],5)
                    user.SetForegroundWindow(dialog['hwnd']);time.sleep(.2)
                def capture(name):
                    ImageGrab.grab(window=dialog['hwnd']).save(
                        output/f'native-{label}-list-{name}.png'
                    )
                    captures.append(name)
                capture('normal')
                if not args.background:user.SetCursorPos(point.x,point.y)
                time.sleep(.3)
                capture('hover')
                if not args.background:user.mouse_event(2,0,0,0,0)
                time.sleep(.2)
                capture('pressed')
                if not args.background:user.mouse_event(4,0,0,0,0)
                time.sleep(.3)
                capture('selected')
                user.SendMessageW(hwnd,0x1013,9,0);time.sleep(.3)
                capture('scrolled')
                user.EnableWindow(hwnd,False);time.sleep(.2)
                capture('disabled');user.EnableWindow(hwnd,True)
                record(dict(event='dialog-list-state-capture',label=label,
                            captures=captures,row_bounds=bounds,
                            screen=[point.x,point.y]))
            except Exception as exc:
                record(dict(event='dialog-list-state-capture-error',label=label,
                            error=repr(exc),captures=captures))
        def ended(reason,crash):
            record(dict(event='detached',reason=reason,crash=str(crash)));detached.set()
        try:
            session=device.attach(pid);session.on('detached',ended)
            handler_map={}
            with (ORIGINAL_ROOT/'analysis/eex/opcode-index.csv').open(encoding='utf-8-sig') as index_file:
                for row in csv.DictReader(index_file):
                    if row.get('handler'):
                        handler_map[int(row['handler'],16)-0x400000]=int(row['opcode'])
            state_write_sites={}
            state_copy_sites={}
            state_write_functions={}
            state_copy_functions={}
            try:
                import pefile
                import capstone
                import re as regex
                pe=pefile.PE(str(lab/'Ekd5.exe'),fast_load=True)
                image_base=pe.OPTIONAL_HEADER.ImageBase
                disassembler=capstone.Cs(
                    capstone.CS_ARCH_X86,capstone.CS_MODE_32
                )
                with (WORKSPACE/'docs/native-main/functions.tsv').open(
                    encoding='utf-8'
                ) as functions_file:
                    next(functions_file,None)
                    for function_line in functions_file:
                        columns=function_line.rstrip('\n').split('\t')
                        if len(columns)<3:
                            continue
                        try:
                            address=int(columns[0],16);size=int(columns[2])
                        except ValueError:
                            continue
                        if size<=0 or size>0x10000:
                            continue
                        data=pe.get_data(address-image_base,size)
                        has_write=False
                        has_copy=False
                        for instruction in disassembler.disasm(data,address):
                            match=regex.search(
                                r'(byte|word|dword) ptr \[(eax|ebx|ecx|edx|esi|edi|ebp) \+ 4\], (.+)$',
                                instruction.op_str
                            )
                            if match:
                                has_write=True
                                width={'byte':1,'word':2,'dword':4}[match.group(1)]
                                state_write_sites[str(
                                    instruction.address-image_base
                                )]=[match.group(2),width,match.group(3)]
                            if (
                                'rep movs' in instruction.mnemonic
                                or 'rep stos' in instruction.mnemonic
                            ):
                                has_copy=True
                                state_copy_sites[str(
                                    instruction.address-image_base
                                )]=instruction.mnemonic
                        if has_write or has_copy:
                            kinds=('/'.join(filter(None,(
                                'write' if has_write else '',
                                'copy' if has_copy else ''
                            ))))
                            state_write_functions[str(
                                address-image_base
                            )]=f'{columns[1]}:{kinds}'
                        if has_copy:
                            state_copy_functions[str(
                                address-image_base
                            )]=f'{columns[1]}:copy'
            except Exception as exc:
                record(dict(event='native-state-write-scan-error',
                            error=repr(exc)))
            script_source='''
const b=Process.mainModule.base;
let lastDialogObject=ptr(0);
let lastButtonPattern=ptr(0);
const globalExport=name => {
  for(const module of Process.enumerateModules()){
    try{return module.getExportByName(name);}catch(_){ }
  }
  throw new Error('export not found: '+name);
};
const captureUnitInfoChildSurfaces=CAPTURE_UNIT_INFO_CHILD_SURFACES;
if(captureUnitInfoChildSurfaces){
  try{
    const user32=Process.getModuleByName('user32.dll');
    const gdi32=Process.getModuleByName('gdi32.dll');
    const windowFromDC=new NativeFunction(
      user32.getExportByName('WindowFromDC'),'pointer',['pointer']
    );
    const getClassNameA=new NativeFunction(
      user32.getExportByName('GetClassNameA'),'int',['pointer','pointer','int']
    );
    const getParent=new NativeFunction(
      user32.getExportByName('GetParent'),'pointer',['pointer']
    );
    const getDlgItem=new NativeFunction(
      user32.getExportByName('GetDlgItem'),'pointer',['pointer','int']
    );
    const sendMessageA=new NativeFunction(
      user32.getExportByName('SendMessageA'),'pointer',
      ['pointer','uint','pointer','pointer']
    );
    const getClientRect=new NativeFunction(
      user32.getExportByName('GetClientRect'),'int',['pointer','pointer']
    );
    const createCompatibleDC=new NativeFunction(
      gdi32.getExportByName('CreateCompatibleDC'),'pointer',['pointer']
    );
    const createCompatibleBitmap=new NativeFunction(
      gdi32.getExportByName('CreateCompatibleBitmap'),'pointer',
      ['pointer','int','int']
    );
    const selectObject=new NativeFunction(
      gdi32.getExportByName('SelectObject'),'pointer',['pointer','pointer']
    );
    const bitBlt=new NativeFunction(
      gdi32.getExportByName('BitBlt'),'int',
      ['pointer','int','int','int','int','pointer','int','int','uint']
    );
    const getDIBits=new NativeFunction(
      gdi32.getExportByName('GetDIBits'),'int',
      ['pointer','pointer','uint','uint','pointer','pointer','uint']
    );
    const deleteObject=new NativeFunction(
      gdi32.getExportByName('DeleteObject'),'int',['pointer']
    );
    const deleteDC=new NativeFunction(
      gdi32.getExportByName('DeleteDC'),'int',['pointer']
    );
    const unitInfoChildClasses={'SoldierFace':true,'SoldierChar':true,
      'Effect':true};
    const selectedUnitInfoTab=hwnd=>{
      let current=hwnd;
      for(let depth=0;depth<8&&!current.isNull();depth++){
        const tab=getDlgItem(current,0x405);
        if(!tab.isNull()){
          return sendMessageA(tab,0x130b,ptr(0),ptr(0)).toInt32();
        }
        current=getParent(current);
      }
      return -1;
    };
    let unitInfoChildSurfaceSequence=0;
    Interceptor.attach(b.add(0x7f41b),{
      onEnter(args){
        this.destination=args[0];
        this.source=args[5];
        this.paintX=args[1].toInt32();
        this.paintY=args[2].toInt32();
        this.paintWidth=args[3].toInt32();
        this.paintHeight=args[4].toInt32();
        this.sourceX=args[6].toInt32();
        this.sourceY=args[7].toInt32();
      },
      onLeave(){
        if(this.destination.isNull()||this.source.isNull()
            ||unitInfoChildSurfaceSequence>=512)return;
        const hwnd=windowFromDC(this.destination);
        if(hwnd.isNull())return;
        const nameBuffer=Memory.alloc(128);
        if(!getClassNameA(hwnd,nameBuffer,128))return;
        const className=nameBuffer.readAnsiString();
        if(!unitInfoChildClasses[className])return;
        const client=Memory.alloc(16);
        if(!getClientRect(hwnd,client))return;
        const width=client.add(8).readS32()-client.add(0).readS32();
        const height=client.add(12).readS32()-client.add(4).readS32();
        if(width<=0||height<=0||width>256||height>256)return;
        const memory=createCompatibleDC(this.destination);
        if(memory.isNull())return;
        const bitmap=createCompatibleBitmap(this.destination,width,height);
        if(bitmap.isNull()){deleteDC(memory);return;}
        const previous=selectObject(memory,bitmap);
        try{
          if(!bitBlt(memory,0,0,width,height,this.source,
              this.sourceX,this.sourceY,0x00cc0020))return;
          const info=Memory.alloc(0x28);
          info.writeU32(0x28);info.add(4).writeS32(width);
          info.add(8).writeS32(-height);info.add(12).writeU16(1);
          info.add(14).writeU16(32);info.add(16).writeU32(0);
          info.add(20).writeU32(width*height*4);
          const pixels=Memory.alloc(width*height*4);
          if(getDIBits(memory,bitmap,0,height,pixels,info,0)!==height)return;
          const index=unitInfoChildSurfaceSequence++;
          send({event:'unit-info-child-surface',index,className,
            hwnd:hwnd.toString(),tab:selectedUnitInfoTab(hwnd),width,height,
            paintX:this.paintX,paintY:this.paintY,
            paintWidth:this.paintWidth,paintHeight:this.paintHeight,
            sourceX:this.sourceX,sourceY:this.sourceY,
            address:b.add(0x7f41b).toString()},
            new Uint8Array(pixels.readByteArray(width*height*4)).buffer);
        }catch(error){
          send({event:'unit-info-child-surface-error',className,
            error:String(error)});
        }finally{
          selectObject(memory,previous);deleteObject(bitmap);deleteDC(memory);
        }
      }
    });
    send({event:'unit-info-child-surface-hooks-installed',
      address:b.add(0x7f41b).toString()});
  }catch(error){
    send({event:'unit-info-child-surface-hook-error',error:String(error)});
  }
}
const traceCommonWrites=TRACE_COMMON_WRITES;
const traceActorHpSlot=TRACE_ACTOR_HP_SLOT;
const traceNameCache=TRACE_NAME_CACHE;
const traceCharacterFields=TRACE_CHARACTER_FIELDS;
if(traceCharacterFields.some(([index,offset])=>offset===0x2d)){
  try{Interceptor.attach(b.add(0x5503f),{onEnter(args){
    try{
      const view=this.context.ecx;
      send({event:'native-center-camera-request',x:args[0].toUInt32()&0xff,
        y:args[1].toUInt32()&0xff,width:view.add(0x14).readU32(),
        height:view.add(0x18).readU32(),cameraX:view.add(4).readU32(),
        cameraY:view.add(8).readU32(),backtrace:Thread.backtrace(
          this.context,Backtracer.ACCURATE
        ).slice(0,12).map(DebugSymbol.fromAddress)});
    }catch(e){send({event:'native-center-camera-request-error',error:String(e)});}
  }});}catch(e){send({event:'native-center-camera-hook-error',error:String(e)});}
  for(const [rva,name] of [[0x8950,'experience-add'],[0x73b8,'level-step']]){
    try{Interceptor.attach(b.add(rva),{onEnter(args){
      try{
        const record=this.context.ecx;
        const base=b.add(0xa1b68),end=base.add(512*0x48);
        if(record.compare(base)<0||record.compare(end)>=0)return;
        const index=record.sub(base).toInt32()/0x48;
        const match=traceCharacterFields.find(candidate=>candidate[0]===index
          &&candidate[1]===0x2d);
        if(!match)return;
        send({event:'native-character-experience-enter',name,rva:'0x'+rva.toString(16),
          index,value:record.add(0x2d).readU8(),argument:args[0].toUInt32(),
          backtrace:Thread.backtrace(this.context,Backtracer.ACCURATE)
            .slice(0,12).map(DebugSymbol.fromAddress)});
      }catch(e){send({event:'native-character-experience-enter-error',error:String(e)});}
    },onLeave(){try{
      const record=this.context.ecx;
      const base=b.add(0xa1b68);
      if(record.compare(base)<0||record.compare(base.add(512*0x48))>=0)return;
      const index=record.sub(base).toInt32()/0x48;
      if(traceCharacterFields.some(candidate=>candidate[0]===index
        &&candidate[1]===0x2d))send({event:'native-character-experience-leave',
          name,index,value:record.add(0x2d).readU8()});
    }catch(e){send({event:'native-character-experience-leave-error',error:String(e)});}
    }});}catch(e){send({event:'native-character-experience-hook-error',name,
      error:String(e)});}
  }
}
if(traceActorHpSlot!==null){
  try{
    Interceptor.attach(b.add(0x3f6cd),{
      onEnter(args){
        try{
          const record=this.context.ecx;
          const actorBase=b.add(0xb2c50);
          const actorEnd=actorBase.add(0x73*0x24);
          if(record.compare(actorBase)<0||record.compare(actorEnd)>=0)return;
          const slot=Math.trunc(record.sub(actorBase).toInt32()/0x24);
          if(slot!==traceActorHpSlot)return;
          this.actorHpRecord=record;
          this.actorHpBefore=record.add(0x10).readU32();
          this.actorHpRequested=args[0].toUInt32();
          this.actorHpCaller='0x'+this.returnAddress.sub(b).toUInt32().toString(16);
        }catch(e){
          send({event:'native-actor-hp-write-error',phase:'enter',error:String(e)});
        }
      },
      onLeave(){
        try{
          const record=this.actorHpRecord;
          if(!record)return;
          send({event:'native-actor-hp-write',slot:traceActorHpSlot,
            before:this.actorHpBefore,requested:this.actorHpRequested,
            after:record.add(0x10).readU32(),caller:this.actorHpCaller,
            rng:b.add(0x8ecd4).readU32()});
        }catch(e){
          send({event:'native-actor-hp-write-error',phase:'leave',error:String(e)});
        }
      }
    });
    Interceptor.attach(b.add(0x3cddd),{
      onEnter(){
        try{
          const record=this.context.ecx;
          const actorBase=b.add(0xb2c50);
          const actorEnd=actorBase.add(0x73*0x24);
          if(record.compare(actorBase)<0||record.compare(actorEnd)>=0)return;
          const slot=Math.trunc(record.sub(actorBase).toInt32()/0x24);
          if(slot!==traceActorHpSlot)return;
          this.actorSettlementRecord=record;
          this.actorSettlementBefore=record.add(0x10).readU32();
        }catch(e){
          send({event:'native-actor-hp-settlement-error',phase:'enter',error:String(e)});
        }
      },
      onLeave(){
        try{
          const record=this.actorSettlementRecord;
          if(!record)return;
          send({event:'native-actor-hp-settlement',slot:traceActorHpSlot,
            before:this.actorSettlementBefore,after:record.add(0x10).readU32(),
            rng:b.add(0x8ecd4).readU32()});
        }catch(e){
          send({event:'native-actor-hp-settlement-error',phase:'leave',error:String(e)});
        }
      }
    });
  }catch(e){
    send({event:'native-actor-hp-hook-error',error:String(e)});
  }
}
let commonWriteMonitor=null,commonWriteCount=0;
function installCommonWriteMonitor(){
  if(!traceCommonWrites||commonWriteMonitor)return {already:Boolean(commonWriteMonitor)};
  const common=b.add(0xb0770),end=common.add(0x2a8),page=b.add(0xb0000);
  commonWriteMonitor=MemoryAccessMonitor.enable([{base:page,size:0x3000}],{onAccess(details){
    try{
      const address=details.address;
      if(details.operation!=='write'||address.compare(common)<0||address.compare(end)>=0)return;
      const offset=address.sub(common).toInt32();
      if(offset!==0x12&&(offset<0x280||offset>=0x2a8))return;
      if(commonWriteCount++>=512)return;
      const available=Math.min(8,end.sub(address).toInt32());
      send({event:'native-common-write',offset,from:details.from.toString(),
        address:address.toString(),
        bytes:Array.from(new Uint8Array(address.readByteArray(available))),
        backtrace:Thread.backtrace(details.context||{},Backtracer.ACCURATE)
          .slice(0,10).map(DebugSymbol.fromAddress)});
    }catch(e){send({event:'native-common-write-error',error:String(e)});}
  }});
  return {base:page.toString(),size:0x3000,common:common.toString(),end:end.toString()};
}
if(traceCommonWrites)installCommonWriteMonitor();
let nameCacheCalls=0;
if(traceNameCache){
  try{Interceptor.attach(b.add(0x7757),{onEnter(){
    if(nameCacheCalls++>=512)return;
    try{
      const record=this.context.ecx;this.nameRecord=record;
      this.nameCaller=this.returnAddress.toString();
      const base=b.add(0xa1b68),end=base.add(512*0x48);
      const inside=record.compare(base)>=0&&record.compare(end)<0;
      send({event:'native-name-cache-enter',record:record.toString(),
        index:inside?record.sub(base).toInt32()/0x48:-1,
        source:inside?Array.from(new Uint8Array(record.add(8).readByteArray(0x2f))):[],
        cached:inside?Array.from(new Uint8Array(record.add(0x37).readByteArray(0x11))):[],
        caller:this.returnAddress.toString()});
    }catch(e){send({event:'native-name-cache-enter-error',error:String(e)});}
  },onLeave(){try{const record=this.nameRecord;const base=b.add(0xa1b68),end=base.add(512*0x48);
    if(record.compare(base)<0||record.compare(end)>=0)return;
    send({event:'native-name-cache-leave',index:record.sub(base).toInt32()/0x48,
      caller:this.nameCaller,
      cached:Array.from(new Uint8Array(record.add(0x37).readByteArray(0x11)))});
  }catch(e){send({event:'native-name-cache-leave-error',error:String(e)});}}});
  }catch(e){send({event:'native-name-cache-hook-error',error:String(e)});}
}
const skipIntro=SKIP_INTRO;
const traceListRowColors=TRACE_LIST_ROW_COLORS;
const traceActionMenu=TRACE_ACTION_MENU;
const captureNativeRangeSurface=CAPTURE_NATIVE_RANGE_SURFACE;
const invokeFullActionPreview=INVOKE_FULL_ACTION_PREVIEW;
const captureUnitActionBlitBuffers=CAPTURE_UNIT_ACTION_BLIT_BUFFERS;
const captureUnitActionBlitUnit=CAPTURE_UNIT_ACTION_BLIT_UNIT;
const captureUnitActionBlitAction=CAPTURE_UNIT_ACTION_BLIT_ACTION;
const traceDialogText=TRACE_DIALOG_TEXT;
const traceBattleText=TRACE_BATTLE_TEXT;
const traceEffectRender=TRACE_EFFECT_RENDER;
const actionMenuFocused=CAPTURE_ACTION_MENU;
const traceTurnState=TRACE_TURN_STATE;
const tracePlayerAction=TRACE_PLAYER_ACTION;
const traceSurfaceCalls=TRACE_SURFACE_CALLS;
const traceWeatherWrite=TRACE_WEATHER_WRITE;
const forceNativeInputWindow=FORCE_NATIVE_INPUT_WINDOW;
let tracePlayerActionHooksEnabled=true;
send({event:'native-input-window-config',
  enabled:forceNativeInputWindow,actionMenuFocused});
const nativeStateWriteSites=STATE_WRITE_SITES;
const nativeStateCopySites=STATE_COPY_SITES;
const nativeStateWriteFunctions=STATE_WRITE_FUNCTIONS;
const nativeStateCopyFunctions=STATE_COPY_FUNCTIONS;
let dialogTextExtentCount=0;
if(traceBattleText){
  let battleTextCount=0;
  const textPanels=[
    [0x2d5f1,'42d5f1'],[0x2cb6d,'42cb6d'],
    [0x5965d,'45965d'],[0x59777,'459777']
  ];
  for(const [rva,label] of textPanels){
    try{Interceptor.attach(b.add(rva),{onEnter(args){
      if(battleTextCount++>=500)return;
      try{
        const p=args[0];
        let text='';try{text=p.isNull()?'':p.readAnsiString(512);}catch(_){ }
        const bytes=[];try{bytes.push(...new Uint8Array(p.readByteArray(64)));}catch(_){ }
        let dialogueEffect;
        if(label==='42d5f1'){
          try{
            const unitId=args[1].toUInt32();
            const character=b.add(0xa1b68).add(unitId*0x48);
            const identity=character.readU16();
            const effects=[];
            for(let index=0;index<0x80;index++){
              const record=b.add(0x9cf68).add(index*0x40);
              const active=record.add(0x28).readU16();
              const recordIdentity=record.add(0x3a).readU16();
              if((active&0x8000)!==0&&recordIdentity===identity){
                effects.push({index,identity:recordIdentity,active,
                  x:record.add(4).readU16(),y:record.add(6).readU16(),
                  pointer:record.add(0x10).readU32()>>>0,
                  screenX:record.add(0x1e).readU16(),
                  screenY:record.add(0x20).readU16(),
                  direction:record.add(0x2e).readU16(),
                  state:record.add(0x30).readU16(),
                  pathBit:record.add(0x3c).readU16(),
                  pathOffset:record.add(0x3e).readU16()});
              }
            }
            dialogueEffect={unitId,identity,effects};
          }catch(error){dialogueEffect={error:String(error)};}
        }
        send({event:'native-battle-text-enter',label,
          text,bytes,arg1:args[1].toString(),arg2:args[2].toString(),
          arg3:args[3].toString(),dialogueEffect,
          backtrace:Thread.backtrace(this.context,Backtracer.ACCURATE)
            .slice(0,8).map(p=>p.toString())});
      }catch(e){send({event:'native-battle-text-error',label,error:String(e)});}
    }});}catch(e){send({event:'native-battle-text-hook-error',label,error:String(e)});}
  }
  try{Interceptor.attach(b.add(0x2c733),{onEnter(){
    send({event:'native-battle-text-input-wait',
      backtrace:Thread.backtrace(this.context,Backtracer.ACCURATE)
        .slice(0,8).map(p=>p.toString())});
  }});}catch(e){send({event:'native-battle-text-hook-error',label:'42c733',error:String(e)});}
}
if(traceEffectRender){
  let effectRenderCount=0;
  let effectSequenceCount=0;
  const effectSequenceRecord=(record)=> {
    if(record.isNull())return undefined;
    return {
      index:record.sub(b.add(0x9cf68)).toInt32()/0x40,
      identity:record.add(0x3a).readU16(),
      active:record.add(0x28).readU16(),
      x:record.add(4).readU16(),
      y:record.add(6).readU16(),
      screenX:record.add(0x1e).readU16(),
      screenY:record.add(0x20).readU16(),
      direction:record.add(0x2e).readU16(),
      state:record.add(0x30).readU16(),
      pathBit:record.add(0x3c).readU16(),
      pathOffset:record.add(0x3e).readU16()
    };
  };
  for(const [rva,label] of [
    [0x29908,'scene-loop'],
    [0x27ff2,'scene-draw'], [0x27a94,'effect-draw'],
    [0x28160,'scene-refresh']
  ]){
    try{Interceptor.attach(b.add(rva),{onEnter(){
      if(effectRenderCount++>=500)return;
      send({event:'native-effect-render-enter',label,
        count:b.add(0x98074).readU16(),
        backtrace:Thread.backtrace(this.context,Backtracer.ACCURATE)
          .slice(0,8).map(p=>p.toString())});
    }});}catch(e){send({event:'native-effect-render-hook-error',label,error:String(e)});}
  }
  try{Interceptor.attach(b.add(0x29c95),{onEnter(){
    if(effectSequenceCount++>=2000)return;
    send({event:'native-effect-sequence-prune-enter',
      thread:this.threadId,
      backtrace:Thread.backtrace(this.context,Backtracer.ACCURATE)
        .slice(0,8).map(p=>p.toString())});
  },onLeave(){
    if(effectSequenceCount>2000)return;
    send({event:'native-effect-sequence-prune-leave',thread:this.threadId});
  }});}catch(e){
    send({event:'native-effect-render-hook-error',label:'429c95',error:String(e)});
  }
  try{Interceptor.attach(b.add(0x2a361),{onEnter(){
    if(effectSequenceCount++>=2000)return;
    const record=this.context.ecx;
    this.effectSequenceRecord=record;
    send({event:'native-effect-sequence-tick-enter',
      thread:this.threadId,record:effectSequenceRecord(record),
      backtrace:Thread.backtrace(this.context,Backtracer.ACCURATE)
        .slice(0,8).map(p=>p.toString())});
  },onLeave(retval){
    if(effectSequenceCount>2000)return;
    send({event:'native-effect-sequence-tick-leave',thread:this.threadId,
      result:retval.toUInt32()>>>0,
      record:effectSequenceRecord(this.effectSequenceRecord)});
  }});}catch(e){
    send({event:'native-effect-render-hook-error',label:'42a361',error:String(e)});
  }
  try{Interceptor.attach(b.add(0x2af50),{onEnter(args){
    if(effectSequenceCount++>=2000)return;
    const record=this.context.ecx;
    let previous;
    try{previous=effectSequenceRecord(record);}catch(_){ }
    send({event:'native-effect-direction-set',
      thread:this.threadId,record:previous,
      value:args[0].toUInt32()&0xffff,
      backtrace:Thread.backtrace(this.context,Backtracer.ACCURATE)
        .slice(0,12).map(p=>p.toString())});
  }});}catch(e){
    send({event:'native-effect-render-hook-error',label:'42af50',error:String(e)});
  }
  send({event:'native-effect-render-hooks-installed'});
}
if(traceWeatherWrite){
  const weatherState=b.add(0xb3d08);
  const weatherSnapshot=()=>Array.from(new Uint8Array(weatherState.readByteArray(0x24)));
  for(const [rva,label] of [
    [0x49f91,'weather-select'], [0x4f053,'turn-command'],
    [0x4eec5,'turn-loop'], [0x0be20,'command-state-write']
  ]){
    try{Interceptor.attach(b.add(rva),{
      onEnter(args){try{
        this.weatherBefore=weatherSnapshot();
        this.weatherRngBefore=b.add(0x8ecd4).readU32();
        send({event:'native-weather-call',phase:'enter',label,rva:'0x'+rva.toString(16),
          thisPointer:this.context.ecx.toString(),edx:this.context.edx.toUInt32(),
          argument:args[0]?args[0].toUInt32():undefined,
          rng:this.weatherRngBefore,state:this.weatherBefore,
          backtrace:Thread.backtrace(this.context,Backtracer.ACCURATE)
            .slice(0,12).map(address=>address.toString())});
      }catch(e){send({event:'native-weather-call-error',phase:'enter',label,error:String(e)});}},
      onLeave(retval){try{
        const after=weatherSnapshot();
        send({event:'native-weather-call',phase:'leave',label,rva:'0x'+rva.toString(16),
          result:retval.toUInt32(),rng:b.add(0x8ecd4).readU32(),state:after,
          changed:this.weatherBefore?.some((value,index)=>value!==after[index])});
      }catch(e){send({event:'native-weather-call-error',phase:'leave',label,error:String(e)});}}
    });}catch(e){send({event:'native-weather-call-error',phase:'attach',label,error:String(e)});}
  }
  let weatherWriterMonitorInstalled=false;
  const startWeatherWriterMonitor=function(copyOnly=true){
    if(!traceWeatherWrite)return {error:'trace-weather-write-disabled'};
    if(weatherWriterMonitorInstalled)return {already:true};
    weatherWriterMonitorInstalled=true;
    let installed=0,failed=[];
    const candidates=copyOnly?nativeStateCopyFunctions:nativeStateWriteFunctions;
    for(const [rvaValue,nameKind] of Object.entries(candidates)){
      const rva=Number(rvaValue);
      try{Interceptor.attach(b.add(rva),{
        onEnter(){
          try{
            this.weatherCandidateBefore=weatherState.add(4).readU8();
            this.weatherCandidateRng=b.add(0x8ecd4).readU32();
            this.weatherCandidateBacktrace=Thread.backtrace(
              this.context,Backtracer.ACCURATE
            ).slice(0,10).map(address=>address.toString());
          }catch(e){this.weatherCandidateBefore=undefined;}
        },
        onLeave(){
          try{
            if(this.weatherCandidateBefore===undefined)return;
            const after=weatherState.add(4).readU8();
            if(after===this.weatherCandidateBefore)return;
            send({event:'native-weather-writer-candidate',rva:'0x'+rva.toString(16),
              functionName:nameKind,from:this.weatherCandidateBefore,to:after,
              rng:this.weatherCandidateRng,backtrace:this.weatherCandidateBacktrace});
          }catch(e){send({event:'native-weather-writer-candidate-error',
            rva:'0x'+rva.toString(16),error:String(e)});}
        }
      });installed++;}catch(e){failed.push(['0x'+rva.toString(16),String(e)]);}
    }
    send({event:'native-weather-writer-monitor-installed',installed,failed,copyOnly});
    return {installed,failed:failed.length,copyOnly};
  };
  globalThis.__startWeatherWriterMonitor=startWeatherWriterMonitor;
}
if(traceTurnState){
  const turnState=b.add(0xb3d08);
  const turnSnapshot=()=>Array.from(new Uint8Array(turnState.readByteArray(0x24)));
  const turnRng=()=>b.add(0x8ecd4).readU32();
  const quietTurnLabels=new Set([
    'state-dword-write','state-byte05-increment','turn-entry-ui-state',
    'turn-entry-state-read','story-queue-dispatch','story-queue-step',
    'story-queue-idle-check','story-queue-run','story-queue-refresh',
    'story-queue-value'
  ]);
  for(const [rva,label] of [
    [0x4eec5,'turn-loop'],[0x4ed93,'turn-entry'],
    [0x4e851,'selection-loop'],[0x4f053,'turn-command'],
    [0x49f91,'weather-select'],[0x23b2f,'weather-effect-controller'],
    [0x4f960,'state-dword-write'],[0x6730,'state-byte05-increment'],
    [0x49eca,'turn-entry-draw-turn'],[0x4ac28,'turn-entry-draw-order'],
    [0x4c601,'turn-entry-story-events'],[0x3c7d6,'turn-entry-status-prelude'],
    [0x3c975,'turn-entry-status-reset'],[0x4df61,'turn-entry-actor-resources'],
    [0x3cddd,'turn-entry-actor-regen'],[0x4e0d9,'turn-entry-strategy-state'],
    [0x49de6,'turn-entry-ui-state'],[0x4f920,'turn-entry-state-read'],
    [0x100a1,'story-queue-dispatch'],[0x1084e,'story-queue-step'],
    [0x10950,'story-queue-idle-check'],[0x180c1,'story-queue-run'],
    [0x7eac4,'story-queue-refresh'],[0x4f7b0,'story-queue-value'],
    [0x4d427,'battle-session-initialize'],[0x4d092,'battle-session-resume']
  ]){
    try{Interceptor.attach(b.add(rva),{
      onEnter(args){try{
        this.turnBefore=turnSnapshot();this.turnRngBefore=turnRng();
        this.turnThis=this.context.ecx;
        const subtleWrite=label==='state-dword-write';
        if(!quietTurnLabels.has(label)||rva===0x4d427||rva===0x4d092||subtleWrite){
          send({event:'native-turn-state',phase:'enter',label,rva:'0x'+rva.toString(16),
            thisPointer:this.context.ecx.toString(),
            rng:this.turnRngBefore,state:this.turnBefore,
            argumentEdx:subtleWrite?this.context.edx.toUInt32():undefined,
            argumentEcx:subtleWrite?this.context.ecx.toUInt32():undefined,
            backtrace:subtleWrite?Thread.backtrace(this.context,Backtracer.ACCURATE)
              .slice(0,12).map(address=>address.toString()):undefined,
            session:{switch:rva===0x4d427||rva===0x4d092?b.add(0x97738).readU32():undefined,
              season:rva===0x4d427||rva===0x4d092?b.add(0x96e21).readU8():undefined,
              weather:rva===0x4d427||rva===0x4d092?b.add(0x96e22).readU8():undefined}});
        }
      }catch(e){send({event:'native-turn-state-error',phase:'enter',label,error:String(e)});}},
      onLeave(retval){try{
        const after=turnSnapshot();
        const changed=this.turnBefore.some((value,index)=>value!==after[index]);
        if(changed||!quietTurnLabels.has(label))send({event:'native-turn-state',phase:'leave',label,rva:'0x'+rva.toString(16),
          thisPointer:this.turnThis.toString(),result:retval.toUInt32()&0xffff,
          rng:turnRng(),state:after,changed});
      }catch(e){send({event:'native-turn-state-error',phase:'leave',label,error:String(e)});}}
    });}catch(e){send({event:'native-turn-state-error',phase:'attach',label,error:String(e)});}
  }
  const tracedStoryCallbacks=new Set();
  function traceStoryCallback(callback,source){
    const key=callback.toString();
    if(tracedStoryCallbacks.has(key))return;
    tracedStoryCallbacks.add(key);
    try{Interceptor.attach(callback,{
      onEnter(){try{
        this.storyBefore=turnSnapshot();this.storyRngBefore=turnRng();
      }catch(e){send({event:'native-story-callback-error',phase:'enter',callback:key,error:String(e)});}},
      onLeave(retval){try{
        const after=turnSnapshot();
        const changed=this.storyBefore.some((value,index)=>value!==after[index]);
        if(changed)send({event:'native-story-callback',phase:'leave',callback:key,source,
          result:retval.toUInt32()&0xffff,rng:turnRng(),state:after,
          changed});
      }catch(e){send({event:'native-story-callback-error',phase:'leave',callback:key,error:String(e)});}}
    });}catch(e){send({event:'native-story-callback-error',phase:'attach',callback:key,error:String(e)});}
  }
  const reportedStoryQueues=new Set();
  for(const [rva,label] of [[0x4c601,'turn-entry-story-events'],[0x180c1,'story-queue-run']]){
    try{Interceptor.attach(b.add(rva),{onEnter(){try{
      const queue=b.add(0x92f90),vtable=queue.readPointer();
      const callbacks=vtable.isNull()?[]:[0,4,8,0xc].map(offset=>
        vtable.add(offset).readPointer()).filter(callback=>!callback.isNull());
      if(!reportedStoryQueues.has(label)){
        reportedStoryQueues.add(label);
        send({event:'native-story-queue-target',label,queue:queue.toString(),
          vtable:vtable.toString(),callbacks:callbacks.map(callback=>callback.toString())});
      }
      for(const callback of callbacks)traceStoryCallback(callback,label);
    }catch(e){send({event:'native-story-queue-target-error',label,error:String(e)});}}});
    }catch(e){send({event:'native-turn-state-error',phase:'queue-attach',label,error:String(e)});}
  }
}
if(tracePlayerAction){
  const actionState=b.add(0xb3d08);
  const actionInput=b.add(0x97fb0);
  let playerActionCount=0;
  let playerActionLoopDepth=0;
  let lastPlayerPollSignature='';
  const actionSnapshot=()=>({
    state:Array.from(new Uint8Array(actionState.readByteArray(0x24))),
    cursor:[actionInput.add(0x18).readS32(),actionInput.add(0x1c).readS32()],
    primary:[actionInput.add(0x28).readS32(),actionInput.add(0x2c).readS32()],
    secondary:[actionInput.add(0x30).readS32(),actionInput.add(0x34).readS32()],
    activeWindow:actionInput.add(4).readPointer().toString(),
    actionWindow:b.add(0xb6a68).readPointer().toString(),
    inputGate:b.add(0xb4234).readU8()
  });
  const sendPlayerAction=(label,extra={})=>{
    if(playerActionCount++>=8192)return;
    try{send(Object.assign({event:'native-player-action',label},actionSnapshot(),extra));}
    catch(e){send({event:'native-player-action-error',label,error:String(e)});}
  };
  for(const [rva,label] of [
    [0x4e1d3,'autodll-continuation'],
    [0x4e26b,'hover-slot-read'],
    [0x4e29c,'hover-slot-changed'],
    [0x4e344,'hover-slot-final'],
    [0x4e3ae,'input-poll'],
    [0x4e3e3,'primary-hover-gate'],
    [0x4e406,'primary-actor-dispatch'],
    [0x4e481,'secondary-gate'],
    [0x4e4ae,'input-transaction-end'],
    [0x4e4b8,'battle-command-state'],
    [0x4e5c8,'state-five-gate']
  ]){
    try{Interceptor.attach(b.add(rva),{
      onEnter(){
        if(!tracePlayerActionHooksEnabled)return;
        try{
          if(label==='autodll-continuation')playerActionLoopDepth++;
          const ebp=this.context.ebp;
          const extra={
            rva:'0x'+(b.add(rva).toUInt32()).toString(16),
            ecx:this.context.ecx.toString(),
            eax:this.context.eax.toUInt32(),
            hoverSlot:ebp.sub(0x14).readU8(),
            primaryResult:ebp.sub(0x18).readS32(),
            actionMenuResult:ebp.sub(0x1c).readS32()
          };
          if(label==='primary-hover-gate'
              ||label==='primary-actor-dispatch'||label==='secondary-gate'
              ||label==='hover-slot-changed'||label==='autodll-continuation'){
            sendPlayerAction(label,extra);
          }
        }catch(e){send({event:'native-player-action-error',label,error:String(e)});}
      },
      onLeave(){
        if(!tracePlayerActionHooksEnabled)return;
        if(label==='autodll-continuation'){
          playerActionLoopDepth=Math.max(0,playerActionLoopDepth-1);
          try{send({event:'native-player-action-return',label});}
          catch(e){send({event:'native-player-action-error',label,error:String(e)});}
        }
      }
    });}catch(e){send({event:'native-player-action-hook-error',label,error:String(e)});}
  }
  try{Interceptor.attach(b.add(0x2c56b),{
    onEnter(){
      if(!tracePlayerActionHooksEnabled)return;
      this.playerPollBefore=actionSnapshot();
    },
    onLeave(retval){try{
      if(!tracePlayerActionHooksEnabled)return;
      if(playerActionLoopDepth===0)return;
      const value=retval.toUInt32()&0xffff;
      const signature=JSON.stringify([
        this.playerPollBefore.primary,this.playerPollBefore.secondary
      ]);
      if(value!==0&&signature!==lastPlayerPollSignature){
        lastPlayerPollSignature=signature;
        sendPlayerAction('input-poll-nonzero',{
          value,before:this.playerPollBefore
        });
      }else if(value===0){
        lastPlayerPollSignature='';
      }
    }catch(e){send({event:'native-player-action-error',label:'input-poll-nonzero',error:String(e)});}}
  });}catch(e){send({event:'native-player-action-hook-error',label:'input-poll-nonzero',error:String(e)});}
send({event:'native-player-action-hooks-installed'});
}
const actorProbeSeen=new Set();
for(const [rva,label] of [
  [0x42669,'effect-state-write'],
  [0x41744,'actor-retirement'],
  [0x44ccf,'duel-facing-toggle'],
  [0x59d8b,'scenario-presentation-link'],
]){
  try{Interceptor.attach(b.add(rva),{onEnter(args){
    const details={event:'native-actor-effect-probe',label,rva:'0x'+rva.toString(16)};
    try{
      if(label==='effect-state-write'){
        const actor=this.context.ecx;
        details.slot=actor.add(4).readU8();
        details.value=args[0].toUInt32()&0xff;
        details.modeBefore=actor.add(0x0e).readU8();
        details.pending=actor.add(8).readU8();
        if(details.modeBefore===details.value)return;
      }else if(label==='actor-retirement'){
        const actor=this.context.ecx;
        details.slot=actor.add(4).readU8();
        details.pending=actor.add(8).readU8();
        details.modeBefore=actor.add(0x0e).readU8();
        details.arg0=args[0].toUInt32();
        details.arg1=args[1].toUInt32();
      }else if(label==='duel-facing-toggle'){
        const record=this.context.ecx;
        details.recordFacing=record.add(0x0e).readU8();
        details.arg0=args[0].toUInt32();
      }else if(label==='scenario-presentation-link'){
        details.unitId=args[0].toUInt32();
        details.mode=args[1].toUInt32()&0xff;
      }
      const probeKey=label+':'+(details.slot??details.unitId??0)+ ':' +(details.value??details.mode??0);
      if(actorProbeSeen.has(probeKey))return;
      actorProbeSeen.add(probeKey);
      details.backtrace=Thread.backtrace(this.context,Backtracer.ACCURATE)
        .slice(0,8).map(address=>address.sub(b).toUInt32()>>>0);
      send(details);
    }catch(error){details.error=String(error);send(details);}
  }});}catch(error){
    send({event:'native-actor-effect-probe-error',label,error:String(error)});
  }
}
if(traceSurfaceCalls){
  let surfaceTraceCount=0;
  let surfaceFrameDepth=0;
  let lastDirtySignature='';
  const surfaceView=()=>{
    const view=b.add(0xb4250);
    return {
      view:[0,4,8,0x14,0x18,0x3c,0x40,0x44,0x48,0x50].map(
        offset=>view.add(offset).readU32()>>>0
      )
    };
  };
  const activeSurface=()=>{
    const layer=b.add(0xbd044).readS32();
    return {
      layer,
      screenWidth:b.add(0xb9220+layer*4).readS32(),
      screenHeight:b.add(0xb9ae0+layer*4).readS32(),
      clip:[0,4,8,0xc].map(
        offset=>b.add(0xbd120+layer*0x10+offset).readS32()
      )
    };
  };
  const moduleCaller=invocation=>{
    const caller=invocation.returnAddress.sub(b).toUInt32();
    return caller>=0&&caller<0x1000000
      ?'0x'+caller.toString(16):invocation.returnAddress.toString();
  };
  const surfaceBacktrace=invocation=>Thread.backtrace(invocation.context,Backtracer.ACCURATE)
    .slice(0,10).map(address=>{
      const delta=address.toUInt32()-b.toUInt32();
      return delta>=0&&delta<0x1000000
        ?'0x'+delta.toString(16):address.toString();
    });
  const traceSurface=(name,details,invocation)=>{
    if(surfaceTraceCount++>=32768)return;
    try{
      send(Object.assign({
        event:'native-surface-trace',name,
        sequence:surfaceTraceCount,frameDepth:surfaceFrameDepth,
        caller:moduleCaller(invocation),backtrace:surfaceBacktrace(invocation)
      },surfaceView(),activeSurface(),details));
    }catch(error){
      send({event:'native-surface-trace-error',name,error:String(error)});
    }
  };
  let sceneStepCount=0;
  const traceSceneStep=(label,details,invocation)=>send(Object.assign({
    event:'native-scene-refresh-step',label,sequence:++sceneStepCount,
    caller:moduleCaller(invocation)
  },details));
  const sceneSteps=[
    [0x34f84,'349f84'], [0x33404,'333404',true],
    [0x333d2,'3333d2',true], [0x3353c,'33353c'],
    [0x337f4,'3337f4'], [0x33bc8,'333bc8'],
    [0x3419f,'33419f'], [0x33512,'333512'],
    [0x347ff,'3347ff'], [0x34d33,'334d33']
  ];
  for(const [rva,label,withReturn] of sceneSteps){
    try{Interceptor.attach(b.add(rva),{
      onEnter(){traceSceneStep(label+'-enter',{rva:'0x'+rva.toString(16)},this);},
      onLeave(retval){
        if(withReturn)traceSceneStep(label+'-return',{
          rva:'0x'+rva.toString(16),value:retval.toInt32()
        },this);
      }
    });}catch(error){
      send({event:'native-scene-refresh-hook-error',label,error:String(error)});
    }
  }
  for(const [rva,label] of [[0x1e5db,'frame-begin'],[0x1e5f6,'frame-end']]){
    try{Interceptor.attach(b.add(rva),{
      onEnter(){
        if(b.add(0xb4250+0x14).readU32()<0x3c0)return;
        traceSurface(label,{rva:'0x'+rva.toString(16)},this);
      },
      onLeave(){
        if(label==='frame-begin')surfaceFrameDepth++;
        else surfaceFrameDepth=Math.max(0,surfaceFrameDepth-1);
      }
    });}catch(error){
      send({event:'native-surface-trace-hook-error',label,error:String(error)});
    }
  }
  try{Interceptor.attach(b.add(0x5218f),{
    onEnter(args){traceSurface('draw-cell-loop',{
      rva:'0x45218f',x:args[0].toInt32(),y:args[1].toInt32(),
      columns:args[2].toUInt32(),rows:args[3].toUInt32(),
      viewPointer:this.context.ecx.toString()
    },this);}
  });}catch(error){
    send({event:'native-surface-trace-hook-error',label:'draw-cell-loop',error:String(error)});
  }
  try{Interceptor.attach(b.add(0x53b13),{
    onEnter(){traceSurface('draw-complete-view',{
      rva:'0x453b13',viewPointer:this.context.ecx.toString()
    },this);}
  });}catch(error){
    send({event:'native-surface-trace-hook-error',label:'draw-complete-view',error:String(error)});
  }
  let unitActionTraceDepth=0;
  let unitActionBlitCount=0;
  const unitActionStack=[];
  const unitActionSurfaces={};
  try{Interceptor.attach(b.add(0x5778f),{
    onEnter(args){
      if(b.add(0xb4250+0x14).readU32()<0x3c0)return;
      unitActionTraceDepth++;
      unitActionStack.push({
        unitId:args[0].toUInt32(),actionType:args[1].toInt32()&0xff
      });
      traceSurface('unit-action-animation',{
        rva:'0x45778f',unitId:args[0].toUInt32(),
        actionType:args[1].toInt32()&0xff,
        presentationFlag:args[2].toInt32(),
        trailingWait:args[3].toInt32()
      },this);
    },
    onLeave(){
      unitActionTraceDepth=Math.max(0,unitActionTraceDepth-1);
      unitActionStack.pop();
    }
  });}catch(error){
    send({event:'native-surface-trace-hook-error',label:'unit-action-animation',error:String(error)});
  }
  try{Interceptor.attach(b.add(0x7fa40),{
    onEnter(args){this.surfaceOffset=args[0].toUInt32();},
    onLeave(retval){
      if(unitActionTraceDepth<=0)return;
      const pointer=retval.toString();
      unitActionSurfaces[pointer]=this.surfaceOffset;
      send({event:'native-unit-action-surface',pointer,offset:this.surfaceOffset});
    }
  });}catch(error){
    send({event:'native-surface-trace-hook-error',label:'unit-action-surface',error:String(error)});
  }
  try{Interceptor.attach(b.add(0x5137c),{
    onEnter(args){
      if(unitActionTraceDepth<=0)return;
      const surface=args[5].toString();
      const width=args[2].toUInt32(),height=args[3].toUInt32();
      const bytes=new Uint8Array(args[5].readByteArray(width*height));
      let hash=0x811c9dc5;
      for(let index=0;index<bytes.length;index++){
        hash^=bytes[index];hash=Math.imul(hash,0x01000193)>>>0;
      }
      const actionBacktrace=Thread.backtrace(this.context,Backtracer.ACCURATE)
        .slice(0,12).map(address=>address.sub(b).toString());
      const actionSlot=args[4].toInt32()&0xff;
      const actionFrame=actionBacktrace[0]!=='0x3ec16';
      const actionActor=actionFrame
        ?Array.from(new Uint8Array(
            b.add(0xb2c50+actionSlot*0x24).readByteArray(0x24))):undefined;
      const actionUnit=unitActionStack[unitActionStack.length-1];
      const actionCharacter=actionFrame&&actionUnit&&actionUnit.unitId<0x200
        ?Array.from(new Uint8Array(
            b.add(0xa1b68+actionUnit.unitId*0x48).readByteArray(0x48))):undefined;
      send({event:'native-unit-action-frame',
        x:args[0].toInt32(),y:args[1].toInt32(),
        width,height,hash,head:Array.from(bytes.slice(0,16)),
        slot:actionSlot,surface,actor:actionActor,character:actionCharacter,
        surfaceOffset:unitActionSurfaces[surface],
        backtrace:actionBacktrace});
      const unitAction=unitActionStack[unitActionStack.length-1];
      if(captureUnitActionBlitBuffers&&unitAction
          &&(captureUnitActionBlitUnit===null
              ||captureUnitActionBlitUnit===unitAction.unitId)
          &&(captureUnitActionBlitAction===null
              ||captureUnitActionBlitAction===unitAction.actionType)){
        send({
          event:'native-unit-action-frame-buffer',
          unitId:unitAction.unitId,actionType:unitAction.actionType,
          blitIndex:unitActionBlitCount++,
          x:args[0].toInt32(),y:args[1].toInt32(),width,height,hash,
          slot:args[4].toInt32()&0xff,surface,
          surfaceOffset:unitActionSurfaces[surface],
          backtrace:Thread.backtrace(this.context,Backtracer.ACCURATE)
            .slice(0,12).map(address=>address.sub(b).toString())
        },bytes.buffer);
      }
    }
  });}catch(error){
    send({event:'native-surface-trace-hook-error',label:'unit-action-frame',error:String(error)});
  }
  try{Interceptor.attach(b.add(0x53c17),{
    onEnter(args){traceSurface('darkened-region',{
      rva:'0x453c17',column:args[0].toInt32()&0xff,
      row:args[1].toInt32()&0xff,
      columns:args[2].toUInt32(),rows:args[3].toUInt32()
    },this);}
  });}catch(error){
    send({event:'native-surface-trace-hook-error',label:'darkened-region',error:String(error)});
  }
  try{Interceptor.attach(b.add(0x51913),{
    onEnter(args){
      const x=args[0].toInt32(),width=args[2].toUInt32();
      if(unitActionTraceDepth>0&&(width===0x30||width===0x40)){
        try{
          const height=args[3].toUInt32();
          const bytes=new Uint8Array(args[4].readByteArray(width*height));
          const currentAction=unitActionStack[unitActionStack.length-1]||{};
          const sourceBacktrace=surfaceBacktrace(this);
          const sourceActionFrame=sourceBacktrace[0]!=='0x3ec16';
          let sourceSlot=0xff;
          if(sourceActionFrame&&currentAction.unitId!==undefined){
            for(let index=0;index<0x73;index++){
              if(b.add(0xb2c50+index*0x24).readU16()===
                  (currentAction.unitId&0xffff)){
                sourceSlot=index;break;
              }
            }
          }
          const sourceActor=sourceActionFrame&&sourceSlot<0x73
            ?Array.from(new Uint8Array(
                b.add(0xb2c50+sourceSlot*0x24).readByteArray(0x24))):undefined;
          const sourceCharacter=sourceActionFrame
              &&currentAction.unitId<0x200
            ?Array.from(new Uint8Array(
                b.add(0xa1b68+currentAction.unitId*0x48).readByteArray(0x48)))
            :undefined;
          send({event:'native-unit-action-final-source',
            unitId:currentAction.unitId,
            actionType:currentAction.actionType,
            x,y:args[1].toInt32(),width,height,mode:args[5].toInt32(),
            slot:sourceSlot,actor:sourceActor,character:sourceCharacter,
            caller:moduleCaller(this),backtrace:sourceBacktrace},
            bytes.buffer);
        }catch(error){
          send({event:'native-unit-action-final-source-error',error:String(error)});
        }
      }
      if(x+width<0x3c0)return;
      traceSurface('clipped-cell',{
        rva:'0x451913',x,y:args[1].toInt32(),width,height:args[3].toUInt32(),
        source:args[4].toString(),mode:args[5].toInt32()
      },this);
    }
  });}catch(error){
    send({event:'native-surface-trace-hook-error',label:'clipped-cell',error:String(error)});
  }
  try{Interceptor.attach(b.add(0x7d281),{
    onEnter(args){
      const values=[0,1,2,3].map(index=>args[index].toInt32());
      const signature=values.join(',');
      if(signature===lastDirtySignature)return;
      lastDirtySignature=signature;
      traceSurface('set-clip',{
        rva:'0x47d281',x:values[0],y:values[1],width:values[2],height:values[3]
      },this);
    }
  });}catch(error){
    send({event:'native-surface-trace-hook-error',label:'set-clip',error:String(error)});
  }
  let storyEffectEntryCount=0;
  try{Interceptor.attach(b.add(0x2a2c4),{onEnter(){
    if(storyEffectEntryCount++>=1024)return;
    try{
      const base=b.add(0x9cf68);
      const record=ptr(this.context.ecx);
      const delta=record.sub(base).toInt32();
      send({
        event:'native-story-effect-record-enter',
        ecx:record.toString(),delta,
        flags:delta>=0&&delta<0x80*0x40?record.add(0x28).readU16():null,
        identity:delta>=0&&delta<0x80*0x40?record.add(0x3a).readU16():null,
        x:delta>=0&&delta<0x80*0x40?record.add(4).readU16():null,
        y:delta>=0&&delta<0x80*0x40?record.add(6).readU16():null,
        screenX:delta>=0&&delta<0x80*0x40?record.add(0x1e).readU16():null,
        screenY:delta>=0&&delta<0x80*0x40?record.add(0x20).readU16():null,
        backtrace:Thread.backtrace(this.context,Backtracer.ACCURATE)
          .slice(0,5).map(address=>address.toString())
      });
    }catch(error){
      send({event:'native-story-effect-record-error',error:String(error)});
    }
  }});}catch(error){
    send({event:'native-surface-trace-hook-error',label:'story-record',error:String(error)});
  }
  let effectSequenceStepCount=0;
  try{Interceptor.attach(b.add(0x2a361),{
    onEnter(args){
      if(effectSequenceStepCount++>=2048)return;
      try{
        const record=ptr(this.context.ecx);
        const delta=record.sub(b.add(0x9cf68)).toInt32();
        this.effectSequenceRecord=record;
        this.effectSequenceDelta=delta;
        this.effectSequenceBefore=Array.from(
          new Uint8Array(record.readByteArray(0x40))
        );
      }catch(error){
        this.effectSequenceRecord=undefined;
        send({event:'native-effect-sequence-step-error',error:String(error)});
      }
    },
    onLeave(ret){
      if(this.effectSequenceRecord===undefined)return;
      try{
        const record=this.effectSequenceRecord;
        const after=Array.from(new Uint8Array(record.readByteArray(0x40)));
        const word=(bytes,offset)=>bytes[offset]|(bytes[offset+1]<<8);
        const signed=value=>value>=0x8000?value-0x10000:value;
        const snapshot=bytes=>({
          flags:word(bytes,0x28),identity:word(bytes,0x3a),
          x:word(bytes,0x04),y:word(bytes,0x06),
          screenX:signed(word(bytes,0x1e)),
          screenY:signed(word(bytes,0x20)),
          direction:word(bytes,0x2e),state:word(bytes,0x30),
          pathBit:word(bytes,0x3c),pathOffset:word(bytes,0x3e)
        });
        send({event:'native-effect-sequence-step',
          delta:this.effectSequenceDelta,result:ret.toUInt32()>>>0,
          before:snapshot(this.effectSequenceBefore),
          after:snapshot(after),beforeBytes:this.effectSequenceBefore,
          afterBytes:after,caller:moduleCaller(this)});
      }catch(error){
        send({event:'native-effect-sequence-step-error',error:String(error)});
      }
    }
  });}catch(error){
    send({event:'native-surface-trace-hook-error',label:'effect-sequence',
      error:String(error)});
  }
  let effectSequenceFrameCount=0;
  try{Interceptor.attach(b.add(0x29c95),{
    onEnter(){
      if(effectSequenceFrameCount++>=2048)return;
      try{
        const base=b.add(0x9cf68);
        this.effectSequenceFrameBefore=Array.from({length:4},(_,index)=>
          Array.from(new Uint8Array(base.add(index*0x40).readByteArray(0x40)))
        );
      }catch(error){
        this.effectSequenceFrameBefore=undefined;
        send({event:'native-effect-sequence-frame-error',error:String(error)});
      }
    },
    onLeave(){
      if(!this.effectSequenceFrameBefore)return;
      try{
        const base=b.add(0x9cf68);
        const after=Array.from({length:4},(_,index)=>
          Array.from(new Uint8Array(base.add(index*0x40).readByteArray(0x40)))
        );
        const scenePalette=Array.from(new Uint8Array(
          b.add(0x97770).readByteArray(0x300)
        ));
        const displayPalette=Array.from(new Uint8Array(
          b.add(0xb9548).readByteArray(0x400)
        ));
        send({event:'native-effect-sequence-frame',
          before:this.effectSequenceFrameBefore,after,
          scenePalette,displayPalette,
          phase:b.add(0xb3d0d).readU8(),
          caller:moduleCaller(this)});
      }catch(error){
        send({event:'native-effect-sequence-frame-error',error:String(error)});
      }
    }
  });}catch(error){
    send({event:'native-surface-trace-hook-error',label:'effect-sequence-frame',
      error:String(error)});
  }
  let effectTargetCount=0;
  try{Interceptor.attach(b.add(0x29159),{
    onEnter(args){
      if(effectTargetCount++>=512)return;
      try{
        const base=b.add(0x9cf68);
        this.effectTargetIdentity=args[0].toUInt32()>>>0;
        this.effectTargetBeforeFlags=b.add(0x98070).readU32()>>>0;
        this.effectTargetBefore=Array.from({length:4},(_,index)=>{
          const record=base.add(index*0x40);
          return {identity:record.add(0x3a).readU16(),
            state:record.add(0x30).readU16(),
            pathBit:record.add(0x3c).readU16(),
            pathOffset:record.add(0x3e).readU16(),
            direction:record.add(0x2e).readU16()};
        });
      }catch(error){
        this.effectTargetIdentity=undefined;
        send({event:'native-effect-target-error',error:String(error)});
      }
    },
    onLeave(ret){
      if(this.effectTargetIdentity===undefined)return;
      try{
        const base=b.add(0x9cf68);
        const after=Array.from({length:4},(_,index)=>{
          const record=base.add(index*0x40);
          return {identity:record.add(0x3a).readU16(),
            state:record.add(0x30).readU16(),
            pathBit:record.add(0x3c).readU16(),
            pathOffset:record.add(0x3e).readU16(),
            direction:record.add(0x2e).readU16()};
        });
        send({event:'native-effect-target',
          identity:this.effectTargetIdentity,
          result:ret.toUInt32()>>>0,
          beforeFlags:this.effectTargetBeforeFlags,
          afterFlags:b.add(0x98070).readU32()>>>0,
          before:this.effectTargetBefore,after,
          caller:moduleCaller(this)});
      }catch(error){
        send({event:'native-effect-target-error',error:String(error)});
      }
    }
  });}catch(error){
    send({event:'native-surface-trace-hook-error',label:'effect-target',
      error:String(error)});
  }
  for(const [rva,label] of [[0x7e09b,'indexed-blit'],[0x7e251,'surface-capture']]){
    try{Interceptor.attach(b.add(rva),{
      onEnter(args){
        const x=args[0].toInt32(),width=args[2].toUInt32();
        const height=args[3].toUInt32();
        const y=args[1].toInt32();
        if(unitActionTraceDepth>0&&(width===0x30||width===0x40)){
          try{
            const bytes=new Uint8Array(args[4].readByteArray(width*height));
            let hash=0x811c9dc5;
            for(const byte of bytes){
              hash^=byte;hash=Math.imul(hash,0x01000193)>>>0;
            }
            const currentAction=unitActionStack[unitActionStack.length-1]||{};
            send({event:'native-unit-action-blit-source',
              unitId:currentAction.unitId,
              actionType:currentAction.actionType,
              x,y,width,height,hash,
              head:Array.from(bytes.slice(0,16)),
              caller:moduleCaller(this),backtrace:surfaceBacktrace(this)},
              bytes.buffer);
          }catch(error){
            send({event:'native-unit-action-blit-source-error',
              x,width,error:String(error)});
          }
        }
        const storyLargeBlit=(
          b.add(0xac63c).readU8()===2
          &&width>=0x20&&height>=0x20
        );
        if(!storyLargeBlit&&x+width<0x3c0&&width<0x3c0)return;
        traceSurface(label,{
          rva:'0x'+rva.toString(16),x,y:args[1].toInt32(),width,
          height:args[3].toUInt32(),
          source:label==='indexed-blit'?args[4].toString():undefined
        },this);
      }
    });}catch(error){
      send({event:'native-surface-trace-hook-error',label,error:String(error)});
    }
  }
  send({event:'native-surface-trace-hooks-installed'});
}
if(TRACE_AI_ACTIONS){
  send({event:'native-ai-rng-hooks-installed'});
  for(const [rva,label] of [[0x7fae7,'next'],[0x7fb13,'bounded'],[0x7fb32,'chance']]){
    let count=0;
    try{Interceptor.attach(b.add(rva),{onEnter(args){try{
      if(count++>=500)return;
      send({event:'native-ai-rng-enter',label,
        value:args[0].toUInt32(),
        state:b.add(0x8ecd4).readU32(),
        backtrace:Thread.backtrace(this.context,Backtracer.ACCURATE)
          .slice(0,8).map(p=>p.toString())});
    }catch(e){send({event:'native-ai-rng-error',label,error:String(e)});}}});
    }catch(e){send({event:'native-ai-rng-hook-error',label,error:String(e)});}
  }
  for(const [rva,label] of [[0x3c7d6,'status-message'],[0x3c975,'counter-tick']]){
    let count=0;
    try{Interceptor.attach(b.add(rva),{onEnter(){
      this.aiCounterSlot=slotOf(this.context.ecx);
      this.aiCounterRng=b.add(0x8ecd4).readU32();
    },onLeave(){try{
      if(count++>=500)return;
      send({event:'native-ai-counter-rng',label,slot:this.aiCounterSlot,
        before:this.aiCounterRng,after:b.add(0x8ecd4).readU32(),
        backtrace:Thread.backtrace(this.context,Backtracer.ACCURATE)
          .slice(0,6).map(p=>p.toString())});
    }catch(e){send({event:'native-ai-counter-rng-error',label,error:String(e)});}}});
    }catch(e){send({event:'native-ai-rng-hook-error',label,error:String(e)});}
  }
  let effectScoreCount=0;
  let effectTraversalId=0;
  const aiEffectTraversalStacks=new Map();
  const aiEffectStacks=new Map();
  const aiEffectCells=new Map();
  try{Interceptor.attach(b.add(0x3a529),{onEnter(args){
    try{
      const id=Process.getCurrentThreadId();
      const cell=args[0];
      aiEffectCells.set(id,{
        actorSlot:Math.trunc(
          (this.context.ecx.sub(b).toInt32()-0xb2c50)/0x24),
        cell:[cell.readU8(),cell.add(1).readU8()]
      });
    }catch(e){send({event:'native-ai-effect-cell-error',error:String(e)});}
  },onLeave(){aiEffectCells.delete(Process.getCurrentThreadId());}});
  }catch(e){send({event:'native-ai-rng-hook-error',label:'43a529-effect-cell',error:String(e)});}
  send({event:'native-ai-effect-hook-installed'});
  try{Interceptor.attach(b.add(0x391dc),{onEnter(){
    const id=Process.getCurrentThreadId();
    const stack=aiEffectTraversalStacks.get(id)||[];
    stack.push({id:++effectTraversalId,
      cell:(aiEffectCells.get(id)||{}).cell||null});
    aiEffectTraversalStacks.set(id,stack);
  },onLeave(ret){try{
    const id=Process.getCurrentThreadId();
    const stack=aiEffectTraversalStacks.get(id)||[];
    const row=stack.pop();
    if(!stack.length)aiEffectTraversalStacks.delete(id);
    if(row)send({event:'native-ai-effect-traversal-return',
      traversalId:row.id,cell:row.cell,score:ret.toUInt32()&0xff});
  }catch(e){send({event:'native-ai-effect-traversal-error',error:String(e)});}}});
  }catch(e){send({event:'native-ai-rng-hook-error',label:'4391dc-effects',error:String(e)});}
  try{Interceptor.attach(b.add(0x395ae),{onEnter(args){
    try{
      const id=Process.getCurrentThreadId();
      const stack=aiEffectStacks.get(id)||[];
      stack.push({actorSlot:Math.trunc(
          (this.context.ecx.sub(b).toInt32()-0xb2c50)/0x24),
        targetSlot:args[0].toUInt32()&0xff,
        effectId:args[1].toUInt32()&0xff,
        before:b.add(0x8ecd4).readU32()});
      aiEffectStacks.set(id,stack);
    }catch(e){send({event:'native-ai-effect-enter-error',error:String(e)});}
  },onLeave(ret){try{
    const id=Process.getCurrentThreadId();
    const stack=aiEffectStacks.get(id)||[];
    const row=stack.pop();
    if(!stack.length)aiEffectStacks.delete(id);
    if(!row||effectScoreCount++>=500)return;
    const after=b.add(0x8ecd4).readU32();
    const effectCell=aiEffectCells.get(id);
    const traversals=aiEffectTraversalStacks.get(id)||[];
    const traversalId=traversals.length?traversals[traversals.length-1].id:null;
    send({event:'native-ai-effect-rng',effectId:row.effectId,
      actorSlot:row.actorSlot,targetSlot:row.targetSlot,
      cell:effectCell?effectCell.cell:null,traversalId,
      before:row.before,after,changed:after!==row.before,
      score:ret.toUInt32()&0xff,
      backtrace:Thread.backtrace(this.context,Backtracer.ACCURATE)
        .slice(0,8).map(p=>p.toString())});
  }catch(e){send({event:'native-ai-effect-rng-error',error:String(e)});}}});
  }catch(e){send({event:'native-ai-rng-hook-error',label:'4395ae',error:String(e)});}
}
if(traceDialogText){
  try{
    const getTextFaceA=new NativeFunction(globalExport('GetTextFaceA'),'int',
      ['pointer','int','pointer'],'stdcall');
    const getTextMetricsA=new NativeFunction(globalExport('GetTextMetricsA'),'bool',
      ['pointer','pointer'],'stdcall');
    const getTextColor=new NativeFunction(globalExport('GetTextColor'),'uint',
      ['pointer'],'stdcall');
    const getCurrentObject=new NativeFunction(globalExport('GetCurrentObject'),'pointer',
      ['pointer','uint'],'stdcall');
    const getObjectA=new NativeFunction(globalExport('GetObjectA'),'int',
      ['pointer','int','pointer'],'stdcall');
    const getPaletteEntries=new NativeFunction(globalExport('GetPaletteEntries'),'uint',
      ['pointer','uint','uint','pointer'],'stdcall');
    function resolvePaletteIndex(hdc,color){
      if(((color>>>24)&0xff)!==1)return null;
      const palette=getCurrentObject(hdc,5); // OBJ_PAL
      if(palette.isNull())return null;
      const entry=Memory.alloc(4);
      if(getPaletteEntries(palette,color&0xff,1,entry)!==1)return null;
      return [entry.readU8(),entry.add(1).readU8(),entry.add(2).readU8(),
        entry.add(3).readU8()];
    }
    function readPaletteEntries(hdc,indices){
      const palette=getCurrentObject(hdc,5);
      if(palette.isNull())return null;
      return indices.map(index=>{
        const entry=Memory.alloc(4);
        if(getPaletteEntries(palette,index,1,entry)!==1)return null;
        return [entry.readU8(),entry.add(1).readU8(),entry.add(2).readU8()];
      });
    }
    function readCurrentFont(hdc){
      const font=getCurrentObject(hdc,6); // OBJ_FONT
      if(font.isNull())return null;
      const logFont=Memory.alloc(92);
      if(getObjectA(font,92,logFont)<=0)return null;
      return {handle:font.toString(),height:logFont.readS32(),
        width:logFont.add(4).readS32(),weight:logFont.add(16).readS32(),
        charset:logFont.add(23).readU8(),
        face:logFont.add(28).readAnsiString()};
    }
    let dialogPaletteSent=false;
    function captureTextApi(event,hdc,textPtr,length,details){
      if(dialogTextExtentCount++>=500)return;
      try{
        const face=Memory.alloc(128),metrics=Memory.alloc(60);
        getTextFaceA(hdc,128,face);getTextMetricsA(hdc,metrics);
        let text='';try{
          text=textPtr.isNull()?'':(length>=0?textPtr.readAnsiString(length):textPtr.readAnsiString());
        }catch(_){ }
        const color=getTextColor(hdc)&0xffffffff;
        if(!dialogPaletteSent){
          const entries=readPaletteEntries(hdc,
            Array.from({length:256},(_,index)=>index));
          if(entries){send({event:'dialog-palette',entries});dialogPaletteSent=true;}
        }
        send(Object.assign({event,text,face:face.readAnsiString(),length,
          color,paletteColor:resolvePaletteIndex(hdc,color),
          font:readCurrentFont(hdc),
          paletteEntries:readPaletteEntries(hdc,[0x1e,0x75,0x3d,0x5b,0x26,0x24]),
          metrics:Array.from({length:15},(_,i)=>metrics.add(i*4).readS32())},details));
      }catch(e){send({event:event+'-error',error:String(e)});}
    }
    Interceptor.attach(globalExport('GetTextExtentPoint32A'),{onEnter(args){
      if(dialogTextExtentCount++>=60)return;
      try{
        const face=Memory.alloc(128),metrics=Memory.alloc(60);
        getTextFaceA(args[0],128,face);getTextMetricsA(args[0],metrics);
        let text='';try{text=args[1].readAnsiString()||'';}catch(_){ }
        send({event:'dialog-text-extent',text,face:face.readAnsiString(),
          length:args[2].toInt32(),
          metrics:Array.from({length:15},(_,i)=>metrics.add(i*4).readS32())});
      }catch(e){send({event:'dialog-text-extent-error',error:String(e)});}
    }});
    Interceptor.attach(globalExport('DrawTextExA'),{onEnter(args){
      captureTextApi('dialog-draw-text',args[0],args[1],args[2].toInt32(),
        {rst:args[3].toString(),flags:args[4].toUInt32()});
    }});
    Interceptor.attach(globalExport('TextOutA'),{onEnter(args){
      captureTextApi('dialog-text-out',args[0],args[3],args[4].toInt32(),
        {x:args[1].toInt32(),y:args[2].toInt32()});
    }});
    Interceptor.attach(globalExport('ExtTextOutA'),{onEnter(args){
      let rect=null;try{rect=[args[4].add(0).readS32(),args[4].add(4).readS32(),
        args[4].add(8).readS32(),args[4].add(12).readS32()];}catch(_){ }
      captureTextApi('dialog-ext-text-out',args[0],args[5],args[6].toInt32(),
        {x:args[1].toInt32(),y:args[2].toInt32(),options:args[3].toUInt32(),rect});
    }});
    let terrainCostTraceCount=0;
    Interceptor.attach(b.add(0x6cd5e),{onEnter(args){
      this.terrainCostArgs=[args[0].toUInt32()&0xff,args[1].toUInt32()&0xff];
    },onLeave(retval){
      if(terrainCostTraceCount++<400)send({event:'terrain-cost-lookup',
        movementType:this.terrainCostArgs[0],terrain:this.terrainCostArgs[1],
        value:retval.toUInt32()&0xff});
    }});
    Interceptor.attach(b.add(0x6c7a0),{onEnter(args){
      try{
        const self=this.context.ecx,vtable=self.readPointer(),types=self.add(0x18).readPointer();
        const item=args[0];
        send({event:'terrain-ownerdraw-entry',self:self.toString(),
          vtable:vtable.toString(),slot54:vtable.add(0x54).readPointer().toString(),
          slot58:vtable.add(0x58).readPointer().toString(),
          columnCount:self.add(0x14).readU8(),types:types.toString(),
          firstTypes:Array.from({length:14},(_,i)=>types.add(i*4).readU32()),
          item:item.toString(),rowIndex:item.add(8).readS32(),
          drawRect:[item.add(0x1c).readS32(),item.add(0x20).readS32(),
            item.add(0x24).readS32(),item.add(0x28).readS32()]});
      }catch(e){send({event:'terrain-ownerdraw-entry-error',error:String(e)});}
    }});
    let listTextWidthCount=0;
    Interceptor.attach(globalExport('SendMessageA'),{onEnter(args){
      if(args[1].toUInt32()!==0x1011||listTextWidthCount>=100)return;
      this.listWidthText='';try{
        this.listWidthText=args[3].isNull()?'':args[3].readAnsiString();
      }catch(_){ }
    },onLeave(retval){
      if(this.listWidthText===undefined||listTextWidthCount++>=100)return;
      send({event:'list-string-width',text:this.listWidthText,
        width:retval.toInt32(),window:this.context.ecx.toString()});
    }});
  }catch(e){send({event:'dialog-text-extent-hook-error',error:String(e)});}
}
const forceUnavailableSelected=FORCE_UNAVAILABLE_SELECTED;
let forcedUnavailableResponses=0;
if(forceUnavailableSelected){
  try{Interceptor.attach(b.add(0x72dc0),{onLeave(retval){
    retval.replace(0);
    if(forcedUnavailableResponses++<20)send({event:'forced-list-row-unavailable'});
  }});}catch(e){send({event:'forced-list-row-unavailable-hook-error',error:String(e)});}
}
const introSkip=new NativeCallback(()=>{send({event:'intro-skipped',
  function:'0x41F4BD'});return 1;},'uint',
  ['pointer','pointer','uint','int','int','int','pointer','int'],'thiscall');
if(skipIntro){Interceptor.replace(b.add(0x1f4bd),introSkip);Interceptor.flush();}
if(!DISABLE_EXCEPTION_TRACE && typeof Process.setExceptionHandler==='function')Process.setExceptionHandler(details=>{
  const module=Process.findModuleByAddress(details.address);
  send({event:'exception',type:details.type,address:details.address.toString(),
    module:module?module.name:null,memory:details.memory,
    backtrace:Thread.backtrace(details.context,Backtracer.ACCURATE).map(p=>p.toString())});return false;
});
for(const name of ['ExitProcess','TerminateProcess']){
  Interceptor.attach(globalExport(name),{onEnter(args){
    send({event:name,arg0:args[0].toString(),arg1:args[1].toString(),
      backtrace:Thread.backtrace(this.context,Backtracer.ACCURATE).map(p=>p.toString())});
  }});
}
// Save serializer boundary: FUN_0041B16A(this, slot) and its output buffer.
try{Interceptor.attach(b.add(0x1b16a),{onEnter(args){
  try{const q=b.add(0x96f60).readPointer();send({event:'save-serializer-enter',slot:args[0].toUInt32(),this_ptr:this.context.ecx.toString(),
    save_buffer:q.toString(),save_buffer_bytes:q.isNull()?[]:Array.from(new Uint8Array(q.readByteArray(16)))});}catch(e){send({event:'save-serializer-enter-error',error:String(e)});}
},onLeave(retval){send({event:'save-serializer-return',ret:retval.toString()});}});}catch(e){send({event:'save-hook-error',error:String(e)});}
try{Interceptor.attach(b.add(0x1bf67),{onEnter(){send({event:'save-state-init-enter'});},onLeave(retval){
  try{const q=b.add(0x96f60).readPointer();send({event:'save-state-init-return',ret:retval.toString(),save_buffer:q.toString()});}
  catch(e){send({event:'save-state-init-return-error',ret:retval.toString(),error:String(e)});}
}});}catch(e){send({event:'save-init-hook-error',error:String(e)});}
let saveBufferEventCount=0,saveBufferEventsSuppressed=false;
try{Interceptor.attach(b.add(0x7fa40),{onEnter(args){
  this.patternOffset=args[0].toUInt32()===0x1abc0;
  this.reportAllocation=saveBufferEventCount++<64;
  if(this.reportAllocation)send({event:'save-buffer-alloc-enter',size:args[3].toUInt32()});
  else if(!saveBufferEventsSuppressed){saveBufferEventsSuppressed=true;
    send({event:'save-buffer-alloc-suppressed',after:saveBufferEventCount-1});}
},onLeave(retval){
  if(this.patternOffset&&lastButtonPattern.isNull()){lastButtonPattern=retval;send({event:'native-ui-pattern-dump',source:retval.toString(),offset:'0x1abc0',size:0x900},retval.readByteArray(0x900));}
  if(this.reportAllocation)send({event:'save-buffer-alloc-return',ret:retval.toString()});}});}catch(e){send({event:'save-alloc-hook-error',error:String(e)});}
try{Interceptor.attach(b.add(0x7fd13),{onEnter(){try{send({event:'save-buffer-init-followup',save_buffer:b.add(0x96f60).readPointer().toString()});}catch(e){send({event:'save-buffer-init-followup-error',error:String(e)});}}});}catch(e){send({event:'save-followup-hook-error',error:String(e)});}
try{Interceptor.attach(b.add(0x64a97),{onEnter(args){
  // This wrapper is also called for transient/non-window messages.  Do not
  // dereference ECX or LPARAM here: raw pointers are sufficient for tracing
  // and keep the observer from perturbing the native load path.
  try{send({event:'save-dialog-wrapper-enter-raw',ecx:this.context.ecx.toString(),arg0:args[0].toString(),arg1:args[1].toString(),arg2:args[2].toString(),arg3:args[3].toString()});}catch(e){}
}});}catch(e){send({event:'save-dialog-wrapper-hook-error',error:String(e)});}
try{Interceptor.attach(b.add(0x0e240),{onEnter(args){let current=null;try{current=this.context.ecx.add(0x1c).readS32();if(args[1].toInt32()===-101)lastDialogObject=this.context.ecx;}catch(e){}send({event:'save-slot-callback-enter',ecx:this.context.ecx.toString(),arg0:args[0].toString(),arg1:args[1].toString(),current});},onLeave(ret){let current=null;try{current=this.context.ecx.add(0x1c).readS32();}catch(e){}send({event:'save-slot-callback-return',ret:ret.toString(),current});}});}catch(e){send({event:'save-slot-callback-hook-error',error:String(e)});}
try{Interceptor.attach(b.add(0x64e1f),{onEnter(args){try{const obj=this.context.ecx;lastDialogObject=obj;const row=args[0].toInt32(),table=obj.add(0x18).readPointer();send({event:'save-selection-callback-enter',object:obj.toString(),row,current:obj.add(0x1c).readS32(),table:table.toString(),value:table.add(row*4).readU32()});}catch(e){send({event:'save-selection-callback-error',error:String(e)});}}});}catch(e){send({event:'save-selection-hook-error',error:String(e)});}
try{Interceptor.attach(b.add(0x74b0f),{onEnter(args){try{const read=(value)=>{try{return value.isNull()?'':value.readAnsiString();}catch(_){return '';}};let backtrace=[];try{backtrace=Thread.backtrace(this.context,Backtracer.ACCURATE).slice(0,12).map(address=>address.toString());}catch(_){}send({event:'confirm-wrapper-enter',hwnd:args[0].toString(),text:read(args[1]),fallback:read(args[2]),mode:args[3].toUInt32(),backtrace});}catch(e){send({event:'confirm-wrapper-enter-error',error:String(e)});}},onLeave(ret){send({event:'confirm-wrapper-return',ret:ret.toUInt32(),accepted:(ret.toUInt32()&0xffff)===1});}});}catch(e){send({event:'confirm-wrapper-hook-error',error:String(e)});}
try{Interceptor.attach(b.add(0x1ac86),{onEnter(args){send({event:'dialog-completion-dispatch-enter',object:this.context.ecx.toString(),param:args[0].toUInt32()});}});}catch(e){send({event:'dialog-completion-hook-error',error:String(e)});}
try{Interceptor.attach(b.add(0x1b16a),{onEnter(args){let current=null;try{current=lastDialogObject.isNull()?null:lastDialogObject.add(0x1c).readS32();}catch(e){}send({event:'native-save-handler-enter',object:this.context.ecx.toString(),param:args[0].toInt32(),current,dialogObject:lastDialogObject.toString()});}});}catch(e){send({event:'native-save-handler-hook-error',error:String(e)});}
if(traceListRowColors){
  try{Interceptor.attach(b.add(0x64599),{onEnter(){try{const o=this.context.ecx;send({event:'list-row-color',object:o.toString(),fields:[0x28,0x2c,0x30,0x34,0x38,0x3c].map(off=>o.add(off).readU32())});}catch(e){send({event:'list-row-color-error',error:String(e)});}}});}catch(e){send({event:'list-row-color-hook-error',error:String(e)});}
  let tileTraceCount=0;
  try{Interceptor.attach(b.add(0xa83b),{onEnter(args){try{
    const o=this.context.ecx;
    const fields=[0,4,8,0xc,0x10,0x14,0x18,0x1c,0x20,0x24,0x28,0x2c,0x30,0x34,0x38,0x3c].map(off=>o.add(off).readU32());
    if(fields[9]!==0x60||fields[10]!==0xf0)return;
    const trace=tileTraceCount++===0;
    send({event:'list-tile-prepare-enter',object:o.toString(),color:'0x'+args[1].toUInt32().toString(16),
      mode:args[2].toInt32(),fields,
      palette:trace?Array.from(new Uint8Array(b.add(0x97770).readByteArray(0x300))):undefined,
      remapPalette:trace?Array.from(new Uint8Array(b.add(0xb1b28).readByteArray(0x1000))):undefined});
  }catch(e){send({event:'list-tile-prepare-enter-error',error:String(e)});}},onLeave(retval){try{
    send({event:'list-tile-prepare-return',object:this.context.ecx.toString(),result:retval.toInt32()});
  }catch(e){send({event:'list-tile-prepare-return-error',error:String(e)});}}});}catch(e){send({event:'list-tile-prepare-hook-error',error:String(e)});}
  let surfaceRemapCount=0;
  try{Interceptor.attach(b.add(0xaa39),{onEnter(args){try{
    const o=this.context.ecx,width=o.add(0x24).readU32(),height=o.add(0x28).readU32();
    if(width!==0x60||height!==0xf0||surfaceRemapCount++>=48)return;
    const pattern=o.add(4).readPointer();
    const colorTable=o.add(0).readPointer().add(0x28);
    this.surfaceTrace={object:o,pattern,colorTable,color:'0x'+args[0].toUInt32().toString(16),mode:args[1].toInt32()};
    send({event:'list-surface-remap-enter',object:o.toString(),color:this.surfaceTrace.color,mode:this.surfaceTrace.mode,pattern:pattern.toString(),fields:[0,4,8,0xc,0x10,0x14,0x18,0x1c,0x20,0x24,0x28,0x2c,0x30,0x34,0x38,0x3c].map(off=>o.add(off).readU32()),patternBefore:Array.from(new Uint8Array(pattern.readByteArray(0x900)))});
    send({event:'list-surface-colors-enter',object:o.toString(),color:this.surfaceTrace.color,mode:this.surfaceTrace.mode,colorTable:colorTable.toString(),colorsBefore:Array.from(new Uint8Array(colorTable.readByteArray(0x400)))});
  }catch(e){send({event:'list-surface-remap-enter-error',error:String(e)});}},onLeave(retval){try{
    if(!this.surfaceTrace)return;
    const t=this.surfaceTrace;
    send({event:'list-surface-remap-return',object:t.object.toString(),color:t.color,mode:t.mode,result:retval.toInt32(),patternAfter:Array.from(new Uint8Array(t.pattern.readByteArray(0x900)))});
    send({event:'list-surface-colors-return',object:t.object.toString(),color:t.color,mode:t.mode,colorsAfter:Array.from(new Uint8Array(t.colorTable.readByteArray(0x400)))});
    this.surfaceTrace=null;
  }catch(e){send({event:'list-surface-remap-return-error',error:String(e)});}}});}catch(e){send({event:'list-surface-remap-hook-error',error:String(e)});}
  let remapTraceCount=0,remapObservedCount=0;
  try{Interceptor.attach(b.add(0x306aa),{onEnter(args){try{
    const width=args[1].toInt32(),height=args[2].toInt32(),mode=args[6].toInt32();
    if(remapObservedCount++<32)send({event:'list-tile-remap-observed',pattern:args[0].toString(),width,height,components:[args[3].toUInt32(),args[4].toUInt32(),args[5].toUInt32()],mode,modeArg:args[7].toInt32()});
    if(width!==0x30||height!==0x30||mode!==0x16||remapTraceCount++>=24)return;
    const source=args[0];
    this.tracePattern=source;
    this.traceInput=Array.from(new Uint8Array(source.readByteArray(0x900)));
    send({event:'list-tile-remap-enter',pattern:source.toString(),components:[args[3].toUInt32(),args[4].toUInt32(),args[5].toUInt32()],mode,modeArg:args[7].toInt32(),patternBefore:this.traceInput});
  }catch(e){send({event:'list-tile-remap-enter-error',error:String(e)});}},onLeave(retval){try{
    if(!this.tracePattern)return;
    send({event:'list-tile-remap-return',pattern:this.tracePattern.toString(),result:retval.toInt32(),patternAfter:Array.from(new Uint8Array(this.tracePattern.readByteArray(0x900)))});
    this.tracePattern=null;this.traceInput=null;
  }catch(e){send({event:'list-tile-remap-return-error',error:String(e)});}}});}catch(e){send({event:'list-tile-remap-hook-error',error:String(e)});}
}
let actorAccessMonitor=null,actorAccessCount=0,traceTurnRng=false,rngTurnTraceCount=0;
let storyTraceAttached=false,storyTraceCount=0;
function startActorAccessMonitor(){
  if(actorAccessMonitor){
    traceTurnRng=true;
    rngTurnTraceCount=0;
    return {already:true,count:actorAccessCount,reset:true};
  }
  const table=b.add(0xb2c50);
  const page=table.sub(0xc50);
  actorAccessMonitor={base:page.toString(),size:0x2000,mode:'rng-only'};
  actorAccessCount=0;
  traceTurnRng=true;
  rngTurnTraceCount=0;
  send({event:'native-actor-access-monitor',base:page.toString(),size:0x2000,
    mode:'rng-only',reason:'MemoryAccessMonitor destroys the script on this target'});
  return {already:false,base:page.toString(),size:0x2000,mode:'rng-only'};
}
let partySortTraceAttached=false,partySortTextCount=0,partySortGlyphCount=0,
    partySortBlitCount=0;
function startPartySortTrace(){
  if(partySortTraceAttached)return {already:true,text:partySortTextCount,
    glyphs:partySortGlyphCount,blits:partySortBlitCount};
  partySortTraceAttached=true;
  try{
    Interceptor.attach(b.add(0x5e158),{onEnter(args){try{
      const row=args[0].toUInt32();
      if(row>1||partySortTextCount++>=256)return;
      let text='',raw=[];
      try{text=args[1].readAnsiString(32);}catch(_){ }
      try{raw=Array.from(new Uint8Array(args[1].readByteArray(32)));}catch(_){ }
      const surface=b.add(0xbd044).readS32();
      send({event:'party-sort-text-call',row,text,raw,
        color:args[2].toUInt32()&255,preserve:args[3].toInt32(),surface,
        drawMode:b.add(0xb88b8+surface).readU8(),
        drawValue:b.add(0xba3e0+surface*4).readU32()});
    }catch(e){send({event:'party-sort-text-error',error:String(e)});}}});
  }catch(e){send({event:'party-sort-text-hook-error',error:String(e)});}
  try{
    Interceptor.attach(b.add(0x5f548),{onEnter(args){try{
      const cellX=args[0].toInt32(),cellY=args[1].toInt32();
      if(cellX<35||cellX>50||cellY<240||cellY>286
        ||partySortGlyphCount++>=2048)return;
      send({event:'party-sort-glyph',cellX,cellY,
        code:args[2].toUInt32()&0xffff,shadow:args[3].toInt32(),
        caller:this.returnAddress.toString()});
    }catch(e){send({event:'party-sort-glyph-error',error:String(e)});}}});
  }catch(e){send({event:'party-sort-glyph-hook-error',error:String(e)});}
  try{
    Interceptor.attach(b.add(0x7e09b),{onEnter(args){try{
      const rva=this.returnAddress.sub(b).toUInt32();
      if(rva<0x5e150||rva>0x5e3d0||partySortBlitCount++>=256)return;
      const surface=b.add(0xbd044).readS32();
      send({event:'party-sort-surface-blit',rva:'0x'+rva.toString(16),
        x:args[0].toInt32(),y:args[1].toInt32(),
        width:args[2].toUInt32(),height:args[3].toUInt32(),surface,
        drawMode:b.add(0xb88b8+surface).readU8(),
        drawValue:b.add(0xba3e0+surface*4).readU32(),
        drawA:b.add(0xb9c70+surface*4).readU32(),
        drawB:b.add(0xb93b8+surface*4).readU32()});
    }catch(e){send({event:'party-sort-surface-error',error:String(e)});}}});
  }catch(e){send({event:'party-sort-surface-hook-error',error:String(e)});}
  send({event:'party-sort-hooks-installed'});
  return {already:false};
}
rpc.exports={moduleBase(){return b.toString();},startPartySortTrace(){return startPartySortTrace();},startBattleStateAccessMonitor(){const state=b.add(0xb3d08),page=state.and(ptr('0xfffff000')),end=state.add(0x24);MemoryAccessMonitor.enable([{base:page,size:0x1000}],{onAccess(details){try{const address=details.address;if(address.compare(state)<0||address.compare(end)>=0||details.operation!=='write')return;send({event:'native-battle-state-memory-write',operation:details.operation,address:address.toString(),from:details.from.toString(),base:details.base.toString(),state:Array.from(new Uint8Array(state.readByteArray(0x24))),rng:b.add(0x8ecd4).readU32(),backtrace:Thread.backtrace(details.context||{},Backtracer.ACCURATE).slice(0,8).map(DebugSymbol.fromAddress)});}catch(e){send({event:'native-battle-state-memory-write-error',error:String(e)});}}});return {base:page.toString(),size:0x1000,state:state.toString()};},selectDialogRow(row){if(lastDialogObject.isNull())throw new Error('dialog object unavailable');const f=new NativeFunction(b.add(0x64e1f),'void',['pointer','int'],'thiscall');f(lastDialogObject,row);return {object:lastDialogObject.toString(),row,current:lastDialogObject.add(0x1c).readS32()};},invokeUnitAction(unitId,action,waitBefore=1,waitAfter=1){const f=new NativeFunction(b.add(0x5778f),'void',['uint','int8','int','int'],'mscdecl');f(unitId>>>0,action|0,waitBefore|0,waitAfter|0);return {unitId:unitId>>>0,action:action&0xff};},completeLoad(slot){if(lastDialogObject.isNull())throw new Error('dialog object unavailable');const f=new NativeFunction(b.add(0x1ac86),'void',['pointer','uint'],'thiscall');f(lastDialogObject,slot);return lastDialogObject.toString();},storyQueue(){const base=b.add(0x92f90),table=base.add(0x1c).readPointer(),cursor=base.add(0xc).readPointer(),count=base.add(0x18).readU32();const rows=[];for(let i=0;i<Math.min(count,8);i++){try{const p=table.add(i*4).readPointer();rows.push({index:i,pointer:p.toString(),bytes:Array.from(new Uint8Array(p.readByteArray(32)))});}catch(e){rows.push({index:i,error:String(e)});}}return {base:base.toString(),table:table.toString(),count,cursor:cursor.toString(),cursorDelta:cursor.sub(table).toInt32(),cursorBytes:Array.from(new Uint8Array(cursor.readByteArray(32))),rows};},startStoryTrace(){if(storyTraceAttached)return {already:true,count:storyTraceCount};storyTraceAttached=true;try{Interceptor.attach(b.add(0x109ef),{onEnter(){if(storyTraceCount++>=8192)return;try{const holder=this.context.ecx;const buffer=holder.add(0x20).readPointer();const cursor=holder.add(0xc).readPointer();send({event:'story-eex-opcode',opcode:cursor.readU16(),cursorDelta:cursor.sub(buffer).toInt32(),queueReady:holder.add(0x28).readU32()});}catch(e){send({event:'story-eex-opcode-error',error:String(e)});}}});let opcode45Count=0;Interceptor.attach(b.add(0x119e7),{onEnter(args){if(opcode45Count++>=128)return;this.storyOpcode45=true;try{const holder=args[0];const cursor=holder.add(0xc).readPointer();const table=holder.add(0x1c).readPointer();const row1=table.add(4).readPointer();send({event:'story-opcode45',expected:cursor.add(2).readU16(),parameterTag:cursor.readU16(),commonFlags:b.add(0xb0770).readU16(),rowCount:holder.add(0x18).readU32(),row1Pointer:row1.toString(),row1Value:row1.readU32()>>>0,holderState:Array.from({length:5},(_,i)=>holder.add(4+i*4).readU32()>>>0),caller:this.returnAddress.toString()});}catch(e){send({event:'story-opcode45-error',error:String(e)});}},onLeave(ret){if(this.storyOpcode45)send({event:'story-opcode45-result',result:ret.toInt32()&255});}});return {attached:true};}catch(e){return {error:String(e)};}},startActorAccessMonitor(){return startActorAccessMonitor();},stopActorAccessMonitor(){traceTurnRng=false;actorAccessMonitor=null;return {count:actorAccessCount,rngTraceCount:rngTurnTraceCount};},dumpbuttonpattern(){
  if(lastButtonPattern.isNull())throw new Error('button pattern has not been requested by native drawing');
  const source=lastButtonPattern;
  const size=0x900;
  send({event:'native-ui-pattern-dump',source:source.toString(),offset:'0x1abc0',size},source.readByteArray(size));
  return {source:source.toString(),size};
},snapshot(prefix){
  const roster=Memory.alloc(512*32),actors=Memory.alloc(115*26),state=Memory.alloc(1266);
  const getMapField=new NativeFunction(b.add(0x7fa40),'pointer',['pointer','uint','uint','uint'],'thiscall');
  const saveUnit=new NativeFunction(b.add(0x8f2e),'pointer',['pointer','pointer'],'thiscall');
  const saveActor=new NativeFunction(b.add(0x42bf6),'pointer',['pointer','pointer'],'thiscall');
  const saveState=new NativeFunction(b.add(0x4f153),'pointer',['pointer','pointer'],'thiscall');
  for(let i=0;i<512;i++)saveUnit(b.add(0xa1b68+i*72),roster.add(i*32));
  for(let i=0;i<115;i++)saveActor(b.add(0xb2c50+i*36),actors.add(i*26));
  saveState(b.add(0xb3d08),state);
  const width=b.add(0xb422c).readU8(),height=b.add(0xb422d).readU8();
  let resourceWidth=0,resourceHeight=0;try{resourceWidth=getMapField(b.add(0xae4c8),0,0,4).readU8()/3;resourceHeight=getMapField(b.add(0xae4c8),1,0,4).readU8()/3;}catch(e){}
  if(width<1||width>40||height<1||height>40)throw new Error('Battle map dimensions invalid: globals='+width+'x'+height+',resource='+resourceWidth+'x'+resourceHeight+',map='+b.add(0xb3d08).readU8());
  for(const [kind,pointer,size] of [['roster',roster,512*32],
      ['characters',b.add(0xa1b68),512*72],['common',b.add(0xb0770),0x2a8],
      ['actor-records',b.add(0xb2c50),115*36],['actors',actors,115*26],
      ['state',state,1266],['map-view',b.add(0xb4250),0x54],
      ['effect-table',b.add(0x9cf68),0x80*0x40],
      ['scene-palette',b.add(0x97770),0x300],
      ['display-palette',b.add(0xb9548),0x400],
      ['terrain',b.add(0xaeb38+12).readPointer().add(0x640),width*height],
      ['battle-objects',b.add(0xb3d21),0xfa*5],
      ['occupancy',b.add(0xaeb38+12).readPointer().add(0xc80),width*height],
      ['marker-layer',b.add(0xaeb38+12).readPointer().add(0x1f40),0x640],
      ['artwork',b.add(0xae4a8+12).readPointer(),width*height*2304]]){
    send({event:'runtime-snapshot',prefix:prefix||'',kind,width,height,map:b.add(0xb3d08).readU8()},pointer.readByteArray(size));
  }
  try{
    const working=readUnitInfoWorkingSurface();
    send({event:'runtime-snapshot',prefix:prefix||'',
      kind:'working-surface',width:working.width,height:working.height,
      map:b.add(0xb3d08).readU8()},working.bytes.buffer);
  }catch(e){
    send({event:'runtime-snapshot-error',prefix:prefix||'',
      kind:'working-surface',error:String(e)});
  }
  return {width,height,resourceWidth,resourceHeight,map:b.add(0xb3d08).readU8()};
},actorClientPoint(slot){
  const actor=b.add(0xb2c50+slot*0x24);
  const cameraX=Math.trunc(b.add(0xb4250+4).readS32()/0x30);
  const cameraY=Math.trunc(b.add(0xb4250+8).readS32()/0x30);
  const x=actor.add(6).readU8(),y=actor.add(7).readU8();
  return {slot,x,y,status:actor.add(0x0c).readU8(),hp:actor.add(0x10).readU32(),
    clientX:(x-cameraX)*0x30+0x18,
    clientY:0x38+(y-cameraY)*0x30+0x18};
},rowRect(handle,row){
  const hwnd=ptr(handle),rect=Memory.alloc(16);
  const send=new NativeFunction(globalExport('SendMessageW'),'int',
    ['pointer','uint','uint','pointer'],'stdcall');
  for(const kind of [2,0,3,1]){
    rect.writeByteArray(new Uint8Array(16));rect.writeS32(kind);
    if(send(hwnd,0x100e,row,rect))
      return [0,4,8,12].map(off=>rect.add(off).readS32());
  }
  const count=send(hwnd,0x1004,0,ptr(0));
  throw new Error('Cannot retrieve row bounds; rows='+count+', row='+row);
},activateRow(handle,row){
  const backgroundMode=BACKGROUND_MODE;
  const hwnd=ptr(handle),rect=Memory.alloc(16);rect.writeByteArray(new Uint8Array(16));rect.writeS32(2);
  const send=new NativeFunction(globalExport('SendMessageW'),'int',
    ['pointer','uint','uint','pointer'],'stdcall');
  const post=new NativeFunction(globalExport('PostMessageW'),'bool',
    ['pointer','uint','uint','int'],'stdcall');
  if(!send(hwnd,0x100e,row,rect))throw new Error('Cannot retrieve save row bounds');
  const bounds=[0,4,8,12].map(off=>rect.add(off).readS32());
  const x=Math.floor((bounds[0]+bounds[2])/2),y=Math.floor((bounds[1]+bounds[3])/2);
  const point=(y<<16)|(x&65535);
  const getRoot=new NativeFunction(globalExport('GetAncestor'),'pointer',['pointer','uint'],'stdcall');
  const root=getRoot(hwnd,2);
  const thread=new NativeFunction(globalExport('GetWindowThreadProcessId'),'uint',['pointer','pointer'],'stdcall');
  const current=new NativeFunction(globalExport('GetCurrentThreadId'),'uint',[],'stdcall');
  const attach=new NativeFunction(globalExport('AttachThreadInput'),'int',['uint','uint','int'],'stdcall');
  const foreground=new NativeFunction(globalExport('SetForegroundWindow'),'bool',['pointer'],'stdcall');
  const active=new NativeFunction(globalExport('SetActiveWindow'),'pointer',['pointer'],'stdcall');
  const focus=new NativeFunction(globalExport('SetFocus'),'pointer',['pointer'],'stdcall');
  const getActive=new NativeFunction(globalExport('GetActiveWindow'),'pointer',[],'stdcall');
  const getForeground=new NativeFunction(globalExport('GetForegroundWindow'),'pointer',[],'stdcall');
  const from=current(),to=thread(hwnd,ptr(0)),attached=attach(from,to,1);
  const foregroundBefore=getForeground(),foregroundThread=thread(foregroundBefore,ptr(0));
  const foregroundAttached=foregroundThread!==from&&foregroundThread!==to?attach(from,foregroundThread,1):0;
  const foregroundResult=foreground(root);active(root);focus(hwnd);
  const item=Memory.alloc(60);item.writeByteArray(new Uint8Array(60));
  // LVITEM: iItem at +4, state/stateMask at +12/+16. Select and focus one row.
  // The native wrapper queries LVIS_FOCUSED (mask=1), then invokes the save
  // callback only when that bit is set. Keep selected and focused together.
  item.add(4).writeU32(row);item.add(12).writeU32(3);item.add(16).writeU32(3);
  const selection=send(hwnd,0x102b,row,item);
  const selectedRow=send(hwnd,0x100c,0xffffffff,ptr(2));
  const focusedRow=send(hwnd,0x100c,0xffffffff,ptr(1));
  const selectionReady=selectedRow===row&&focusedRow===row;
  let dialogCurrent=null;
  if(!lastDialogObject.isNull()){
    const selectDialogRow=new NativeFunction(b.add(0x64e1f),'void',
      ['pointer','int'],'thiscall');
    dialogCurrent=lastDialogObject.add(0x1c).readS32();
    if(dialogCurrent!==row){
      selectDialogRow(lastDialogObject,row);
      dialogCurrent=lastDialogObject.add(0x1c).readS32();
    }
  }
  // The list-view state message selects the row reliably. Keyboard activation
  // avoids the legacy coordinate fallback, which can report hitRow=-1 and
  // propagate 0xFFFFFFFF into the native save-slot formatter.
  const keydown=backgroundMode?0:post(hwnd,0x100,0x0d,0),keyup=backgroundMode?0:post(hwnd,0x101,0x0d,0);
  const doubleClick=backgroundMode?0:post(hwnd,0x203,1,point);
  const notify=Memory.alloc(80);notify.writeByteArray(new Uint8Array(80));
  notify.writePointer(hwnd);notify.add(Process.pointerSize).writeU32(1487);
  notify.add(Process.pointerSize+4).writeS32(-0x6c); // LVN_COLUMNCLICK path invokes callback +0x3c
  notify.add(Process.pointerSize+8).writeS32(row);
  const notifyResult=send(root,0x4e,1487,notify);
  const commandResult=send(root,0x111,(2<<16)|1487,hwnd);
  const notifySecond=send(root,0x4e,1487,notify);
  const activeHandle=getActive().toString();
  const screen=Memory.alloc(8);screen.writeS32(x);screen.add(4).writeS32(y);
  const toScreen=new NativeFunction(globalExport('ClientToScreen'),'bool',
    ['pointer','pointer'],'stdcall');toScreen(hwnd,screen);
  const setCursor=new NativeFunction(globalExport('SetCursorPos'),'bool',['int','int'],'stdcall');
  setCursor(screen.readS32(),screen.add(4).readS32());
  const cursor=Memory.alloc(8),getCursor=new NativeFunction(globalExport('GetCursorPos'),
    'bool',['pointer'],'stdcall');getCursor(cursor);
  const atCursor=new NativeFunction(globalExport('WindowFromPoint'),'pointer',['int','int'],'stdcall');
  const toClient=new NativeFunction(globalExport('ScreenToClient'),'int',
    ['pointer','pointer'],'stdcall');
  const hit=Memory.alloc(24);let hitRow=-1,cursorWindow='0x0',client=[];
  for(let attempt=0;attempt<5;attempt++){
    getCursor(cursor);cursorWindow=atCursor(cursor.readS32(),cursor.add(4).readS32()).toString();
    hit.writeByteArray(new Uint8Array(24));hit.writeS32(cursor.readS32());hit.add(4).writeS32(cursor.add(4).readS32());
    toClient(hwnd,hit);client=[hit.readS32(),hit.add(4).readS32()];hitRow=send(hwnd,0x1012,0,hit);
    if(hitRow===row && cursorWindow===hwnd.toString())break;
    setCursor(cursor.readS32()+x-client[0],cursor.add(4).readS32()+y-client[1]);
  }
  if(backgroundMode){
    if(foregroundAttached)attach(from,foregroundThread,0);if(attached)attach(from,to,0);
    return {bounds,queued:[keydown,keyup,doubleClick],selection,selectedRow,focusedRow,selectionReady,dialogCurrent,backgroundStateOnly:true,notifyResult,notifySecond,commandResult};
  }
  if(hitRow!==row || cursorWindow!==hwnd.toString()){
    // The state-selection message above is sufficient for this custom list in
    // some legacy builds; fall back to posting the click without treating the
    // optional hit-test as fatal.
    // Some common-controls builds reject the synthetic hit-test even though
    // the row is selected.  Send the actual client-coordinate click as a
    // final fallback so the dialog's native LVN/command path can run.
    const clickDown=post(hwnd,0x201,1,point),clickUp=post(hwnd,0x202,0,point);
    const fallback=[keydown,keyup,doubleClick,clickDown,clickUp];
    if(foregroundAttached)attach(from,foregroundThread,0);if(attached)attach(from,to,0);
    return {bounds,queued:fallback,selection,selectedRow,focusedRow,selectionReady,dialogCurrent,hitTestFallback:true,hitRow,
      cursorWindow,client,screen:[screen.readS32(),screen.add(4).readS32()],
      cursor:[cursor.readS32(),cursor.add(4).readS32()],keyboardActivation:true,notifyResult,notifySecond,commandResult};
  }
  const queued=[post(hwnd,0x201,1,point),post(hwnd,0x202,0,point)];
  if(foregroundAttached)attach(from,foregroundThread,0);
  if(attached)attach(from,to,0);
  return {bounds,queued,selection,selectedRow,focusedRow,selectionReady,dialogCurrent,attached,foregroundAttached,foregroundResult,activeHandle,
    foregroundBefore:foregroundBefore.toString(),root:root.toString(),cursorWindow,hitRow,client,
    screen:[screen.readS32(),screen.add(4).readS32()],cursor:[cursor.readS32(),cursor.add(4).readS32()]};
}};
if(traceActionMenu){
  try{Interceptor.attach(b.add(0x4ac28),{onEnter(args){
    send({event:'battle-phase-transition',
      turn:args[0].toUInt32(),enemy:args[1].toUInt32(),
      resetActors:args[2].toUInt32()});
  },onLeave(ret){
    send({event:'battle-phase-transition-return',
      value:ret.toInt32()});
  }});}catch(e){send({event:'battle-phase-transition-hook-error',error:String(e)});}
  try{Interceptor.attach(b.add(0x541a9),{onEnter(args){
    try{send({event:'action-selection-loop-enter',param1:args[0].toInt32(),
      param2:args[1].toUInt32(),
      selection:b.add(0xb4234).readU8(),
      cursor:b.add(0xb4244).readU8(),
      cursorY:b.add(0xb4245).readU8()});}catch(e){}
  }});}catch(e){send({event:'action-selection-loop-hook-error',error:String(e)});}
  try{Interceptor.attach(b.add(0x3d538),{onEnter(args){
    try{send({event:'unit-selection-enter',arg0:args[0].toString(),
      arg1:args[1].toString(),arg2:args[2].toString()});}catch(e){}
  }});}catch(e){send({event:'unit-selection-hook-error',error:String(e)});}
  try{Interceptor.attach(b.add(0x3dde3),{onEnter(){
    try{send({event:'unit-action-controller-enter',
      actor:this.context.ecx.toString()});}catch(e){}
  },onLeave(retval){send({event:'unit-action-controller-return',
    result:retval.toInt32()});}});}catch(e){send({event:'unit-action-controller-hook-error',error:String(e)});}
  try{Interceptor.attach(b.add(0x5418f),{onEnter(){
    send({event:'unit-selection-wrapper-enter'});
  }});}catch(e){send({event:'unit-selection-wrapper-hook-error',error:String(e)});}
}
function currentActivePlayerPoint(){
  const table=b.add(0xb2c50),view=b.add(0xb4254);
  const cameraX=Math.trunc(view.readS32()/0x30);
  const cameraY=Math.trunc(view.add(4).readS32()/0x30);
  for(let slot=0;slot<0x73;slot++){
    const actor=table.add(slot*0x24);
    if(actor.add(0x0c).readU8()!==2||actor.add(5).readU8()>=0x23)continue;
    const hp=actor.add(0x10).readU32();
    if(hp<=0)continue;
    const x=actor.add(6).readU8(),y=actor.add(7).readU8();
    return {slot,x,y,status:2,hp,clientX:(x-cameraX)*0x30+0x18,
      clientY:0x38+(y-cameraY)*0x30+0x18};
  }
  return {slot:-1,status:0,hp:0,clientX:24,clientY:80};
};
rpc.exports.activePlayerPoint=currentActivePlayerPoint;
rpc.exports.stopPlayerActionTrace=function(){
  tracePlayerActionHooksEnabled=false;
  return {enabled:false};
};
let lateAiTraceInstalled=false;
rpc.exports.installAiAttackTrace=function(){
  if(lateAiTraceInstalled)return {already:true};
  const slotOf=(pointer)=>Math.trunc(
    (pointer.sub(b).toInt32()-0xb2c50)/0x24
  );
  Interceptor.attach(b.add(0x3ad1c),{
    onEnter(){this.actor=this.context.ecx;try{const actor=this.actor;
      send({event:'native-ai-actor-enter',slot:slotOf(actor),
        x:actor.add(6).readU8(),y:actor.add(7).readU8(),
        status:actor.add(0x0c).readU8(),flags:actor.add(0x0d).readU8(),
        actionMode:actor.add(0x0e).readU8(),direction:actor.add(0x0f).readU8(),
        hp:actor.add(0x10).readU32(),mp:actor.add(0x14).readU32(),
        rngState:b.add(0x8ecd4).readU32()});}catch(e){}},
    onLeave(){try{const actor=this.actor;
      send({event:'native-ai-actor-return',slot:slotOf(actor),
        rngState:b.add(0x8ecd4).readU32(),
        selectedAction:b.add(0xb2c44).readU32(),
        selectedTarget:b.add(0xb2c28).readU32(),
        x:actor.add(6).readU8(),y:actor.add(7).readU8(),
        status:actor.add(0x0c).readU8(),flags:actor.add(0x0d).readU8(),
        actionMode:actor.add(0x0e).readU8(),direction:actor.add(0x0f).readU8(),
        hp:actor.add(0x10).readU32(),mp:actor.add(0x14).readU32()});}catch(e){}}
  });
  Interceptor.attach(b.add(0x3bc4b),{
    onEnter(args){this.damage={attacker:slotOf(this.context.ecx),
      target:slotOf(args[0]),counter:args[1].toInt32(),
      rngBefore:b.add(0x8ecd4).readU32()};},
    onLeave(ret){try{const damage=this.damage;
      send({event:'native-ai-damage',actorSlot:damage.attacker,
        targetSlot:damage.target,counter:damage.counter,
        damage:ret.toUInt32(),rngBefore:damage.rngBefore,
        rngAfter:b.add(0x8ecd4).readU32()});}catch(e){}}
  });
  Interceptor.attach(b.add(0x64f1),{onEnter(args){try{
    send({event:'native-ai-attack-controller',
      actorSlot:slotOf(args[0]),targetSlot:slotOf(args[1]),
      rngState:b.add(0x8ecd4).readU32()});}catch(e){}}});
  Interceptor.attach(b.add(0x5e03),{onEnter(){this.contextRecord=this.context.ecx;},
    onLeave(){try{const context=this.contextRecord;
      const attacker=context.add(0x0c).readPointer();
      send({event:'native-ai-attack-context',actorSlot:slotOf(attacker),
        targetSlot:context.add(1).readU8(),
        hpDamage:context.add(0x84).readU32(),
        mpDamage:context.add(0x254).readU32(),
        resultFlag:context.add(0x604).readU32(),
        rngState:b.add(0x8ecd4).readU32()});}catch(e){}}});
  lateAiTraceInstalled=true;
  send({event:'native-ai-late-hooks-installed',
    addresses:['0x3ad1c','0x3bc4b','0x64f1','0x5e03']});
  return {already:false};
};
rpc.exports.probeOrdinaryBaseDamage=function(attackerSlot,targetSlot,counter){
  const table=b.add(0xb2c50),characters=b.add(0xa1b68),rng=b.add(0x8ecd4);
  const attacker=table.add((attackerSlot&0xff)*0x24);
  const target=table.add((targetSlot&0xff)*0x24);
  const targetUnit=target.readU16();
  const targetCharacter=characters.add(targetUnit*0x48);
  const rngBefore=rng.readU32(),targetHpBefore=target.add(0x10).readU32();
  const damage=new NativeFunction(b.add(0x3bc4b),'uint32',
    ['pointer','pointer','int','uint'],'thiscall');
  const attack=new NativeFunction(b.add(0x3f4fe),'uint32',
    ['pointer'],'thiscall');
  const defense=new NativeFunction(b.add(0x3f595),'uint32',
    ['pointer'],'thiscall');
  const adaptation=new NativeFunction(b.add(0x3f84d),'uint32',
    ['pointer'],'thiscall');
  target.add(0x10).writeU32(0x7fffffff);
  const baseDamage=damage(attacker,targetCharacter,0,counter?1:0);
  target.add(0x10).writeU32(targetHpBefore);
  rng.writeU32(rngBefore);
  return {attackerSlot:attackerSlot&0xff,targetSlot:targetSlot&0xff,
    targetUnit,baseDamage,attack:attack(attacker),defense:defense(target),
    attackerAdaptation:adaptation(attacker),
    targetAdaptation:adaptation(target),targetHpBefore,rngBefore,
    rngAfter:rng.readU32()};
};
rpc.exports.clickToolbarCommand=function(handle,command){
  const hwnd=ptr(handle);
  const send=new NativeFunction(globalExport('SendMessageW'),'int',
    ['pointer','uint','uint','pointer'],'stdcall');
  const index=send(hwnd,0x419,(command>>>0),ptr(0));
  if(index<0)throw new Error('toolbar command not found: '+command);
  const rect=Memory.alloc(16);
  rect.writeByteArray(new Uint8Array(16));
  if(!send(hwnd,0x41d,index,rect))
    throw new Error('TB_GETITEMRECT failed: '+index);
  const left=rect.readS32(),top=rect.add(4).readS32();
  const right=rect.add(8).readS32(),bottom=rect.add(12).readS32();
  const x=Math.trunc((left+right)/2),y=Math.trunc((top+bottom)/2);
  const point=((y&0xffff)<<16)|(x&0xffff);
  const results=[];
  for(const [message,wparam] of [[0x200,0],[0x201,1],[0x202,0]])
    results.push(send(hwnd,message,wparam,ptr(point)));
  const getWindowRect=new NativeFunction(globalExport('GetWindowRect'),'int',
    ['pointer','pointer'],'stdcall');
  const setCursorPos=new NativeFunction(globalExport('SetCursorPos'),'int',
    ['int','int'],'stdcall');
  const mouseEvent=new NativeFunction(globalExport('mouse_event'),'void',
    ['uint','uint','uint','uint','pointer'],'stdcall');
  const getParent=new NativeFunction(globalExport('GetParent'),'pointer',
    ['pointer'],'stdcall');
  const setForegroundWindow=new NativeFunction(
    globalExport('SetForegroundWindow'),'int',['pointer'],'stdcall');
  const screenRect=Memory.alloc(16);
  screenRect.writeByteArray(new Uint8Array(16));
  if(getWindowRect(hwnd,screenRect)){
    const parent=getParent(hwnd);
    if(parent)setForegroundWindow(parent);
    setCursorPos(screenRect.readS32()+x,screenRect.add(4).readS32()+y);
    mouseEvent(2,0,0,0,ptr(0));
    mouseEvent(4,0,0,0,ptr(0));
  }
  return {handle:hwnd.toString(),command:command>>>0,index,
    rect:[left,top,right,bottom],client:[x,y],results};
};
rpc.exports.openUnitInfoDialog=function(){
  const infoWindow=b.add(0xb7508);
  const create=new NativeFunction(
    b.add(0x79b59),'int',[],'stdcall'
  );
  const created=create();
  const hwnd=infoWindow.readPointer();
  const isWindow=new NativeFunction(
    globalExport('IsWindow'),'bool',['pointer'],'stdcall'
  );
  const show=new NativeFunction(
    globalExport('ShowWindow'),'bool',['pointer','int'],'stdcall'
  );
  const visible=new NativeFunction(
    globalExport('IsWindowVisible'),'bool',['pointer'],'stdcall'
  );
  const update=new NativeFunction(
    globalExport('UpdateWindow'),'bool',['pointer'],'stdcall'
  );
  const getItem=new NativeFunction(
    globalExport('GetDlgItem'),'pointer',['pointer','int'],'stdcall'
  );
  const getParent=new NativeFunction(
    globalExport('GetParent'),'pointer',['pointer'],'stdcall'
  );
  const getRect=new NativeFunction(
    globalExport('GetWindowRect'),'bool',['pointer','pointer'],'stdcall'
  );
  const getClientRect=new NativeFunction(
    globalExport('GetClientRect'),'bool',['pointer','pointer'],'stdcall'
  );
  const clientToScreen=new NativeFunction(
    globalExport('ClientToScreen'),'bool',['pointer','pointer'],'stdcall'
  );
  if(!isWindow(hwnd))return {
    created,window:hwnd.toString(),visible:false,tab:'0x0'
  };
  const previousVisible=Boolean(show(hwnd,5));
  update(hwnd);
  const tab=getItem(hwnd,0x405);
  const rect=Memory.alloc(16);
  const rectReady=Boolean(getRect(hwnd,rect));
  const clientRect=Memory.alloc(16);
  const clientReady=Boolean(getClientRect(hwnd,clientRect));
  const clientOrigin=Memory.alloc(8);
  clientOrigin.writeU64(0);
  const originReady=Boolean(clientToScreen(hwnd,clientOrigin));
  return {
    created,window:hwnd.toString(),parent:getParent(hwnd).toString(),
    tab:tab.toString(),visible:Boolean(visible(hwnd)),
    previousVisible,rectReady,
    rect:rectReady?[0,4,8,12].map(offset=>rect.add(offset).readS32()):null,
    client:clientReady?{
      width:clientRect.add(8).readS32(),
      height:clientRect.add(12).readS32()
    }:null,
    clientOrigin:originReady&&rectReady?[
      clientOrigin.readS32()-rect.readS32(),
      clientOrigin.add(4).readS32()-rect.add(4).readS32()
    ]:null
  };
};
rpc.exports.initializeUnitInfoTraitsPage=function(){
  const slot=b.add(0xb7504).readS32();
  if(slot<0||slot>=0x73)throw new Error('unit-info slot is out of range');
  const characterIndex=b.add(0xb6cf0+slot*4).readS32();
  const character=b.add(0xa1b68+characterIndex*0x48);
  const page=b.add(0xb6bb8).readPointer();
  if(page.isNull())throw new Error('traits page window is unavailable');
  const initialize=new NativeFunction(
    b.add(0x77b62),'void',['pointer','pointer'],'thiscall'
  );
  initialize(character,page);
  const isWindowVisible=new NativeFunction(
    globalExport('IsWindowVisible'),'bool',['pointer'],'stdcall'
  );
  return {
    slot,characterIndex,character:character.toString(),
    page:page.toString(),pageVisible:Boolean(isWindowVisible(page))
  };
};
rpc.exports.closeUnitInfoDialog=function(){
  const hwnd=b.add(0xb7508).readPointer();
  const isWindow=new NativeFunction(
    globalExport('IsWindow'),'bool',['pointer'],'stdcall'
  );
  const show=new NativeFunction(
    globalExport('ShowWindow'),'bool',['pointer','int'],'stdcall'
  );
  const visible=new NativeFunction(
    globalExport('IsWindowVisible'),'bool',['pointer'],'stdcall'
  );
  if(!isWindow(hwnd))return {window:hwnd.toString(),hidden:true};
  const previousVisible=Boolean(show(hwnd,0));
  return {
    window:hwnd.toString(),previousVisible,
    hidden:!Boolean(visible(hwnd))
  };
};
rpc.exports.invokeUnitActionWithDirection=function(
  unitId,action,waitBefore,waitAfter,direction,forceActorStatus
){
  let actor=null,previousDirection=null,previousStatus=null;
  if(direction!==null&&direction!==undefined||forceActorStatus){
    for(let slot=0;slot<0x73;slot++){
      const candidate=b.add(0xb2c50+slot*0x24);
      if(candidate.readU32()===(unitId>>>0)){actor=candidate;break;}
    }
    if(!actor)throw new Error('unit action actor is missing');
  }
  if(direction!==null&&direction!==undefined){
    if(actor.add(0x0c).readU8()!==2)throw new Error('unit action actor is inactive');
    previousDirection=actor.add(0x0f).readU8();
    actor.add(0x0f).writeU8(direction&3);
  }
  if(forceActorStatus){
    previousStatus=actor.add(0x0c).readU8();
    actor.add(0x0c).writeU8(2);
  }
  try{
    const result=rpc.exports.invokeUnitAction(
      unitId,action,waitBefore,waitAfter
    );
    if(forceActorStatus)result.forcedActorStatus=previousStatus;
    return result;
  }finally{
    if(actor&&previousDirection!==null)actor.add(0x0f).writeU8(previousDirection);
    if(actor&&previousStatus!==null)actor.add(0x0c).writeU8(previousStatus);
  }
};
rpc.exports.loadRosterSnapshot=function(rosterBytes,actorBytes){
  if(rosterBytes.length!==512*32)throw new Error('roster length '+rosterBytes.length);
  if(actorBytes.length!==115*26)throw new Error('actor length '+actorBytes.length);
  const roster=Memory.alloc(512*32),actors=Memory.alloc(115*26);
  roster.writeByteArray(rosterBytes);actors.writeByteArray(actorBytes);
  const loadUnit=new NativeFunction(b.add(0x9188),'pointer',
    ['pointer','pointer'],'thiscall');
  const loadActor=new NativeFunction(b.add(0x42e26),'pointer',
    ['pointer','pointer'],'thiscall');
  for(let i=0;i<512;i++)loadUnit(b.add(0xa1b68+i*72),roster.add(i*32));
  for(let i=0;i<115;i++)loadActor(b.add(0xb2c50+i*36),actors.add(i*26));
  const friendly=[],enemy=[];
  for(let slot=0;slot<115;slot++){
    const actor=b.add(0xb2c50+slot*36);
    if(actor.add(12).readU8()!==2)continue;
    const row={slot,unitId:actor.readU32(),side:actor.add(4).readU8(),
      status:2,hp:actor.add(16).readU32(),mp:actor.add(20).readU32()};
    (row.side<0x23?friendly:enemy).push(row);
  }
  return {friendly,enemy};
};
rpc.exports.seedActivePlayer=function(){
  const table=b.add(0xb2c50),candidates=[];
  for(let slot=0;slot<0x73;slot++){
    const actor=table.add(slot*0x24);
    if(actor.add(5).readU8()>=0x23||actor.add(6).readU8()>=40||
      actor.add(7).readU8()>=40)continue;
    candidates.push({slot,x:actor.add(6).readU8(),y:actor.add(7).readU8(),
      status:actor.add(0x0c).readU8(),hp:actor.add(0x10).readU32()});
  }
  candidates.sort((a,b)=>(a.x===0&&a.y===0)-(b.x===0&&b.y===0)||
    (a.status!==2)-(b.status!==2)||(a.hp<=0)-(b.hp<=0)||a.slot-b.slot);
  if(candidates.length){
    const chosen=candidates[0],actor=table.add(chosen.slot*0x24);
    actor.add(0x0c).writeU8(2);
    if(chosen.hp<=0)actor.add(0x10).writeU32(1);
  }
  return {point:currentActivePlayerPoint(),candidates:candidates.slice(0,12)};
};
for(const name of ['CreateFileA','LoadLibraryA']){
  Interceptor.attach(globalExport(name),{onEnter(args){
    try{send({event:name,path:args[0].readCString()});}catch(e){}
  }});
}
const fileHandles=new Map();let fileReads=0;
Interceptor.attach(globalExport('CreateFileA'),{onEnter(args){this.filePath='';this.rawPath=[];try{this.filePath=args[0].readCString();this.rawPath=Array.from(new Uint8Array(args[0].readByteArray(this.filePath.length+1)));}catch(e){}},onLeave(ret){
  let key=ret.toString();if(this.filePath && key!=='0xffffffff')fileHandles.set(key,this.filePath);
  send({event:'file-open',path:this.filePath,rawPathBytes:this.rawPath,handle:key,success:key!=='0xffffffff'});
}});
Interceptor.attach(globalExport('ReadFile'),{onEnter(args){
  this.handle=args[0].toString();this.request=args[2].toUInt32();this.path=fileHandles.get(this.handle)||null;this.buffer=args[1];this.count=args[3];
},onLeave(ret){
  if(fileReads++<400){let got=0;try{got=this.count.readU32();}catch(e){}send({event:'file-read',path:this.path,handle:this.handle,request:this.request,received:got,success:ret.toInt32()});}
}});
Interceptor.attach(globalExport('SetFilePointer'),{onEnter(args){
  if(fileReads<400)send({event:'file-pointer',path:fileHandles.get(args[0].toString())||null,handle:args[0].toString(),distance:args[1].toInt32(),method:args[3].toUInt32()});
}});
for(const rva of [0x1ad06,0x1b16a,0x17ed2,0x4d092,0x4c188,0x4c1cb,0x38308,
  0x3ad1c,0x3aaFb,0x38a20,0x4c658,0x4c74d,0x4c8e6]){
  Interceptor.attach(b.add(rva),{onEnter(args){
    const item={event:'native-entry',rva,object:this.context.ecx.toString(),arg0:args[0].toString()};
    if(rva===0x38308){
      try{item.coord=[args[0].readU8(),args[0].add(1).readU8()];
        item.budget=args[1].toUInt32();item.flags=args[2].toUInt32();
        item.start=[args[3].toUInt32(),args[4].toUInt32()];item.mode=args[5].toInt32();}catch(e){item.error=String(e);}
    }
    send(item);this.move=item;
  },onLeave(value){const item={event:'native-return',rva,value:value.toString()};
    if(rva===0x38308){item.coord=this.move&&this.move.coord;item.budget=this.move&&this.move.budget;}
    send(item);}});
}
if(!actionMenuFocused){
let eexDispatches=0;
Interceptor.attach(b.add(0x109ef),{onEnter(args){
  if(eexDispatches++<300){
    try{const item={event:'eex-dispatch',ecx:this.context.ecx.toString(),
      arg0:args[0].toString(),arg1:args[1].toString(),arg2:args[2].toString(),
      return_address:this.returnAddress.toString(),stack:Thread.backtrace(this.context,Backtracer.ACCURATE).slice(0,8).map(DebugSymbol.fromAddress)};
      for(const k of ['arg0','arg1','arg2']){try{const q=args[Number(k.slice(3))];item[k+'_bytes']=Array.from(new Uint8Array(q.readByteArray(32)));}catch(e){item[k+'_bytes_error']=String(e);}}
      send(item);}
    catch(e){send({event:'eex-dispatch-error',error:String(e)});}
  }
},onLeave(ret){
  if(eexDispatches<=301){try{send({event:'eex-dispatch-return',ret:ret.toString(),ecx:this.context.ecx.toString()});}catch(e){}}
}});
let eexInterpreters=0;
Interceptor.attach(b.add(0x10273),{onEnter(args){
  if(eexInterpreters++<100){
    try{const p=args[0];const obj=this.context.ecx;const c=obj.add(0x0c).readPointer();const s=obj.add(0x1c).readPointer();send({event:'eex-interpreter',this_ecx:this.context.ecx.toString(),
      param1:p.toString(),this_bytes:Array.from(new Uint8Array(this.context.ecx.readByteArray(128))),
      bytes:Array.from(new Uint8Array(p.readByteArray(128))),cursor_ptr:c.toString(),cursor_delta:c.sub(p).toInt32(),cursor_bytes:Array.from(new Uint8Array(c.readByteArray(32))),state_ptr:s.toString(),state_bytes:Array.from(new Uint8Array(s.readByteArray(32))),state_slots:Array.from({length:8},(_,i)=>{const q=s.add(i*4).readPointer();return {ptr:q.toString(),bytes:Array.from(new Uint8Array(q.readByteArray(16)))};})});}catch(e){send({event:'eex-interpreter-error',error:String(e)});}
  }
  this.eexObj=this.context.ecx;
},onLeave(ret){
    try{const c=this.eexObj.add(0x0c).readPointer();const s=this.eexObj.add(0x1c).readPointer();const p=this.eexObj.add(0x20).readPointer();send({event:'eex-interpreter-return',ret:ret.toString(),this_ecx:this.eexObj.toString(),this_bytes:Array.from(new Uint8Array(this.eexObj.readByteArray(128))),param1:p.toString(),cursor_ptr:c.toString(),cursor_delta:c.sub(p).toInt32(),cursor_bytes:Array.from(new Uint8Array(c.readByteArray(32))),param_bytes:Array.from(new Uint8Array(p.readByteArray(128))),state_ptr:s.toString(),state_bytes:Array.from(new Uint8Array(s.readByteArray(32)))});}catch(e){}
}});
const eexHandlers=EEX_HANDLERS;
for(const rva in eexHandlers){Interceptor.attach(b.add(parseInt(rva)),{
  onEnter(args){try{const o=this.context.ecx;const item={event:'eex-handler',opcode:eexHandlers[rva],handler_rva:parseInt(rva),ecx:o.toString(),args:[args[0].toString(),args[1].toString(),args[2].toString()]};try{item.cursor_ptr=o.add(0x0c).readPointer().toString();item.cursor_field=o.add(8).readU32();if(eexHandlers[rva]===20){const c=o.add(0x0c).readPointer();item.cursor_before=Array.from(new Uint8Array(c.sub(16).readByteArray(32)));item.cursor_after=Array.from(new Uint8Array(c.readByteArray(32)));item.param_ptr=o.add(0x20).readPointer().toString();}if(eexHandlers[rva]===68){item.scenario_records=Array.from(new Uint8Array(b.add(0x92f90+0x2044).readByteArray(8*0x40)));}}catch(e){}if(traceTurnState)this.eexStateBefore=Array.from(new Uint8Array(b.add(0xb3d08).readByteArray(0x24)));send(item);}catch(e){send({event:'eex-handler-error',handler_rva:parseInt(rva),error:String(e)});}},
  onLeave(retval){if(!traceTurnState)return;try{if([5,7,37,38,45,46,54,63,64,65,66,67].includes(eexHandlers[rva]))send({event:'eex-predicate-result',opcode:eexHandlers[rva],handler_rva:parseInt(rva),result:retval.toUInt32()});const after=Array.from(new Uint8Array(b.add(0xb3d08).readByteArray(0x24)));const changed=this.eexStateBefore.map((value,index)=>value===after[index]?null:index).filter(index=>index!==null);if(changed.length)send({event:'eex-handler-state-write',opcode:eexHandlers[rva],handler_rva:parseInt(rva),changed,before:this.eexStateBefore,after,rng:b.add(0x8ecd4).readU32(),result:retval.toUInt32()});}catch(e){send({event:'eex-handler-state-write-error',handler_rva:parseInt(rva),error:String(e)});}}
});}
const containers=new Map();let resourceCount=0;
Interceptor.attach(b.add(0x1fb35),{onEnter(args){try{containers.set(this.context.ecx.toString(),args[0].readCString());}catch(e){}}});
Interceptor.attach(b.add(0x1fc89),{onEnter(args){
  const container=containers.get(this.context.ecx.toString())||null;
  if(resourceCount++<2000)send({event:'resource-entry',container,index:args[0].toUInt32()});
  this.unitInfoResource=(captureUnitInfoChildSurfaces
    &&(container==='UNIT_MOV.E5'||container==='HITAREA.E5'))
    ?{container,index:args[0].toUInt32(),destination:args[1]}
    :null;
},onLeave(){
  if(!this.unitInfoResource)return;
  try{
    const size=this.unitInfoResource.container==='UNIT_MOV.E5'?48*48:64*64;
    send({event:'unit-info-child-resource',container:this.unitInfoResource.container,
      index:this.unitInfoResource.index,destination:
        this.unitInfoResource.destination.toString(),
      width:this.unitInfoResource.container==='UNIT_MOV.E5'?48:64,
      height:this.unitInfoResource.container==='UNIT_MOV.E5'?48:64,
      returnAddress:this.returnAddress.toString()},
      new Uint8Array(this.unitInfoResource.destination
        .readByteArray(size)).buffer);
  }catch(error){
    send({event:'unit-info-child-resource-error',error:String(error)});
  }
}});
let inputEvents=0;
Interceptor.attach(b.add(0x652b9),{onEnter(args){
  if(inputEvents++<20)send({event:'list-input',message:args[0].toUInt32(),
    object:this.context.ecx.toString(),lock:this.context.ecx.add(0x20).readU32()});
}});
if(TRACE_RNG_CALLS){
  for(const [rva,label] of [[0x7fae7,'rng-next'],[0x7fb13,'rng-bounded'],[0x7fb32,'rng-chance']]){
    try{Interceptor.attach(b.add(rva),{onEnter(args){try{
      const terminal=b.add(0xb3d08+1).readU8()!==0;
      this.terminalRng=terminal;
      if(!terminal&&(!traceTurnRng||rngTurnTraceCount++>=2048))return;
      send({event:terminal?'native-terminal-rng-call':'native-turn-rng-call',label,rva:'0x'+rva.toString(16),
        rngBefore:b.add(0x8ecd4).readU32(),
        ecx:this.context.ecx.toUInt32(),edx:this.context.edx.toUInt32(),
        stackArg0:args[0].toUInt32(),returnAddress:this.returnAddress.toString(),
        backtrace:Thread.backtrace(this.context,Backtracer.ACCURATE).slice(0,8)
          .map(DebugSymbol.fromAddress)});
    }catch(e){send({event:'native-rng-call-error',label,error:String(e)});}},
      onLeave(ret){try{
        const terminal=Boolean(this.terminalRng);
        if(!terminal&&(!traceTurnRng||rngTurnTraceCount>2048))return;
        send({event:terminal?'native-terminal-rng-return':'native-turn-rng-return',label,rngAfter:b.add(0x8ecd4).readU32(),
          result:ret.toUInt32()});
      }catch(e){}}});}catch(e){send({event:'native-rng-hook-error',address:'0x'+rva.toString(16),error:String(e)});}
  }
}
if(TRACE_AI_ACTIONS){
  const slotOf=(pointer)=>{try{return Math.trunc((pointer.sub(b).toInt32()-0xb2c50)/0x24);}catch(e){return -1;}};
  for(const [rva,label] of [[0x7fae7,'rng-next'],[0x7fb13,'rng-bounded'],[0x7fb32,'rng-chance']]){
    try{Interceptor.attach(b.add(rva),{onEnter(args){try{
      if(!traceTurnRng||rngTurnTraceCount++>=256)return;
      send({event:'native-turn-rng-call',label,rva:'0x'+rva.toString(16),
        rngBefore:b.add(0x8ecd4).readU32(),
        ecx:this.context.ecx.toUInt32(),edx:this.context.edx.toUInt32(),
        stackArg0:args[0].toUInt32(),returnAddress:this.returnAddress.toString(),
        backtrace:Thread.backtrace(this.context,Backtracer.ACCURATE).slice(0,8)
          .map(DebugSymbol.fromAddress)});
    }catch(e){send({event:'native-turn-rng-call-error',label,error:String(e)});}},
      onLeave(ret){try{
        if(!traceTurnRng||rngTurnTraceCount>256)return;
        send({event:'native-turn-rng-return',label,rngAfter:b.add(0x8ecd4).readU32(),
          result:ret.toUInt32()});
      }catch(e){}}});}catch(e){send({event:'native-ai-hook-error',address:'0x'+rva.toString(16),error:String(e)});}
  }
  send({event:'native-ai-hooks',addresses:['0x3ad1c','0x3dc99','0x3bc4b','0x64f1','0x5e03','0x41488','0x3a7c9','0x3a529','0x3aafb','0x4da7a','0x4e851','0x4ed93','0x4f980','0x59487']});
  try{Interceptor.attach(b.add(0x3a7c9),{onEnter(){this.aiPathActor=this.context.ecx;try{
    if(slotOf(this.aiPathActor)===17)send({event:'native-ai-path-score',
      phase:'enter',slot:17,cell:[this.aiPathActor.add(6).readU8(),
      this.aiPathActor.add(7).readU8()],mode:this.context.edx.toUInt32()&0xff,
      maximum:b.add(0xb2c4c).readU8(),selectedAction:b.add(0xb2c44).readU8(),
      selectedTarget:b.add(0xb2c28).readU8(),
      targetPosition:[b.add(0xb2c20).readU8(),b.add(0xb2c21).readU8()],
      state1c:b.add(0xb2c1c).readU8()});
  }catch(e){send({event:'native-ai-path-score-error',error:String(e)});}},
    onLeave(){try{if(slotOf(this.aiPathActor)===17)send({event:'native-ai-path-score',
      phase:'leave',slot:17,cell:[this.aiPathActor.add(6).readU8(),
      this.aiPathActor.add(7).readU8()],maximum:b.add(0xb2c4c).readU8(),
      selectedAction:b.add(0xb2c44).readU8(),
      selectedTarget:b.add(0xb2c28).readU8(),
      targetPosition:[b.add(0xb2c20).readU8(),b.add(0xb2c21).readU8()],
      state1c:b.add(0xb2c1c).readU8()});}catch(e){send({event:'native-ai-path-score-error',error:String(e)});}}});}catch(e){send({event:'native-ai-hook-error',address:'0x3a7c9',error:String(e)});}
  const aiScoreThreads=new Map(),aiMoveThreads=new Map();
  try{Interceptor.attach(b.add(0x37e2e),{onEnter(args){try{
    const target=args[1],origin=args[2];
    send({event:'native-ai-path-enter',actorSlot:slotOf(this.context.ecx),
      target:[target.readU8(),target.add(1).readU8()],
      origin:[origin.readU8(),origin.add(1).readU8()],
      budget:args[3].toUInt32()&0xff,flag:args[4].toUInt32()&0xff});
  }catch(e){send({event:'native-ai-path-enter-error',error:String(e)});}}});}catch(e){send({event:'native-ai-hook-error',address:'0x37e2e-record',error:String(e)});}
  try{Interceptor.attach(b.add(0x38178),{onEnter(args){try{
    this.aiFallback=args[0];this.aiFallbackAmount=args[1].toUInt32()&0xff;
    this.aiFallbackActor=args[2].toUInt32()&0xff;
    send({event:'native-ai-path-fallback',phase:'enter',
      point:[args[0].readU8(),args[0].add(1).readU8()],
      amount:this.aiFallbackAmount,actorSlot:this.aiFallbackActor});
  }catch(e){send({event:'native-ai-path-fallback-error',phase:'enter',error:String(e)});}},onLeave(){try{
    const width=b.add(0xb422c).readU8(),base=b.add(0xaab74).readPointer();
    send({event:'native-ai-path-fallback',phase:'leave',
      point:[this.aiFallback.readU8(),this.aiFallback.add(1).readU8()],
      amount:this.aiFallbackAmount,actorSlot:this.aiFallbackActor,
      base10_8:base.add(0x640+10+8*width).readU8(),
      base10_9:base.add(0x640+10+9*width).readU8()});
  }catch(e){send({event:'native-ai-path-fallback-error',phase:'leave',error:String(e)});}}});}catch(e){send({event:'native-ai-hook-error',address:'0x38178-record',error:String(e)});}
  try{Interceptor.attach(b.add(0x38308),{onEnter(args){try{
    this.aiMoveActor=this.context.ecx;this.aiMoveFlags=args[2].toUInt32()&0xff;
    if(this.aiMoveActor.toString()==='0x4b2eb4')
      aiMoveThreads.set(Process.getCurrentThreadId(),{flags:this.aiMoveFlags});
  }catch(e){}},onLeave(ret){try{
    if(this.aiMoveActor.toString()!=='0x4b2eb4')return;
    const width=b.add(0xb422c).readU8(),base=b.add(0xaab74).readPointer();
    const i8=10+8*width,i9=10+9*width;
    const main=b.add(0xaeb44).readPointer();
    const at=(x,y)=>main.add(0x12c0+x+y*width).readU8();
    send({event:'native-ai-move-buffer-after',flags:this.aiMoveFlags,
      result:ret.toUInt32()&0xff,base10_8:base.add(0x640+i8).readU8(),
      base10_9:base.add(0x640+i9).readU8(),
      cost12_5:at(12,5),cost10_9:at(10,9),cost9_9:at(9,9),
      cost8_10:at(8,10)});
    aiMoveThreads.delete(Process.getCurrentThreadId());
  }catch(e){send({event:'native-ai-move-buffer-after-error',error:String(e)});}}});}catch(e){send({event:'native-ai-hook-error',address:'0x38308-buffer',error:String(e)});}
  for(const [rva,label] of [[0x35991,'terrain-read'],[0x3f7cf,'terrain-cost'],[0x3b420,'position-compare'],[0x37d59,'stops-expansion']]){
    try{Interceptor.attach(b.add(rva),{onLeave(){try{
      const move=aiMoveThreads.get(Process.getCurrentThreadId());
      if(!move)return;
      const width=b.add(0xb422c).readU8(),base=b.add(0xaab74).readPointer();
      send({event:'native-ai-move-helper-return',label,flags:move.flags,
        base10_8:base.add(0x640+10+8*width).readU8(),
        base10_9:base.add(0x640+10+9*width).readU8()});
    }catch(e){send({event:'native-ai-move-helper-error',label,error:String(e)});}}});}catch(e){send({event:'native-ai-hook-error',address:'0x'+rva.toString(16),error:String(e)});}
  }
  try{Interceptor.attach(b.add(0x7fa40),{onEnter(args){
    const score=aiScoreThreads.get(Process.getCurrentThreadId());
    this.aiScoreAlloc=Boolean(score)&&this.context.ecx.equals(b.add(0xaab68));
    if(this.aiScoreAlloc)this.aiScoreCell=score.cell;
  },onLeave(retval){try{
    if(!this.aiScoreAlloc)return;
    const width=b.add(0xb422c).readU8();
    const index=this.aiScoreCell[0]+this.aiScoreCell[1]*width;
    send({event:'native-ai-score-buffer-return',cell:this.aiScoreCell,
      width,index,pointer:retval.toString(),
      targetAtCell:retval.add(index).readU8(),
      baseAtCell:retval.add(0x640+index).readU8()});
  }catch(e){send({event:'native-ai-score-buffer-return-error',error:String(e)});}}});}catch(e){send({event:'native-ai-hook-error',address:'0x7fa40',error:String(e)});}
  try{Interceptor.attach(b.add(0x3a28a),{onEnter(){this.aiStageActor=this.context.ecx;},onLeave(){try{
    const pointer=this.aiStageActor.toString();
    if(pointer!=='0x4b2e90'&&pointer!=='0x4b2eb4')return;
    const slot=pointer==='0x4b2e90'?16:17;
    const width=b.add(0xb422c).readU8();
    const scoreBase=b.add(0xaab74).readPointer();
    const index=8*width+10;
    send({event:'native-ai-stage-return',slot,width,scoreBase:scoreBase.toString(),
      probeCell:[10,8],targetAtCell:scoreBase.add(index).readU8(),
      baseAtCell:scoreBase.add(0x640+index).readU8()});
  }catch(e){send({event:'native-ai-stage-return-error',error:String(e)});}}});}catch(e){send({event:'native-ai-hook-error',address:'0x3a28a',error:String(e)});}
  try{Interceptor.attach(b.add(0x3a529),{onEnter(args){try{
    const actor=this.context.ecx,actorSlot=slotOf(actor);
    if(actorSlot!==15&&actorSlot!==16&&actorSlot!==17){this.captureAiScore=false;return;}
    this.captureAiScore=true;const cell=args[0];
    aiScoreThreads.set(Process.getCurrentThreadId(),{slot:actorSlot,cell:[cell.readU8(),cell.add(1).readU8()]});
    const width=b.add(0xb422c).readU8(),index=cell.readU8()+cell.add(1).readU8()*width;
    const scoreBase=b.add(0xaab74).readPointer();
    const mainBase=b.add(0xaeb44).readPointer();
    this.aiProbeBase=scoreBase;this.aiProbeWidth=width;
    const terrainAddress=b.add(0xaeb44).readPointer().add(0x640+index);
    send({event:'native-ai-score-cell',phase:'enter',slot:actorSlot,
      cell:[cell.readU8(),cell.add(1).readU8()],
      width,index,scoreBase:scoreBase.toString(),
      mainBase:mainBase.toString(),
      mainTerrainAt10_8:mainBase.add(0x640+10+8*width).readU8(),
      mainOccupancyAt10_8:mainBase.add(0xc80+10+8*width).readU8(),
      mainCostAt10_8:mainBase.add(0x12c0+10+8*width).readU8(),
      mainTerrainAt10_9:mainBase.add(0x640+10+9*width).readU8(),
      mainOccupancyAt10_9:mainBase.add(0xc80+10+9*width).readU8(),
      mainCostAt10_9:mainBase.add(0x12c0+10+9*width).readU8(),
      probeBase10_8:scoreBase.add(0x640+10+8*width).readU8(),
      probeBase10_9:scoreBase.add(0x640+10+9*width).readU8(),
      targetAtCell:scoreBase.add(index).readU8(),
      baseAtCell:scoreBase.add(0x640+index).readU8(),
      terrain:terrainAddress.readU8(),
      maximum:b.add(0xb2c4c).readU8(),selectedAction:b.add(0xb2c44).readU8(),
      selectedTarget:b.add(0xb2c28).readU8(),
      targetPosition:[b.add(0xb2c20).readU8(),b.add(0xb2c21).readU8()]});
  }catch(e){send({event:'native-ai-score-cell-error',phase:'enter',error:String(e)});}},
    onLeave(){try{if(!this.captureAiScore)return;
      send({event:'native-ai-score-cell',phase:'leave',slot:17,
        observedSlot:aiScoreThreads.get(Process.getCurrentThreadId())?.slot,
        probeBase10_8:this.aiProbeBase.add(0x640+10+8*this.aiProbeWidth).readU8(),
        probeBase10_9:this.aiProbeBase.add(0x640+10+9*this.aiProbeWidth).readU8(),
        maximum:b.add(0xb2c4c).readU8(),selectedAction:b.add(0xb2c44).readU8(),
        selectedTarget:b.add(0xb2c28).readU8(),
        targetPosition:[b.add(0xb2c20).readU8(),b.add(0xb2c21).readU8()]});
      aiScoreThreads.delete(Process.getCurrentThreadId());
  }catch(e){send({event:'native-ai-score-cell-error',phase:'leave',error:String(e)});}}});}catch(e){send({event:'native-ai-hook-error',address:'0x3a529',error:String(e)});}
  for(const [rva,label,returnRva] of [[0x38965,'attack',0x3a62a],[0x391dc,'effect',0x3a647],[0x3a4bf,'terrain',0x3a692]]){
    try{Interceptor.attach(b.add(rva),{onEnter(){
      const score=aiScoreThreads.get(Process.getCurrentThreadId());
      this.scoreReturnMatch=Boolean(score)&&this.returnAddress.equals(b.add(returnRva));
      if(this.scoreReturnMatch)this.scoreCell=score.cell;
    },onLeave(retval){try{
      if(this.scoreReturnMatch){
        const width=b.add(0xb422c).readU8(),base=b.add(0xaab74).readPointer();
        send({event:'native-ai-score-leaf',leaf:label,
          cell:this.scoreCell??null,value:retval.toUInt32()&0xff,
          probeBase10_8:base.add(0x640+10+8*width).readU8(),
          probeBase10_9:base.add(0x640+10+9*width).readU8()});
      }
    }catch(e){send({event:'native-ai-score-leaf-error',leaf:label,error:String(e)});}}});}
    catch(e){send({event:'native-ai-hook-error',address:'0x'+rva.toString(16),error:String(e)});}
  }
  for(const [rva,label] of [[0x3aafb,'ai-target'],[0x4da7a,'ai-order'],[0x4e851,'selection-loop'],[0x4ed93,'turn-entry'],[0x4eec5,'turn-loop'],[0x49f91,'weather-select'],[0x4d427,'battle-state-primary-init'],[0x4f384,'battle-state-stream-read'],[0x59487,'scripted-action']]){
    try{Interceptor.attach(b.add(rva),{onEnter(){try{send({event:'native-ai-entry',label,rva:'0x'+rva.toString(16),thisPointer:this.context.ecx.toString(),rngState:b.add(0x8ecd4).readU32(),effectOrder:Array.from(new Uint8Array(b.add(0xac7ac).readByteArray(0x74)))});}catch(e){}}});}catch(e){send({event:'native-ai-hook-error',address:'0x'+rva.toString(16),error:String(e)});}
  }
  try{Interceptor.attach(b.add(0x4f980),{onEnter(args){try{
    send({event:'native-ai-order-write',slot:slotOf(this.context.ecx),
      order:args[0].toUInt32(),rngState:b.add(0x8ecd4).readU32()});
  }catch(e){send({event:'native-ai-order-write-error',error:String(e)});}}});}catch(e){send({event:'native-ai-hook-error',address:'0x4f980',error:String(e)});}
  try{Interceptor.attach(b.add(0x4f960),{onEnter(args){try{
    const target=this.context.ecx;
    if(!target.equals(b.add(0xb3d08)))return;
    send({event:'native-battle-state-dword-write',value:args[0].toUInt32(),
      rngState:b.add(0x8ecd4).readU32(),state:Array.from(
        new Uint8Array(target.readByteArray(0x20))),
      backtrace:Thread.backtrace(this.context,Backtracer.ACCURATE)
        .slice(0,8).map(DebugSymbol.fromAddress)});
  }catch(e){send({event:'native-battle-state-dword-write-error',error:String(e)});}}});}catch(e){send({event:'native-ai-hook-error',address:'0x4f960',error:String(e)});}
  for(const [rva,offset,label] of [[0x18d20,4,'byte04'],[0x18d40,0x11,'byte11']]){
    try{Interceptor.attach(b.add(rva),{onEnter(args){try{
      const target=this.context.ecx;
      if(!target.equals(b.add(0xb3d08)))return;
      send({event:'native-battle-state-byte-write',label,offset,
        value:args[0].toUInt32()&0xff,rngState:b.add(0x8ecd4).readU32(),
        state:Array.from(new Uint8Array(target.readByteArray(0x20))),
        backtrace:Thread.backtrace(this.context,Backtracer.ACCURATE)
          .slice(0,8).map(DebugSymbol.fromAddress)});
    }catch(e){send({event:'native-battle-state-byte-write-error',label,error:String(e)});}}});}catch(e){send({event:'native-ai-hook-error',address:'0x'+rva.toString(16),error:String(e)});}
  }
  for(const [rva,label] of [[0xcb81,'byte04-writer-cb81'],
    [0xcc65,'byte04-writer-cc65'],[0x125c5,'byte04-writer-125c5'],
    [0x129a4,'byte04-writer-129a4'],[0x15e31,'byte04-writer-15e31'],
    [0x1b16a,'byte04-writer-1b16a'],[0x2aa80,'byte04-writer-2aa80'],
    [0x42613,'byte04-writer-42613'],[0x42e26,'byte04-writer-42e26'],
    [0x5ba9e,'byte04-writer-5ba9e'],[0x7cd4f,'byte04-writer-7cd4f'],
    [0x839c0,'byte04-writer-839c0'],[0x495f8,'state-writer-495f8'],
    [0x4a6db,'state-writer-4a6db'],[0x4ac28,'state-writer-4ac28'],
    [0x4b046,'state-writer-4b046'],[0x4b5a8,'state-writer-4b5a8'],
    [0x4bac2,'state-writer-4bac2'],[0x4bd27,'state-writer-4bd27'],
    [0x4d092,'state-writer-4d092']]){
    try{Interceptor.attach(b.add(rva),{onEnter(args){try{
      const state=b.add(0xb3d08);
      const registers={eax:this.context.eax,ecx:this.context.ecx,
        edx:this.context.edx,ebx:this.context.ebx,
        esi:this.context.esi,edi:this.context.edi};
      for(let index=0;index<4;index++)registers['arg'+index]=args[index];
      const hit=Object.entries(registers).find(
        ([,value])=>value&&value.equals(state)
      );
      if(!hit)return;
      send({event:'native-battle-state-candidate-function',label,
        rva:'0x'+rva.toString(16),register:hit[0],
        state:Array.from(new Uint8Array(state.readByteArray(0x20))),
        rngState:b.add(0x8ecd4).readU32(),
        backtrace:Thread.backtrace(this.context,Backtracer.ACCURATE)
          .slice(0,8).map(DebugSymbol.fromAddress)});
    }catch(e){send({event:'native-battle-state-candidate-function-error',
      label,error:String(e)});}}});}catch(e){send({event:'native-ai-hook-error',address:'0x'+rva.toString(16),error:String(e)});}
  }
  try{Interceptor.attach(b.add(0x3ad1c),{onEnter(){this.nativeAiActor=this.context.ecx;try{const a=this.nativeAiActor;send({event:'native-ai-actor-enter',slot:slotOf(a),x:a.add(6).readU8(),y:a.add(7).readU8(),status:a.add(0x0c).readU8(),flags:a.add(0x0d).readU8(),actionMode:a.add(0x0e).readU8(),direction:a.add(0x0f).readU8(),hp:a.add(0x10).readU32(),mp:a.add(0x14).readU32(),rngState:b.add(0x8ecd4).readU32()});}catch(e){send({event:'native-ai-actor-enter-error',error:String(e)});}},onLeave(){try{
    const actor=this.nativeAiActor;send({event:'native-ai-actor-return',
      slot:slotOf(actor),rngState:b.add(0x8ecd4).readU32(),
      selectedAction:b.add(0xb2c44).readU32(),
      selectedTarget:b.add(0xb2c28).readU32(),
      x:actor.add(6).readU8(),y:actor.add(7).readU8(),
      status:actor.add(0x0c).readU8(),flags:actor.add(0x0d).readU8(),
      actionMode:actor.add(0x0e).readU8(),direction:actor.add(0x0f).readU8(),
      hp:actor.add(0x10).readU32(),mp:actor.add(0x14).readU32()});
  }catch(e){send({event:'native-ai-actor-return-error',error:String(e)});}}});}catch(e){send({event:'native-ai-hook-error',address:'0x3ad1c',error:String(e)});}
  try{Interceptor.attach(b.add(0x3dc99),{onEnter(args){try{
    send({event:'native-ai-effect',actorSlot:slotOf(this.context.ecx),
      effectId:args[1].toUInt32(),rngState:b.add(0x8ecd4).readU32()});
  }catch(e){send({event:'native-ai-effect-error',error:String(e)});}}});}catch(e){send({event:'native-ai-hook-error',address:'0x3dc99',error:String(e)});}
  try{Interceptor.attach(b.add(0x3bc4b),{onEnter(args){this.aiDamage={actorSlot:slotOf(this.context.ecx),targetSlot:slotOf(args[0]),counter:args[1].toInt32(),rngBefore:b.add(0x8ecd4).readU32()};},onLeave(ret){try{
    const t=this.aiDamage;send({event:'native-ai-damage',actorSlot:t.actorSlot,
      targetSlot:t.targetSlot,counter:t.counter,damage:ret.toUInt32(),
      rngBefore:t.rngBefore,rngAfter:b.add(0x8ecd4).readU32()});
  }catch(e){send({event:'native-ai-damage-error',error:String(e)});}}});}catch(e){send({event:'native-ai-hook-error',address:'0x3bc4b',error:String(e)});}
  try{Interceptor.attach(b.add(0x64f1),{onEnter(args){try{
    send({event:'native-ai-attack-controller',actorSlot:slotOf(args[0]),
      targetSlot:slotOf(args[1]),rngState:b.add(0x8ecd4).readU32()});
  }catch(e){send({event:'native-ai-attack-controller-error',error:String(e)});}}});}catch(e){send({event:'native-ai-hook-error',address:'0x64f1',error:String(e)});}
  try{Interceptor.attach(b.add(0x5e03),{onEnter(){this.aiAttackContext=this.context.ecx;},onLeave(){try{
    const c=this.aiAttackContext;const attacker=c.add(0x0c).readPointer();
    send({event:'native-ai-attack-context',actorSlot:slotOf(attacker),
      targetSlot:c.add(1).readU8(),hpDamage:c.add(0x84).readU32(),
      mpDamage:c.add(0x254).readU32(),resultFlag:c.add(0x604).readU32(),
      rngState:b.add(0x8ecd4).readU32()});
  }catch(e){send({event:'native-ai-attack-context-error',error:String(e)});}}});}catch(e){send({event:'native-ai-hook-error',address:'0x5e03',error:String(e)});}
  for(const [rva,label] of [[0x6670,'direction-write'],[0x42718,'flag-set'],[0x6690,'flag-clear']]){
    try{Interceptor.attach(b.add(rva),{onEnter(args){try{
      const slot=slotOf(this.context.ecx);
      if(slot!==15&&slot!==17&&slot!==19)return;
      send({event:'native-ai-actor-flag-write',label,slot,
        value:args[0].toUInt32()&0xff,
        direction:this.context.ecx.add(0xf).readU8(),
        flags:this.context.ecx.add(0xd).readU8(),
        rngState:b.add(0x8ecd4).readU32()});
    }catch(e){send({event:'native-ai-actor-flag-write-error',label,error:String(e)});}}});
    }catch(e){send({event:'native-ai-hook-error',address:'0x'+rva.toString(16),error:String(e)});}
  }
  try{Interceptor.attach(b.add(0x41488),{onEnter(args){try{
    send({event:'native-ai-strategy',actorSlot:slotOf(args[0]),
      targetSlot:args[2].toUInt32(),effectId:args[3].toUInt32(),
      rngState:b.add(0x8ecd4).readU32()});
  }catch(e){send({event:'native-ai-strategy-error',error:String(e)});}}});}catch(e){send({event:'native-ai-hook-error',address:'0x41488',error:String(e)});}
  try{Interceptor.attach(b.add(0x404bd),{onEnter(args){try{
    this.aiUnitInfo={
      mode:args[1].toUInt32()&0xff,
      targetSlot:args[2].toUInt32()&0xff,
      effectId:args[3].toUInt32()&0xff,
      rngBefore:b.add(0x8ecd4).readU32()
    };
    send({event:'native-ai-unit-information',phase:'enter',
      ...this.aiUnitInfo});
  }catch(e){send({event:'native-ai-unit-information-error',phase:'enter',error:String(e)});}},
    onLeave(){try{
      send({event:'native-ai-unit-information',phase:'leave',
        ...this.aiUnitInfo,rngAfter:b.add(0x8ecd4).readU32()});
  }catch(e){send({event:'native-ai-unit-information-error',phase:'leave',error:String(e)});}}});}catch(e){send({event:'native-ai-hook-error',address:'0x404bd',error:String(e)});}
  try{Interceptor.attach(b.add(0x2c56b),{onLeave(ret){try{
    send({event:'native-ai-preview-mouse',action:ret.toUInt32()&0xffffffff,
      rngState:b.add(0x8ecd4).readU32()});
  }catch(e){send({event:'native-ai-preview-mouse-error',error:String(e)});}}});}catch(e){send({event:'native-ai-hook-error',address:'0x42c56b',error:String(e)});}
  const resourceHooks=[
    [0x5aa5c,'actor-effect-write'],[0x3f70e,'actor-mp-write'],
    [0x22f0d,'strategy-resource'], [0x3cddd,'turn-resource-regen'],
    [0x3c975,'ai-status-reset'],[0x3c7d6,'ai-status-message'],
    [0x224a8,'effect-writeback'],[0x5b850,'status-byte-0'],
    [0x5b870,'status-byte-1'],[0x5b890,'status-byte-2'],
    [0x5b8b0,'status-byte-3'],[0x5b8d0,'status-byte-4'],
    [0x5b8f0,'status-byte-5']
  ];
  send({event:'native-resource-hooks',addresses:resourceHooks.map(row=>
    ['0x'+row[0].toString(16),row[1]])});
  for(const [rva,label] of resourceHooks){
    try{Interceptor.attach(b.add(rva),{onEnter(args){try{
      const ecx=this.context.ecx;let actor=null;
      try{actor={slot:slotOf(ecx),bytes:Array.from(new Uint8Array(ecx.readByteArray(0x24)))}}catch(e){}
      send({event:'native-resource-entry',label,rva:'0x'+rva.toString(16),
        ecx:ecx.toString(),edx:this.context.edx.toUInt32(),actor,
        args:[args[0].toUInt32(),args[1].toUInt32(),args[2].toUInt32(),
          args[3].toUInt32()],rngState:b.add(0x8ecd4).readU32(),
        backtrace:Thread.backtrace(this.context,Backtracer.ACCURATE).slice(0,6)
          .map(DebugSymbol.fromAddress)});
    }catch(e){send({event:'native-resource-entry-error',label,error:String(e)});}}});
    }catch(e){send({event:'native-ai-hook-error',address:'0x'+rva.toString(16),error:String(e)});}
  }
  const nativeStateWriteMap={};
  for(const [rvaValue,site] of Object.entries(nativeStateWriteSites)){
    nativeStateWriteMap[b.add(parseInt(rvaValue,10)).toUInt32()]=site;
  }
  const nativeStateCopyMap={};
  for(const [rvaValue,mnemonic] of Object.entries(nativeStateCopySites)){
    nativeStateCopyMap[b.add(parseInt(rvaValue,10)).toUInt32()]=mnemonic;
  }
  try{Interceptor.attach(b.add(0x4e851),{
    onEnter(){
      const threadIds=Process.enumerateThreads().map(thread=>thread.id);
      this.nativeStateStalkerThreads=threadIds;
      for(const threadId of threadIds){try{
        Stalker.follow(threadId,{transform(iterator){
          let instruction;
          while((instruction=iterator.next())!==null){
            const site=nativeStateWriteMap[instruction.address.toUInt32()];
            const copySite=nativeStateCopyMap[instruction.address.toUInt32()];
            if(site){
              const siteAddress=instruction.address;
              iterator.putCallout(function(context){
                try{
                  const target=context[site[0]];
                  if(!target||!target.equals(b.add(0xb3d08)))return;
                  send({event:'native-battle-state-write-stalker',
                    address:siteAddress.toString(),register:site[0],width:site[1],
                    source:site[2],before:target.add(4).readU8(),
                    rngState:b.add(0x8ecd4).readU32(),
                    registers:{eax:context.eax.toString(),
                      ebx:context.ebx.toString(),ecx:context.ecx.toString(),
                      edx:context.edx.toString(),esi:context.esi.toString(),
                      edi:context.edi.toString()}});
                }catch(e){send({event:'native-battle-state-write-stalker-error',
                  error:String(e)});}
              });
            }
            if(copySite){
              const copyAddress=instruction.address;
              iterator.putCallout(function(context){
                try{
                  const state=b.add(0xb3d08);
                  const end=state.add(0x508);
                  const destination=context.edi;
                  if(destination.compare(state)<0||destination.compare(end)>=0)return;
                  send({event:'native-battle-state-copy-stalker',
                    address:copyAddress.toString(),mnemonic:copySite,
                    destination:destination.toString(),before:state.add(4).readU8(),
                    rngState:b.add(0x8ecd4).readU32()});
                }catch(e){send({event:'native-battle-state-copy-stalker-error',
                  error:String(e)});}
              });
            }
            iterator.keep();
          }
        }});
        send({event:'native-state-stalker-started',threadId});
      }catch(e){send({event:'native-state-stalker-error',
        phase:'follow',threadId,error:String(e)});}}
    },
    onLeave(){
      const threadIds=this.nativeStateStalkerThreads;
      if(!threadIds)return;
      for(const threadId of threadIds){try{
        Stalker.unfollow(threadId);
        send({event:'native-state-stalker-stopped',threadId});
      }catch(e){send({event:'native-state-stalker-error',
        phase:'unfollow',threadId,error:String(e)});}}
      try{Stalker.flush();}catch(e){}
      this.nativeStateStalkerThreads=undefined;
    }
  });}catch(e){send({event:'native-state-stalker-error',
    phase:'attach',error:String(e)});}
}
if(TRACE_AI_ATTACKS){
  const slotOf=(pointer)=>{try{return Math.trunc((pointer.sub(b).toInt32()-0xb2c50)/0x24);}catch(e){return -1;}};
  try{Interceptor.attach(b.add(0x3ad1c),{
    onEnter(){this.actor=this.context.ecx;try{const actor=this.actor;
      send({event:'native-ai-actor-enter',slot:slotOf(actor),
        x:actor.add(6).readU8(),y:actor.add(7).readU8(),
        status:actor.add(0x0c).readU8(),flags:actor.add(0x0d).readU8(),
        actionMode:actor.add(0x0e).readU8(),direction:actor.add(0x0f).readU8(),
        hp:actor.add(0x10).readU32(),mp:actor.add(0x14).readU32(),
        rngState:b.add(0x8ecd4).readU32()});}catch(e){}},
    onLeave(){try{const actor=this.actor;
      send({event:'native-ai-actor-return',slot:slotOf(actor),
        rngState:b.add(0x8ecd4).readU32(),
        selectedAction:b.add(0xb2c44).readU32(),
        selectedTarget:b.add(0xb2c28).readU32(),
        targetPosition:[b.add(0xb2c20).readU8(),b.add(0xb2c21).readU8()],
        x:actor.add(6).readU8(),y:actor.add(7).readU8(),
        status:actor.add(0x0c).readU8(),flags:actor.add(0x0d).readU8(),
        actionMode:actor.add(0x0e).readU8(),direction:actor.add(0x0f).readU8(),
        hp:actor.add(0x10).readU32(),mp:actor.add(0x14).readU32()});}catch(e){}
    }});
  }catch(e){send({event:'native-ai-light-hook-error',address:'0x3ad1c',error:String(e)});}
  try{Interceptor.attach(b.add(0x3bc4b),{
    onEnter(args){this.damage={attacker:slotOf(this.context.ecx),
      target:slotOf(args[0]),counter:args[1].toInt32(),
      rngBefore:b.add(0x8ecd4).readU32()};},
    onLeave(ret){try{const damage=this.damage;
      send({event:'native-ai-damage',actorSlot:damage.attacker,
        targetSlot:damage.target,counter:damage.counter,
        damage:ret.toUInt32(),rngBefore:damage.rngBefore,
        rngAfter:b.add(0x8ecd4).readU32(),
        targetHpAfter:damage.target>=0
          ?b.add(0xb2c50+damage.target*0x24+0x10).readU32():-1});}catch(e){}}
  });}catch(e){send({event:'native-ai-light-hook-error',address:'0x3bc4b',error:String(e)});}
  try{Interceptor.attach(b.add(0x64f1),{onEnter(args){try{
    send({event:'native-ai-attack-controller',
      actorSlot:slotOf(args[0]),targetSlot:slotOf(args[1]),
      rngState:b.add(0x8ecd4).readU32()});}catch(e){}}});}
  catch(e){send({event:'native-ai-light-hook-error',address:'0x64f1',error:String(e)});}
  try{Interceptor.attach(b.add(0x5e03),{onEnter(){this.contextRecord=this.context.ecx;},
    onLeave(){try{const context=this.contextRecord;
      const attacker=context.add(0x0c).readPointer();
      send({event:'native-ai-attack-context',actorSlot:slotOf(attacker),
        targetSlot:context.add(1).readU8(),
        hpDamage:context.add(0x84).readU32(),
        mpDamage:context.add(0x254).readU32(),
        resultFlag:context.add(0x604).readU32(),
        rngState:b.add(0x8ecd4).readU32()});}catch(e){}}});
  }catch(e){send({event:'native-ai-light-hook-error',address:'0x5e03',error:String(e)});}
  try{Interceptor.attach(b.add(0x3dc99),{onEnter(args){try{
    send({event:'native-ai-effect',actorSlot:slotOf(this.context.ecx),
      effectId:args[1].toUInt32(),rngState:b.add(0x8ecd4).readU32()});
  }catch(e){}}});}catch(e){send({event:'native-ai-light-hook-error',address:'0x3dc99',error:String(e)});}
  try{Interceptor.attach(b.add(0x35829),{onEnter(args){
    const sourceSlot=args[0].toInt32()&0xff;
    const targetSlot=args[1].toInt32()&0xff;
    const source=b.add(0xb2c50+sourceSlot*0x24);
    this.facing={sourceSlot,targetSlot,
      sourceBeforeDirection:source.add(0x0f).readU8(),
      sourceBeforeFlags:source.add(0x0d).readU8()};
  },onLeave(){try{const facing=this.facing;
    const source=b.add(0xb2c50+facing.sourceSlot*0x24);
    send({event:'native-ai-facing',...facing,
      sourceAfterDirection:source.add(0x0f).readU8(),
      sourceAfterFlags:source.add(0x0d).readU8(),
      rngState:b.add(0x8ecd4).readU32()});
  }catch(e){}}});}catch(e){send({event:'native-ai-light-hook-error',address:'0x35829',error:String(e)});}
  for(const [rva,label] of [[0x6670,'direction-write'],[0x42718,'flag-set'],[0x6690,'flag-clear']]){
    try{Interceptor.attach(b.add(rva),{onEnter(args){try{
      const actor=this.context.ecx;
      send({event:'native-ai-actor-flag-write',label,slot:slotOf(actor),
        value:args[0].toUInt32()&0xff,
        direction:actor.add(0x0f).readU8(),
        flags:actor.add(0x0d).readU8(),
        rngState:b.add(0x8ecd4).readU32()});
    }catch(e){}}});}catch(e){send({event:'native-ai-light-hook-error',
      address:'0x'+rva.toString(16),error:String(e)});}
  }
  send({event:'native-ai-light-hooks-installed',
    addresses:['0x3ad1c','0x3bc4b','0x64f1','0x5e03','0x3dc99',
      '0x35829','0x6670','0x42718','0x6690']});
}
if(TRACE_ATTACK_CHANCE){
  const attackActorBase=b.add(0xb2c50);
  const attackActorEnd=attackActorBase.add(0x73*0x24);
  const attackActorSlot=(pointer)=>{
    try{
      if(pointer.compare(attackActorBase)<0
        ||pointer.compare(attackActorEnd)>=0)return -1;
      return Math.trunc(pointer.sub(attackActorBase).toInt32()/0x24);
    }catch(e){return -1;}
  };
  try{Interceptor.attach(b.add(0x3bc4b),{
    onEnter(args){
      this.owner=this.context.ecx;
      this.param1=args[0].toInt32();
      this.param2=args[1].toInt32();
      this.param3=args[2].toInt32();
      this.rngBefore=b.add(0x8ecd4).readU32();
      this.caller='0x'+this.returnAddress.sub(b).toUInt32().toString(16);
    },
    onLeave(ret){
      try{send({event:'native-ordinary-damage',
        attackerSlot:this.owner.add(4).readU8(),
        ownerUnitId:this.owner.readU16(),
        param1:this.param1,param2:this.param2,param3:this.param3,
        caller:this.caller,damage:ret.toUInt32(),
        rngBefore:this.rngBefore,rngAfter:b.add(0x8ecd4).readU32()});}catch(e){}
    }
  });}catch(e){send({event:'native-attack-chance-hook-error',
    address:'0x3bc4b',error:String(e)});}
  send({event:'native-attack-chance-hooks-installed',
    addresses:['0x3bc4b']});
}
rpc.exports.startBattleStateWriteMonitor=function(){
  const state=b.add(0xb3d08);
  const target=state.add(4);
  const watched=new Set();
  function watch(thread){
    if(watched.has(thread.id))return;
    try{
      thread.setHardwareWatchpoint(0,target,1,'w');
      watched.add(thread.id);
      send({event:'native-battle-state-watchpoint-arm',
        threadId:thread.id,state:state.toString(),target:target.toString()});
    }catch(e){
      send({event:'native-battle-state-watchpoint-error',
        phase:'arm',threadId:thread.id,error:String(e)});
    }
  }
  Process.setExceptionHandler(details=>{
    try{
      if(!watched.has(Process.getCurrentThreadId()))return false;
      if(details.address.compare(target)!==0)return false;
      send({event:'native-battle-state-watchpoint-hit',
        type:details.type,address:details.address.toString(),
        pc:details.context.pc.toString(),
        pcRva:'0x'+details.context.pc.sub(b).toUInt32().toString(16),
        state:Array.from(new Uint8Array(state.readByteArray(0x24))),
        rng:b.add(0x8ecd4).readU32(),
        context:{eax:details.context.eax.toString(),
          ebx:details.context.ebx.toString(),ecx:details.context.ecx.toString(),
          edx:details.context.edx.toString(),esi:details.context.esi.toString(),
          edi:details.context.edi.toString()},
        backtrace:Thread.backtrace(details.context,Backtracer.ACCURATE)
          .slice(0,16).map(DebugSymbol.fromAddress)});
      return true;
    }catch(e){
      send({event:'native-battle-state-watchpoint-error',
        phase:'exception',error:String(e)});
      return false;
    }
  });
  Process.attachThreadObserver({onAdded:watch});
  for(const thread of Process.enumerateThreads())watch(thread);
  return {state:state.toString(),target:target.toString(),
    threads:watched.size};
};
}
// Dialog row selection is required for both normal probes and the
// action-menu-specific probe, which intentionally skips the broader
// dispatch/message tracing block below.
rpc.exports.primeSaveDialog=function(handle,row){
  const hwnd=ptr(handle);
  const send=new NativeFunction(globalExport('SendMessageW'),'int',
    ['pointer','uint','uint','pointer'],'stdcall');
  const item=Memory.alloc(60);
  item.writeByteArray(new Uint8Array(60));
  item.add(4).writeU32(row);
  item.add(12).writeU32(3);
  item.add(16).writeU32(3);
  const selection=send(hwnd,0x102b,row,item);
  return {selection,row,
    selectedRow:send(hwnd,0x100c,0xffffffff,ptr(2)),
    focusedRow:send(hwnd,0x100c,0xffffffff,ptr(1)),
    dialogObject:lastDialogObject.toString(),
    dialogCurrent:lastDialogObject.isNull()?null:
      lastDialogObject.add(0x1c).readS32()};
};
if(!actionMenuFocused){
let mainMessages=0;
Interceptor.attach(globalExport('DispatchMessageW'),{onEnter(args){
  if(mainMessages++<200){
    try{const m=args[0];send({event:'dispatch-message',hwnd:m.readPointer().toString(),
      message:m.add(Process.pointerSize).readU32(),wparam:m.add(Process.pointerSize+4).readU32(),
      lparam:m.add(Process.pointerSize+8).readS32()});}catch(e){}
  }
}});
for(const api of ['SendMessageA','SendMessageW','PostMessageA','PostMessageW']){
  try{Interceptor.attach(globalExport(api),{onEnter(args){
    if(mainMessages++<500){
      try{const cls=Memory.allocUtf16String('');const title=Memory.allocUtf16String('');
        const getClass=globalExport('GetClassNameW');
        const getTitle=globalExport('GetWindowTextW');
        const gc=new NativeFunction(getClass,'int',['pointer','pointer','int'],'stdcall');
        const gt=new NativeFunction(getTitle,'int',['pointer','pointer','int'],'stdcall');
        const cb=Memory.alloc(256);const tb=Memory.alloc(512);gc(args[0],cb,128);gt(args[0],tb,256);
        send({event:'window-message-api',api,hwnd:args[0].toString(),class_name:cb.readUtf16String(),
          title:tb.readUtf16String(),message:args[1].toUInt32(),wparam:args[2].toUInt32(),
          lparam:args[3].toString()});}catch(e){}
    }
  }});}catch(e){}
}
if(traceWeatherWrite&&globalThis.__startWeatherWriterMonitor){
  rpc.exports=Object.assign({},rpc.exports,{
    startWeatherWriterMonitor:globalThis.__startWeatherWriterMonitor
  });
}
}
if(forceNativeInputWindow){
  const inputWindowSlot=b.add(0xb6a68);
  const getActive=new NativeFunction(globalExport('GetActiveWindow'),'pointer',[],'stdcall');
  const getForeground=new NativeFunction(globalExport('GetForegroundWindow'),'pointer',[],'stdcall');
  const setActive=new NativeFunction(globalExport('SetActiveWindow'),'pointer',['pointer'],'stdcall');
  const setFocus=new NativeFunction(globalExport('SetFocus'),'pointer',['pointer'],'stdcall');
  const clientToScreen=new NativeFunction(globalExport('ClientToScreen'),'bool',['pointer','pointer'],'stdcall');
  const setCursorPos=new NativeFunction(globalExport('SetCursorPos'),'bool',['int','int'],'stdcall');
  let inputActivationCount=0,lastInputWindow='0x0',lastActive='0x0';
  let inputNonZeroCount=0,inputPollCount=0;
  let inputCursorOverrideCount=0;
  let lastInputRecord=ptr(0);
  let actionPathCount=0;
  let storyWaitDepth=0;
  const inputCursor=Memory.alloc(8);
  const inputRecord=b.add(0x97fb0);
  inputCursor.writeS32(-1);
  inputCursor.add(4).writeS32(-1);
  const applyInputCursor=()=>{
    const clientX=inputCursor.readS32();
    const clientY=inputCursor.add(4).readS32();
    if(clientX<0||clientY<0)return null;
    const hwnd=inputWindowSlot.readPointer();
    if(hwnd.isNull())return null;
    const point=Memory.alloc(8);
    point.writeS32(clientX);
    point.add(4).writeS32(clientY);
    const converted=clientToScreen(hwnd,point);
    const screen={x:point.readS32(),y:point.add(4).readS32()};
    const moved=setCursorPos(screen.x,screen.y);
    return {clientX,clientY,
      screenX:screen.x,screenY:screen.y,converted:Boolean(converted),
      moved:Boolean(moved),hwnd:hwnd.toString()};
  };
  try{
    for(const [rva,label] of [
      [0x3dde3,'43dde3'],[0x3d538,'43d538'],
      [0x5bba0,'45bba0'],[0x5bc05,'45bc05'],
      [0x6d098,'46d098'],[0x541a9,'4541a9'],
      [0x404bd,'4404bd'],[0x4049e,'44049e']
    ]){
      Interceptor.attach(b.add(rva),{onEnter(args){
        if(actionPathCount++>=8192)return;
        const item={event:'native-action-path-enter',label,
          ecx:this.context.ecx.toString(),arg0:args[0].toString()};
        try{
          if(rva===0x541a9){
            item.arg1=args[1].toInt32();
            item.arg2=args[2].toInt32();
            item.selection=[b.add(0xb4244).readU8(),
              b.add(0xb4245).readU8()];
            item.currentActorSlot=b.add(0xb5dd8).readU8();
            item.selectionActive=b.add(0xb4234).readU8();
          }else if(rva===0x404bd){
            item.mode=args[1].toInt32();
            item.targetSlot=args[2].toInt32();
            item.effectId=args[3].toInt32();
            item.actorId=args[0].readU16();
            item.actorPosition=[args[0].add(6).readU8(),
              args[0].add(7).readU8()];
          }
        }catch(e){
          item.actionPathReadError=String(e);
        }
        send(item);
      },onLeave(ret){
        if(actionPathCount<=8193)send({event:'native-action-path-return',
          label,value:ret.toInt32()});
      }});
    }
    Interceptor.attach(globalExport('GetCursorPos'),{onEnter(args){
      this.outputPoint=args[0];
    },onLeave(){
      try{
        const clientX=inputCursor.readS32();
        const clientY=inputCursor.add(4).readS32();
        if(clientX<0||clientY<0||!this.outputPoint)return;
        const hwnd=inputWindowSlot.readPointer();
        if(hwnd.isNull())return;
        const screenPoint=Memory.alloc(8);
        screenPoint.writeS32(clientX);
        screenPoint.add(4).writeS32(clientY);
        clientToScreen(hwnd,screenPoint);
        this.outputPoint.writeS32(screenPoint.readS32());
        this.outputPoint.add(4).writeS32(screenPoint.add(4).readS32());
        if(inputCursorOverrideCount++<12){
          send({event:'native-input-cursor-override',
            clientX,clientY,screenX:screenPoint.readS32(),
            screenY:screenPoint.add(4).readS32(),hwnd:hwnd.toString()});
        }
      }catch(e){
        send({event:'native-input-cursor-override-error',error:String(e)});
      }
    }});
    try{Interceptor.attach(b.add(0x2c733),{onEnter(){
      storyWaitDepth++;
      send({event:'native-story-wait-enter'});
    },onLeave(){
      storyWaitDepth=Math.max(0,storyWaitDepth-1);
      send({event:'native-story-wait-return'});
    }});}catch(e){send({event:'native-story-wait-hook-error',error:String(e)});}
    Interceptor.attach(b.add(0x263c5),{onEnter(){
      inputActivationCount++;
      inputPollCount++;
      this.inputRecord=this.context.ecx;
      lastInputRecord=this.context.ecx;
      try{
        const hwnd=inputWindowSlot.readPointer();
        const before=getActive();
        if(!hwnd.isNull()&&before.compare(hwnd)!==0){
          setActive(hwnd);
          setFocus(hwnd);
        }
        applyInputCursor();
        const after=getActive();
        const state=[hwnd.toString(),after.toString()];
        if(inputActivationCount<=12||state[0]!==lastInputWindow||state[1]!==lastActive){
          send({event:'native-input-window-state',count:inputActivationCount,
            hwnd:state[0],before:before.toString(),after:state[1],
            foreground:getForeground().toString()});
          lastInputWindow=state[0];lastActive=state[1];
        }
      }catch(e){
        send({event:'native-input-window-error',count:inputActivationCount,error:String(e)});
      }
    },onLeave(retval){
      try{
        const value=retval.toInt32();
        if(value!==0&&inputNonZeroCount++<80){
          const record=this.inputRecord;
          send({event:'native-input-poll-result',value,
            pollCount:inputPollCount,window:record.add(4).readPointer().toString(),
            clientX:record.add(0x18).readS32(),clientY:record.add(0x1c).readS32(),
            primaryCurrent:record.add(0x28).readS32(),
            primaryPrevious:record.add(0x2c).readS32(),
            secondaryCurrent:record.add(0x30).readS32(),
            secondaryPrevious:record.add(0x34).readS32()});
        }
      }catch(e){send({event:'native-input-poll-result-error',error:String(e)});}
    }});
    rpc.exports=Object.assign({},rpc.exports,{
      inputWindowState(){
        const hwnd=inputWindowSlot.readPointer();
        const state={hwnd:hwnd.toString(),active:getActive().toString(),
          foreground:getForeground().toString(),count:inputActivationCount};
        try{
          if(!lastInputRecord.isNull()){
            state.record=lastInputRecord.toString();
            state.window=lastInputRecord.add(4).readPointer().toString();
            state.clientX=lastInputRecord.add(0x18).readS32();
            state.clientY=lastInputRecord.add(0x1c).readS32();
            state.primaryCurrent=lastInputRecord.add(0x28).readS32();
            state.primaryPrevious=lastInputRecord.add(0x2c).readS32();
            state.secondaryCurrent=lastInputRecord.add(0x30).readS32();
            state.secondaryPrevious=lastInputRecord.add(0x34).readS32();
          }
        }catch(e){state.recordError=String(e);}
        return state;
      },
      inputCursorAddress(){
        return inputCursor.toString();
      },
      storyWaitDepth(){
        return storyWaitDepth;
      },
      primeChoiceInput(x,y,current){
        if(lastInputRecord.isNull()){
          throw new Error('native input record unavailable');
        }
        inputCursor.writeS32(x);
        inputCursor.add(4).writeS32(y);
        lastInputRecord.add(0x18).writeS32(x);
        lastInputRecord.add(0x1c).writeS32(y);
        lastInputRecord.add(0x28).writeS32(current);
        lastInputRecord.add(0x2c).writeS32(0);
        return {
          hwnd:inputWindowSlot.readPointer().toString(),
          record:lastInputRecord.toString(),clientX:x,clientY:y,
          primaryCurrent:lastInputRecord.add(0x28).readS32(),
          primaryPrevious:lastInputRecord.add(0x2c).readS32()
        };
      },
      resetActionPathTrace(){
        actionPathCount=0;
        return {count:actionPathCount};
      }
    });
    send({event:'native-input-window-hook-installed',
      slot:inputWindowSlot.toString()});
  }catch(e){
    send({event:'native-input-window-hook-error',error:String(e)});
  }
}
if(traceActionMenu){
  try{
    if(captureNativeRangeSurface){
      const rangeSurfaceSent={initial:false,attack:false,preview:false};
      let rangeSurfaceActive=false;
      let attackSurfaceActive=false;
      let actionPreviewSurfaceActive=false;
      const sendRangeSurface=stage=>{
        if(rangeSurfaceSent[stage])return;
        try{
          const layer=b.add(0xbd044).readS32();
          const width=b.add(0xb9220+layer*4).readS32();
          const height=b.add(0xb9ae0+layer*4).readS32();
          if(width<=0||height<=0)return;
          rangeSurfaceSent[stage]=true;
          const bits=b.add(0xba21c).readPointer();
          const palette=Array.from(new Uint8Array(
            b.add(0xb9548).readByteArray(0x400)
          ));
          send({event:'native-range-surface',stage,width,height,layer,
            palette,orientationFlag:b.add(0xb8a48+layer*4).readS32(),
            config05:b.add(0xb3d0d).readU8(),
            control64:b.add(0xb42b4).readS32(),
            control68:b.add(0xb42b8).readS32(),
            rangeCursorFlag:b.add(0xb5dd5).readU8(),
            actorSlot0:Array.from(new Uint8Array(
              b.add(0xb2c50).readByteArray(0x24)
            ))},
            bits.readByteArray(width*height));
        }catch(e){
          send({event:'native-range-surface-error',error:String(e)});
        }
      };
      Interceptor.attach(b.add(0x3d538),{
        onEnter(){rangeSurfaceActive=true;},
        onLeave(){sendRangeSurface('initial');}
      });
      Interceptor.attach(b.add(0x5533d),{
        onLeave(){attackSurfaceActive=true;}
      });
      Interceptor.attach(b.add(0x41488),{
        onEnter(args){
          actionPreviewSurfaceActive=true;
          this.previewMode=args[0].toInt32();
          this.previewTargetSlot=args[1].toInt32();
          this.previewEffectId=args[2].toInt32();
          send({event:'native-action-preview-enter',
            raw0:args[0].toString(),raw1:args[1].toInt32(),
            raw2:args[2].toInt32(),raw3:args[3].toInt32()});
        },
        onLeave(ret){
          actionPreviewSurfaceActive=false;
          send({event:'native-action-preview-return',value:ret.toInt32()});
          if(invokeFullActionPreview){
            try{
              const layer=b.add(0xbd044).readS32();
              const width=b.add(0xb9220+layer*4).readS32();
              const height=b.add(0xb9ae0+layer*4).readS32();
              if(width<=0||height<=0)throw new Error('invalid surface size');
              const bits=b.add(0xba21c).readPointer();
              const palette=Array.from(new Uint8Array(
                b.add(0xb9548).readByteArray(0x400)
              ));
              send({
                event:'native-action-preview-return-surface',
                rowMode:this.previewMode,
                targetSlot:this.previewTargetSlot,
                effectId:this.previewEffectId,
                width,height,layer,palette,
                orientationFlag:b.add(0xb8a48+layer*4).readS32()
              },bits.readByteArray(width*height));
            }catch(e){
              send({event:'native-action-preview-return-surface-error',
                error:String(e)});
            }
          }
        }
      });
      Interceptor.attach(b.add(0x5218f),{
        onLeave(){
          if(actionPreviewSurfaceActive&&!rangeSurfaceSent.preview){
            sendRangeSurface('preview');
          }else if(attackSurfaceActive&&!rangeSurfaceSent.attack){
            sendRangeSurface('attack');
          }else if(rangeSurfaceActive&&!rangeSurfaceSent.initial){
            sendRangeSurface('initial');
          }
        }
      });
      recv('arm-native-attack-range',()=>{attackSurfaceActive=true;});
      recv('capture-native-attack-range',()=>{
        if(attackSurfaceActive&&!rangeSurfaceSent.attack){
          sendRangeSurface('attack');
        }
      });
    }
    Interceptor.attach(b.add(0x2de12),{
      onEnter(args){
        const surfaceWidth=b.add(0xb4250+0x14).readU32();
        const surfaceHeight=b.add(0xb4250+0x18).readU32();
        send({event:'story-choice-panel-enter',
          characterIndex:args[1].toInt32(),surfaceWidth,surfaceHeight});
      },
      onLeave(ret){
        send({event:'story-choice-panel-return',
          value:ret.toInt32()&0xff});
      }
    });
    Interceptor.attach(b.add(0x2c733),{
      onEnter(){
        send({event:'story-battle-text-wait-enter'});
      },
      onLeave(ret){
        send({event:'story-battle-text-wait-return',
          value:ret.toInt32()&0xff});
      }
    });
    send({event:'story-choice-panel-hook-installed'});
  }catch(e){
    send({event:'story-choice-panel-hook-error',error:String(e)});
  }
}
if(TRACE_CHOICE_DISSOLVE){
  try{
    let choiceDissolvePending=null;
    let choiceCaptureHold=false;
    let choicePanelBackgroundPending=false;
    let choiceRowPressedPending=false;
    Interceptor.attach(b.add(0x2de12),{
      onEnter(args){
        choicePanelBackgroundPending=true;
        try{
          const characterIndex=args[1].toInt32();
          const text=[];
          for(let index=0;index<1024;index++){
            const byte=args[0].add(index).readU8();
            if(byte===0)break;
            text.push(byte);
          }
          send({event:'choice-panel-enter',characterIndex,
            text,
            character:Array.from(new Uint8Array(
              b.add(0xa1b68+characterIndex*0x48).readByteArray(0x48)
            )),
            common:Array.from(new Uint8Array(
              b.add(0xb0770).readByteArray(0x2a8)
            )),
            destinationPalette:Array.from(new Uint8Array(
              b.add(0x97770).readByteArray(0x300)
            )),
            destinationLookup:Array.from(new Uint8Array(
              b.add(0xb1b28).readByteArray(0x1000)
            ))});
        }catch(e){send({event:'choice-panel-enter-error',error:String(e),
          characterIndex:(()=>{try{return args[1].toInt32();}catch(_){return null;}})()});}
      }
    });
    Interceptor.attach(b.add(0x73202),{
      onEnter(args){this.selected=args[4].toInt32();},
      onLeave(){
        if(!choicePanelBackgroundPending || this.selected===0)return;
        choicePanelBackgroundPending=false;
        send({event:'choice-panel-background'});
        Thread.sleep(0.04);
      }
    });
    Interceptor.attach(b.add(0x2e42b),{
      onEnter(args){this.pressed=args[3].toInt32();},
      onLeave(){if(this.pressed===1)choiceRowPressedPending=true;}
    });
    Interceptor.attach(b.add(0x2fd5a),{
      onEnter(args){
        this.stage=args[5].toUInt32()&0xff;
        this.width=args[0].toInt32();
        this.height=args[1].toInt32();
      },
      onLeave(){
        choiceDissolvePending={stage:this.stage,width:this.width,height:this.height};
      }
    });
    Interceptor.attach(b.add(0x7e09b),{
      onLeave(){
        if(choiceDissolvePending!==null){
          const pending=choiceDissolvePending;
          choiceDissolvePending=null;
          try{
            const layer=b.add(0xbd044).readS32();
            const width=b.add(0xb9220+layer*4).readS32();
            const height=b.add(0xb9ae0+layer*4).readS32();
            const bits=b.add(0xba21c).readPointer();
            const palette=Array.from(new Uint8Array(
              b.add(0xb9548).readByteArray(0x400)
            ));
            const surface=bits.readByteArray(width*height);
            send({event:'choice-native-surface',stage:pending.stage,
              width,height,layer,palette,orientationFlag:
              b.add(0xb8a48+layer*4).readS32()},surface);
          }catch(e){send({event:'choice-native-surface-error',
            stage:pending.stage,error:String(e)});}
          choiceDissolvePending=pending;
        }
        if(choiceRowPressedPending){
          choiceRowPressedPending=false;
          send({event:'choice-row-pressed'});
          Thread.sleep(0.04);
        }
      }
    });
    Interceptor.attach(b.add(0x1e5f6),{
      onEnter(){
        if(choiceDissolvePending===null)return;
        const pending=choiceDissolvePending;
        choiceDissolvePending=null;
        choiceCaptureHold=true;
        send({event:'choice-dissolve-frame',stage:pending.stage,
          width:pending.width,height:pending.height});
      }
    });
    Interceptor.attach(b.add(0x3340),{
      onEnter(){
        if(!choiceCaptureHold)return;
        Thread.sleep(0.3);
        choiceCaptureHold=false;
      }
    });
    if(INVOKE_CHOICE_PANEL){
      const choiceKeep=[];
      function replaceChoice(rva,ret,args,abi,fn){
        const callback=new NativeCallback(fn,ret,args,abi);
        choiceKeep.push(callback);
        Interceptor.replace(b.add(rva),callback);
      }
      replaceChoice(0x3340,'void',['pointer','int'],'thiscall',()=>{});
      replaceChoice(0x2c4e0,'void',[],'mscdecl',()=>{});
      replaceChoice(0x7eac4,'void',[],'mscdecl',()=>{});
      replaceChoice(0x25c26,'int',['pointer'],'mscdecl',()=>216);
      replaceChoice(0x25c37,'int',['pointer'],'mscdecl',()=>221);
      replaceChoice(0x2c56b,'int',['pointer'],'mscdecl',()=>1);
      replaceChoice(0x73623,'int',['pointer'],'mscdecl',()=>1);
      rpc.exports=Object.assign({},rpc.exports,{
        captureChoicePanel(){
          const bytes=[0x31,0,0x2e,0,0x41,0,0x0a,0,0x32,0,0x2e,0,0x42,0,0,0];
          const text=Memory.alloc(bytes.length);
          text.writeByteArray(bytes);
          const present=new NativeFunction(
            b.add(0x2de12),'uint',['pointer','int'],'mscdecl'
          );
          try{return {result:present(text,0)};}
          finally{Interceptor.flush();}
        }
      });
    }
    send({event:'choice-dissolve-hook-installed'});
  }catch(e){
    send({event:'choice-dissolve-hook-error',error:String(e)});
  }
}
let captureTargetPanelBackground=false;
let targetPanelBackground=null;
let targetPanelDepth=0;
let targetPanelBaseDepth=0;
let targetPanelActive=false;
let targetPanelCaptureX=0;
let targetPanelCaptureY=0;
let targetPanelFrames=[];
let targetPanelGeometryPending=false;
let targetPanelSurfacePointer=null;
let targetPanelSurfaceStride=0;
let targetPanelSurfaceBase=null;
let targetPanelSurfaceFlip=false;
let unitInfoRowActive=false;
let unitInfoRowX=0;
let unitInfoRowY=0;
let unitInfoCaptureActive=false;
let unitInfoCaptureBaseDepth=0;
let unitInfoCapturedFrame=null;
let unitInfoCapturedFrames=[];
let unitInfoFrameEvents=[];
let unitInfoCallActive=false;
let unitInfoFrameX=-1;
let unitInfoFrameY=-1;
let unitInfoTextFrames=0;
let unitInfoPreSurface=null;
let unitInfoFunctionBefore=null;
let unitInfoFunctionAfter=null;
const readUnitInfoWorkingSurface=()=>{
  const layer=b.add(0xbd044).readS32();
  const width=b.add(0xb9220+layer*4).readS32();
  const height=b.add(0xb9ae0+layer*4).readS32();
  const surface=b.add(0xba21c).readPointer();
  const flip=b.add(0xb8a48+layer*4).readS32()>=0;
  const bytes=new Uint8Array(width*height);
  for(let row=0;row<height;row++){
    const surfaceRow=flip?height-row+0xf:row;
    bytes.set(new Uint8Array(
      surface.add(surfaceRow*width).readByteArray(width)
    ),row*width);
  }
  return {bytes,width,height};
};
const readUnitInfoWorkingRegion=(x,y,width,height)=>{
  const working=readUnitInfoWorkingSurface();
  const region=new Uint8Array(width*height);
  for(let row=0;row<height;row++){
    region.set(working.bytes.subarray(
      (y+row)*working.width+x,(y+row)*working.width+x+width
    ),row*width);
  }
  return region;
};
for(const [rva,label,onEnter] of [
  [0xedc0,'text-byte',function(args){
    const state=this.context.ecx;
    send({event:'unit-information-text-byte',value:args[0].toUInt32()&0xff,
      x:state.add(4).readS32(),y:state.add(8).readS32(),
      foreground:state.readU8(),green:state.add(1).readU8(),
      blue:state.add(2).readU8(),shadow:state.add(0x20).readU32(),
      shadowMode:state.add(0x34).readU32(),
      controlMode:state.add(0x3c).readU32()});
  }],
  [0xfaa0,'text-output',function(args){
    const candidates=[0,1].map(index=>{
      try{
        const pointer=args[index];
        if(!pointer||pointer.isNull()||!Process.findRangeByAddress(pointer))return null;
        const bytes=new Uint8Array(pointer.readByteArray(64));
        const end=bytes.indexOf(0);
        return {index,pointer:pointer.toString(),
          bytes:Array.from(bytes.slice(0,end<0?bytes.length:end))};
      }catch(e){return null;}
    }).filter(Boolean);
    send({event:'unit-information-text-output',candidates,
      ecx:this.context.ecx.toString(),edx:this.context.edx.toString()});
  }],
  [0x51913,'battle-layer',function(args){
    const width=args[2].toUInt32(),height=args[3].toUInt32();
    this.battleLayer={
      x:args[0].toInt32(),y:args[1].toInt32(),width,height,
      surface:b.add(0xbd044).readS32()};
    const bytes=new Uint8Array(args[4].readByteArray(width*height));
    const surface=b.add(0xbd044).readS32();
    let hash=0x811c9dc5;
    for(const value of bytes)hash=Math.imul(hash^value,0x01000193)>>>0;
    send({event:'unit-information-battle-layer',
      x:args[0].toInt32(),y:args[1].toInt32(),
      width,height,source:args[4].toString(),
      operation:args[5].toUInt32(),hash,
      surface,origin:[
        b.add(0xb8598+surface*8).readS32(),
        b.add(0xb859c+surface*8).readS32()],
      clip:[0,4,8,0xc].map(offset=>
        b.add(0xbd120+surface*0x10+offset).readS32()),
      drawMode:b.add(0xb88b8+surface).readS8(),
      drawValue:b.add(0xba3e0+surface*4).readS32(),
      firstBytes:Array.from(bytes.slice(0,16)),
      bytes:width===48&&height===48?Array.from(bytes):undefined,
      backtrace:width===48&&height===48
        ?Thread.backtrace(this.context,Backtracer.ACCURATE).slice(0,8)
          .map(address=>DebugSymbol.fromAddress(address).toString())
        :undefined});
  }],
  [0xebd7,'move-to-xy',function(args){
    this.state=this.context.ecx;
    this.argumentX=args[0].toInt32();this.argumentY=args[1].toInt32();
  }],
  [0x7d38d,'blit-resource',function(args){
    send({event:'unit-information-layout-call',label:'blit-resource',
      x:args[0].toInt32(),y:args[1].toInt32(),
      resource:args[2].toUInt32()});
  }],
  [0x5111c,'status-ratio',function(args){
    send({event:'unit-information-layout-call',label:'status-ratio',
      kind:args[0].toUInt32(),value:args[1].toUInt32(),
      maximum:args[2].toUInt32()});
  }],
  [0x5119f,'single-status',function(args){
    send({event:'unit-information-layout-call',label:'single-status',
      kind:args[0].toUInt32(),x:args[1].toUInt32(),
      y:args[2].toInt32(),actor:args[3].toString(),
      value:args[4].toUInt32()});
  }],
  [0x50ed5,'dual-status',function(args){
    send({event:'unit-information-layout-call',label:'dual-status',
      kind:args[0].toUInt32(),x:args[1].toUInt32(),
      y:args[2].toInt32(),actor:args[3].toString(),
      first:args[4].toUInt32(),second:args[5].toUInt32(),
      variant:args[6].toUInt32()});
  }],
  [0x3f84d,'terrain-adaptation',function(){ }],
  [0x53e81,'restore-frame-detail',function(args){
    send({event:'unit-information-layout-call',label:'restore-frame-detail',
      value:args[0].toUInt32()});
  }]
]){
  try{
    Interceptor.attach(b.add(rva),{
      onEnter(args){
        if(!unitInfoCallActive)return;
        this.active=true;onEnter.call(this,args);
      },
      onLeave(retval){
        if(!this.active)return;
        if(rva===0xebd7){
          send({event:'unit-information-layout-call',label,
            argumentX:this.argumentX,argumentY:this.argumentY,
            state:this.state.toString(),
            x:this.state.add(4).readS32(),y:this.state.add(8).readS32()});
        }else if(rva===0x51913&&this.battleLayer){
          const row=this.battleLayer;
          const layer=b.add(0xbd044).readS32();
          const screenWidth=b.add(0xb9220+layer*4).readS32();
          const screenHeight=b.add(0xb9ae0+layer*4).readS32();
          const surface=b.add(0xba21c).readPointer();
          const flip=b.add(0xb8a48+layer*4).readS32()>=0;
          const output=[];
          for(let y=0;y<row.height&&row.y+y<screenHeight;y++){
            const surfaceRow=flip?screenHeight-(row.y+y)+0xf:row.y+y;
            output.push(...new Uint8Array(surface.add(
              surfaceRow*screenWidth+row.x).readByteArray(row.width)));
          }
          send({event:'unit-information-battle-layer-after',
            x:row.x,y:row.y,width:row.width,height:row.height,
            output:row.width*row.height<=576?output:undefined});
        }else if(rva===0x3f84d){
          send({event:'unit-information-layout-call',label,
            result:retval.toUInt32()});
        }
      }
    });
  }catch(e){
    send({event:'unit-information-layout-hook-error',label,error:String(e)});
  }
}
const captureNativeClientWindow=(hwnd)=>{
  const gdi32=Process.getModuleByName('gdi32.dll');
  const user32=Process.getModuleByName('user32.dll');
  const getDC=new NativeFunction(
    user32.getExportByName('GetDC'),'pointer',['pointer']
  );
  const releaseDC=new NativeFunction(
    user32.getExportByName('ReleaseDC'),'int',['pointer','pointer']
  );
  const getClientRect=new NativeFunction(
    user32.getExportByName('GetClientRect'),'int',['pointer','pointer']
  );
  const createCompatibleDC=new NativeFunction(
    gdi32.getExportByName('CreateCompatibleDC'),'pointer',['pointer']
  );
  const createCompatibleBitmap=new NativeFunction(
    gdi32.getExportByName('CreateCompatibleBitmap'),'pointer',
    ['pointer','int','int']
  );
  const selectObject=new NativeFunction(
    gdi32.getExportByName('SelectObject'),'pointer',['pointer','pointer']
  );
  const bitBlt=new NativeFunction(
    gdi32.getExportByName('BitBlt'),'int',[
      'pointer','int','int','int','int','pointer','int','int','uint'
    ]
  );
  const getDIBits=new NativeFunction(
    gdi32.getExportByName('GetDIBits'),'int',[
      'pointer','pointer','uint','uint','pointer','pointer','uint'
    ]
  );
  const deleteObject=new NativeFunction(
    gdi32.getExportByName('DeleteObject'),'int',['pointer']
  );
  const deleteDC=new NativeFunction(
    gdi32.getExportByName('DeleteDC'),'int',['pointer']
  );
  const client=Memory.alloc(16);
  if(hwnd.isNull()||!getClientRect(hwnd,client)){
    throw new Error('native battle window client is unavailable');
  }
  const width=client.add(8).readS32()-client.add(0).readS32();
  const height=client.add(12).readS32()-client.add(4).readS32();
  const source=getDC(hwnd);
  if(source.isNull())throw new Error('GetDC failed');
  const memory=createCompatibleDC(source);
  const bitmap=createCompatibleBitmap(source,width,height);
  const previous=selectObject(memory,bitmap);
  try{
    if(!bitBlt(memory,0,0,width,height,source,0,0,0x00cc0020)){
      throw new Error('BitBlt failed');
    }
    const info=Memory.alloc(0x28);
    info.writeU32(0x28);info.add(4).writeS32(width);
    info.add(8).writeS32(-height);info.add(12).writeU16(1);
    info.add(14).writeU16(32);info.add(16).writeU32(0);
    info.add(20).writeU32(width*height*4);
    const pixels=Memory.alloc(width*height*4);
    if(getDIBits(memory,bitmap,0,height,pixels,info,0)!==height){
      throw new Error('GetDIBits failed');
    }
    return {width,height,
      bytes:new Uint8Array(pixels.readByteArray(width*height*4))};
  }finally{
    selectObject(memory,previous);deleteObject(bitmap);
    deleteDC(memory);releaseDC(hwnd,source);
  }
};
let targetFrameX=0;
let targetFrameY=0;
let targetFramePreDark=null;
let targetFrameBeforeDark=null;
let targetFrameAfterDark=null;
try{
  Interceptor.attach(b.add(0x7e251),{
    onEnter(args){
      this.capture=captureTargetPanelBackground
        &&args[2].toInt32()===0x98&&args[3].toInt32()===0x68;
      this.buffer=this.capture?args[4]:null;
      if(this.capture){
        targetPanelCaptureX=args[0].toInt32();
        targetPanelCaptureY=args[1].toInt32();
        targetPanelGeometryPending=true;
      }
      const captureWidth=args[2].toInt32();
      const captureHeight=args[3].toInt32();
      if(unitInfoCallActive&&captureWidth===0xc0&&captureHeight===0x60){
        unitInfoFrameX=args[0].toInt32();
        unitInfoFrameY=args[1].toInt32();
      }
      if(captureTargetPanelBackground
          &&captureWidth===0xc0&&captureHeight===0x90){
        targetFrameX=args[0].toInt32();
        targetFrameY=args[1].toInt32();
        send({event:'target-panel-screen-frame',
          x:targetFrameX,y:targetFrameY,width:captureWidth,height:captureHeight,
          cameraX:b.add(0xb4254).readS32(),
          cameraY:b.add(0xb4258).readS32()});
        try{
          const layer=b.add(0xbd044).readS32();
          const screenWidth=b.add(0xb9220+layer*4).readS32();
          const screenHeight=b.add(0xb9ae0+layer*4).readS32();
          const base=b.add(0xba21c).readPointer();
          const flip=b.add(0xb8a48+layer*4).readS32()>=0;
          const bytes=new Uint8Array(0xc0*0x90);
          for(let row=0;row<0x90;row++){
            const surfaceRow=flip
              ?screenHeight-(targetFrameY+row)+0xf:targetFrameY+row;
            const source=base.add(surfaceRow*screenWidth+targetFrameX)
              .readByteArray(0xc0);
            bytes.set(new Uint8Array(source),row*0xc0);
          }
          targetFrameBeforeDark=Array.from(bytes);
        }catch(e){
          send({event:'target-panel-before-dark-error',error:String(e)});
        }
        targetFramePreDark=Array.from(new Uint8Array(
          args[4].readByteArray(Math.trunc(captureWidth*captureHeight/2))
        ));
      }
    },
    onLeave(){
      if(!this.capture||this.buffer===null)return;
      targetPanelBackground=Array.from(new Uint8Array(
        this.buffer.readByteArray(0x98*0x68)
      ));
    }
  });
  send({event:'target-panel-background-hook-installed'});
}catch(e){
  send({event:'target-panel-background-hook-error',error:String(e)});
}
try{
  Interceptor.attach(b.add(0x7d308),{
    onEnter(args){
      this.pending=targetPanelGeometryPending;
      this.x=args[0].toInt32();
      this.y=args[1].toInt32();
      if(unitInfoRowActive){
        unitInfoRowX=this.x;
        unitInfoRowY=this.y;
      }
    },
    onLeave(retval){
      if(!this.pending)return;
      targetPanelGeometryPending=false;
      targetPanelSurfaceBase=b.add(0xba21c).readPointer();
      targetPanelSurfacePointer=retval;
      const offset=retval.sub(targetPanelSurfaceBase).toInt32();
      const layer=b.add(0xbd044).readS32();
      const width=b.add(0xb9220+layer*4).readS32();
      const height=b.add(0xb9ae0+layer*4).readS32();
      targetPanelSurfaceFlip=b.add(0xb8a48+layer*4).readS32()>=0;
      const row=targetPanelSurfaceFlip?height-this.y+0xf:this.y;
      if(row!==0&&(offset-this.x)%row===0){
        targetPanelSurfaceStride=(offset-this.x)/row;
      }
      send({event:'target-panel-surface-geometry',
        x:this.x,y:this.y,row,offset,width,height,
        flip:targetPanelSurfaceFlip,stride:targetPanelSurfaceStride,
        cameraX:b.add(0xb4254).readS32(),
        cameraY:b.add(0xb4258).readS32()});
    }
  });
  send({event:'target-panel-surface-geometry-hook-installed'});
}catch(e){
  send({event:'target-panel-surface-geometry-hook-error',error:String(e)});
}
try{
  Interceptor.attach(b.add(0x7e09b),{
    onEnter(args){
      this.capture=captureTargetPanelBackground&&targetFramePreDark!==null
        &&args[2].toInt32()===0xc0&&args[3].toInt32()===0x90;
    },
    onLeave(){
    if(!this.capture)return;
    try{
      const layer=b.add(0xbd044).readS32();
      const screenWidth=b.add(0xb9220+layer*4).readS32();
      const screenHeight=b.add(0xb9ae0+layer*4).readS32();
      const stride=targetPanelSurfaceStride||screenWidth;
      const base=targetPanelSurfaceBase||b.add(0xba21c).readPointer();
      const flip=b.add(0xb8a48+layer*4).readS32()>=0;
      const bytes=new Uint8Array(0xc0*0x90);
      for(let row=0;row<0x90;row++){
        const surfaceRow=flip
          ?screenHeight-(targetFrameY+row)+0xf:targetFrameY+row;
        const source=base.add(surfaceRow*stride+targetFrameX)
          .readByteArray(0xc0);
        bytes.set(new Uint8Array(source),row*0xc0);
      }
      targetFrameAfterDark=Array.from(bytes);
    }catch(e){
      send({event:'target-panel-dark-frame-error',error:String(e)});
    }
  }});
  send({event:'target-panel-dark-frame-hook-installed'});
}catch(e){
  send({event:'target-panel-dark-frame-hook-error',error:String(e)});
}
try{
  Interceptor.attach(b.add(0x9680),{
    onEnter(args){
      this.slot=args[1].toInt32();
    },
    onLeave(retval){
      if(!targetPanelActive)return;
      send({event:'target-panel-item-value',
        slot:this.slot,value:retval.toInt32()&0xff});
    }
  });
  send({event:'target-panel-item-value-hook-installed'});
}catch(e){
  send({event:'target-panel-item-value-hook-error',error:String(e)});
}
try{
  Interceptor.attach(b.add(0x5119f),{onEnter(args){
    if(!unitInfoCaptureActive)return;
    const actor=args[3];
    send({event:'unit-information-status-bar-call',
      kind:args[0].toUInt32()&0xff,
      x:args[1].toUInt32(),y:args[2].toUInt32(),
      actorHp:actor.add(0x10).readU32(),
      actorMp:actor.add(0x14).readU32(),
      value:args[4].toUInt32()});
  }});
  Interceptor.attach(b.add(0x5111c),{onEnter(args){
    if(!unitInfoCaptureActive)return;
    this.ratioInput={kind:args[3].toUInt32()&0xff,
      value:args[4].toUInt32()};
  },onLeave(retval){
    if(!this.ratioInput)return;
    send({event:'unit-information-status-ratio',
      ...this.ratioInput,ratio:retval.toUInt32()});
    this.ratioInput=null;
  }});
  send({event:'unit-information-status-hooks-installed'});
}catch(e){
  send({event:'unit-information-status-hook-error',error:String(e)});
}
try{
  Interceptor.attach(b.add(0xf279),{onEnter(args){
    if(!unitInfoCaptureActive)return;
    this.shadowInput=args[0];
    this.shadowOutput=args[1];
    this.shadowDoubleByte=args[2].toInt32();
  },onLeave(){
    if(!this.shadowInput)return;
    const length=this.shadowDoubleByte===1?16:32;
    send({event:'unit-information-shadow-mask',
      doubleByte:this.shadowDoubleByte,
      input:Array.from(new Uint8Array(this.shadowInput.readByteArray(length))),
      output:Array.from(new Uint8Array(this.shadowOutput.readByteArray(length)))});
    this.shadowInput=null;
  }});
  send({event:'unit-information-shadow-hook-installed'});
}catch(e){
  send({event:'unit-information-shadow-hook-error',error:String(e)});
}
try{
  Interceptor.attach(b.add(0x1e5db),{onEnter(){
    targetPanelDepth++;
    if(unitInfoCaptureActive){
      const layer=b.add(0xbd044).readS32();
      unitInfoFrameEvents.push({
        phase:'begin',depth:targetPanelDepth,layer,
        width:b.add(0xb9220+layer*4).readS32(),
        height:b.add(0xb9ae0+layer*4).readS32()
      });
    }
  }});
  Interceptor.attach(b.add(0x1e5f6),{onLeave(){
    if(targetPanelDepth>0)targetPanelDepth--;
    if(unitInfoCaptureActive){
      const layer=b.add(0xbd044).readS32();
      unitInfoFrameEvents.push({
        phase:'end',depth:targetPanelDepth,layer,
        width:b.add(0xb9220+layer*4).readS32(),
        height:b.add(0xb9ae0+layer*4).readS32()
      });
    }
    // The 0x4404BD hook owns the complete 4x2 capture. Nested 0x41E5DB/5F6
    // pairs include icon and text surfaces whose restored depth also equals
    // the base, so capturing here would mix unrelated sub-frames into the
    // oracle.
    if(!targetPanelActive||targetPanelDepth!==targetPanelBaseDepth+1
        ||targetPanelFrames.length>=32)return;
    try{
      const layer=b.add(0xbd044).readS32();
      const width=b.add(0xb9220+layer*4).readS32();
      const height=b.add(0xb9ae0+layer*4).readS32();
      const x=targetPanelCaptureX-0x30;
      // The 0x47E251 capture origin is local_24+0x20. The 4x3 frame top is
      // local_24-0x08, exactly 0x28 above it.
      const y=targetPanelCaptureY-0x28;
      if(x<0||y<0||x+0xc0>width||y+0x90>height)return;
      const stride=targetPanelSurfaceStride||width;
      const base=targetPanelSurfaceBase||b.add(0xba21c).readPointer();
      const flip=b.add(0xb8a48+layer*4).readS32()>=0;
      const bytes=new Uint8Array(0xc0*0x90);
      for(let row=0;row<0x90;row++){
        const surfaceRow=flip?height-(y+row)+0xf:y+row;
        const source=base.add(surfaceRow*stride+x).readByteArray(0xc0);
        bytes.set(new Uint8Array(source),row*0xc0);
      }
      targetPanelFrames.push({
        index:targetPanelFrames.length,x,y,width:0xc0,height:0x90,
        layer,stride,flip,screenWidth:width,screenHeight:height,
        depth:targetPanelDepth,baseDepth:targetPanelBaseDepth,
        bytes:Array.from(bytes)
      });
    }catch(e){
      send({event:'target-panel-frame-error',error:String(e)});
    }
  }});
  Interceptor.attach(b.add(0x50036),{
    onEnter(){
      targetPanelBaseDepth=targetPanelDepth;
      targetPanelFrames=[];
      targetPanelGeometryPending=false;
      targetFrameAfterDark=null;
      targetPanelActive=true;
    },
    onLeave(){
      targetPanelActive=false;
    }
  });
  Interceptor.attach(b.add(0x404bd),{
    onEnter(args){
      if(!unitInfoCaptureActive)return;
      unitInfoCallActive=true;
      const rowMode=args[0].toUInt32()&0xff;
      send({event:'unit-information-row-enter',
        rowMode,animationPhase:b.add(0xb3d0d).readU8()});
      if(rowMode===1||rowMode===2||rowMode===3||rowMode===4){
        const width=b.add(0xb422c).readU8();
        const height=b.add(0xb422d).readU8();
        const map=b.add(0xb3d08).readU8();
        const prefix='row-mode'+rowMode+'-';
        const emit=(kind,pointer,size)=>send({
          event:'runtime-snapshot',prefix,kind,width,height,map
        },pointer.readByteArray(size));
        emit('characters',b.add(0xa1b68),512*72);
        emit('actor-records',b.add(0xb2c50),115*36);
        emit('common',b.add(0xb0770),0x2a8);
        emit('state',b.add(0xb3d08),1266);
        emit('map-view',b.add(0xb4250),0x54);
        emit(
          'terrain',b.add(0xaeb38+12).readPointer().add(0x640),
          width*height
        );
      }
      unitInfoPreSurface=readUnitInfoWorkingSurface();
      unitInfoFrameX=-1;
      unitInfoFrameY=-1;
      unitInfoTextFrames=0;
    },
    onLeave(){
      if(!unitInfoCallActive)return;
      unitInfoCallActive=false;
      if(!unitInfoCaptureActive||unitInfoFrameX<0||unitInfoFrameY<0)return;
      try{
        const layer=b.add(0xbd044).readS32();
        const width=b.add(0xb9220+layer*4).readS32();
        const height=b.add(0xb9ae0+layer*4).readS32();
        const stride=width;
        const surface=b.add(0xba21c).readPointer();
        const flip=b.add(0xb8a48+layer*4).readS32()>=0;
        const frameWidth=0xc0,frameHeight=0x60;
        if(unitInfoFrameX+frameWidth>width||
            unitInfoFrameY+frameHeight>height)return;
        const bytes=new Uint8Array(frameWidth*frameHeight);
        for(let row=0;row<frameHeight;row++){
          const surfaceRow=flip
            ?height-(unitInfoFrameY+row)+0xf:unitInfoFrameY+row;
          bytes.set(new Uint8Array(
            surface.add(surfaceRow*stride+unitInfoFrameX)
              .readByteArray(frameWidth)
          ),row*frameWidth);
        }
        if(unitInfoCapturedFrame===null)unitInfoCapturedFrame=Array.from(bytes);
        unitInfoCapturedFrames.push({
          index:unitInfoCapturedFrames.length,
          x:unitInfoFrameX,y:unitInfoFrameY,
          width:frameWidth,height:frameHeight,
          bytes:Array.from(bytes)
        });
        send({event:'unit-information-row-window-ready',
          x:unitInfoFrameX,y:unitInfoFrameY,
          width:frameWidth,height:frameHeight});
        try{
          // The 4x2 function paints text and gauges through GDI, so the
          // indexed surface is intentionally not a complete visual oracle.
          // Capture its client DC in-process while the game thread is paused.
          const gdi32=Process.getModuleByName('gdi32.dll');
          const user32=Process.getModuleByName('user32.dll');
          const getDC=new NativeFunction(
            user32.getExportByName('GetDC'),'pointer',['pointer']
          );
          const releaseDC=new NativeFunction(
            user32.getExportByName('ReleaseDC'),'int',
            ['pointer','pointer']
          );
          const getClientRect=new NativeFunction(
            user32.getExportByName('GetClientRect'),'int',
            ['pointer','pointer']
          );
          const createCompatibleDC=new NativeFunction(
            gdi32.getExportByName('CreateCompatibleDC'),'pointer',
            ['pointer']
          );
          const createCompatibleBitmap=new NativeFunction(
            gdi32.getExportByName('CreateCompatibleBitmap'),'pointer',
            ['pointer','int','int']
          );
          const selectObject=new NativeFunction(
            gdi32.getExportByName('SelectObject'),'pointer',
            ['pointer','pointer']
          );
          const bitBlt=new NativeFunction(
            gdi32.getExportByName('BitBlt'),'int',[
              'pointer','int','int','int','int','pointer','int','int','uint'
            ]
          );
          const getDIBits=new NativeFunction(
            gdi32.getExportByName('GetDIBits'),'int',[
              'pointer','pointer','uint','uint','pointer','pointer','uint'
            ]
          );
          const deleteObject=new NativeFunction(
            gdi32.getExportByName('DeleteObject'),'int',['pointer']
          );
          const deleteDC=new NativeFunction(
            gdi32.getExportByName('DeleteDC'),'int',['pointer']
          );
          const hwnd=b.add(0xbbe80+layer*4).readPointer();
          const client=Memory.alloc(16);
          if(hwnd.isNull()||!getClientRect(hwnd,client)){
            throw new Error('native battle window client is unavailable');
          }
          const width=client.add(8).readS32()-client.add(0).readS32();
          const height=client.add(12).readS32()-client.add(4).readS32();
          const source=getDC(hwnd);
          if(source.isNull())throw new Error('GetDC failed');
          const memory=createCompatibleDC(source);
          const bitmap=createCompatibleBitmap(source,width,height);
          const previous=selectObject(memory,bitmap);
          const copied=bitBlt(
            memory,0,0,width,height,source,0,0,0x00cc0020
          );
          if(!copied)throw new Error('BitBlt failed');
          const info=Memory.alloc(0x28);
          info.writeU32(0x28);info.add(4).writeS32(width);
          info.add(8).writeS32(-height);info.add(12).writeU16(1);
          info.add(14).writeU16(32);info.add(16).writeU32(0);
          info.add(20).writeU32(width*height*4);
          const pixels=Memory.alloc(width*height*4);
          if(getDIBits(memory,bitmap,0,height,pixels,info,0)!==height){
            throw new Error('GetDIBits failed');
          }
          send({event:'unit-information-row-native-window',
            x:unitInfoFrameX,y:unitInfoFrameY,
            width,height},
            new Uint8Array(pixels.readByteArray(width*height*4)).buffer);
          selectObject(memory,previous);deleteObject(bitmap);
          deleteDC(memory);releaseDC(hwnd,source);
        }catch(windowError){
          send({event:'unit-information-row-native-window-error',
            error:String(windowError)});
        }
      }catch(e){
        send({event:'unit-information-row-frame-error',error:String(e)});
      }
    }
  });
  Interceptor.attach(b.add(0xfaa0),{onLeave(){
    if(!unitInfoCallActive||unitInfoTextFrames>=16)return;
    try{
      const layer=b.add(0xbd044).readS32();
      const hwnd=b.add(0xbbe80+layer*4).readPointer();
      const capture=captureNativeClientWindow(hwnd);
      const index=unitInfoTextFrames++;
      send({event:'unit-information-text-window',index,
        x:unitInfoFrameX,y:unitInfoFrameY,
        width:capture.width,height:capture.height},
        capture.bytes.buffer);
    }catch(e){
      send({event:'unit-information-text-window-error',error:String(e)});
    }
  }});
  send({event:'target-panel-frame-hooks-installed'});
}catch(e){
  send({event:'target-panel-frame-hook-error',error:String(e)});
}
rpc.exports.captureNativeDarkeningMap=function(){
  const buffer=Memory.alloc(256);
  for(let index=0;index<256;index++)buffer.add(index).writeU8(index);
  const darken=new NativeFunction(
    b.add(0x30480),'void',['pointer','int','int','uint'],'mscdecl'
  );
  darken(buffer,256,1,4);
  return Array.from(new Uint8Array(buffer.readByteArray(256)));
};
rpc.exports.captureClientWindow=function(hwnd){
  const capture=captureNativeClientWindow(ptr(hwnd));
  return {width:capture.width,height:capture.height,
    bytes:Array.from(capture.bytes)};
};
rpc.exports.captureNativeDarkeningPalette=function(){
  return Array.from(new Uint8Array(b.add(0x97770).readByteArray(768)));
};
rpc.exports.captureResourceBankState=function(){
  function state(rva){
    const bank=b.add(rva);
    return {
      base:bank.add(0xc).readPointer().toString(),
      capacity:bank.add(4).readU32(),
      mode:bank.add(0x10).readU8(),
      header:Array.from(new Uint8Array(bank.readByteArray(0x20)))
    };
  }
  return {surface:state(0xae4c8),palette:state(0xaeb50)};
};
rpc.exports.invokeTargetResourcePanel=function(options){
  const input=options||{};
  const records=b.add(0xb2c50);
  let slot=input.sourceSlot??-1;
  if(slot>=0){
    const actor=records.add(slot*0x24);
    if(actor.add(0x0c).readU8()!==2||actor.add(0x10).readU32()===0){
      return {error:'requested source slot is not an active living controlled actor',slot};
    }
  }else{
    for(let index=0;index<0x73;index++){
      const actor=records.add(index*0x24);
      if(actor.add(0x0c).readU8()===2&&actor.add(0x10).readU32()>0){
        slot=index;
        break;
      }
    }
  }
  if(slot<0){
    const actors=[];
    for(let index=0;index<0x73;index++){
      const actor=records.add(index*0x24);
      const status=actor.add(0x0c).readU8();
      const hp=actor.add(0x10).readU32();
      if(status!==0||hp!==0)actors.push({slot:index,status,hp,byte5:actor.add(5).readU8()});
    }
    return {error:'no live battle actor',actors};
  }
  const selected=records.add(slot*0x24);
  const before=Array.from(new Uint8Array(records.add(slot*0x24).readByteArray(0x24)));
  if(input.rowMode!==undefined&&input.rowMode!==null){
    const rowMode=input.rowMode|0;
    const sourceSlot=slot;
    const view=b.add(0xb4250);
    const viewBefore=Array.from(new Uint8Array(view.readByteArray(0x54)));
    let column=-1,row=-1;
    let unitInformationEntries=0;
    const unitInformationCalls=[];
    const previewMouseActions=[];
    const unitInformationHook=Interceptor.attach(b.add(0x404bd),{
      onEnter(args){
        unitInformationEntries++;
        unitInformationCalls.push({
          mode:args[0].toUInt32()&0xff,
          targetSlot:args[1].toUInt32()&0xff,
          effectId:args[2].toUInt32()&0xff,
          rng:b.add(0x8ecd4).readU32()
        });
      }
    });
    const previewMouseHook=Interceptor.attach(b.add(0x2c56b),{
      onLeave(retval){previewMouseActions.push(retval.toUInt32()&0xffffffff);}
    });
    const hook=Interceptor.attach(b.add(0x53c17),{
      onEnter(args){
        const surfaceIndex=b.add(0xbd044).readS32();
        const frameX=(args[0].toInt32()&0xff)*0x30+view.add(0x3c).readS32();
        const frameY=(args[1].toInt32()&0xff)*0x30+view.add(0x40).readS32();
        const frameWidth=(args[2].toInt32()&0xff)*0x30;
        const frameHeight=(args[3].toInt32()&0xff)*0x30;
        this.frame={x:frameX,y:frameY,width:frameWidth,height:frameHeight};
        unitInfoFunctionBefore=readUnitInfoWorkingRegion(
          frameX,frameY,frameWidth,frameHeight
        );
        send({event:'unit-information-battlefield-frame',
          column:args[0].toInt32()&0xff,row:args[1].toInt32()&0xff,
          columns:args[2].toInt32()&0xff,rows:args[3].toInt32()&0xff,
          viewOffsetX:view.add(0x3c).readS32(),
          viewOffsetY:view.add(0x40).readS32(),
          surfaceOriginX:b.add(0xb8598+surfaceIndex*8).readS32(),
          surfaceOriginY:b.add(0xb8598+surfaceIndex*8+4).readS32(),
          clip:[0,4,8,0xc].map(offset=>
            b.add(0xbd120+surfaceIndex*0x10+offset).readS32())});
        if(column>=0)return;
        column=args[0].toInt32()&0xff;
        row=args[1].toInt32()&0xff;
      },
      onLeave(){
        if(!this.frame)return;
        unitInfoFunctionAfter=readUnitInfoWorkingRegion(
          this.frame.x,this.frame.y,this.frame.width,this.frame.height
        );
      }
    });
    targetPanelGeometryPending=true;
    unitInfoRowActive=true;
    unitInfoCapturedFrame=null;
    unitInfoPreSurface=null;
    unitInfoFunctionBefore=null;
    unitInfoFunctionAfter=null;
    unitInfoCapturedFrames=[];
    unitInfoFrameEvents=[];
    unitInfoCaptureBaseDepth=targetPanelDepth;
    unitInfoCaptureActive=true;
    const readWorkingSurface=()=>{
      const layer=b.add(0xbd044).readS32();
      const width=b.add(0xb9220+layer*4).readS32();
      const height=b.add(0xb9ae0+layer*4).readS32();
      const surface=b.add(0xba21c).readPointer();
      const flip=b.add(0xb8a48+layer*4).readS32()>=0;
      const bytes=new Uint8Array(width*height);
      for(let row=0;row<height;row++){
        const surfaceRow=flip?height-row+0xf:row;
        bytes.set(new Uint8Array(
          surface.add(surfaceRow*width).readByteArray(width)
        ),row*width);
      }
      return {bytes,width,height,layer,flip};
    };
    const surfaceBefore=readWorkingSurface();
    let previewTargetSlot=input.targetSlot??null;
    if(previewTargetSlot===null){
      const sameSideRow=rowMode===3||rowMode===4;
      for(let index=0;index<0x73;index++){
        const candidate=records.add(index*0x24);
        if(candidate.add(0x0c).readU8()!==2
            ||candidate.add(0x10).readU32()===0)continue;
        if(index===sourceSlot)continue;
        const candidateSameSide=(index<0x23)===(sourceSlot<0x23);
        if(candidateSameSide!==sameSideRow)continue;
        previewTargetSlot=index;
        break;
      }
    }
    if(previewTargetSlot===null){
      throw new Error('no opposite-side target for action preview');
    }
    const previewEffectId=input.effectId??0;
    const previewRngBefore=b.add(0x8ecd4).readU32();
    try{
      if(rowMode===0&&input.sourceSlot!==undefined&&input.sourceSlot!==null
          &&!invokeFullActionPreview){
        // Diagnostic path for non-default source actors. 0x44049E is the
        // complete default-row wrapper and does not introduce the surrounding
        // 0x441488 input loop.
        const invokeRow=new NativeFunction(
          b.add(0x4049e),'void',['pointer'],'thiscall'
        );
        invokeRow(selected);
      }else if(!invokeFullActionPreview&&rowMode===1
          &&input.sourceSlot!==undefined&&input.sourceSlot!==null){
        const clearRow=new NativeFunction(
          b.add(0x53e32),'void',['pointer'],'fastcall'
        );
        const centerTarget=new NativeFunction(
          b.add(0x54f10),'void',['pointer','uint8','int'],'thiscall'
        );
        const markTarget=new NativeFunction(
          b.add(0x53a40),'void',['pointer','uint8'],'thiscall'
        );
        const invokeRow=new NativeFunction(
          b.add(0x404bd),'void',['pointer','int','uint','uint'],'thiscall'
        );
        clearRow(selected);
        centerTarget(b.add(0xb4250),previewTargetSlot,0);
        markTarget(b.add(0xb4250),previewTargetSlot);
        invokeRow(records.add(previewTargetSlot*0x24),1,sourceSlot,0xff);
      }else if(!invokeFullActionPreview
          &&(rowMode===2||rowMode===3||rowMode===4)){
        // 0x4541A9 calls 0x4404BD directly for item/strategy modes. The
        // actor record is the hovered target; the second argument is the
        // current actor slot, not the target slot.
        const clearRow=new NativeFunction(
          b.add(0x53e32),'void',['pointer'],'fastcall'
        );
        const targetActor=records.add(previewTargetSlot*0x24);
        const invokeRow=new NativeFunction(
          b.add(0x404bd),'void',['pointer','int','uint','uint'],'thiscall'
        );
        if(rowMode===2||rowMode===4){
          // The native strategy/item target loop presents the hovered cell
          // before 0x4404BD. Center the relevant actor so the row reaches
          // 0x453C17 instead of projecting off-screen in the direct probe.
          const center=new NativeFunction(
            b.add(0x5503f),'void',['pointer','uint8','uint8'],'thiscall'
          );
          const centerActor=rowMode===4?targetActor:selected;
          center(b.add(0xb4250),centerActor.add(6).readU8(),
            centerActor.add(7).readU8());
          const moveCursor=new NativeFunction(
            b.add(0x544d3),'void',['pointer','pointer'],'thiscall'
          );
          moveCursor(b.add(0xb4250),centerActor.add(6));
        }
        clearRow(selected);
        if(rowMode===2){
          const centerTarget=new NativeFunction(
            b.add(0x54f10),'void',['pointer','uint8','int'],'thiscall'
          );
          const markTarget=new NativeFunction(
            b.add(0x53a40),'void',['pointer','uint8'],'thiscall'
          );
          centerTarget(b.add(0xb4250),previewTargetSlot,0);
          markTarget(b.add(0xb4250),previewTargetSlot);
        }
        invokeRow(targetActor,rowMode,sourceSlot,previewEffectId);
      }else{
        const invokeRow=new NativeFunction(
          b.add(0x41488),'void',['pointer','int','uint','uint'],'thiscall'
        );
        invokeRow(selected,rowMode,previewTargetSlot,previewEffectId);
      }
    }finally{
      unitInfoRowActive=false;
      unitInfoCaptureActive=false;
      targetPanelGeometryPending=false;
      unitInformationHook.detach();
      previewMouseHook.detach();
      hook.detach();
    }
    if(column<0||row<0)throw new Error('native 0x453C17 was not reached');
    const surfaceAfter=readWorkingSurface();
    let diffLeft=surfaceBefore.width,diffTop=surfaceBefore.height;
    let diffRight=-1,diffBottom=-1,changedPixels=0;
    for(let pixel=0;pixel<surfaceBefore.bytes.length;pixel++){
      if(surfaceBefore.bytes[pixel]===surfaceAfter.bytes[pixel])continue;
      changedPixels++;
      const x=pixel%surfaceBefore.width,y=Math.trunc(pixel/surfaceBefore.width);
      diffLeft=Math.min(diffLeft,x);diffTop=Math.min(diffTop,y);
      diffRight=Math.max(diffRight,x);diffBottom=Math.max(diffBottom,y);
    }
    const capturedGeometry=unitInfoCapturedFrames.length>0
      ?unitInfoCapturedFrames[0]:null;
    const x=capturedGeometry?.x
      ??(unitInfoRowX||(view.add(0x3c).readS32()+column*0x30));
    const y=capturedGeometry?.y
      ??(unitInfoRowY||(view.add(0x40).readS32()+row*0x30));
    let diffFrame=null,diffGeometry=null;
    if(diffRight>=0){
      const diffWidth=diffRight-diffLeft+1;
      const diffHeight=diffBottom-diffTop+1;
      diffFrame=new Uint8Array(diffWidth*diffHeight);
      for(let row=0;row<diffHeight;row++){
        diffFrame.set(surfaceAfter.bytes.subarray(
          (diffTop+row)*surfaceAfter.width+diffLeft,
          (diffTop+row)*surfaceAfter.width+diffRight+1
        ),row*diffWidth);
      }
      diffGeometry={x:diffLeft,y:diffTop,width:diffWidth,height:diffHeight};
    }
    const layer=b.add(0xbd044).readS32();
    const screenWidth=b.add(0xb9220+layer*4).readS32();
    const screenHeight=b.add(0xb9ae0+layer*4).readS32();
    const stride=screenWidth;
    const surface=b.add(0xba21c).readPointer();
    const flip=b.add(0xb8a48+layer*4).readS32()>=0;
    const width=0xc0,height=0x60;
    if(x<0||y<0||x+width>screenWidth||y+height>screenHeight){
      throw new Error('native 4x2 unit row is outside the surface');
    }
    const rowPreSurface=unitInfoPreSurface??surfaceBefore;
    const preRowFrame=new Uint8Array(width*height);
    const surfaceAfterFrame=new Uint8Array(width*height);
    for(let frameRow=0;frameRow<height;frameRow++){
      preRowFrame.set(rowPreSurface.bytes.subarray(
        (y+frameRow)*rowPreSurface.width+x,
        (y+frameRow)*rowPreSurface.width+x+width
      ),frameRow*width);
      surfaceAfterFrame.set(surfaceAfter.bytes.subarray(
        (y+frameRow)*surfaceAfter.width+x,
        (y+frameRow)*surfaceAfter.width+x+width
      ),frameRow*width);
    }
    const frame=unitInfoCapturedFrame
      ?Uint8Array.from(unitInfoCapturedFrame)
      :new Uint8Array(width*height);
    if(unitInfoCapturedFrame===null)for(let frameRow=0;frameRow<height;frameRow++){
      const surfaceRow=flip
        ?screenHeight-(y+frameRow)+0xf:y+frameRow;
      frame.set(new Uint8Array(
        surface.add(surfaceRow*stride+x).readByteArray(width)
      ),frameRow*width);
    }
    view.writeByteArray(viewBefore);
    const after=Array.from(new Uint8Array(records.add(slot*0x24).readByteArray(0x24)));
    return {
      slot,before,after,
      changed:before.some((value,index)=>value!==after[index]),
      rowFrame:Array.from(frame),
      preRowFrame:Array.from(preRowFrame),
      surfaceAfterFrame:Array.from(surfaceAfterFrame),
      functionFrameBefore:unitInfoFunctionBefore
        ?Array.from(unitInfoFunctionBefore):null,
      functionFrameAfter:unitInfoFunctionAfter
        ?Array.from(unitInfoFunctionAfter):null,
      rowGeometry:{x,y,width,height,layer,stride,flip,screenWidth,screenHeight,column,row},
      surfaceDiff:{changedPixels,
        bounds:diffRight>=0?[diffLeft,diffTop,diffRight,diffBottom]:null,
        geometry:diffGeometry},
      surfaceDiffFrame:diffFrame?Array.from(diffFrame):null,
      unitInfoFrameEvents,
      unitInfoCapturedFrames,
      unitInformationEntries,
      unitInformationCalls,
      previewMouseActions,
      preview:{rowMode,targetSlot:previewTargetSlot,
        effectId:previewEffectId,rngBefore:previewRngBefore,
        rngAfter:b.add(0x8ecd4).readU32()},
      palette:Array.from(new Uint8Array(b.add(0xb9548).readByteArray(0x400)))
    };
  }
  const originalHp=selected.add(0x10).readU32();
  const originalMp=selected.add(0x14).readU32();
  const originalByte5=selected.add(5).readU8();
  selected.add(5).writeU8(0);
  if(originalHp===0)selected.add(0x10).writeU32(1);
  if(originalMp===0)selected.add(0x14).writeU32(0);
  const invoke=new NativeFunction(
    b.add(0x50984),'void',
    ['uint','uint','int','int','uint','uint','uint','int'],
    'mscdecl'
  );
  targetPanelBackground=null;
  targetPanelFrames=[];
  targetFramePreDark=null;
  targetFrameBeforeDark=null;
  targetFrameAfterDark=null;
  captureTargetPanelBackground=true;
  try{
    invoke(
      slot,
      (input.objectId||0)&0xff,
      input.hpChange|0,
      input.mpChange|0,
      (input.statusChange||0)>>>0,
      (input.itemGrowth0||0)>>>0,
      (input.itemGrowth1||0)>>>0,
      input.finalFlag|0
    );
  }finally{
    captureTargetPanelBackground=false;
  }
  selected.add(5).writeU8(originalByte5);
  selected.add(0x10).writeU32(originalHp);
  selected.add(0x14).writeU32(originalMp);
  const after=Array.from(new Uint8Array(records.add(slot*0x24).readByteArray(0x24)));
  return {
    slot,before,after,
    changed:before.some((value,index)=>value!==after[index]),
    background:targetPanelBackground,
    frameBeforeDark:targetFrameBeforeDark,
    frameAfterDark:targetFrameAfterDark,
    frames:targetPanelFrames,
    palette:Array.from(new Uint8Array(b.add(0xb9548).readByteArray(0x400)))
  };
};
'''.replace('TRACE_CHARACTER_FIELDS',json.dumps(character_trace_fields)).replace('SKIP_INTRO',json.dumps(args.skip_intro)).replace('TRACE_NAME_CACHE',json.dumps(args.trace_name_cache)).replace('TRACE_COMMON_WRITES',json.dumps(args.trace_common_writes)).replace('CAPTURE_ACTION_MENU',json.dumps(args.capture_action_menu)).replace('TRACE_LIST_ROW_COLORS',json.dumps(args.trace_list_row_colors)).replace('TRACE_ACTION_MENU',json.dumps(args.capture_action_menu or args.select_player_slot is not None)).replace('CAPTURE_NATIVE_RANGE_SURFACE',json.dumps(args.capture_native_range_surface)).replace('CAPTURE_UNIT_INFO_CHILD_SURFACES',json.dumps(args.capture_unit_info_child_surfaces)).replace('TRACE_DIALOG_TEXT',json.dumps(args.capture_unit_info_tabs or args.trace_dialog_text)).replace('TRACE_BATTLE_TEXT',json.dumps(args.trace_battle_text)).replace('TRACE_CHOICE_DISSOLVE',json.dumps(args.capture_choice_dissolve)).replace('INVOKE_CHOICE_PANEL',json.dumps(args.invoke_choice_panel)).replace('TRACE_EFFECT_RENDER',json.dumps(args.trace_effect_render)).replace('FORCE_UNAVAILABLE_SELECTED',json.dumps(args.force_unavailable_selected)).replace('TRACE_AI_ACTIONS',json.dumps(args.trace_ai_actions)).replace('TRACE_AI_ATTACKS',json.dumps(args.trace_ai_attacks)).replace('TRACE_ATTACK_CHANCE',json.dumps(args.trace_attack_chance)).replace('TRACE_TURN_STATE',json.dumps(args.trace_turn_state)).replace('TRACE_PLAYER_ACTION',json.dumps(args.trace_player_action)).replace('TRACE_SURFACE_CALLS',json.dumps(args.trace_surface_calls)).replace('TRACE_WEATHER_WRITE',json.dumps(args.trace_weather_write)).replace('TRACE_STORY_LOAD',json.dumps(args.trace_story_load)).replace('FORCE_NATIVE_INPUT_WINDOW',json.dumps(args.force_native_input_window or args.select_player_slot is not None)).replace('DISABLE_EXCEPTION_TRACE',json.dumps(args.disable_native_exception_trace)).replace('BACKGROUND_MODE',json.dumps(args.background and isolated is None)).replace('MUTE_AUDIO',json.dumps(args.background)).replace('EEX_HANDLERS',json.dumps({hex(rva): opcode for rva,opcode in handler_map.items()})).replace('STATE_WRITE_SITES',json.dumps(state_write_sites)).replace('STATE_COPY_SITES',json.dumps(state_copy_sites)).replace('STATE_WRITE_FUNCTIONS',json.dumps(state_write_functions)).replace('STATE_COPY_FUNCTIONS',json.dumps(state_copy_functions))
            script_source=script_source.replace(
                'TRACE_ACTOR_HP_SLOT',
                json.dumps(args.trace_actor_hp_slot)
            )
            script_source=script_source.replace(
                'INVOKE_FULL_ACTION_PREVIEW',
                json.dumps(args.invoke_full_action_preview)
            )
            script_source=script_source.replace(
                'CAPTURE_UNIT_ACTION_BLIT_BUFFERS',
                json.dumps(args.capture_unit_action_blit_buffers)
            )
            script_source=script_source.replace(
                'CAPTURE_UNIT_ACTION_BLIT_UNIT',
                json.dumps(args.capture_unit_action_blit_unit)
            )
            script_source=script_source.replace(
                'CAPTURE_UNIT_ACTION_BLIT_ACTION',
                json.dumps(args.capture_unit_action_blit_action)
            )
            if args.invoke_full_action_preview:
                script_source=script_source.replace(
                    'const traceActionMenu=false;',
                    'const traceActionMenu=true;'
                )
            script_source=script_source.replace(
                'storyTraceCount++>=256','storyTraceCount++>=8192'
            )
            script_source=script_source.replace(
                'opcode45Count++>=128','opcode45Count++>=512'
            )
            script_source=script_source.replace(
                'TRACE_RNG_CALLS',json.dumps(args.trace_rng_calls)
            )
            script_source=script_source.replace(
                'startStoryTrace(){if(storyTraceAttached)return '
                '{already:true,count:storyTraceCount};',
                'startStoryTrace(){if(storyTraceAttached){storyTraceCount=0;'
                'return {already:true,count:storyTraceCount};}'
            )
            script=session.create_script(script_source)
            script.on('message',record);script.load()
            game_base=int(script.exports_sync.module_base(),16)
            record(dict(event='game-module-base',base=hex(game_base)))
            ordinary_probe_pair=None
            if args.probe_ordinary_pair:
                try:
                    attacker,target=args.probe_ordinary_pair.split(':',1)
                    ordinary_probe_pair=(int(attacker,0),int(target,0))
                except (TypeError,ValueError):
                    parser.error('--probe-ordinary-pair must be ATTACKER:TARGET')
            def probe_ordinary_pair(label):
                if ordinary_probe_pair is None:return
                attacker,target=ordinary_probe_pair
                try:
                    result=script.exports_sync.probe_ordinary_base_damage(
                        attacker,target,0
                    )
                    record(dict(event='native-ordinary-base-damage-probe',
                                label=label,result=result))
                except Exception as exc:
                    record(dict(event='native-ordinary-base-damage-probe-error',
                                label=label,error=repr(exc)))
            if args.trace_battle_state_writes:
                monitor_result=script.exports_sync.start_battle_state_access_monitor()
                record(dict(
                    event='battle-state-write-monitor',
                    result=monitor_result
                ))
            if args.force_native_input_window:
                input_cursor_address=int(
                    script.exports_sync.input_cursor_address(),16
                )
                record(dict(event='native-input-cursor-slot',
                            address=hex(input_cursor_address)))
            if isolated is not None:
                kernel.ResumeThread(isolated['thread'])
            else:
                device.resume(pid)
            if args.background and isolated is None:
                # Park the first window before waiting for the five-second
                # enumeration cadence so the native run stays unobtrusive.
                for _ in range(40):
                    parked=[]
                    def park_owned(hwnd,_):
                        owner=wintypes.DWORD()
                        user.GetWindowThreadProcessId(hwnd,ctypes.byref(owner))
                        if owner.value==pid and user.IsWindowVisible(hwnd):
                            move_window_offscreen(hwnd);parked.append(int(hwnd))
                        return True
                    user.EnumWindows(callback_type(park_owned),0)
                    if parked:break
                    time.sleep(.05)
                def keep_windows_offscreen():
                    while not detached.wait(.1):
                        def move_new(hwnd,_):
                            owner=wintypes.DWORD()
                            user.GetWindowThreadProcessId(hwnd,ctypes.byref(owner))
                            if owner.value!=pid or not user.IsWindowVisible(hwnd):
                                return True
                            rect=wintypes.RECT()
                            user.GetWindowRect(hwnd,ctypes.byref(rect))
                            if rect.left>-20000:move_window_offscreen(hwnd)
                            return True
                        user.EnumWindows(callback_type(move_new),0)
                threading.Thread(target=keep_windows_offscreen,daemon=True).start()
            def start_direct_snapshot(command_text:str) -> None:
                nonlocal direct_snapshot_due,direct_snapshot_label
                if (args.direct_command_snapshot_delay is None
                        or direct_snapshot_due is not None):
                    return
                direct_snapshot_due=(
                    time.time()+args.direct_command_snapshot_delay
                )
                direct_snapshot_label=command_text

            def battle_actors_ready() -> bool:
                try:
                    if read_game_memory(game_base+0xb422c,1)[0]==0:
                        return False
                    actors=read_game_memory(game_base+0xb2c50,0x73*0x24)
                    for actor_slot in range(0x73):
                        actor=actors[actor_slot*0x24:(actor_slot+1)*0x24]
                        if actor[0x0c]==2 and int.from_bytes(
                            actor[0x10:0x14],'little'
                        )>0:
                            return True
                except Exception:
                    return False
                return False

            def observe_post_player_stability(
                    key:str,before_turn:int|None,
                    before_rng:int|None) -> tuple[bool,tuple]:
                # A command can be confirmed while the AI is only between
                # subphases. Require the native turn byte and RNG to have left
                # their command-time values, then wait for several identical
                # actor-state samples before declaring the terminal state.
                nonlocal post_player_stability_key
                nonlocal post_player_stability_signature
                nonlocal post_player_stability_samples
                turn=read_game_memory(game_base+0xb3d0a,1)[0]
                rng=int.from_bytes(
                    read_game_memory(game_base+0x8ecd4,4),'little'
                )
                actors=read_game_memory(game_base+0xb2c50,0x73*0x24)
                stable_actor_bytes=b''.join(
                    actors[slot*0x24:slot*0x24+5]
                    +actors[slot*0x24+6:slot*0x24+0x18]
                    for slot in range(0x73)
                )
                signature=(
                    turn,rng,hashlib.sha256(stable_actor_bytes).hexdigest()
                )
                changed=(
                    before_turn is not None and before_rng is not None
                    and turn!=before_turn and rng!=before_rng
                )
                command_idle=read_game_memory(game_base+0xb3d09,1)[0]==0
                if (args.post_player_command_no_confirmation
                        and not command_idle):
                    post_player_stability_signature=None
                    post_player_stability_samples=0
                    return False,signature
                if post_player_stability_key!=key:
                    post_player_stability_key=key
                    post_player_stability_signature=None
                    post_player_stability_samples=0
                if not changed:
                    post_player_stability_signature=None
                    post_player_stability_samples=0
                    return False,signature
                if signature==post_player_stability_signature:
                    post_player_stability_samples+=1
                else:
                    post_player_stability_signature=signature
                    post_player_stability_samples=1
                required=max(1,args.post_player_stable_samples)
                return post_player_stability_samples>=required,signature
            for step in range(args.seconds):
                selection_window=(
                    args.select_player_slot is not None
                    and new_game_player_phase_ready
                    and not new_game_player_selection_done
                )
                capture_loop_active=(
                    args.capture_unit_action_frames
                    and time.time()<unit_action_capture_until
                )
                if detached.wait(
                    .03 if capture_loop_active else
                    .05 if selection_window else args.poll_interval
                ):break
                if capture_loop_active:
                    target=find_game_root()
                    if target is not None:
                        try:
                            image=capture_window(
                                target['hwnd'],args.window_capture
                            )
                            name=(
                                f'native-unit-action-'
                                f'{unit_action_capture_index:03d}.png'
                            )
                            image.save(output/name)
                            record(dict(
                                event='native-unit-action-capture',
                                index=unit_action_capture_index,
                                capture=name,size=list(image.size)
                            ))
                            unit_action_capture_index+=1
                        except Exception as exc:
                            record(dict(
                                event='native-unit-action-capture-error',
                                error=repr(exc)
                            ))
                            unit_action_capture_until=0
                if ((args.invoke_target_resource_panel
                        or args.invoke_unit_information_row is not None)
                        and not target_resource_panel_invoked
                        and target_resource_panel_due is None
                        and battle_actors_ready()):
                    # Let the native phase banner finish before capturing the
                    # shared 0x6900 work surface; otherwise the banner is part
                    # of the supposedly static panel background.
                    target_resource_panel_due=time.time()+4
                if (target_resource_panel_due is not None
                        and not target_resource_panel_invoked
                        and time.time()>=target_resource_panel_due
                        and battle_actors_ready()):
                    try:
                        rpc_result=[]
                        def invoke_target_panel_rpc():
                            try:
                                rpc_result.append(
                                    script.exports_sync.invoke_target_resource_panel({
                                        'rowMode':args.invoke_unit_information_row,
                                        'sourceSlot':args.target_panel_source_slot,
                                        'objectId':args.target_panel_object_id,
                                        'effectId':args.target_panel_effect_id,
                                        'hpChange':args.target_panel_hp_change,
                                        'mpChange':args.target_panel_mp_change,
                                        'statusChange':args.target_panel_status_change,
                                        'itemGrowth0':args.target_panel_item_growth_0,
                                        'itemGrowth1':args.target_panel_item_growth_1,
                                        'finalFlag':args.target_panel_final_flag
                                    })
                                )
                            except Exception as exc:
                                rpc_result.append({'rpcError':repr(exc)})
                        worker=threading.Thread(target=invoke_target_panel_rpc)
                        worker.start()
                        capture_root=next((
                            candidate for candidate in windows
                            if candidate['class_name']=='三国志曹操传'
                            and candidate['rect'][2]-candidate['rect'][0]>=500
                        ),window)
                        panel_frames=[]
                        for frame_index in range(20):
                            try:
                                image=capture_window(
                                    capture_root['hwnd'],args.window_capture
                                )
                                path=output/f'target-resource-panel-{frame_index:02d}.png'
                                image.save(path)
                                panel_frames.append(dict(
                                    file=path.name,size=list(image.size)
                                ))
                            except Exception as exc:
                                panel_frames.append(dict(
                                    frame=frame_index,error=repr(exc)
                                ))
                                break
                            time.sleep(.03)
                        worker.join(timeout=5)
                        result=(rpc_result[0] if rpc_result else
                                {'error':'target panel RPC did not return'})
                        runtime_palette=None
                        palette=result.pop('palette',None)
                        if palette is not None:
                            payload=bytes(palette)
                            if len(payload)!=0x400:
                                raise ValueError(
                                    'target panel palette has unexpected size '
                                    f'{len(payload)}'
                                )
                            path=output/'target-panel-runtime-palette.bin'
                            path.write_bytes(payload)
                            runtime_palette=payload
                            result['palette']=dict(
                                file=path.name,size=len(payload),
                                sha256=__import__('hashlib').sha256(
                                    payload
                                ).hexdigest()
                            )
                            darkening_map=script.exports_sync.capture_native_darkening_map()
                            raw=bytes(int(value)&0xff for value in darkening_map)
                            if len(raw)!=256:
                                raise ValueError(
                                    'native darkening map has unexpected size '
                                    f'{len(raw)}'
                                )
                            path=output/'native-darkening-map.bin'
                            path.write_bytes(raw)
                            result['darkeningMap']=dict(
                                file=path.name,size=len(raw),
                                sha256=__import__('hashlib').sha256(
                                    raw
                                ).hexdigest()
                            )
                            darkening_palette=(
                                script.exports_sync.capture_native_darkening_palette()
                            )
                            raw=bytes(int(value)&0xff for value in darkening_palette)
                            if len(raw)!=768:
                                raise ValueError(
                                    'native darkening palette has unexpected '
                                    f'size {len(raw)}'
                                )
                            path=output/'native-darkening-palette.bin'
                            path.write_bytes(raw)
                            result['darkeningPalette']=dict(
                                file=path.name,size=len(raw),
                                sha256=__import__('hashlib').sha256(
                                    raw
                                ).hexdigest()
                            )
                        diff_frame=result.pop('surfaceDiffFrame',None)
                        diff_geometry=result.get('surfaceDiff',{}).get('geometry')
                        if diff_frame is not None and diff_geometry is not None:
                            width=int(diff_geometry['width'])
                            height=int(diff_geometry['height'])
                            raw=bytes(diff_frame)
                            if len(raw)!=width*height:
                                raise ValueError(
                                    'unit information surface diff has unexpected '
                                    f'size {len(raw)} for {width}x{height}'
                                )
                            path=output/'unit-information-row-surface-diff.bin'
                            path.write_bytes(raw)
                            result['surfaceDiffFrame']=dict(
                                file=path.name,size=len(raw),
                                sha256=__import__('hashlib').sha256(
                                    raw
                                ).hexdigest()
                            )
                            if runtime_palette is not None:
                                indexed=Image.frombytes('P',(width,height),raw)
                                rgb=[]
                                for index in range(256):
                                    blue,green,red=(
                                        runtime_palette[index*4:index*4+3]
                                    )
                                    rgb.extend((red,green,blue))
                                indexed.putpalette(rgb)
                                png=output/'unit-information-row-surface-diff.png'
                                indexed.convert('RGB').save(png)
                                result['surfaceDiffFrame']['image']=png.name
                        row_frame=result.pop('rowFrame',None)
                        if row_frame is not None:
                            raw=bytes(row_frame)
                            if len(raw)!=0xc0*0x60:
                                raise ValueError(
                                    'unit information row has unexpected size '
                                    f'{len(raw)}'
                                )
                            path=output/'unit-information-row-diagnostic.bin'
                            path.write_bytes(raw)
                            result['rowFrame']=dict(
                                file=path.name,size=len(raw),
                                sha256=__import__('hashlib').sha256(
                                    raw
                                ).hexdigest()
                            )
                            if runtime_palette is not None:
                                indexed=Image.frombytes('P',(0xc0,0x60),raw)
                                rgb=[]
                                for index in range(256):
                                    blue,green,red=(
                                        runtime_palette[index*4:index*4+3]
                                    )
                                    rgb.extend((red,green,blue))
                                indexed.putpalette(rgb)
                                png=output/'unit-information-row-diagnostic.png'
                                indexed.convert('RGB').save(png)
                                result['rowFrame']['image']=png.name
                        pre_row_frame=result.pop('preRowFrame',None)
                        if pre_row_frame is not None:
                            raw=bytes(pre_row_frame)
                            if len(raw)!=0xc0*0x60:
                                raise ValueError(
                                    'pre-row frame has unexpected size '
                                    f'{len(raw)}'
                                )
                            path=output/'unit-information-row-pre.bin'
                            path.write_bytes(raw)
                            result['preRowFrame']=dict(
                                file=path.name,size=len(raw),
                                sha256=__import__('hashlib').sha256(
                                    raw
                                ).hexdigest()
                            )
                        surface_after_frame=result.pop(
                            'surfaceAfterFrame',None
                        )
                        if surface_after_frame is not None:
                            raw=bytes(surface_after_frame)
                            if len(raw)!=0xc0*0x60:
                                raise ValueError(
                                    'surface-after frame has unexpected size '
                                    f'{len(raw)}'
                                )
                            path=output/'unit-information-row-surface-after.bin'
                            path.write_bytes(raw)
                        for key,name in (
                            ('functionFrameBefore','unit-information-function-before.bin'),
                            ('functionFrameAfter','unit-information-function-after.bin')
                        ):
                            function_frame=result.pop(key,None)
                            if function_frame is None:
                                continue
                            raw=bytes(function_frame)
                            if len(raw)!=0xc0*0x60:
                                raise ValueError(
                                    f'{key} has unexpected size {len(raw)}'
                                )
                            path=output/name
                            path.write_bytes(raw)
                            result[key]=dict(
                                file=path.name,size=len(raw),
                                sha256=__import__('hashlib').sha256(
                                    raw
                                ).hexdigest()
                            )
                        captured_unit_frames=result.pop(
                            'unitInfoCapturedFrames',[]
                        )
                        captured_rows=[]
                        for frame in captured_unit_frames:
                            width=int(frame['width'])
                            height=int(frame['height'])
                            raw=bytes(frame['bytes'])
                            if len(raw)!=width*height:
                                continue
                            index=int(frame['index'])
                            stem=f'unit-information-row-frame-{index:02d}'
                            path=output/f'{stem}.bin'
                            path.write_bytes(raw)
                            metadata={
                                key:frame[key] for key in (
                                    'index','x','y','width','height'
                                )
                            }
                            metadata.update(
                                file=path.name,size=len(raw),
                                sha256=__import__('hashlib').sha256(
                                    raw
                                ).hexdigest()
                            )
                            if runtime_palette is not None:
                                indexed=Image.frombytes('P',(width,height),raw)
                                rgb=[]
                                for palette_index in range(256):
                                    blue,green,red=(
                                        runtime_palette[
                                            palette_index*4:palette_index*4+3
                                        ]
                                    )
                                    rgb.extend((red,green,blue))
                                indexed.putpalette(rgb)
                                png=output/f'{stem}.png'
                                indexed.convert('RGB').save(png)
                                metadata['image']=png.name
                            captured_rows.append(metadata)
                        if captured_rows:
                            result['unitInfoCapturedFrames']=captured_rows
                        background=result.pop('background',None)
                        if background is not None:
                            payload=bytes(background)
                            if len(payload)!=0x98*0x68:
                                raise ValueError(
                                    'target panel background has unexpected size '
                                    f'{len(payload)}'
                                )
                            path=output/'target-panel-background-6900.bin'
                            path.write_bytes(payload)
                            result['background']=dict(
                                file=path.name,size=len(payload),
                                sha256=__import__('hashlib').sha256(
                                    payload
                                ).hexdigest()
                            )
                        screen_before=result.pop('frameBeforeDark',None)
                        if screen_before is not None:
                            raw=bytes(screen_before)
                            if len(raw)!=0xc0*0x90:
                                raise ValueError(
                                    'target panel pre-dark screen has unexpected '
                                    f'size {len(raw)}'
                                )
                            path=output/'target-panel-before-dark-00.bin'
                            path.write_bytes(raw)
                            result['frameBeforeDark']=dict(
                                file=path.name,size=len(raw),
                                sha256=__import__('hashlib').sha256(
                                    raw
                                ).hexdigest()
                            )
                            if runtime_palette is not None:
                                image=Image.frombytes('P',(0xc0,0x90),raw)
                                rgb=[]
                                for index in range(256):
                                    blue,green,red=(
                                        runtime_palette[index*4:index*4+3]
                                    )
                                    rgb.extend((red,green,blue))
                                image.putpalette(rgb)
                                png=output/'target-panel-before-dark-00.png'
                                image.convert('RGB').save(png)
                                result['frameBeforeDark']['image']=png.name
                        after_dark=result.pop('frameAfterDark',None)
                        if after_dark is not None:
                            raw=bytes(after_dark)
                            if len(raw)!=0xc0*0x90:
                                raise ValueError(
                                    'target panel post-dark frame has unexpected '
                                    f'size {len(raw)}'
                                )
                            path=output/'target-panel-after-dark-00.bin'
                            path.write_bytes(raw)
                            result['frameAfterDark']=dict(
                                file=path.name,size=len(raw),
                                sha256=__import__('hashlib').sha256(
                                    raw
                                ).hexdigest()
                            )
                            if runtime_palette is not None:
                                image=Image.frombytes('P',(0xc0,0x90),raw)
                                rgb=[]
                                for index in range(256):
                                    blue,green,red=(
                                        runtime_palette[index*4:index*4+3]
                                    )
                                    rgb.extend((red,green,blue))
                                image.putpalette(rgb)
                                png=output/'target-panel-after-dark-00.png'
                                image.convert('RGB').save(png)
                                result['frameAfterDark']['image']=png.name
                        indexed_frames=result.pop('frames',[])
                        indexed_metadata=[]
                        for frame in indexed_frames:
                            width=int(frame['width'])
                            height=int(frame['height'])
                            buffer=frame['bytes']
                            if isinstance(buffer,dict):
                                buffer=[
                                    buffer.get(index,buffer.get(str(index),0))
                                    for index in range(width*height)
                                ]
                            raw=bytes(buffer)
                            if len(raw)!=width*height:
                                raise ValueError(
                                    'target panel indexed frame has unexpected '
                                    f'size {len(raw)}'
                                )
                            frame_index=int(frame['index'])
                            stem='target-panel-indexed-%02d' % frame_index
                            path=output/f'{stem}.bin'
                            path.write_bytes(raw)
                            metadata={
                                key:frame[key] for key in (
                                    'index','x','y','width','height','layer',
                                    'screenWidth','screenHeight','depth',
                                    'baseDepth'
                                )
                            }
                            metadata.update(
                                file=path.name,size=len(raw),
                                sha256=__import__('hashlib').sha256(
                                    raw
                                ).hexdigest()
                            )
                            if runtime_palette is not None:
                                indexed=Image.frombytes('P',(width,height),raw)
                                rgb=[]
                                for index in range(256):
                                    blue,green,red=(
                                        runtime_palette[index*4:index*4+3]
                                    )
                                    rgb.extend((red,green,blue))
                                indexed.putpalette(rgb)
                                png=output/f'{stem}.png'
                                indexed.convert('RGB').save(png)
                                metadata['image']=png.name
                            indexed_metadata.append(metadata)
                        if indexed_metadata:
                            result['indexedFrames']=indexed_metadata
                        record(dict(
                            event='target-resource-panel-invoked',result=result,
                            frames=panel_frames
                        ))
                        banks=script.exports_sync.capture_resource_bank_state()
                        captured={}
                        for name,row in banks.items():
                            capacity=int(row['capacity'])
                            size=min(max(capacity,0x20000),0x100000)
                            payload=bytes(read_game_memory(int(row['base'],16),size))
                            Path(output/f'resource-bank-{name}-target-panel.bin').write_bytes(payload)
                            captured[name]=dict(
                                row,size=size,
                                sha256=__import__('hashlib').sha256(payload).hexdigest()
                            )
                        record(dict(
                            event='target-resource-panel-banks-captured',
                            banks=captured
                        ))
                    except Exception as exc:
                        record(dict(
                            event='target-resource-panel-error',
                            error=repr(exc),
                            traceback=__import__('traceback').format_exc()
                        ))
                    finally:
                        target_resource_panel_invoked=True
                if (direct_snapshot_due is not None
                        and time.time()>=direct_snapshot_due):
                    label=(direct_snapshot_label.replace(',','-')
                        .replace(' ','') or 'none')
                    prefix=f'post-direct-command-{label}-'
                    try:
                        actor_dump=read_game_memory(
                            game_base+0xb2c50,0x73*0x24
                        )
                        dump_name=f'{prefix}actors-runtime.bin'
                        (output/dump_name).write_bytes(actor_dump)
                        active=[]
                        for actor_slot in range(0x73):
                            actor=actor_dump[
                                actor_slot*0x24:(actor_slot+1)*0x24
                            ]
                            hp=int.from_bytes(actor[0x10:0x14],'little')
                            if actor[0x0c]!=2 or hp<=0:continue
                            active.append({
                                'slot':actor_slot,
                                'unitId':int.from_bytes(actor[0:4],'little')&0xfff,
                                'x':actor[6],'y':actor[7],'hp':hp,
                                'mp':int.from_bytes(actor[0x14:0x18],'little'),
                                'flags':actor[0x0d],
                                'order':actor[0x0b],
                                'attackMode':actor[0x0e],
                                'statusFlags':actor[0x1e]
                            })
                        record(dict(
                            event='direct-command-snapshot',
                            command=direct_snapshot_label,prefix=prefix,
                            delay=args.direct_command_snapshot_delay,
                            actor_dump=dump_name,active_actors=active,
                            turn=int.from_bytes(
                                read_game_memory(game_base+0xb3d08+2,1),
                                'little'
                            ),
                            battle_state=read_game_memory(
                                game_base+0xb3d08,0x20
                            ).hex(),
                            rng_state=int.from_bytes(
                                read_game_memory(game_base+0x8ecd4,4),
                                'little'
                            )
                        ))
                    except Exception as exc:
                        record(dict(
                            event='direct-command-snapshot-error',
                            command=direct_snapshot_label,error=repr(exc)
                        ))
                    direct_snapshot_due=None
                if (args.capture_loaded_runtime and args.allow_non_battle_load
                        and step in (25,30,35,40)):
                    try:
                        late_origin=read_game_memory(game_base+0x9ceb4,4)
                        late_objects=read_game_memory(game_base+0x9cf68,0x2000)
                        record(dict(
                            event='story-scene-late-state',seconds=step,
                            originX=int.from_bytes(late_origin[0:2],'little'),
                            originY=int.from_bytes(late_origin[2:4],'little'),
                            objects=late_objects.hex()
                        ))
                    except Exception as exc:
                        record(dict(event='story-scene-late-error',
                                    seconds=step,error=repr(exc)))
                if args.start_new:
                    menu=find_main_menu_start_control()
                    if menu is not None:
                        if isolated is not None:
                            bring_to_front(menu['parent'])
                        queued=user.PostMessageW(menu['button'],0xF5,0,0)
                        if queued:
                            story_started=True
                            story_started_at=time.time()
                            args.start_new=False
                            record(dict(event='action',name='start-new',
                                        control=menu,queued=True,
                                        dispatch='WM_COMMAND/BN_CLICKED target-HWND'))
                        else:
                            record(dict(event='action-error',name='start-new',
                                        control=menu,reason='PostMessageW-failed'))
                if (args.seed_roster_snapshot and battle_ready
                    and not roster_snapshot_seeded):
                    seed_roster_snapshot()
                if native_battle_ready and not snapshot_taken:
                    record(dict(event='snapshot-request',result=script.exports_sync.snapshot()));snapshot_taken=True
                if (args.capture_choice_dissolve and args.invoke_choice_panel
                        and native_battle_ready
                        and not locals().get('choice_capture_started',False)):
                    choice_capture_started=True
                    def capture_choice_panel():
                        try:
                            result=script.exports_sync.captureChoicePanel()
                            record(dict(event='choice-panel-capture-complete',
                                        result=result))
                        except Exception as exc:
                            record(dict(event='choice-panel-capture-error',
                                        error=repr(exc)))
                    threading.Thread(target=capture_choice_panel,daemon=True).start()
                if args.save_test and battle_ready and not locals().get('save_tested',False):
                    # Record child controls once so the real save command can be
                    # identified from its command ID before attempting UI writes.
                    controls_snapshot=[]
                    for window in windows if 'windows' in locals() else []:
                        def save_child(hwnd,_):
                            text=ctypes.create_unicode_buffer(256);cls=ctypes.create_unicode_buffer(128)
                            user.GetWindowTextW(hwnd,text,256);user.GetClassNameW(hwnd,cls,128)
                            rec={'hwnd':int(hwnd),'id':user.GetDlgCtrlID(hwnd),'text':text.value,'kind':cls.value}
                            if cls.value=='ToolbarWindow32':
                                try:
                                    user.SendMessageW.argtypes=[wintypes.HWND,wintypes.UINT,wintypes.WPARAM,wintypes.LPARAM]
                                    n=int(user.SendMessageW(hwnd,0x418,0,0)); rec['button_count']=n; rec['commands']=[]
                                    for bi in range(n):
                                        buf=ctypes.create_string_buffer(32)
                                        if user.SendMessageW(hwnd,0x417,bi,ctypes.addressof(buf)):
                                            rec['commands'].append(int.from_bytes(buf.raw[4:8],'little'))
                                except Exception as ex: rec['toolbar_error']=str(ex)
                            controls_snapshot.append(rec)
                            return True
                        user.EnumChildWindows(window['hwnd'],callback_type(save_child),0)
                    user.keybd_event(0x11,0,0,0);user.keybd_event(0x53,0,0,0);user.keybd_event(0x53,0,2,0);user.keybd_event(0x11,0,2,0)
                    record(dict(event='action',name='save-test',keys=['CTRL','S'],controls=controls_snapshot));save_tested=True
                if args.save_command and battle_ready and not locals().get('save_command_sent',False):
                    target=next((w for w in windows if w['rect'][2]-w['rect'][0]>=800),None) if 'windows' in locals() else None
                    if target:
                        queued=user.PostMessageW(target['hwnd'],0x111,101,0)
                        record(dict(event='action',name='save-command',command=101,queued=bool(queued),target=target))
                    else:
                        record(dict(event='action',name='save-command',command=101,target=None))
                    save_command_sent=bool(target and queued)
                if (args.direct_commands and battle_ready and not direct_sent and
                    time.time()-battle_surface_detected_at>=args.direct_command_delay
                    and (not start_new_requested or eex_observed)
                    and battle_actors_ready()
                    and time.time()-last_eex_activity>=3):
                    if args.seed_roster_snapshot and not roster_snapshot_seeded:
                        seed_roster_snapshot()
                    if args.seed_movement_table and not movement_table_seeded:
                        seed_movement_table()
                    target=next((w for w in windows if w['rect'][2]-w['rect'][0]>=800),None) if 'windows' in locals() else None
                    commands=[]
                    if target:
                        for raw in args.direct_commands.split(','):
                            try:
                                command=int(raw.strip(),0)
                                queued=user.PostMessageW(target['hwnd'],0x111,command,0)
                                commands.append({'command':command,'queued':bool(queued),'target':target['hwnd']})
                            except ValueError:
                                commands.append({'raw':raw,'error':'invalid command'})
                    try:
                        early_actors=read_game_memory(
                            game_base+0xb2c50,0x73*0x24
                        )
                        early_active=sum(
                            1 for early_slot in range(0x73)
                            if early_actors[early_slot*0x24+0x0c]==2
                            and int.from_bytes(
                                early_actors[
                                    early_slot*0x24+0x10:
                                    early_slot*0x24+0x14
                                ],'little'
                            )>0
                        )
                        record(dict(
                            event='direct-command-first-state',
                            active_count=early_active,
                            turn=int.from_bytes(read_game_memory(
                                game_base+0xb3d08+2,1
                            ),'little'),
                            battle_state=read_game_memory(
                                game_base+0xb3d08,0x20
                            ).hex(),
                            width=read_game_memory(game_base+0xb422c,1)[0],
                            height=read_game_memory(game_base+0xb422d,1)[0]
                        ))
                    except Exception as exc:
                        record(dict(
                            event='direct-command-first-state-error',
                            error=repr(exc)
                        ))
                    record(dict(event='action',name='direct-commands',commands=commands,target=target))
                    direct_sent=bool(commands)
                    if direct_sent:start_direct_snapshot(args.direct_commands)
                if args.probe_toolbar and battle_ready and not locals().get('toolbar_probed',False):
                    probes=[]
                    for c in controls_snapshot if 'controls_snapshot' in locals() else []:
                        if c.get('kind')!='ToolbarWindow32': continue
                        th=wintypes.HWND(c['hwnd']); n=c.get('button_count',0)
                        for bi in range(n):
                            rb=ctypes.create_string_buffer(32)
                            if not user.SendMessageW(th,0x41D,bi,ctypes.addressof(rb)): continue
                            left=int.from_bytes(rb.raw[0:4],'little',signed=True); top=int.from_bytes(rb.raw[4:8],'little',signed=True)
                            right=int.from_bytes(rb.raw[8:12],'little',signed=True); bottom=int.from_bytes(rb.raw[12:16],'little',signed=True)
                            pt=wintypes.POINT((left+right)//2,(top+bottom)//2);user.ClientToScreen(th,ctypes.byref(pt))
                            user.SetCursorPos(pt.x,pt.y);user.mouse_event(2,0,0,0,0);user.mouse_event(4,0,0,0,0);time.sleep(.4)
                            probes.append({'button':bi,'screen':[pt.x,pt.y],'rect':[left,top,right,bottom]})
                    record(dict(event='action',name='probe-toolbar',probes=probes));toolbar_probed=True
                if (args.advance_story and story_started and not direct_sent
                    and party_dialog is None
                    and (not args.advance_story_on_native_wait
                         or script.exports_sync.story_wait_depth()>0
                         or (args.advance_story_stall_timeout>0
                             and not native_battle_ready
                             and time.time()-last_story_advance
                                 >=args.advance_story_stall_timeout))
                    and not any(candidate['class_name']=='#32770'
                                for candidate in windows)
                    and time.time()-party_dialog_last_seen_at>=3
                    and (
                        (
                            not new_game_player_phase_ready
                            and (
                                (not native_battle_ready
                                 and not new_game_player_ready)
                                or (args.advance_story_until_player
                                    and (not new_game_player_ready
                                         or time.time()-new_game_player_ready_at
                                         <args.advance_story_after_player))
                            )
                        )
                        or (
                            new_game_player_phase_ready
                            and args.advance_story_after_player>0
                            and time.time()-new_game_player_ready_at
                                <args.advance_story_after_player
                            and story_battle_text_wait_active
                            and not story_choice_panel_active
                        )
                    )
                    and time.time()-story_started_at>=args.advance_story_delay
                    and time.time()-last_story_advance>=args.advance_story_interval):
                    command_root=find_game_root()
                    command_buttons=[]
                    if command_root is not None:
                        def collect_story_command_button(hwnd,_):
                            if not user.IsWindowVisible(hwnd):return True
                            cls=ctypes.create_unicode_buffer(128)
                            user.GetClassNameW(hwnd,cls,128)
                            if cls.value!='Button':return True
                            if user.GetDlgCtrlID(hwnd)!=1387:return True
                            rect=wintypes.RECT()
                            user.GetWindowRect(hwnd,ctypes.byref(rect))
                            command_buttons.append({
                                'hwnd':int(hwnd),'id':1387,'kind':'Button',
                                'visible':True,'rect':[
                                    rect.left,rect.top,rect.right,rect.bottom
                                ]
                            })
                            return True
                        user.EnumChildWindows(
                            command_root['hwnd'],
                            callback_type(collect_story_command_button),0
                        )
                    command_buttons.sort(key=lambda control:control['rect'][0])
                    if (
                        args.story_command_index is not None
                        and not story_command_sent
                        and time.time()-story_started_at>=args.story_command_delay
                        and 0<=args.story_command_index<len(command_buttons)
                    ):
                        command_button=command_buttons[args.story_command_index]
                        queued=user.PostMessageW(
                            command_button['hwnd'],0xF5,0,0
                        )
                        record(dict(
                            event='action',name='story-command-button',
                            index=args.story_command_index,
                            button=command_button,queued=bool(queued)
                        ))
                        story_command_sent=True
                        last_story_advance=time.time()
                        continue
                    target=find_game_root()
                    if target is None:
                        if not story_target_missing_recorded:
                            record(dict(event='action-error',name='advance-story',
                                        reason='game-root-not-found'))
                            story_target_missing_recorded=True
                    else:
                        if args.background and isolated is None:
                            park_window(target['hwnd'])
                        story_x,story_y=story_click_x,story_click_y
                        battle_dialogue_only=native_battle_ready
                        dialogue_probe=None
                        story_message_results=None
                        choice_message_results=None
                        story_input_skipped=False
                        if battle_dialogue_only:
                            # A fixed screen pixel is not a stable input oracle
                            # across dialogue geometries. Read the native
                            # practice/message window visibility instead.
                            dialogue_probe=battle_text_window_state(target)
                            dialogue_visible=dialogue_probe['visible']
                            if dialogue_visible:
                                user.SendMessageW(target['hwnd'],0x100,0x0D,0)
                                user.SendMessageW(target['hwnd'],0x101,0x0D,0)
                            else:
                                story_input_skipped=True
                            story_x=0xffff
                            story_y=0xffff
                        if isolated is not None:
                            bring_to_front(target['hwnd'])
                            client_origin=wintypes.POINT(0,0)
                            user.ClientToScreen(target['hwnd'],ctypes.byref(client_origin))
                            screen_x=client_origin.x+story_x
                            screen_y=client_origin.y+story_y
                            buttons=[]
                            def find_story_button(hwnd,_):
                                owner=wintypes.DWORD()
                                user.GetWindowThreadProcessId(hwnd,ctypes.byref(owner))
                                if owner.value!=pid or not user.IsWindowVisible(hwnd):
                                    return True
                                cls=ctypes.create_unicode_buffer(128)
                                user.GetClassNameW(hwnd,cls,128)
                                if cls.value!='Button':return True
                                rect=wintypes.RECT()
                                user.GetWindowRect(hwnd,ctypes.byref(rect))
                                if rect.left<=screen_x<rect.right and rect.top<=screen_y<rect.bottom:
                                    buttons.append(int(hwnd))
                                return True
                            user.EnumChildWindows(
                                target['hwnd'],callback_type(find_story_button),0
                            )
                            if buttons:
                                user.PostMessageW(buttons[0],0xF5,0,0)
                            else:
                                if not battle_dialogue_only:
                                    for vk in (0x0D,0x20):
                                        user.keybd_event(vk,0,0,0)
                                        time.sleep(.05)
                                        user.keybd_event(vk,0,2,0)
                                if not battle_dialogue_only:
                                    user.SetCursorPos(screen_x,screen_y)
                                    user.mouse_event(2,0,0,0,0)
                                    time.sleep(.1)
                                    user.mouse_event(4,0,0,0,0)
                                # Hardware input is routed to the interactive
                                # desktop, not necessarily the isolated one.
                                # Deliver the same client click to the native
                                # story window so its message loop can advance.
                                story_point=(story_y<<16)|(story_x&0xffff)
                                story_message_results=[
                                    int(user.SendMessageW(
                                        target['hwnd'],0x200,0,story_point
                                    ))
                                ]
                                story_message_results.append(int(user.SendMessageW(
                                    target['hwnd'],0x201,1,story_point
                                )))
                                time.sleep(.1)
                                story_message_results.append(int(user.SendMessageW(
                                    target['hwnd'],0x202,0,story_point
                                )))
                                if not battle_dialogue_only:
                                    choice_point=(
                                        (story_choice_y<<16)
                                        |(story_choice_x&0xffff)
                                    )
                                    choice_message_results=[
                                        int(user.SendMessageW(
                                            target['hwnd'],0x200,0,choice_point
                                        ))
                                    ]
                                    choice_message_results.append(
                                        int(user.SendMessageW(
                                            target['hwnd'],0x201,1,
                                            choice_point
                                        ))
                                    )
                                    time.sleep(.1)
                                    choice_message_results.append(
                                        int(user.SendMessageW(
                                            target['hwnd'],0x202,0,
                                            choice_point
                                        ))
                                    )
                        else:
                            if not battle_dialogue_only:
                                for vk in (0x0D,0x20):
                                    user.PostMessageW(target['hwnd'],0x100,vk,0)
                                    user.PostMessageW(target['hwnd'],0x101,vk,0)
                            story_point=(story_y<<16)|(story_x&0xffff)
                            user.PostMessageW(
                                target['hwnd'],0x200,0,story_point
                            )
                            user.PostMessageW(
                                target['hwnd'],0x201,1,story_point
                            )
                            user.PostMessageW(
                                target['hwnd'],0x202,0,story_point
                            )
                        record(dict(event='action',name='advance-story',
                                    skipped=story_input_skipped,
                                    nativeBattleText=dialogue_probe,
                                    keys=(['ENTER'] if battle_dialogue_only
                                          else ['ENTER','SPACE']),target=target,
                                    mouseClient=(None if battle_dialogue_only
                                                 else [story_x,story_y]),
                                    choiceMouseClient=(None
                                        if battle_dialogue_only else
                                        [story_choice_x,story_choice_y]),
                                    mouseScreen=([screen_x,screen_y]
                                                 if isolated is not None else None),
                                    nativeButton=(buttons[0]
                                                  if isolated is not None and buttons
                                                  else None),
                                    dispatch=('native-button-BM_CLICK'
                                              if isolated is not None and buttons
                                              else 'target-HWND synchronous mouse messages'),
                                    mouseMessageResults=(story_message_results
                                                         if isolated is not None
                                                         and not buttons
                                                         else None),
                                    choiceMessageResults=(choice_message_results
                                                          if isolated is not None
                                                          and not buttons
                                                          else None)))
                        last_story_advance=time.time()
                visual_battle_text_wait=False
                if (args.advance_battle_text
                        and post_player_command_sent
                        and not post_player_snapshot_taken
                        and not story_battle_text_wait_active):
                    visual_target=find_game_root()
                    if visual_target is not None:
                        try:
                            visual_battle_text_wait=story_dialogue_panel_visible(
                                capture_window(
                                    visual_target['hwnd'],args.window_capture
                                )
                            )
                        except Exception:
                            visual_battle_text_wait=False
                if (args.advance_battle_text
                        and (native_battle_ready
                             or new_game_player_phase_ready
                             or (args.campaign_player_ready
                                 and (story_battle_text_wait_active
                                      or visual_battle_text_wait)))
                        and (story_battle_text_wait_active
                             or visual_battle_text_wait)
                        and not story_choice_panel_active
                        and time.time()-last_battle_text_advance
                        >= 0.5):
                    target=find_game_root()
                    if target is not None:
                        text_state=battle_text_window_state(target)
                        candidate_ys=(
                            story_click_y,480,430,330,280
                        )
                        click_y=candidate_ys[
                            battle_text_candidate_index%len(candidate_ys)
                        ]
                        battle_text_candidate_index+=1
                        input_window_hwnd=0
                        try:
                            input_window_hwnd=int(
                                script.exports_sync.input_window_state()['hwnd'],16
                            )
                        except Exception:
                            pass
                        input_click=dict(
                            client=[story_click_x,click_y],
                            statePulse=pulse_native_left_button(
                                story_click_x,click_y
                            )
                        )
                        last_battle_text_advance=time.time()
                        last_battle_text_click_generation=(
                            story_battle_text_wait_generation
                        )
                        record(dict(event='action',name='advance-battle-text',
                                    keys=[],mouseClient=[story_click_x,click_y],
                                    visualDialogue=visual_battle_text_wait,
                                    nativeBattleText=text_state,
                                    inputWindow=input_window_hwnd,
                                    inputClick=input_click,
                                    target=target))
                if (story_choice_panel_active
                        and time.time()-last_choice_advance>=1.5):
                    try:
                        input_state=script.exports_sync.input_window_state()
                        input_window_hwnd=int(input_state['hwnd'],16)
                        if input_window_hwnd:
                            input_hwnd=wintypes.HWND(input_window_hwnd)
                            client_rect=wintypes.RECT()
                            user.GetClientRect(
                                input_hwnd,ctypes.byref(client_rect)
                            )
                            if story_choice_surface:
                                choice_x=int(story_choice_surface[0])//2
                                choice_y=int(story_choice_surface[1])//2-9
                            else:
                                choice_x=client_rect.right//2
                                choice_y=client_rect.bottom//2-9
                            packed_choice=(
                                (choice_y<<16)|(choice_x&0xffff)
                            )
                            choice_input_state=(
                                script.exports_sync.prime_choice_input(
                                    choice_x,choice_y,1
                                )
                            )
                            time.sleep(.25)
                            choice_record_address=int(
                                str(choice_input_state['record']),16
                            )
                            choice_released=write_game_memory(
                                choice_record_address+0x28,
                                (3).to_bytes(4,'little',signed=True)
                            )
                            choice_input_state['releasedBytes']=choice_released
                            last_choice_advance=time.time()
                            record(dict(
                                event='action',name='advance-choice',
                                client=[choice_x,choice_y],
                                characterIndex=story_choice_panel_character,
                                inputWindow=input_window_hwnd,
                                surface=story_choice_surface,
                                inputState=choice_input_state
                            ))
                    except Exception as exc:
                        record(dict(
                            event='action-error',name='advance-choice',
                            error=repr(exc)
                        ))
                if post_load_command_sent:
                    try:
                        runtime_actors=read_game_memory(
                            game_base+0xb2c50,0x73*0x24
                        )
                        active=[]
                        for actor_slot in range(0x73):
                            actor=runtime_actors[
                                actor_slot*0x24:(actor_slot+1)*0x24
                            ]
                            if len(actor)<0x24:continue
                            hp=int.from_bytes(actor[0x10:0x14],'little')
                            if actor[0x0c]!=2 or hp<=0:continue
                            entry={
                                'slot':actor_slot,
                                'unitId':int.from_bytes(actor[0:4],'little')&0xfff,
                                'x':actor[6],'y':actor[7],'hp':hp,
                                'mp':int.from_bytes(actor[0x14:0x18],'little'),
                                'flags':actor[0x0d],
                                'order':actor[0x0b],
                                'attackMode':actor[0x0e],
                                'statusFlags':actor[0x1e]
                            }
                            if actor_slot in (0,64):entry['raw']=actor.hex()
                            active.append(entry)
                        record(dict(event='post-load-actor-sample',
                                    seconds=step+1,
                                    bytes_read=len(runtime_actors),
                                    turn=int.from_bytes(
                                        read_game_memory(game_base+0xb3d08+2,1),
                                        'little'
                                    ),
                                    battle_state=read_game_memory(
                                        game_base+0xb3d08,0x20
                                    ).hex(),
                                    rng_state=int.from_bytes(
                                        read_game_memory(game_base+0x8ecd4,4),
                                        'little'
                                    ),
                                    active_actors=active))
                    except Exception as exc:
                        record(dict(event='post-load-actor-sample-error',
                                    seconds=step+1,error=repr(exc)))
                if step%5!=4:continue
                windows=[]
                def collect(hwnd,_):
                    owner=wintypes.DWORD();user.GetWindowThreadProcessId(hwnd,ctypes.byref(owner))
                    if owner.value==pid and user.IsWindowVisible(hwnd):
                        title=ctypes.create_unicode_buffer(256);user.GetWindowTextW(hwnd,title,256)
                        cls=ctypes.create_unicode_buffer(128);user.GetClassNameW(hwnd,cls,128)
                        rect=wintypes.RECT();user.GetWindowRect(hwnd,ctypes.byref(rect))
                        if args.background and isolated is None:
                            park_window(hwnd)
                        windows.append(dict(hwnd=int(hwnd),title=title.value,class_name=cls.value,
                            rect=[rect.left,rect.top,rect.right,rect.bottom]))
                    return True
                user.EnumWindows(callback_type(collect),0)
                game_root_candidate=next((
                    candidate for candidate in windows
                    if candidate['class_name']=='\u4e09\u56fd\u5fd7\u66f9\u64cd\u4f20'
                    and candidate['rect'][2]-candidate['rect'][0]>=500
                ),None)
                if game_root_candidate is not None:
                    capture_game_root_hwnd=game_root_candidate['hwnd']
                if args.background and isolated is None:
                    # Load/confirm dialogs are created after the main window;
                    # hide every visible game-owned top-level window as soon
                    # as it is enumerated, while retaining handles for native
                    # message-driven automation.
                    for hidden in windows:
                        park_window(hidden['hwnd'])
                record(dict(event='windows',seconds=step+1,windows=windows))
                party_dialog=None
                if args.select_party_candidates:
                    party_dialog=next((
                        candidate for candidate in windows
                        if '选择武将' in candidate['title']
                    ),None)
                    if party_dialog is None:
                        party_dialog=next((
                            candidate for candidate in windows
                            if '选择武将' in candidate['title']
                        ),None)
                    if party_dialog is not None:
                        party_dialog_last_seen_at=time.time()
                        if args.trace_party_sort and not party_sort_trace_started:
                            try:
                                traced=script.exports_sync.start_party_sort_trace()
                                party_sort_trace_started=True
                                record(dict(
                                    event='party-sort-trace',result=traced
                                ))
                                user.InvalidateRect(party_dialog['hwnd'],None,True)
                                user.UpdateWindow(party_dialog['hwnd'])
                            except Exception as error:
                                record(dict(
                                    event='party-sort-trace-error',
                                    error=str(error)
                                ))
                        if not party_character_table_captured:
                            party_characters=read_game_memory(
                                game_base+0xa1b68,0x9000
                            )
                            (output/'party-character-table.bin').write_bytes(
                                party_characters
                            )
                            available=[]
                            for character_index in range(0xae):
                                character_record=party_characters[
                                    character_index*0x48:
                                    (character_index+1)*0x48
                                ]
                                if character_record[0x2a]==0:
                                    available.append(character_index)
                            record(dict(
                                event='party-character-table',
                                bytes=len(party_characters),
                                available=available
                            ))
                            party_character_table_captured=True
                        children=[]
                        def collect_party_child(hwnd,_):
                            owner=wintypes.DWORD()
                            user.GetWindowThreadProcessId(hwnd,ctypes.byref(owner))
                            if owner.value!=pid or not user.IsWindowVisible(hwnd):
                                return True
                            cls=ctypes.create_unicode_buffer(128)
                            user.GetClassNameW(hwnd,cls,128)
                            children.append({
                                'hwnd':int(hwnd),'class_name':cls.value,
                                'id':user.GetDlgCtrlID(hwnd)
                            })
                            return True
                        user.EnumChildWindows(
                            party_dialog['hwnd'],
                            callback_type(collect_party_child),0
                        )
                        selection_window=next((
                            child for child in children
                            if child['class_name']=='ButaiSlct'
                        ),None)
                        if (args.capture_party_states
                                and selection_window is not None):
                            state_pointer_for_capture=int.from_bytes(
                                read_game_memory(game_base+0xb5e84,4),'little'
                            )
                            current_state=read_game_memory(
                                state_pointer_for_capture,0x214
                            )
                            initial_count=int.from_bytes(
                                current_state[0x108:0x10c],'little'
                            )
                            capture_key=f'initial-{initial_count}'
                            if capture_key not in party_state_captures:
                                image=capture_client_gdi(party_dialog['hwnd'])
                                name=f'party-state-{capture_key}.png'
                                image.save(output/name)
                                party_state_captures.add(capture_key)
                                record(dict(
                                    event='party-state-capture',state=capture_key,
                                    image=name,size=list(image.size)
                                ))
                        if (party_sort_trace_started
                                and not party_sort_paint_requested
                                and selection_window is not None):
                            user.InvalidateRect(
                                selection_window['hwnd'],None,True
                            )
                            user.UpdateWindow(selection_window['hwnd'])
                            party_sort_paint_requested=True
                            record(dict(
                                event='action',name='invalidate-party-sort',
                                window=selection_window
                            ))
                        if (party_sort_trace_started
                                and not party_sort_hover_sent
                                and selection_window is not None):
                            point=(270<<16)|310
                            sent=user.SendMessageW(
                                selection_window['hwnd'],0x200,0,point
                            )
                            time.sleep(.5)
                            party_sort_hover_sent=True
                            record(dict(
                                event='action',name='hover-party-sort',
                                window=selection_window,result=int(sent)
                            ))
                        state_pointer=int.from_bytes(read_game_memory(
                            game_base+0xb5e84,4
                        ),'little')
                        state=read_game_memory(state_pointer,0x214)
                        selected_count=int.from_bytes(state[0x108:0x10c],'little')
                        party_limit=int.from_bytes(state[0x10c:0x110],'little')
                        # 0x45C0EE enables dialog control 1 only when
                        # selected_count >= (party_limit * 2) / 3. 0x45D85D
                        # also rejects an empty party. Raising a smaller
                        # requested target here is required to cross the same
                        # native gate instead of waiting forever on a disabled
                        # confirm button.
                        native_minimum=max(1,(party_limit*2)//3)
                        target_count=args.select_party_candidates
                        if (args.confirm_loaded_party
                                and target_count<native_minimum):
                            record(dict(
                                event='party-target-raised',
                                requested=target_count,
                                nativeMinimum=native_minimum,
                                partyLimit=party_limit,
                                evidence='0x0045C0EE; 0x0045D85D'
                            ))
                            target_count=native_minimum
                        confirm_hwnd=user.GetDlgItem(party_dialog['hwnd'],1)
                        clicks=[]
                        if selection_window is not None:
                            for position in range(30):
                                if selected_count>=target_count:
                                    break
                                candidate=state[0x0a+position]
                                if candidate>=30:continue
                                selected=int.from_bytes(
                                    state[0x8c+candidate*4:0x90+candidate*4],
                                    'little'
                                )
                                if selected:continue
                                x=(position%7)*0x38+8+28
                                y=(position//7)*0x48+8+32
                                point=(y<<16)|(x&0xffff)
                                user.SendMessageW(
                                    selection_window['hwnd'],0x200,0,point
                                )
                                user.SendMessageW(
                                    selection_window['hwnd'],0x201,1,point
                                )
                                time.sleep(.05)
                                user.SendMessageW(
                                    selection_window['hwnd'],0x202,0,point
                                )
                                time.sleep(.08)
                                state=read_game_memory(state_pointer,0x214)
                                selected_count=int.from_bytes(
                                    state[0x108:0x10c],'little'
                                )
                                clicks.append({
                                    'position':position,'candidate':candidate,
                                    'x':x,'y':y,'selectedCount':selected_count
                                })
                        # --select-party-candidates is an upper bound, not a
                        # requirement to fill that many cards. The native
                        # 0x45C0EE/0x45D85D gate is the enabled confirmation
                        # control plus the party-derived minimum. Requiring the
                        # optional requested count can leave an otherwise valid
                        # smaller roster retrying forever when no more
                        # candidates are selectable.
                        can_confirm=bool(
                            confirm_hwnd
                            and user.IsWindowEnabled(confirm_hwnd)
                            and selected_count>=native_minimum
                        )
                        if (args.capture_party_states
                                and selection_window is not None):
                            enabled_key=f'enabled-{selected_count}'
                            if can_confirm and enabled_key not in party_state_captures:
                                image=capture_client_gdi(party_dialog['hwnd'])
                                name=f'party-state-{enabled_key}.png'
                                image.save(output/name)
                                party_state_captures.add(enabled_key)
                                record(dict(
                                    event='party-state-capture',state=enabled_key,
                                    image=name,size=list(image.size)
                                ))
                            for sort_row,(sort_x,sort_y) in enumerate((
                                (310,258),(310,278)
                            )):
                                hover_key=f'sort-hover-{sort_row}'
                                if hover_key in party_state_captures:continue
                                point=(sort_y<<16)|sort_x
                                user.SendMessageW(
                                    selection_window['hwnd'],0x200,0,point
                                )
                                time.sleep(.1)
                                image=capture_client_gdi(party_dialog['hwnd'])
                                name=f'party-state-{hover_key}.png'
                                image.save(output/name)
                                party_state_captures.add(hover_key)
                                record(dict(
                                    event='party-state-capture',state=hover_key,
                                    image=name,size=list(image.size)
                                ))
                        if (can_confirm and args.confirm_loaded_party
                                and not party_confirmation_sent):
                            user.PostMessageW(confirm_hwnd,0xF5,0,0)
                            user.PostMessageW(
                                party_dialog['hwnd'],0x111,1,confirm_hwnd
                            )
                            party_confirmation_sent=True
                        record(dict(
                            event='action',name='select-party-candidates',
                            dialog=party_dialog,
                            selectionWindow=selection_window,
                            statePointer=hex(state_pointer),
                            selectedCount=selected_count,
                            targetCount=target_count,
                            partyLimit=party_limit,
                            nativeMinimum=native_minimum,
                            confirmEnabled=can_confirm,
                            confirmationSent=party_confirmation_sent,
                            clicks=clicks
                        ))
                if args.capture_choice_dissolve:
                    for intro in (candidate for candidate in windows
                                  if candidate['class_name']=='AVIWnd32'):
                        point=(256&0xffff)|((192&0xffff)<<16)
                        user.SendMessageW(intro['hwnd'],0x201,1,point)
                        user.SendMessageW(intro['hwnd'],0x202,0,point)
                        record(dict(event='action',name='dismiss-intro-video',
                                    seconds=step+1,target=intro,
                                    dispatch='WM_LBUTTONDOWN/UP'))
                battle_root_hwnd=next((
                    candidate['hwnd'] for candidate in windows
                    if candidate['class_name']=='\u4e09\u56fd\u5fd7\u66f9\u64cd\u4f20'
                    and candidate['rect'][2]-candidate['rect'][0]>=500
                ),battle_root_hwnd)
                if (args.direct_commands and battle_ready and not direct_sent and
                    time.time()-battle_surface_detected_at>=args.direct_command_delay
                    and (not start_new_requested or eex_observed)
                    and battle_actors_ready()
                    and time.time()-last_eex_activity>=3):
                    if args.seed_roster_snapshot and not roster_snapshot_seeded:
                        seed_roster_snapshot()
                    if args.seed_movement_table and not movement_table_seeded:
                        seed_movement_table()
                    if args.seed_inventory:
                        triples=bytes([0,3,10,21,9,255,48,9,255])
                        inventory=bytearray([0xff]*(200*3))
                        inventory[:len(triples)]=triples
                        inventory_address=game_base+0xb0770+0x13
                        written=write_game_memory(inventory_address,inventory)
                        record(dict(event='seed-inventory',address=hex(inventory_address),
                                    triples=list(triples),bytes_written=written))
                    target=next((w for w in windows if w['rect'][2]-w['rect'][0]>=500 and not w['title'].upper().endswith('.AVI')),None)
                    commands=[]
                    if target:
                        for raw in args.direct_commands.split(','):
                            try:
                                command=int(raw.strip(),0)
                                queued=user.PostMessageW(target['hwnd'],0x111,command,0)
                                commands.append({'command':command,'queued':bool(queued),'target':target['hwnd']})
                            except ValueError:
                                commands.append({'raw':raw,'error':'invalid command'})
                    record(dict(event='action',name='direct-commands',commands=commands,target=target))
                    direct_sent=bool(commands)
                    if direct_sent:start_direct_snapshot(args.direct_commands)
                if args.move_test and not move_tested and battle_ready:
                    for window in windows:
                        if window['rect'][2]-window['rect'][0] < 800: continue
                        left,top=window['rect'][:2]
                        if not args.background:
                            user.ShowWindow(window['hwnd'],5);user.SetForegroundWindow(window['hwnd'])
                        elif isolated is None:
                            park_window(window['hwnd'])
                        time.sleep(.2)
                        # Approximate two adjacent 48px battlefield cells in the
                        # captured slot-0 layout; record exact coordinates used.
                        clicks=[(left+458,top+340),(left+506,top+340)]
                        for x,y in clicks:
                            if not args.background:
                                user.SetCursorPos(x,y);user.mouse_event(2,0,0,0,0);user.mouse_event(4,0,0,0,0)
                            else:
                                user.PostMessageW(window['hwnd'],0x201,1,((y-window['rect'][1])<<16)|(x-window['rect'][0]))
                                user.PostMessageW(window['hwnd'],0x202,0,((y-window['rect'][1])<<16)|(x-window['rect'][0]))
                            time.sleep(.5)
                        record(dict(event='action',name='move-test',window=window,clicks=clicks));
                        time.sleep(1)
                        if native_battle_ready:
                            record(dict(event='postmove-snapshot-request',result=script.exports_sync.snapshot('postmove-')))
                        move_tested=True;break
                for index,window in enumerate(windows):
                    left,top,right,bottom=window['rect']
                    if (right-left<80 or bottom-top<40 or
                        (not args.background and (right-left<150 or bottom-top<100))):continue
                    if window['title'].upper().endswith('.AVI'):
                        continue
                    controls=[]
                    def child_control(hwnd,_):
                        text=ctypes.create_unicode_buffer(256);cls=ctypes.create_unicode_buffer(128)
                        user.GetWindowTextW(hwnd,text,256);user.GetClassNameW(hwnd,cls,128)
                        rect=wintypes.RECT();user.GetWindowRect(hwnd,ctypes.byref(rect))
                        controls.append(dict(
                            hwnd=int(hwnd),id=user.GetDlgCtrlID(hwnd),
                            text=text.value,kind=cls.value,
                            style=user.GetWindowLongW(hwnd,-16)&0xffffffff,
                            visible=bool(user.IsWindowVisible(hwnd)),
                            wsVisible=bool(
                                user.GetWindowLongW(hwnd,-16) & 0x10000000
                            ),
                            rect=[rect.left-left,rect.top-top,
                                  rect.right-left,rect.bottom-top]))
                        return True
                    user.EnumChildWindows(window['hwnd'],callback_type(child_control),0)
                    record(dict(event='controls',parent=window['hwnd'],seconds=step+1,controls=controls))
                    if (args.open_party_by_toolbar
                            and (not party_open_sent
                                 or time.time()-party_open_last_sent_at>=5)
                            and not any(
                                '\u9009\u62e9\u6b66\u5c06' in candidate['title']
                                for candidate in windows
                            )
                            and window.get('class_name')=='\u4e09\u56fd\u5fd7\u66f9\u64cd\u4f20'):
                        party_buttons=[
                            control for control in controls
                            if control['id']==1387
                            and control['kind']=='Button'
                            and control['visible']
                        ]
                        # The four command dialogs are enumerated right-to-left.
                        # The leftmost id=1387 button is the native 出兵
                        # (sortie) command; choosing the first enumerated item
                        # opens 卖出 instead.
                        party_button=min(
                            party_buttons,
                            key=lambda control:control['rect'][0],
                            default=None,
                        )
                        if party_button is not None:
                            queued=user.PostMessageW(
                                party_button['hwnd'],0xF5,0,0
                            )
                            party_open_sent=True
                            party_open_last_sent_at=time.time()
                            record(dict(
                                event='action',name='open-party-toolbar',
                                control=party_button,
                                candidates=party_buttons,
                                selection='leftmost-client-x',
                                queued=bool(queued)
                            ))
                    if (args.trace_party_table and any(
                        control['kind']=='ToolbarWindow32' for control in controls
                    )):
                        record(dict(event='party-table',seconds=step+1,
                                    identities=party_identities()))
                    if (args.confirm_loaded_party and not loaded_party_confirmed
                        and '閫夋嫨姝﹀皢' in window['title']):
                        confirm=next((control for control in controls
                                      if control['id']==1
                                      and control['kind']=='Button'),None)
                        if confirm is not None:
                            left,top,right,bottom=confirm['rect']
                            point=(((top+bottom)//2-left)<<16)|(((left+right)//2-left)&0xffff)
                            queued=[user.PostMessageW(confirm['hwnd'],0x200,0,point),
                                    user.PostMessageW(confirm['hwnd'],0x201,1,point),
                                    user.PostMessageW(confirm['hwnd'],0x202,0,point)]
                            queued.append(user.PostMessageW(
                                window['hwnd'],0x111,1,confirm['hwnd']
                            ))
                            loaded_party_confirmed=all(queued)
                            record(dict(event='action',name='confirm-loaded-party',
                                        window=window,control=confirm,queued=queued))
                    if args.skip_intro and '鎵ц閿欒' in window['title']:
                        cancel=next((control for control in controls
                                     if control['id']==2
                                     and control['kind']=='Button'),None)
                        if(cancel and window['hwnd'] not in dismissed_media_errors):
                            user.SendMessageW.argtypes=[wintypes.HWND,wintypes.UINT,
                                wintypes.WPARAM,wintypes.LPARAM]
                            user.SendMessageW.restype=ctypes.c_ssize_t
                            result=user.SendMessageW(cancel['hwnd'],0xF5,0,0)
                            dismissed_media_errors.add(window['hwnd'])
                            record(dict(event='action',name='dismiss-media-error',
                                        window=window,control=cancel,
                                        result=int(result)))
                    if(args.capture_app_menu and not app_menu_tested
                       and window['rect'][2]-window['rect'][0]>=600):
                        left,top,right,bottom=window['rect']
                        root_x=left+27;root_y=top+40
                        bring_to_front(window['hwnd'])
                        user.SetCursorPos(root_x,root_y)
                        user.mouse_event(2,0,0,0,0);user.mouse_event(4,0,0,0,0)
                        time.sleep(.4)
                        ImageGrab.grab().save(output/'native-appmenu-root-full.png')
                        popups=[]
                        def find_app_popup(hwnd,_):
                            owner=wintypes.DWORD()
                            user.GetWindowThreadProcessId(hwnd,ctypes.byref(owner))
                            if owner.value==pid and user.IsWindowVisible(hwnd):
                                cls=ctypes.create_unicode_buffer(128)
                                user.GetClassNameW(hwnd,cls,128)
                                if cls.value=='#32768':
                                    rect=wintypes.RECT()
                                    user.GetWindowRect(hwnd,ctypes.byref(rect))
                                    popups.append({'hwnd':int(hwnd),
                                        'rect':[rect.left,rect.top,
                                                rect.right,rect.bottom]})
                            return True
                        user.EnumWindows(callback_type(find_app_popup),0)
                        if popups:
                            popup=popups[0];pl,pt,pr,pb=popup['rect']
                            user.SetCursorPos(pl+24,pt+20);time.sleep(.25)
                            ImageGrab.grab().save(
                                output/'native-appmenu-item-hover-full.png'
                            )
                            user.mouse_event(2,0,0,0,0);time.sleep(.2)
                            ImageGrab.grab().save(
                                output/'native-appmenu-item-pressed-full.png'
                            )
                            user.SetCursorPos(left+right//2,bottom-30)
                            user.mouse_event(4,0,0,0,0)
                        for key in (0x1b,0x1b):
                            user.keybd_event(key,0,0,0)
                            user.keybd_event(key,0,2,0)
                        record(dict(event='app-menu-capture',window=window,
                                    root=[root_x,root_y],popups=popups))
                        app_menu_tested=True
                    control_ids={control['id'] for control in controls}
                    pending_confirmation_command=(
                        args.post_load_command if post_load_command_sent
                        else args.post_player_command if post_player_command_sent
                        and not post_player_snapshot_taken
                        else args.post_player_followup_command
                        if post_player_followup_command_sent
                        and not post_player_followup_snapshot_taken
                        else None
                    )
                    followup_confirmation_pending=(
                        post_player_followup_command_sent
                        and not post_player_followup_snapshot_taken
                    )
                    defer_followup_confirmation=(
                        followup_confirmation_pending
                        and post_player_followup_confirmation_count>0
                    )
                    confirmation_prompt_present=(
                        pending_confirmation_command is not None
                        and {6,7,1332}.issubset(control_ids)
                        and window['hwnd'] not in post_load_confirmations
                    )
                    if confirmation_prompt_present and defer_followup_confirmation:
                        if not post_player_followup_confirmation_deferred:
                            post_player_followup_confirmation_deferred=True
                            post_player_followup_terminal_confirmation=True
                            try:
                                ImageGrab.grab(window=window['hwnd']).save(
                                    output/'post-player-terminal-confirmation.png'
                                )
                            except OSError:
                                pass
                            record(dict(
                                event='action',
                                name='defer-post-player-followup-confirmation',
                                index=post_player_followup_index,
                                command=pending_confirmation_command,
                                window=window,
                                control_ids=sorted(control_ids),
                                reason='second confirmation follows terminal battle text'
                            ))
                    elif confirmation_prompt_present:
                        confirmation_trace_index=(
                            post_player_followup_index
                            if post_player_followup_command_sent else 0
                        )
                        if (args.trace_ai_attacks_at_confirmation_index is not None
                                and not ai_attack_trace_at_confirmation_installed
                                and confirmation_trace_index
                                    ==args.trace_ai_attacks_at_confirmation_index):
                            try:
                                result=script.exports_sync.install_ai_attack_trace()
                                ai_attack_trace_at_confirmation_installed=True
                                record(dict(
                                    event='native-ai-late-trace-install',
                                    index=confirmation_trace_index,
                                    result=result
                                ))
                            except Exception as exc:
                                record(dict(
                                    event='native-ai-late-trace-install-error',
                                    index=confirmation_trace_index,
                                    error=repr(exc)
                                ))
                        yes=next(control for control in controls if control['id']==6)
                        try:
                            ImageGrab.grab(window=window['hwnd']).save(
                                output/'post-load-confirmation.png'
                            )
                        except OSError:
                            pass
                        user.SendMessageW.argtypes=[
                            wintypes.HWND,wintypes.UINT,
                            wintypes.WPARAM,wintypes.LPARAM
                        ]
                        user.SendMessageW.restype=ctypes.c_ssize_t
                        result=user.SendMessageW(yes['hwnd'],0xF5,0,0)
                        command_result=user.PostMessageW(
                            window['hwnd'],0x111,6,yes['hwnd']
                        )
                        post_load_confirmations.add(window['hwnd'])
                        if (post_player_command_sent
                                and not post_player_snapshot_taken):
                            post_player_command_confirmed=True
                        elif (post_player_followup_command_sent
                                and not post_player_followup_snapshot_taken):
                            post_player_followup_command_confirmed=True
                            post_player_followup_confirmation_count+=1
                        record(dict(event='action',name='confirm-post-load-command',
                                    command=pending_confirmation_command,window=window,
                                    control=yes,result=int(result),
                                    commandResult=bool(command_result)))
                    if(args.capture_settings_states and not settings_states_scheduled
                       and {1036,1033,1488}.issubset(control_ids)):
                        settings_states_scheduled=True
                        threading.Thread(
                            target=capture_settings_states,
                            args=(window,list(controls)),daemon=True
                        ).start()
                    save_list=next((control for control in controls
                                    if control['id']==1487
                                    and control['kind']=='SysListView32'),None)
                    if(args.capture_save_list_states and not save_list_states_scheduled
                       and save_list):
                        save_list_states_scheduled=True
                        threading.Thread(
                            target=capture_save_list_states,
                            args=(window,save_list),daemon=True
                        ).start()
                    requested_list=next((control for control in controls
                        if control['id']==args.capture_dialog_list_id
                        and control['kind']=='SysListView32'),None)
                    if(args.capture_dialog_list_id is not None
                       and not dialog_list_states_scheduled and requested_list):
                        dialog_list_states_scheduled=True
                        threading.Thread(
                            target=capture_save_list_states,
                            args=(window,requested_list,
                                  f'dialog-{args.capture_dialog_list_id}'),
                            daemon=True
                        ).start()
                    if args.trace_actor_table:
                        try:
                            width=read_game_memory(game_base+0xb422c,1)[0]
                            height=read_game_memory(game_base+0xb422d,1)[0]
                            runtime_actors=read_game_memory(
                                game_base+0xb2c50,0x73*0x24
                            )
                            state_prefix=read_game_memory(
                                game_base+0xb3d08,0x24
                            )
                            actor_rows=[]
                            inactive_actor_rows=[]
                            for actor_slot in range(0x73):
                                actor=runtime_actors[
                                    actor_slot*0x24:(actor_slot+1)*0x24
                                ]
                                if actor[0x0c] in (0,1):
                                    unit_id=int.from_bytes(actor[0:2],'little')
                                    if(unit_id!=0xffff
                                       and not (actor[6]==0xff and actor[7]==0xff)):
                                        inactive_actor_rows.append({
                                            'slot':actor_slot,'unitId':unit_id,
                                            'x':actor[6],'y':actor[7],
                                            'status':actor[0x0c],
                                            'flags':actor[0x0d],
                                            'hp':int.from_bytes(
                                                actor[0x10:0x14],'little'
                                            )
                                        })
                                    continue
                                actor_rows.append({
                                    'slot':actor_slot,
                                    'unitId':int.from_bytes(actor[0:2],'little'),
                                    'x':actor[6],'y':actor[7],
                                    'hp':int.from_bytes(actor[0x10:0x14],'little'),
                                    'mp':int.from_bytes(actor[0x14:0x18],'little'),
                                    'status':actor[0x0c],'flags':actor[0x0d],
                                    'actionMode':actor[0x0e],
                                    'direction':actor[0x0f],
                                    'statusFlags':actor[0x1e]
                                })
                            story_rows=[]
                            try:
                                story_actors=read_game_memory(
                                    game_base+0x4b2b98,8*0x0c
                                )
                                story_rows=[
                                    {
                                        'slot':story_slot,
                                        'unitId':int.from_bytes(
                                            story_actors[story_slot*0x0c:
                                                story_slot*0x0c+4],'little'
                                        ),
                                        'x':int.from_bytes(
                                            story_actors[story_slot*0x0c+4:
                                                story_slot*0x0c+8],'little'
                                        ),
                                        'y':int.from_bytes(
                                            story_actors[story_slot*0x0c+8:
                                                story_slot*0x0c+0x0c],'little'
                                        )
                                    }
                                    for story_slot in range(8)
                                    if int.from_bytes(
                                        story_actors[story_slot*0x0c:
                                            story_slot*0x0c+4],'little'
                                    )!=0xffffffff
                                ]
                            except OSError:
                                story_rows=[]
                            record(dict(
                                event='actor-table-sample',seconds=step+1,
                                width=width,height=height,
                                runtime_mode=read_game_memory(
                                    game_base+0xac63c,1
                                )[0],
                                statePrefix=state_prefix.hex(),
                                commandState=state_prefix[1],
                                turnIndex=state_prefix[2],
                                sideMode=state_prefix[0x10],
                                activeUnitIndex=int.from_bytes(
                                    read_game_memory(
                                        game_base+0xb2c18,4
                                    ),'little'
                                ),
                                actors=actor_rows,
                                inactiveActors=inactive_actor_rows,
                                storyActors=story_rows
                            ))
                        except Exception as exc:
                            record(dict(
                                event='actor-table-sample-error',seconds=step+1,
                                error=repr(exc)
                            ))
                    if (args.capture_new_game_runtime and battle_surface_detected
                            and not native_battle_ready):
                        try:
                            width=read_game_memory(game_base+0xb422c,1)[0]
                            height=read_game_memory(game_base+0xb422d,1)[0]
                            runtime_actors=read_game_memory(
                                game_base+0xb2c50,0x73*0x24
                            )
                            active=[]
                            for actor_slot in range(0x73):
                                actor=runtime_actors[
                                    actor_slot*0x24:(actor_slot+1)*0x24
                                ]
                                hp=int.from_bytes(actor[0x10:0x14],'little')
                                if actor[0x0c]==2 and hp>0:
                                    active.append(actor_slot)
                            if 0<width<=40 and 0<height<=40 and active:
                                native_battle_ready=True
                                record(dict(
                                    event='new-game-battle-runtime-ready',
                                    width=width,height=height,
                                    active_actor_count=len(active),
                                    active_actor_slots=active
                                ))
                                if args.seed_new_game_rng is not None:
                                    written=write_game_memory(
                                        game_base+0x8ecd4,
                                        int(
                                            args.seed_new_game_rng&0xffffffff
                                        ).to_bytes(4,'little')
                                    )
                                    record(dict(
                                        event='seed-new-game-rng',
                                        value=args.seed_new_game_rng,
                                        bytes_written=written
                                    ))
                        except Exception as exc:
                            record(dict(
                                event='new-game-battle-runtime-probe-error',
                                error=repr(exc)
                            ))
                    if (args.advance_story_until_player
                            and battle_surface_detected
                            and not new_game_player_ready):
                        try:
                            runtime_actors=read_game_memory(
                                game_base+0xb2c50,0x73*0x24
                            )
                            players=[slot for slot in (15,16,17)
                                if runtime_actors[slot*0x24+0x0c]==2
                                and int.from_bytes(
                                    runtime_actors[slot*0x24+0x10:
                                                   slot*0x24+0x14],
                                    'little'
                                )>0]
                            command_state=read_game_memory(
                                game_base+0xb3d09,1
                            )[0]
                            try:
                                input_state=script.exports_sync.input_window_state()
                            except Exception as input_exc:
                                input_state={'unavailable':repr(input_exc)}
                            # S00 branch 1/1 reports status 2 when opcode 76
                            # materializes the principals, before its three
                            # opcode-50 deployment moves. The earlier command
                            # state 0 check therefore captured an appearance
                            # frame during script execution. Only treat the
                            # player phase as reached after the branch's final
                            # native coordinates are committed.
                            deployment={(11,5),(10,5),(12,5)}
                            player_cells={
                                (runtime_actors[slot*0x24+6],
                                 runtime_actors[slot*0x24+7])
                                for slot in players
                            }
                            if (new_game_player_phase_ready
                                    and len(players)==3 and command_state==0
                                    and player_cells==deployment):
                                new_game_player_ready=True
                                new_game_player_ready_at=time.time()
                                if not new_game_player_snapshot_taken:
                                    try:
                                        player_snapshot=script.exports_sync.snapshot(
                                            'new-game-player-'
                                        )
                                        new_game_player_snapshot_taken=True
                                    except Exception as exc:
                                        player_snapshot=None
                                        record(dict(
                                            event='new-game-player-snapshot-error',
                                            error=repr(exc)
                                        ))
                                else:
                                    player_snapshot=None
                                record(dict(
                                    event='new-game-player-ready',
                                    width=read_game_memory(
                                        game_base+0xb422c,1
                                    )[0],
                                    height=read_game_memory(
                                        game_base+0xb422d,1
                                    )[0],
                                    player_slots=players,
                                    command_state=command_state,
                                    snapshot=player_snapshot
                                ))
                            elif (last_battle_phase_turn>=2
                                  and not new_game_player_miss_recorded):
                                new_game_player_miss_recorded=True
                                record(dict(
                                    event='new-game-player-ready-miss',
                                    playerSlots=players,
                                    playerCells=sorted(player_cells),
                                    expectedCells=sorted(deployment),
                                    commandState=command_state,
                                    battleSurfaceDetected=battle_surface_detected,
                                    transitionTurn=last_battle_phase_turn,
                                    transitionEnemy=last_battle_phase_enemy,
                                    actorSlots={
                                        str(slot): {
                                            'status': runtime_actors[
                                                slot*0x24+0x0c
                                            ],
                                            'x': runtime_actors[
                                                slot*0x24+6
                                            ],
                                            'y': runtime_actors[
                                                slot*0x24+7
                                            ],
                                            'hp': int.from_bytes(
                                                runtime_actors[
                                                    slot*0x24+0x10:
                                                    slot*0x24+0x14
                                                ],'little'
                                            )
                                        }
                                        for slot in range(0x73)
                                        if runtime_actors[slot*0x24+0x0c]!=0
                                        or int.from_bytes(
                                            runtime_actors[
                                                slot*0x24+0x10:
                                                slot*0x24+0x14
                                            ],'little'
                                        )!=0
                                    }
                                ))
                        except Exception as exc:
                            record(dict(
                                event='new-game-player-ready-probe-error',
                                error=repr(exc)
                            ))
                    if (args.campaign_player_ready
                            and battle_surface_detected
                            and not new_game_player_ready
                            and any(
                                control['kind']=='ToolbarWindow32'
                                and control['visible']
                                for control in controls
                            )):
                        try:
                            runtime_actors=read_game_memory(
                                game_base+0xb2c50,0x73*0x24
                            )
                            controlled=set(party_identities())
                            player_rows=[]
                            for slot in range(0x73):
                                row=runtime_actors[
                                    slot*0x24:(slot+1)*0x24
                                ]
                                identity=int.from_bytes(
                                    row[0:4],'little'
                                )&0xfff
                                hp=int.from_bytes(
                                    row[0x10:0x14],'little'
                                )
                                if (identity not in controlled
                                        or row[0x0c]!=2 or hp<=0
                                        or row[5]>=0x23):
                                    continue
                                player_rows.append({
                                    'slot':slot,
                                    'identity':identity,
                                    'x':row[6],'y':row[7],
                                    'hp':hp,'flags':row[0x0d],
                                    'actionMode':row[0x0e],
                                    'direction':row[0x0f]
                                })
                            actionable=[
                                row for row in player_rows
                                if row['actionMode']==1
                            ]
                            command_state=read_game_memory(
                                game_base+0xb3d09,1
                            )[0]
                            try:
                                input_state=script.exports_sync.input_window_state()
                            except Exception as input_exc:
                                input_state={'unavailable':repr(input_exc)}
                            idle_controlled=[
                                row for row in player_rows
                                if row['actionMode']==7
                                and (row['flags']&6)==0
                            ]
                            # 0x44D427 leaves not-yet-deployed scenario actors at
                            # status +0x0C == 1 with coordinates FF/FF. A loaded
                            # campaign can expose idle controlled rows while these
                            # native deployment rows are still pending, so they
                            # are not yet a valid player-command boundary.
                            pending_scenario_rows=[]
                            for slot in range(0x73):
                                row=runtime_actors[
                                    slot*0x24:(slot+1)*0x24
                                ]
                                hp=int.from_bytes(
                                    row[0x10:0x14],'little'
                                )
                                if row[0x0c]!=1 or hp<=0:continue
                                pending_scenario_rows.append({
                                    'slot':slot,
                                    'identity':int.from_bytes(
                                        row[0:4],'little'
                                    )&0xfff,
                                    'x':row[6],'y':row[7],
                                    'hp':hp,'actionMode':row[0x0e]
                                })
                            turn_name_visible=any(
                                control['kind']=='HexTurnName'
                                and control['visible']
                                for control in controls
                            )
                            battle_text_control_visible=any(
                                control['kind'] in {'Practice','PracMesBox'}
                                and control['visible']
                                for control in controls
                            )
                            structural_ready=bool(
                                (actionable or idle_controlled)
                                    and not pending_scenario_rows
                                    and command_state==0
                                    and not story_choice_panel_active
                                    and not (
                                        story_battle_text_wait_active
                                        and native_battle_text_rendered
                                    )
                                    and not battle_phase_transition_active
                                    and turn_name_visible
                                    and (
                                        not args.trace_player_action
                                        or new_game_action_loop_active
                                    )
                            )
                            ready_signature=(
                                tuple(
                                    (row['slot'],row['x'],row['y'],
                                     row['actionMode'],row['flags'])
                                    for row in player_rows
                                ),
                                command_state,turn_name_visible
                            )
                            if structural_ready:
                                if ready_signature==campaign_player_stability_signature:
                                    campaign_player_stability_samples+=1
                                else:
                                    campaign_player_stability_signature=ready_signature
                                    campaign_player_stability_samples=1
                            else:
                                campaign_player_stability_signature=None
                                campaign_player_stability_samples=0
                            activity_ready=(
                                time.time()-last_eex_activity>=1
                                and time.time()-last_story_presentation_activity>=1
                                and time.time()-last_battle_action_activity>=1
                            )
                            pending_signature=tuple(
                                (row['slot'],row['identity'],row['hp'])
                                for row in pending_scenario_rows
                            )
                            if (pending_signature
                                    and pending_signature
                                        !=campaign_player_pending_signature):
                                campaign_player_pending_signature=(
                                    pending_signature
                                )
                                record(dict(
                                    event='campaign-player-deployment-pending',
                                    pendingScenarioRows=pending_scenario_rows,
                                    commandState=command_state,
                                    playerActionModes=[
                                        [row['slot'],row['actionMode'],row['flags']]
                                        for row in player_rows
                                    ]
                                ))
                            elif (not pending_signature
                                  and campaign_player_pending_signature
                                      is not None):
                                campaign_player_pending_signature=None
                                record(dict(
                                    event='campaign-player-deployment-complete'
                                ))
                            if (structural_ready and not activity_ready
                                    and campaign_player_gate_signature
                                        !=ready_signature):
                                campaign_player_gate_signature=ready_signature
                                record(dict(
                                    event='campaign-player-readiness-gate',
                                    commandState=command_state,
                                    playerActionModes=[
                                        [row['slot'],row['actionMode'],row['flags']]
                                        for row in player_rows
                                    ],
                                    turnNameVisible=turn_name_visible,
                                    battleTextControlVisible=(
                                        battle_text_control_visible
                                    ),
                                    stableSamples=campaign_player_stability_samples,
                                    pendingScenarioRows=(
                                        pending_scenario_rows
                                    ),
                                    eexIdleSeconds=time.time()-last_eex_activity,
                                    storyIdleSeconds=(
                                        time.time()-last_story_presentation_activity
                                    ),
                                    battleIdleSeconds=(
                                        time.time()-last_battle_action_activity
                                    )
                                ))
                            stable_ready=(
                                campaign_player_stability_samples
                                >=max(1,args.post_player_stable_samples)
                            )
                            if structural_ready and stable_ready and activity_ready:
                                new_game_player_ready=True
                                new_game_player_ready_at=time.time()
                                record(dict(
                                    event='campaign-player-ready',
                                    playerRows=player_rows,
                                    actionableSlots=[
                                        row['slot'] for row in actionable
                                    ],
                                    idleControlledSlots=[
                                        row['slot'] for row in idle_controlled
                                    ],
                                    pendingScenarioSlots=[
                                        row['slot']
                                        for row in pending_scenario_rows
                                    ],
                                    commandState=command_state,
                                    transitionTurn=last_battle_phase_turn,
                                    transitionEnemy=last_battle_phase_enemy,
                                    inputWindowState=input_state,
                                    actorTable=runtime_actors.hex()
                                ))
                        except Exception as exc:
                            record(dict(
                                event='campaign-player-ready-probe-error',
                                error=repr(exc)
                            ))
                    if (new_game_player_ready
                            and not new_game_player_final_snapshot_taken
                            and time.time()-new_game_player_ready_at
                            >=max(2,args.new_game_final_snapshot_delay)):
                        try:
                            final_snapshot=(
                                capture_raw_player_state(
                                    'new-game-player-final-snapshot-'
                                )
                                if args.raw_player_snapshot else
                                script.exports_sync.snapshot(
                                    'new-game-player-final-'
                                )
                            )
                            new_game_player_final_snapshot_taken=True
                            record(dict(
                                event='new-game-player-final-ready',
                                snapshot=final_snapshot,
                                actor_table=read_game_memory(
                                    game_base+0xb2c50,0x73*0x24
                                ).hex()
                            ))
                        except Exception as exc:
                            record(dict(
                                event='new-game-player-final-snapshot-error',
                                error=repr(exc)
                            ))
                    if (new_game_player_final_snapshot_taken
                            and args.trace_player_action
                            and not player_action_trace_stopped):
                        try:
                            stopped=script.exports_sync.stop_player_action_trace()
                            player_action_trace_stopped=True
                            record(dict(
                                event='native-player-action-trace-stopped',
                                result=stopped
                            ))
                        except Exception as exc:
                            record(dict(
                                event='native-player-action-trace-stop-error',
                                error=repr(exc)
                            ))
                    if (new_game_player_final_snapshot_taken
                            and args.post_player_command is not None
                            and not post_player_command_sent
                            and (args.select_player_slot is None
                                 or new_game_player_selection_done)):
                        time.sleep(max(0,args.post_player_command_delay))
                        target=find_game_root()
                        if target is not None:
                            if args.trace_rng_calls:
                                try:
                                    traced=script.exports_sync.start_actor_access_monitor()
                                    record(dict(
                                        event='action',
                                        name='reset-rng-trace-before-post-player',
                                        result=traced
                                    ))
                                except Exception as exc:
                                    record(dict(
                                        event='rng-trace-reset-error',
                                        error=repr(exc)
                                    ))
                            command_turn_before=read_game_memory(
                                game_base+0xb3d0a,1
                            )[0]
                            command_rng_before=int.from_bytes(
                                read_game_memory(game_base+0x8ecd4,4),
                                'little'
                            )
                            if args.seed_rng is not None:
                                write_game_memory(
                                    game_base+0x8ecd4,
                                    int(args.seed_rng&0xffffffff).to_bytes(4,'little')
                                )
                                command_rng_before=args.seed_rng&0xffffffff
                            synchronous_send_result=None
                            toolbars=[]
                            def find_post_player_toolbar(hwnd,_):
                                class_name=ctypes.create_unicode_buffer(128)
                                user.GetClassNameW(hwnd,class_name,128)
                                if class_name.value=='ToolbarWindow32':
                                    toolbars.append(int(hwnd))
                                return True
                            user.EnumChildWindows(
                                target['hwnd'],
                                callback_type(find_post_player_toolbar),0
                            )
                            record(dict(
                                event='post-player-toolbar-scan',
                                target=target,toolbars=toolbars,
                                toolbarCount=len(toolbars)
                            ))
                            toolbar_click=None
                            toolbar_click_errors=[]
                            if not args.post_player_command_direct:
                                for toolbar_handle in toolbars:
                                    try:
                                        resolved=(
                                            script.exports_sync.click_toolbar_command(
                                                toolbar_handle,
                                                args.post_player_command
                                            )
                                        )
                                        toolbar_click={
                                            'toolbar':toolbar_handle,
                                            'command':args.post_player_command,
                                            **resolved,
                                        }
                                        break
                                    except Exception as exc:
                                        toolbar_click_errors.append({
                                            'toolbar':toolbar_handle,
                                            'error':repr(exc),
                                        })
                            queued=bool(toolbar_click)
                            if toolbar_click is None:
                                if args.post_player_command_direct:
                                    queued=bool(user.PostMessageW(
                                        target['hwnd'],0x111,
                                        args.post_player_command,0
                                    ))
                                else:
                                    queued=bool(user.PostMessageW(
                                        target['hwnd'],0x111,
                                        args.post_player_command,0
                                    ))
                            if (not queued
                                    and args.post_player_command_via_send_message):
                                user.SendMessageW.argtypes=[
                                    wintypes.HWND,wintypes.UINT,
                                    wintypes.WPARAM,wintypes.LPARAM
                                ]
                                user.SendMessageW.restype=ctypes.c_ssize_t
                                synchronous_send_result=int(
                                    user.SendMessageW(
                                        target['hwnd'],0x111,
                                        args.post_player_command,0
                                    )
                                )
                                queued=True
                            post_player_command_sent=bool(queued)
                            post_player_command_sent_at=time.time()
                            post_player_command_retries=0
                            post_player_command_confirmed=False
                            post_player_turn_before=(
                                command_turn_before if queued else None
                            )
                            post_player_rng_before=(
                                command_rng_before if queued else None
                            )
                            post_player_stability_key=(
                                'post-player' if queued else None
                            )
                            post_player_stability_signature=None
                            post_player_stability_samples=0
                            record(dict(
                                event='action',name='post-player-command',
                                command=args.post_player_command,
                                queued=bool(queued),target=target,
                                toolbar_click=toolbar_click,
                                toolbarClickErrors=toolbar_click_errors,
                                synchronousSendResult=synchronous_send_result
                            ))
                    if (post_player_command_sent
                            and not post_player_command_confirmed):
                        for window in windows:
                            yes=user.GetDlgItem(window['hwnd'],6)
                            no=user.GetDlgItem(window['hwnd'],7)
                            icon=user.GetDlgItem(window['hwnd'],1332)
                            if not (yes and no and icon):continue
                            result=user.SendMessageW(yes,0xF5,0,0)
                            command_result=user.PostMessageW(
                                window['hwnd'],0x111,6,yes
                            )
                            post_player_command_confirmed=True
                            record(dict(
                                event='post-player-command-confirmed',
                                dialog=window,control=yes,
                                result=int(result),
                                commandResult=bool(command_result)
                            ))
                            break
                    if (post_player_command_sent
                            and not post_player_snapshot_taken
                            and not post_player_command_confirmed
                            and args.post_player_command_retry_delay>0
                            and not args.post_player_command_no_confirmation
                            and post_player_command_retries<3
                            and post_player_turn_before is not None
                            and read_game_memory(game_base+0xb3d0a,1)[0]
                                ==post_player_turn_before
                            and not battle_phase_transition_active
                            and time.time()-post_player_command_sent_at
                                >=args.post_player_command_retry_delay):
                        target=find_game_root()
                        if target is not None:
                            queued=bool(user.PostMessageW(
                                target['hwnd'],0x111,
                                args.post_player_command,0
                            ))
                            post_player_command_retries+=1
                            post_player_command_sent_at=time.time()
                            record(dict(
                                event='action',
                                name='retry-post-player-command',
                                attempt=post_player_command_retries,
                                command=args.post_player_command,
                                queued=queued,target=target
                            ))
                    post_player_stable=True
                    if (args.require_post_player_turn_advance
                            and post_player_command_sent
                            and not post_player_snapshot_taken):
                        post_player_stable,_=observe_post_player_stability(
                            'post-player',post_player_turn_before,
                            post_player_rng_before
                        )
                        post_player_stable=(
                            post_player_stable
                            and (post_player_command_confirmed
                                or args.post_player_command_no_confirmation)
                        )
                    if (post_player_command_sent
                            and not post_player_snapshot_taken
                            and time.time()-post_player_command_sent_at
                                >=args.post_player_snapshot_delay
                            and post_player_stable):
                        try:
                            snapshot_prefix=(
                                f'post-player-command-{args.post_player_command}-'
                            )
                            post_player_snapshot=(
                                capture_raw_player_state(snapshot_prefix)
                                if args.raw_player_snapshot else
                                script.exports_sync.snapshot(snapshot_prefix)
                            )
                            post_player_snapshot_taken=True
                            post_player_actors=read_game_memory(
                                game_base+0xb2c50,0x73*0x24
                            )
                            actor_name=(
                                f'post-player-command-{args.post_player_command}-'
                                'actors-runtime.bin'
                            )
                            (output/actor_name).write_bytes(post_player_actors)
                            raw_regions={}
                            for suffix,address,size in (
                                ('characters',0xa1b68,0x9000),
                                ('common',0xb0770,0x2a8),
                                ('actor-records',0xb2c50,0x73*0x24),
                                ('state',0xb3d08,0x4f2),
                                ('map-view',0xb4250,0x54),
                                ('battle-globals',0xb3d08,0x930),
                            ):
                                name=(
                                    f'post-player-command-'
                                    f'{args.post_player_command}-{suffix}.bin'
                                )
                                (output/name).write_bytes(read_game_memory(
                                    game_base+address,size
                                ))
                                raw_regions[suffix]=name
                            record(dict(
                                event='post-player-command-snapshot',
                                command=args.post_player_command,
                                snapshot={
                                    **post_player_snapshot,
                                    'raw':raw_regions,
                                },
                                actor_dump=actor_name,
                                rng=list(read_game_memory(game_base+0x8ecd4,4)),
                                turn_state=list(read_game_memory(
                                    game_base+0xb3d08,0x24
                                ))
                            ))
                            probe_ordinary_pair('post-player')
                        except Exception as exc:
                            post_player_snapshot_taken=True
                            record(dict(
                                event='post-player-command-snapshot-error',
                                command=args.post_player_command,error=repr(exc)
                            ))
                    if (post_player_snapshot_taken
                            and args.post_player_followup_command is not None
                            and post_player_followup_index
                                < max(0,args.post_player_followup_count)
                            and not post_player_followup_terminal_confirmation
                            and not post_player_followup_command_sent):
                        time.sleep(max(0,args.post_player_followup_delay))
                        target=find_game_root()
                        if target is not None:
                            if args.trace_rng_calls:
                                try:
                                    traced=script.exports_sync.start_actor_access_monitor()
                                    record(dict(
                                        event='action',
                                        name='reset-rng-trace-before-followup',
                                        index=post_player_followup_index+1,
                                        result=traced
                                    ))
                                except Exception as exc:
                                    record(dict(
                                        event='rng-trace-reset-error',
                                        error=repr(exc)
                                    ))
                            command_turn_before=read_game_memory(
                                game_base+0xb3d0a,1
                            )[0]
                            command_rng_before=int.from_bytes(
                                read_game_memory(game_base+0x8ecd4,4),
                                'little'
                            )
                            toolbars=[]
                            def find_followup_toolbar(hwnd,_):
                                class_name=ctypes.create_unicode_buffer(128)
                                user.GetClassNameW(hwnd,class_name,128)
                                if class_name.value=='ToolbarWindow32':
                                    toolbars.append(int(hwnd))
                                return True
                            user.EnumChildWindows(
                                target['hwnd'],
                                callback_type(find_followup_toolbar),0
                            )
                            toolbar_click=None
                            toolbar_click_errors=[]
                            if not args.post_player_command_direct:
                                for toolbar_handle in toolbars:
                                    try:
                                        resolved=(
                                            script.exports_sync.click_toolbar_command(
                                                toolbar_handle,
                                                args.post_player_followup_command
                                            )
                                        )
                                        toolbar_click={
                                            'toolbar':toolbar_handle,
                                            'command':args.post_player_followup_command,
                                            **resolved,
                                        }
                                        break
                                    except Exception as exc:
                                        toolbar_click_errors.append({
                                            'toolbar':toolbar_handle,
                                            'error':repr(exc),
                                        })
                            queued=bool(toolbar_click)
                            if toolbar_click is None:
                                if args.post_player_command_direct:
                                    queued=bool(user.PostMessageW(
                                        target['hwnd'],0x111,
                                        args.post_player_followup_command,0
                                    ))
                                else:
                                    queued=bool(user.PostMessageW(
                                        target['hwnd'],0x111,
                                        args.post_player_followup_command,0
                                    ))
                            attempted_index=post_player_followup_index+1
                            if queued:
                                post_player_followup_index=attempted_index
                            post_player_followup_command_sent=queued
                            post_player_followup_command_sent_at=time.time()
                            post_player_followup_command_retries=0
                            post_player_followup_command_confirmed=False
                            post_player_followup_confirmation_count=0
                            post_player_followup_confirmation_deferred=False
                            post_player_followup_turn_before=(
                                command_turn_before if queued else None
                            )
                            post_player_followup_rng_before=(
                                command_rng_before if queued else None
                            )
                            post_player_stability_key=(
                                f'post-player-followup-{attempted_index}'
                                if queued else None
                            )
                            post_player_stability_signature=None
                            post_player_stability_samples=0
                            record(dict(
                                event='action',
                                name='post-player-followup-command',
                                index=attempted_index,
                                count=max(0,args.post_player_followup_count),
                                command=args.post_player_followup_command,
                                queued=queued,target=target,
                                toolbar_click=toolbar_click,
                                toolbarClickErrors=toolbar_click_errors
                            ))
                    if (post_player_followup_command_sent
                            and not post_player_followup_snapshot_taken
                            and not post_player_followup_command_confirmed
                            and args.post_player_command_retry_delay>0
                            and not args.post_player_command_no_confirmation
                            and post_player_followup_command_retries<3
                            and post_player_followup_turn_before is not None
                            and read_game_memory(game_base+0xb3d0a,1)[0]
                                ==post_player_followup_turn_before
                            and not battle_phase_transition_active
                            and time.time()-post_player_followup_command_sent_at
                                >=args.post_player_command_retry_delay):
                        target=find_game_root()
                        if target is not None:
                            queued=bool(user.PostMessageW(
                                target['hwnd'],0x111,
                                args.post_player_followup_command,0
                            ))
                            post_player_followup_command_retries+=1
                            post_player_followup_command_sent_at=time.time()
                            record(dict(
                                event='action',
                                name='retry-post-player-followup-command',
                                index=post_player_followup_index,
                                attempt=post_player_followup_command_retries,
                                command=args.post_player_followup_command,
                                queued=queued,target=target
                            ))
                    post_player_followup_stable=True
                    if (args.require_post_player_turn_advance
                            and post_player_followup_command_sent
                            and not post_player_followup_snapshot_taken):
                        post_player_followup_stable,_=(
                            observe_post_player_stability(
                                f'post-player-followup-'
                                f'{post_player_followup_index}',
                                post_player_followup_turn_before,
                                post_player_followup_rng_before
                            )
                        )
                        post_player_followup_stable=(
                            post_player_followup_stable
                            and (
                                post_player_followup_command_confirmed
                                or args.post_player_command_no_confirmation
                            )
                        )
                    if (post_player_followup_command_sent
                            and not post_player_followup_snapshot_taken
                            and time.time()-post_player_followup_command_sent_at
                                >=args.post_player_followup_snapshot_delay
                            and post_player_followup_stable):
                        try:
                            prefix=(
                                'post-player-followup-command-'
                                if post_player_followup_index==1 else
                                'post-player-followup-'
                                f'{post_player_followup_index}-command-'
                            )+f'{args.post_player_followup_command}-'
                            snapshot=(capture_raw_player_state(prefix)
                                if args.raw_player_snapshot else
                                script.exports_sync.snapshot(prefix))
                            raw_regions={}
                            for suffix,address,size in (
                                ('characters',0xa1b68,0x9000),
                                ('common',0xb0770,0x2a8),
                                ('actor-records',0xb2c50,0x73*0x24),
                                ('state',0xb3d08,0x4f2),
                                ('map-view',0xb4250,0x54),
                                ('battle-globals',0xb3d08,0x930),
                            ):
                                raw_name=f'{prefix}{suffix}.bin'
                                (output/raw_name).write_bytes(
                                    read_game_memory(
                                        game_base+address,size
                                    )
                                )
                                raw_regions[suffix]=raw_name
                            actors=read_game_memory(
                                game_base+0xb2c50,0x73*0x24
                            )
                            actor_name=f'{prefix}actors-runtime.bin'
                            (output/actor_name).write_bytes(actors)
                            active=[]
                            for actor_slot in range(0x73):
                                actor=actors[
                                    actor_slot*0x24:(actor_slot+1)*0x24
                                ]
                                hp=int.from_bytes(actor[0x10:0x14],'little')
                                if actor[0x0c]!=2 or hp<=0:continue
                                active.append({
                                    'slot':actor_slot,
                                    'unitId':int.from_bytes(
                                        actor[0:4],'little'
                                    )&0xfff,
                                    'x':actor[6],'y':actor[7],
                                    'hp':hp,
                                    'mp':int.from_bytes(
                                        actor[0x14:0x18],'little'
                                    ),
                                    'flags':actor[0x0d]
                                })
                            post_player_followup_snapshot_taken=True
                            record(dict(
                                event='post-player-followup-command-snapshot',
                                index=post_player_followup_index,
                                count=max(0,args.post_player_followup_count),
                                command=args.post_player_followup_command,
                                snapshot={**snapshot,'raw':raw_regions},
                                actor_dump=actor_name,
                                active_actors=active,
                                party_table=party_identities(),
                                rng=list(read_game_memory(game_base+0x8ecd4,4)),
                                turn_state=list(read_game_memory(
                                    game_base+0xb3d08,0x24
                                ))
                            ))
                            probe_ordinary_pair(
                                f'post-player-followup-{post_player_followup_index}'
                            )
                        except Exception as exc:
                            post_player_followup_snapshot_taken=True
                            record(dict(
                                event='post-player-followup-command-snapshot-error',
                                index=post_player_followup_index,
                                count=max(0,args.post_player_followup_count),
                                command=args.post_player_followup_command,
                                error=repr(exc)
                            ))
                        if (post_player_followup_snapshot_taken
                                and post_player_followup_index
                                    < max(0,args.post_player_followup_count)):
                            post_player_followup_command_sent=False
                            post_player_followup_command_sent_at=0
                            post_player_followup_snapshot_taken=False
                        elif (args.stop_after_post_player_followups
                              and post_player_followup_snapshot_taken
                              and post_player_followup_index
                                  >=max(0,args.post_player_followup_count)):
                            break
                    if (requested_window_size is not None
                            and new_game_player_ready
                            and not window_resized):
                        target=find_game_root()
                        if target is not None:
                            rect=wintypes.RECT()
                            user.GetWindowRect(
                                target['hwnd'],ctypes.byref(rect)
                            )
                            moved=user.MoveWindow(
                                target['hwnd'],rect.left,rect.top,
                                requested_window_size[0],
                                requested_window_size[1],True
                            )
                            window_resized=bool(moved)
                            time.sleep(.5)
                            record(dict(
                                event='new-game-window-resize',
                                requested=list(requested_window_size),
                                result=window_resized
                            ))
                    forced_actions_ready=(
                        args.force_invoke_unit_actions
                        and battle_actors_ready()
                        and not story_choice_panel_active
                        and not story_battle_text_wait_active
                        and not battle_phase_transition_active
                        and time.time()-last_eex_activity>=3
                        and time.time()-last_story_presentation_activity>=3
                        and time.time()-last_battle_action_activity>=3
                    )
                    invoke_actions_ready=(
                        new_game_player_ready or forced_actions_ready
                    )
                    action_ready_at=(
                        new_game_player_ready_at
                        if new_game_player_ready
                        else battle_surface_detected_at
                    )
                    if (not requested_unit_actions_done
                            and invoke_actions_ready
                            and time.time()-action_ready_at
                                >=args.invoke_unit_action_delay):
                        requested_unit_actions_done=True
                        actor_bytes=read_game_memory(
                            game_base+0xb2c50,0x73*0x24
                        )
                        character_bytes=read_game_memory(
                            game_base+0xa1b68,0x9000
                        )
                        scene_palette=read_game_memory(
                            game_base+0x97770,0x300
                        )
                        display_palette=read_game_memory(
                            game_base+0xb9548,0x400
                        )
                        map_width=read_game_memory(
                            game_base+0xb422c,1
                        )[0]
                        map_height=read_game_memory(
                            game_base+0xb422d,1
                        )[0]
                        terrain_table=int.from_bytes(read_game_memory(
                            game_base+0xaeb38+12,4
                        ),'little')
                        terrain_bytes=read_game_memory(
                            terrain_table+0x640,map_width*map_height
                        )
                        (output/'snapshot-actor-records.bin').write_bytes(
                            actor_bytes
                        )
                        (output/'snapshot-characters.bin').write_bytes(
                            character_bytes
                        )
                        (output/'scene-palette.bin').write_bytes(
                            scene_palette
                        )
                        (output/'display-palette.bin').write_bytes(
                            display_palette
                        )
                        (output/'snapshot-terrain.bin').write_bytes(
                            terrain_bytes
                        )
                        (output/'terrain-meta.json').write_text(
                            json.dumps({
                                'width':map_width,
                                'height':map_height,
                                'tableAddress':hex(terrain_table),
                                'offset':0x640
                            },indent=2)+'\n',
                            encoding='utf-8'
                        )
                        record(dict(
                            event='invoke-unit-actions-boundary',
                            actorTableBytes=len(actor_bytes),
                            characterTableBytes=len(character_bytes),
                            terrainBytes=len(terrain_bytes),
                            eexIdle=time.time()-last_eex_activity,
                            storyIdle=time.time()-last_story_presentation_activity,
                            battleIdle=time.time()-last_battle_action_activity
                        ))
                        for unit_id,action_value,direction in requested_unit_actions:
                            try:
                                record(dict(
                                    event='invoke-unit-action-start',
                                    unitId=unit_id,action=action_value,
                                    direction=direction
                                ))
                                invoked=script.exports_sync.invoke_unit_action_with_direction(
                                    unit_id,action_value,1,1,direction,
                                    bool(args.force_invoke_unit_actions)
                                )
                                record(dict(
                                    event='invoke-unit-action-return',
                                    unitId=unit_id,action=action_value,
                                    direction=direction,
                                    result=invoked
                                ))
                            except Exception as exc:
                                record(dict(
                                    event='invoke-unit-action-error',
                                    unitId=unit_id,action=action_value,
                                    direction=direction,
                                    error=repr(exc)
                                ))
                            time.sleep(2.2)
                    if (args.select_player_slot is not None
                            and new_game_player_final_snapshot_taken
                            and not new_game_player_selection_done
                            and new_game_action_loop_active
                            and time.time()-new_game_selection_gate_wait_at>=15
                            and time.time()-new_game_player_ready_at
                                >=max(5,args.select_player_delay+2)):
                        current_actor_table=read_game_memory(
                            game_base+0xb2c50,0x73*0x24
                        )
                        actor_table_matches=(
                            select_actor_table_oracle is not None
                            and actor_player_rows_match(
                                current_actor_table,
                                select_actor_table_oracle
                            )
                        )
                        differing_actor_slots=[]
                        if select_actor_table_oracle is not None:
                            for slot in range(0x73):
                                start=slot*0x24
                                if (current_actor_table[start:start+0x24]
                                        !=select_actor_table_oracle[
                                            start:start+0x24
                                        ]):
                                    differing_actor_slots.append(slot)
                        input_surface_ready=battle_input_surface_ready()
                        conditions={
                            'eexIdle': time.time()-last_eex_activity>=min(
                                args.select_player_idle_delay,5
                            ),
                            'inputSurfaceReady': input_surface_ready,
                            'choiceInactive': not story_choice_panel_active,
                            'battleTextInactive': not (
                                story_battle_text_wait_active
                                and native_battle_text_rendered
                            ),
                            'transitionInactive': not battle_phase_transition_active,
                            'storyIdle': time.time()-last_story_presentation_activity>=args.select_player_idle_delay,
                            'battleActionIdle': time.time()-last_battle_action_activity>=args.select_player_idle_delay,
                            'actorTableMatchesOracle': actor_table_matches
                        }
                        record(dict(
                            event='new-game-selection-gate-wait',
                            conditions=conditions,
                            lastBattleTextGeneration=story_battle_text_wait_generation,
                            lastBattleTextClickGeneration=last_battle_text_click_generation,
                            transitionTurn=last_battle_phase_turn,
                            transitionEnemy=last_battle_phase_enemy,
                            actorTable=current_actor_table.hex(),
                            differingActorSlots=differing_actor_slots,
                            selectedActor={
                                'unitId':int.from_bytes(
                                    current_actor_table[
                                        args.select_player_slot*0x24:
                                        args.select_player_slot*0x24+4
                                    ],'little'
                                )&0xfff,
                                'x':current_actor_table[
                                    args.select_player_slot*0x24+6
                                ],
                                'y':current_actor_table[
                                    args.select_player_slot*0x24+7
                                ],
                                'status':current_actor_table[
                                    args.select_player_slot*0x24+0x0c
                                ]
                            }
                        ))
                        new_game_selection_gate_wait_at=time.time()
                    if (args.select_player_slot is not None
                            and new_game_player_final_snapshot_taken
                            and time.time()-new_game_player_ready_at
                                >=args.select_player_delay
                            and time.time()-last_eex_activity>=min(
                                args.select_player_idle_delay,5
                            )
                            and battle_input_surface_ready()
                            and not story_choice_panel_active
                            and not (
                                story_battle_text_wait_active
                                and native_battle_text_rendered
                            )
                            and not battle_phase_transition_active
                            and time.time()-last_story_presentation_activity>=args.select_player_idle_delay
                            and time.time()-last_battle_action_activity>=args.select_player_idle_delay
                            and (select_actor_table_oracle is None or
                                 actor_player_rows_match(
                                     read_game_memory(
                                         game_base+0xb2c50,0x73*0x24
                                     ),
                                     select_actor_table_oracle
                                 ))
                            and not new_game_player_selection_done):
                        try:
                            target=find_game_root()
                            try:
                                input_state=script.exports_sync.input_window_state()
                            except Exception as input_exc:
                                input_state={'unavailable':repr(input_exc)}
                            input_window_hwnd=int(input_state['hwnd'],16)
                            if not input_window_hwnd:
                                raise RuntimeError('native input window is zero')
                            input_hwnd=wintypes.HWND(input_window_hwnd)
                            point=actor_client_point(args.select_player_slot)
                            hover_capture={}
                            if args.campaign_player_ready:
                                actor_packed=(
                                    (point['clientY']<<16)
                                    |(point['clientX']&0xffff)
                                )
                                script.exports_sync.prime_choice_input(
                                    point['clientX'],point['clientY'],0
                                )
                                time.sleep(.6)
                                capture_window(
                                    target['hwnd'],args.window_capture
                                ).save(output/'native-campaign-hover-unit.png')
                                hover_capture['unit']={
                                    'point':point,
                                    'capture':'native-campaign-hover-unit.png'
                                }
                                empty_y=point['y']+1
                                if empty_y<40:
                                    empty_view=read_game_memory(
                                        game_base+0xb4250+4,8
                                    )
                                    camera_x=int.from_bytes(
                                        empty_view[0:4],'little',signed=True
                                    )
                                    camera_y=int.from_bytes(
                                        empty_view[4:8],'little',signed=True
                                    )
                                    empty_point={
                                        'x':point['x'],'y':empty_y,
                                        'clientX':point['x']*0x30-camera_x+0x18,
                                        'clientY':0x38+empty_y*0x30-camera_y+0x18
                                    }
                                    empty_packed=(
                                        (empty_point['clientY']<<16)
                                        |(empty_point['clientX']&0xffff)
                                    )
                                    script.exports_sync.prime_choice_input(
                                        empty_point['clientX'],
                                        empty_point['clientY'],0
                                    )
                                    time.sleep(.6)
                                    capture_window(
                                        target['hwnd'],args.window_capture
                                    ).save(output/'native-campaign-hover-empty.png')
                                    hover_capture['empty']={
                                        'point':empty_point,
                                        'capture':'native-campaign-hover-empty.png'
                                    }
                                script.exports_sync.prime_choice_input(
                                    point['clientX'],point['clientY'],0
                                )
                            packed=(point['clientY']<<16)|(point['clientX']&0xffff)
                            pre_action_menu=action_menu_window_state()
                            if pre_action_menu['visible']:
                                raise RuntimeError(
                                    'resource-279 action menu already visible '
                                    'before fresh-game selection'
                                )
                            story_wait_active=(
                                story_battle_text_wait_active
                                and native_battle_text_rendered
                            )
                            if story_wait_active:
                                raise RuntimeError(
                                    'native story wait became active before '
                                    'fresh-game selection'
                                )
                            record(dict(
                                event='new-game-selection-gate',
                                actionMenu=pre_action_menu,
                                storyWaitActive=story_wait_active,
                                actorTable=read_game_memory(
                                    game_base+0xb2c50,0x73*0x24
                                ).hex(),
                                actorTableMatchesOracle=(
                                    select_actor_table_oracle is not None
                                    and actor_player_rows_match(
                                        read_game_memory(
                                            game_base+0xb2c50,0x73*0x24
                                        ),
                                        select_actor_table_oracle
                                    )
                                )
                            ))
                            script.exports_sync.reset_action_path_trace()
                            click_attempts=0
                            input_click=None
                            for _ in range(max(1,args.select_player_click_count)):
                                new_game_action_path_observed=False
                                input_click=pulse_native_left_button(
                                    point['clientX'],point['clientY']
                                )
                                click_attempts+=1
                                time.sleep(1.25)
                                if new_game_action_path_observed:break
                            time.sleep(1.5)
                            selected_capture=capture_window(
                                target['hwnd'],args.window_capture or 'print'
                            )
                            selected_capture.save(output/'native-player-selected.png')
                            selected_snapshot=script.exports_sync.snapshot(
                                'new-game-player-selected-'
                            )
                            new_game_player_selection_done=True
                            record(dict(
                                event='new-game-player-selected',
                                slot=args.select_player_slot,point=point,
                                hoverCapture=hover_capture,
                                inputWindow=input_window_hwnd,
                                clickAttempts=click_attempts,
                                inputClick=input_click,
                                actionPathObserved=new_game_action_path_observed,
                                capture='native-player-selected.png',
                                captureBackend=args.window_capture or 'print',
                                snapshot=selected_snapshot,
                                actor_table=read_game_memory(
                                    game_base+0xb2c50,0x73*0x24
                                ).hex()
                            ))
                        except Exception as exc:
                            record(dict(
                                event='new-game-player-selection-error',
                                slot=args.select_player_slot,error=repr(exc)
                            ))
                    # The native battle-ready RVA is not reached in every
                    # startup path. A visible HexMapName plus toolbar is a
                    # stronger UI-level battle surface signal for toolbar
                    # probing, without enabling memory snapshots.
                    if ((args.probe_toolbar or args.move_test or args.save_test or args.save_command or args.direct_commands or args.capture_action_menu or args.capture_unit_info_tabs or args.capture_unit_info_pages or args.capture_new_game_runtime or args.capture_target_resource_banks or args.invoke_target_resource_panel or args.capture_unit_action_frames or args.invoke_unit_actions or args.advance_story_until_player or args.campaign_player_ready or args.select_player_slot is not None) and not battle_surface_detected and
                        (args.load_slot is None or battle_loaded_for_capture) and
                        any(c['kind']=='ToolbarWindow32' for c in controls) and
                        any(c['kind']=='HexMapName' for c in controls)):
                        battle_surface_detected=True
                        battle_surface_detected_at=time.time()
                        battle_ready=True
                        if args.capture_action_menu:
                            action_menu_delay_until=time.time()+10
                        controls_snapshot=[]
                        for c in controls:
                            if c['kind']!='ToolbarWindow32': continue
                            rec=dict(c,button_count=None,commands=[])
                            # TB_BUTTONCOUNT/TB_GETBUTTON can cross into the
                            # legacy COMCTL32 subclass and corrupt its state.
                            # Only request them for workflows that explicitly
                            # need toolbar geometry or control enumeration.
                            if args.probe_toolbar or args.save_test:
                                try:
                                    user.SendMessageW.argtypes=[wintypes.HWND,wintypes.UINT,wintypes.WPARAM,wintypes.LPARAM]
                                    n=int(user.SendMessageW(c['hwnd'],0x418,0,0));rec['button_count']=n
                                    for bi in range(n):
                                        buf=ctypes.create_string_buffer(32)
                                        if user.SendMessageW(c['hwnd'],0x417,bi,ctypes.addressof(buf)):
                                            rec['commands'].append(int.from_bytes(buf.raw[4:8],'little'))
                                except Exception as ex:
                                    rec['toolbar_error']=str(ex)
                            controls_snapshot.append(rec)
                        record(dict(event='battle-surface-detected',window=window,toolbar=controls_snapshot))
                        if ((args.capture_unit_info_tabs
                                or args.capture_unit_info_pages)
                                and not unit_info_states_scheduled):
                            unit_info_states_scheduled=True
                            def capture_unit_info_tabs_later(
                                window=window
                            ):
                                time.sleep(10)
                                capture_unit_info_tabs(window)
                            threading.Thread(
                                target=capture_unit_info_tabs_later,
                                daemon=True
                            ).start()
                        if (args.invoke_target_resource_panel
                                or args.invoke_unit_information_row is not None):
                            target_resource_panel_due=time.time()+2
                        if (args.capture_target_resource_banks
                                and not target_resource_banks_captured):
                            try:
                                banks=script.exports_sync.capture_resource_bank_state()
                                captured_banks={}
                                for name,row in banks.items():
                                    capacity=int(row['capacity'])
                                    size=min(max(capacity,0x20000),0x100000)
                                    address=int(row['base'],16)
                                    payload=bytes(read_game_memory(address,size))
                                    Path(output/f'resource-bank-{name}.bin').write_bytes(payload)
                                    captured_banks[name]=dict(
                                        row,size=size,sha256=__import__('hashlib').sha256(payload).hexdigest()
                                    )
                                record(dict(
                                    event='target-resource-banks-captured',
                                    banks=captured_banks
                                ))
                                target_resource_banks_captured=True
                            except Exception as exc:
                                record(dict(
                                    event='target-resource-bank-capture-error',
                                    error=repr(exc)
                                ))
                        if args.capture_action_menu and not action_menu_scheduled:
                            action_menu_scheduled=True
                            def capture_action_menu_later(window=window):
                                nonlocal action_menu_tested
                                if (isolated is not None and not user.SetThreadDesktop(
                                        isolated['desktop'])):
                                    record(dict(
                                        event='action-menu-error',
                                        stage='set-thread-desktop',
                                        error='SetThreadDesktop failed'
                                    ))
                                    return
                                time.sleep(2)
                                seeded_point=None
                                if args.seed_active_player:
                                    try:
                                        seeded_point=seed_active_player()
                                    except Exception as exc:
                                        record(dict(event='action-menu-error',
                                                    stage='seed-active-player',
                                                    error=repr(exc)))
                                        return
                                point=(seeded_point if seeded_point is not None
                                       else active_player_client_point())
                                for poll in range(300):
                                    if point['status']==2 and point['hp']>0:break
                                    if poll%10==9:
                                        user.ShowWindow(window['hwnd'],5)
                                        user.SetForegroundWindow(window['hwnd'])
                                        for key in (0x0d,0x20):
                                            user.keybd_event(key,0,0,0)
                                            user.keybd_event(key,0,2,0)
                                        point_value=(400<<16)|400
                                        user.PostMessageW(window['hwnd'],0x201,1,point_value)
                                        user.PostMessageW(window['hwnd'],0x202,0,point_value)
                                    time.sleep(.1)
                                    point=(seeded_point if seeded_point is not None
                                           else active_player_client_point())
                                def capture_stage(name):
                                    try:
                                        image=capture_window(
                                            window['hwnd'],args.window_capture
                                        )
                                        image.save(output/f'native-action-menu-{name}.png')
                                        record(dict(
                                            event='action-menu-stage-capture',
                                            stage=name,size=list(image.size)
                                        ))
                                    except Exception as exc:
                                        record(dict(
                                            event='action-menu-stage-capture-error',
                                            stage=name,error=repr(exc)
                                        ))
                                wait_started=time.time()
                                while time.time()-wait_started<45:
                                    command=read_game_memory(
                                        game_base+0xb3d09,1
                                    )[0]
                                    if command==0:break
                                    if command==6:
                                        if (args.force_native_input_window
                                                and input_cursor_address):
                                            write_game_memory(
                                                input_cursor_address,
                                                (480).to_bytes(
                                                    4,'little',signed=True
                                                )+(540).to_bytes(
                                                    4,'little',signed=True
                                                )
                                            )
                                        point_value=(540<<16)|480
                                        user.PostMessageW(
                                            window['hwnd'],0x201,1,point_value
                                        )
                                        user.PostMessageW(
                                            window['hwnd'],0x202,0,point_value
                                        )
                                        user.SendMessageW(
                                            window['hwnd'],0x200,0,point_value
                                        )
                                        user.SendMessageW(
                                            window['hwnd'],0x201,1,point_value
                                        )
                                        user.SendMessageW(
                                            window['hwnd'],0x202,0,point_value
                                        )
                                    time.sleep(1)
                                record(dict(
                                    event='action-menu-command-wait',
                                    command=read_game_memory(
                                        game_base+0xb3d09,1
                                    )[0],
                                    elapsed=time.time()-wait_started
                                ))
                                if point['status']==2 and point['hp']>0:
                                    bring_to_front(window['hwnd'])
                                    screen_point=wintypes.POINT(
                                        point['clientX'],point['clientY']
                                    )
                                    user.ClientToScreen(
                                        window['hwnd'],ctypes.byref(screen_point)
                                    )
                                    user.SetCursorPos(
                                        screen_point.x,screen_point.y
                                    )
                                    hit_window=window['hwnd']
                                    hit_class=ctypes.create_unicode_buffer(128)
                                    user.GetClassNameW(hit_window,hit_class,128)
                                    hit_lparam=(
                                        (point['clientY']&0xffff)<<16
                                    )|(point['clientX']&0xffff)
                                    record(dict(
                                        event='action-menu-input-target',
                                        hwnd=int(hit_window),
                                        class_name=hit_class.value,
                                        client=[
                                            point['clientX'],point['clientY']
                                        ],
                                        source='known-game-window'
                                    ))
                                    if args.force_native_input_window and input_cursor_address:
                                        try:
                                            write_game_memory(
                                                input_cursor_address,
                                                int(point['clientX']).to_bytes(
                                                    4,'little',signed=True
                                                )+int(point['clientY']).to_bytes(
                                                    4,'little',signed=True
                                                )
                                            )
                                            record(dict(
                                                event='action-menu-input-cursor',
                                                address=hex(input_cursor_address),
                                                client=[
                                                    point['clientX'],
                                                    point['clientY']
                                                ]
                                            ))
                                        except Exception as exc:
                                            record(dict(
                                                event='action-menu-input-cursor-error',
                                                error=repr(exc)
                                            ))
                                    time.sleep(.3)
                                    capture_stage('before-click')
                                    user.PostMessageW(
                                        hit_window,0x201,1,hit_lparam
                                    )
                                    time.sleep(.08)
                                    user.PostMessageW(
                                        hit_window,0x202,0,hit_lparam
                                    )
                                    user.SendMessageW(
                                        hit_window,0x200,0,hit_lparam
                                    )
                                    user.SendMessageW(
                                        hit_window,0x201,1,hit_lparam
                                    )
                                    user.SendMessageW(
                                        hit_window,0x202,0,hit_lparam
                                    )
                                    time.sleep(.3)
                                    capture_stage('after-source-click')
                                    record(dict(
                                        event='action-menu-source-state',
                                        command=read_game_memory(
                                            game_base+0xb3d09,1
                                        )[0],
                                        actor=read_game_memory(
                                            game_base+0xb2c50
                                            +point['slot']*0x24,0x24
                                        ).hex(),
                                        input_state=read_game_memory(
                                            game_base+0x97fb0,0x40
                                        ).hex()
                                    ))
                                    time.sleep(2)
                                    destination_client=[
                                        point['clientX'],point['clientY']
                                    ]
                                    destination_screen=wintypes.POINT(
                                        *destination_client
                                    )
                                    user.ClientToScreen(
                                        window['hwnd'],
                                        ctypes.byref(destination_screen)
                                    )
                                    destination_window=window['hwnd']
                                    destination_lparam=(
                                        (destination_client[1]&0xffff)<<16
                                    )|(destination_client[0]&0xffff)
                                    user.SetCursorPos(
                                        destination_screen.x,
                                        destination_screen.y
                                    )
                                    if args.force_native_input_window and input_cursor_address:
                                        try:
                                            write_game_memory(
                                                input_cursor_address,
                                                int(destination_client[0]).to_bytes(
                                                    4,'little',signed=True
                                                )+int(destination_client[1]).to_bytes(
                                                    4,'little',signed=True
                                                )
                                            )
                                        except Exception:
                                            pass
                                    time.sleep(.2)
                                    user.PostMessageW(
                                        destination_window,0x201,1,
                                        destination_lparam
                                    )
                                    time.sleep(.08)
                                    user.PostMessageW(
                                        destination_window,0x202,0,
                                        destination_lparam
                                    )
                                    user.SendMessageW(
                                        destination_window,0x200,0,
                                        destination_lparam
                                    )
                                    user.SendMessageW(
                                        destination_window,0x201,1,
                                        destination_lparam
                                    )
                                    user.SendMessageW(
                                        destination_window,0x202,0,
                                        destination_lparam
                                    )
                                    record(dict(
                                        event='action-menu-move-click',
                                        source_client=[
                                            point['clientX'],point['clientY']
                                        ],
                                        destination_client=destination_client,
                                        destination_hwnd=int(
                                            destination_window
                                        ),
                                        source='known-game-window'
                                    ))
                                    capture_stage('after-destination-click')
                                    menu_windows=[]
                                    def collect_menu_window(hwnd,_):
                                        owner=wintypes.DWORD()
                                        user.GetWindowThreadProcessId(
                                            hwnd,ctypes.byref(owner)
                                        )
                                        if owner.value!=pid or not user.IsWindowVisible(hwnd):
                                            return True
                                        title=ctypes.create_unicode_buffer(256)
                                        cls=ctypes.create_unicode_buffer(128)
                                        rect=wintypes.RECT()
                                        user.GetWindowTextW(hwnd,title,256)
                                        user.GetClassNameW(hwnd,cls,128)
                                        user.GetWindowRect(hwnd,ctypes.byref(rect))
                                        menu_windows.append({
                                            'hwnd':int(hwnd),'title':title.value,
                                            'class_name':cls.value,
                                            'rect':[rect.left,rect.top,
                                                    rect.right,rect.bottom]
                                        })
                                        return True
                                    user.EnumWindows(
                                        callback_type(collect_menu_window),0
                                    )
                                    record(dict(
                                        event='action-menu-windows',
                                        windows=menu_windows
                                    ))
                                    for index,dialog in enumerate(menu_windows):
                                        if dialog['hwnd']==window['hwnd']:
                                            continue
                                        try:
                                            dialog_image=capture_window(
                                                dialog['hwnd'],args.window_capture
                                            )
                                            dialog_image.save(
                                                output/f'native-action-menu-dialog-{index}.png'
                                            )
                                            dialog['capture']=[
                                                *dialog_image.size,
                                                dialog_image.getextrema()
                                            ]
                                        except Exception as exc:
                                            dialog['capture_error']=repr(exc)
                                    if args.capture_action_menu_button_states:
                                        action_state_captures=[]
                                        for dialog in menu_windows:
                                            action_controls=[]
                                            def collect_action_control(hwnd,_):
                                                class_name=ctypes.create_unicode_buffer(64)
                                                rect=wintypes.RECT()
                                                user.GetClassNameW(hwnd,class_name,64)
                                                user.GetWindowRect(hwnd,ctypes.byref(rect))
                                                action_controls.append({
                                                    'hwnd':int(hwnd),
                                                    'id':int(user.GetDlgCtrlID(hwnd)),
                                                    'kind':class_name.value,
                                                    'visible':bool(user.IsWindowVisible(hwnd)),
                                                    'rect':[rect.left,rect.top,rect.right,rect.bottom]
                                                })
                                                return True
                                            user.EnumChildWindows(
                                                dialog['hwnd'],
                                                callback_type(collect_action_control),0
                                            )
                                            if not any(
                                                control['id']==1287
                                                for control in action_controls
                                            ):
                                                continue
                                            for control in action_controls:
                                                if (control['kind']!='Button'
                                                        or not control['visible']):
                                                    continue
                                                button_hwnd=control['hwnd']
                                                normal=output/(
                                                    'native-action-menu-button-'
                                                    f"{control['id']}-normal.png"
                                                )
                                                hover=output/(
                                                    'native-action-menu-button-'
                                                    f"{control['id']}-hover.png"
                                                )
                                                pressed=output/(
                                                    'native-action-menu-button-'
                                                    f"{control['id']}-pressed.png"
                                                )
                                                capture_window(
                                                    dialog['hwnd'],
                                                    args.window_capture
                                                ).save(normal)
                                                left,top,right,bottom=control['rect']
                                                user.SetCursorPos(
                                                    (left+right)//2,
                                                    (top+bottom)//2
                                                )
                                                time.sleep(.15)
                                                capture_window(
                                                    dialog['hwnd'],
                                                    args.window_capture
                                                ).save(hover)
                                                user.SendMessageW(
                                                    button_hwnd,0x00F3,1,0
                                                )
                                                time.sleep(.15)
                                                capture_window(
                                                    dialog['hwnd'],
                                                    args.window_capture
                                                ).save(pressed)
                                                user.SendMessageW(
                                                    button_hwnd,0x00F3,0,0
                                                )
                                                action_state_captures.append({
                                                    'id':control['id'],
                                                    'hwnd':button_hwnd,
                                                    'rect':control['rect'],
                                                    'normal':normal.name,
                                                    'hover':hover.name,
                                                    'pressed':pressed.name
                                                })
                                            break
                                        record(dict(
                                            event='action-menu-button-states',
                                            captures=action_state_captures
                                        ))
                                    menu_dialog=None
                                    for retry in range(60):
                                        time.sleep(1)
                                        if (args.force_native_input_window
                                                and input_cursor_address):
                                            write_game_memory(
                                                input_cursor_address,
                                                int(point['clientX']).to_bytes(
                                                    4,'little',signed=True
                                                )+int(point['clientY']).to_bytes(
                                                    4,'little',signed=True
                                                )
                                            )
                                        retry_point=(
                                            (point['clientY']&0xffff)<<16
                                        )|(point['clientX']&0xffff)
                                        user.PostMessageW(
                                            window['hwnd'],0x201,1,retry_point
                                        )
                                        user.PostMessageW(
                                            window['hwnd'],0x202,0,retry_point
                                        )
                                        user.SendMessageW(
                                            window['hwnd'],0x200,0,retry_point
                                        )
                                        user.SendMessageW(
                                            window['hwnd'],0x201,1,retry_point
                                        )
                                        user.SendMessageW(
                                            window['hwnd'],0x202,0,retry_point
                                        )
                                        retry_windows=[]
                                        def collect_retry_window(hwnd,_):
                                            owner=wintypes.DWORD()
                                            user.GetWindowThreadProcessId(
                                                hwnd,ctypes.byref(owner)
                                            )
                                            if (owner.value!=pid
                                                    or not user.IsWindowVisible(hwnd)):
                                                return True
                                            title=ctypes.create_unicode_buffer(256)
                                            cls=ctypes.create_unicode_buffer(128)
                                            rect=wintypes.RECT()
                                            user.GetWindowTextW(hwnd,title,256)
                                            user.GetClassNameW(hwnd,cls,128)
                                            user.GetWindowRect(
                                                hwnd,ctypes.byref(rect)
                                            )
                                            retry_windows.append({
                                                'hwnd':int(hwnd),
                                                'title':title.value,
                                                'class_name':cls.value,
                                                'rect':[rect.left,rect.top,
                                                        rect.right,rect.bottom]
                                            })
                                            return True
                                        user.EnumWindows(
                                            callback_type(collect_retry_window),0
                                        )
                                        extras=[
                                            candidate for candidate in retry_windows
                                            if candidate['hwnd']!=window['hwnd']
                                            and candidate['class_name']
                                                not in ('SmallMap',
                                                        'UAC_InputIndicatorOverlayWnd',
                                                        'UAC Input Indicator')
                                        ]
                                        if retry%5==0 or extras:
                                            record(dict(
                                                event='action-menu-retry',
                                                attempt=retry,
                                                command=read_game_memory(
                                                    game_base+0xb3d09,1
                                                )[0],
                                                windows=retry_windows
                                            ))
                                        if extras:
                                            menu_dialog=extras[0]
                                            try:
                                                dialog_image=capture_window(
                                                    menu_dialog['hwnd'],
                                                    args.window_capture
                                                )
                                                dialog_image.save(
                                                    output/'native-action-menu-opened.png'
                                                )
                                                menu_dialog['capture']=[
                                                    *dialog_image.size,
                                                    dialog_image.getextrema()
                                                ]
                                            except Exception as exc:
                                                menu_dialog['capture_error']=repr(exc)
                                            record(dict(
                                                event='action-menu-opened',
                                                attempt=retry,
                                                window=menu_dialog
                                            ))
                                            if args.action_menu_command is not None:
                                                command_controls=[]
                                                def collect_command_control(hwnd,_):
                                                    if user.GetDlgCtrlID(hwnd)==args.action_menu_command:
                                                        command_controls.append(int(hwnd))
                                                        return False
                                                    return True
                                                user.EnumChildWindows(
                                                    menu_dialog['hwnd'],
                                                    callback_type(
                                                        collect_command_control
                                                    ),0
                                                )
                                                if not command_controls:
                                                    record(dict(
                                                        event='action-menu-command-error',
                                                        command=args.action_menu_command,
                                                        error='control id not found'
                                                    ))
                                                else:
                                                    command_hwnd=command_controls[0]
                                                    queued=user.PostMessageW(
                                                        command_hwnd,0xF5,0,0
                                                    )
                                                    record(dict(
                                                        event='action-menu-command',
                                                        command=args.action_menu_command,
                                                        control=command_hwnd,
                                                        queued=bool(queued)
                                                    ))
                                                    if args.capture_native_range_surface:
                                                        script.post({
                                                            'type':'arm-native-attack-range'
                                                        })
                                                        time.sleep(1)
                                                        script.post({
                                                            'type':'capture-native-attack-range'
                                                        })
                                                    time.sleep(3)
                                                    try:
                                                        actor_snapshot=(
                                                            script.exports_sync.snapshot(
                                                                f'action-menu-command-{args.action_menu_command}-'
                                                            )
                                                        )
                                                        record(dict(
                                                            event='action-menu-command-snapshot',
                                                            command=args.action_menu_command,
                                                            result=actor_snapshot,
                                                            command_state=read_game_memory(
                                                                game_base+0xb3d09,1
                                                            )[0],
                                                            actor0=read_game_memory(
                                                                game_base+0xb2c50,0x24
                                                            ).hex(),
                                                            rng_state=int.from_bytes(
                                                                read_game_memory(
                                                                    game_base+0x8ecd4,4
                                                                ),'little'
                                                            )
                                                        ))
                                                    except Exception as exc:
                                                        record(dict(
                                                            event='action-menu-command-snapshot-error',
                                                            command=args.action_menu_command,
                                                            error=repr(exc)
                                                        ))
                                                    command_dialogs=[]
                                                    def collect_command_dialog(
                                                        hwnd,_
                                                    ):
                                                        if int(hwnd)==int(
                                                            menu_dialog['hwnd']
                                                        ):
                                                            return True
                                                        name=ctypes.create_unicode_buffer(64)
                                                        user.GetClassNameW(
                                                            hwnd,name,64
                                                        )
                                                        if name.value!='#32770':
                                                            return True
                                                        rect=wintypes.RECT()
                                                        user.GetWindowRect(
                                                            hwnd,
                                                            ctypes.byref(rect)
                                                        )
                                                        item={
                                                            'hwnd':int(hwnd),
                                                            'class_name':name.value,
                                                            'rect':[
                                                                rect.left,
                                                                rect.top,
                                                                rect.right,
                                                                rect.bottom
                                                            ],
                                                            'controls':[]
                                                        }
                                                        def collect_child(
                                                            child,_
                                                        ):
                                                            class_name=(
                                                                ctypes.create_unicode_buffer(64)
                                                            )
                                                            child_rect=wintypes.RECT()
                                                            user.GetClassNameW(
                                                                child,
                                                                class_name,64
                                                            )
                                                            user.GetWindowRect(
                                                                child,
                                                                ctypes.byref(
                                                                    child_rect
                                                                )
                                                            )
                                                            child_id=user.GetDlgCtrlID(
                                                                child
                                                            )
                                                            if class_name.value=='SysListView32':
                                                                child_client=(
                                                                    wintypes.RECT()
                                                                )
                                                                user.GetClientRect(
                                                                    child,
                                                                    ctypes.byref(
                                                                        child_client
                                                                    )
                                                                )
                                                                item_count=int(
                                                                    user.SendMessageW(
                                                                        child,
                                                                        0x1004,0,0
                                                                    )
                                                                )
                                                                item_spacing=int(
                                                                    user.SendMessageW(
                                                                        child,
                                                                        0x1033,0,0
                                                                    )
                                                                )
                                                                selected_item=int(
                                                                    user.SendMessageW(
                                                                        child,
                                                                        0x100c,
                                                                        0xffffffff,
                                                                        0x2
                                                                    )
                                                                )
                                                                focused_item=int(
                                                                    user.SendMessageW(
                                                                        child,
                                                                        0x100c,
                                                                        0xffffffff,
                                                                        0x1
                                                                    )
                                                                )
                                                                if selected_item==0xffffffff:
                                                                    selected_item=-1
                                                                if focused_item==0xffffffff:
                                                                    focused_item=-1
                                                                item_states=[
                                                                    int(user.SendMessageW(
                                                                        child,
                                                                        0x102c,
                                                                        index,
                                                                        0xffffffff
                                                                    ))
                                                                    for index in range(
                                                                        min(item_count,32)
                                                                    )
                                                                ]
                                                                column_widths=[
                                                                    int(user.SendMessageW(
                                                                        child,
                                                                        0x101d,index,0
                                                                    ))
                                                                    for index in range(3)
                                                                ]
                                                                extended_style=int(
                                                                    user.SendMessageW(
                                                                        child,
                                                                        0x1037,0,0
                                                                    )
                                                                )
                                                                header_hwnd=int(
                                                                    user.SendMessageW(
                                                                        child,
                                                                        0x101f,0,0
                                                                    )
                                                                )
                                                                header_rect=(
                                                                    wintypes.RECT()
                                                                )
                                                                if header_hwnd:
                                                                    user.GetWindowRect(
                                                                        header_hwnd,
                                                                        ctypes.byref(
                                                                            header_rect
                                                                        )
                                                                    )
                                                            else:
                                                                child_client=None
                                                                item_count=None
                                                                item_spacing=None
                                                                selected_item=None
                                                                focused_item=None
                                                                item_states=None
                                                                column_widths=None
                                                                extended_style=None
                                                                header_hwnd=None
                                                                header_rect=None
                                                            item['controls'].append({
                                                                'id':child_id,
                                                                'class_name':class_name.value,
                                                                'rect':[
                                                                    child_rect.left,
                                                                    child_rect.top,
                                                                    child_rect.right,
                                                                    child_rect.bottom
                                                                ],
                                                                'clientRect':(
                                                                    [
                                                                        child_client.left,
                                                                        child_client.top,
                                                                        child_client.right,
                                                                        child_client.bottom
                                                                    ]
                                                                    if child_client is not None
                                                                    else None
                                                                ),
                                                                'itemCount':item_count,
                                                                'itemSpacing':item_spacing,
                                                                    'selectedItem':selected_item,
                                                                    'focusedItem':focused_item,
                                                                    'itemStates':item_states,
                                                                'columnWidths':column_widths,
                                                                'extendedStyle':extended_style,
                                                                'headerRect':(
                                                                    [
                                                                        header_rect.left,
                                                                        header_rect.top,
                                                                        header_rect.right,
                                                                        header_rect.bottom
                                                                    ]
                                                                    if header_rect is not None
                                                                    else None
                                                                )
                                                            })
                                                            return True
                                                        user.EnumChildWindows(
                                                            hwnd,
                                                            callback_type(
                                                                collect_child
                                                            ),0
                                                        )
                                                        command_dialogs.append(item)
                                                        return True
                                                    user.EnumWindows(
                                                        callback_type(
                                                            collect_command_dialog
                                                        ),0
                                                    )
                                                    for index,dialog in enumerate(
                                                        command_dialogs
                                                    ):
                                                        capture_errors=[]
                                                        for method in dict.fromkeys((
                                                            args.window_capture,
                                                            'bitblt','print'
                                                        )):
                                                            try:
                                                                image=capture_window(
                                                                    dialog['hwnd'],
                                                                    method
                                                                )
                                                                image.save(
                                                                    output/f'native-action-menu-command-{args.action_menu_command}-dialog-{index}-{method}.png'
                                                                )
                                                                dialog['capture']=[
                                                                    *image.size,
                                                                    image.getextrema()
                                                                ]
                                                                dialog['capture_method']=method
                                                                break
                                                            except Exception as exc:
                                                                capture_errors.append({
                                                                    'method':method,
                                                                    'error':repr(exc)
                                                                })
                                                        if 'capture_method' not in dialog:
                                                            dialog['capture_errors']=capture_errors
                                                    record(dict(
                                                        event='action-menu-command-dialogs',
                                                        command=args.action_menu_command,
                                                        dialogs=command_dialogs
                                                    ))
                                                    tile_address=(
                                                        game_base+0xb6168
                                                    )
                                                    tile=read_game_memory(
                                                        tile_address,0x38
                                                    )
                                                    dib_address=int.from_bytes(
                                                        tile[0:4],'little'
                                                    )
                                                    pixel_address=int.from_bytes(
                                                        tile[4:8],'little'
                                                    )
                                                    tile_record={
                                                        'event':'native-strategy-background-tile',
                                                        'tileAddress':hex(tile_address),
                                                        'dibAddress':hex(dib_address),
                                                        'pixelAddress':hex(pixel_address),
                                                        'raw':tile.hex()
                                                    }
                                                    if dib_address and pixel_address:
                                                        dib=read_game_memory(
                                                            dib_address,0x28
                                                        )
                                                        tile_width=int.from_bytes(
                                                            dib[4:8],'little'
                                                        )
                                                        tile_height=abs(int.from_bytes(
                                                            dib[8:12],'little',
                                                            signed=True
                                                        ))
                                                        if (
                                                            0<tile_width<=512
                                                            and 0<tile_height<=1024
                                                        ):
                                                            pixels=read_game_memory(
                                                                pixel_address,
                                                                tile_width*tile_height
                                                            )
                                                            palette=read_game_memory(
                                                                dib_address+0x28,
                                                                0x400
                                                            )
                                                            pixel_name=(
                                                                output/f'native-strategy-background-{tile_width}x{tile_height}-pixels.bin'
                                                            )
                                                            palette_name=(
                                                                output/f'native-strategy-background-{tile_width}x{tile_height}-palette.bin'
                                                            )
                                                            pixel_name.write_bytes(
                                                                pixels
                                                            )
                                                            palette_name.write_bytes(
                                                                palette
                                                            )
                                                            tile_record.update({
                                                                'width':tile_width,
                                                                'height':tile_height,
                                                                'pixels':str(
                                                                    pixel_name.relative_to(
                                                                        output
                                                                    )
                                                                ),
                                                                'palette':str(
                                                                    palette_name.relative_to(
                                                                        output
                                                                    )
                                                                )
                                                            })
                                                    record(tile_record)
                                                    capture_stage(
                                                        f'command-{args.action_menu_command}'
                                                    )
                                            break
                                        if retry%5==0:
                                            capture_stage(f'retry-{retry}')
                                    time.sleep(3)
                                    try:
                                        capture_window(
                                            window['hwnd'],args.window_capture
                                        ).save(
                                            output/'native-action-menu.png'
                                        )
                                    except OSError:
                                        ImageGrab.grab().save(
                                            output/'native-action-menu-full.png'
                                        )
                                    record(dict(event='action-menu-capture',point=point,
                                                window=window))
                                    action_menu_tested=True
                            threading.Thread(target=capture_action_menu_later,
                                             daemon=True).start()
                        if args.move_test and not move_tested:
                            # The load path can expose the battle surface after
                            # the regular action phase.  Execute the probe here,
                            # while the battle window and HexMapName are known.
                            left, top = window['rect'][:2]
                            clicks=[(left+458,top+340),(left+506,top+340)]
                            if not args.background:
                                user.ShowWindow(window['hwnd'],5);user.SetForegroundWindow(window['hwnd'])
                            elif isolated is None:
                                park_window(window['hwnd'])
                            time.sleep(.2)
                            for x,y in clicks:
                                if not args.background:
                                    user.SetCursorPos(x,y);user.mouse_event(2,0,0,0,0);user.mouse_event(4,0,0,0,0)
                                else:
                                    user.PostMessageW(window['hwnd'],0x201,1,((y-window['rect'][1])<<16)|(x-window['rect'][0]))
                                    user.PostMessageW(window['hwnd'],0x202,0,((y-window['rect'][1])<<16)|(x-window['rect'][0]))
                                time.sleep(.5)
                            record(dict(event='action',name='move-test-after-battle-surface',window=window,clicks=clicks))
                            try:
                                record(dict(event='postmove-snapshot-request',result=script.exports_sync.snapshot('postmove-')))
                            except Exception as exc:
                                record(dict(event='postmove-snapshot-error',error=repr(exc),native_ready=native_battle_ready))
                            move_tested=True
                        # The battle flag is established late in this scan.
                        # Dispatch direct commands immediately so a short-lived
                        # startup/skip-intro path cannot exit before the next
                        # loop iteration reaches the command block above.
                        if (args.direct_commands and not direct_sent and
                            time.time()-battle_surface_detected_at>=args.direct_command_delay
                            and (not start_new_requested or eex_observed)
                            and battle_actors_ready()
                            and time.time()-last_eex_activity>=3):
                            if args.seed_movement_table and not movement_table_seeded:
                                seed_movement_table()
                            commands=[]
                            for raw in args.direct_commands.split(','):
                                try:
                                    command=int(raw.strip(),0)
                                    queued=user.PostMessageW(window['hwnd'],0x111,command,0)
                                    commands.append({'command':command,'queued':bool(queued),'target':window['hwnd']})
                                except ValueError:
                                    commands.append({'raw':raw,'error':'invalid command'})
                            try:
                                pre_actors=read_game_memory(
                                    game_base+0xb2c50,0x73*0x24
                                )
                                pre_active=[]
                                for actor_slot in range(0x73):
                                    actor=pre_actors[
                                        actor_slot*0x24:(actor_slot+1)*0x24
                                    ]
                                    hp=int.from_bytes(
                                        actor[0x10:0x14],'little'
                                    )
                                    if actor[0x0c]!=2 or hp<=0:continue
                                    pre_active.append({
                                        'slot':actor_slot,
                                        'unitId':int.from_bytes(
                                            actor[0:4],'little'
                                        )&0xfff,
                                        'x':actor[6],'y':actor[7],
                                        'hp':hp,'flags':actor[0x0d]
                                    })
                                record(dict(
                                    event='direct-command-pre-state',
                                    turn=int.from_bytes(read_game_memory(
                                        game_base+0xb3d08+2,1
                                    ),'little'),
                                    battle_state=read_game_memory(
                                        game_base+0xb3d08,0x20
                                    ).hex(),
                                    width=read_game_memory(
                                        game_base+0xb422c,1
                                    )[0],
                                    height=read_game_memory(
                                        game_base+0xb422d,1
                                    )[0],
                                    rng_state=int.from_bytes(read_game_memory(
                                        game_base+0x8ecd4,4
                                    ),'little'),
                                    active_actors=pre_active
                                ))
                            except Exception as exc:
                                record(dict(
                                    event='direct-command-pre-state-error',
                                    error=repr(exc)
                                ))
                            record(dict(event='action',name='direct-commands',commands=commands,target=window))
                            direct_sent=bool(commands)
                            if direct_sent:start_direct_snapshot(args.direct_commands)
                    if args.confirm_load and not load_confirmed and native_slot in (None,args.load_slot):
                        ids={control['id'] for control in controls}
                        if {6,7,1332}.issubset(ids):
                            yes=next(c for c in controls if c['id']==6)
                            if args.trace_story_load:
                                try:
                                    traced=script.exports_sync.start_story_trace()
                                    record(dict(
                                        event='action',
                                        name='start-story-trace-before-load-confirm',
                                        result=traced
                                    ))
                                except Exception as exc:
                                    record(dict(
                                        event='action-error',
                                        name='start-story-trace-before-load-confirm',
                                        error=repr(exc)
                                    ))
                            # 0x41AC86 owns the nested modal loop. A synchronous
                            # BM_CLICK from the observer thread deadlocks once the
                            # confirmation dialog is active, so enqueue the same
                            # native button notification for that loop to pump.
                            queued=user.PostMessageW(yes['hwnd'],0xF5,0,0)
                            record(dict(event='action',name='confirm-load',slot=native_slot,control=yes,queued=bool(queued)))
                            load_confirmed=True
                    if (args.open_load or args.load_slot is not None) and not load_opened:
                        for control in controls:
                            if control['id']==1028 and control['kind']=='Button':
                                user.PostMessageW(control['hwnd'],0xF5,0,0)
                                record(dict(event='action',name='open-load',control=control));load_opened=True
                                break
                    if args.load_slot is not None and not slot_selected:
                        for control in controls:
                            if control['id']==1487 and control['kind']=='SysListView32':
                                try:
                                    def confirm_load_modal_when_ready():
                                        # The native list notification can enter
                                        # 0x41AC86's nested loop before the Frida
                                        # RPC returns. Confirm from an independent
                                        # observer thread so that both the modal
                                        # and the original dispatcher can finish.
                                        nonlocal load_confirmed
                                        if isolated is not None and not user.SetThreadDesktop(
                                            isolated['desktop']
                                        ):
                                            record(dict(
                                                event='action-error',
                                                name='confirm-load-modal',
                                                error='SetThreadDesktop failed'
                                            ))
                                            return
                                        user.GetWindowThreadProcessId.argtypes=[
                                            wintypes.HWND,ctypes.POINTER(wintypes.DWORD)
                                        ]
                                        for _ in range(160):
                                            if load_confirmed:return
                                            modal_windows=[]
                                            def collect_modal(hwnd,_):
                                                owner=wintypes.DWORD()
                                                user.GetWindowThreadProcessId(
                                                    hwnd,ctypes.byref(owner)
                                                )
                                                if owner.value!=pid:return True
                                                text=ctypes.create_unicode_buffer(256)
                                                cls=ctypes.create_unicode_buffer(128)
                                                user.GetWindowTextW(hwnd,text,256)
                                                user.GetClassNameW(hwnd,cls,128)
                                                modal_windows.append({
                                                    'hwnd':int(hwnd),
                                                    'title':text.value,
                                                    'class_name':cls.value
                                                })
                                                return True
                                            user.EnumWindows(callback_type(collect_modal),0)
                                            for modal in modal_windows:
                                                if modal['title']!='\u8bfb\u53d6':
                                                    continue
                                                modal_controls=[]
                                                def collect_modal_control(hwnd,_):
                                                    text=ctypes.create_unicode_buffer(256)
                                                    cls=ctypes.create_unicode_buffer(128)
                                                    user.GetWindowTextW(hwnd,text,256)
                                                    user.GetClassNameW(hwnd,cls,128)
                                                    modal_controls.append({
                                                        'hwnd':int(hwnd),
                                                        'id':user.GetDlgCtrlID(hwnd),
                                                        'text':text.value,
                                                        'kind':cls.value
                                                    })
                                                    return True
                                                user.EnumChildWindows(
                                                    modal['hwnd'],
                                                    callback_type(collect_modal_control),0
                                                )
                                                yes=next((
                                                    candidate for candidate in modal_controls
                                                    if candidate['id']==6
                                                    and candidate['kind']=='Button'
                                                ),None)
                                                if yes is None:continue
                                                queued=user.PostMessageW(
                                                    yes['hwnd'],0xF5,0,0
                                                )
                                                load_confirmed=bool(queued)
                                                record(dict(
                                                    event='action',
                                                    name='confirm-load-modal',
                                                    slot=args.load_slot,
                                                    window=modal,control=yes,
                                                    queued=bool(queued)
                                                ))
                                                return
                                            time.sleep(.25)
                                    if args.confirm_load:
                                        threading.Thread(
                                            target=confirm_load_modal_when_ready,
                                            daemon=True
                                        ).start()
                                    activated=script.exports_sync.prime_save_dialog(
                                        str(control['hwnd']),args.load_slot
                                    )
                                    record(dict(
                                        event='action',
                                        name='prime-load-dialog',
                                        slot=args.load_slot,
                                        result=activated
                                    ))
                                    record(dict(event='action',name='activate-save',slot=args.load_slot,
                                                control=control,result=activated));slot_selected=True
                                    if args.select_load_row_rpc:
                                        selected=script.exports_sync.select_dialog_row(args.load_slot)
                                        record(dict(event='action',name='select-dialog-row',
                                                    slot=args.load_slot,result=selected))
                                    if args.complete_load_rpc:
                                        def invoke_complete_load_rpc():
                                            nonlocal battle_root_hwnd,post_load_command_sent,battle_loaded_for_capture,story_started,story_started_at
                                            try:
                                                if args.select_load_row_rpc:
                                                    try:
                                                        completed=script.exports_sync.complete_load(args.load_slot)
                                                    except Exception as exc:
                                                        record(dict(
                                                            event='action-error',
                                                            name='complete-load-rpc-after-native-row',
                                                            slot=args.load_slot,
                                                            error=repr(exc)
                                                        ))
                                                        completed='native-row-notification'
                                                else:
                                                    completed=script.exports_sync.complete_load(args.load_slot)
                                                record(dict(event='action',name='complete-load-rpc',
                                                            slot=args.load_slot,result=completed))
                                                # The native load transaction is complete here;
                                                # optional runtime/page dumps must not gate the
                                                # later battle-surface and player-boundary probes.
                                                battle_loaded_for_capture=True
                                                time.sleep(.25)
                                                try:
                                                    queue=script.exports_sync.story_queue()
                                                    (output/f'load-slot{args.load_slot}-story-queue-after-load.json').write_text(
                                                        json.dumps(queue,indent=2)+'\n',encoding='utf-8')
                                                    record(dict(event='story-queue-after-load',
                                                                slot=args.load_slot,queue=queue))
                                                except Exception as exc:
                                                    record(dict(event='story-queue-error',
                                                                slot=args.load_slot,stage='after-load',
                                                                error=repr(exc)))
                                                if args.trace_story_load:
                                                    try:
                                                        traced=script.exports_sync.start_story_trace()
                                                        record(dict(
                                                            event='action',
                                                            name='start-story-trace',
                                                            result=traced
                                                        ))
                                                    except Exception as exc:
                                                        record(dict(
                                                            event='action-error',
                                                            name='start-story-trace',
                                                            error=repr(exc)
                                                        ))
                                                time.sleep(3)
                                                prefix=f'load-slot{args.load_slot}-'
                                                runtime=None
                                                if args.capture_loaded_runtime:
                                                    config=read_game_memory(
                                                        game_base+0xac63c,0x100
                                                    )
                                                    loaded_actors=read_game_memory(
                                                        game_base+0xb2c50,0x73*0x24
                                                    )
                                                    battle_globals=read_game_memory(
                                                        game_base+0xb3d08,0x930
                                                    )
                                                    scenario_objects=read_game_memory(
                                                        game_base+0x9cf68,0x2000
                                                    )
                                                    character_table=read_game_memory(
                                                        game_base+0xa1b68,0x9000
                                                    )
                                                    story_object=read_game_memory(
                                                        game_base+0x92f90,0x3e91
                                                    )
                                                    common_record=read_game_memory(
                                                        game_base+0xb0770,0x2a8
                                                    )
                                                    story_actors=read_game_memory(
                                                        game_base+0xb2b98,8*0x0c
                                                    )
                                                    map_view=read_game_memory(
                                                        game_base+0xb4250,0x60
                                                    )
                                                    scene_origin=read_game_memory(
                                                        game_base+0x9ceb4,4
                                                    )
                                                    dump_names={
                                                        'runtime-config':config,
                                                        'loaded-actors':loaded_actors,
                                                        'battle-globals':battle_globals,
                                                        'scenario-objects':scenario_objects,
                                                        'character-table':character_table,
                                                        'story-object':story_object,
                                                        'common-record':common_record,
                                                        'story-actors':story_actors,
                                                        'map-view':map_view,
                                                        'scene-origin':scene_origin
                                                    }
                                                    for kind,data in dump_names.items():
                                                        (output/f'{prefix}snapshot-{kind}.bin').write_bytes(data)
                                                    runtime={
                                                        'mode':config[0],
                                                        'configMap':config[1],
                                                        'width':battle_globals[0x924],
                                                        'height':battle_globals[0x925],
                                                        'map':battle_globals[0],
                                                        'actorDump':f'{prefix}snapshot-loaded-actors.bin'
                                                    }
                                                    if runtime['mode']!=3:
                                                        story_started=True
                                                        story_started_at=time.time()
                                                    record(dict(
                                                        event='complete-load-runtime',
                                                        slot=args.load_slot,
                                                        result=runtime,
                                                        rng_state=int.from_bytes(
                                                            read_game_memory(game_base+0x8ecd4,4),
                                                            'little'
                                                        ),
                                                        party_table=party_identities()
                                                    ))
                                                    battle_loaded_for_capture=True
                                                snapshot=None
                                                # `runtime` is only populated by
                                                # --capture-loaded-runtime. A non-battle save still
                                                # needs the story gate and advance path when that
                                                # optional dump is disabled, so read the native config
                                                # mode directly before deciding whether snapshot()
                                                # is valid.
                                                loaded_mode=(
                                                    runtime.get('mode')
                                                    if runtime is not None else None
                                                )
                                                if loaded_mode is None:
                                                    try:
                                                        loaded_mode=read_game_memory(
                                                            game_base+0xac63c,1
                                                        )[0]
                                                    except Exception as mode_exc:
                                                        record(dict(
                                                            event='complete-load-mode-error',
                                                            slot=args.load_slot,
                                                            error=repr(mode_exc)
                                                        ))
                                                if loaded_mode is not None and loaded_mode != 3:
                                                    story_started=True
                                                    story_started_at=time.time()
                                                    record(dict(
                                                        event='complete-load-non-battle-snapshot-skip',
                                                        slot=args.load_slot,
                                                        runtime=runtime,
                                                        loadedMode=loaded_mode
                                                    ))
                                                else:
                                                    try:
                                                        snapshot=script.exports_sync.snapshot(prefix)
                                                    except Exception as exc:
                                                        if not args.allow_non_battle_load:
                                                            raise
                                                        record(dict(
                                                            event='complete-load-battle-snapshot-error',
                                                            slot=args.load_slot,
                                                            error=repr(exc),
                                                            runtime=runtime
                                                        ))
                                                        snapshot=None
                                                record(dict(
                                                    event='complete-load-snapshot',
                                                    slot=args.load_slot,
                                                    result=snapshot,
                                                    runtime=runtime,
                                                    rng_state=int.from_bytes(
                                                        read_game_memory(game_base+0x8ecd4,4),
                                                        'little'
                                                    ),
                                                    party_table=party_identities()
                                                ))
                                                if (
                                                    args.post_load_command is not None
                                                    and snapshot is None
                                                ):
                                                    raise RuntimeError(
                                                        'Post-load command requires a battle snapshot'
                                                    )
                                                if args.post_load_command is not None:
                                                    for _ in range(60):
                                                        if battle_root_hwnd:
                                                            break
                                                        time.sleep(.5)
                                                    if not battle_root_hwnd:
                                                        raise RuntimeError(
                                                            'post-load battle root is missing'
                                                        )
                                                    root={'hwnd':battle_root_hwnd}
                                                    if args.trace_ai_actions:
                                                        record(dict(
                                                            event='action',
                                                            name='skip-actor-access-monitor',
                                                            reason=(
                                                                'MemoryAccessMonitor destroys '
                                                                'the script and disables later AI hooks'
                                                            )
                                                        ))
                                                    if args.seed_rng is not None:
                                                        written=write_game_memory(
                                                            game_base+0x8ecd4,
                                                            int(args.seed_rng&0xffffffff).to_bytes(4,'little')
                                                        )
                                                        record(dict(
                                                            event='action',
                                                            name='seed-native-rng',
                                                            value=args.seed_rng,
                                                            bytes_written=written
                                                        ))
                                                    if args.trace_weather_write:
                                                        monitor_result=script.exports_sync.start_weather_writer_monitor(True)
                                                        record(dict(
                                                            event='action',
                                                            name='start-weather-writer-monitor',
                                                            result=monitor_result
                                                        ))
                                                    if args.watch_battle_state_write:
                                                        monitor_result=script.exports_sync.start_battle_state_write_monitor()
                                                        record(dict(
                                                            event='action',
                                                            name='start-battle-state-write-monitor',
                                                            result=monitor_result
                                                        ))
                                                    queued=user.PostMessageW(
                                                        root['hwnd'],0x111,
                                                        args.post_load_command,0
                                                    )
                                                    post_load_command_sent=bool(queued)
                                                    record(dict(
                                                        event='action',
                                                        name='post-load-command',
                                                        slot=args.load_slot,
                                                        command=args.post_load_command,
                                                        queued=bool(queued),
                                                        target=root
                                                    ))
                                                    # WM_COMMAND 109 opens a
                                                    # modal confirmation. Wait
                                                    # at sub-second cadence so
                                                    # the AI turn starts inside
                                                    # the sampled window.
                                                    confirmation_deadline=time.time()+20
                                                    confirmation_recorded=False
                                                    while (time.time()<confirmation_deadline
                                                           and not confirmation_recorded):
                                                        confirmations=[]
                                                        def find_post_load_confirmation(hwnd,_):
                                                            owner=wintypes.DWORD()
                                                            user.GetWindowThreadProcessId(
                                                                hwnd,ctypes.byref(owner)
                                                            )
                                                            if owner.value!=pid or not user.IsWindowVisible(hwnd):
                                                                return True
                                                            title=ctypes.create_unicode_buffer(256)
                                                            class_name=ctypes.create_unicode_buffer(128)
                                                            user.GetWindowTextW(hwnd,title,256)
                                                            user.GetClassNameW(hwnd,class_name,128)
                                                            children=[]
                                                            def collect_child(child,_):
                                                                children.append({
                                                                    'hwnd':int(child),
                                                                    'id':user.GetDlgCtrlID(child),
                                                                })
                                                                return True
                                                            user.EnumChildWindows(
                                                                hwnd,
                                                                callback_type(collect_child),
                                                                0
                                                            )
                                                            ids={child['id'] for child in children}
                                                            if {6,7,1332}.issubset(ids):
                                                                yes=next(
                                                                    child for child in children
                                                                    if child['id']==6
                                                                )
                                                                confirmations.append({
                                                                    'dialog':int(hwnd),
                                                                    'title':title.value,
                                                                    'class_name':class_name.value,
                                                                    'control':yes,
                                                                })
                                                            return True
                                                        user.EnumWindows(
                                                            callback_type(find_post_load_confirmation),
                                                            0
                                                        )
                                                        if confirmations:
                                                            confirmation=confirmations[0]
                                                            screenshot=None
                                                            try:
                                                                screenshot=(output/
                                                                    'post-load-confirmation.png')
                                                                ImageGrab.grab(window=confirmation['dialog']).save(
                                                                    screenshot
                                                                )
                                                            except OSError:
                                                                screenshot=None
                                                            user.SendMessageW.argtypes=[
                                                                wintypes.HWND,wintypes.UINT,
                                                                wintypes.WPARAM,wintypes.LPARAM
                                                            ]
                                                            user.SendMessageW.restype=ctypes.c_ssize_t
                                                            result=user.SendMessageW(
                                                                confirmation['control']['hwnd'],
                                                                0xF5,0,0
                                                            )
                                                            post_load_confirmations.add(
                                                                confirmation['dialog']
                                                            )
                                                            record(dict(
                                                                event='action',
                                                                name='confirm-post-load-command-immediate',
                                                                command=args.post_load_command,
                                                                confirmation=confirmation,
                                                                screenshot=(str(screenshot)
                                                                    if screenshot else None),
                                                                result=int(result)
                                                            ))
                                                            confirmation_recorded=True
                                                        if not confirmation_recorded:
                                                            time.sleep(.2)
                                                    time.sleep(
                                                        args.post_load_snapshot_delay
                                                    )
                                                    try:
                                                        post_snapshot=script.exports_sync.snapshot(
                                                            f'post-load-command-{args.post_load_command}-'
                                                        )
                                                    except Exception as exc:
                                                        post_snapshot=None
                                                        record(dict(
                                                            event='post-load-snapshot-error',
                                                            command=args.post_load_command,
                                                            error=repr(exc)
                                                        ))
                                                    if args.trace_ai_actions:
                                                        try:
                                                            monitor_result=script.exports_sync.stop_actor_access_monitor()
                                                            record(dict(
                                                                event='action',
                                                                name='stop-actor-access-monitor',
                                                                result=monitor_result
                                                            ))
                                                        except Exception as exc:
                                                            record(dict(
                                                                event='action-error',
                                                                name='stop-actor-access-monitor',
                                                                error=repr(exc)
                                                            ))
                                                    runtime_actors=read_game_memory(
                                                        game_base+0xb2c50,0x73*0x24
                                                    )
                                                    actor_file=(
                                                        f'post-load-command-{args.post_load_command}-actors-runtime.bin'
                                                    )
                                                    (output/actor_file).write_bytes(runtime_actors)
                                                    active=[]
                                                    for actor_slot in range(0x73):
                                                        actor=runtime_actors[
                                                            actor_slot*0x24:(actor_slot+1)*0x24
                                                        ]
                                                        if len(actor)<0x24:continue
                                                        hp=int.from_bytes(actor[0x10:0x14],'little')
                                                        status=actor[0x0c]
                                                        if status!=2 or hp<=0:continue
                                                        active.append({
                                                            'slot':actor_slot,
                                                            'unitId':int.from_bytes(actor[0:4],'little')&0xfff,
                                                            'x':actor[6],'y':actor[7],
                                                            'hp':hp,
                                                            'mp':int.from_bytes(actor[0x14:0x18],'little'),
                                                            'flags':actor[0x0d]
                                                        })
                                                    record(dict(
                                                        event='post-load-command-snapshot',
                                                        slot=args.load_slot,
                                                        command=args.post_load_command,
                                                        result=post_snapshot,
                                                        actor_dump=actor_file,
                                                        active_actors=active,
                                                        party_table=party_identities()
                                                    ))
                                                    if args.post_load_followup_command is not None:
                                                        time.sleep(
                                                            args.post_load_followup_delay
                                                        )
                                                        followup_queued=user.PostMessageW(
                                                            root['hwnd'],0x111,
                                                            args.post_load_followup_command,0
                                                        )
                                                        record(dict(
                                                            event='action',
                                                            name='post-load-followup-command',
                                                            slot=args.load_slot,
                                                            command=args.post_load_followup_command,
                                                            queued=bool(followup_queued),
                                                            target=root
                                                        ))
                                                        click_started=time.time()
                                                        for click_index in range(
                                                            max(0,args.post_load_followup_clicks)
                                                        ):
                                                            time.sleep(
                                                                args.post_load_followup_click_interval
                                                            )
                                                            click_target=find_game_root()
                                                            click_hwnd=(click_target['hwnd']
                                                                if click_target else root['hwnd'])
                                                            client_rect=wintypes.RECT()
                                                            user.GetClientRect(
                                                                click_hwnd,
                                                                ctypes.byref(client_rect)
                                                            )
                                                            if click_index==0:
                                                                click_x=story_click_x
                                                                click_y=story_click_y
                                                            else:
                                                                click_x=max(1,client_rect.right//2)
                                                                click_y=max(1,client_rect.bottom//2)
                                                            click_point=(
                                                                click_y<<16
                                                                |(click_x&0xffff)
                                                            )
                                                            screen_point=wintypes.POINT(
                                                                click_x,
                                                                click_y
                                                            )
                                                            user.ClientToScreen(
                                                                click_hwnd,
                                                                ctypes.byref(screen_point)
                                                            )
                                                            bring_to_front(click_hwnd)
                                                            user.SetCursorPos(
                                                                screen_point.x,
                                                                screen_point.y
                                                            )
                                                            if (args.force_native_input_window
                                                                    and input_cursor_address):
                                                                try:
                                                                    write_game_memory(
                                                                        input_cursor_address,
                                                                        int(click_x).to_bytes(
                                                                            4,'little',signed=True
                                                                        )+int(click_y).to_bytes(
                                                                            4,'little',signed=True
                                                                        )
                                                                    )
                                                                except Exception:
                                                                    pass
                                                            if args.trace_story_load:
                                                                try:
                                                                    traced=script.exports_sync.start_story_trace()
                                                                    record(dict(
                                                                        event='action',
                                                                        name='reset-story-trace-before-followup-click',
                                                                        result=traced
                                                                    ))
                                                                except Exception as exc:
                                                                    record(dict(
                                                                        event='story-trace-reset-error',
                                                                        error=repr(exc)
                                                                    ))
                                                            if args.trace_ai_actions or args.trace_rng_calls:
                                                                try:
                                                                    traced=script.exports_sync.start_actor_access_monitor()
                                                                    record(dict(
                                                                        event='action',
                                                                        name='reset-rng-trace-before-followup-click',
                                                                        result=traced
                                                                    ))
                                                                except Exception as exc:
                                                                    record(dict(
                                                                        event='rng-trace-reset-error',
                                                                        error=repr(exc)
                                                                    ))
                                                            for vk in (0x0D,0x20):
                                                                user.PostMessageW(
                                                                    click_hwnd,0x100,vk,0
                                                                )
                                                                user.PostMessageW(
                                                                    click_hwnd,0x101,vk,0
                                                                )
                                                            user.PostMessageW(
                                                                click_hwnd,0x200,0,
                                                                click_point
                                                            )
                                                            user.PostMessageW(
                                                                click_hwnd,0x201,1,
                                                                click_point
                                                            )
                                                            user.PostMessageW(
                                                                click_hwnd,0x202,0,
                                                                click_point
                                                            )
                                                            if args.post_load_followup_send_message:
                                                                for message,wparam in (
                                                                    (0x200,0),
                                                                    (0x201,1),
                                                                    (0x202,0),
                                                                ):
                                                                    user.SendMessageW(
                                                                        click_hwnd,
                                                                        message,
                                                                        wparam,
                                                                        click_point
                                                                    )
                                                                user.SendMessageW(
                                                                    click_hwnd,
                                                                    0x100,0x0d,0
                                                                )
                                                                user.SendMessageW(
                                                                    click_hwnd,
                                                                    0x101,0x0d,0
                                                                )
                                                            user.mouse_event(2,0,0,0,0)
                                                            time.sleep(.1)
                                                            user.mouse_event(4,0,0,0,0)
                                                            record(dict(
                                                                event='action',
                                                                name='post-load-followup-click',
                                                                index=click_index+1,
                                                                mouseClient=[
                                                                    click_x,
                                                                    click_y
                                                                ],
                                                                target=click_hwnd,
                                                                mouseScreen=[
                                                                    screen_point.x,
                                                                    screen_point.y
                                                                ],
                                                                commandState=read_game_memory(
                                                                    game_base+0xb3d09,1
                                                                )[0]
                                                            ))
                                                        elapsed=time.time()-click_started
                                                        if elapsed<args.post_load_followup_snapshot_delay:
                                                            time.sleep(
                                                                args.post_load_followup_snapshot_delay-elapsed
                                                            )
                                                        followup_prefix=(
                                                            'post-load-followup-command-'
                                                            f'{args.post_load_followup_command}-'
                                                        )
                                                        try:
                                                            followup_snapshot=(
                                                                script.exports_sync.snapshot(
                                                                    followup_prefix
                                                                )
                                                            )
                                                        except Exception as exc:
                                                            followup_snapshot=None
                                                            record(dict(
                                                                event='post-load-followup-snapshot-error',
                                                                command=args.post_load_followup_command,
                                                                error=repr(exc)
                                                            ))
                                                        runtime_actors=read_game_memory(
                                                            game_base+0xb2c50,0x73*0x24
                                                        )
                                                        actor_file=(
                                                            followup_prefix
                                                            +'actors-runtime.bin'
                                                        )
                                                        (output/actor_file).write_bytes(
                                                            runtime_actors
                                                        )
                                                        active=[]
                                                        for actor_slot in range(0x73):
                                                            actor=runtime_actors[
                                                                actor_slot*0x24:(actor_slot+1)*0x24
                                                            ]
                                                            if len(actor)<0x24:
                                                                continue
                                                            hp=int.from_bytes(
                                                                actor[0x10:0x14],'little'
                                                            )
                                                            status=actor[0x0c]
                                                            if status!=2 or hp<=0:
                                                                continue
                                                            active.append({
                                                                'slot':actor_slot,
                                                                'unitId':int.from_bytes(
                                                                    actor[0:4],'little'
                                                                )&0xfff,
                                                                'x':actor[6],'y':actor[7],
                                                                'hp':hp,
                                                                'mp':int.from_bytes(
                                                                    actor[0x14:0x18],'little'
                                                                ),
                                                                'flags':actor[0x0d]
                                                            })
                                                        record(dict(
                                                            event=(
                                                                'post-load-followup-command-snapshot'
                                                            ),
                                                            slot=args.load_slot,
                                                            command=(
                                                                args.post_load_followup_command
                                                            ),
                                                            result=followup_snapshot,
                                                            actor_dump=actor_file,
                                                            active_actors=active,
                                                            rng_state=int.from_bytes(
                                                                read_game_memory(
                                                                    game_base+0x8ecd4,4
                                                                ),
                                                                'little'
                                                            ),
                                                            party_table=party_identities()
                                                        ))
                                            except Exception as exc:
                                                record(dict(event='action-error',name='complete-load-rpc',
                                                            slot=args.load_slot,error=repr(exc)))
                                        def trace_after_complete_rpc():
                                            for delay in range(1,16):
                                                time.sleep(1)
                                                try:
                                                    record(dict(
                                                        event='party-table',
                                                        phase='complete-load-rpc',
                                                        seconds=delay,
                                                        identities=party_identities()
                                                    ))
                                                except Exception as exc:
                                                    record(dict(
                                                        event='party-table-error',
                                                        phase='complete-load-rpc',
                                                        seconds=delay,
                                                        error=repr(exc)
                                                    ))
                                        threading.Thread(
                                            target=trace_after_complete_rpc,
                                            daemon=True
                                        ).start()
                                        threading.Thread(
                                            target=invoke_complete_load_rpc,
                                            daemon=True
                                        ).start()
                                    if args.force_load_dispatch:
                                        # Let the native dialog window thread
                                        # execute 0x41AC86 via its normal
                                        # WM_COMMAND path; a synchronous Frida
                                        # call would block the observer thread.
                                        root_hwnd=window['hwnd']
                                        queued=user.PostMessageW(root_hwnd,0x111,args.load_slot,0)
                                        record(dict(event='action',name='force-load-dispatch-post',slot=args.load_slot,queued=bool(queued),target=root_hwnd))
                                except Exception as exc:
                                    record(dict(event='action-error',name='activate-save',slot=args.load_slot,
                                                control=control,error=repr(exc)))
                                break
                    if args.save_slot is not None and not save_slot_selected and '淇濆瓨杩涘害' in window['title']:
                        for control in controls:
                            if control['id']==1487 and control['kind']=='SysListView32':
                                try:
                                    if args.complete_save_rpc:
                                        primed=script.exports_sync.prime_save_dialog(
                                            str(control['hwnd']),args.save_slot
                                        )
                                        record(dict(
                                            event='action',
                                            name='prime-save-dialog',
                                            slot=args.save_slot,
                                            result=primed
                                        ))
                                        def invoke_complete_save_rpc():
                                            try:
                                                result=script.exports_sync.complete_load(
                                                    args.save_slot
                                                )
                                                record(dict(
                                                    event='action',
                                                    name='complete-save-rpc',
                                                    slot=args.save_slot,
                                                    result=result
                                                ))
                                            except Exception as exc:
                                                record(dict(
                                                    event='action-error',
                                                    name='complete-save-rpc',
                                                    slot=args.save_slot,
                                                    error=repr(exc)
                                                ))
                                        threading.Thread(
                                            target=invoke_complete_save_rpc,
                                            daemon=True
                                        ).start()
                                        activated={'queued':True,'slot':args.save_slot,
                                                   'primed':primed}
                                    else:
                                        activated=script.exports_sync.activate_row(
                                            str(control['hwnd']),args.save_slot
                                        )
                                    record(dict(event='action',name='activate-save-slot',slot=args.save_slot,
                                                control=control,result=activated))
                                    save_slot_selected=True
                                except Exception as exc:
                                    record(dict(event='action-error',name='activate-save-slot',slot=args.save_slot,
                                                control=control,error=repr(exc)))
                                break
                    if args.confirm_save and not save_confirmed and '淇濆瓨' in window['title'] and '淇濆瓨杩涘害' not in window['title']:
                        ids={control['id'] for control in controls}
                        if {6,7,1332}.issubset(ids):
                            yes=next(control for control in controls if control['id']==6)
                            user.SendMessageW.argtypes=[wintypes.HWND,wintypes.UINT,wintypes.WPARAM,wintypes.LPARAM]
                            user.SendMessageW.restype=ctypes.c_ssize_t
                            result=user.SendMessageW(yes['hwnd'],0xF5,0,0)
                            record(dict(event='action',name='confirm-save',control=yes,result=int(result)))
                            save_confirmed=True
                    save_progress_prompt=next((
                        control for control in controls
                        if control['id']==65535
                        and '\u8bf7\u9009\u62e9\u4fdd\u5b58\u54ea\u4e2a\u8fdb\u5ea6' in control['text']
                    ),None)
                    if (args.save_slot is not None and not save_slot_selected
                            and save_progress_prompt is not None):
                        list_control=next((
                            control for control in controls
                            if control['id']==1487
                            and control['kind']=='SysListView32'
                        ),None)
                        if list_control is not None:
                            try:
                                activated=script.exports_sync.activate_row(
                                    str(list_control['hwnd']),args.save_slot
                                )
                                record(dict(
                                    event='action',
                                    name='activate-save-slot-from-prompt',
                                    slot=args.save_slot,control=list_control,
                                    result=activated
                                ))
                                save_slot_selected=True
                            except Exception as exc:
                                record(dict(
                                    event='action-error',
                                    name='activate-save-slot-from-prompt',
                                    slot=args.save_slot,error=repr(exc)
                                ))
                    if args.window_capture!='none':
                        try:
                            image=capture_window(window['hwnd'],args.window_capture)
                            image.save(output/f'window-{step+1:02d}-{index}.png')
                            record(dict(event='capture',seconds=step+1,size=list(image.size),
                                        extrema=image.convert('L').getextrema()))
                        except OSError as exc:record(dict(event='capture-error',error=str(exc)))
                    if (
                        args.capture_battle_sequence_count>0
                        and not battle_sequence_captured
                        and battle_loaded_for_capture
                        and window['hwnd']==max(
                            windows,
                            key=lambda candidate:(
                                candidate['rect'][2]-candidate['rect'][0]
                            )*(candidate['rect'][3]-candidate['rect'][1])
                        )['hwnd']
                    ):
                        try:
                            frame_system_ticks=[]
                            frame_config_phases=[]
                            if args.capture_battle_frame:
                                capture_window(
                                    window['hwnd'],args.window_capture
                                ).save(
                                    output/'battle-frame.png'
                                )
                            for frame_index in range(
                                args.capture_battle_sequence_count
                            ):
                                if frame_index:
                                    time.sleep(max(
                                        .01,
                                        args.capture_battle_sequence_interval
                                    ))
                                capture_window(
                                    window['hwnd'],args.window_capture
                                ).save(
                                    output/f'battle-sequence-{frame_index:03d}.png'
                                )
                                frame_system_ticks.append(
                                    int(ctypes.windll.kernel32.GetTickCount())
                                )
                                frame_config_phases.append(
                                    read_game_memory(
                                        game_base+0xb3d08+5,1
                                    )[0]
                                )
                            battle_sequence_captured=True
                            record(dict(
                                event='capture-battle-sequence',
                                frames=args.capture_battle_sequence_count,
                                interval=args.capture_battle_sequence_interval,
                                systemTicks=frame_system_ticks,
                                configPhases=frame_config_phases
                            ))
                        except OSError as exc:
                            record(dict(
                                event='capture-battle-sequence-error',
                                error=str(exc)
                            ))
                if ((args.trace_turn_state or args.post_load_command is not None
                     or args.post_player_command is not None)
                        and step+1>=args.seconds):
                    try:
                        final_regions=None
                        if args.post_player_command is not None:
                            final_prefix=(
                                f'post-player-command-{args.post_player_command}-'
                                'final-'
                            )
                            final_regions={}
                            for suffix,address,size in (
                                ('characters',0xa1b68,0x9000),
                                ('common',0xb0770,0x2a8),
                                ('actor-records',0xb2c50,0x73*0x24),
                                ('state',0xb3d08,0x4f2),
                                ('map-view',0xb4250,0x54),
                                ('battle-globals',0xb3d08,0x930),
                            ):
                                name=f'{final_prefix}{suffix}.bin'
                                (output/name).write_bytes(read_game_memory(
                                    game_base+address,size
                                ))
                                final_regions[suffix]=name
                        final_state=read_game_memory(
                            game_base+0xb3d08,0x24
                        )
                        record(dict(
                            event='native-turn-state-final',
                            post_player_command_sent=post_player_command_sent,
                            followup_index=post_player_followup_index,
                            followup_snapshot_taken=post_player_followup_snapshot_taken,
                            raw=(final_regions
                                 if args.post_player_command is not None
                                 else None),
                            state=list(final_state),
                            weather=final_state[4],
                            rng=int.from_bytes(read_game_memory(
                                game_base+0x8ecd4,4
                            ),'little'),
                            session_switch=read_game_memory(
                                game_base+0x97738,4
                            ).hex(),
                            season=read_game_memory(
                                game_base+0x96e21,1
                            )[0],
                            global_weather=read_game_memory(
                                game_base+0x96e22,1
                            )[0]
                        ))
                    except Exception as exc:
                        record(dict(
                            event='native-turn-state-final-error',
                            error=repr(exc)
                        ))
                print(f'{step+1}s: {[(w["title"],w["rect"]) for w in windows]}',flush=True)
        finally:
            if audio_mute_process is not None and audio_mute_process.poll() is None:
                audio_mute_process.terminate()
            if isolated is not None:
                kernel.TerminateProcess(isolated['process'],0)
                kernel.CloseHandle(isolated['thread'])
                kernel.CloseHandle(isolated['process'])
                user.CloseDesktop(isolated['desktop'])
            else:
                try:device.kill(pid)
                except frida.ProcessNotFoundError:pass
            if session is not None:
                try:session.detach()
                except frida.InvalidOperationError:pass
    print(f'Live evidence: {output}',flush=True)


if __name__=='__main__':main()
