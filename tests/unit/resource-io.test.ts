import {expect,it} from 'vitest';
import {
  NATIVE_FIXED_BLOCK_SIZES,nativeAllocateFixedBlocks417966,
  nativeCopyIndexedBuffer41004d,nativeFillFixedBlocks417980,
  nativeHandleFileSize4193a5,nativeInitializeResourceState410910,
  nativeInitializeResourceThunks4109b0,nativePathFileSize419330,
  nativeReadInterpreterWord418c00,nativeReadResourceFile419102,
  nativeReadResourceFileWrapper419167,nativeResetResourceState41023c,
  nativeSeekAndWriteResourceFile41929a,nativeSeekResourceFile4191af,
  nativeSeekResourceFileWrapper41921f,nativeWriteResourceFile41923c,
  nativeWriteResourceFileWrapper41927d
} from '../../src/native/functions/resourceIo';
import type {NativeBlobArrayState}
  from '../../src/native/functions/textInterpreter';

it('copies indexed buffers and initializes the two resource states',()=>{
  const output=new Uint8Array(4);
  nativeCopyIndexedBuffer41004d(
    {buffers:[Uint8Array.of(1,2,3)]},0,output,3
  );
  expect([...output]).toEqual([1,2,3,0]);
  const first={bytes:new Uint8Array(0x18).fill(0x7f)};
  expect(nativeResetResourceState41023c(first)).toBe(1);
  const view=new DataView(first.bytes.buffer);
  expect([
    view.getUint32(4,true),view.getUint32(8,true),
    view.getUint16(0x10,true),view.getUint32(0x14,true),
    first.bytes[0],first.bytes[0x0c]
  ]).toEqual([0,0,0xffff,0xffffffff,0x7f,0x7f]);
  const second={bytes:new Uint8Array(0x14)};
  expect(nativeInitializeResourceState410910(second)).toBe(second);
  const secondView=new DataView(second.bytes.buffer);
  expect([
    secondView.getUint32(0,true),secondView.getUint32(4,true),
    secondView.getUint32(8,true),secondView.getUint16(0x0c,true),
    secondView.getUint32(0x10,true)
  ]).toEqual([0xffffffff,0xffffffff,0,0xffff,0xffffffff]);
});

it('runs the 0x4109B0 thunks in native order',()=>{
  const calls:string[]=[];
  nativeInitializeResourceThunks4109b0({
    call:(address,...args)=>{
      calls.push(`${address}:${args.join(':')}`);return 0;
    },
    appendCallback:(callback:number)=>{
      calls.push(callback.toString(16));return true;
    }
  });
  expect(calls).toEqual([
    '418a30:4796304','4109e0'
  ]);
});

it('uses the captured 0x4865F0 sizes for the eight fixed blocks',()=>{
  expect(NATIVE_FIXED_BLOCK_SIZES).toEqual([4,4,8,12,4,4,4,0]);
  const state:NativeBlobArrayState={count:0,slots:[]};
  const sizes:number[]=[];
  let next=1;
  expect(nativeAllocateFixedBlocks417966(state,{
    allocate:(size)=>{
      sizes.push(size);return {handle:next++,bytes:new Uint8Array(size)};
    },
    free:()=>{}
  })).toBe(1);
  expect(sizes).toEqual([32,4,4,8,12,4,4,4,1]);
  expect(nativeFillFixedBlocks417980(state,{
    allocate:()=>({handle:0,bytes:new Uint8Array(0)}),
    free:()=>{}
  })).toBe(1);
  expect([...state.slots[0]!.bytes]).toEqual([0xff,0xff,0xff,0xff]);
  expect([...state.slots[7]!.bytes]).toEqual([0]);
});

it('reads interpreter word zero through 0x418C00',()=>{
  const record={bytes:new Uint8Array(0x50),base:0x00400000};
  record.bytes.set([0x34,0x12],0x40);
  new DataView(record.bytes.buffer).setUint32(0x0c,0x00400040,true);
  expect(nativeReadInterpreterWord418c00(record)).toBe(0x1234);
});

function fileHost(events:string[]){
  return {
    readFile:(_handle:number,_destination:Uint8Array,_count:number)=>{
      events.push('read');return {success:false,bytesRead:0};
    },
    writeFile:(_handle:number,_source:Uint8Array,_count:number)=>{
      events.push('write');return {success:false,bytesWritten:0};
    },
    setFilePointer:(handle:number,distance:number,method:number)=>
      events.push(`seek:${handle}:${distance}:${method}`),
    getFileSize:(handle:number)=>{
      events.push(`size:${handle}`);return 0xffffffff;
    },
    findFirstFile:(path:Uint8Array)=>{
      events.push(`find:${[...path].join('.')}`);
      return {handle:9,sizeLow:0x1234,sizeHigh:0};
    },
    findClose:(handle:number)=>events.push(`close:${handle}`)
  };
}

it('retries 0x419102 six times after the first read failure',()=>{
  const events:string[]=[];
  let calls=0;
  expect(nativeReadResourceFile419102(
    {handle:1},new Uint8Array(4),4,{
      ...fileHost(events),
      readFile:()=>{
        events.push('read');calls++;
        return calls<6
          ?{success:false,bytesRead:0}
          :{success:true,bytesRead:3};
      }
    }
  )).toBe(3);
  expect(calls).toBe(6);
  calls=0;events.length=0;
  expect(nativeReadResourceFile419102(
    {handle:1},new Uint8Array(4),4,{
      ...fileHost(events),
      readFile:()=>{
        events.push('read');calls++;
        return {success:false,bytesRead:0};
      }
    }
  )).toBe(0);
  expect(calls).toBe(7);
});

it('preserves file seek, write wrappers and failure-to-zero behavior',()=>{
  const events:string[]=[];
  const host=fileHost(events);
  nativeSeekResourceFile4191af({handle:2},11,9,host);
  nativeSeekResourceFileWrapper41921f({handle:2},12,1,host);
  expect(nativeWriteResourceFile41923c(
    {handle:2},Uint8Array.of(1),1,host
  )).toBe(0);
  nativeWriteResourceFileWrapper41927d(
    {handle:2},Uint8Array.of(1),1,host
  );
  nativeSeekAndWriteResourceFile41929a(
    {handle:2},13,Uint8Array.of(1),1,host
  );
  nativeReadResourceFileWrapper419167(
    {handle:0},new Uint8Array(1),1,host
  );
  expect(events).toEqual([
    'seek:2:11:0','seek:2:12:1','write','write',
    'seek:2:13:0','write'
  ]);
});

it('queries path and handle sizes with native invalid-value handling',()=>{
  const events:string[]=[];
  const host=fileHost(events);
  expect(nativePathFileSize419330(
    Uint8Array.from([65,0]),host
  )).toBe(0x1234);
  expect(events).toEqual(['find:65.0','close:9']);
  events.length=0;
  expect(nativeHandleFileSize4193a5({handle:3},host)).toBe(0);
  expect(events).toEqual(['size:3']);
  expect(nativeHandleFileSize4193a5({handle:0},host)).toBe(0);
});
