import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {
  loadNativeEffectRecords,nativeLoadEffectLearningTable,nativeReadEffectRecord
} from '../../src/native/functions/effectTable';

function parseEffectsCsv(){
  const lines=readFileSync('data/mappings/effects.csv','utf8')
    .split(/\r?\n/).slice(1).filter(Boolean);
  return lines.map(line=>{
    const columns=line.split(',');
    return {
      effectId:Number(columns[0]),
      name:columns[1],
      runtime:Uint8Array.from(
        (columns[6].match(/../g)??[]).map(byte=>Number.parseInt(byte,16))
      )
    };
  });
}

describe('native DATA effect record loader',()=>{
  it('loads all captured 70-byte effect records in native field order',()=>{
    const source=parseEffectsCsv();
    const records=loadNativeEffectRecords(source.map(row=>row.runtime));
    expect(records).toHaveLength(73);
    for(let index=0;index<records.length;index++){
      const record=records[index].bytes;
      expect(record).toHaveLength(70);
      expect(record[10]).toBe(0);
      expect([record[0x0b],record[0x0c],record[0x0d],record[0x0e]]).toEqual([
        source[index].runtime[12],source[index].runtime[13],
        source[index].runtime[14],source[index].runtime[15]
      ]);
      expect(record.subarray(0x11)).toEqual(source[index].runtime.subarray(17));
    }
  });

  it('preserves the native skipped byte and high fields',()=>{
    const input=Uint8Array.from({length:70},(_,index)=>index);
    const record={bytes:new Uint8Array(70)};
    expect(nativeReadEffectRecord(record,input)).toBe(70);
    expect(record.bytes[10]).toBe(0);
    expect([...record.bytes.slice(0,10)]).toEqual([...input.slice(0,10)]);
    expect([...record.bytes.slice(0x0b,0x11)]).toEqual([
      input[12],input[13],input[14],input[15],input[11],input[16]
    ]);
    expect([...record.bytes.slice(0x11,0x13)]).toEqual([input[17],input[18]]);
  });

  it('loads all 68 DATA effect entries through the native table loader',()=>{
    const source=parseEffectsCsv();
    const payload=new Uint8Array(68*70);
    for(let index=0;index<68;index++){
      payload.set(source[index].runtime,index*70);
    }
    const records=Array.from({length:68},()=>({bytes:new Uint8Array(70)}));
    expect(nativeLoadEffectLearningTable({
      loadDataEntry:entry=>entry===5?payload:undefined,
      effectRecord:index=>records[index]
    })).toBe(1);
    expect(records[39].bytes[0x0b]).toBe(13);
    expect(records[39].bytes[0x0c]).toBe(0);
    expect(records[39].bytes[0x0d]).toBe(6);
    expect(records[39].bytes[0x0e]).toBe(19);
    expect(nativeLoadEffectLearningTable({
      loadDataEntry:()=>undefined,effectRecord:index=>records[index]
    })).toBe(0);
  });
});
