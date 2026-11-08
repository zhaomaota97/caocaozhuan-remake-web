import {defineNativeFunction} from '../registry';
import {
  NATIVE_BATTLE_TIMEOUT_RETREAT_FORMAT,NATIVE_NO_ACTIONABLE_UNIT_FORMAT,
  NATIVE_SAVE_PROGRESS_FORMAT,nativeMessageTail
} from './nativeMessages';
import type {NativeRecord} from './recordFields';

export interface NativeBattleTurnState {
  bytes:Uint8Array;
  actors:readonly NativeRecord[];
  view:unknown;
  rotation:number;
}

export interface NativeBattleTurnLifecycleHost {
  unitId(actor:NativeRecord):number;
  actorClass(actor:NativeRecord):number;
  actorMode(actor:NativeRecord):number;
  hasFlag(actor:NativeRecord,mask:number):boolean;
  updateWindow(window:unknown):void;
  showWindow(window:unknown,command:number):void;
  commonWord():number;
  previousBattleSession():boolean;
  clearPreviousBattleSession():void;
  setGlobalFlags(value:number):void;
  characterRecord(unitId:number):NativeRecord;
  call(address:string,...args:unknown[]):number;
}

function requireByte(state:NativeBattleTurnState,offset:number):number{
  const value=state.bytes[offset];
  if(value===undefined)throw new RangeError(
    'Native battle-turn state is truncated'
  );
  return value;
}

function writeStateDword(
  state:NativeBattleTurnState,offset:number,value:number
):void{
  if(offset+4>state.bytes.length)throw new RangeError(
    'Native battle-turn state is truncated'
  );
  new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  ).setUint32(offset,value>>>0,true);
}

/** Original 0x44E706 next actionable-unit rotation. */
export const nativeRotateAvailableUnit44e706=defineNativeFunction(
  {
    address:'0x0044E706',name:'FUN_0044e706',
    evidence:
      'docs/native-main/pseudocode/0044e706.c; actor flags, selection context ' +
      'and action-menu enable state remain host adapters'
  },
  (
    state:NativeBattleTurnState,host:NativeBattleTurnLifecycleHost
  ):0|1=>{
    const candidates:number[]=[];
    for(let slot=0;slot<0x23;slot++){
      const actor=state.actors[slot];
      if(!actor)throw new RangeError(`Native actor slot ${slot} is missing`);
      if(
        !host.hasFlag(actor,2)
        &&!host.hasFlag(actor,4)
        &&host.actorClass(actor)===2
        &&host.actorMode(actor)===7
      ){
        const available=host.call('43ff54',actor)!==0;
        if(available&&!host.hasFlag(actor,8))candidates.push(slot);
      }
    }
    if(candidates.length===0){
      host.call(
        '42f699',nativeMessageTail(NATIVE_NO_ACTIONABLE_UNIT_FORMAT),0
      );
      return 1;
    }
    state.rotation++;
    if(candidates.length<=state.rotation)state.rotation=0;
    const context=host.call('453e32',state.view);
    host.call(
      '455298',state.view,
      ((context&0xffffff00)|candidates[state.rotation]!)>>>0
    );
    return 0;
  }
);

/** Original 0x44EBFD battle-session teardown preparation. */
export const nativePrepareBattleTeardown44ebfd=defineNativeFunction(
  {
    address:'0x0044EBFD',name:'FUN_0044ebfd',
    evidence:
      'docs/native-main/pseudocode/0044ebfd.c; actor filtering and character ' +
      'writeback preserve 0x418C90/0x45F670/0x41A190 call order'
  },
  (
    state:NativeBattleTurnState,host:NativeBattleTurnLifecycleHost
  ):void=>{
    host.call('476176',0x004b6bc0,0);
    host.call('4759bc',0);
    host.call('44a421',state);
    host.call('479bf1');
    host.updateWindow(0x004b6a68);
    if(requireByte(state,1)!==2)return;
    let result=0;
    while(result!==4&&result!==2){
      result=host.call('4180c1',0x00492f90);
      host.call('47eac4');
    }
    for(let slot=0;slot<0x23;slot++){
      const actor=state.actors[slot];
      if(!actor)continue;
      if(host.actorClass(actor)!==2)continue;
      const unitId=host.unitId(actor);
      if(host.call('41a190',unitId)===0)continue;
      const character=host.characterRecord(unitId);
      const value=host.call('44f9c0',character);
      const mapped=host.call('47fab5',value,1,0xff);
      host.call('443180',character,mapped&0xff);
    }
    host.call('4764b8');
    host.call('47b4f7');
    host.call('44ed5b');
    host.call('4180c1',0x00492f90);
  }
);

/** Original 0x44ED5B battle phase-screen close/refresh sequence. */
export const nativeRefreshBattlePhaseScreen44ed5b=defineNativeFunction(
  {
    address:'0x0044ED5B',name:'FUN_0044ed5b',
    evidence:'docs/native-main/pseudocode/0044ed5b.c'
  },
  (
    host:NativeBattleTurnLifecycleHost
  ):void=>{
    host.call('41e68f');
    host.call('41e1e9');
    host.call('40be00',0x004ac63c,4);
    if(host.call(
      '42f699',nativeMessageTail(NATIVE_SAVE_PROGRESS_FORMAT),1
    )!==0)host.call('41a466');
    host.call('41e222');
  }
);

/** Original 0x44ED93 one battle-side activation transaction. */
export const nativeActivateBattleSide44ed93=defineNativeFunction(
  {
    address:'0x0044ED93',name:'FUN_0044ed93',
    evidence:
      'docs/native-main/pseudocode/0044ed93.c; phase transition, faction update and ' +
      'battle controller calls remain host adapters'
  },
  (
    state:NativeBattleTurnState,resetValue:number,
    host:NativeBattleTurnLifecycleHost
  ):void=>{
    host.call('449eca',state);
    host.call('44ac28',state,requireByte(state,2)+1,0,resetValue);
    if(resetValue===0){
      state.bytes[0x10]=0;
      host.call('44c601');
      if(requireByte(state,1)!==0)return;
      for(let slot=0;slot<0x23;slot++){
        const actor=state.actors[slot];
        if(!actor)continue;
        host.call('43c7d6',actor);
        host.call('43c975',actor);
      }
      host.call('44df61',0);
      for(let slot=0;slot<0x23;slot++){
        const actor=state.actors[slot];
        if(actor)host.call('43cddd',actor);
      }
    }
    writeStateDword(state,0x520,1);
    host.call('449de6',1);
    host.call('44e0d9',state);
    writeStateDword(state,0x520,0);
    host.call('449de6',0);
    if(requireByte(state,1)===0)host.call('44e851',state);
  }
);

/** Original 0x44EEC5 battle-side turn loop and exhaustion transition. */
export const nativeAdvanceBattleSide44eec5=defineNativeFunction(
  {
    address:'0x0044EEC5',name:'FUN_0044eec5',
    evidence:
      'docs/native-main/pseudocode/0044eec5.c; AI/player side dispatch and actor ' +
      'removal remain host adapters'
  },
  (
    state:NativeBattleTurnState,initialReset:number,
    host:NativeBattleTurnLifecycleHost
  ):number=>{
    let reset=initialReset;
    let resultState=requireByte(state,1);
    while(resultState===0&&requireByte(state,3)>requireByte(state,2)){
      state.rotation=0;
      if(reset===0&&requireByte(state,2)!==0){
        host.call('449f91',state,0xff);
      }
      if(requireByte(state,1)===0){
        host.call('44ed93',state,reset);
        reset=0;
        if(requireByte(state,1)===5){
          host.call('44a421',state);
          host.call('479bf1');
          host.call('476176',0x004b6bc0,0);
          host.call('41e5c2');
          host.call('47b4f7');
          host.call('4764b8');
          return requireByte(state,1);
        }
      }
      state.bytes[2]=(requireByte(state,2)+1)&0xff;
      resultState=requireByte(state,1);
    }
    if(resultState===0){
      host.call(
        '42f699',nativeMessageTail(NATIVE_BATTLE_TIMEOUT_RETREAT_FORMAT),2
      );
      let removed=false;
      for(let slot=0;slot<0x23;slot++){
        const actor=state.actors[slot];
        if(actor&&host.unitId(actor)===0){
          host.call('441744',actor,0,0);
          removed=true;
        }
      }
      const first=state.actors[0];
      if(
        !removed&&first&&host.actorClass(first)===2
      )host.call('441744',first,0,0);
      state.bytes[1]=3;
    }
    host.call('44ebfd',state);
    return requireByte(state,1);
  }
);

/** Original 0x44F053 battle session entry. */
export const nativeRunBattleSession44f053=defineNativeFunction(
  {
    address:'0x0044F053',name:'FUN_0044f053',
    evidence:
      'docs/native-main/pseudocode/0044f053.c; cached previous-session flag, ' +
      'global reset and queue/message-pump order'
  },
  (
    state:NativeBattleTurnState,
    host:NativeBattleTurnLifecycleHost
  ):number=>{
    const previous=host.previousBattleSession();
    host.call(previous?'44d092':'44d427',state);
    host.setGlobalFlags(0);
    host.clearPreviousBattleSession();
    host.call('44a3f6',state);
    host.call('44a971',state);
    if(requireByte(state,1)===0&&!previous){
      while(host.call('44f7b0',0x00492f90)!==0){
        host.call('4180c1',0x00492f90);
        host.call('47eac4');
      }
    }
    host.call('449ef0',state);
    host.call('44a2fc',state);
    host.call('449eca',state);
    host.call('449ea4');
    host.call('476176',0x004b6bc0,1);
    if((host.commonWord()&0x8000)!==0){
      host.call('44a88a',state);
      host.showWindow(0x004b5fd8,8);
      state.bytes.fill(0,0x51c,0x520);
      host.call('44a6db',state);
    }
    host.call('44eec5',state,previous?1:0);
    return requireByte(state,1);
  }
);
