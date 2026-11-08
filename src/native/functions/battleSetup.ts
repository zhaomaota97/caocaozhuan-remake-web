import {defineNativeFunction} from '../registry';
import {
  nativeCharacterMaxHp,nativeCharacterMaxMp,
  nativeClassGrowthStat,nativeIncrementGrowthStat
} from './growth';
import type {NativeItemAttribute} from './attributes';
import {
  nativeCharacterByte06,nativeCharacterByte2a,nativeClearActorFlag0d,
  nativeActorSetByte27,nativeActorSetByte28,nativeActorSetByte29,
  nativeActorSetClass0c,nativeConfigSetByte2b,nativeConfigSetByte2c,
  nativeClampActorHp,nativeClampActorMp,
  nativeUnitByte27,nativeUnitSetByte0f,
  type NativeRecord
} from './recordFields';
import {
  nativeFindLivingActorByUnitId,nativeMirrorActorById,nativeMoveActorById,
  type NativeBattleActorRecord,type NativeBattleCoordinateHost
} from './battleActorUtility';
import {nativePartyAvailable} from '../script/partySelectionCommand';
import {
  nativeSetBoundedEffectState,nativeTwoBitCombination
} from './miscNativeFunctions';
import {
  nativeFormatObjectUnitName,nativeQueryObjectClass
} from './wrapperFunctions';
import {
  nativeAdvanceMapPosition,nativeMapOccupancyAt,nativeMapTerrainAt,
  nativeClassMovementType
} from './movement';
import {
  nativeRefreshUnitCell,type NativeBattleViewState
} from './battleView';
import {
  nativeFlagsToDirection,nativeSetRecordByte0dBits
} from './recordLeaves';
import {nativeSaturatingByteAdd} from './items';
import {nativeUnitFlagMask} from './accessors';
import {
  nativeUnitMovementArt,nativeUnitSpecialIndex
} from './animation';
import {
  nativeWriteBattleActorEquipment,type NativeEquipmentTables
} from './equipment';
import {nativeFacingBetween,type FacingActor} from './facing';

export interface NativeBattleSetupHost {
  characterRecord(index:number):NativeRecord;
  runtimeConfig():NativeRecord;
  classGrowthTable():Uint8Array;
  equipmentItems():readonly NativeItemAttribute[];
}

export interface NativeScenarioUnitRecord {bytes:Uint8Array;}

export interface NativeBattleExpansionHost extends NativeActorInitializationHost {
  /** Browser source cache corresponding to 0x41B51E(DATA.E5, 0). */
  nativeLoadDataResource41b51e():void;
  /** Source-record reload corresponding to 0x41B606(unitId, 0). */
  nativeLoadCharacterSlot41b606(unitId:number):void;
  battleActorRecord(slot:number):NativeRecord;
  equipmentTables():NativeEquipmentTables;
  markEquipmentDiscovered(itemIndex:number):void;
  refreshUnit(unitId:number):void;
}

export interface NativeScenarioPresentationHost
  extends NativeBattleCoordinateHost {
  characterRecord(unitId:number):NativeRecord;
}

export interface NativeActorPlacementHost {
  width:number;
  height:number;
  occupancy:ArrayLike<number>;
  terrain:ArrayLike<number>;
  movementTable:Uint8Array;
}

export interface NativeActorPositionHost
  extends NativeActorPlacementHost,NativeBattleCoordinateHost {
  battleRecords:readonly NativeBattleActorRecord[];
  characterRecord(unitId:number):NativeRecord;
  battleView():NativeBattleViewState;
  renderClassLayer(
    actor:NativeRecord,resourceOffset:number,width:number,height:number
  ):void;
  drawCells(x:number,y:number,width:number,height:number):void;
}

export interface NativeActorInitializationHost
  extends NativeActorPositionHost,NativeBattleSetupHost {
  showInvalidActorClass(actor:NativeRecord):void;
}

export interface NativeActorPresentationHost {
  characterRecord(unitId:number):NativeRecord;
  loadUnitMovementResource(index:number):void;
  copyUnitMovementBank(
    actor:NativeRecord,bank:number,size:number
  ):void;
  renderClassLayer(
    actor:NativeRecord,resourceOffset:number,width:number,height:number
  ):void;
}

function readUnitId(actor:NativeRecord):number{
  if(actor.bytes.length<4)throw new RangeError('Native battle actor record is truncated');
  return new DataView(
    actor.bytes.buffer,actor.bytes.byteOffset,actor.bytes.byteLength
  ).getInt32(0,true)>>>0;
}

function readByte(record:NativeScenarioUnitRecord,offset:number):number{
  const value=record.bytes[offset];
  if(value===undefined)throw new RangeError('Native scenario unit record is truncated');
  return value;
}

function readWord(record:NativeScenarioUnitRecord,offset:number):number{
  return readByte(record,offset)|(readByte(record,offset+1)<<8);
}

function readDword(record:NativeScenarioUnitRecord,offset:number):number{
  return (readByte(record,offset)
    |(readByte(record,offset+1)<<8)
    |(readByte(record,offset+2)<<16)
    |(readByte(record,offset+3)<<24))>>>0;
}

function writeDword(record:NativeRecord,offset:number,value:number):void{
  if(offset+4>record.bytes.length){
    throw new RangeError(`Native record dword +0x${offset.toString(16)} is missing`);
  }
  new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).setUint32(offset,value>>>0,true);
}

/**
 * Original 0x442890 class selection and seven-stat progression.
 *
 * Records above unit ID 0xAD also apply the runtime presentation mode at
 * 0x4B0770. The final class and level writes occur before each class-growth
 * statistic is accumulated and added to the raw character record.
 */
export const nativeApplyBattleActorClassLevel=defineNativeFunction(
  {
    address:'0x00442890',
    name:'FUN_00442890',
    evidence:'docs/native-main/pseudocode/00442890.c'
  },
  (
    actor:NativeRecord,classValue:number,level:number,
    host:NativeBattleSetupHost
  ):void=>{
    const unitId=readUnitId(actor);
    const character=host.characterRecord(unitId);
    const currentClass=nativeQueryObjectClass(actor,host)>>>0;
    let selectedClass=classValue&0xff;
    if(unitId>0xad){
      const runtimeMode=nativeCharacterByte06(host.runtimeConfig())&0xff;
      if(runtimeMode===0)selectedClass=0;
      else if(runtimeMode===1)selectedClass=1;
      else if(runtimeMode===2||runtimeMode===3)selectedClass=2;
    }
    if(selectedClass!==0){
      if(selectedClass===1){
        if(currentClass<0x27&&(level&0xff)>0x0e){
          nativeConfigSetByte2b(character,(currentClass+1)&0xff);
        }
      }else if(selectedClass===2&&currentClass<0x27){
        if((level&0xff)<0x1e){
          if((level&0xff)>0x0e){
            nativeConfigSetByte2b(character,(currentClass+1)&0xff);
          }
        }else{
          nativeConfigSetByte2b(character,(currentClass+2)&0xff);
        }
      }
    }
    nativeConfigSetByte2c(character,level&0xff);
    const growthTable=host.classGrowthTable();
    for(let attribute=0;attribute<7;attribute++){
      const amount=nativeClassGrowthStat(character,attribute,growthTable);
      nativeIncrementGrowthStat(character,attribute,amount);
    }
  }
);

/**
 * Original 0x44CC85 scenario-record to battle-slot expansion.
 *
 * The low two flag bits choose the three native counters: zero starts at 0,
 * two at 15 and every other value at 35. Auxiliary and enemy records receive
 * the full character, class/level, equipment, resource and presentation
 * sequence. The three counters retain the native byte wrap.
 */
export const nativeExpandScenarioBattleUnits=defineNativeFunction(
  {
    address:'0x0044CC85',
    name:'FUN_0044cc85',
    evidence:'docs/native-main/pseudocode/0044cc85.c'
  },
  (
    records:readonly NativeScenarioUnitRecord[],
    host:NativeBattleExpansionHost
  ):void=>{
    let primaryCounter=0;
    let auxiliaryCounter=0x0f;
    let enemyCounter=0x23;
    host.nativeLoadDataResource41b51e();
    for(let index=0;index<0x73;index++){
      const record=records[index];
      if(!record)throw new RangeError(`Missing native scenario unit record ${index}`);
      const unitId=readDword(record,0)&0xffff;
      if(unitId===0xffff)continue;
      const flags=readDword(record,8);
      const selection=flags&3;
      const slot=selection===0
        ?primaryCounter
        :selection===2
          ?auxiliaryCounter
          :enemyCounter;
        const loadCharacter=selection===2
          ?!nativePartyAvailable({
            byte2a:nativeCharacterByte2a(host.characterRecord(unitId))
          })
          :selection!==0;
        if(loadCharacter)host.nativeLoadCharacterSlot41b606(unitId);
      nativeInitializeBattleActor(
        host.battleActorRecord(slot),unitId,flags,
        readByte(record,4),readByte(record,5),host
      );
      if(selection===0){
        primaryCounter=(primaryCounter+1)&0xff;
        continue;
      }
      const character=host.characterRecord(unitId);
      const actor=host.battleActorRecord(slot);
      nativeApplyBattleActorClassLevel(
        actor,
        readByte(record,0x10),readByte(record,0x11),host
      );
      const tables=host.equipmentTables();
      nativeWriteBattleActorEquipment(
        actor,0,readDword(record,0x14),readByte(record,0x20),
        tables,host.markEquipmentDiscovered,host.refreshUnit
      );
      nativeWriteBattleActorEquipment(
        actor,1,readDword(record,0x18),readByte(record,0x21),
        tables,host.markEquipmentDiscovered,host.refreshUnit
      );
      nativeWriteBattleActorEquipment(
        actor,2,readDword(record,0x1c),0xff,
        tables,host.markEquipmentDiscovered,host.refreshUnit
      );
      const maximumHp=nativeCharacterMaxHp(
        character,{items:host.equipmentItems()}
      );
      nativeClampActorHp(actor,maximumHp,maximumHp);
      const maximumMp=nativeCharacterMaxMp(
        character,{items:host.equipmentItems()}
      );
      nativeClampActorMp(actor,maximumMp,maximumMp);
      nativeLinkScenarioUnitPresentation(
        unitId,readByte(record,0x0c),readWord(record,0x0e),
        readByte(record,0x0e),readByte(record,0x0f),
        host.battleRecords,host
      );
      if(selection===2)auxiliaryCounter=(auxiliaryCounter+1)&0xff;
      else enemyCounter=(enemyCounter+1)&0xff;
    }
  }
);

export const SCENARIO_PRESENTATION_MODE=[3,1,2,0,0,4,4] as const;

/**
 * Original 0x459D8B scenario-unit presentation linkage.
 *
 * The unit must resolve through 0x456079 and remain unavailable in the
 * character table. Mode bytes select the 0x80 flag clear and the presentation
 * mode list at 0x48E380. Modes 3/5 mirror by unit ID; 4/6 move by coordinates.
 */
export const nativeLinkScenarioUnitPresentation=defineNativeFunction(
  {
    address:'0x00459D8B',
    name:'FUN_00459d8b',
    evidence:'docs/native-main/pseudocode/00459d8b.c'
  },
  (
    unitId:number,modeValue:number,param3:number,
    param4:number,param5:number,
    battleRecords:readonly NativeBattleActorRecord[],
    host:NativeScenarioPresentationHost
  ):number=>{
    const actor=nativeFindLivingActorByUnitId(unitId,battleRecords);
    if(!actor)return 0xffffffff;
    const mode=modeValue&0xff;
    if(mode>=7)return 0xffffffff;
    const character=host.characterRecord(unitId);
    if(nativePartyAvailable({
      byte2a:nativeCharacterByte2a(character)
    }))return 0xffffffff;
    nativeClearActorFlag0d(actor,0x80);
    nativeSetBoundedEffectState(actor,SCENARIO_PRESENTATION_MODE[mode]!);
    if(mode===3||mode===5){
      nativeMirrorActorById(unitId,param3,battleRecords);
    }else if(mode===4||mode===6){
      nativeMoveActorById(
        unitId,param4,param5,battleRecords,host
      );
    }
    return 1;
  }
);

/**
 * Original 0x435900 occupancy write for one actor coordinate pair.
 *
 * Values above slot 0x72 are normalized to 0xFF. A valid slot whose +0x0C
 * status is three is also written as 0xFF. The supplied occupancy buffer is
 * the resource region at +0xC80, indexed by x plus y times the map width.
 */
export const nativeWriteBattleOccupancy=defineNativeFunction(
  {
    address:'0x00435900',
    name:'FUN_00435900',
    evidence:'docs/native-main/pseudocode/00435900.c'
  },
  (
    actor:NativeRecord,slotValue:number,
    battleRecords:readonly NativeBattleActorRecord[],
    occupancy:{length:number;[index:number]:number},width:number
  ):void=>{
    let slot=slotValue&0xff;
    if(slot>0x72)slot=0xff;
    if(slot!==0xff){
      const target=battleRecords[slot];
      if(target?.bytes[0x0c]===3)slot=0xff;
    }
    const x=actor.bytes[6],y=actor.bytes[7];
    if(x===undefined||y===undefined){
      throw new RangeError('Native occupancy actor coordinates are missing');
    }
    const index=x+y*(width>>>0);
    if(index>=occupancy.length){
      throw new RangeError('Native occupancy buffer is truncated');
    }
    occupancy[index]=slot;
  }
);

export type NativeActorOccupancyRefreshHost=
  Pick<NativeActorPositionHost,
    'battleRecords'|'occupancy'|'width'|'battleView'|'drawCells'>;

/**
 * Original 0x442AE4 temporary occupancy clear. The actor coordinate pair is
 * passed to 0x435900 with the native 0xFF sentinel.
 */
export const nativeClearBattleActorOccupancy=defineNativeFunction(
  {
    address:'0x00442AE4',
    name:'FUN_00442ae4',
    evidence:'docs/native-main/pseudocode/00442ae4.c'
  },
  (
    actor:NativeRecord,
    host:Pick<NativeActorOccupancyRefreshHost,'battleRecords'|'occupancy'|'width'>
  ):void=>{
    nativeWriteBattleOccupancy(
      actor,0xff,host.battleRecords,
      host.occupancy as Uint8Array,host.width
    );
  }
);

/**
 * Original 0x442ABB occupancy restore. Actor byte +0x04 is written at the
 * current coordinate before the native cell refresh.
 */
export const nativeRestoreBattleActorOccupancy=defineNativeFunction(
  {
    address:'0x00442ABB',
    name:'FUN_00442abb',
    evidence:'docs/native-main/pseudocode/00442abb.c'
  },
  (actor:NativeRecord,host:NativeActorOccupancyRefreshHost):void=>{
    nativeWriteBattleOccupancy(
      actor,actor.bytes[4]??0xff,host.battleRecords,
      host.occupancy as Uint8Array,host.width
    );
    nativeRefreshUnitCell(actor,host.battleView(),host);
  }
);

/**
 * Original 0x43F040 actor placement search.
 *
 * It first walks the current cell and the four cardinal neighbours for up to
 * four steps, then falls back to the nearest empty terrain-compatible cell on
 * the whole map. The four-step search retains the native direction order and
 * first-match semantics.
 */
export const nativeFindBattleActorPlacement=defineNativeFunction(
  {
    address:'0x0043F040',
    name:'FUN_0043f040',
    evidence:'docs/native-main/pseudocode/0043f040.c'
  },
  (
    packedPosition:number,movementType:number,
    host:NativeActorPlacementHost
  ):{x:number;y:number}=>{
    const width=host.width>>>0,height=host.height>>>0;
    const mapState={initialized:true,x:0,y:0};
    const initialize=()=>{};
    const advance=(position:{x:number;y:number},direction:number)=>
      nativeAdvanceMapPosition(
        mapState,position,direction,width,height,{initialize}
      );
    const compatible=(position:{x:number;y:number}):boolean=>{
      if(nativeMapOccupancyAt(
        position.x,position.y,width,height,host.occupancy
      )!==0xff)return false;
      const terrain=nativeMapTerrainAt(
        position.x,position.y,width,height,host.terrain
      );
      if(terrain===0xff)return false;
      const index=(movementType&0xff)*0x3c+0x1e+terrain;
      const value=host.movementTable[index];
      if(value===undefined)throw new RangeError('Native movement table is truncated');
      return value!==0xff;
    };
    let cursor={
      x:packedPosition&0xff,
      y:(packedPosition>>>8)&0xff
    };
    let found={x:0xff,y:0xff};
    let stop=false;
    for(let direction=0;direction<=3&&!stop;direction++){
      if(cursor.x===0xff){
        cursor=advance(cursor,direction);
        continue;
      }
      if(compatible(cursor)){
        found={x:cursor.x,y:cursor.y};
        break;
      }
      for(let neighborDirection=0;neighborDirection<4;neighborDirection++){
        const neighbor=advance(cursor,neighborDirection);
        if(neighbor.x!==0xff&&compatible(neighbor)){
          found={x:neighbor.x,y:neighbor.y};
          stop=true;
          break;
        }
      }
      if(stop)break;
      cursor=advance(cursor,direction);
    }
    if(found.x!==0xff)return found;
    let bestDistance=0xffff;
    for(let y=0;y<height;y++){
      for(let x=0;x<width;x++){
        const position={x,y};
        if(!compatible(position))continue;
        const sourceX=packedPosition&0xff;
        const sourceY=(packedPosition>>>8)&0xff;
        const distance=Math.abs(sourceY-y)+Math.abs(sourceX-x);
        if(distance<bestDistance){
          found=position;
          bestDistance=distance;
        }
      }
    }
    return found;
  }
);

/**
 * Original 0x442B03 actor coordinate and occupancy update.
 *
 * A live actor in status 1 enters the class-presentation branch and resolves
 * its position through 0x43F040. Status 2 first clears the old occupancy cell.
 * In both cases the final coordinate pair and occupancy write occur before
 * the native cell refresh.
 */
export const nativeApplyBattleActorPosition=defineNativeFunction(
  {
    address:'0x00442B03',
    name:'FUN_00442b03',
    evidence:'docs/native-main/pseudocode/00442b03.c'
  },
  (
    actor:NativeRecord,xValue:number,yValue:number,
    presentationFlag:number,skipFlag:number,
    host:NativeActorPositionHost
  ):1=>{
    if((skipFlag&255)!==0)return 1;
    let x=xValue&0xff,y=yValue&0xff;
    const status=actor.bytes[0x0c];
    if(status===1){
      nativeActorSetClass0c(actor,2);
      nativeRefreshBattleActorClassPresentation(
        actor,presentationFlag&255,host
      );
      const unitId=readUnitId(actor);
      const classId=host.characterRecord(unitId).bytes[0x2b]??0;
      const position=nativeFindBattleActorPlacement(
        x|(y<<8),nativeClassMovementType(classId),host
      );
      x=position.x;
      y=position.y;
    }else if(status===2){
      nativeWriteBattleOccupancy(
        actor,0xff,host.battleRecords,
        host.occupancy as Uint8Array,host.width
      );
      nativeRefreshUnitCell(actor,host.battleView(),host);
    }
    actor.bytes[6]=x;
    actor.bytes[7]=y;
    nativeWriteBattleOccupancy(
      actor,actor.bytes[4]??0xff,host.battleRecords,
      host.occupancy as Uint8Array,host.width
    );
    nativeRefreshUnitCell(actor,host.battleView(),host);
    return 1;
  }
);

/**
 * Original 0x4350C0 packed-coordinate wrapper. The first two bytes are passed
 * unchanged to 0x442B03 together with both caller flags and the actor object.
 */
export const nativeApplyBattleActorPackedPosition=defineNativeFunction(
  {
    address:'0x004350C0',
    name:'FUN_004350c0',
    evidence:'docs/native-main/pseudocode/004350c0.c'
  },
  (
    actor:NativeRecord,packedPosition:number,
    presentationFlag:number,skipFlag:number,
    host:NativeActorPositionHost
  ):1=>nativeApplyBattleActorPosition(
    actor,packedPosition&0xff,(packedPosition>>>8)&0xff,
    presentationFlag,skipFlag,host
  )
);

/**
 * Original 0x43FD34 class presentation refresh.
 *
 * The two native source regions are selected from the actor's render byte.
 * Resource decoding and surface drawing remain host rendering sinks; the
 * flag test and final byte +0x0D update remain native.
 */
export const nativeRefreshBattleActorClassPresentation=defineNativeFunction(
  {
    address:'0x0043FD34',
    name:'FUN_0043fd34',
    evidence:'docs/native-main/pseudocode/0043fd34.c'
  },
  (
    actor:NativeRecord,forcedValue:number,
    host:Pick<NativeActorPositionHost,'renderClassLayer'>
  ):void=>{
    const forced=forcedValue&0xff;
    if(nativeUnitFlagMask(actor,8)===Boolean(forced))return;
    const base=(actor.bytes[4]??0xff)*0x6300;
    const renderBase=base+0x2400;
    host.renderClassLayer(actor,renderBase,0x30,0x60);
    host.renderClassLayer(actor,renderBase+0x2400,0x30,0x30);
    if(forced===0)nativeClearActorFlag0d(actor,8);
    else nativeSetRecordByte0dBits(actor,8);
  }
);

export interface NativeActorFacingRefreshHost {
  actorBySlot(slot:number):FacingActor|undefined;
  actorRecord(slot:number):NativeRecord;
  setActorDirection(slot:number,direction:number):void;
  renderClassLayer(
    actor:NativeRecord,resourceOffset:number,width:number,height:number
  ):void;
}

/**
 * Original 0x435829. It resolves source/target facing through 0x4351DA,
 * writes the source direction only for the ordinary distinct-slot branch,
 * then forces class presentation mode 1 only when that result equals 1.
 */
export const nativeRefreshActorFacingPresentation=defineNativeFunction(
  {
    address:'0x00435829',
    name:'FUN_00435829',
    evidence:'docs/native-main/pseudocode/00435829.c'
  },
  (
    sourceSlot:number,targetSlot:number,
    host:NativeActorFacingRefreshHost
  ):void=>{
    const source=host.actorBySlot(sourceSlot);
    if(!source)throw new RangeError('Native facing source actor is missing');
    const target=host.actorBySlot(targetSlot)??{
      ...source,slot:targetSlot
    };
    const direction=nativeFacingBetween(
      source,target,false,{
        renderMode:slot=>(host.actorRecord(slot).bytes[0x0f]??0)&255
      }
    );
    if(
      sourceSlot!==targetSlot
      &&sourceSlot!==0xff&&targetSlot!==0xff
    )host.setActorDirection(sourceSlot,direction);
    nativeRefreshBattleActorClassPresentation(
      host.actorRecord(sourceSlot),direction===1?1:0,host
    );
  }
);

/**
 * Original 0x43FE2C UNIT_MOV resource restoration.
 *
 * The movement bank is selected from character identity/class through
 * 0x406947, then converted by 0x43FC48 using actor byte +5. The native flag
 * 0x08 is saved, cleared, and passed to the class-layer refresh before the
 * resource handle is destroyed.
 */
export const nativeRestoreBattleActorPresentation=defineNativeFunction(
  {
    address:'0x0043FE2C',
    name:'FUN_0043fe2c',
    evidence:'docs/native-main/pseudocode/0043fe2c.c'
  },
  (
    actor:NativeRecord,host:NativeActorPresentationHost
  ):void=>{
    const unitId=readUnitId(actor);
    const character=host.characterRecord(unitId);
    const specialIndex=nativeUnitSpecialIndex(
      nativeUnitMovementArt(character),actor.bytes[5]??0xff
    );
    host.loadUnitMovementResource(specialIndex);
    host.copyUnitMovementBank(actor,actor.bytes[4]??0xff,0x6300);
    const previous=nativeUnitFlagMask(actor,8);
    nativeClearActorFlag0d(actor,8);
    nativeRefreshBattleActorClassPresentation(
      actor,previous?1:0,host
    );
  }
);

/**
 * Original 0x43FBD0 actor render-mode selector.
 *
 * Values below four are stored at actor +5. Larger values pass through the
 * native unit-name formatter and the common mode-zero message boundary.
 */
export const nativeSetBattleActorRenderMode=defineNativeFunction(
  {
    address:'0x0043FBD0',
    name:'FUN_0043fbd0',
    evidence:'docs/native-main/pseudocode/0043fbd0.c'
  },
  (
    actor:NativeRecord,renderMode:number,
    host:NativeActorInitializationHost
  ):void=>{
    const mode=renderMode&0xff;
    if(mode<4){
      actor.bytes[5]=mode;
      return;
    }
    nativeFormatObjectUnitName(actor,host);
    host.showInvalidActorClass(actor);
  }
);

/**
 * Original 0x44274C battle-actor record construction.
 *
 * The native unit ID, flag mapping, facing, coordinate placement, maximum
 * HP/MP and initial action bytes are written in source order. Avatars with a
 * character-table record also advance byte +0x27 by one with a 0xFF cap.
 */
export const nativeInitializeBattleActor=defineNativeFunction(
  {
    address:'0x0044274C',
    name:'FUN_0044274c',
    evidence:'docs/native-main/pseudocode/0044274c.c'
  },
  (
    actor:NativeRecord,unitId:number,flags:number,x:number,y:number,
    host:NativeActorInitializationHost
  ):void=>{
    nativeActorSetClass0c(actor,1);
    writeDword(actor,0,unitId);
    nativeSetBattleActorRenderMode(
      actor,nativeTwoBitCombination(flags),host
    );
    nativeUnitSetByte0f(actor,nativeFlagsToDirection(flags));
    nativeApplyBattleActorPosition(
      actor,x,y,flags&8,flags&4,host
    );
    const character=host.characterRecord(unitId&0xffff);
    writeDword(actor,0x10,nativeCharacterMaxHp(character,{
      items:host.equipmentItems()
    }));
    writeDword(actor,0x14,nativeCharacterMaxMp(character,{
      items:host.equipmentItems()
    }));
    for(let offset=0x18;offset<=0x1d;offset++)actor.bytes[offset]=3;
    actor.bytes[0x1e]=0;
    if(!nativePartyAvailable({
      byte2a:nativeCharacterByte2a(character)
    })){
      nativeActorSetByte27(character,0);
      nativeActorSetByte28(character,0);
      nativeActorSetByte29(character,0);
    }else{
      nativeActorSetByte27(
        character,
        nativeSaturatingByteAdd(nativeUnitByte27(character),1,0xff)
      );
    }
  }
);

export interface NativeMapActorFilterState {
  mapWidth:number;
  mapHeight:number;
  occupancy:ArrayLike<number>;
}

export interface NativeMapActorFilterHost {
  call(address:string,...args:unknown[]):number;
}

function mapActorCategoryMatches(category:number,selector:number):boolean{
  const mode=selector&0xff;
  if(mode<4)return mode===category;
  if(mode===4)return category===0||category===1;
  if(mode===5)return category===2||category===3;
  return mode===6;
}

function forEachMatchingMapActor(
  state:NativeMapActorFilterState,
  startX:number,startY:number,endX:number,endY:number,
  selector:number,host:NativeMapActorFilterHost,
  visit:(unitId:number)=>void
):void{
  for(let y=startY&0xff;y<=(endY&0xff);y++){
    for(let x=startX&0xff;x<=(endX&0xff);x++){
      const slot=nativeMapOccupancyAt(
        x,y,state.mapWidth,state.mapHeight,state.occupancy
      )&0xff;
      if(slot===0xff)continue;
      const pointer=0x004b2c50+(slot*0x24);
      if(host.call('418c90',pointer)!==2)continue;
      const category=host.call('43fc1a',pointer)&0xff;
      if(!mapActorCategoryMatches(category,selector))continue;
      visit(host.call('45f670',pointer));
    }
  }
}

/**
 * Original 0x459E79 bounded rectangle actor callback. Start/end coordinates
 * are clamped to map dimensions minus one before scanning row-major.
 */
export const nativeApplyMapActorRectangle459e79=defineNativeFunction(
  {
    address:'0x00459E79',name:'FUN_00459e79',
    evidence:'docs/native-main/pseudocode/00459e79.c'
  },
  (
    state:NativeMapActorFilterState,
    startX:number,startY:number,endX:number,endY:number,
    selector:number,first:number,second:number,
    third:number,fourth:number,
    host:NativeMapActorFilterHost
  ):void=>{
    const lastX=Math.min(endX&0xff,(state.mapWidth-1)&0xff);
    const lastY=Math.min(endY&0xff,(state.mapHeight-1)&0xff);
    forEachMatchingMapActor(
      state,startX,startY,lastX,lastY,selector,host,
      unitId=>host.call('459d8b',unitId,first,second,third,fourth)
    );
  }
);

/**
 * Original 0x45ADE5 unclamped rectangle actor callback. Every matched class-2
 * actor is passed to 0x45AA5C with final flag one.
 */
export const nativeApplyMapActorRectangle45ade5=defineNativeFunction(
  {
    address:'0x0045ADE5',name:'FUN_0045ade5',
    evidence:'docs/native-main/pseudocode/0045ade5.c'
  },
  (
    state:NativeMapActorFilterState,
    startX:number,startY:number,endX:number,endY:number,
    selector:number,first:number,second:number,
    host:NativeMapActorFilterHost
  ):void=>{
    forEachMatchingMapActor(
      state,startX,startY,endX,endY,selector,host,
      unitId=>host.call('45aa5c',unitId,first,second,1)
    );
  }
);
