import {defineNativeFunction} from '../registry';
import {
  nativeBeginPresentationFrame,nativeCloseResourceHandle,
  nativeCloseResourceHandleWrapper4032,nativeEndPresentationFrame,
  nativeInitializeResourceHandle,
  type NativeFrameNestingState,type NativeHandleRecord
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
import {
  nativePaceAnimatedFrames,
  type NativeAnimatedFrameWaitHost
} from './windowMessages';
import {
  nativeScheduleWait,nativeWaitForTimer,type NativeTimer
} from './clock';
import {
  nativeProcessTextString,nativeTextMoveToXY,
  nativeTextSetBlue,nativeTextSetGreen,nativeTextSetRed,
  type NativeTextState,type NativeTextStateHost
} from './textState';
import {nativeFormatTextVarargs} from './textFormat';
import {
  nativeSelectMusicTrack,NativeMusicState
} from './sound';

export const NATIVE_WAR_REWARDS_TEXT=Uint8Array.from([
  0xd5,0xbd,0xc0,0xfb,0xc6,0xb7
]);
export const NATIVE_BATTLE_END_TEXT=Uint8Array.from([
  0xd7,0xf7,0xd5,0xbd,0xbd,0xe1,0xca,0xf8
]);
export const NATIVE_CAMPAIGN_END_TEXT=Uint8Array.from([
  0xc8,0xab,0xb3,0xcc,0xd7,0xf7,0xd5,0xbd,0xbd,0xe1,0xca,0xf8
]);
export const NATIVE_REWARD_AMOUNT_FORMAT=Uint8Array.from([
  0xb3,0xea,0xbd,0xf0,0x20,0x20,0x20,0x25,0x35,0x75
]);
const NATIVE_ITEM_E5_NAME=Uint8Array.from(
  [...'ITEM_E5'].map(character=>character.charCodeAt(0)).concat(0)
);

export interface NativeBattleRewardItemName {
  pointer:number;
  bytes:Uint8Array;
}

export interface NativeBattleResultRewardsHost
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
  music:NativeMusicState;
  handle:NativeHandleRecord;
  closeHandle(handle:number):boolean;
  resource(offset:number):Uint8Array;
  itemName(itemId:number):NativeBattleRewardItemName;
  text:NativeTextState;
  textHost:NativeTextStateHost;
}

function wait(host:NativeBattleResultRewardsHost,ticks:number):void{
  nativeScheduleWait(host.timer,ticks,host.nowMs());
  nativeWaitForTimer(host.timer,host.nowMs,host.pump);
}

function drawCenteredText(
  rect:NativeTextRect,size:number,text:Uint8Array,
  shadowColor:number,textColor:number,center:number,
  host:NativeBattleResultRewardsHost
):void{
  nativeDrawOffsetTextRect41ecf8(
    rect,2,size,shadowColor,text,center,host
  );
  nativeDrawOffsetTextRect41ecf8(
    rect,1,size,textColor,text,center,host
  );
  nativeSetSurfaceDrawParameters(host.drawing,4,0x12,0);
  host.call(
    '41e9b4',rect,Math.trunc(size/2),size,text,center,0,0
  );
}

/**
 * Original 0x44B046 three reward-item cards.
 *
 * Item ids equal to 0xFF are skipped. Each visible card draws five 48x48
 * background tiles, eight dithered edge lines, the item icon through
 * 0x451913, and the item name at the native text-cell origin.
 */
export const nativePresentBattleRewards44b046=defineNativeFunction(
  {
    address:'0x0044B046',
    name:'FUN_0044b046',
    evidence:
      'docs/native-main/pseudocode/0044b046.c; Ekd5.exe:0x44B046; ' +
      'ITEM resource decode, glyph rasterization and surface drawing are hosts'
  },
  (
    rect:NativeTextRect,size:number,itemIds:Uint8Array,
    host:NativeBattleResultRewardsHost
  ):void=>{
    nativeInitializeResourceHandle(host.handle);
    try{
      let valid=0;
      for(let index=0;index<3;index++){
        if((itemIds[index]??0xff)!==0xff)valid++;
      }
      if(valid!==0){
        nativeDrawBattlefieldCells(host.view,host);
        rect.top=(rect.top-size*4)|0;
        rect.bottom=(rect.bottom-size*4)|0;
        nativeBeginPresentationFrame(host.frame,{
          beginLayer:host.beginLayer,endLayer:host.endLayer
        });
        drawCenteredText(
          rect,size,NATIVE_WAR_REWARDS_TEXT,0x3a,0x37,1,host
        );
        nativeEndPresentationFrame(host.frame,{
          beginLayer:host.beginLayer,endLayer:host.endLayer
        });

        rect.bottom=(rect.bottom+size*2)|0;
        const half=Math.trunc((rect.right-rect.left)/2);
        const left=half-0x78;
        const right=half+0x78;
        let top=Math.trunc((rect.bottom-rect.top)/2);
        if(valid<3)top+=0x60;

        for(let index=0;index<3;index++){
          const itemId=itemIds[index]??0xff;
          if(itemId===0xff)continue;
          wait(host,0x14);
          nativeBeginPresentationFrame(host.frame,{
            beginLayer:host.beginLayer,endLayer:host.endLayer
          });
          for(let tile=0;tile<5;tile++){
            host.call(
              '47e09b',left+tile*0x30,top,0x30,0x30,
              host.resource(0x18dc0)
            );
          }
          for(let edge=0;edge<3;edge++){
            nativeSetSurfaceDrawParameters(
              host.drawing,4,edge*2+0x83,0
            );
            host.call(
              '47d4be',left+edge,top+edge+0x30,
              right,top+edge+0x30,0xffff
            );
            host.call(
              '47d4be',right+edge,top+edge,
              right+edge,top+0x32,0xffff
            );
          }
          nativeSetSurfaceDrawParameters(host.drawing,4,0x80,0);
          host.call(
            '47d4be',left,top-1,right,top-1,0xffff
          );
          host.call(
            '47d4be',half-0x79,top-1,half-0x79,top+0x30,0xffff
          );

          host.call('41fb35',host.handle,NATIVE_ITEM_E5_NAME);
          const itemPixels=host.resource(0x6900);
          host.call('41fc89',host.handle,itemId,itemPixels);
          nativeCloseResourceHandle(host.handle,host);
          host.call(
            '451913',half-0x68,top+8,0x20,0x20,itemPixels,4
          );
          nativeTextSetRed(host.text,4);
          nativeTextSetGreen(host.text,0xac);
          nativeTextSetBlue(host.text,0);
          nativeTextMoveToXY(
            host.text,Math.trunc(left/8)+10,top+0x10
          );
          const name=host.itemName(itemId);
          host.call('45f710',name.pointer);
          nativeProcessTextString(host.text,name.bytes,host.textHost);
          nativeEndPresentationFrame(host.frame,{
            beginLayer:host.beginLayer,endLayer:host.endLayer
          });
          top+=0x60;
        }
        wait(host,0x14);
        nativePaceAnimatedFrames(0x1e,host.framePacingHost);
      }
    }finally{
      nativeCloseResourceHandleWrapper4032(host.handle,host);
    }
  }
);

/**
 * Original 0x44B5A8 battle result banner.
 *
 * Parameter 3 selects `战斗结束` versus `全程作战结束`. Both paths split the
 * viewport from its edges, select music track 9, display the result title and
 * formatted `奖金   %5u`, then restore the battlefield bottom-up. Only the
 * ordinary battle path invokes the three-item reward cards.
 */
export const nativePresentBattleResult44b5a8=defineNativeFunction(
  {
    address:'0x0044B5A8',
    name:'FUN_0044b5a8',
    evidence:
      'docs/native-main/pseudocode/0044b5a8.c; Ekd5.exe:0x44B5A8; ' +
      'CD audio, text bitmap and indexed battlefield drawing are hosts'
  },
  (
    rewardValue:number,itemIds:Uint8Array,fullCampaign:number,
    host:NativeBattleResultRewardsHost
  ):void=>{
    const columns=Math.trunc(nativeDialogDword14(host.view)/0x30);
    const rows=Math.trunc(nativeDialogDword18(host.view)/0x30)&0xff;
    const title=fullCampaign===0
      ?NATIVE_BATTLE_END_TEXT:NATIVE_CAMPAIGN_END_TEXT;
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
    nativeSelectMusicTrack(host.music,9);
    const pixelWidth=(columns&0xff)*0x30;
    const size=pixelWidth<0x2d0?0x30:0x40;
    const rect=host.clientRect();
    nativeBeginPresentationFrame(host.frame,{
      beginLayer:host.beginLayer,endLayer:host.endLayer
    });
    drawCenteredText(rect,size,title,0x18,0x15,1,host);
    nativeEndPresentationFrame(host.frame,{
      beginLayer:host.beginLayer,endLayer:host.endLayer
    });
    wait(host,fullCampaign===0?0x14:10);
    rect.top=(rect.top+size*4)|0;
    const amount=nativeFormatTextVarargs(
      NATIVE_REWARD_AMOUNT_FORMAT,[rewardValue>>>0]
    );
    nativeBeginPresentationFrame(host.frame,{
      beginLayer:host.beginLayer,endLayer:host.endLayer
    });
    drawCenteredText(rect,size,amount,0xad,0x25,1,host);
    nativeEndPresentationFrame(host.frame,{
      beginLayer:host.beginLayer,endLayer:host.endLayer
    });
    wait(host,0x14);
    nativePaceAnimatedFrames(0x1e,host.framePacingHost);
    if(fullCampaign===0){
      nativePresentBattleRewards44b046(rect,size,itemIds,host);
    }
    nativeInitDialogByte6d(host.rangeView);
    for(let row=rows;row!==0;row--){
      host.pump();
      nativeDrawBattlefieldView(
        host.view,0,(row-1)&0xff,columns&0xff,1,host
      );
    }
    nativeDrawBattlefieldCells(host.view,host);
  }
);
