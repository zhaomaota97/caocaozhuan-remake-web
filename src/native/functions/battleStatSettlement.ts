import {defineNativeFunction} from '../registry';
import {
  nativeRecordByte0c
} from './accessors';
import {
  nativeActorClassByte5Empty
} from './ai';
import {
  nativeActorByte2d,nativeWindowDword10,nativeWindowDword14,
  type NativeRecord
} from './recordFields';
import {
  nativeMapTerrainAt,nativeTerrainRelationClass
} from './movement';
import {
  nativeEffectRadius
} from './recordLeaves';
import {
  nativeCenterCameraOnTile
} from './camera';
import type {NativeBattleViewState} from './battleView';

export interface NativeBattleStatSettlementHost {
  characterRecord(unitId:number):NativeRecord;
  characterMaxHp(character:NativeRecord):number;
  characterMaxMp(character:NativeRecord):number;
  hasEquipmentCategory(character:NativeRecord,category:number):boolean;
  equipmentEffectValue(character:NativeRecord,category:number):number;
  equipmentAttribute8(character:NativeRecord):number;
  view:NativeBattleViewState;
  mapWidth:number;
  mapHeight:number;
  terrain:ArrayLike<number>;
  showSettlement(
    actor:NativeRecord,hpDelta:number,mpDelta:number,
    unitExperience:number,equipment0Experience:number,
    equipment1Experience:number
  ):void|Promise<void>;
  showCameraStep?(
    step:{x:number;y:number}
  ):void|Promise<void>;
  gainUnitExperience(character:NativeRecord,total:number):void;
  gainEquipmentExperience(
    character:NativeRecord,slot:number,gain:number
  ):void;
}

/**
 * Original 0x43CDDD battle-stat settlement.
 *
 * The native order is terrain relation/radius, HP and MP equipment effects,
 * the class-side equipment attribute effects, one combined display call,
 * actor HP/MP writes, unit experience and finally slot 0/1 equipment
 * experience. Only status class 2 participates.
 */
export const nativeSettleBattleStats43cddd=defineNativeFunction(
  {
    address:'0x0043CDDD',
    name:'FUN_0043cddd',
    evidence:
      'docs/native-main/pseudocode/0043cddd.c; terrain relation, equipment ' +
      'clamps and experience/writeback order'
  },
  async(
    actor:NativeRecord,host:NativeBattleStatSettlementHost
  ):Promise<void>=>{
    if(nativeRecordByte0c(actor)!==2)return;
    const unitId=new DataView(
      actor.bytes.buffer,actor.bytes.byteOffset,actor.bytes.byteLength
    ).getUint32(0,true);
    const character=host.characterRecord(unitId);
    const x=actor.bytes[6]!&0xff;
    const y=actor.bytes[7]!&0xff;
    const terrain=nativeMapTerrainAt(
      x,y,host.mapWidth,host.mapHeight,host.terrain
    )&0xff;
    const related=nativeTerrainRelationClass({
      x,y,width:host.mapWidth,height:host.mapHeight,
      terrain:host.terrain
    })!==0;
    const maxHp=host.characterMaxHp(character)>>>0;
    const maxMp=host.characterMaxMp(character)>>>0;
    const currentHp=nativeWindowDword10(actor)>>>0;
    const currentMp=nativeWindowDword14(actor)>>>0;
    let hpGain=0,mpGain=0,unitExperience=0;
    let equipment0Experience=0,equipment1Experience=0;

    if(related){
      hpGain=Math.trunc(
        (nativeEffectRadius(terrain)>>>0)*maxHp/100
      )>>>0;
    }
    if(host.hasEquipmentCategory(character,0x12)){
      const divisor=host.equipmentEffectValue(character,0x12)>>>0;
      if(divisor===0){
        throw new RangeError('Native HP effect divisor is zero');
      }
      hpGain=(hpGain+Math.trunc(maxHp/divisor))>>>0;
    }
    if(hpGain!==0&&maxHp<(currentHp+hpGain)>>>0){
      hpGain=(maxHp-currentHp)>>>0;
    }
    if(host.hasEquipmentCategory(character,0x13)){
      const value=host.equipmentEffectValue(character,0x13)>>>0;
      mpGain=value;
      if(maxMp<(currentMp+mpGain)>>>0){
        mpGain=(maxMp-currentMp)>>>0;
      }
    }

    if(nativeActorClassByte5Empty(actor)){
      const attribute=host.equipmentAttribute8(character)&0xff;
      if(host.hasEquipmentCategory(character,0x15)){
        unitExperience=Math.trunc(
          attribute*host.equipmentEffectValue(character,0x15)
          /10
        )>>>0;
      }
      if(host.hasEquipmentCategory(character,0x16)){
        equipment0Experience=Math.trunc(
          attribute*host.equipmentEffectValue(character,0x16)
          /10
        )>>>0;
      }
      if(host.hasEquipmentCategory(character,0x17)){
        equipment1Experience=Math.trunc(
          attribute*host.equipmentEffectValue(character,0x17)
          /10
        )>>>0;
      }
    }

    if(
      hpGain!==0||mpGain!==0||unitExperience!==0
      ||equipment0Experience!==0||equipment1Experience!==0
    ){
      const cameraSteps=nativeCenterCameraOnTile({
        record:host.view,x,y,
        mapWidth:host.mapWidth,mapHeight:host.mapHeight
      });
      for(const step of cameraSteps)await host.showCameraStep?.(step);
      await host.showSettlement(
        actor,-hpGain,-mpGain,unitExperience,
        equipment0Experience,equipment1Experience
      );
    }

    new DataView(
      actor.bytes.buffer,actor.bytes.byteOffset,actor.bytes.byteLength
    ).setUint32(0x10,(currentHp+hpGain)>>>0,true);
    new DataView(
      actor.bytes.buffer,actor.bytes.byteOffset,actor.bytes.byteLength
    ).setUint32(0x14,(currentMp+mpGain)>>>0,true);
    host.gainUnitExperience(
      character,(nativeActorByte2d(character)+unitExperience)&0xff
    );
    host.gainEquipmentExperience(
      character,0,equipment0Experience
    );
    host.gainEquipmentExperience(
      character,1,equipment1Experience
    );
  }
);
