import {defineNativeFunction} from '../registry';
import effectResources from '../../../data/rules/native-effect-resources.json';
import {
  nativeCharacterWord28,nativeSetUiTerrainPointer,nativeUiSetWord1a,
  nativeUiSetWord2c,nativeUiSetWord2e,nativeUiWord3a,
  type NativeRecord
} from './recordFields';

export const NATIVE_EFFECT_RECORD_COUNT=0x80;
export const NATIVE_EFFECT_RESOURCE_BASE=0x0048b920;
export const NATIVE_EFFECT_SAVE_STRIDE=0x24;

/** Original 0x42AAF0: initialize one native effect-table record. */
export const nativeInitializeEffectRecord=defineNativeFunction(
  {
    address:'0x0042AAF0',
    name:'FUN_0042aaf0',
    evidence:'docs/native-main/pseudocode/0042aaf0.c'
  },
  (record:NativeRecord):NativeRecord=>{
    if(record.bytes.length<0x40)throw new RangeError('Native effect record is truncated');
    const writeWord=(offset:number,value:number)=>{
      record.bytes[offset]=value&255;
      record.bytes[offset+1]=value>>>8;
    };
    const writeDword=(offset:number,value:number)=>{
      for(let index=0;index<4;index++)record.bytes[offset+index]=value>>>(index*8);
    };
    writeDword(0x10,0);
    writeWord(0x14,0);
    writeWord(0x04,0);
    writeWord(0x06,0);
    writeWord(0x08,0);
    writeWord(0x1e,0);
    writeWord(0x20,0);
    writeWord(0x22,0);
    writeWord(0x24,0);
    writeWord(0x26,0);
    writeWord(0x1a,0);
    writeWord(0x28,0);
    writeWord(0x2a,0);
    writeWord(0x2c,0);
    for(let index=0;index<4;index++){
      record.bytes[0x34+index]=(NATIVE_EFFECT_RESOURCE_BASE>>>(index*8))&255;
    }
    writeWord(0x2e,0);
    writeWord(0x30,4);
    writeWord(0x3c,0);
    writeWord(0x3e,0);
    writeWord(0x38,0);
    writeWord(0x0a,3);
    writeWord(0x0c,3);
    writeWord(0x0e,1);
    writeWord(0x00,0);
    writeWord(0x02,0);
    return record;
  }
);

export function createNativeEffectTable():NativeRecord[]{
  return Array.from({length:NATIVE_EFFECT_RECORD_COUNT},()=>{
    const record={bytes:new Uint8Array(0x40)};
    nativeInitializeEffectRecord(record);
    return record;
  });
}

/** Original 0x42A5C3: load one sparse 18-word effect record from a save. */
export const nativeReadRuntimeEffectRecord=defineNativeFunction(
  {
    address:'0x0042A5C3',
    name:'FUN_0042a5c3',
    evidence:'docs/native-main/pseudocode/0042a5c3.c'
  },
  (record:NativeRecord,input:Uint8Array,cursor=0):number=>{
    if(cursor<0||cursor+NATIVE_EFFECT_SAVE_STRIDE>input.length){
      throw new RangeError('Native effect save record is truncated');
    }
    if(record.bytes.length<0x40)throw new RangeError('Native effect record is truncated');
    const offsets=[0x00,0x02,0x04,0x06,0x08,0x0a,0x0c,0x0e,
      0x16,0x18,0x1a,0x1c,0x28,0x2c,0x2e,0x30,0x38,0x3a];
    for(let index=0;index<offsets.length;index++){
      const source=cursor+index*2,destination=offsets[index];
      record.bytes[destination]=input[source];
      record.bytes[destination+1]=input[source+1];
    }
    return cursor+NATIVE_EFFECT_SAVE_STRIDE;
  }
);

/** Save-loader loop at 0x41AD06 immediately after the two runtime mode bytes. */
export function loadNativeEffectTableFromSave(
  input:Uint8Array,table:NativeRecord[]
):void{
  if(table.length<NATIVE_EFFECT_RECORD_COUNT){
    throw new RangeError('Native effect table is truncated');
  }
  let cursor=2;
  for(let index=0;index<NATIVE_EFFECT_RECORD_COUNT;index++){
    cursor=nativeReadRuntimeEffectRecord(table[index],input,cursor);
  }
}

/** Original 0x42A766: write one sparse 18-word effect record to a save. */
export const nativeWriteRuntimeEffectRecord=defineNativeFunction(
  {
    address:'0x0042A766',
    name:'FUN_0042a766',
    evidence:'docs/native-main/pseudocode/0042a766.c'
  },
  (record:NativeRecord,output:Uint8Array,cursor=0):number=>{
    if(cursor<0||cursor+NATIVE_EFFECT_SAVE_STRIDE>output.length){
      throw new RangeError('Native effect save record is truncated');
    }
    if(record.bytes.length<0x40)throw new RangeError('Native effect record is truncated');
    const offsets=[0x00,0x02,0x04,0x06,0x08,0x0a,0x0c,0x0e,
      0x16,0x18,0x1a,0x1c,0x28,0x2c,0x2e,0x30,0x38,0x3a];
    for(let index=0;index<offsets.length;index++){
      const source=offsets[index],destination=cursor+index*2;
      output[destination]=record.bytes[source];
      output[destination+1]=record.bytes[source+1];
    }
    return cursor+NATIVE_EFFECT_SAVE_STRIDE;
  }
);

/** Save path at 0x41B16A immediately after the two runtime mode bytes. */
export function writeNativeEffectTableToSave(
  output:Uint8Array,table:NativeRecord[]
):void{
  if(table.length<NATIVE_EFFECT_RECORD_COUNT){
    throw new RangeError('Native effect table is truncated');
  }
  let cursor=2;
  for(let index=0;index<NATIVE_EFFECT_RECORD_COUNT;index++){
    cursor=nativeWriteRuntimeEffectRecord(table[index],output,cursor);
  }
}

export const NATIVE_EFFECT_RESOURCE_DEFINITIONS=Uint8Array.from(
  effectResources.definitions.flatMap(hex=>
    Array.from({length:hex.length/2},(_,index)=>
      Number.parseInt(hex.slice(index*2,index*2+2),16)
    )
  )
);

/** Original 0x42896A: find a live key in the 128-entry effect table. */
export const nativeResolveEffectIndex=defineNativeFunction(
  {
    address:'0x0042896A',
    name:'FUN_0042896a',
    evidence:'docs/native-main/pseudocode/0042896a.c'
  },
  (table:readonly NativeRecord[],key:number):number=>{
    const expected=key&0xffff;
    for(let index=0;index<NATIVE_EFFECT_RECORD_COUNT;index++){
      const record=table[index];
      if(!record)throw new RangeError(`Missing native effect-table entry ${index}`);
      if((nativeCharacterWord28(record)&0x8000)!==0
        &&(nativeUiWord3a(record)&0xffff)===expected)return index;
    }
    return 0xffff;
  }
);

/** Original 0x428B05: invoke the native effect-table commit/refresh leaf. */
export const nativeCommitEffectTable=defineNativeFunction(
  {
    address:'0x00428B05',
    name:'FUN_00428b05',
    evidence:'docs/native-main/pseudocode/00428b05.c'
  },
  (commit:()=>void):0=>{
    commit();
    return 0;
  }
);

/**
 * Original 0x428B87. The table and resource definitions are explicit memory
 * adapters for DAT_0049CF68 and DAT_0048B920.
 */
export const nativeDispatchEffect=defineNativeFunction(
  {
    address:'0x00428B87',
    name:'FUN_00428b87',
    evidence:'docs/native-main/pseudocode/00428b87.c'
  },
  (
    key:number,
    second:number,
    third:number,
    table:NativeRecord[],
    resourceDefinitions:Uint8Array,
    commit:()=>void
  ):0|0xffffffff=>{
    const index=nativeResolveEffectIndex(table,key);
    if(index>=NATIVE_EFFECT_RECORD_COUNT)return 0xffffffff;
    const record=table[index];
    nativeUiSetWord1a(record,0);
    if(second!==-1){
      nativeUiSetWord2c(record,second);
      nativeSetUiTerrainPointer(record,second,resourceDefinitions);
    }
    if(third!==-1)nativeUiSetWord2e(record,third);
    nativeCommitEffectTable(commit);
    return 0;
  }
);
