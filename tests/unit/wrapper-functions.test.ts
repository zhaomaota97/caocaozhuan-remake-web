import {expect,it} from 'vitest';
import {
  nativeCloseAndDeleteFile,nativeCopyBattleMessageBlock,
  nativeCopyStrategyMessageBlock,nativeReadInterpreterWord,
  nativeReadResourceWord426bb6,nativeSetRuntimeModeByte,
  nativeUpdateInterpreterRow
} from '../../src/native/functions/wrapperFunctions';

it('sets the fixed runtime-mode byte and reads resource words',()=>{
  const runtime={bytes:new Uint8Array(4)};
  nativeSetRuntimeModeByte(runtime,3);
  expect(runtime.bytes[0]).toBe(3);
  expect(nativeReadResourceWord426bb6(0x10002,{
    resourceWord:offset=>{expect(offset).toBe(2);return 0x12345;}
  })).toBe(0x2345);
});

it('selects only valid 200-byte message blocks and offsets',()=>{
  const calls:string[]=[];
  const host={messageBlock:(index:number)=>{
    calls.push(`block:${index}`);return new Uint8Array(200).fill(index&255);
  }};
  const output=new Uint8Array(201);
  nativeCopyBattleMessageBlock(output,1,host);
  expect(calls).toEqual(['block:251']);
  expect(output[200]).toBe(0);
  calls.length=0;
  nativeCopyBattleMessageBlock(output,0x3b,host);
  nativeCopyStrategyMessageBlock(output,0x1a,host);
  expect(calls).toEqual([]);
  nativeCopyStrategyMessageBlock(output,1,host);
  expect(calls).toEqual(['block:651']);
});

it('preserves interpreter row and little-endian byte-pair reads',()=>{
  const record={bytes:new Uint8Array(0x50)};
  const view=new DataView(record.bytes.buffer);
  view.setInt32(4,1,true);
  view.setInt32(0x20,0x400030,true);
  view.setInt32(0x30,4,true);
  view.setInt32(0x38,77,true);
  view.setInt32(0x0c,0x400040,true);
  record.bytes[0x40]=0x34;record.bytes[0x41]=0x12;
  expect(nativeReadInterpreterWord(record,0)).toBe(0x1234);
  nativeUpdateInterpreterRow(record);
  expect(view.getInt32(8,true)).toBe(0);
  expect(view.getInt32(0x0c,true)).toBe(0x400030+77);
});

it('closes the handle before deleting the file',()=>{
  const calls:string[]=[];
  nativeCloseAndDeleteFile({handle:7},0x1234,{
    closeHandle:(handle)=>{calls.push(`close:${handle}`);return true;},
    deleteFile:(path)=>calls.push(`delete:${path.toString(16)}`)
  });
  expect(calls).toEqual(['close:7','delete:1234']);
});
