import {defineNativeFunction} from '../registry';
import {
  nativeDrawMenuText,type NativeMenuCharacterDrawHost
} from './menuDialog';
import {
  nativePaceAnimatedFrames,nativeRestoreCursorVisibility,
  type NativeAnimatedFrameWaitHost,
  type NativeCursorVisibilityState
} from './windowMessages';
import {
  nativeConfigByte10,type NativeRecord
} from './recordFields';
import {
  nativeTextSetGreen,nativeTextSetRed,
  type NativeTextState,type NativeTextStateHost
} from './textState';

export interface NativeDuelTextState {
  bytes:Uint8Array;
}

export interface NativeDuelTextPanelHost {
  state:NativeDuelTextState;
  configRecord:NativeRecord;
  text:NativeTextState;
  textHost:NativeTextStateHost;
  menu:NativeMenuCharacterDrawHost;
  cursorVisibility:NativeCursorVisibilityState;
  showCursor(command:number):void;
  framePacingHost:NativeAnimatedFrameWaitHost;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:number
  ):void;
  resourcePointer(offset:number):number;
  call(address:string,...args:unknown[]):number;
}

function readDword(state:NativeDuelTextState,offset:number):number{
  if(offset+4>state.bytes.length){
    throw new RangeError('Native duel-text state is truncated');
  }
  return new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  ).getInt32(offset,true);
}

/**
 * Original 0x4431AF duel text panel.
 *
 * Pane 0 uses state +0x1C/+0x20; pane 1 uses +0x48/+0x4C. Empty text restores
 * the captured 0x270x0x80 base surface. Nonempty text paints the icon and two
 * 16x40 strips, then renders paragraphs of at most three 20-pixel rows.
 */
export const nativePresentDuelText4431af=defineNativeFunction(
  {
    address:'0x004431AF',
    name:'FUN_004431af',
    evidence:'docs/native-main/pseudocode/004431af.c'
  },
  (
    paneValue:number,text:Uint8Array,modeValue:number,
    host:NativeDuelTextPanelHost
  ):void=>{
    const pane=paneValue!==0?1:0;
    const baseOffset=pane*0x2c+0x1c;
    const bufferOffset=pane*0x2c+0x20;
    const base=readDword(host.state,baseOffset);
    const buffer=readDword(host.state,bufferOffset);
    const local44=pane===0?base-0x10:base+0x140;
    const local48=pane===0?base+0x130:local44-0x10;
    const patternX=base+0x10;
    const panelX=readDword(host.state,0x68);
    const panelY=readDword(host.state,0x70)+(pane!==0?0x100:0);

    if((text[0]??0)===0){
      host.call(
        '47e09b',panelX,panelY,0x270,0x80,
        host.resourcePointer(pane===0?0:0x27000)
      );
      return;
    }

    host.call('47d1f1',4,0x12,0);
    host.call('41e5db');
    host.call(
      '47e09b',local44,buffer+0x18,0x10,0x10,
      host.resourcePointer((pane!==0?0x100:0)+0x198c0)
    );
    host.call(
      '47e09b',base,buffer,0x10,0x40,
      host.resourcePointer(0x19ac0)
    );
    host.call(
      '47e09b',local48,buffer,0x10,0x40,
      host.resourcePointer(0x19ec0)
    );
    host.call(
      '47dbc3',patternX,buffer,base+0x130,buffer+0x3f,0
    );
    host.call('41e5f6');

    const speed=modeValue===0?3:nativeConfigByte10(host.configRecord);
    let cursor=0,first=true;
    while((text[cursor]??0)!==0){
      let lineY=5;
      if(!first){
        host.call('41e5db');
        host.call('47d1f1',4,0x12,0);
        host.call(
          '47dbc3',patternX,buffer,base+0x130,buffer+0x3f,0
        );
        host.call('41e5f6');
      }
      host.sendMessage('main-window',0x202,0,0);
      nativeTextSetRed(host.text,4);
      nativeTextSetGreen(host.text,0x1f);
      for(let row=0;row<3&&(text[cursor]??0)!==0;row++){
        const consumed=nativeDrawMenuText(
          Math.trunc(patternX/8),buffer+lineY,
          text.subarray(cursor),1,host.menu
        );
        cursor+=consumed;
        lineY+=0x14;
      }
      nativeRestoreCursorVisibility(
        host.cursorVisibility,{showCursor:host.showCursor}
      );
      host.sendMessage('main-window',0x202,0,0);
      if(speed===0)nativePaceAnimatedFrames(5,host.framePacingHost);
      else if(speed===1)nativePaceAnimatedFrames(12,host.framePacingHost);
      else if(speed===2)nativePaceAnimatedFrames(0x14,host.framePacingHost);
      first=false;
    }
    nativeRestoreCursorVisibility(
      host.cursorVisibility,{showCursor:host.showCursor}
    );
  }
);
