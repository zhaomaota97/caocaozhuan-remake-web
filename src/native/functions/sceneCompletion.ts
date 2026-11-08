import {defineNativeFunction} from '../registry';
import {
  nativeCharacterWord28,nativeCharacterWord30,
  nativeInterpreterDword28,type NativeRecord
} from './recordFields';
import {
  nativeAdvanceScriptRows41084e,
  type NativeScriptQueueHost,type NativeScriptQueueResetHost,
  type NativeScriptQueueState
} from './scriptQueueAdvance';
import {
  nativeSelectEexBranch
} from '../script/eex';

export interface NativeSceneCompletionHost
  extends NativeScriptQueueHost,NativeScriptQueueResetHost {
  virtualCall(interpreter:NativeScriptQueueState):void;
}

/**
 * Original 0x4182A4 scene completion query.
 *
 * Any live character in class 0..2 returns six. Otherwise the two recovered
 * EEX advance paths are checked; result four runs the common reset, virtual
 * call and two cleanup callbacks in native order.
 */
export const nativeCompleteScene4182a4=defineNativeFunction(
  {
    address:'0x004182A4',
    name:'FUN_004182a4',
    evidence:
      'docs/native-main/pseudocode/004182a4.c; 0x80 character scan, cached ' +
      '0x4180C1 result and exact completion chain'
  },
  (
    characters:readonly NativeRecord[],queue:NativeScriptQueueState,
    host:NativeSceneCompletionHost
  ):number=>{
    let result=0;
    let hasLiveClass=false;
    for(let index=0;index<0x80;index++){
      const record=characters[index];
      if(!record)throw new RangeError(`Missing native character record ${index}`);
      if((nativeCharacterWord28(record)&0x8000)===0)continue;
      const classIndex=nativeCharacterWord30(record);
      if(classIndex===0||classIndex===1||classIndex===2){
        hasLiveClass=true;
      }
    }
    if(hasLiveClass)return 6;

    const complete=():void=>{
      host.call('418e30',0x004b0770);
      host.call('417ed2');
      host.virtualCall(queue);
      host.call('417966',queue);
      host.call('417980',queue);
    };
    if(
      nativeSelectEexBranch(queue,host)!==0
      &&(result=nativeAdvanceScriptRows41084e(queue,1,0,host))===4
    )complete();
    if(
      nativeInterpreterDword28(queue)===0
      &&(result=nativeAdvanceScriptRows41084e(queue,1,0,host))===4
    )complete();
    return result;
  }
);

export interface NativeLoadingGridHost {
  call(address:string,...args:unknown[]):number;
  moveToXY(x:number,y:number):void;
  capturedCursor:unknown;
}

/**
 * Original 0x41E6F9 loading-grid renderer.
 *
 * The 0x60/0x70 by 0x30/0x70 cell loop paints each counter entry. Reaching
 * 0xE4 restores the captured native cursor and waits through 0x42C615. The
 * original cursor local is uninitialized on this path, so callers must supply
 * the live capture instead of inventing a cursor.
 */
export const nativeRenderLoadingGrid41e6f9=defineNativeFunction(
  {
    address:'0x0041E6F9',
    name:'FUN_0041e6f9',
    evidence:
      'docs/native-main/pseudocode/0041e6f9.c; uninitialized completion cursor ' +
      'requires a captured value'
  },
  (host:NativeLoadingGridHost):void=>{
    let counter=0;
    while(true){
      host.call('41e5db');
      host.call('41e6a3',0,0x28,0x280,0x1b8,0,0x81);
      host.call('47d1f1',4,0x1f,0);
      for(let y=0x60;y+0x70<0x1e0;y+=0x70){
        for(let x=0x30;x+0x70<0x280;x+=0x70){
          host.call('41e6e2',counter,0x004ad0a8);
          host.call('41e8ba',x,y,0x004ad0a8);
          host.moveToXY(x>>>3,y-0x14);
          host.call('40ed0a',0x00492f38,1);
          host.call('40ec84',0x00492f38,0x12);
          host.call('40ecf4',0x00492f38,0x18);
          if(counter<8){
            host.call('40faa0','48b6c0',counter);
          }else{
            host.call('40faa0','48b6c8',counter-7);
          }
          host.call('40ed0a',0x00492f38,0);
          counter++;
          if(counter===0xe4){
            host.call('41e5f6');
            host.call('SetCursor',host.capturedCursor);
            host.call('42c615');
            return;
          }
        }
      }
      host.call('41e5f6');
      if(host.call('42c615')===2)return;
    }
  }
);
