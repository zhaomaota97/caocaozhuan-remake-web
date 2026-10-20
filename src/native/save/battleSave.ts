import {defineNativeFunction} from '../registry';

export const NATIVE_BATTLE_SAVE_SIZE=5891;
export const NATIVE_BATTLE_SAVE_STATE_OFFSET=0x23;
export const NATIVE_BATTLE_SAVE_STATE_SIZE=1266;
export const NATIVE_BATTLE_SAVE_ACTOR_OFFSET=0x515;
export const NATIVE_BATTLE_SAVE_ACTOR_COUNT=115;
export const NATIVE_BATTLE_SAVE_ACTOR_SIZE=26;
export const NATIVE_BATTLE_SAVE_OCCUPANCY_OFFSET=0x10c3;
export const NATIVE_BATTLE_SAVE_OCCUPANCY_SIZE=0x640;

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
    status:'partial',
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

/** Native S-partition write chain behind 0x41B16A with unknown fields preserved. */
export const nativeWriteBattleSave=defineNativeFunction(
  {
    address:'0x0041B16A',
    name:'FUN_0041b16a',
    status:'partial',
    evidence:'docs/reverse-engineering/save-format-readable.md'
  },
  (source:Uint8Array,patches:readonly NativeBattleSavePatch[]):Uint8Array=>{
    validateBattleSave(source);
    const output=Uint8Array.from(source);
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
