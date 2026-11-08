import {defineNativeFunction} from '../registry';
import {
  nativeBeginPresentationFrame,nativeEndPresentationFrame,
  type NativeFrameNestingState
} from './frameResource';
import {
  nativeDialogDword14,nativeDialogDword18,nativeInitDialogByte6d
} from './recordFields';
import {
  nativeDrawBattlefieldCells,nativeDrawBattlefieldView,
  type NativeBattlefieldDrawHost,type NativeBattleViewState
} from './battleView';
import {
  nativeSetBattlefieldOverlayMask,
  type NativeBattlefieldRangeViewState
} from './battlefieldRange';
import {
  nativeDrawOffsetTextRect41ecf8,
  type NativeTextRect,type NativeTextRectDrawHost
} from './uiDrawingWrappers';
import {
  nativeSetSurfaceDrawParameters,
  type NativeSurfaceDrawState
} from './windowDrawingState';
import {nativeScheduleWait,nativeWaitForTimer,type NativeTimer}
  from './clock';

/** Captured GBK bytes at 0x48E1C8. */
export const NATIVE_BATTLE_OPENING_TEXT=Uint8Array.from([
  0xbf,0xaa,0xca,0xbc,0xd7,0xf7,0xd5,0xbd
]);

export interface NativeBattleOpeningBannerHost
  extends NativeBattlefieldDrawHost,NativeTextRectDrawHost {
  view:NativeBattleViewState;
  rangeView:NativeBattlefieldRangeViewState;
  drawing:NativeSurfaceDrawState;
  clientRect():NativeTextRect;
  frame:NativeFrameNestingState;
  beginLayer():void;
  endLayer():void;
  pump():void;
  timer:NativeTimer;
  nowMs():number;
}

/**
 * Original 0x44BAC2 battlefield-opening presentation.
 *
 * The viewport is split from the center outward one column at a time, then the
 * captured `0x48E1C8` opening text is rendered three times with the native
 * offset/color order. After a twenty-tick wait, overlay byte `+0x6D` resets
 * to `0xFF` and remaining rows plus the complete cell viewport are drawn.
 */
export const nativePresentBattleOpening44bac2=defineNativeFunction(
  {
    address:'0x0044BAC2',
    name:'FUN_0044bac2',
    evidence:'docs/native-main/pseudocode/0044bac2.c'
  },
  (host:NativeBattleOpeningBannerHost):void=>{
    const columns=Math.trunc(nativeDialogDword14(host.view)/0x30)&0xff;
    const rows=Math.trunc(nativeDialogDword18(host.view)/0x30)&0xff;
    nativeSetBattlefieldOverlayMask(host.rangeView,0x1f);

    for(let column=0;column<(columns&0xff)/2;column++){
      host.pump();
      nativeDrawBattlefieldView(
        host.view,column&0xff,0,1,rows,host
      );
      host.pump();
      nativeDrawBattlefieldView(
        host.view,(columns-column-1)&0xff,0,1,rows,host
      );
    }
    if((columns&1)!==0){
      host.pump();
      nativeDrawBattlefieldView(
        host.view,Math.trunc((columns&0xff)/2),0,1,rows,host
      );
    }

    const pixelWidth=(columns&0xff)*0x30;
    const size=pixelWidth<0x2d0?0x30:0x40;
    const rect=host.clientRect();
    nativeBeginPresentationFrame(host.frame,{
      beginLayer:host.beginLayer,endLayer:host.endLayer
    });
    nativeDrawOffsetTextRect41ecf8(
      rect,2,size,0x18,NATIVE_BATTLE_OPENING_TEXT,1,host
    );
    nativeDrawOffsetTextRect41ecf8(
      rect,1,size,0x15,NATIVE_BATTLE_OPENING_TEXT,1,host
    );
    nativeSetSurfaceDrawParameters(host.drawing,4,0x12,0);
    host.call(
      '41e9b4',rect,Math.trunc(size/2),size,
      NATIVE_BATTLE_OPENING_TEXT,1,0,0
    );
    nativeEndPresentationFrame(host.frame,{
      beginLayer:host.beginLayer,endLayer:host.endLayer
    });
    nativeScheduleWait(host.timer,0x14,host.nowMs());
    nativeWaitForTimer(host.timer,host.nowMs,host.pump);
    nativeInitDialogByte6d(host.rangeView);

    for(let row=0;row<rows;row++){
      host.pump();
      nativeDrawBattlefieldView(
        host.view,0,row&0xff,columns&0xff,1,host
      );
    }
    nativeDrawBattlefieldCells(host.view,host);
  }
);
