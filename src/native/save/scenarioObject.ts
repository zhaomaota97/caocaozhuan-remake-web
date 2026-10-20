import {defineNativeFunction} from '../registry';
import {NATIVE_E_PARTITION_SIZE} from './battleSave';

/**
 * Serialized scenario-object offset for the pair at object +0x3D04/+0x3D08.
 * 115*15 record bytes + 0x181 block + bytes +0x3D0E/+0x3D0F.
 */
export const NATIVE_SCENARIO_LOOKUP_OFFSET=1725+0x181+2;

export interface NativeScenarioLookup {
  victoryUnitId?:number;
  defeatUnitId?:number;
}

/** Original 0x44F7F0 active-flag and unit-id comparison. */
export const nativeScenarioLookupMatches=defineNativeFunction(
  {
    address:'0x0044F7F0',
    name:'FUN_0044f7f0',
    evidence:'docs/native-main/pseudocode/0044f7f0.c'
  },
  (block:Uint8Array,unitId:number):boolean=>{
    if(block.length<4)throw new RangeError('Native scenario lookup block is truncated');
    const view=new DataView(block.buffer,block.byteOffset,block.byteLength);
    return (view.getUint16(0,true)&1)!==0&&view.getUint16(2,true)===(unitId&0xffff);
  }
);

export function readNativeScenarioLookup(source:Uint8Array):NativeScenarioLookup{
  if(source.length!==NATIVE_E_PARTITION_SIZE){
    throw new RangeError(`Native E partition must be ${NATIVE_E_PARTITION_SIZE} bytes`);
  }
  const block=source.subarray(NATIVE_SCENARIO_LOOKUP_OFFSET,NATIVE_SCENARIO_LOOKUP_OFFSET+8);
  const view=new DataView(block.buffer,block.byteOffset,block.byteLength);
  return {
    victoryUnitId:(view.getUint16(0,true)&1)!==0?view.getUint16(2,true):undefined,
    defeatUnitId:(view.getUint16(4,true)&1)!==0?view.getUint16(6,true):undefined
  };
}
