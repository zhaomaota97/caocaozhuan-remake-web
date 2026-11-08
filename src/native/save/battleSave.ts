import {defineNativeFunction} from '../registry';

export const NATIVE_BATTLE_SAVE_SIZE=5891;
export const NATIVE_BATTLE_SAVE_STATE_OFFSET=0x23;
export const NATIVE_BATTLE_SAVE_STATE_SIZE=1266;
export const NATIVE_BATTLE_SAVE_ACTOR_OFFSET=0x515;
export const NATIVE_BATTLE_SAVE_ACTOR_COUNT=115;
export const NATIVE_BATTLE_SAVE_ACTOR_SIZE=26;
export const NATIVE_BATTLE_SAVE_OCCUPANCY_OFFSET=0x10c3;
export const NATIVE_BATTLE_SAVE_OCCUPANCY_SIZE=0x640;
export const NATIVE_E_PARTITION_SIZE=10330;

export interface NativeBattleSaveActor {
  slot:number;
  unitId:number;
  hp:number;
  mp:number;
  x:number;
  y:number;
  stateByte:number;
  record:Uint8Array;
}

function validateBattleSave(buffer:Uint8Array){
  if(buffer.length!==NATIVE_BATTLE_SAVE_SIZE){
    throw new RangeError(`Native battle save must be ${NATIVE_BATTLE_SAVE_SIZE} bytes`);
  }
  if(buffer[0]!==5)throw new RangeError(`Unsupported native battle save header ${buffer[0]}`);
}

/** Native S-partition read chain behind 0x41AD06. */
export const nativeReadBattleSave=defineNativeFunction(
  {
    address:'0x0041AD06',
    name:'FUN_0041ad06',
    evidence:'docs/reverse-engineering/save-format-readable.md'
  },
  (buffer:Uint8Array):NativeBattleSaveActor[]=>{
    validateBattleSave(buffer);
    const view=new DataView(buffer.buffer,buffer.byteOffset,buffer.byteLength);
    const actors:NativeBattleSaveActor[]=[];
    for(let slot=0;slot<NATIVE_BATTLE_SAVE_ACTOR_COUNT;slot++){
      const offset=NATIVE_BATTLE_SAVE_ACTOR_OFFSET+slot*NATIVE_BATTLE_SAVE_ACTOR_SIZE;
      const record=Uint8Array.from(buffer.subarray(offset,offset+NATIVE_BATTLE_SAVE_ACTOR_SIZE));
      actors.push({
        slot,
        unitId:view.getUint16(offset,true),
        hp:view.getUint16(offset+2,true),
        mp:view.getUint16(offset+4,true),
        x:buffer[offset+8],
        y:buffer[offset+9],
        stateByte:buffer[offset+0x0e],
        record
      });
    }
    return actors;
  }
);

export interface NativeBattleSavePatch {
  slot:number;
  hp?:number;
  mp?:number;
  x?:number;
  y?:number;
  stateByte?:number;
}

/** Live runtime inputs consumed by native 0x44F5BE through save 0x41B16A. */
export interface NativeBattleSaveLiveState {
  state:{bytes:Uint8Array};
  actors:readonly NativeActorRecord[];
  occupancy:Uint8Array;
  headerByte1:number;
  headerString:Uint8Array;
}

export function nativeBuildBattleOccupancy(
  actors:readonly {slot:number;hp:number;hidden:boolean;x:number;y:number}[],
  width:number,height:number,totalSize=NATIVE_BATTLE_SAVE_OCCUPANCY_SIZE
):Uint8Array{
  const occupancy=new Uint8Array(totalSize);
  occupancy.fill(0xff);
  for(const actor of actors){
    if(actor.hp<=0||actor.hidden||actor.x<0||actor.y<0||actor.x>=width||actor.y>=height)continue;
    occupancy[actor.y*width+actor.x]=actor.slot&0xff;
  }
  return occupancy;
}

/** Native S-partition write chain behind 0x41B16A with unknown fields preserved. */
export const nativeWriteBattleSave=defineNativeFunction(
  {
    address:'0x0041B16A',
    name:'FUN_0041b16a',
    evidence:'docs/reverse-engineering/save-format-readable.md'
  },
  (
    source:Uint8Array,patches:readonly NativeBattleSavePatch[],
    live?:NativeBattleSaveLiveState
  ):Uint8Array=>{
    validateBattleSave(source);
    const output=Uint8Array.from(source);
    if(live){
      nativeWriteBattleState(
        live.state,live.actors,live.occupancy,live.headerByte1,
        live.headerString,{
          write(bytes,offset){
            if(offset!==0||bytes.length!==output.length){
              throw new RangeError('Native live save stream length changed');
            }
            output.set(bytes);
          }
        }
      );
      return output;
    }
    const view=new DataView(output.buffer,output.byteOffset,output.byteLength);
    for(const patch of patches){
      if(!Number.isInteger(patch.slot)||patch.slot<0||patch.slot>=NATIVE_BATTLE_SAVE_ACTOR_COUNT){
        throw new RangeError(`Invalid native actor slot ${patch.slot}`);
      }
      const offset=NATIVE_BATTLE_SAVE_ACTOR_OFFSET+patch.slot*NATIVE_BATTLE_SAVE_ACTOR_SIZE;
      if(patch.hp!==undefined)view.setUint16(offset+2,patch.hp&0xffff,true);
      if(patch.mp!==undefined)view.setUint16(offset+4,patch.mp&0xffff,true);
      if(patch.x!==undefined)output[offset+8]=patch.x&0xff;
      if(patch.y!==undefined)output[offset+9]=patch.y&0xff;
      if(patch.stateByte!==undefined)output[offset+0x0e]=patch.stateByte&0xff;
    }
    return output;
  }
);

export interface NativeBattleStateRecord {bytes:Uint8Array;}
export interface NativeActorRecord {bytes:Uint8Array;}
export interface NativeByteSink {write(bytes:Uint8Array,offset:number,length:number):void;}
export interface NativeBattleState {
  state:Uint8Array;
  actors:NativeBattleSaveActor[];
  occupancy:Uint8Array;
}

function requireBytes(record:{bytes:Uint8Array},offset:number,length:number){
  if(offset<0||offset+length>record.bytes.length){
    throw new RangeError(`Native record range +0x${offset.toString(16)} is truncated`);
  }
}

function readRecordU8(record:{bytes:Uint8Array},offset:number):number{
  requireBytes(record,offset,1);
  return record.bytes[offset];
}

function writeRecordU8(record:{bytes:Uint8Array},offset:number,value:number){
  requireBytes(record,offset,1);
  record.bytes[offset]=value&0xff;
}

function readRecordU32(record:{bytes:Uint8Array},offset:number):number{
  return (
    readRecordU8(record,offset)|
    (readRecordU8(record,offset+1)<<8)|
    (readRecordU8(record,offset+2)<<16)|
    (readRecordU8(record,offset+3)<<24)
  )>>>0;
}

function writeRecordU32(record:{bytes:Uint8Array},offset:number,value:number){
  for(let index=0;index<4;index++)writeRecordU8(record,offset+index,value>>>(index*8));
}

/** Original 0x44F384: decode the 1266-byte battle-state prefix. */
export const nativeReadBattleState=defineNativeFunction(
  {
    address:'0x0044F384',
    name:'FUN_0044f384',
    evidence:'docs/native-main/pseudocode/0044f384.c'
  },
  (record:NativeBattleStateRecord,source:Uint8Array):number=>{
    requireBytes(record,0,0x508);
    if(source.length<NATIVE_BATTLE_SAVE_STATE_SIZE){
      throw new RangeError(`Native battle-state prefix must contain ${NATIVE_BATTLE_SAVE_STATE_SIZE} bytes`);
    }
    for(let index=0;index<4;index++)writeRecordU8(record,index,source[index]);
    writeRecordU32(record,8,source[4]);
    writeRecordU8(record,0x0c,source[5]);
    writeRecordU8(record,0x0d,source[6]);
    writeRecordU8(record,0x0e,source[7]);
    writeRecordU8(record,0x0f,source[8]);
    writeRecordU8(record,0x11,source[9]);
    writeRecordU8(record,4,source[10]);
    writeRecordU8(record,5,source[0x0b]);
    writeRecordU32(record,0x500,source[0x0c]);
    writeRecordU32(record,0x504,source[0x0d]);
    writeRecordU32(record,0x4fc,source[0x0e]+source[0x0f]*0x100);
    for(let entry=0;entry<0xfa;entry++){
      for(let byte=0;byte<5;byte++){
        writeRecordU8(record,0x19+entry*5+byte,source[0x10+entry*5+byte]);
      }
    }
    return NATIVE_BATTLE_SAVE_STATE_SIZE;
  }
);

/** Original 0x44F153: encode the 1266-byte battle-state prefix. */
export const nativeWriteBattleStatePrefix=defineNativeFunction(
  {
    address:'0x0044F153',
    name:'FUN_0044f153',
    evidence:'docs/native-main/pseudocode/0044f153.c'
  },
  (record:NativeBattleStateRecord,output:Uint8Array):number=>{
    requireBytes(record,0,0x508);
    if(output.length<NATIVE_BATTLE_SAVE_STATE_SIZE){
      throw new RangeError(`Native battle-state prefix must contain ${NATIVE_BATTLE_SAVE_STATE_SIZE} bytes`);
    }
    for(let index=0;index<4;index++)output[index]=readRecordU8(record,index);
    output[4]=readRecordU8(record,8);
    output[5]=readRecordU8(record,0x0c);
    output[6]=readRecordU8(record,0x0d);
    output[7]=readRecordU8(record,0x0e);
    output[8]=readRecordU8(record,0x0f);
    output[9]=readRecordU8(record,0x11);
    output[10]=readRecordU8(record,4);
    output[0x0b]=readRecordU8(record,5);
    output[0x0c]=readRecordU8(record,0x500);
    output[0x0d]=readRecordU8(record,0x504);
    const value=readRecordU32(record,0x4fc);
    output[0x0e]=value;
    output[0x0f]=value>>>8;
    for(let entry=0;entry<0xfa;entry++){
      for(let byte=0;byte<5;byte++){
        output[0x10+entry*5+byte]=readRecordU8(record,0x19+entry*5+byte);
      }
    }
    return NATIVE_BATTLE_SAVE_STATE_SIZE;
  }
);

/** Original 0x442BF6: encode one 26-byte battle actor record. */
export const nativeWriteBattleActorRecord=defineNativeFunction(
  {
    address:'0x00442BF6',
    name:'FUN_00442bf6',
    evidence:'docs/native-main/pseudocode/00442bf6.c'
  },
  (record:NativeActorRecord,output:Uint8Array):number=>{
    requireBytes(record,0,0x24);
    if(output.length<NATIVE_BATTLE_SAVE_ACTOR_SIZE){
      throw new RangeError(`Native actor output must contain ${NATIVE_BATTLE_SAVE_ACTOR_SIZE} bytes`);
    }
    const unitId=readRecordU32(record,0);
    const hp=readRecordU32(record,0x10);
    const mp=readRecordU32(record,0x14);
    output[0]=unitId;output[1]=unitId>>>8;
    output[2]=hp;output[3]=hp>>>8;
    output[4]=mp;output[5]=mp>>>8;
    output[6]=readRecordU8(record,4);
    output[7]=readRecordU8(record,5);
    output[8]=readRecordU8(record,6);
    output[9]=readRecordU8(record,7);
    output[10]=readRecordU8(record,9);
    output[0x0b]=readRecordU8(record,10);
    output[0x0c]=readRecordU8(record,8);
    output[0x0d]=readRecordU8(record,0x0b);
    output[0x0e]=readRecordU8(record,0x0c);
    output[0x0f]=readRecordU8(record,0x0d);
    output[0x10]=readRecordU8(record,0x0e);
    output[0x11]=readRecordU8(record,0x0f);
    for(let index=0;index<6;index++)output[0x12+index]=readRecordU8(record,0x18+index);
    output[0x18]=readRecordU8(record,0x1e);
    output[0x19]=readRecordU8(record,0x20);
    return NATIVE_BATTLE_SAVE_ACTOR_SIZE;
  }
);

/** Original 0x442E26: decode one serialized actor into its runtime record. */
export const nativeReadBattleActorRecord=defineNativeFunction(
  {
    address:'0x00442E26',
    name:'FUN_00442e26',
    evidence:'docs/native-main/pseudocode/00442e26.c'
  },
  (record:NativeActorRecord,source:Uint8Array):number=>{
    requireBytes(record,0,0x24);
    if(source.length<NATIVE_BATTLE_SAVE_ACTOR_SIZE){
      throw new RangeError(`Native actor input must contain ${NATIVE_BATTLE_SAVE_ACTOR_SIZE} bytes`);
    }
    writeRecordU32(record,0,source[0]+source[1]*0x100);
    writeRecordU32(record,0x10,source[2]+source[3]*0x100);
    writeRecordU32(record,0x14,source[4]+source[5]*0x100);
    writeRecordU8(record,4,source[6]);
    writeRecordU8(record,5,source[7]);
    writeRecordU8(record,6,source[8]);
    writeRecordU8(record,7,source[9]);
    writeRecordU8(record,9,source[10]);
    writeRecordU8(record,10,source[0x0b]);
    writeRecordU8(record,8,source[0x0c]);
    writeRecordU8(record,0x0b,source[0x0d]);
    writeRecordU8(record,0x0c,source[0x0e]);
    writeRecordU8(record,0x0d,source[0x0f]);
    writeRecordU8(record,0x0e,source[0x10]);
    writeRecordU8(record,0x0f,source[0x11]);
    for(let index=0;index<6;index++)writeRecordU8(record,0x18+index,source[0x12+index]);
    writeRecordU8(record,0x1e,source[0x18]);
    writeRecordU32(record,0x20,source[0x19]);
    return NATIVE_BATTLE_SAVE_ACTOR_SIZE;
  }
);

/** Original 0x44F5BE: rebuild the native S partition stream from live objects. */
export const nativeWriteBattleState=defineNativeFunction(
  {
    address:'0x0044F5BE',
    name:'FUN_0044f5be',
    evidence:'docs/native-main/pseudocode/0044f5be.c'
  },
  (
    state:NativeBattleStateRecord,
    actors:readonly NativeActorRecord[],
    occupancy:Uint8Array,
    headerByte1:number,
    headerString:Uint8Array,
    sink:NativeByteSink
  ):void=>{
    requireBytes(state,0,0x508);
    if(actors.length<NATIVE_BATTLE_SAVE_ACTOR_COUNT){
      throw new RangeError(`Native S partition requires ${NATIVE_BATTLE_SAVE_ACTOR_COUNT} actors`);
    }
    if(occupancy.length!==NATIVE_BATTLE_SAVE_OCCUPANCY_SIZE){
      throw new RangeError(`Native S occupancy must be ${NATIVE_BATTLE_SAVE_OCCUPANCY_SIZE} bytes`);
    }
    const buffer=new Uint8Array(0x5000);
    buffer[0]=5;
    buffer[1]=headerByte1&0xff;
    buffer[2]=(readRecordU8(state,2)+1)&0xff;
    let headerOffset=5;
    for(const value of headerString){
      buffer[headerOffset++]=value;
      if(value===0)break;
    }
    if(buffer[headerOffset-1]!==0)buffer[headerOffset]=0;
    let cursor=0x23;
    cursor+=nativeWriteBattleStatePrefix(state,buffer.subarray(cursor));
    for(let slot=0;slot<NATIVE_BATTLE_SAVE_ACTOR_COUNT;slot++){
      cursor+=nativeWriteBattleActorRecord(actors[slot],buffer.subarray(cursor));
    }
    buffer.set(occupancy,cursor);
    cursor+=NATIVE_BATTLE_SAVE_OCCUPANCY_SIZE;
    sink.write(buffer.subarray(0,cursor),0,cursor);
  }
);

/** Original 0x44F6E6: load battle state, 115 actors and occupancy from S data. */
export const nativeReadBattleStateStream=defineNativeFunction(
  {
    address:'0x0044F6E6',
    name:'FUN_0044f6e6',
    evidence:'docs/native-main/pseudocode/0044f6e6.c'
  },
  (
    state:NativeBattleStateRecord,
    actors:NativeActorRecord[],
    occupancy:Uint8Array,
    source:Uint8Array
  ):void=>{
    if(actors.length<NATIVE_BATTLE_SAVE_ACTOR_COUNT){
      throw new RangeError(`Native S partition requires ${NATIVE_BATTLE_SAVE_ACTOR_COUNT} actor records`);
    }
    if(occupancy.length<NATIVE_BATTLE_SAVE_OCCUPANCY_SIZE){
      throw new RangeError(`Native S occupancy must contain ${NATIVE_BATTLE_SAVE_OCCUPANCY_SIZE} bytes`);
    }
    let cursor=NATIVE_BATTLE_SAVE_STATE_OFFSET;
    cursor+=nativeReadBattleState(state,source.subarray(cursor));
    for(let slot=0;slot<NATIVE_BATTLE_SAVE_ACTOR_COUNT;slot++){
      cursor+=nativeReadBattleActorRecord(actors[slot],source.subarray(cursor));
    }
    occupancy.set(
      source.subarray(cursor,cursor+NATIVE_BATTLE_SAVE_OCCUPANCY_SIZE)
    );
  }
);

/** Host-level partition parser; its native field mapping is provided by 0x44F384. */
export function readNativeBattleStatePartition(buffer:Uint8Array):NativeBattleState{
  if(buffer.length!==NATIVE_BATTLE_SAVE_SIZE&&buffer.length!==NATIVE_E_PARTITION_SIZE){
    throw new RangeError('Native battle-state partition has an unsupported size');
  }
  const state={bytes:new Uint8Array(0x508)};
  const runtimeActors=Array.from(
    {length:NATIVE_BATTLE_SAVE_ACTOR_COUNT},
    ()=>({bytes:new Uint8Array(0x24)})
  );
  const occupancy=new Uint8Array(NATIVE_BATTLE_SAVE_OCCUPANCY_SIZE);
  nativeReadBattleStateStream(state,runtimeActors,occupancy,buffer);
  return {
    state:Uint8Array.from(state.bytes.subarray(0,NATIVE_BATTLE_SAVE_STATE_SIZE)),
    actors:runtimeActors.map((actor,slot)=>{
      const unitId=readRecordU32(actor,0)&0xffff;
      const hp=readRecordU32(actor,0x10)&0xffff;
      const mp=readRecordU32(actor,0x14)&0xffff;
      const offset=NATIVE_BATTLE_SAVE_ACTOR_OFFSET+slot*NATIVE_BATTLE_SAVE_ACTOR_SIZE;
      return {
        slot,unitId,hp,mp,
        x:readRecordU8(actor,6),
        y:readRecordU8(actor,7),
        stateByte:readRecordU8(actor,0x0c),
        record:Uint8Array.from(
          buffer.subarray(offset,offset+NATIVE_BATTLE_SAVE_ACTOR_SIZE)
        )
      };
    }),
    occupancy
  };
}

/** Host-level fixture patcher used by save UI without changing native field order. */
export function writeNativeBattleStatePartition(
  source:Uint8Array,
  patches:readonly NativeBattleSavePatch[],
  occupancy?:Uint8Array
):Uint8Array{
  validateBattleSave(source);
  const output=Uint8Array.from(source);
  const view=new DataView(output.buffer,output.byteOffset,output.byteLength);
  for(const patch of patches){
    if(!Number.isInteger(patch.slot)||patch.slot<0||patch.slot>=NATIVE_BATTLE_SAVE_ACTOR_COUNT){
      throw new RangeError(`Invalid native S actor slot ${patch.slot}`);
    }
    const offset=NATIVE_BATTLE_SAVE_ACTOR_OFFSET+patch.slot*NATIVE_BATTLE_SAVE_ACTOR_SIZE;
    if(patch.hp!==undefined)view.setUint16(offset+2,patch.hp&0xffff,true);
    if(patch.mp!==undefined)view.setUint16(offset+4,patch.mp&0xffff,true);
    if(patch.x!==undefined)output[offset+8]=patch.x&0xff;
    if(patch.y!==undefined)output[offset+9]=patch.y&0xff;
    if(patch.stateByte!==undefined)output[offset+0x0e]=patch.stateByte&0xff;
  }
  if(occupancy){
    if(occupancy.length!==NATIVE_BATTLE_SAVE_OCCUPANCY_SIZE){
      throw new RangeError(`Native S occupancy must be ${NATIVE_BATTLE_SAVE_OCCUPANCY_SIZE} bytes`);
    }
    output.set(occupancy,NATIVE_BATTLE_SAVE_OCCUPANCY_OFFSET);
  }
  return output;
}
