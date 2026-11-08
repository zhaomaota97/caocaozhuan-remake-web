import {defineNativeFunction} from '../registry';
import {
  nativeActorFriendlyByte04,nativeActorIndexedByte00,
  nativeActorIndexedByte1e,nativeReadFirstDwordActor
} from './miscNativeFunctions';
import {
  nativeActorSetClass0c,nativeActorSetMirror08,
  nativeCharacterByte2a,nativeClearActorFlag0d,
  nativeConfigByte04,nativeConfigSetByte2a,nativeCopyRecordWord,
  nativeResetActorRecord,nativeWindowDword10
} from './recordFields';
import {nativeRecordByte0c} from './accessors';
import {nativeActorMovementType,nativeRangeCells} from './ai';
import {nativeClassMovementType,nativeMapTerrainAt} from './movement';
import {nativeClearCharacterStatusByte} from './wrapperFunctions';

export interface NativeBattleActorRecord {
  bytes:Uint8Array;
}

function readU8(record:NativeBattleActorRecord,offset:number):number{
  const value=record.bytes[offset];
  if(value===undefined)throw new RangeError('Native battle actor is truncated');
  return value;
}

function writeU8(
  record:NativeBattleActorRecord,offset:number,value:number
):void{
  if(offset>=record.bytes.length)throw new RangeError('Native battle actor is truncated');
  record.bytes[offset]=value&255;
}

export interface NativeBattleCoordinateHost {
  validateMove(actor:NativeBattleActorRecord,x:number,y:number):boolean;
  battlefieldWidth():number;
  battlefieldHeight():number;
}

/**
 * Original 0x44268C move-validation branch. Both the valid path and the
 * in-bounds invalid path write x/y and set the target byte +0x08 to 0xFF.
 */
export const nativeUpdateActorMoveCoordinates=defineNativeFunction(
  {
    address:'0x0044268C',
    name:'FUN_0044268c',
    evidence:'docs/native-main/pseudocode/0044268c.c'
  },
  (
    actor:NativeBattleActorRecord,x:number,y:number,
    host:NativeBattleCoordinateHost
  ):void=>{
    const valid=host.validateMove(actor,x&255,y&255);
    if(!valid
      &&!((x&255)<host.battlefieldWidth()
        &&(y&255)<host.battlefieldHeight())){
      return;
    }
    writeU8(actor,9,x);
    writeU8(actor,10,y);
    writeU8(actor,8,0xff);
  }
);

/** Original 0x45B6D0 two-coordinate actor move wrapper. */
export const nativeMoveActorToPair=defineNativeFunction(
  {
    address:'0x0045B6D0',
    name:'FUN_0045b6d0',
    evidence:'docs/native-main/pseudocode/0045b6d0.c'
  },
  (
    actor:NativeBattleActorRecord,coordinates:Uint8Array,
    host:NativeBattleCoordinateHost
  ):void=>{
    if(coordinates.length<2){
      throw new RangeError('Native actor coordinate pair is truncated');
    }
    nativeUpdateActorMoveCoordinates(
      actor,coordinates[0]!,coordinates[1]!,host
    );
  }
);

export interface NativeActorCopyHost {
  characterRecord(unitId:number):Uint8Array;
}

/**
 * Original 0x45B700 0x24-byte battle actor copy. Fields +0x04 and the
 * destination's pre-existing friendly byte are intentionally not copied;
 * byte +0x0E becomes 7 only for a friendly unit whose character +0x2A is zero.
 */
export const nativeCopyBattleActor=defineNativeFunction(
  {
    address:'0x0045B700',
    name:'FUN_0045b700',
    evidence:'docs/native-main/pseudocode/0045b700.c'
  },
  (
    destination:NativeBattleActorRecord,
    source:NativeBattleActorRecord,host:NativeActorCopyHost
  ):NativeBattleActorRecord=>{
    if(destination.bytes.length<0x24||source.bytes.length<0x24){
      throw new RangeError('Native battle actor must contain 0x24 bytes');
    }
    destination.bytes.set(source.bytes.subarray(0,4),0);
    nativeCopyRecordWord(destination,6,source,6);
    writeU8(destination,8,readU8(source,8));
    nativeCopyRecordWord(destination,9,source,9);
    writeU8(destination,0xc,readU8(source,0xc));
    writeU8(destination,0xd,readU8(source,0xd));
    const unitId=nativeReadFirstDwordActor(source);
    let actionMode=3;
    if(nativeActorFriendlyByte04(destination)
      &&nativeCharacterByte2a({
        bytes:host.characterRecord(unitId)
      })===0){
      actionMode=7;
    }
    writeU8(destination,0xe,actionMode);
    writeU8(destination,0xb,readU8(source,0xb));
    writeU8(destination,0xf,readU8(source,0xf));
    destination.bytes.set(source.bytes.subarray(0x10,0x18),0x10);
    writeU8(destination,0x18,readU8(source,0x18));
    destination.bytes.set(source.bytes.subarray(0x19,0x1f),0x19);
    destination.bytes.set(source.bytes.subarray(0x20,0x24),0x20);
    writeU8(destination,5,readU8(source,5));
    return destination;
  }
);

export interface NativeActorStatusTransferHost {
  battleRecords:readonly NativeBattleActorRecord[];
  characterRecord(unitId:number):{bytes:Uint8Array};
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x45A46E actor status transfer and free-slot placement.
 *
 * The target character status byte is checked before the actor lookup sentinel.
 * Existing transition actors update the byte directly. Other actors search the
 * opposite side's 0..0x72/0x23..0x72 block for class zero, copy the source
 * actor and rebuild the class/occupancy presentation in native order.
 */
export const nativeTransferActorStatus45a46e=defineNativeFunction(
  {
    address:'0x0045A46E',name:'FUN_0045a46e',
    evidence:
      'docs/native-main/pseudocode/0045a46e.c; actor construction, occupancy and ' +
      'presentation leaves remain host calls'
  },
  (
    unitId:number,targetStatusValue:number,
    host:NativeActorStatusTransferHost
  ):number=>{
    const unit=unitId|0;
    const targetStatus=targetStatusValue&0xff;
    const character=host.characterRecord(unit);
    if(nativeCharacterByte2a(character)===targetStatus)return 1;
    const actor=nativeFindLivingActorByUnitId(
      unit,host.battleRecords
    );
    if(!actor)return -1;
    if(nativeRecordByte0c(actor)===3){
      nativeConfigSetByte2a(character,targetStatus);
      return 1;
    }

    const friendly=nativeActorFriendlyByte04(actor);
    const start=friendly?0x23:0;
    const end=friendly?0x73:0x23;
    let free:NativeBattleActorRecord|undefined=
      friendly&&targetStatus===0?actor:undefined;
    if(!free){
      for(let slot=start;slot<end;slot++){
        const candidate=host.battleRecords[slot];
        if(
          candidate
          &&nativeRecordByte0c(candidate)===0
        ){
          free=candidate;
          break;
        }
      }
    }
    if(!free){
      host.call('441744',actor,0,0);
      nativeConfigSetByte2a(character,targetStatus);
      return -1;
    }

    nativeConfigSetByte2a(character,targetStatus);
    if(nativeRecordByte0c(free)===2){
      host.call('442ae4',free);
    }
    if(free!==actor){
      nativeCopyBattleActor(free,actor,{
        characterRecord:index=>host.characterRecord(index).bytes
      });
      nativeResetActorRecord(actor,nativeConfigByte04(actor));
      nativeActorSetClass0c(actor,0);
    }

    if(!nativeActorFriendlyByte04(free)){
      const status=nativeClearCharacterStatusByte(free,{
        characterRecord:index=>host.characterRecord(index)
      });
      host.call('43fbd0',free,status===targetStatus?2:3);
    }else{
      host.call('43fbd0',free,targetStatus===0?0:1);
    }
    host.call('43fe2c',free);
    if(nativeRecordByte0c(free)===2){
      host.call('442abb',free);
      if(targetStatus===0)host.call('442669',free,7);
      host.call('44a88a',0x004b3d08);
    }
    return 1;
  }
);

export interface NativeBattleCellActorHost {
  runtimeModeThree():boolean;
  battlefieldWidth():number;
  battlefieldHeight():number;
  nativeActorAt435884(
    x:number,y:number
  ):NativeBattleActorRecord|undefined;
}

/**
 * Original 0x45B371 cell actor predicate. Selection IDs 0x400..0x402 query
 * any/friendly/enemy respectively; other IDs compare the actor's first dword.
 */
export const nativeBattleCellMatchesActor=defineNativeFunction(
  {
    address:'0x0045B371',
    name:'FUN_0045b371',
    evidence:'docs/native-main/pseudocode/0045b371.c'
  },
  (
    selectionId:number,x:number,y:number,
    host:NativeBattleCellActorHost
  ):number=>{
    if(!host.runtimeModeThree()||selectionId===0xffff
      ||(x&255)>=host.battlefieldWidth()
      ||(y&255)>=host.battlefieldHeight()){
      return 0;
    }
    const actor=host.nativeActorAt435884(x&255,y&255);
    if(!actor||nativeRecordByte0c(actor)!==2
      ||nativeWindowDword10(actor)===0){
      return 0;
    }
    if(selectionId===0x400)return 1;
    if(selectionId===0x401)return nativeActorFriendlyByte04(actor)?1:0;
    if(selectionId===0x402)return nativeActorFriendlyByte04(actor)?0:1;
    return nativeReadFirstDwordActor(actor)===selectionId?1:0;
  }
);

/**
 * Original 0x456079 unit-id lookup. The native loop examines actor slots
 * 0x00..0x72 and returns the first record with the requested id whose +0x0C
 * status byte is nonzero. Failure is the native 0xFFFFFFFF sentinel.
 */
export const nativeFindLivingActorByUnitId=defineNativeFunction(
  {
    address:'0x00456079',
    name:'FUN_00456079',
    evidence:'docs/native-main/pseudocode/00456079.c'
  },
  (
    unitId:number,battleRecords:readonly NativeBattleActorRecord[]
  ):NativeBattleActorRecord|undefined=>{
    const requested=unitId>>>0;
    for(let slot=0;slot<=0x72;slot++){
      const actor=battleRecords[slot];
      if(
        actor
        &&nativeReadFirstDwordActor(actor)===requested
        &&nativeRecordByte0c(actor)!==0
      )return actor;
    }
    return undefined;
  }
);

/**
 * Original 0x45602B current-unit-id resolver. The selected actor must still
 * have status byte +0x0C equal to 2 and nonzero HP at +0x10; otherwise the
 * native return value is 0xFFFF.
 */
export const nativeResolveLiveUnitId=defineNativeFunction(
  {
    address:'0x0045602B',
    name:'FUN_0045602b',
    evidence:'docs/native-main/pseudocode/0045602b.c'
  },
  (
    unitId:number,battleRecords:readonly NativeBattleActorRecord[]
  ):number=>{
    const actor=nativeFindLivingActorByUnitId(unitId,battleRecords);
    if(
      !actor
      ||nativeRecordByte0c(actor)!==2
      ||nativeWindowDword10(actor)===0
    )return 0xffff;
    return unitId>>>0;
  }
);

/**
 * Original 0x45A6BF move-by-unit-id wrapper. The global battlefield bounds
 * are checked before the destination cache flag is cleared and 0x44268C runs.
 */
export const nativeMoveActorById=defineNativeFunction(
  {
    address:'0x0045A6BF',
    name:'FUN_0045a6bf',
    evidence:'docs/native-main/pseudocode/0045a6bf.c'
  },
  (
    unitId:number,x:number,y:number,
    battleRecords:readonly NativeBattleActorRecord[],
    host:NativeBattleCoordinateHost
  ):number=>{
    const actor=nativeFindLivingActorByUnitId(unitId,battleRecords);
    const targetX=x&255,targetY=y&255;
    if(
      !actor
      ||targetX>=host.battlefieldWidth()
      ||targetY>=host.battlefieldHeight()
    )return 0xffffffff;
    nativeClearActorFlag0d(actor,0x80);
    nativeUpdateActorMoveCoordinates(actor,targetX,targetY,host);
    return 1;
  }
);

/**
 * Original 0x45A751 mirror-by-unit-id wrapper. The destination flag byte is
 * cleared before source actor byte +0x04 is copied through 0x443140.
 */
export const nativeMirrorActorById=defineNativeFunction(
  {
    address:'0x0045A751',
    name:'FUN_0045a751',
    evidence:'docs/native-main/pseudocode/0045a751.c'
  },
  (
    unitId:number,sourceUnitId:number,
    battleRecords:readonly NativeBattleActorRecord[]
  ):number=>{
    const actor=nativeFindLivingActorByUnitId(unitId,battleRecords);
    const source=nativeFindLivingActorByUnitId(
      sourceUnitId,battleRecords
    );
    if(!actor||!source)return 0xffffffff;
    nativeClearActorFlag0d(actor,0x80);
    nativeActorSetMirror08(actor,nativeConfigByte04(source));
    return 1;
  }
);

/**
 * Original 0x46CD5E actor-table attribute lookup. It selects record
 * `0x4AE4E0 + (id & 0xFF) * 0x3C` and forwards the low-byte index to 0x443070,
 * which reads byte `index + 0x1E`.
 */
export const nativeActorTableByte1e=defineNativeFunction(
  {
    address:'0x0046CD5E',name:'FUN_0046cd5e',
    evidence:'docs/native-main/pseudocode/0046cd5e.c'
  },
  (
    id:number,index:number,
    host:{actorRecord(index:number):NativeBattleActorRecord}
  ):number=>{
    const record=host.actorRecord(id&255);
    return nativeActorIndexedByte1e(record,index&255)&255;
  }
);

/**
 * Original 0x46CC12 actor-table attribute lookup. Byte +0x1E equal to 0xFF
 * selects zero; otherwise the native function returns byte +0x00 at the
 * requested index.
 */
export const nativeActorTableByte00=defineNativeFunction(
  {
    address:'0x0046CC12',name:'FUN_0046cc12',
    evidence:'docs/native-main/pseudocode/0046cc12.c'
  },
  (
    id:number,index:number,
    host:{actorRecord(index:number):NativeBattleActorRecord}
  ):number=>{
    const record=host.actorRecord(id&255);
    if((nativeActorIndexedByte1e(record,index&255)&255)===0xff)return 0;
    return nativeActorIndexedByte00(record,index&255)&255;
  }
);

export interface NativeActorTerrainAdaptationHost {
  characterRecord(unitId:number):NativeBattleActorRecord;
  actorTableRecord(movementType:number):NativeBattleActorRecord;
}

/**
 * Original 0x43F84D movement-type/terrain adaptation lookup. The actor's
 * first dword resolves the character record, 0x4077D0 derives the movement
 * type from class byte +0x2B, and 0x443090 reads the terrain-indexed byte from
 * record 0x4AE4E0 + movementType * 0x3C. The 0xFF sentinel becomes zero.
 */
export const nativeActorTerrainAdaptation=defineNativeFunction(
  {
    address:'0x0043F84D',
    name:'FUN_0043f84d',
    evidence:'docs/native-main/pseudocode/0043f84d.c'
  },
  (
    actor:NativeBattleActorRecord,
    map:{
      x:number;y:number;width:number;height:number;
      terrain:ArrayLike<number>;
    },
    host:NativeActorTerrainAdaptationHost
  ):number=>{
    const character=host.characterRecord(nativeReadFirstDwordActor(actor));
    const movementType=nativeActorMovementType(actor,{
      characterRecord:()=>character
    })&255;
    if(movementType>=0x1b)return 0;
    const terrain=nativeMapTerrainAt(
      map.x,map.y,map.width,map.height,map.terrain
    );
    const adaptation=nativeActorIndexedByte00(
      host.actorTableRecord(movementType),terrain
    )&255;
    return adaptation===0xff?0:adaptation;
  }
);

export interface NativeObjectSlotHost {
  copyObjectSlot(
    object:unknown,index:number,bytes:Uint8Array
  ):void;
}

/** Original 0x410077 fixed-length indexed object-slot copy. */
export const nativeCopyObjectSlot=defineNativeFunction(
  {
    address:'0x00410077',
    name:'FUN_00410077',
    evidence:
      'docs/native-main/pseudocode/00410077.c; docs/reverse-engineering/battle-actor-utility-port.md'
  },
  (
    object:unknown,index:number,values:Uint8Array,
    host:NativeObjectSlotHost,count=0x0c
  ):void=>{
    if(values.length<count){
      throw new RangeError(`Native object-slot source needs ${count} bytes`);
    }
    host.copyObjectSlot(object,index,values.subarray(0,count));
  }
);

/** Original 0x45B910 selection triplet copied into object slot 3. */
export const nativeSetBattleSelectionTriplet=defineNativeFunction(
  {
    address:'0x0045B910',
    name:'FUN_0045b910',
    evidence:
      'docs/native-main/pseudocode/0045b910.c; docs/reverse-engineering/battle-actor-utility-port.md'
  },
  (
    object:unknown,values:Uint8Array,host:NativeObjectSlotHost
  ):void=>{
    nativeCopyObjectSlot(object,3,values,host);
  }
);

export interface NativeSelectedActorPresentationHost
  extends NativeObjectSlotHost {
  runtimePaused():boolean;
  selectedActorObject():unknown;
  refreshOverlay():void;
}

/**
 * Original 0x45B5FE selected actor triplet presentation. Static disassembly
 * proves the three call-site arguments are actor unit-id, x and y; the native
 * callee copies exactly 12 bytes into object slot 3.
 */
export const nativeShowSelectedActorTriplet=defineNativeFunction(
  {
    address:'0x0045B5FE',
    name:'FUN_0045b5fe',
    evidence:
      'docs/native-main/pseudocode/0045b5fe.c; docs/reverse-engineering/battle-actor-utility-port.md'
  },
  (
    actor:NativeBattleActorRecord,
    host:NativeSelectedActorPresentationHost
  ):void=>{
    if(host.runtimePaused()||nativeRecordByte0c(actor)!==2)return;
    const values=new Uint8Array(12);
    new DataView(values.buffer).setUint32(
      0,nativeReadFirstDwordActor(actor),true
    );
    values[4]=readU8(actor,6);
    values[5]=readU8(actor,7);
    nativeSetBattleSelectionTriplet(host.selectedActorObject(),values,host);
    host.refreshOverlay();
  }
);

export interface NativeActionAvailabilityInput {
  actorSlot:number;
  actionMode:number;
  classId:number;
  origin:{x:number;y:number};
  attackShape:number;
  mapWidth:number;
  mapHeight:number;
  actionTable:readonly number[];
}

export interface NativeActionAvailabilityHost {
  applyRangeCells(
    actorSlot:number,origin:{x:number;y:number},
    shape:number,cells:readonly number[]
  ):void;
}

/**
 * Original 0x45B2A8 action availability probe. The actor's attack shape is
 * read first, then movement types 2/4/5 force shape one. Its 0x436586 range
 * side effect occurs before the `DAT_004AC748` action-table scan, which stops
 * at the signed -1 terminator.
 */
export const nativeActionModeAvailable=defineNativeFunction(
  {
    address:'0x0045B2A8',
    name:'FUN_0045b2a8',
    evidence:'docs/native-main/pseudocode/0045b2a8.c'
  },
  (
    input:NativeActionAvailabilityInput,
    host:NativeActionAvailabilityHost
  ):number=>{
    let shape=input.attackShape&0xff;
    const movementType=nativeClassMovementType(input.classId);
    if(movementType===2||movementType===4||movementType===5)shape=1;
    host.applyRangeCells(
      input.actorSlot&0xff,input.origin,shape,
      nativeRangeCells(
        input.origin,shape,false,input.mapWidth,input.mapHeight
      )
    );
    const actionMode=input.actionMode&0xff;
    for(const value of input.actionTable){
      const action=value&0xff;
      if(action===0xff)break;
      if(action===actionMode)return 1;
    }
    return 0;
  }
);
