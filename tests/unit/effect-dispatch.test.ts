import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {
  createNativeEffectTable,nativeDispatchEffect,nativeResolveEffectIndex,
  nativeInitializeEffectRecord,NATIVE_EFFECT_RECORD_COUNT
} from '../../src/native/functions/effectDispatch';
import type {NativeRecord} from '../../src/native/functions/recordFields';

const validation=JSON.parse(readFileSync(
  'docs/reverse-engineering/native-eex-effect-dispatch-validation.json','utf8'
)) as {
  result:{
    rows:Array<{
      index:number;secondInput:number;third:number;ret:number;commits:number;
      flags:number;reset:number;second:number;resourceRva:number|null;
      resourceKind:number;thirdField:number;key:number;
    }>;
    missing:number;missingCommits:number;
  };
  resourceDefinitions:string[];
};

const resources=Uint8Array.from(
  validation.resourceDefinitions.flatMap(hex=>
    Array.from({length:9},(_,index)=>Number.parseInt(hex.slice(index*2,index*2+2),16))
  )
);

function word(record:NativeRecord,offset:number):number{
  return record.bytes[offset]|(record.bytes[offset+1]<<8);
}

function writeWord(record:NativeRecord,offset:number,value:number){
  record.bytes[offset]=value;
  record.bytes[offset+1]=value>>>8;
}

function pointer(record:NativeRecord):number{
  return (
    record.bytes[0x34]|
    (record.bytes[0x35]<<8)|
    (record.bytes[0x36]<<16)|
    (record.bytes[0x37]<<24)
  )>>>0;
}

function table():NativeRecord[]{
  const result=Array.from(
    {length:NATIVE_EFFECT_RECORD_COUNT},
    ()=>({bytes:new Uint8Array(0x40)})
  );
  for(const record of result){
    writeWord(record,0x1a,0x6a6a);
    writeWord(record,0x2c,0x2345);
    writeWord(record,0x2e,0x3456);
  }
  return result;
}

describe('native effect-table dispatch',()=>{
  it('initializes the captured native effect records and resource table',()=>{
    const records=createNativeEffectTable();
    expect(records).toHaveLength(NATIVE_EFFECT_RECORD_COUNT);
    for(const [index,record] of records.entries()){
      expect(record.bytes).toHaveLength(0x40);
      expect(word(record,0x28)).toBe(0);
      expect(word(record,0x3a)).toBe(0);
      expect(word(record,0x0a)).toBe(3);
      expect(word(record,0x0c)).toBe(3);
      expect(word(record,0x0e)).toBe(1);
      expect(word(record,0x30)).toBe(4);
      expect(pointer(record)).toBe(0x0048b920);
      expect(nativeResolveEffectIndex(records,index|0x1000)).toBe(0xffff);
    }
  });

  it('preserves native fields outside the 0x42AAF0 constructor writes',()=>{
    const record={bytes:new Uint8Array(0x40).fill(0xaa)};
    expect(nativeInitializeEffectRecord(record)).toBe(record);
    expect(word(record,0x00)).toBe(0);
    expect(word(record,0x0a)).toBe(3);
    expect(word(record,0x0c)).toBe(3);
    expect(word(record,0x0e)).toBe(1);
    expect(word(record,0x30)).toBe(4);
    expect(pointer(record)).toBe(0x0048b920);
    expect(word(record,0x32)).toBe(0xaaaa);
    expect(word(record,0x3a)).toBe(0xaaaa);
  });

  it('matches all 2560 native lookup, reset, resource and commit rows',()=>{
    for(const row of validation.result.rows){
      const records=table();
      const entry=records[row.index];
      writeWord(entry,0x28,0x8000);
      writeWord(entry,0x3a,0x1234);
      writeWord(entry,0x2a,0x6b6b);
      if(row.index>0){
        writeWord(records[row.index-1],0x28,1);
        writeWord(records[row.index-1],0x3a,0x1234);
      }
      let commits=0;
      expect(nativeResolveEffectIndex(records,row.key)).toBe(row.index);
      expect(nativeDispatchEffect(
        row.key,row.secondInput,row.third,records,resources,()=>{commits++;}
      ),JSON.stringify(row)).toBe(row.ret);
      expect(commits).toBe(row.commits);
      expect(word(entry,0x28)).toBe(row.flags);
      expect(word(entry,0x1a)).toBe(row.reset);
      expect(word(entry,0x2c)).toBe(row.second);
      expect(pointer(entry)).toBe(row.resourceRva===null?0:0x00400000+row.resourceRva);
      expect(word(entry,0x2a)).toBe(row.resourceKind);
      expect(word(entry,0x2e)).toBe(row.thirdField);
      expect(word(entry,0x3a)).toBe(row.key);
      for(let index=0;index<NATIVE_EFFECT_RECORD_COUNT;index++){
        if(index===row.index)continue;
        expect(word(records[index],0x1a)).toBe(0x6a6a);
        expect(word(records[index],0x2e)).toBe(0x3456);
      }
    }
  });

  it('preserves the missing-key failure without committing',()=>{
    const records=table();
    let commits=0;
    expect(nativeDispatchEffect(
      0x7fff,-1,-1,records,resources,()=>{commits++;}
    )).toBe(0xffffffff);
    expect(commits).toBe(0);
  });
});
