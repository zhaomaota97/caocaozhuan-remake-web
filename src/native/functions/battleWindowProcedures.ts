import {defineNativeFunction} from '../registry';
import {
  nativeRefreshPendingBattleView,
  type NativeBattleViewRefreshHost,type NativeBattleViewState
} from './battleView';
import {
  nativeConfigSetByte01,nativeDialogDword14,nativeDialogDword18
} from './recordFields';

export interface NativeWindowProcHost {
  defWindowProc(
    window:unknown,message:number,wParam:unknown,lParam:number
  ):number;
  dispatch(
    window:unknown,message:number,wParam:unknown,lParam:number
  ):number;
}

export interface NativeBattleCommandHost {
  save():void;
  load():void;
  versionInfo():void;
  close():void;
  roster():void;
  victory():void;
  settings():void;
  smallMap():void;
  endTurn():void;
  nextUnexecutedUnit():void;
  itemOverview():void;
  terrainOverview():void;
  treasureCatalog():void;
}

export interface NativeVictoryConditionsHost {
  runtimeModeThree():boolean;
  scenarioIndex():number;
  beginPresentationSuspension():void;
  scenarioText():string;
  textBytes(text:string):number;
  fallbackText():string;
  title():string;
  showTextDialog(title:string,text:string):void;
  waitForPresentationDepth():void;
  centerScenarioCamera(argument:number):void;
  endPresentationSuspension():void;
}

/**
 * Original 0x449CEC victory-condition command.
 *
 * The command is ignored outside runtime mode 3 or past scenario index 0x39.
 * It suspends presentation, substitutes the original fallback for an empty
 * value or a value above 0xF9 GBK bytes, opens the common text dialog, drains
 * nested presentation work, centers the scenario and restores presentation.
 */
export const nativeOpenVictoryConditions=defineNativeFunction(
  {
    address:'0x00449CEC',name:'FUN_00449cec',status:'partial',
    evidence:'docs/native-main/pseudocode/00449cec.c'
  },
  (host:NativeVictoryConditionsHost):void=>{
    if(!host.runtimeModeThree()||host.scenarioIndex()>=0x3a)return;
    host.beginPresentationSuspension();
    const text=host.scenarioText();
    const shownText=text.length===0||host.textBytes(text)>0xf9
      ?host.fallbackText():text;
    host.showTextDialog(host.title(),shownText);
    host.waitForPresentationDepth();
    host.centerScenarioCamera(0);
    host.endPresentationSuspension();
  }
);

export interface NativeSmallMapCommandHost {
  runtimeModeThree():boolean;
  isVisible():boolean;
  loadSmallMap():void;
  showSmallMap():void;
  bringSmallMapToTop():void;
}

/** Original 0x449D96 small-map toolbar command. */
export const nativeOpenSmallMapCommand=defineNativeFunction(
  {
    address:'0x00449D96',name:'FUN_00449d96',status:'partial',
    evidence:'docs/native-main/pseudocode/00449d96.c'
  },
  (host:NativeSmallMapCommandHost):void=>{
    if(!host.runtimeModeThree())return;
    if(!host.isVisible()){
      host.loadSmallMap();
      host.showSmallMap();
      host.loadSmallMap();
    }else{
      host.bringSmallMapToTop();
    }
  }
);

export interface NativeTurnCommandHost {
  runtimeModeThree():boolean;
  advanceTurn():void;
}

/**
 * Original 0x449CAE end-turn command. The native byte 6 write and pending
 * battle-view refresh retain their order before the turn engine host runs.
 */
export const nativeEndTurnCommand=defineNativeFunction(
  {
    address:'0x00449CAE',name:'FUN_00449cae',status:'partial',
    evidence:'docs/native-main/pseudocode/00449cae.c'
  },
  (
    commandState:{bytes:Uint8Array},
    view:{bytes:Uint8Array},
    refreshHost:NativeBattleViewRefreshHost,
    host:NativeTurnCommandHost
  ):void=>{
    if(!host.runtimeModeThree())return;
    nativeConfigSetByte01(commandState,6);
    const nativeView:NativeBattleViewState={
      bytes:view.bytes,
      x:view.bytes[0x44]??0,
      y:view.bytes[0x45]??0,
      width:view.bytes[0x46]??0,
      height:view.bytes[0x47]??0,
      cellWidth:nativeDialogDword14(view),
      cellHeight:nativeDialogDword18(view)
    };
    nativeRefreshPendingBattleView(nativeView,refreshHost);
    host.advanceTurn();
  }
);

export interface NativeNextUnitCommandHost {
  runtimeModeThree():boolean;
  focusNextUnit():void;
}

/**
 * Original 0x449CD2 next-unexecuted-unit command. The native loop consumes
 * byte 7 on its next frame; the browser host starts its equivalent frame
 * request after the byte has been committed.
 */
export const nativeNextUnexecutedUnitCommand=defineNativeFunction(
  {
    address:'0x00449CD2',name:'FUN_00449cd2',status:'partial',
    evidence:'docs/native-main/pseudocode/00449cd2.c'
  },
  (
    commandState:{bytes:Uint8Array},
    host:NativeNextUnitCommandHost
  ):void=>{
    if(!host.runtimeModeThree())return;
    nativeConfigSetByte01(commandState,7);
    host.focusNextUnit();
  }
);

export interface NativePointerInputState {
  window:unknown;
  cursorX:number;
  cursorY:number;
  x:number;
  y:number;
  leftPrevious:number;
  leftCurrent:number;
  rightPrevious:number;
  rightCurrent:number;
}

export interface NativePointerInputHost {
  cursorPosition():{x:number;y:number};
}

/**
 * Original 0x4260B2 pointer-message state update. Mouse input is captured
 * into separate left/right press and release values with the native
 * previous/current write order.
 */
export const nativeUpdatePointerInput=defineNativeFunction(
  {
    address:'0x004260B2',name:'FUN_004260b2',status:'ported',
    evidence:'docs/native-main/pseudocode/004260b2.c'
  },
  (
    state:NativePointerInputState,window:unknown,message:number,
    lParam:number,host:NativePointerInputHost
  ):void=>{
    state.window=window;
    const cursor=host.cursorPosition();
    state.cursorX=cursor.x;
    state.cursorY=cursor.y;
    state.x=lParam&0xffff;
    state.y=Math.trunc(lParam/0x10000)&0xffff;
    if(message===0x201){
      state.leftPrevious=state.leftCurrent;
      state.leftCurrent=1;
    }else if(message===0x204){
      state.rightPrevious=state.rightCurrent;
      state.rightCurrent=2;
    }else if(message===0x203){
      state.leftPrevious=state.leftCurrent;
      state.leftCurrent=5;
    }else if(message===0x206){
      state.rightPrevious=state.rightCurrent;
      state.rightCurrent=6;
    }else if(message===0x202){
      state.leftPrevious=state.leftCurrent;
      state.leftCurrent=3;
    }else if(message===0x205){
      state.rightPrevious=state.rightCurrent;
      state.rightCurrent=4;
    }else{
      state.rightPrevious=state.rightCurrent;
      state.rightCurrent=0;
    }
  }
);

export interface NativeWindowNotification {
  hwndFrom:unknown;
  idFrom:number;
  code:number;
}

export interface NativeMainBattleWindowProcHost {
  defWindowProc(
    window:unknown,message:number,wParam:unknown,lParam:number
  ):number;
  windowSize(window:unknown,wParam:unknown,lParam:number):void;
  runtimeActive():boolean;
  pointerY():number;
  windowPositionChanged(window:unknown):void;
  minMaxInfo(window:unknown,lParam:number):void;
  windowStyle(window:unknown):number;
  setTooltip(command:number,text:string):void;
  dispatchCommand(window:unknown,command:number):number;
  minimize():void;
  isSmallMapVisible():boolean;
  setSmallMapSuppressed(value:boolean):void;
  isSmallMapSuppressed():boolean;
  showSmallMap(visible:boolean):void;
  maximize():void;
  restore():void;
  endMenuLoop():void;
  pointerInput(window:unknown,message:number,lParam:number):void;
  refresh(window:unknown):void;
  dialogHook(wParam:unknown,lParam:number):void;
  forwardToWindow(window:unknown,wParam:unknown,lParam:number):void;
}

function battleToolbarTooltip(command:number):string{
  if(command===0x65)return '\u4fdd\u5b58';
  if(command===0x66)return '\u8bfb\u53d6';
  if(command===0x68)return '\u7ed3\u675f\u6e38\u620f';
  if(command===0x69)return '\u6b66\u5c06\u4e00\u89c8';
  if(command===0x6a)return '\u80dc\u5229\u6761\u4ef6';
  if(command===0x6b)return '\u73af\u5883\u8bbe\u5b9a';
  if(command===0x6c)return '\u6218\u573a\u7f29\u5c0f\u56fe';
  if(command===0x6d)return '\u7ed3\u675f\u56de\u5408';
  if(command===0x6e)return '\u68c0\u7d22\u672a\u6267\u884c\u90e8\u961f';
  if(command===0x9cd3)return '\u6301\u6709\u9053\u5177\u4e00\u89c8';
  if(command===0x9cd6)return '\u5730\u5f62\u60c5\u62a5\u4e00\u89c8';
  if(command===0x9cd7)return '\u5b9d\u7269\u56fe\u9274';
  return '';
}

/**
 * Original 0x474E57 main battle-window procedure.
 *
 * Window sizing, activation, toolbar tooltip notifications, command routing,
 * system commands, pointer-state updates and platform redraw messages retain
 * their native branch order. The legacy 0x47EF5F fallback remains a host sink.
 */
export const nativeMainBattleWindowProc=defineNativeFunction(
  {
    address:'0x00474E57',name:'FUN_00474e57',status:'partial',
    evidence:'docs/native-main/pseudocode/00474e57.c'
  },
  (
    window:unknown,message:number,wParam:unknown,lParam:number,
    notification:NativeWindowNotification|undefined,
    host:NativeMainBattleWindowProcHost
  ):number=>{
    const wparam=Number(wParam)>>>0;
    if(message<6){
      if(message===5){
        host.windowSize(window,wParam,lParam);
        return host.defWindowProc(window,message,wParam,lParam);
      }
    }else if(message<0x22){
      if(message===0x21){
        if(host.runtimeActive()&&0x38<host.pointerY())return 2;
      }else if(message===0x14){
        return 0;
      }
    }else if(message<0x48){
      if(message===0x47){
        host.windowPositionChanged(window);
      }else if(message===0x24){
        host.minMaxInfo(window,lParam);
        return 0;
      }
    }else if(message<0xa4){
      if(message===0xa3){
        if(wparam===2&&(host.windowStyle(window)&0x10000)!==0x10000){
          return 0;
        }
      }else if(message===0x4e){
        if(notification?.code===-0x208){
          const tooltip=battleToolbarTooltip(notification.idFrom);
          if(tooltip!=='')host.setTooltip(notification.idFrom,tooltip);
        }
      }
    }else if(message<0x207){
      if(message<0x200){
        if(message===0x111){
          return host.dispatchCommand(window,wparam);
        }
        if(message===0x112){
          if(wparam===0xf020){
            host.minimize();
            if(host.isSmallMapVisible()){
              host.setSmallMapSuppressed(true);
              host.showSmallMap(false);
            }
          }else if(wparam===0xf030){
            host.maximize();
          }else if(wparam===0xf120){
            host.restore();
            if(host.isSmallMapSuppressed()){
              host.setSmallMapSuppressed(false);
              host.showSmallMap(true);
            }
          }
        }else if(message===0x113){
          host.endMenuLoop();
        }
      }else{
        host.pointerInput(window,message,lParam);
      }
    }else if(message===0x311){
      host.refresh(window);
    }else if(message===0x3b9){
      host.dialogHook(wParam,lParam);
    }else if(message===0x401){
      host.forwardToWindow(window,wParam,lParam);
    }
    return host.defWindowProc(window,message,wParam,lParam);
  }
);

/**
 * Original 0x474C59 battle command dispatch.
 *
 * The command ranges and order are kept verbatim. Dialog construction and
 * presentation remain host sinks, while command identity and guard branches
 * stay in the native function. Command 0x9C89 is the version-information
 * dialog opened from the APPMENU.
 */
export const nativeDispatchBattleCommand=defineNativeFunction(
  {
    address:'0x00474C59',name:'FUN_00474c59',status:'partial',
    evidence:'docs/native-main/pseudocode/00474c59.c'
  },
  (command:number,host:NativeBattleCommandHost):0=>{
    const value=command>>>0;
    if(value<0x66){
      if(value===0x65)host.save();
      return 0;
    }
    if(value<0x9c8a){
      if(value===0x9c89)host.versionInfo();
      else if(value===0x66)host.load();
      else if(value===0x68)host.close();
      else if(value===0x69)host.roster();
      else if(value===0x6a)host.victory();
      else if(value===0x6b)host.settings();
      else if(value===0x6c)host.smallMap();
      else if(value===0x6d)host.endTurn();
      else if(value===0x6e)host.nextUnexecutedUnit();
      return 0;
    }
    if(value===0x9cd3)host.itemOverview();
    else if(value===0x9cd6)host.terrainOverview();
    else if(value===0x9cd7)host.treasureCatalog();
    return 0;
  }
);

function simpleWindowProcedure(
  window:unknown,message:number,wParam:unknown,lParam:number,
  host:NativeWindowProcHost
):number{
  if(message===0x111){
    return host.defWindowProc(window,message,wParam,lParam);
  }
  return host.dispatch(window,message,wParam,lParam);
}

type SimpleNativeWindowProc=(
  window:unknown,message:number,wParam:unknown,lParam:number,
  host:NativeWindowProcHost
)=>number;

const soldierFaceWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeSoldierFaceWindowProc=defineNativeFunction(
  {address:'0x0046032B',name:'FUN_0046032b',status:'partial',
    evidence:'docs/native-main/pseudocode/0046032b.c'},
  soldierFaceWindowProc
);
const soldierCharWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeSoldierCharWindowProc=defineNativeFunction(
  {address:'0x00460376',name:'FUN_00460376',status:'partial',
    evidence:'docs/native-main/pseudocode/00460376.c'},
  soldierCharWindowProc
);
const weatherWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeWeatherWindowProc=defineNativeFunction(
  {address:'0x00460511',name:'FUN_00460511',status:'partial',
    evidence:'docs/native-main/pseudocode/00460511.c'},
  weatherWindowProc
);
const effectWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeEffectWindowProc=defineNativeFunction(
  {address:'0x0046055C',name:'FUN_0046055c',status:'partial',
    evidence:'docs/native-main/pseudocode/0046055c.c'},
  effectWindowProc
);
const influenceWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeInfluenceWindowProc=defineNativeFunction(
  {address:'0x004605A7',name:'FUN_004605a7',status:'partial',
    evidence:'docs/native-main/pseudocode/004605a7.c'},
  influenceWindowProc
);
const namePutWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeNamePutWindowProc=defineNativeFunction(
  {address:'0x004605F2',name:'FUN_004605f2',status:'partial',
    evidence:'docs/native-main/pseudocode/004605f2.c'},
  namePutWindowProc
);
const practiceWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativePracticeWindowProc=defineNativeFunction(
  {address:'0x0046063D',name:'FUN_0046063d',status:'partial',
    evidence:'docs/native-main/pseudocode/0046063d.c'},
  practiceWindowProc
);
const mgcEffectWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeMgcEffectWindowProc=defineNativeFunction(
  {address:'0x00460688',name:'FUN_00460688',status:'partial',
    evidence:'docs/native-main/pseudocode/00460688.c'},
  mgcEffectWindowProc
);
const mgcInfluenceWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeMgcInfluenceWindowProc=defineNativeFunction(
  {address:'0x004606D3',name:'FUN_004606d3',status:'partial',
    evidence:'docs/native-main/pseudocode/004606d3.c'},
  mgcInfluenceWindowProc
);
const pracMesBoxWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativePracMesBoxWindowProc=defineNativeFunction(
  {address:'0x0046071E',name:'FUN_0046071e',status:'partial',
    evidence:'docs/native-main/pseudocode/0046071e.c'},
  pracMesBoxWindowProc
);
const tokugiEffWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeTokugiEffWindowProc=defineNativeFunction(
  {address:'0x00460769',name:'FUN_00460769',status:'partial',
    evidence:'docs/native-main/pseudocode/00460769.c'},
  tokugiEffWindowProc
);
const tokugiInfWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeTokugiInfWindowProc=defineNativeFunction(
  {address:'0x004607B4',name:'FUN_004607b4',status:'partial',
    evidence:'docs/native-main/pseudocode/004607b4.c'},
  tokugiInfWindowProc
);
const hexMapNameWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeHexMapNameWindowProc=defineNativeFunction(
  {address:'0x00460295',name:'FUN_00460295',status:'partial',
    evidence:'docs/native-main/pseudocode/00460295.c'},
  hexMapNameWindowProc
);
const hexTurnNameWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeHexTurnNameWindowProc=defineNativeFunction(
  {address:'0x004602E0',name:'FUN_004602e0',status:'partial',
    evidence:'docs/native-main/pseudocode/004602e0.c'},
  hexTurnNameWindowProc
);

export interface NativeSmallMapWindowProcHost extends NativeWindowProcHost {
  showWindow(window:unknown,visible:boolean):void;
  canHandleSmallMapInput():boolean;
  canAcceptBattleMapInput():boolean;
  mouseMove(window:unknown,lParam:number):void;
  leftButtonDown(window:unknown,lParam:number):void;
  leftButtonUp(window:unknown):void;
  refresh(window:unknown):void;
}

/** Original 0x4603C1 SmallMap window procedure. */
export const nativeSmallMapWindowProc=defineNativeFunction(
  {
    address:'0x004603C1',name:'FUN_004603c1',status:'partial',
    evidence:'docs/native-main/pseudocode/004603c1.c'
  },
  (
    window:unknown,message:number,wParam:unknown,lParam:number,
    host:NativeSmallMapWindowProcHost
  ):number=>{
    if(message<0x11){
      if(message===0x10||message===2){
        host.showWindow(window,false);
        return 0;
      }
    }else if(message<0x201){
      if(message===0x200){
        if(((Number(wParam)>>>0)&1)!==0&&host.canHandleSmallMapInput()){
          host.mouseMove(window,lParam);
        }
      }else if(message===0x111){
        if((Number(wParam)>>>0)===0x9cbd)host.showWindow(window,false);
        return host.defWindowProc(window,message,wParam,lParam);
      }
    }else if(message===0x201){
      if(host.canAcceptBattleMapInput()&&host.canHandleSmallMapInput()){
        host.leftButtonDown(window,lParam);
      }
    }else if(message===0x202){
      host.leftButtonUp(window);
    }else if(message===0x311){
      host.refresh(window);
    }
    return host.dispatch(window,message,wParam,lParam);
  }
);

export interface NativeUnitSelectorWindowProcHost extends NativeWindowProcHost {
  session:unknown|undefined;
  capturedWindow():unknown;
  dragMove(session:unknown,x:number,y:number):void;
  hover(session:unknown,x:number,y:number):number;
  select(session:unknown,index:number):void;
  leftButtonDown(session:unknown|undefined,x:number,y:number):void;
  release(session:unknown,x:number,y:number):void;
  cancel(session:unknown):void;
  currentSelection(session:unknown):number;
  commit(session:unknown,index:number):void;
  hoverLost(session:unknown):void;
  leftButtonUp(session:unknown):void;
}

function packPoint(lParam:number):[number,number]{
  return [lParam&0xffff,Math.trunc(lParam/0x10000)&0xffff];
}

/** Original 0x45F201 ButaiSlct window procedure. */
export const nativeButaiSlctWindowProc=defineNativeFunction(
  {
    address:'0x0045F201',name:'FUN_0045f201',status:'partial',
    evidence:'docs/native-main/pseudocode/0045f201.c'
  },
  (
    window:unknown,message:number,wParam:unknown,lParam:number,
    host:NativeUnitSelectorWindowProcHost
  ):number=>{
    if(message<0x201){
      if(message===0x200){
        const session=host.session;
        if(session!==undefined){
          const [x,y]=packPoint(lParam);
          if(host.capturedWindow()===window){
            host.dragMove(session,x,y);
          }else{
            const index=host.hover(session,x,y)&255;
            host.select(session,index);
          }
        }
      }else if(message===0x111){
        host.defWindowProc(window,message,wParam,lParam);
        return 0;
      }
    }else if(message===0x201){
      const [x,y]=packPoint(lParam);
      host.leftButtonDown(host.session,x,y);
    }else if(message===0x202){
      const session=host.session;
      if(session!==undefined){
        const [x,y]=packPoint(lParam);
        if(host.capturedWindow()===window){
          host.release(session,x,y);
        }else{
          host.cancel(session);
          const index=host.currentSelection(session)&255;
          if(index!==0xff)host.commit(session,index);
        }
      }
    }else if(message===0x205){
      if(host.session!==undefined)host.hoverLost(host.session);
    }else if(message===0x215){
      host.release(host.session!,0xffff,0xffff);
    }
    return host.dispatch(window,message,wParam,lParam);
  }
);

/** Original 0x45F427 GoButaiSlct window procedure. */
export const nativeGoButaiSlctWindowProc=defineNativeFunction(
  {
    address:'0x0045F427',name:'FUN_0045f427',status:'partial',
    evidence:'docs/native-main/pseudocode/0045f427.c'
  },
  (
    window:unknown,message:number,wParam:unknown,lParam:number,
    host:NativeUnitSelectorWindowProcHost
  ):number=>{
    if(message===0x111){
      host.defWindowProc(window,message,wParam,lParam);
      return 0;
    }
    if(message===0x200){
      const session=host.session;
      if(session!==undefined){
        const [x,y]=packPoint(lParam);
        const index=host.hover(session,x,y)&255;
        host.select(session,index);
      }
    }else if(message===0x202){
      const session=host.session;
      if(session!==undefined){
        host.cancel(session);
        const index=host.currentSelection(session)&255;
        if(index!==0xff)host.commit(session,index);
      }
    }else if(message===0x205){
      if(host.session!==undefined)host.hoverLost(host.session);
    }
    return host.dispatch(window,message,wParam,lParam);
  }
);

export interface NativeDestroyableWindowState {
  window:unknown;
  field0c:unknown;
  field10:unknown;
}

export interface NativeDestroyableWindowHost {
  destroyWindow(window:unknown):void;
}

/**
 * Original 0x46364F window teardown. DestroyWindow runs before both embedded
 * handle/state dwords are cleared to zero.
 */
export const nativeDestroyEmbeddedWindow=defineNativeFunction(
  {
    address:'0x0046364F',name:'FUN_0046364f',
    evidence:'docs/native-main/pseudocode/0046364f.c'
  },
  (
    state:NativeDestroyableWindowState,host:NativeDestroyableWindowHost
  ):void=>{
    host.destroyWindow(state.window);
    state.field0c=0;
    state.field10=0;
  }
);
