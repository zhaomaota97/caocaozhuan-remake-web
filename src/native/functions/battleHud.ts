import {defineNativeFunction} from '../registry';
import battleHeaderPatterns from '../../../data/mappings/native-battle-header-patterns.json';
import {
  nativeReadFirstDwordAlt,nativeSceneGlobalPointer
} from './miscNativeFunctions';
import {
  nativeBeginPresentationFrame,nativeEndPresentationFrame,
  type NativeFrameNestingDependencies,type NativeFrameNestingState
} from './frameResource';
import {nativeSetRecordDword00_455d93} from './recordLeaves';
import {
  nativeDialogDword14,nativeDialogDword18,
  nativeDialogDword1c,nativeDialogDword20,
  nativeDialogDword24,nativeDialogDword28,
  nativeDialogDword2c,nativeDialogDword30,nativeDialogDword34,
  nativeDialogDword38,nativeDialogDword40,
  nativeDialogSetDword04b,
  nativeDialogSetDword08b,nativeDialogSetDword0c,
  nativeDialogSetDword10,nativeDialogSetDword14,
  nativeDialogSetDword18,nativeDialogSetDword1c,
  nativeDialogSetDword20,nativeDialogSetDword24,nativeDialogSetDword28,
  nativeDialogSetDword2c,nativeDialogSetDword30,
  nativeDialogSetDword34,nativeDialogSetDword38,
  type NativeRecord
} from './recordFields';
import {nativeMemCopy} from './crtMemory';
import type {NativeUnitInfoMessageHost} from './unitInfo';
import {nativeCopyBattleMessageBlock} from './wrapperFunctions';

const NATIVE_MY_PHASE=Uint8Array.of(
  0xce,0xd2,0xbe,0xfc,0xbd,0xd7,0xb6,0xce,0
);
const NATIVE_ENEMY_PHASE=Uint8Array.of(
  0xb5,0xd0,0xbe,0xfc,0xbd,0xd7,0xb6,0xce,0
);
const NATIVE_FINAL_TURN=Uint8Array.of(
  0xd7,0xee,0xd6,0xd5,0xbb,0xd8,0xba,0xcf,0
);

export interface NativeBattlePhaseTransitionState {
  bytes:Uint8Array;
  view:NativeRecord;
}

export interface NativeBattlePhaseTransitionHost {
  call(address:string,...args:unknown[]):unknown|Promise<unknown>;
  pumpOne():void|Promise<void>;
  clientRect():NativeBattleWindowRect;
  actorRecord(slot:number):unknown;
}

function nativeTurnLabel(turnValue:number):Uint8Array{
  const value=(turnValue&0xff).toString().padStart(2,' ');
  return Uint8Array.of(
    0xb5,0xda,...Array.from(value,character=>character.charCodeAt(0)),
    0xbb,0xd8,0xba,0xcf,0
  );
}

/**
 * Original 0x44AC28 battle-phase transition controller.
 *
 * The first sweep progressively reveals every map column. The native frame
 * then paints the friendly/enemy phase band and, for the friendly path, either
 * `第%2u回合` or `最终回合`. Zero phase flag clears all 0x73 battle actors to
 * state six, refreshes the minimap, then sweeps back in reverse.
 */
export const nativePresentBattlePhaseTransition44ac28=defineNativeFunction(
  {
    address:'0x0044AC28',name:'FUN_0044ac28',
    evidence:
      'docs/native-main/pseudocode/0044ac28.c; ' +
      'battlefield sweep, border drawing, text rasterization, message pumping ' +
      'and actor-table resets are explicit host calls'
  },
  async (
    state:NativeBattlePhaseTransitionState,turnValue:number,
    enemyPhaseValue:number,resetActorsValue:number,
    host:NativeBattlePhaseTransitionHost
  ):Promise<void>=>{
    const viewWidth=Number(nativeDialogDword14(state.view));
    const viewHeight=Number(nativeDialogDword18(state.view));
    const columns=Math.trunc(viewWidth/0x30)&0xff;
    const rows=Math.trunc(viewHeight/0x30)&0xff;
    const enemy=enemyPhaseValue!==0;
    const phaseLabel=enemy?NATIVE_ENEMY_PHASE:NATIVE_MY_PHASE;
    host.call('451cea','4b4250',(enemy?0x12:0)+0x2d);

    if(!enemy){
      for(let column=0;column<columns;column++){
        await host.pumpOne();
        host.call('453b48',state,column,0,1,rows);
      }
    }else{
      for(let column=columns;column!==0;column=(column-1)&0xff){
        await host.pumpOne();
        host.call('453b48',state,(column-1)&0xff,0,1,rows);
      }
    }

    const scaledWidth=columns*0x30;
    const panelSize=scaledWidth<0x3c0
      ?(scaledWidth<0x2d0?0x30:0x40)
      :0x40;
    let rect=host.clientRect();
    host.call('41e5db');
    host.call(
      '41ecf8',rect.left,rect.top,rect.right,rect.bottom,
      panelSize,2,(enemy?0x10:0)+0x2a,phaseLabel,1
    );
    host.call(
      '41ecf8',rect.left,rect.top,rect.right,rect.bottom,
      panelSize,1,(enemy?0x11:0)+0x24,phaseLabel,1
    );
    host.call('47d239',4,0x12,0);
    host.call(
      '41e9b4',rect,Math.trunc(panelSize/2),panelSize,phaseLabel,1,0,0
    );
    host.call('41e5f6');

    if(!enemy){
      host.call('403340','4b1b18',10);
      await host.call('42c4e0');
      rect={...rect,top:rect.top+0x10+panelSize*2};
      const turn=turnValue&0xff;
      const label=turn<(state.bytes[3]??0)
        ?nativeTurnLabel(turn)
        :NATIVE_FINAL_TURN;
      host.call('41e5db');
      host.call(
        '41ecf8',rect.left,rect.top,rect.right,rect.bottom,
        panelSize,2,0x1f,label,1
      );
      host.call(
        '41ecf8',rect.left,rect.top,rect.right,rect.bottom,
        panelSize,1,0x18,label,1
      );
      host.call('47d239',4,0x12,0);
      host.call(
        '41e9b4',rect,Math.trunc(panelSize/2),panelSize,label,1,0,0
      );
      host.call('41e5f6');
    }
    host.call('403340','4b1b18',0x14);
    await host.call('42c4e0');

    if(resetActorsValue===0){
      for(let slot=0;slot<0x73;slot++){
        const actor=host.actorRecord(slot);
        host.call('406690',actor,6);
      }
    }
    host.call('44a88a',state);
    host.call('451dab','4b4250');
    if(!enemy){
      for(let column=0;column<columns;column++){
        await host.pumpOne();
        host.call('453b48',state,column,0,1,rows);
      }
    }else{
      for(let column=columns;column!==0;column=(column-1)&0xff){
        await host.pumpOne();
        host.call('453b48',state,(column-1)&0xff,0,1,rows);
      }
    }
  }
);

export type NativeBattleHudWindow=
  'main'|'map-name'|'turn-name'|'small-map';

export interface NativeBattleHudRefreshInput<Window=NativeBattleHudWindow> {
  target:Window;
  mainWindow:Window;
  mapName:Window;
  turnName:Window;
  smallMap:Window;
  dependencies:{
    invalidate(window:Window):void;
    update(window:Window):void;
  };
}

export interface NativeBattleWindowHost {
  minimize():void;
  restore():void;
  maximize():void;
}

export type NativeBattleWindowMediaEvent=
  |'mci-close'|'cd-pause'|'sound-silence'
  |'sound-replay'|'cd-resume'|'mci-play';

export interface NativeBattleWindowMinimizeHost extends NativeBattleWindowHost {
  nativeCloseMciDeviceWrapper41f8ba():void;
  nativePauseCdAudio4744fb():void;
  nativeSilenceBusySound47471e():void;
}

export interface NativeBattleWindowRestoreHost extends NativeBattleWindowHost {
  nativeReplayPendingSound47473c():void;
  nativeResumeCdAudio474516():void;
  nativePlayMciParentWindow41f8c9():void;
}

export interface NativeBattleWindowRect {
  left:number;
  top:number;
  right:number;
  bottom:number;
}

export interface NativeBattleWindowMetricsHost {
  systemMetric(index:number):number;
  workArea():NativeBattleWindowRect;
  adjustWindowRect(
    rect:NativeBattleWindowRect,style:number,menu:boolean
  ):NativeBattleWindowRect;
}

export interface NativeMinMaxInfoState {
  maxSizeWidth:number;
  maxSizeHeight:number;
  maxPositionX?:number;
  maxPositionY?:number;
  maxTrackWidth:number;
  maxTrackHeight:number;
  minTrackWidth:number;
  minTrackHeight:number;
}

export interface NativeBattleWindowView {
  bytes:Uint8Array;
}

export interface NativeBattleWindowSizingState {
  surfaceIndex:number;
  disabled:boolean;
  desiredClientWidth:number;
  desiredClientHeight:number;
  flags:number;
  windows:unknown[];
  maximumClientWidth:number[];
  maximumClientHeight:number[];
}

export interface NativeBattleWindowSizingHost {
  workArea():NativeBattleWindowRect|undefined;
  systemMetric(index:number):number;
  setWindowPosition(
    window:unknown,x:number,y:number,width:number,height:number,flags:number
  ):void;
  clientRect(window:unknown):NativeBattleWindowRect;
  windowRect(window:unknown):NativeBattleWindowRect;
  moveWindow(
    window:unknown,x:number,y:number,width:number,height:number,
    repaint:boolean
  ):void;
}

/**
 * Original 0x47EC82 client-size convergence and screen placement.
 *
 * Window-client deltas are folded back into the requested outer size until the
 * client rectangle matches or stops changing. Centered placement applies only
 * when flag bit 0 is set; bit 15 clamps the outer rectangle to the work area.
 */
export const nativeConvergeBattleWindowSize=defineNativeFunction(
  {
    address:'0x0047EC82',
    name:'FUN_0047ec82',
    evidence:'docs/native-main/pseudocode/0047ec82.c'
  },
  (
    state:NativeBattleWindowSizingState,
    host:NativeBattleWindowSizingHost
  ):void=>{
    if(state.disabled)return;
    const index=state.surfaceIndex;
    const window=state.windows[index];
    if(window===undefined){
      throw new RangeError(`Native battle window ${index} is missing`);
    }
    const work=host.workArea();
    const screenWidth=work?.right??host.systemMetric(0);
    const screenHeight=work?.bottom??host.systemMetric(1);
    const requestedWidth=Math.min(
      state.desiredClientWidth,state.maximumClientWidth[index]??0
    );
    const requestedHeight=Math.min(
      state.desiredClientHeight,state.maximumClientHeight[index]??0
    );
    let outerWidth=requestedWidth;
    let outerHeight=requestedHeight;
    let previousWidth=-1,previousHeight=-1;
    for(;;){
      host.setWindowPosition(window,0,0,outerWidth,outerHeight,6);
      const client=host.clientRect(window);
      if(
        client.right===state.desiredClientWidth
        &&client.bottom===state.desiredClientHeight
      )break;
      if(client.right===previousWidth&&client.bottom===previousHeight)break;
      previousWidth=client.right;
      previousHeight=client.bottom;
      outerWidth+=state.desiredClientWidth-client.right;
      outerHeight+=state.desiredClientHeight-client.bottom;
    }
    const rect={...host.windowRect(window)};
    const windowWidth=rect.right-rect.left;
    const windowHeight=rect.bottom-rect.top;
    if((state.flags&1)===0){
      if((state.flags&0x8000)!==0){
        if(screenWidth<rect.right)rect.left=screenWidth-windowWidth;
        if(screenHeight<rect.bottom)rect.top=screenHeight-windowHeight;
      }
    }else{
      rect.left=Math.trunc((screenWidth-windowWidth)/2);
      rect.top=Math.trunc((screenHeight-windowHeight)/2);
    }
    host.moveWindow(
      window,rect.left,rect.top,windowWidth,windowHeight,true
    );
  }
);

/** Original 0x47B75A centered normal battle-window rectangle. */
export const nativeBattleNormalWindowRect=defineNativeFunction(
  {
    address:'0x0047B75A',name:'FUN_0047b75a',
    evidence:'docs/native-main/pseudocode/0047b75a.c'
  },
  (
    view:NativeBattleWindowView,
    host:NativeBattleWindowMetricsHost
  ):NativeBattleWindowRect=>{
    const chrome=
      host.systemMetric(0x37)+host.systemMetric(4)+nativeDialogDword40(view);
    const work=host.workArea();
    const workWidth=work.right-work.left;
    const workHeight=work.bottom-work.top;
    const minimumWidth=Math.max(0x280,workWidth);
    let local40=nativeDialogDword2c(view);
    local40=local40<minimumWidth?local40:minimumWidth;
    let widthLimit:number;
    if(local40<0x501){
      const local4c=Math.max(0x280,workWidth);
      const available=nativeDialogDword2c(view);
      widthLimit=available<local4c?available:local4c;
    }else{
      widthLimit=0x500;
    }
    const minimumHeight=Math.max(0x1e0,workHeight);
    let local5c=nativeDialogDword30(view);
    local5c=local5c<minimumHeight?local5c:minimumHeight;
    let heightLimit:number;
    if(local5c<0x401){
      const local68=Math.max(0x1e0,workHeight);
      const available=nativeDialogDword30(view);
      heightLimit=available<local68?available:local68;
    }else{
      heightLimit=0x400;
    }
    const mapWidth=nativeDialogDword34(view);
    const width=mapWidth<Math.trunc(widthLimit/0x30)*0x30
      ?mapWidth:Math.trunc(widthLimit/0x30)*0x30;
    const mapHeight=nativeDialogDword38(view);
    const availableHeight=Math.trunc((heightLimit-chrome)/0x30)*0x30;
    const contentHeight=mapHeight<availableHeight?mapHeight:availableHeight;
    const height=chrome+contentHeight;
    const adjusted=host.adjustWindowRect(
      {left:0,top:0,right:width,bottom:height},0x23f0000,false
    );
    let offsetX=Math.trunc(
      (widthLimit-adjusted.right+adjusted.left)/2
    );
    let offsetY=Math.trunc(
      (heightLimit-adjusted.bottom+adjusted.top)/2
    );
    if(offsetX<0)offsetX=0;
    if(offsetY<0)offsetY=0;
    return{
      left:adjusted.left+offsetX+work.left,
      top:offsetY+work.top,
      right:adjusted.right+offsetX+work.left,
      bottom:adjusted.bottom+(offsetY+work.top)-adjusted.top
    };
  }
);

/** Original 0x47BAC7 maximum-track window rectangle. */
export const nativeBattleMaximumWindowRect=defineNativeFunction(
  {
    address:'0x0047BAC7',name:'FUN_0047bac7',
    evidence:'docs/native-main/pseudocode/0047bac7.c'
  },
  (
    view:NativeBattleWindowView,
    host:NativeBattleWindowMetricsHost
  ):NativeBattleWindowRect=>{
    let height=
      host.systemMetric(0x37)+host.systemMetric(4)+nativeDialogDword40(view);
    const screenHeight=host.systemMetric(1);
    const available=Math.trunc((screenHeight-height)/0x30)*0x30;
    height+=height+0x180<height+available?0x180:available;
    return host.adjustWindowRect(
      {left:0,top:0,right:0x270,bottom:height},0x23f0000,false
    );
  }
);

/**
 * Original 0x47BDE5 WM_GETMINMAXINFO writer. `window` and platform metrics are
 * host adapters; all remembered-size, clamping, centering and MINMAXINFO field
 * writes retain the native two-branch control flow.
 */
export const nativeBattleWindowMinMaxInfo=defineNativeFunction(
  {
    address:'0x0047BDE5',name:'FUN_0047bde5',
    evidence:'docs/native-main/pseudocode/0047bde5.c'
  },
  (
    view:NativeBattleWindowView,
    window:unknown,
    output:NativeMinMaxInfoState,
    host:NativeBattleWindowMetricsHost&{
      windowStyle(window:unknown):number;
    }
  ):void=>{
    if(nativeReadFirstDwordAlt(view)===0){
      const adjusted=host.adjustWindowRect(
        {
          left:0,top:0,
          right:nativeDialogDword14(view)-1,
          bottom:nativeDialogDword18(view)-1
        },
        host.windowStyle(window),true
      );
      const width=adjusted.right-adjusted.left+1;
      const height=adjusted.bottom-adjusted.top+1;
      output.maxTrackWidth=width;
      output.maxTrackHeight=height;
      output.maxSizeWidth=width;
      output.maxSizeHeight=height;
      output.minTrackWidth=output.maxSizeWidth;
      output.minTrackHeight=output.maxSizeHeight;
      return;
    }
    const normal=nativeBattleNormalWindowRect(view,host);
    const maximum=nativeBattleMaximumWindowRect(view,host);
    output.maxTrackWidth=maximum.right-maximum.left;
    output.maxTrackHeight=maximum.bottom-maximum.top+1;
    output.maxSizeWidth=normal.right-normal.left;
    output.maxSizeHeight=normal.bottom-normal.top+1;
    output.maxPositionX=normal.left;
    output.maxPositionY=normal.top;
    output.minTrackWidth=output.maxSizeWidth;
    output.minTrackHeight=output.maxSizeHeight;
  }
);

/** Original 0x47B739 view source-width and source-height writes. */
export const nativeSetBattleWindowSourceSize=defineNativeFunction(
  {
    address:'0x0047B739',name:'FUN_0047b739',status:'ported',
    evidence:'docs/native-main/pseudocode/0047b739.c'
  },
  (view:NativeBattleWindowView,width:number,height:number):void=>{
    nativeDialogSetDword2c(view,width);
    nativeDialogSetDword30(view,height);
  }
);

export interface NativeResetBattleWindowHost {
  screenWidth:number;
  screenHeight:number;
  isIconic():boolean;
  isZoomed():boolean;
  showWindow(command:number):void;
  restoreWindow():void;
  windowStyle():number;
  setWindowStyle(style:number):void;
  adjustWindowRect(
    rect:NativeBattleWindowRect,style:number,menu:boolean
  ):NativeBattleWindowRect;
  nativeConvergeBattleWindowSize47ec82(
    width:number,height:number
  ):void;
  nativeSetSurfaceClip47d281(width:number,height:number):void;
  resizeToolbar(width:number,height:number):void;
  setWindowTitle(title:string):void;
  updateWindow():void;
}

/**
 * Original 0x47B4F7 restore/reinitialize window transaction.
 *
 * The function restores iconic/zoomed state, clears the camera, clamps and
 * writes source/render dimensions, updates the overlapped-window style,
 * recomputes main and toolbar sizes, restores the native title and updates the
 * window. HWND operations remain typed host sinks.
 */
export const nativeResetBattleWindow=defineNativeFunction(
  {
    address:'0x0047B4F7',name:'FUN_0047b4f7',
    evidence:'docs/native-main/pseudocode/0047b4f7.c'
  },
  (view:NativeBattleWindowView,host:NativeResetBattleWindowHost):void=>{
    if(host.isIconic())host.showWindow(9);
    if(host.isZoomed())host.restoreWindow();
    nativeDialogSetDword04b(view,0);
    nativeDialogSetDword08b(view,0);
    const sourceWidth=nativeDialogDword2c(view);
    nativeDialogSetDword24(
      view,sourceWidth<host.screenWidth?sourceWidth:host.screenWidth
    );
    const sourceHeight=nativeDialogDword30(view);
    nativeDialogSetDword28(
      view,sourceHeight<host.screenHeight?sourceHeight:host.screenHeight
    );
    nativeDialogSetDword34(view,host.screenWidth);
    nativeDialogSetDword38(view,host.screenHeight);
    nativeDialogSetDword14(view,host.screenWidth);
    nativeDialogSetDword18(view,host.screenHeight-0x28);
    nativeSetRecordDword00_455d93(view,0);
    host.setWindowStyle((host.windowStyle()&0xffcaffff)|0x20000);
    const adjusted=host.adjustWindowRect({
      left:0,top:0,
      right:nativeDialogDword24(view)-1,
      bottom:nativeDialogDword28(view)-0x29
    },0x23f0000,false);
    const width=adjusted.right-adjusted.left+1;
    const height=adjusted.bottom-adjusted.top+1;
    host.nativeConvergeBattleWindowSize47ec82(width,height);
    host.nativeSetSurfaceClip47d281(
      nativeDialogDword14(view),nativeDialogDword18(view)
    );
    host.resizeToolbar(width,height);
    host.setWindowTitle('\u4e09\u56fd\u5fd7\u66f9\u64cd\u4f20');
    host.updateWindow();
  }
);

/** Original 0x47BD26 minimize system-command branch. */
export const nativeMinimizeBattleWindow=defineNativeFunction(
  {
    address:'0x0047BD26',name:'FUN_0047bd26',
    evidence:'docs/native-main/pseudocode/0047bd26.c'
  },
  (
    view:NativeBattleWindowView,host:NativeBattleWindowMinimizeHost
  ):void=>{
    host.nativeCloseMciDeviceWrapper41f8ba();
    host.nativePauseCdAudio4744fb();
    host.nativeSilenceBusySound47471e();
    nativeDialogSetDword1c(view,nativeDialogDword14(view));
    nativeDialogSetDword20(view,nativeDialogDword18(view));
    host.minimize();
  }
);

/** Original 0x47BD9D restore system-command branch. */
export const nativeRestoreBattleWindow=defineNativeFunction(
  {
    address:'0x0047BD9D',name:'FUN_0047bd9d',
    evidence:'docs/native-main/pseudocode/0047bd9d.c'
  },
  (
    view:NativeBattleWindowView,host:NativeBattleWindowRestoreHost
  ):void=>{
    nativeDialogSetDword14(view,nativeDialogDword1c(view));
    nativeDialogSetDword18(view,nativeDialogDword20(view));
    host.nativeReplayPendingSound47473c();
    host.nativeResumeCdAudio474516();
    host.nativePlayMciParentWindow41f8c9();
    host.restore();
  }
);

/** Original 0x47BD6E restore of the view extents used for renderer sizing. */
export const nativeRestoreBattleViewExtent=defineNativeFunction(
  {
    address:'0x0047BD6E',name:'FUN_0047bd6e',
    evidence:'docs/native-main/pseudocode/0047bd6e.c'
  },
  (view:NativeBattleWindowView):void=>{
    nativeDialogSetDword1c(view,nativeDialogDword14(view));
    nativeDialogSetDword20(view,nativeDialogDword18(view));
  }
);

/** Original 0x47B410 0x30-grid battlefield viewport geometry update. */
export const nativeSetBattleViewGeometry=defineNativeFunction(
  {
    address:'0x0047B410',name:'FUN_0047b410',
    evidence:'docs/native-main/pseudocode/0047b410.c; Ekd5.exe:0x48E858'
  },
  (view:NativeBattleWindowView,left:number,top:number):void=>{
    const alignedLeft=(Math.trunc((left|0)/0x30)*0x30)|0;
    const alignedBottom=(
      Math.trunc(((top|0)-0x28)/0x30)*0x30+0x28
    )|0;
    nativeDialogSetDword2c(view,alignedLeft);
    nativeDialogSetDword24(view,alignedLeft);
    nativeDialogSetDword34(view,alignedLeft);
    nativeDialogSetDword30(view,alignedBottom);
    nativeDialogSetDword28(view,alignedBottom);
    nativeDialogSetDword38(view,alignedBottom);
    nativeDialogSetDword0c(view,0);
    nativeDialogSetDword10(view,0);
    nativeSetRecordDword00_455d93(view,0);
    nativeDialogSetDword14(view,0x280);
    const height=(top|0)<0x1e0?(top|0):0x1e0;
    nativeDialogSetDword18(view,height-0x28);
  }
);

/** Original 0x47BC6B maximize command. */
export const nativeMaximizeBattleWindow=defineNativeFunction(
  {
    address:'0x0047BC6B',name:'FUN_0047bc6b',
    evidence:'docs/native-main/pseudocode/0047bc6b.c'
  },
  (host:NativeBattleWindowHost):void=>host.maximize()
);

/**
 * Original 0x47257E redraw pump. It always invalidates and updates the target
 * first, then repeats the pair for map name, turn name and small map when the
 * target is the main battle window.
 */
export const nativeRefreshBattleHud=defineNativeFunction(
  {
    address:'0x0047257E',
    name:'FUN_0047257e',
    evidence:'docs/native-main/pseudocode/0047257e.c'
  },
  <Window>(input:NativeBattleHudRefreshInput<Window>):void=>{
    const {dependencies}=input;
    dependencies.invalidate(input.target);
    dependencies.update(input.target);
    if(input.target!==input.mainWindow)return;
    dependencies.invalidate(input.mapName);
    dependencies.update(input.mapName);
    dependencies.invalidate(input.turnName);
    dependencies.update(input.turnName);
    dependencies.invalidate(input.smallMap);
    dependencies.update(input.smallMap);
  }
);

export const NATIVE_BATTLE_HUD_CHILD_WINDOW_COUNT=0x15;

export interface NativeBattleHudControl {
  index:number;
  windowClass:string;
  x:number;
  y:number;
  width:number;
  height:number;
}

/**
 * The tuple order and rectangles are read directly from Ekd5.exe:
 * class pointers at VA 0x48E4C8 and the 21 records at VA 0x4867F0.
 */
export const NATIVE_BATTLE_HUD_CONTROLS:readonly NativeBattleHudControl[]=[
  {index:0,windowClass:'SoldierFace',x:0,y:0,width:64,height:80},
  {index:1,windowClass:'SoldierChar',x:0,y:0,width:48,height:48},
  {index:2,windowClass:'SmallMap',x:0,y:0,width:288,height:240},
  {index:3,windowClass:'Weather',x:0,y:0,width:216,height:50},
  {index:4,windowClass:'Effect',x:0,y:0,width:64,height:64},
  {index:5,windowClass:'Influence',x:0,y:0,width:64,height:64},
  {index:6,windowClass:'ButaiSlct',x:0,y:0,width:400,height:296},
  {index:7,windowClass:'GoButaiSlct',x:0,y:0,width:400,height:128},
  {index:8,windowClass:'NamePut',x:0,y:0,width:112,height:20},
  {index:9,windowClass:'Practice',x:0,y:0,width:288,height:144},
  {index:10,windowClass:'MgcEffect',x:0,y:0,width:64,height:64},
  {index:11,windowClass:'MgcInfluence',x:0,y:0,width:64,height:64},
  {index:12,windowClass:'PracMesBox',x:0,y:0,width:288,height:112},
  {index:13,windowClass:'TokugiEff',x:0,y:0,width:64,height:64},
  {index:14,windowClass:'TokugiInf',x:0,y:0,width:64,height:64},
  {index:15,windowClass:'SoldierFace',x:0,y:0,width:64,height:80},
  {index:16,windowClass:'Effect',x:0,y:0,width:64,height:64},
  {index:17,windowClass:'HexMapName',x:32,y:34,width:160,height:17},
  {index:18,windowClass:'HexTurnName',x:240,y:34,width:176,height:17},
  {index:19,windowClass:'HexTurnName',x:0,y:0,width:436,height:100},
  {index:20,windowClass:'HexTurnName',x:0,y:0,width:1,height:1}
];

function hudControl(index:number):NativeBattleHudControl{
  const control=NATIVE_BATTLE_HUD_CONTROLS[index];
  if(!control)throw new RangeError(`Missing native battle HUD control ${index}`);
  return control;
}

export const NATIVE_BATTLE_HUD_LAYOUT={
  smallMap:hudControl(2),
  weather:hudControl(3),
  mapName:hudControl(17),
  headerTurnName:hudControl(18),
  noticeTurnName:hudControl(19)
} as const;

/**
 * Runtime placement installed by 0x476063 after the 0x4867F0 controls are
 * created. The map and turn surfaces are reparented into the toolbar. The
 * recovered globals 0x486900..0x48691C contain (32,34,160,17),
 * (240,34,128,17), and the weather wrapper at (406,1,216,50).
 */
export const NATIVE_BATTLE_HUD_FULL_SURFACE_LAYOUT={
  mapName:{x:271,y:5,width:160,height:17},
  headerTurnName:{x:448,y:5,width:176,height:17},
  progress:{x:343,y:28,width:199,height:8},
  weather:{x:406,y:1,width:216,height:50}
} as const;
export const NATIVE_BATTLE_HUD_COMPACT_SURFACE_LAYOUT={
  mapName:{x:32,y:34,width:160,height:17},
  headerTurnName:{x:240,y:34,width:128,height:17},
  weather:{x:406,y:1,width:216,height:50}
} as const;
export const NATIVE_BATTLE_HUD_SURFACE_LAYOUT=
  NATIVE_BATTLE_HUD_FULL_SURFACE_LAYOUT;

export const NATIVE_BATTLE_TURN_FORMAT='回合数  %3d/%2d';

const NATIVE_BATTLE_HEADER_PATTERN_ROWS=18;
const NATIVE_BATTLE_HEADER_PATTERN_WIDTH=8;
const nativeBattleHeaderPattern=(value:string):Uint8Array=>
  Uint8Array.from(
    value.match(/../g)?.map(byte=>Number.parseInt(byte,16))??[]
  );
export const NATIVE_BATTLE_HEADER_BACKGROUND=nativeBattleHeaderPattern(
  battleHeaderPatterns.background.bytesHex
);
const NATIVE_BATTLE_HEADER_TURN_PROGRESS=nativeBattleHeaderPattern(
  battleHeaderPatterns.turnProgress.bytesHex
);
export const NATIVE_BATTLE_SIMPLE_PROGRESS_PATTERNS={
  low:nativeBattleHeaderPattern(
    battleHeaderPatterns.simpleProgress.low.bytesHex
  ),
  mid:nativeBattleHeaderPattern(
    battleHeaderPatterns.simpleProgress.mid.bytesHex
  ),
  high:nativeBattleHeaderPattern(
    battleHeaderPatterns.simpleProgress.high.bytesHex
  )
} as const;
export const NATIVE_BATTLE_DIALOGUE_PANEL={
  width:battleHeaderPatterns.dialoguePanel.width,
  height:battleHeaderPatterns.dialoguePanel.height,
  tile:nativeBattleHeaderPattern(
    battleHeaderPatterns.dialoguePanel.bytesHex
  ),
  indexColors:new Map(Object.entries(
    battleHeaderPatterns.dialoguePanel.indexColors
  ).map(([index,color])=>[Number(index),color as number[]]))
} as const;

/**
 * The wsprintfA input recovered at 0x48EBB0 for the renderer at 0x47631D.
 * Both arguments are truncated with `& 0xff` before wsprintfA.
 */
export const nativeFormatBattleTurnLabel=(
  currentTurn:number,turnLimit:number
):string=>{
  const current=String((currentTurn&0xff)).padStart(3,' ');
  const limit=String((turnLimit&0xff)).padStart(2,' ');
  return `回合数  ${current}/${limit}`;
};

export interface NativeBattleHeaderPaintHost {
  surfaceWidth:number;
  surfaceHeight:number;
  selectSurface(index:number):void;
  beginDrawing():void;
  setRenderMode(mode:number):void;
  setPattern(rowPitch:number,rowCount:number,pattern:Uint8Array):void;
  fillRectangle(
    x:number,y:number,width:number,height:number,operation:number
  ):void;
  setInk(foreground:number,first:number,second:number):void;
  measureText(text:string):number;
  setTextRed(value:number):void;
  setTextGreen(value:number):void;
  setTextBlue(value:number):void;
  moveText(x:number,y:number):void;
  drawText(text:string):void;
  mulDiv(value:number,numerator:number,denominator:number):number;
  endDrawing():void;
}

/** Original 0x47622D map-name surface renderer. */
export const nativeRenderBattleMapName=defineNativeFunction(
  {
    address:'0x0047622D',
    name:'FUN_0047622d',
    evidence:'docs/native-main/pseudocode/0047622d.c; Ekd5.exe:0x1B4C0'
  },
  (mapName:string,host:NativeBattleHeaderPaintHost):void=>{
    const halfWidth=Math.trunc(host.surfaceWidth/2);
    host.selectSurface(0x12);
    host.beginDrawing();
    host.setRenderMode(7);
    host.setPattern(
      NATIVE_BATTLE_HEADER_PATTERN_WIDTH,
      NATIVE_BATTLE_HEADER_PATTERN_ROWS,
      NATIVE_BATTLE_HEADER_BACKGROUND
    );
    host.fillRectangle(
      0,0,host.surfaceWidth-1,host.surfaceHeight-1,2
    );
    host.setInk(4,0x1f,0);
    const textUnits=host.measureText(mapName);
    host.setTextRed(4);
    host.moveText(
      ((halfWidth+((halfWidth>>31)&7))>>3)-(textUnits>>1),1
    );
    host.setTextGreen(0x12);
    host.setTextBlue(0);
    host.drawText(mapName);
    host.endDrawing();
    host.selectSurface(0);
  }
);

export interface NativeBattleNameState {
  index:Uint8Array;
  name:Uint8Array;
}

/**
 * Original 0x449E52 battle-name cache refresh.
 *
 * Scenario ids below 0x3A copy IMSG block 0xFA+id into a 0xCC-byte scratch
 * record, then copy its first 0x16 bytes to the native battle-name buffer.
 */
export const nativeRefreshBattleName449e52=defineNativeFunction(
  {
    address:'0x00449E52',name:'FUN_00449e52',
    evidence:
      'docs/native-main/pseudocode/00449e52.c; IMSG block contents are ' +
      'supplied by the host'
  },
  (
    state:NativeBattleNameState,host:NativeUnitInfoMessageHost
  ):void=>{
    const index=state.index[0]??0xff;
    if(index>=0x3a)return;
    const scratch=new Uint8Array(0xcc);
    nativeCopyBattleMessageBlock(scratch,index,host);
    nativeMemCopy(state.name,scratch,0x16);
  }
);

export interface NativeBattleNameRefreshHost
  extends NativeFrameNestingDependencies {
  mapName(bytes:Uint8Array):string;
  paint:NativeBattleHeaderPaintHost;
}

/**
 * Original 0x449EA4 battle-name surface refresh.
 */
export const nativeRefreshBattleNameSurface449ea4=defineNativeFunction(
  {
    address:'0x00449EA4',name:'FUN_00449ea4',
    evidence:
      'docs/native-main/pseudocode/00449ea4.c; 0x47622D rasterization is ' +
      'provided by the host'
  },
  (
    state:NativeBattleNameState,frame:NativeFrameNestingState,
    host:NativeBattleNameRefreshHost
  ):void=>{
    nativeBeginPresentationFrame(frame,host);
    nativeSceneGlobalPointer();
    nativeRenderBattleMapName(host.mapName(state.name),host.paint);
    nativeEndPresentationFrame(frame,host);
  }
);

/**
 * Original 0x47631D turn surface renderer. MARK.E5 0x1B4C0 supplies the base
 * pattern and 0x1B550 supplies the current/turn progress strip.
 */
export const nativeRenderBattleTurnName=defineNativeFunction(
  {
    address:'0x0047631D',
    name:'FUN_0047631d',
    evidence:'docs/native-main/pseudocode/0047631d.c; Ekd5.exe:0x1B550'
  },
  (
    currentTurn:number,turnLimit:number,host:NativeBattleHeaderPaintHost
  ):void=>{
    const current=currentTurn&0xff;
    const limit=turnLimit&0xff;
    const text=nativeFormatBattleTurnLabel(current,limit);
    const progressWidth=host.mulDiv(current,0x80,limit);
    host.selectSurface(0x13);
    host.beginDrawing();
    host.setRenderMode(7);
    host.setPattern(
      NATIVE_BATTLE_HEADER_PATTERN_WIDTH,
      NATIVE_BATTLE_HEADER_PATTERN_ROWS,
      NATIVE_BATTLE_HEADER_BACKGROUND
    );
    host.fillRectangle(
      0,0,0x7f,host.surfaceHeight-1,2
    );
    host.setPattern(
      NATIVE_BATTLE_HEADER_PATTERN_WIDTH,
      NATIVE_BATTLE_HEADER_PATTERN_ROWS,
      NATIVE_BATTLE_HEADER_TURN_PROGRESS
    );
    host.fillRectangle(
      0,0,progressWidth-1,host.surfaceHeight-1,2
    );
    host.setInk(4,0x1f,0);
    host.setTextRed(4);
    host.moveText(1,1);
    host.setTextGreen(0x12);
    host.setTextBlue(0);
    host.drawText(text);
    host.endDrawing();
    host.selectSurface(0);
  }
);

export const NATIVE_BATTLE_HUD_REGISTRATIONS=[
  '0x0045FBBE','0x0045FC27','0x0045FC90','0x0045FD04','0x0045FD6D',
  '0x0045FDD6','0x0045FE3F','0x0045FF11','0x0045FF71','0x0045FFD1',
  '0x0046003A','0x004600A3','0x00460103','0x00460163','0x0045FEA8',
  '0x004601C3','0x0046022C'
] as const;

export interface NativeWindowClassRegistration {
  style:number;
  wndProc:string;
  className:string;
  cursorResource:number|undefined;
  iconResource:number|undefined;
  background:number;
}

export interface NativeWindowClassHost {
  registerWindowClass(
    hInstance:unknown,record:NativeWindowClassRegistration
  ):number;
}

function windowClassRegistration(
  className:string,wndProc:string,style:number,
  cursorResource:number|undefined,iconResource:number|undefined
):(hInstance:unknown,host:NativeWindowClassHost)=>number{
  return (hInstance,host)=>host.registerWindowClass(hInstance,{
    style,wndProc,className,cursorResource,iconResource,background:6
  });
}

export const nativeRegisterSoldierFaceClass=defineNativeFunction(
  {address:'0x0045FBBE',name:'FUN_0045fbbe',
    evidence:'docs/native-main/pseudocode/0045fbbe.c'},
  windowClassRegistration('SoldierFace','0x0046032B',3,0x7f00,undefined)
);
export const nativeRegisterSoldierCharClass=defineNativeFunction(
  {address:'0x0045FC27',name:'FUN_0045fc27',
    evidence:'docs/native-main/pseudocode/0045fc27.c'},
  windowClassRegistration('SoldierChar','0x00460376',3,0x7f00,undefined)
);
export const nativeRegisterSmallMapClass=defineNativeFunction(
  {address:'0x0045FC90',name:'FUN_0045fc90',
    evidence:'docs/native-main/pseudocode/0045fc90.c'},
  windowClassRegistration('SmallMap','0x004603C1',3,0x7f00,0x89)
);
export const nativeRegisterWeatherClass=defineNativeFunction(
  {address:'0x0045FD04',name:'FUN_0045fd04',
    evidence:'docs/native-main/pseudocode/0045fd04.c'},
  windowClassRegistration('Weather','0x00460511',3,0x7f00,undefined)
);
export const nativeRegisterEffectClass=defineNativeFunction(
  {address:'0x0045FD6D',name:'FUN_0045fd6d',
    evidence:'docs/native-main/pseudocode/0045fd6d.c'},
  windowClassRegistration('Effect','0x0046055C',3,0x7f00,undefined)
);
export const nativeRegisterInfluenceClass=defineNativeFunction(
  {address:'0x0045FDD6',name:'FUN_0045fdd6',
    evidence:'docs/native-main/pseudocode/0045fdd6.c'},
  windowClassRegistration('Influence','0x004605A7',3,0x7f00,undefined)
);
export const nativeRegisterButaiSlctClass=defineNativeFunction(
  {address:'0x0045FE3F',name:'FUN_0045fe3f',
    evidence:'docs/native-main/pseudocode/0045fe3f.c'},
  windowClassRegistration('ButaiSlct','0x0045F201',0x0b,0x7f00,undefined)
);
export const nativeRegisterGoButaiSlctClass=defineNativeFunction(
  {address:'0x0045FEA8',name:'FUN_0045fea8',
    evidence:'docs/native-main/pseudocode/0045fea8.c'},
  windowClassRegistration('GoButaiSlct','0x0045F427',0x0b,0x7f00,undefined)
);
export const nativeRegisterNamePutClass=defineNativeFunction(
  {address:'0x0045FF11',name:'FUN_0045ff11',
    evidence:'docs/native-main/pseudocode/0045ff11.c'},
  windowClassRegistration('NamePut','0x004605F2',0x0b,undefined,undefined)
);
export const nativeRegisterPracticeClass=defineNativeFunction(
  {address:'0x0045FF71',name:'FUN_0045ff71',
    evidence:'docs/native-main/pseudocode/0045ff71.c'},
  windowClassRegistration('Practice','0x0046063D',0x0b,undefined,undefined)
);
export const nativeRegisterMgcEffectClass=defineNativeFunction(
  {address:'0x0045FFD1',name:'FUN_0045ffd1',
    evidence:'docs/native-main/pseudocode/0045ffd1.c'},
  windowClassRegistration('MgcEffect','0x00460688',3,0x7f00,undefined)
);
export const nativeRegisterMgcInfluenceClass=defineNativeFunction(
  {address:'0x0046003A',name:'FUN_0046003a',
    evidence:'docs/native-main/pseudocode/0046003a.c'},
  windowClassRegistration('MgcInfluence','0x004606D3',3,0x7f00,undefined)
);
export const nativeRegisterPracMesBoxClass=defineNativeFunction(
  {address:'0x004600A3',name:'FUN_004600a3',
    evidence:'docs/native-main/pseudocode/004600a3.c'},
  windowClassRegistration('PracMesBox','0x0046071E',0x0b,undefined,undefined)
);
export const nativeRegisterTokugiEffClass=defineNativeFunction(
  {address:'0x00460103',name:'FUN_00460103',
    evidence:'docs/native-main/pseudocode/00460103.c'},
  windowClassRegistration('TokugiEff','0x00460769',0x0b,undefined,undefined)
);
export const nativeRegisterTokugiInfClass=defineNativeFunction(
  {address:'0x00460163',name:'FUN_00460163',
    evidence:'docs/native-main/pseudocode/00460163.c'},
  windowClassRegistration('TokugiInf','0x004607B4',0x0b,undefined,undefined)
);
export const nativeRegisterHexMapNameClass=defineNativeFunction(
  {address:'0x004601C3',name:'FUN_004601c3',
    evidence:'docs/native-main/pseudocode/004601c3.c'},
  windowClassRegistration('HexMapName','0x00460295',3,0x7f00,undefined)
);
export const nativeRegisterHexTurnNameClass=defineNativeFunction(
  {address:'0x0046022C',name:'FUN_0046022c',
    evidence:'docs/native-main/pseudocode/0046022c.c'},
  windowClassRegistration('HexTurnName','0x004602E0',3,0x7f00,undefined)
);

export const NATIVE_BATTLE_HUD_CLASS_REGISTRARS={
  '0x0045FBBE':nativeRegisterSoldierFaceClass,
  '0x0045FC27':nativeRegisterSoldierCharClass,
  '0x0045FC90':nativeRegisterSmallMapClass,
  '0x0045FD04':nativeRegisterWeatherClass,
  '0x0045FD6D':nativeRegisterEffectClass,
  '0x0045FDD6':nativeRegisterInfluenceClass,
  '0x0045FE3F':nativeRegisterButaiSlctClass,
  '0x0045FEA8':nativeRegisterGoButaiSlctClass,
  '0x0045FF11':nativeRegisterNamePutClass,
  '0x0045FF71':nativeRegisterPracticeClass,
  '0x0045FFD1':nativeRegisterMgcEffectClass,
  '0x0046003A':nativeRegisterMgcInfluenceClass,
  '0x004600A3':nativeRegisterPracMesBoxClass,
  '0x00460103':nativeRegisterTokugiEffClass,
  '0x00460163':nativeRegisterTokugiInfClass,
  '0x004601C3':nativeRegisterHexMapNameClass,
  '0x0046022C':nativeRegisterHexTurnNameClass
} as const;

export interface NativeBattleHudCreateInput {
  parent:unknown;
  dependencies:{
    registerWindowClass(address:typeof NATIVE_BATTLE_HUD_REGISTRATIONS[number]):boolean;
    createControl(
      control:NativeBattleHudControl,parent:unknown
    ):unknown|undefined;
    sizeControl(control:unknown,width:number,height:number):void;
    finish():void;
  };
}

/**
 * Original 0x45F8CE battle child-control initializer. Window-class
 * registration and HWND creation are host boundaries; their order, failure
 * exits, 0x4867F0 traversal and 0x47CA88 sizing calls are preserved.
 */
export const nativeCreateBattleHud=defineNativeFunction(
  {
    address:'0x0045F8CE',
    name:'FUN_0045f8ce',
    evidence:'docs/native-main/pseudocode/0045f8ce.c'
  },
  (input:NativeBattleHudCreateInput):0|1=>{
    for(const address of NATIVE_BATTLE_HUD_REGISTRATIONS){
      if(!input.dependencies.registerWindowClass(address))return 0;
    }
    for(const control of NATIVE_BATTLE_HUD_CONTROLS){
      const handle=input.dependencies.createControl(control,input.parent);
      if(handle===undefined){
        input.dependencies.finish();
        return 0;
      }
      input.dependencies.sizeControl(handle,control.width,control.height);
    }
    input.dependencies.finish();
    return 1;
  }
);
