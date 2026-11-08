import {defineNativeFunction} from '../registry';
import {
  nativeRemapDuelGrayscale43087a
} from './duelPresentation';
import {
  NATIVE_ALL_ITEMS_OBTAINED_FORMAT,NATIVE_GOLD_10000_FORMAT,
  NATIVE_GOLD_2000_FORMAT,NATIVE_GOLD_30000_FORMAT,
  NATIVE_GOLD_4000_FORMAT,nativeMessageTail
} from './nativeMessages';
import {
  nativeTextMoveToXY,nativeTextSetBlue,nativeTextSetGreen,
  nativeTextSetRed,type NativeTextState
} from './textState';

export interface NativeVictorySequenceState {
  primaryActor:number;
  secondaryActor:number;
  thirdActor:number;
  cellX:number;
  cellY:number;
  runtimeMode:number;
  cleanupFlag:number;
  turnNumber:number;
}

export interface NativeVictorySequenceHost {
  call(address:string,...args:unknown[]):unknown;
  resolveActor(recordId:number):number;
  actorCell(slot:number):{x:number;y:number};
  selectionConfirmed(index:number):boolean;
  itemActive(itemId:number):boolean;
  itemType(itemId:number):number;
  maximumHp(actor:number):number;
  maximumMp(actor:number):number;
  waitTicks?(ticks:number):void;
}

function choiceValue(
  address:number,host:NativeVictorySequenceHost
):number{
  return Number(host.call('42de12',address,0))&0xff;
}

function incrementLowByte(value:number):number{
  return ((value&0xffffff00)|((value+1)&0xff))>>>0;
}

function decrementLowByte(value:number):number{
  return ((value&0xffffff00)|((value-1)&0xff))>>>0;
}

function incrementHighByte(value:number):number{
  return ((value&0xffff00ff)|((((value>>>8)+1)&0xff)<<8))>>>0;
}

function decrementHighByte(value:number):number{
  return ((value&0xffff00ff)|((((value>>>8)-1)&0xff)<<8))>>>0;
}

/** Original 0x434F84 victory-scene initialization. */
export const nativeInitializeVictorySequence434f84=defineNativeFunction(
  {
    address:'0x00434F84',name:'FUN_00434f84',
    evidence:
      'docs/native-main/pseudocode/00434f84.c; unit resolution, cell projection ' +
      'and selected-item storage remain host adapters'
  },
  (state:NativeVictorySequenceState,host:NativeVictorySequenceHost):void=>{
    state.primaryActor=host.resolveActor(0x004a4790);
    state.secondaryActor=host.resolveActor(0x004a1b68);
    state.thirdActor=host.resolveActor(0x004a2468);
    const cell=host.actorCell(state.primaryActor);
    state.cellX=cell.x;
    state.cellY=cell.y;
    state.turnNumber=(cell.x&0xff)|((cell.y&0xff)<<8);
    state.runtimeMode=0;
    state.cleanupFlag=1;
    for(let index=0;index<3;index++){
      if(host.selectionConfirmed(index))state.runtimeMode++;
    }
    for(let item=0;item<=0x67;item++){
      if(
        host.itemActive(item)
        &&!host.selectionConfirmed(item+3)
      ){
        state.cleanupFlag=0;
        return;
      }
    }
  }
);

/** Original 0x4333D2 victory confirmation prompt. */
export const nativeConfirmVictoryResult433d2=defineNativeFunction(
  {
    address:'0x004333D2',name:'FUN_004333d2',
    evidence:
      'docs/native-main/pseudocode/004333d2.c; text and choice-box presentation remain host adapters'
  },
  (host:NativeVictorySequenceHost):boolean=>{
    host.call('45965d',0x0048c994,0x9d);
    return choiceValue(0x0048c9ac,host)===0;
  }
);

/** Original 0x433404 chapter mode confirmation. */
export const nativeConfirmVictoryMode433404=defineNativeFunction(
  {
    address:'0x00433404',name:'FUN_00433404',
    evidence:
      'docs/native-main/pseudocode/00433404.c; dialogue and confirmation boxes remain host adapters'
  },
  (
    state:NativeVictorySequenceState,host:NativeVictorySequenceHost
  ):boolean=>{
    host.call('45965d',0x0048c9c4,0x9d);
    host.call('457428',0,0x9d,0xff,0,1,1);
    host.call('45965d',0x0048c9dc,0);
    if(state.runtimeMode===0){
      host.call('45965d',0x0048ca10,0x9d);
      host.call('45965d',0x0048ca48,0x9d);
    }else{
      host.call('45965d',0x0048ca98,0x9d);
      host.call('45965d',0x0048cac4,0x9d);
      host.call('45965d',0x0048cafc,0x9d);
    }
    const selected=choiceValue(0x0048cb50,host)!==0;
    if(selected){
      host.call('45965d',0x0048cb94,0);
      host.call('45965d',0x0048cbe0,0x9d);
    }else{
      host.call('45965d',0x0048cb70,0);
    }
    return !selected;
  }
);

/** Original 0x433512 victory prompt teardown. */
export const nativeCloseVictoryPrompt433512=defineNativeFunction(
  {
    address:'0x00433512',name:'FUN_00433512',
    evidence:
      'docs/native-main/pseudocode/00433512.c; prompt surfaces remain host adapters'
  },
  (host:NativeVictorySequenceHost):void=>{
    host.call('45965d',0x0048cc24,0);
    host.call('45965d',0x0048cc50,0x9d);
  }
);

/** Original 0x434D33 ending prompt. */
export const nativePresentVictoryEnding434d33=defineNativeFunction(
  {
    address:'0x00434D33',name:'FUN_00434d33',
    evidence:
      'docs/native-main/pseudocode/00434d33.c; dialogue, item scan and ' +
      'message/sound delivery remain host adapters'
  },
  (host:NativeVictorySequenceHost):void=>{
    host.call('457428',0x9d,0xffff,0,0,1,1);
    host.call('45965d',0x0048dd74,0x9d);
    host.call('457428',0x9d,0xffff,2,0,1,1);
    host.call('45965d',0x0048ddac,0x9d);
    host.call('45778f',0x9d,2,1,1);
    host.call('45965d',0x0048dddc,0x9d);
    host.call('45778f',0x9d,1,1,1);
    host.call('45965d',0x0048de14,0x9d);
    host.call('45778f',0x9d,0,1,1);
    host.call('45965d',0x0048de30,0x9d);
    const selected=choiceValue(0x0048de60,host);
    if(selected===0){
      host.call('45965d',0x0048de80,0);
      host.call('45965d',0x0048de94,0x9d);
      host.call('45778f',0x9d,5,1,1);
      host.call('47467a',0x004b69b0,0x27,1);
      host.waitTicks?.(0x14);
      host.call('45778f',0x9d,0,1,1);
      for(let item=0;item<0x68;item++){
        if(host.itemActive(item)){
          host.call(
            '40d79c',0x004b0770,item,
            (host.itemType(item)&0xff)===2?3:-1,0
          );
        }
      }
      host.call('47467a',0x004b69b0,0x0e,1);
      host.call(
        '42f699',nativeMessageTail(NATIVE_ALL_ITEMS_OBTAINED_FORMAT),2
      );
    }else{
      host.call('45965d',0x0048dee0,0);
      host.call('45965d',0x0048df0c,0x9d);
      host.call('47467a',0x004b69b0,10,1);
      host.call('40dbed',0x004b0770,30000);
      host.call('42f699',nativeMessageTail(NATIVE_GOLD_30000_FORMAT),2);
    }
  }
);

/** Original 0x43353C victory turn transition. */
export const nativeAdvanceVictoryTurn43353c=defineNativeFunction(
  {
    address:'0x0043353C',name:'FUN_0043353c',
    evidence:'docs/native-main/pseudocode/0043353c.c'
  },
  (
    state:NativeVictorySequenceState,host:NativeVictorySequenceHost
  ):void=>{
    host.call('45965d',0x0048cc98,0x9d);
    host.call('45965d',0x0048ccb4,0x9d);
    state.turnNumber=(
      (state.turnNumber&0xffffff00)|((state.turnNumber+1)&0xff)
    )>>>0;
    host.call('433726',state.turnNumber);
    host.call('457428',0x9d,0xffff,1,0,1,1);
    host.call('45965d',0x0048ccc8,0x9d);
    host.call('457428',0x9d,0xffff,2,0,1,1);
    host.call('45965d',0x0048cd08,0x9d);
    host.call('45965d',0x0048cd40,0x9d);
    for(let index=0;index<6;index++){
      host.call('43378d',state.turnNumber);
      state.turnNumber=(
        ((((state.turnNumber>>>8)+1)&0xff)<<8)
        |(state.turnNumber&0xff)
      )>>>0;
      host.call('433726',state.turnNumber);
      host.waitTicks?.(4);
    }
    host.call('44049e',0x004b2c0c);
    host.call('45965d',0x0048cd58,0x9d);
    host.call('45778f',0x9d,1,1,1);
    host.call('45965d',0x0048cd88,0x9d);
    host.call('45778f',0x9d,2,1,1);
    host.call('45965d',0x0048cdb8,0x9d);
    host.call('45778f',0x9d,0,1,1);
    host.call('45965d',0x0048cdec,0x9d);
    host.call('453e32',0x004b4250);
    host.call('43378d',state.turnNumber);
    host.call('45965d',0x0048ce24,0x9d);
  }
);

/** Original 0x433BC8 retreat and formation closure. */
function runCloseVictoryBattle433bc8(
  state:NativeVictorySequenceState,host:NativeVictorySequenceHost
):void{
    host.call('457428',0x9d,0xffff,2,0,1,1);
    host.call('45965d',0x0048d17c,0x9d);
    host.call('433726',state.turnNumber);
    host.waitTicks?.(4);
    host.call('43378d',state.turnNumber);
    state.turnNumber=(state.turnNumber+1)&0xff;
    host.call('433726',state.turnNumber);
    host.call('457428',0x9d,0xffff,1,0,1,1);
    host.call('47467a',0x004b69b0,0,1);
    host.call('43f74f',0x004b2c0c);
    host.call('438308',0x004b2c0c,1,0,0xff,0xff,1);
    host.call('451c03',0x004b4250,1);
    host.call('4539dc',0x004b4250,0xffff,0xff,0);
    host.call('453e32',0x004b4250);
    host.call('453b13',0x004b4250);
    host.call('457428',0x9d,0xffff,2,0,1,1);
    host.call('45778f',0x9d,1,1,1);
    host.call('45778f',0x9d,0,1,1);
    for(let index=0;index<6;index++){
      host.call('43378d',state.turnNumber);
      state.turnNumber=(state.turnNumber-1)&0xff;
      host.call('433726',state.turnNumber);
      host.waitTicks?.(4);
    }
    host.call('451c03',0x004b4250,0);
    host.call('4539dc',0x004b4250,0xffff,0xff,0);
    host.call('453b13',0x004b4250);
    host.call('47467a',0x004b69b0,1,1);
    host.call('44a88a',0x004b3d08);
    host.call('457428',0x9d,0xffff,2,0,1,1);
    host.call('43378d',state.turnNumber);
    host.call('433726',state.turnNumber);
    host.call('45778f',0x9d,1,1,1);
}

/** Original 0x43419F victory turn narration and map restoration. */
export const nativePresentVictoryNarration43419f=defineNativeFunction(
  {
    address:'0x0043419F',name:'FUN_0043419f',
    evidence:'docs/native-main/pseudocode/0043419f.c'
  },
  (
    state:NativeVictorySequenceState,host:NativeVictorySequenceHost
  ):void=>{
    host.call('433726',state.turnNumber);
    host.call('45778f',0x9d,0,1,1);
    host.call('45965d',0x0048d4a8,0x9d);
    host.call('457428',0x9d,0xffff,1,0,1,1);
    host.call('457428',0x9d,0xffff,2,0,1,1);
    host.call('457428',0x9d,0xffff,3,0,1,1);
    host.call('45965d',0x0048d4c0,0x9d);
    host.call('457428',0x9d,0xffff,2,0,1,1);
    host.call('45965d',0x0048d4dc,0x9d);
    host.call('45778f',0x9d,1,1,1);
    host.call('45965d',0x0048d524,0x9d);
    host.call('45778f',0x9d,0,1,1);
    host.call('45965d',0x0048d554,0x9d);
    host.call('45965d',0x0048d584,0x9d);
    for(let index=0;index<2;index++){
      host.call('43378d',state.turnNumber);
      state.turnNumber=decrementHighByte(state.turnNumber);
      host.call('433726',state.turnNumber);
      host.call('403340',0x004b1b18,4);
      host.call('42c4e0');
    }
    host.call('43378d',state.turnNumber);
    state.turnNumber=incrementLowByte(state.turnNumber);
    host.call('433726',state.turnNumber);
    host.call('457428',0x9d,0xffff,1,0,1,1);
    host.call('45965d',0x0048d5a0,0x9d);
    host.call('47467a',0x004b69b0,0,1);
    host.call('43378d',state.turnNumber);
    host.call(
      '45576d',0x004b4250,
      Uint8Array.of(
        state.turnNumber&0xff,(state.turnNumber>>>8)&0xff
      ),
      0
    );
    host.call('433726',state.turnNumber);
    host.call('457428',0x9d,0xffff,2,0,1,1);
    host.call('45965d',0x0048d5d0,0x9d);
    host.call('45778f',0x9d,5,1,1);
    host.call('45965d',0x0048d614,0x9d);
    host.call('45778f',0x9d,0,1,1);
    host.call('45965d',0x0048d64c,0x9d);
    host.call('45778f',0x9d,2,1,1);
    host.call('45965d',0x0048d67c,0x9d);
    host.call('45778f',0x9d,0,1,1);
    host.call('45965d',0x0048d6a8,0x9d);
    host.call('45778f',0x9d,1,1,1);
    host.call('45965d',0x0048d6dc,0x9d);
    host.call('45778f',0x9d,0,1,1);
    host.call('45965d',0x0048d720,0x9d);
    host.call('47467a',0x004b69b0,1,1);
    host.call('453e32',0x004b4250);
    host.call('453b13',0x004b4250);
    host.call(
      '459487',0x9d,(state.cellX+1)&0xff,state.cellY,0xffff
    );
    host.call('457428',0x9d,0xffff,2,0,1,1);
    host.call('45965d',0x0048d748,0x9d);
    host.call('457428',0x9d,0xffff,3,0,1,1);
    host.call('45965d',0x0048d774,0x9d);
    for(let index=0;index<2;index++){
      host.call('43378d',state.turnNumber);
      state.turnNumber=decrementLowByte(state.turnNumber);
      host.call('433726',state.turnNumber);
      host.call('403340',0x004b1b18,4);
      host.call('42c4e0');
    }
    for(let index=0;index<2;index++){
      host.call('43378d',state.turnNumber);
      state.turnNumber=incrementHighByte(state.turnNumber);
      host.call('433726',state.turnNumber);
      host.call('403340',0x004b1b18,4);
      host.call('42c4e0');
    }
    host.call('44049e',0x004b2c04);
    host.call('457428',0x9d,0xffff,2,0,1,1);
    host.call('45965d',0x0048d794,0x9d);
    host.call('45778f',0x9d,5,1,1);
    host.call('45965d',0x0048d7c8,0x9d);
    host.call('45778f',0x9d,0,1,1);
    host.call('45965d',0x0048d7fc,0x9d);
    host.call('453e32',0x004b4250);
    host.call('43378d',state.turnNumber);
    host.call('45965d',0x0048d83c,0x9d);
    host.call('457428',0x9d,0xffff,0,0,1,1);
    host.call('45965d',0x0048d858,0x9d);
    host.call('457428',0x9d,0xffff,2,0,1,1);
    host.call('45965d',0x0048d888,0x9d);
    host.call('45778f',0x9d,2,1,1);
    host.call('45965d',0x0048d8b4,0x9d);
    host.call('45778f',0x9d,1,1,1);
    host.call('45965d',0x0048d8e4,0x9d);
    host.call('45778f',0x9d,0,1,1);
    host.call('45965d',0x0048d91c,0x9d);
  }
);

/** Original 0x4347FF victory branch-specific retreat prompt. */
export const nativePresentVictoryRetreat4347ff=defineNativeFunction(
  {
    address:'0x004347FF',name:'FUN_004347ff',
    evidence:
      'docs/native-main/pseudocode/004347ff.c; ' +
      'dialogue, level-up effects and retreat overlays are host adapters'
  },
  (
    state:NativeVictorySequenceState,host:NativeVictorySequenceHost
  ):void=>{
    if(state.runtimeMode===1){
      host.call('45965d',0x0048d964,0x9d);
      host.call('45778f',0x9d,1,1,1);
      host.call('45965d',0x0048d990,0x9d);
      host.call('45778f',0x9d,0,1,1);
      host.call('45965d',0x0048d9b8,0x9d);
      const selected=choiceValue(0x0048d9e0,host);
      if(selected===0){
        host.call('45965d',0x0048da00,0);
        host.call('45965d',0x0048da1c,0x9d);
        host.call('45778f',0x9d,5,1,1);
        host.call('47467a',0x004b69b0,0x27,1);
        host.waitTicks?.(10);
        host.call('45778f',0x9d,0,1,1);
        host.call('4073b8',0x004a1b68,1,1);
        const maxHp=Number(host.maximumHp(0x004a1b68));
        host.call('43f6cd',0x004b2c0c,maxHp,maxHp);
        const maxMp=Number(host.maximumMp(0x004a1b68));
        host.call('43f70e',0x004b2c0c,maxMp,maxMp);
        host.call('45778f',0,0,1,1);
      }else{
        host.call('45965d',0x0048da34,0);
        host.call('45965d',0x0048da60,0x9d);
        host.call('47467a',0x004b69b0,10,1);
        host.call('40dbed',0x004b0770,2000);
        host.call('42f699',nativeMessageTail(NATIVE_GOLD_2000_FORMAT),2);
      }
    }else if(state.runtimeMode===2){
      host.call('45965d',0x0048da9c,0x9d);
      host.call('45778f',0x9d,1,1,1);
      host.call('45965d',0x0048dad4,0x9d);
      host.call('45778f',0x9d,0,1,1);
      host.call('45965d',0x0048dafc,0x9d);
      if(choiceValue(0x0048db24,host)===0){
        host.call('45965d',0x0048db44,0);
        host.call('45965d',0x0048db60,0x9d);
        host.call('45778f',0x9d,5,1,1);
        host.call('47467a',0x004b69b0,0x27,1);
        host.waitTicks?.(10);
        host.call('45778f',0x9d,0,1,1);
        host.call('4073b8',0x004a1b68,2,1);
        const maxHp=Number(host.maximumHp(0x004a1b68));
        host.call('43f6cd',0x004b2c0c,maxHp,maxHp);
        const maxMp=Number(host.maximumMp(0x004a1b68));
        host.call('43f70e',0x004b2c0c,maxMp,maxMp);
        host.call('45778f',0,0,1,1);
      }else{
        host.call('45965d',0x0048db78,0);
        host.call('45965d',0x0048dba4,0x9d);
        host.call('47467a',0x004b69b0,10,1);
        host.call('40dbed',0x004b0770,4000);
        host.call('42f699',nativeMessageTail(NATIVE_GOLD_4000_FORMAT),2);
      }
    }else if(state.runtimeMode>2){
      host.call('45965d',0x0048dbe0,0x9d);
      host.call('45778f',0x9d,1,1,1);
      host.call('45965d',0x0048dc1c,0x9d);
      host.call('45778f',0x9d,0,1,1);
      host.call('45965d',0x0048dc40,0x9d);
      const selected=choiceValue(0x0048dc74,host);
      if(selected<2){
        host.call('45965d',0x0048dca4,0);
        host.call('45965d',0x0048dcc0,0x9d);
        host.call('45778f',0x9d,5,1,1);
        host.call('47467a',0x004b69b0,0x27,1);
        host.waitTicks?.(10);
        host.call('45778f',0x9d,0,1,1);
        host.call('4073b8',0x004a1b68,selected===0?6:3,1);
        const maxHp=Number(host.maximumHp(0x004a1b68));
        host.call('43f6cd',0x004b2c0c,maxHp,maxHp);
        const maxMp=Number(host.maximumMp(0x004a1b68));
        host.call('43f70e',0x004b2c0c,maxMp,maxMp);
        host.call('45778f',0,0,1,1);
      }else if(selected===2){
        host.call('45965d',0x0048dcd8,0);
        host.call('45965d',0x0048dd04,0x9d);
        host.call('47467a',0x004b69b0,10,1);
        host.call('40dbed',0x004b0770,10000);
        host.call('42f699',nativeMessageTail(NATIVE_GOLD_10000_FORMAT),2);
      }
    }
    host.call('45965d',0x0048dd40,0x9d);
  }
);

/** Original 0x433359 victory sequence dispatcher. */
export const nativeDispatchVictorySequence433359=defineNativeFunction(
  {
    address:'0x00433359',name:'FUN_00433359',
    evidence:
      'docs/native-main/pseudocode/00433359.c; all subordinate UI stages retain native order'
  },
  (
    state:NativeVictorySequenceState,host:NativeVictorySequenceHost
  ):void=>{
    nativeInitializeVictorySequence434f84(state,host);
    if(nativeConfirmVictoryMode433404(state,host)){
      nativeAdvanceVictoryTurn43353c(state,host);
      if(nativeConfirmVictoryResult433d2(host)){
        host.call('4337f4');
        if(nativeConfirmVictoryResult433d2(host)){
          host.call('433bc8');
          if(nativeConfirmVictoryResult433d2(host)){
            nativePresentVictoryNarration43419f(state,host);
          }
        }
      }
      nativeCloseVictoryPrompt433512(host);
    }
    if(state.runtimeMode===1||state.runtimeMode===2||state.runtimeMode>2){
      nativePresentVictoryRetreat4347ff(state,host);
    }
    if(state.cleanupFlag!==0){
      nativePresentVictoryEnding434d33(host);
    }
    host.call('45965d',0x0048c970,0x9d);
  }
);

export interface NativeVictoryMarkerState {
  view:{bytes:Uint8Array};
  blink:number;
}

export interface NativeVictoryMessageGateHost {
  call(address:string,...args:unknown[]):unknown;
  messageReady():boolean;
  mousePressed():boolean;
}

export interface NativeVictoryMarkerHost
  extends NativeVictoryMessageGateHost {
  markerName(marker:number):unknown;
  text:NativeTextState;
}

function readViewDword(view:{bytes:Uint8Array},offset:number):number{
  if(offset+4>view.bytes.length){
    throw new RangeError(`Native victory view dword +0x${offset.toString(16)} is missing`);
  }
  return new DataView(
    view.bytes.buffer,view.bytes.byteOffset+offset,4
  ).getInt32(0,true);
}

/**
 * Original 0x45576D victory map marker card.
 */
export const nativePaintVictoryMarker45576d=defineNativeFunction(
  {
    address:'0x0045576D',name:'FUN_0045576d',
    evidence:
      'docs/native-main/pseudocode/0045576d.c; indexed map resources, text and ' +
      'status icon blits remain host adapters'
  },
  (
    state:NativeVictoryMarkerState,cell:Uint8Array,waitValue:number,
    host:NativeVictoryMarkerHost
  ):void=>{
    const offsetX=(cell[0]??0)-Math.trunc(readViewDword(state.view,4)/0x30);
    const offsetY=(cell[1]??0)-Math.trunc(readViewDword(state.view,8)/0x30);
    const marker=Number(host.call('435991',cell))&0xff;
    if((cell[0]??0)===0xff&&(cell[1]??0)===0xff)return;
    host.call('45461c',state.view);
    host.call('45218f',state.view,offsetX,offsetY,1,1);
    host.call(
      '47e251',offsetX*0x30+readViewDword(state.view,0x3c),
      offsetY*0x30+readViewDword(state.view,0x40),0x30,0x30,
      host.call('40e090','4ae4c8')
    );
    host.call('4544d3',state.view,cell);
    const halfWidth=Math.trunc(readViewDword(state.view,0x14)/0x60)&0xff;
    const halfHeight=Math.trunc(
      (readViewDword(state.view,0x14)/0x60)&0xff
    );
    const drawX=(offsetX+((offsetX<=halfWidth?-3:1)&0xff))&0xff;
    const drawY=(offsetY+((offsetY<halfHeight?0:-1)&0xff))&0xff;
    const screenX=drawX*0x30+readViewDword(state.view,0x3c);
    const screenY=drawY*0x30+readViewDword(state.view,0x40);
    host.call('41e5db');
    host.call('453c17',state.view,drawX,drawY,3,2);
    host.call(
      '451913',screenX+8,screenY+8,0x30,0x30,
      host.call('40e090','4ae4c8'),0
    );
    nativeTextSetRed(host.text,4);
    nativeTextSetGreen(host.text,0x12);
    nativeTextSetBlue(host.text,0);
    nativeTextMoveToXY(
      host.text,Math.trunc((screenX+0x40)/8),screenY+0x0c
    );
    host.call('40faa0','48e360',host.markerName(marker));
    nativeTextMoveToXY(
      host.text,Math.trunc((screenX+0x40)/8),screenY+0x28
    );
    if(Number(host.call('435182',marker))!==0){
      nativeTextSetGreen(host.text,0x35);
      host.call('40faa0','48e364');
    }else if(Number(host.call('455c3a',marker))!==0){
      nativeTextSetGreen(host.text,0x15);
      host.call('40faa0','48e370');
    }
    nativeTextSetGreen(host.text,0x12);
    for(let icon=0;icon<4;icon++){
      const source=host.call(
        '47fa40','4aeb50',icon*0x100+0x1a5c0,0,4
      );
      if(!(source instanceof Uint8Array)){
        throw new RangeError('Native victory status icon is missing');
      }
      const pixels=new Uint8Array(0x100);
      host.call('47fcfd',pixels,source,0x100);
      nativeRemapDuelGrayscale43087a(pixels,0x10,0x10,{
        channel:()=>0,mappedIndex:value=>value
      });
      host.call(
        '451913',screenX+0x10+icon*0x20,screenY+0x44,
        0x10,0x10,pixels,4
      );
    }
    if(Number(host.call('420ab6',marker))!==0){
      host.call(
        '451913',screenX+0x10,screenY+0x44,0x10,0x10,
        host.call('47fa40','4aeb50',0x1a5c0,0,4),4
      );
    }
    if(Number(host.call('420b17',marker))!==0){
      host.call(
        '451913',screenX+0x30,screenY+0x44,0x10,0x10,
        host.call('47fa40','4aeb50',0x1a6c0,0,4),4
      );
    }
    if(Number(host.call('420b98',marker))!==0){
      host.call(
        '451913',screenX+0x50,screenY+0x44,0x10,0x10,
        host.call('47fa40','4aeb50',0x1a7c0,0,4),4
      );
    }
    if(Number(host.call('420b42',marker))!==0){
      host.call(
        '451913',screenX+0x70,screenY+0x44,0x10,0x10,
        host.call('47fa40','4aeb50',0x1a8c0,0,4),4
      );
    }
    host.call('41e5f6');
    if(waitValue!==0){
      host.call('42c600');
      nativeBlinkVictoryMarker455cb2(state,host);
      host.call('42c600');
      host.call('453e81',state.view,1);
      host.call('453e32',state.view);
    }
  }
);

/** Original 0x455CB2 victory marker blink/wait loop. */
export const nativeBlinkVictoryMarker455cb2=defineNativeFunction(
  {
    address:'0x00455CB2',name:'FUN_00455cb2',
    evidence:
      'docs/native-main/pseudocode/00455cb2.c; timer/input gates and battlefield draw remain host adapters'
  },
  (
    state:NativeVictoryMarkerState,host:NativeVictoryMessageGateHost
  ):void=>{
    state.blink=10;
    host.call('42b81b',10);
    host.call('453e81',state.view,1);
    host.call('42c4cb',4);
    while(!host.mousePressed()){
      if(host.messageReady()){
        state.blink^=1;
        host.call('42b81b',state.blink);
        host.call('453ea8',state.view);
        host.call('406730','4b3d08');
        host.call('453b13',state.view);
        host.call('42c4cb',4);
      }
    }
    host.call('453e81',state.view,0);
    host.call('42b81b',0);
  }
);

