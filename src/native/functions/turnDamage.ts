import {defineNativeFunction} from '../registry';
import {
  nativeUnitStateMask
} from './accessors';
import {
  nativeReadFirstDwordActor
} from './miscNativeFunctions';
import {
  nativeCopyRecordWord,nativeEffectByte1d,nativeMenuByte18,
  nativeMenuByte19,nativeMenuByte1a,nativeMenuByte1b,nativeMenuByte1c,
  nativeWindowDword10
} from './recordFields';
import {
  nativeClampActorHp
} from './recordFields';
import {
  nativeBattleCellToClient,nativeCenterCameraOnTile
} from './camera';
import type {NativeRecord} from './recordFields';
import type {NativeBattleActorRecord}
  from './battleActorUtility';
import type {NativeBattleViewState} from './battleView';

export interface NativeTurnDamageHost {
  battleRecords:readonly NativeBattleActorRecord[];
  characterRecord(unitId:number):NativeRecord;
  characterMaxHp(character:NativeRecord,actor:NativeRecord):number;
  view:NativeBattleViewState;
  mapWidth:number;
  mapHeight:number;
  showDamage(
    slot:number,hpDamage:number,remainingHp:number
  ):void|Promise<void>;
  showCameraStep?(
    step:{x:number;y:number}
  ):void|Promise<void>;
  removeFromRoster(unitId:number):void;
}

/**
 * Original 0x44DF61 turn-boundary damage pass.
 *
 * Parameter zero scans slots 0x00..0x22; nonzero scans 0x23..0x72. Records
 * without state bit 0x10 are unchanged. Damage is at least one and exactly
 * one tenth of native maximum HP, capped at current HP minus one. The native
 * order is coordinate copy, camera center, damage display, HP writeback and
 * roster removal.
 */
export const nativeApplyTurnDamage44df61=defineNativeFunction(
  {
    address:'0x0044DF61',
    name:'FUN_0044df61',
    evidence:
      'docs/native-main/pseudocode/0044df61.c; exact half-scan boundaries, ' +
      'one-tenth HP damage and presentation/writeback order'
  },
  async(secondHalf:number,host:NativeTurnDamageHost):Promise<void>=>{
    const first=(secondHalf!==0?0x23:0)>>>0;
    const end=(secondHalf!==0?0x73:0x23)>>>0;
    for(let slot=first;slot<end;slot++){
      const actor=host.battleRecords[slot];
      if(!actor||nativeUnitStateMask(actor,0x10)===0)continue;
      const unitId=nativeReadFirstDwordActor(actor)>>>0;
      const character=host.characterRecord(unitId);
      let damage=Math.trunc(
        (host.characterMaxHp(character,actor)>>>0)/10
      );
      if(damage===0)damage=1;
      const currentHp=nativeWindowDword10(actor)>>>0;
      const applied=currentHp<=damage
        ?(currentHp-1)>>>0
        :damage>>>0;
      const coordinates={bytes:new Uint8Array(2)};
      nativeCopyRecordWord(coordinates,0,actor,6);
      const cameraSteps=nativeCenterCameraOnTile({
        record:host.view,
        x:coordinates.bytes[0]!,
        y:coordinates.bytes[1]!,
        mapWidth:host.mapWidth,
        mapHeight:host.mapHeight
      });
      for(const step of cameraSteps)await host.showCameraStep?.(step);
      await host.showDamage(slot,applied,(currentHp-applied)>>>0);
      nativeClampActorHp(
        actor,host.characterMaxHp(character,actor),
        (currentHp-applied)>>>0
      );
      host.removeFromRoster(unitId);
    }
  }
);

export interface NativeActorRemovalEffectHost {
  battleRecords:readonly NativeBattleActorRecord[];
  view:NativeBattleViewState;
  mapWidth:number;
  mapHeight:number;
  effectState:unknown;
  resource(offset:number):Uint8Array;
  call(address:string,...args:unknown[]):number;
  showCameraStep?(
    step:{x:number;y:number}
  ):void|Promise<void>;
  removeFromRoster(unitId:number):void;
}

function removalEffectCode(
  slot:number,mode:number,status:number,
  host:NativeActorRemovalEffectHost
):number{
  const actor=host.battleRecords[slot&0xff];
  if(!actor)return -1;
  const value=(getter:()=>number):number=>slot===0xff?0:getter();
  let code=-1;
  if(mode===0){
    const stat=value(()=>nativeMenuByte18(actor));
    code=status<stat?0x27:stat<status?0x22:-1;
  }else if(mode===1){
    const stat=value(()=>nativeMenuByte19(actor));
    code=status<stat?0x28:stat<status?0x23:-1;
  }else if(mode===2){
    const stat=value(()=>nativeMenuByte1a(actor));
    code=status<stat?0x27:stat<status?0x22:-1;
  }else if(mode===3){
    const stat=value(()=>nativeMenuByte1b(actor));
    code=status<stat?0x29:stat<status?0x24:-1;
  }else if(mode===4){
    const stat=value(()=>nativeMenuByte1c(actor));
    code=status<stat?0x2a:stat<status?0x25:-1;
  }else if(mode===5){
    const stat=value(()=>nativeEffectByte1d(actor));
    code=status<stat?0x2f:stat<status?0x2e:-1;
  }else if(mode===6){
    if((status&0x80)!==0)code=0x2c;
    else{
      if((status&2)!==0)code=0x32;
      if((status&4)!==0)code=0x33;
      if((status&8)!==0)code=0x30;
      if((status&0x10)!==0)code=0x31;
    }
  }
  return code;
}

/**
 * Original 0x43E69F actor removal effect.
 *
 * The function centers the actor cell, chooses a MEFF entry from one of six
 * native attribute comparisons or the status-bit mode, opens/plays/tears down
 * the `MEFF_E5` resource and then removes the actor's unit id from the roster.
 */
export const nativePresentActorRemoval43e69f=defineNativeFunction(
  {
    address:'0x0043E69F',
    name:'FUN_0043e69f',
    evidence:
      'docs/native-main/pseudocode/0043e69f.c; exact cell projection, seven ' +
      'MEFF selection modes and roster removal order'
  },
  async(
    slotValue:number,modeValue:number,statusValue:number,
    host:NativeActorRemovalEffectHost
  ):Promise<void>=>{
    const slot=slotValue&0xff;
    const actor=host.battleRecords[slot];
    if(!actor)return;
    const packed=actor.bytes[6]!|(actor.bytes[7]!<<8);
    const cameraSteps=nativeCenterCameraOnTile({
      record:host.view,x:packed&0xff,y:(packed>>>8)&0xff,
      mapWidth:host.mapWidth,mapHeight:host.mapHeight
    });
    for(const step of cameraSteps)await host.showCameraStep?.(step);
    nativeBattleCellToClient(host.view,packed);
    const code=removalEffectCode(
      slot,modeValue&0xff,statusValue&0xff,host
    );
    if(code!==-1){
      const destination=host.resource(0);
      host.call(
        '4014f8',host.effectState,'MEFF_E5',code,destination,0x44c00
      );
      if(host.call('401e3c',host.effectState)!==0){
        host.call('401e5c',host.effectState,0);
      }
      host.call('4016ab',host.effectState);
    }
    host.removeFromRoster(nativeReadFirstDwordActor(actor)>>>0);
  }
);
