import {defineNativeFunction} from '../registry';
import {
  nativeActorFriendlyByte04,nativeReadFirstDwordActor
} from './miscNativeFunctions';
import {
  nativeCharacterByte2a,nativeCopyRecordWord,nativeWindowDword10
} from './recordFields';
import {nativeRecordByte0c} from './accessors';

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
    status:'partial',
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
    status:'partial',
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
    status:'partial',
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

export interface NativeBattleCellActorHost {
  runtimeModeThree():boolean;
  battlefieldWidth():number;
  battlefieldHeight():number;
  actorAt(x:number,y:number):NativeBattleActorRecord|undefined;
}

/**
 * Original 0x45B371 cell actor predicate. Selection IDs 0x400..0x402 query
 * any/friendly/enemy respectively; other IDs compare the actor's first dword.
 */
export const nativeBattleCellMatchesActor=defineNativeFunction(
  {
    address:'0x0045B371',
    name:'FUN_0045b371',
    status:'partial',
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
    const actor=host.actorAt(x&255,y&255);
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

