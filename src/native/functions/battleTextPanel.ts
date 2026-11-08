import {defineNativeFunction} from '../registry';
import {
  nativeBeginPresentationFrame,nativeCopyBytes,
  nativeEndPresentationFrame,
  type NativeFrameNestingState
} from './frameResource';
import {nativeDarkenedColorPixel} from './palette';
import {
  nativeBlitSurface,nativeReadSurface,
  type NativeSurfaceBlitHost,type NativeSurfaceBlitState
} from './surfaceBlit';
import {
  nativeSetSurfaceDrawParameters,
  type NativeSurfaceDrawState
} from './windowDrawingState';
import {
  nativeDrawMenuText,type NativeMenuCharacterDrawHost
} from './menuDialog';
import {
  nativePaceAnimatedFrames,nativeRestoreCursorVisibility,
  nativeRunLowPixelCursorLoop42c733,
  type NativeAnimatedFrameWaitHost,
  type NativeCursorVisibilityState,
  type NativeLowPixelCursorLoopHost,
  type NativeLowPixelCursorLoopState
} from './windowMessages';
import {nativeScheduleWait,nativeWaitForTimer} from './clock';
import {
  nativeConfigByte10,nativeDialogDword14,nativeDialogDword18,
  nativeDialogDword3c,nativeDialogDword40,
  nativePresentationSetDword20,nativePresentationSetDword34,
  nativeUiWord00,
  type NativeRecord
} from './recordFields';
import {
  nativeProcessTextString,nativeTextMoveToXY,
  nativeTextSetBlue,nativeTextSetGreen,nativeTextSetRed,
  type NativeTextState,type NativeTextStateHost
} from './textState';
import {
  nativeAppendLegacyWideDecimal
} from './textFormat';
import {nativeStringLength} from './recordLeaves';
import {nativeRecordPointer06} from './miscNativeFunctions';

export interface NativeBattleTextPanelState {
  bytes:Uint8Array;
}

function stateView(state:NativeBattleTextPanelState):DataView{
  return new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  );
}

function readI32(state:NativeBattleTextPanelState,offset:number):number{
  return stateView(state).getInt32(offset,true);
}

function writeI32(
  state:NativeBattleTextPanelState,offset:number,value:number
):void{
  stateView(state).setInt32(offset,value|0,true);
}

export interface NativeBattleTextPanelHost {
  drawing:NativeSurfaceDrawState;
  surfaceState:NativeSurfaceBlitState;
  surfaceHost:NativeSurfaceBlitHost;
  resource(offset:number):Uint8Array;
  palette:ArrayLike<number>;
  lookup:ArrayLike<number>;
  text:NativeTextState;
  textHost:NativeTextStateHost;
  menu:NativeMenuCharacterDrawHost;
  cursorVisibility:NativeCursorVisibilityState;
  showCursor(command:number):void;
  configRecord:NativeRecord;
  lowPixelState:NativeLowPixelCursorLoopState;
  lowPixelHost:NativeLowPixelCursorLoopHost;
  framePacingHost:NativeAnimatedFrameWaitHost;
}

/**
 * Original 0x4327EF battle text panel.
 *
 * State fields +0x60/+0x64 are the native text-cell cursor and +0x68 requests
 * history restoration. The function restores the saved 0x280x0x50 panel,
 * darkens five history frames, applies the native line advance/reset rules,
 * paints DBCS text through 0x42C8B0 and finally applies the configured message
 * speed or low-pixel cursor loop.
 */
export const nativePresentBattleText4327ef=defineNativeFunction(
  {
    address:'0x004327EF',
    name:'FUN_004327ef',
    evidence:
      'docs/native-main/pseudocode/004327ef.c; Ekd5.exe:0x4327EF; ' +
      'five-frame history restore, cursor advance, DBCS draw and speed branches'
  },
  (
    state:NativeBattleTextPanelState,text:Uint8Array,
    reset:number,newLine:number,waitForInput:number,
    host:NativeBattleTextPanelHost
  ):void=>{
    const surface=host.surfaceState;
    host.drawing.currentSurface=surface.currentSurface;

    if(readI32(state,0x68)!==0){
      nativeSetSurfaceDrawParameters(host.drawing,4,0x1f,0);
      const saved=host.resource(0);
      nativeReadSurface(
        surface,0,0x168,0x280,0x50,saved,host.surfaceHost
      );
      for(let frame=0;frame<5;frame++){
        const work=host.resource(0x20800);
        const original=host.resource(0);
        nativeCopyBytes(original,work,0xc800);
        const darkened=host.resource(0x20800);
        const count=0x280*0x50;
        for(let pixel=0;pixel<count;pixel++){
          darkened[pixel]=nativeDarkenedColorPixel(
            darkened[pixel]??0,frame,host.palette,host.lookup
          );
        }
        const rendered=host.resource(0x20800);
        nativeBlitSurface(
          surface,0,0x168,0x280,0x50,rendered,host.surfaceHost
        );
        nativeScheduleWait(host.menu.timer,2,host.menu.nowMs());
        nativeWaitForTimer(
          host.menu.timer,host.menu.nowMs,host.menu.pump
        );
      }
      const restored=host.resource(0);
      nativeReadSurface(
        surface,0,0x168,0x280,0x50,restored,host.surfaceHost
      );
      writeI32(state,0x68,0);
    }

    if(newLine!==0){
      writeI32(state,0x60,8);
      writeI32(state,0x64,readI32(state,0x64)+0x18);
    }
    if(
      reset===0
      ||(newLine!==0&&(readI32(state,0x64)>>>0)>0x1b7)
    ){
      writeI32(state,0x60,8);
      writeI32(state,0x64,0x170);
      nativeBlitSurface(
        surface,0,0x168,0x280,0x50,
        host.resource(0),host.surfaceHost
      );
    }

    nativeTextSetRed(host.text,4);
    nativePresentationSetDword34(host.text,0);
    nativeTextSetGreen(host.text,0x12);
    nativeTextSetBlue(host.text,0);

    let cursor=0;
    while((text[cursor]??0)!==0){
      const consumed=nativeDrawMenuText(
        readI32(state,0x60),readI32(state,0x64),
        text.subarray(cursor),1,host.menu
      );
      cursor+=consumed;
      writeI32(state,0x60,readI32(state,0x60)+consumed);
      if((text[cursor]??0)!==0){
        writeI32(state,0x60,8);
        writeI32(state,0x64,readI32(state,0x64)+0x18);
      }
    }

    nativeRestoreCursorVisibility(
      host.cursorVisibility,{showCursor:host.showCursor}
    );
    if(waitForInput!==0){
      if((nativeUiWord00(host.configRecord)&0x800)===0){
        const speed=nativeConfigByte10(host.configRecord);
        nativePaceAnimatedFrames(
          speed===0?5:speed===1?10:0x14,
          host.framePacingHost
        );
      }else{
        nativeRunLowPixelCursorLoop42c733(
          host.lowPixelState,host.lowPixelHost
        );
      }
    }
    nativeRestoreCursorVisibility(
      host.cursorVisibility,{showCursor:host.showCursor}
    );
  }
);

export interface NativeBattleFloatingTextHost {
  actorAddress(slot:number):number;
  readWord(address:number):number;
  view:NativeRecord;
  text:NativeTextState;
  textHost:NativeTextStateHost;
  frame:NativeFrameNestingState;
  beginLayer():void;
  endLayer():void;
}

/**
 * Original 0x44FAF1 floating combat amount.
 *
 * The actor slot resolves through 0x403360 to the packed +0x06 coordinate.
 * Cell position minus view +0x3C/+0x40 becomes the text origin after the
 * native 8-pixel cell conversion and +0x38 viewport top. The displayed format
 * at 0x48E270 is `%u`; color, shadow and presentation state are written in
 * native order before the text processor runs.
 */
export const nativeDrawCombatAmount44faf1=defineNativeFunction(
  {
    address:'0x0044FAF1',
    name:'FUN_0044faf1',
    evidence:
      'docs/native-main/pseudocode/0044faf1.c; Ekd5.exe:0x44FAF1; ' +
      'glyph rasterization and viewport presentation are supplied by the host'
  },
  (
    slotValue:number,amountValue:number,greenValue:number,
    shadowValue:number,host:NativeBattleFloatingTextHost
  ):void=>{
    const slot=slotValue&0xff;
    const coordinatePointer=nativeRecordPointer06(
      host.actorAddress(slot)
    );
    const coordinate=host.readWord(coordinatePointer)&0xffff;
    const scratch=new Uint8Array(20);
    nativeAppendLegacyWideDecimal(scratch,amountValue>>>0);
    nativeStringLength(scratch);
    if(amountValue===0)return;

    const x=(coordinate&0xff)*0x30-nativeDialogDword3c(host.view);
    const y=((coordinate>>>8)&0xff)*0x30-nativeDialogDword40(host.view);
    if(
      x<0||x>=nativeDialogDword14(host.view)
      ||y<0||y>=nativeDialogDword18(host.view)
    )return;

    nativeTextSetRed(host.text,4);
    nativeTextSetGreen(host.text,greenValue&0xff);
    nativeTextSetBlue(host.text,0);
    nativePresentationSetDword34(host.text,1);
    nativePresentationSetDword20(host.text,shadowValue&0xff);
    nativeTextMoveToXY(host.text,Math.trunc(x/8),y+0x38);
    nativeBeginPresentationFrame(host.frame,{
      beginLayer:host.beginLayer,endLayer:host.endLayer
    });
    nativeProcessTextString(
      host.text,
      scratch,
      host.textHost
    );
    nativeEndPresentationFrame(host.frame,{
      beginLayer:host.beginLayer,endLayer:host.endLayer
    });
    nativePresentationSetDword34(host.text,0);
  }
);
