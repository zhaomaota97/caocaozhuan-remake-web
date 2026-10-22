import {expect,it} from 'vitest';
import {
  nativeDestroyItemDescriptor,nativeDestroyItemDescriptorBase,
  nativeInitializeItemDescriptor,nativeInitializeItemDescriptorBase,
  nativeParseItemDescriptor
} from '../../src/native/functions/itemRecordLifecycle';

it('parses 0x40DCCE two words and two 16-byte tables',()=>{
  const source=new Uint8Array(40);
  source.set([0x34,0x12,0x78,0x56],3);
  source.set(Array.from({length:16},(_,index)=>index+1),7);
  source.set(Array.from({length:16},(_,index)=>index+0x21),23);
  const output={bytes:new Uint8Array(0x40)};
  output.bytes.fill(0xaa);
  expect(nativeParseItemDescriptor(output,source,3)).toBe(39);
  expect(new DataView(output.bytes.buffer).getUint32(0,true)).toBe(0x1234);
  expect(new DataView(output.bytes.buffer).getUint32(4,true)).toBe(0x5678);
  expect([...output.bytes.slice(8,0x18)]).toEqual(
    Array.from({length:16},(_,index)=>index+1)
  );
  expect([...output.bytes.slice(0x18,0x28)]).toEqual(
    Array.from({length:16},(_,index)=>index+0x21)
  );
});

it('preserves item descriptor constructor/destructor order and vtables',()=>{
  const record={bytes:new Uint8Array(0x50)};
  const calls:string[]=[];
  const host={
    initializeBase:()=>calls.push('base'),
    initializeImage:(value:{bytes:Uint8Array})=>
      calls.push(`image:${value.bytes.byteOffset}`),
    destroyImage:(value:{bytes:Uint8Array})=>
      calls.push(`destroy-image:${value.bytes.byteOffset}`),
    destroyBase:()=>calls.push('destroy-base')
  };
  nativeInitializeItemDescriptor(record,host);
  expect(calls).toEqual(['base','image:44']);
  expect(new DataView(record.bytes.buffer).getUint32(0,true)).toBe(0x486458);
  calls.length=0;
  nativeDestroyItemDescriptor(record,host);
  expect(calls).toEqual(['destroy-image:44','destroy-base']);
  calls.length=0;
  nativeInitializeItemDescriptorBase(record,host);
  nativeDestroyItemDescriptorBase(record,host);
  expect(calls).toEqual(['base','destroy-base']);
  expect(new DataView(record.bytes.buffer).getUint32(0,true)).toBe(0x486480);
});
