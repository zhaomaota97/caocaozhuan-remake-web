import {defineNativeFunction} from '../registry';
import type {NativeRecord} from './recordFields';
import {NATIVE_SEALED_FORMAT} from './nativeMessages';

export interface NativeBattleActionControllerHost {
  call(address:string,...args:unknown[]):number;
}

/** Original 0x43F4D3 terrain sound selector wrapper. */
export const nativePlayTerrainSound43f4d3=defineNativeFunction(
  {
    address:'0x0043F4D3',name:'FUN_0043f4d3',
    evidence:
      'docs/native-main/pseudocode/0043f4d3.c; terrain lookup and sound delivery ' +
      'remain host adapters'
  },
  (
    selector:number,host:NativeBattleActionControllerHost
  ):void=>{
    host.call('43f38b',selector&0xff,0xffff,0xff);
  }
);

export interface NativeBattleActorActionState {
  actor:NativeRecord;
}

/**
 * Original 0x43DC21 actor action-menu selection dispatch.
 */
export const nativeDispatchActorMenu43dc21=defineNativeFunction(
  {
    address:'0x0043DC21',name:'FUN_0043dc21',
    evidence:
      'docs/native-main/pseudocode/0043dc21.c; actor flags, menu selection and ' +
      'message delays remain host adapters'
  },
  (
    state:NativeBattleActorActionState,
    host:NativeBattleActionControllerHost
  ):void=>{
    if(host.call('4066e0',state.actor,4)!==0){
      host.call('47467a',0x004b69b0,2,1);
      host.call('42f699',NATIVE_SEALED_FORMAT,2);
      return;
    }
    while(host.call('425af0',state.actor,2)===0){
      const item=host.call('4664cb',state.actor)&0xff;
      if(item===0xff)break;
      host.call('43dc99',state.actor,item);
    }
  }
);

/**
 * Original 0x43DCDC modal shop-dialog selection loop.
 */
export const nativeDispatchShopDialog43dcdc=defineNativeFunction(
  {
    address:'0x0043DCDC',name:'FUN_0043dcdc',
    evidence:
      'docs/native-main/pseudocode/0043dcdc.c; dialog selection and actor action ' +
      'dispatch remain host adapters'
  },
  (
    state:NativeBattleActorActionState,
    host:NativeBattleActionControllerHost
  ):void=>{
    while(host.call('425af0',state.actor,2)===0){
      const result=host.call('43dd2b',state.actor)&0xff;
      if(result===0xff)break;
      host.call('43dda8',state.actor,result);
    }
  }
);

/** Original 0x43DD2B modal shop-dialog constructor/run/destructor. */
export const nativeRunShopDialog43dd2b=defineNativeFunction(
  {
    address:'0x0043DD2B',name:'FUN_0043dd2b',
    evidence:
      'docs/native-main/pseudocode/0043dd2b.c; modal dialog object and message ' +
      'pump remain host adapters'
  },
  (
    actor:NativeRecord,mainWindow:unknown,
    host:NativeBattleActionControllerHost
  ):number=>{
    const dialog=new Uint8Array(0x110);
    host.call('43e340',dialog);
    host.call('472a10',dialog,actor);
    const result=host.call('46eba9',dialog,mainWindow);
    host.call('43e3a0',dialog);
    return result;
  }
);

/** Original 0x43DDA8 selected shop-dialog action commit. */
export const nativeCommitShopDialog43dda8=defineNativeFunction(
  {
    address:'0x0043DDA8',name:'FUN_0043dda8',
    evidence:'docs/native-main/pseudocode/0043dda8.c'
  },
  (
    state:NativeBattleActorActionState,item:number,
    host:NativeBattleActionControllerHost
  ):void=>{
    const success=host.call(
      '41dc43',0x00497750,item&0xff,
      state.actor.bytes[4]??0,1,0
    );
    if(success!==0)host.call('442718',state.actor,6);
  }
);

export interface NativeTargetActionState {
  actor:NativeRecord;
  coordinates:number;
  actorClass:number;
  actorStatus:number;
  globalFlags:number;
}

/**
 * Original 0x43E273 animated target-selection wrapper.
 */
export const nativeDispatchTargetAction43e273=defineNativeFunction(
  {
    address:'0x0043E273',name:'FUN_0043e273',
    evidence:
      'docs/native-main/pseudocode/0043e273.c; actor class, target coordinates ' +
      'and selection controller remain host adapters'
  },
  (
    state:NativeTargetActionState,second:number,third:number,
    host:{call(address:string,...args:unknown[]):number}
  ):0|1=>{
    if(
      state.actorClass!==7
      &&(state.globalFlags&4)===0
    )return 0;
    if(!state.actor)throw new RangeError(
      'Native target-action actor is missing'
    );
    const result=host.call(
      '436586',state.actor,state.coordinates,second,third,0
    );
    return (result&0xff)===0xff?0:1;
  }
);
