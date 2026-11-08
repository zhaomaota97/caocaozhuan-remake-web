import {defineNativeFunction} from '../registry';
import type {NativeRecord} from './recordFields';
import {
  NATIVE_ACTION_BLOCKED_BY_UNIT_FORMAT,NATIVE_ALREADY_ACTED_FORMAT,
  NATIVE_ALLY_UNIT_FORMAT,NATIVE_CONFUSED_FORMAT,
  NATIVE_ENEMY_UNIT_FORMAT,NATIVE_NOT_MOVEMENT_RANGE_FORMAT
} from './nativeMessages';

export interface NativeBattlePair {
  x:number;
  y:number;
}

export interface NativeBattleActionStateHost {
  view:unknown;
  globalFlags():number;
  selectUnitPair():NativeBattlePair;
  cellAt(pair:NativeBattlePair):number;
  path(actor:NativeRecord,pair:NativeBattlePair):Uint8Array;
  neighbor(
    actor:NativeRecord,direction:number
  ):NativeBattlePair|undefined;
  unitId(actor:NativeRecord):number;
  characterRecord(unitId:number):NativeRecord;
  actor(slot:number):NativeRecord|undefined;
  buffer(address:string,offset:number,size:number):Uint8Array;
  isWindowVisible(window:unknown):boolean;
  attackRange(actor:NativeRecord):number;
  /** Browser host yields before the blocking action-menu input loop. */
  stopBeforeActionInput?():boolean;
  /** Browser host yields after the current action row dispatches. */
  stopAfterActionDispatch?():boolean;
  call(address:string,...args:unknown[]):number;
}

function actorByte(actor:NativeRecord,offset:number):number{
  const value=actor.bytes[offset];
  if(value===undefined)throw new RangeError('Native battle actor is truncated');
  return value;
}

function writeActorByte(
  actor:NativeRecord,offset:number,value:number
):void{
  if(offset>=actor.bytes.length)throw new RangeError(
    'Native battle actor is truncated'
  );
  actor.bytes[offset]=value&0xff;
}

/**
 * Original 0x43D538 manual/AI action state machine.
 */
export const nativeRunBattleActionState43d538=defineNativeFunction(
  {
    address:'0x0043D538',name:'FUN_0043d538',
    evidence:
      'docs/native-main/pseudocode/0043d538.c; selection, map cells, path helpers ' +
      'and battle animation remain host adapters'
  },
  (
    actor:NativeRecord,host:NativeBattleActionStateHost
  ):0|1=>{
    let state:number;
    let first=host.attackRange(actor)&0xff;
    const friendly=host.call('406710',actor)!==0;
    const globalFlags=host.globalFlags()>>>0;
    if(!friendly&&(globalFlags&4)===0){
      state=0;
    }else if(
      (
        host.call('425af0',actor,0x80)===0
        &&host.call('425ad0',actor)===7
      )
      ||(globalFlags&4)!==0
    ){
      if(host.call('4066e0',actor,8)===0){
        state=host.call('425af0',actor,2)!==0?6:0xff;
      }else{
        state=5;
      }
    }else{
      state=1;
    }

    const budget=host.call('43f74f',actor)&0xff;
    host.call(
      '438308',actor,
      actorByte(actor,6)|(actorByte(actor,7)<<8),
      budget,0,0xff,0xff,1
    );
    if(
      host.call('43ff54',actor)===0
      &&host.call('425ad0',actor)!==7
    ){
      host.call('4350f0',host.view,1);
    }else{
      host.call('451c03',host.view,1);
    }
    if(first!==0xff){
      host.call(
        '4539dc',host.view,
        actorByte(actor,6)|(actorByte(actor,7)<<8),first,0
      );
    }
    host.call('453b13',host.view);

    let selected={x:0xff,y:0xff};
    if(state===0xff){
      selection: while(true){
        while(state===0xff){
          selected=host.selectUnitPair();
          if(selected.x===0xff){
            state=2;
            break;
          }
          if(
            host.call('4401a8',actor,selected)!==0
            &&host.cellAt(selected)!==0xff
          ){
            state=4;
            break;
          }
          if(
            // Ghidra's parameter is int*, so `param_1 + 1` is native actor
            // byte +0x04 (the battle slot/cache index), not unit byte +0x01.
            (host.call('435884',selected)&0xff)===actorByte(actor,4)
          ){
            state=3;
            break;
          }
          if((globalFlags&8)!==0)break;
          host.call('47467a',0x004b69b0,2,1);
          const invalidSlot=host.call('435884',selected)&0xff;
          const invalidCell=host.cellAt(selected);
          host.call(
            '42f699',
            invalidSlot===0xff||invalidCell===0xff
              ?NATIVE_ACTION_BLOCKED_BY_UNIT_FORMAT
              :NATIVE_NOT_MOVEMENT_RANGE_FORMAT,
            2
          );
        }
        if(state!==0xff)break selection;
        if((host.call('435884',selected)&0xff)!==0xff)continue;
        host.call('4350c0',actor,selected,0,0);
        state=3;
        break;
      }
    }

    if(state===0||state===1||state===5||state===6){
      selected=host.selectUnitPair();
      if(selected.x===0xff){
        host.call('47467a',0x004b69b0,1,1);
      }else{
        host.call('47467a',0x004b69b0,2,1);
        const format=state===0
          ?NATIVE_ENEMY_UNIT_FORMAT
          :state===1
            ?NATIVE_ALLY_UNIT_FORMAT
            :state===5
              ?NATIVE_CONFUSED_FORMAT
              :NATIVE_ALREADY_ACTED_FORMAT;
        host.call('42f699',format,2);
      }
    }else if(state===2){
      host.call('47467a',0x004b69b0,1,1);
    }
    host.call('451c03',host.view,0);
    host.call('4350f0',host.view,0);
    host.call(
      '4539dc',host.view,
      actorByte(actor,6)|(actorByte(actor,7)<<8),0xff,0
    );
    host.call('453b13',host.view);

    if(state===3){
      host.call('47467a',0x004b69b0,0,1);
      return 1;
    }
    if(state!==4)return 0;

    const directions=host.path(actor,selected);
    host.call('45f710',selected);
    host.call('442ae4',actor);
    for(const direction of directions){
      if(host.call(
        '43b420',
        actorByte(actor,6)|(actorByte(actor,7)<<8),
        selected
      )!==0)break;
      const next=host.neighbor(actor,direction);
      if(next&&next.x!==0xff){
        host.call('44201b',actor,direction);
        writeActorByte(actor,6,next.x);
        writeActorByte(actor,7,next.y);
      }
    }
    host.call('442abb',actor);
    host.call('442718',actor,4);
    return 1;
  }
);

/**
 * Original 0x43DADA automatic adjacent-target selection.
 */
export const nativeSelectAdjacentTarget43dada=defineNativeFunction(
  {
    address:'0x0043DADA',name:'FUN_0043dada',
    evidence:
      'docs/native-main/pseudocode/0043dada.c; target scan, map occupancy and ' +
      'actor presentation remain host adapters'
  },
  (
    actor:NativeRecord,host:NativeBattleActionStateHost
  ):void=>{
    host.call('43f917',actor);
    let selected=host.call(
      '45533d',host.view,actorByte(actor,4),
      host.attackRange(actor),1,0xff
    )&0xff;
    if(selected===0xff)return;
    host.call('435829',actorByte(actor,4),selected);
    host.call('4064f1',0x004927f0,actorByte(actor,4),selected);
    const unavailable=host.call(
      '472c90',0x004b2c50+selected*0x24
    );
    if(unavailable===0){
      const character=host.characterRecord(
        host.unitId(actor)>>>0
      );
      if(host.call('407a09',character,0,'.')!==0){
        host.buffer('4aeb38',0x12c0,0x640).fill(0xff);
        selected=host.call(
          '436586',actor,
          actorByte(actor,6)|(actorByte(actor,7)<<8),
          host.attackRange(actor),0,0
        )&0xff;
        if(selected!==0xff){
          host.call('435829',actorByte(actor,4),selected);
          host.call(
            '4064f1',0x004927f0,actorByte(actor,4),selected
          );
        }
      }
    }
    host.call('442718',actor,6);
    host.call('453b13',host.view);
  }
);

/**
 * Original 0x43DDE3 battle-unit action controller.
 */
export const nativeRunUnitActionController43dde3=defineNativeFunction(
  {
    address:'0x0043DDE3',name:'FUN_0043dde3',
    evidence:
      'docs/native-main/pseudocode/0043dde3.c; unit selection, effect-table gates, ' +
      'window visibility and action menu callbacks remain host adapters'
  },
  (
    actor:NativeRecord,host:NativeBattleActionStateHost
  ):0|1=>{
    const originalPosition=
      actorByte(actor,6)|(actorByte(actor,7)<<8);
    const originalFacing=actorByte(actor,0x0f);
    const actorClass=host.call('41df70',actor)&0xff;
    const unitId=host.unitId(actor);
    let effectAvailable=false;
    host.call('453e32',host.view);
    if(host.isWindowVisible(0x004b7508)){
      host.call(
        '479795',host.call('45f670',actor)
      );
    }
    if(host.call('43d538',actor)===0)return 0;
    host.call('45f650',0x004b5df0,unitId);
    host.call('44a88a',0x004b3d08);
    host.call(
      '45bba0',0x004b5e98,actorByte(actor,6),actorByte(actor,7)
    );
    const range=host.attackRange(actor)&0xff;
    if(host.call(
      '43e273',actorByte(actor,4),range,0
    )!==0){
      host.call('43e440',0x004b5e98,1);
    }
    const character=host.characterRecord(unitId);
    if(host.call('407a09',character,0,'3')!==0){
      host.call('45f710',{value:0});
      for(let direction=0;direction<4&&!effectAvailable;direction++){
        const pair=host.neighbor(actor,direction);
        if(!pair||pair.x===0xff)continue;
        const slot=host.call('435884',pair)&0xff;
        if(slot===0xff)continue;
        const target=host.actor(slot);
        if(!target)throw new RangeError(
          `Native battle actor slot ${slot} is missing`
        );
        for(let effect=0;effect<0x44&&!effectAvailable;effect++){
          const classValue=host.call('41df70',target)&0xff;
          const value=host.call(
            '409580',0x004af4c0+effect*0x46,classValue
          )&0xff;
          if(value===0)continue;
          const compareClass=host.call('41df70',target)&0xff;
          const compareValue=host.call(
            '409580',0x004af4c0+effect*0x46,compareClass
          )&0xff;
          const targetUnitId=host.call('45f670',target);
          const limit=host.call(
            '4065d0',host.characterRecord(targetUnitId)
          )&0xff;
          if(compareValue<=limit)effectAvailable=true;
        }
      }
    }
    for(
      let effect=0;
      effect<=0x43&&!effectAvailable;
      effect++
    ){
      const value=host.call(
        '409580',0x004af4c0+effect*0x46,actorClass
      )&0xff;
      if(value===0)continue;
      const compareValue=host.call(
        '409580',0x004af4c0+effect*0x46,actorClass
      )&0xff;
      const limit=host.call(
        '4065d0',character
      )&0xff;
      if(compareValue<=limit)effectAvailable=true;
    }
    if(effectAvailable)host.call('435110',0x004b5e98,1);
    if(host.call('40d9ee',0x004b0770)!==0){
      host.call('43e460',0x004b5e98,1);
    }
    host.call('435130',0x004b5e98,1);
    if(host.stopBeforeActionInput?.()===true)return 1;

    let action=0;
    while(
      host.call('425af0',actor,2)===0
      &&action!==0xff
    ){
      action=host.call('45e69a')&0xff;
      host.call('SendMessageA',0x004b6a68,0x202,0,0);
      if(action===1)host.call('43dada',actor);
      else if(action===2)host.call('43dc21',actor);
      else if(action===3)host.call('43dcdc',actor);
      else if(action===4)host.call('442718',actor,6);
      if(action!==0xff&&host.stopAfterActionDispatch?.()===true)return 1;
    }
    if(action===0xff){
      host.call('406690',actor,4);
      host.call('4350c0',actor,originalPosition,0,0);
      writeActorByte(actor,0x0f,originalFacing);
      if(actorByte(actor,0x0f)===1){
        host.call('43fd34',actor,1);
      }else if(actorByte(actor,0x0f)===3){
        host.call('43fd34',actor,0);
      }
    }
    host.call('43fcc9',actor);
    host.call('44a88a',0x004b3d08);
    if(action!==0xff&&host.call('425af0',actor,2)!==0)return 1;
    return 0;
  }
);
