import {defineNativeFunction} from '../registry';
import {
  nativeBeginPresentationFrame,nativeEndPresentationFrame,
  type NativeFrameNestingState
} from './frameResource';
import {
  nativeDialogDword14,nativeDialogDword18,nativeInitDialogByte6d,
  type NativeRecord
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
import {
  nativePaceAnimatedFrames,
  type NativeAnimatedFrameWaitHost
} from './windowMessages';
import {nativeScheduleWait,nativeWaitForTimer,type NativeTimer}
  from './clock';
import {nativeFormatTextVarargs} from './textFormat';

/** Captured GBK text at 0x48E1D4: victory conditions. */
export const NATIVE_VICTORY_CONDITIONS_TEXT=Uint8Array.from([
  0xca,0xa4,0xc0,0xfb,0xcc,0xf5,0xbc,0xfe
]);

/** Captured GBK format at 0x48E1E0: turn-limit %3u. */
export const NATIVE_TURN_LIMIT_FORMAT=Uint8Array.from([
  0xcf,0xde,0xd6,0xc6,0xbb,0xd8,0xba,0xcf,0xca,0xfd,
  0x25,0x33,0x75
]);

export interface NativeBattleVictoryPanelHost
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
  framePacingHost:NativeAnimatedFrameWaitHost;
}

function drawPanelText(
  rect:NativeTextRect,size:number,text:Uint8Array,
  shadowColor:number,textColor:number,
  host:NativeBattleVictoryPanelHost
):void{
  nativeDrawOffsetTextRect41ecf8(
    rect,2,size,shadowColor,text,0,host
  );
  nativeDrawOffsetTextRect41ecf8(
    rect,1,size,textColor,text,0,host
  );
  nativeSetSurfaceDrawParameters(host.drawing,4,0x12,0);
  host.call(
    '41e9b4',rect,Math.trunc(size/2),size,text,0,0,0
  );
}

/**
 * Original 0x44BD27 victory-condition panel.
 *
 * The viewport is split into vertical strips before the title is shown. Each
 * input line copies up to thirty bytes, with two leading spaces and a newline
 * terminator, advances the rectangle by `0x10 + size`, and waits twenty ticks.
 * At NUL it formats `限制回合数%3u` from record byte +0x03, waits through
 * 0x42C646, restores the overlay byte and redraws the complete viewport.
 */
export const nativePresentBattleVictoryPanel44bd27=defineNativeFunction(
  {
    address:'0x0044BD27',
    name:'FUN_0044bd27',
    evidence:'docs/native-main/pseudocode/0044bd27.c'
  },
  (
    state:NativeRecord,text:Uint8Array,
    host:NativeBattleVictoryPanelHost
  ):void=>{
    const columns=Math.trunc(nativeDialogDword14(host.view)/0x30)&0xff;
    const rows=Math.trunc(nativeDialogDword18(host.view)/0x30)&0xff;
    nativeSetBattlefieldOverlayMask(host.rangeView,0x1f);
    for(let row=0;row<rows;row++){
      host.pump();
      nativeDrawBattlefieldView(
        host.view,0,row&0xff,columns&0xff,1,host
      );
    }

    const pixelWidth=(columns&0xff)*0x30;
    const size=pixelWidth<0x2d0?0x20:pixelWidth<0x3c0?0x30:0x40;
    const rect=host.clientRect();
    rect.top=(rect.top+0x48)|0;
    rect.bottom=(rect.top+size)|0;

    nativeBeginPresentationFrame(host.frame,{
      beginLayer:host.beginLayer,endLayer:host.endLayer
    });
    drawPanelText(rect,size,NATIVE_VICTORY_CONDITIONS_TEXT,0x2a,0x28,host);
    nativeEndPresentationFrame(host.frame,{
      beginLayer:host.beginLayer,endLayer:host.endLayer
    });
    nativeScheduleWait(host.timer,0x14,host.nowMs());
    nativeWaitForTimer(host.timer,host.nowMs,host.pump);

    let cursor=0;
    while(true){
      if((text[cursor]??0)===0){
        rect.top=(rect.top+0x40+size)|0;
        rect.bottom=(rect.bottom+0x40+size)|0;
        const turnText=nativeFormatTextVarargs(
          NATIVE_TURN_LIMIT_FORMAT,[state.bytes[3]??0]
        );
        nativeBeginPresentationFrame(host.frame,{
          beginLayer:host.beginLayer,endLayer:host.endLayer
        });
        drawPanelText(rect,size,turnText,0x1f,0x18,host);
        nativeEndPresentationFrame(host.frame,{
          beginLayer:host.beginLayer,endLayer:host.endLayer
        });
        nativeScheduleWait(host.timer,0x14,host.nowMs());
        nativeWaitForTimer(host.timer,host.nowMs,host.pump);
        nativePaceAnimatedFrames(0x14,host.framePacingHost);
        nativeInitDialogByte6d(host.rangeView);
        for(let row=0;row<rows;row++){
          host.pump();
          nativeDrawBattlefieldView(
            host.view,0,row&0xff,columns&0xff,1,host
          );
        }
        nativeDrawBattlefieldCells(host.view,host);
        return;
      }

      const line=new Uint8Array(0x20);
      let position=0;
      while(position<0x1e){
        if(position<2){
          line[position++]=0x20;
          continue;
        }
        if((text[cursor]??0)===0)break;
        if(text[cursor]===10){
          cursor++;
          break;
        }
        line[position++]=text[cursor++]!;
      }
      line[position]=0;
      rect.top=(rect.top+0x10+size)|0;
      rect.bottom=(rect.bottom+0x10+size)|0;
      nativeBeginPresentationFrame(host.frame,{
        beginLayer:host.beginLayer,endLayer:host.endLayer
      });
      drawPanelText(rect,size,line.subarray(0,position+1),0x18,0x15,host);
      nativeEndPresentationFrame(host.frame,{
        beginLayer:host.beginLayer,endLayer:host.endLayer
      });
      nativeScheduleWait(host.timer,0x14,host.nowMs());
      nativeWaitForTimer(host.timer,host.nowMs,host.pump);
    }
  }
);
