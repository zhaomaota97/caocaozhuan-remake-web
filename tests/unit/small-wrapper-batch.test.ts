import {expect,it} from 'vitest';
import {nativeInitializeRosterElement} from '../../src/native/functions/recordLeaves';
import {nativeDestroyViewportObjects} from '../../src/native/functions/arrayLifecycle';
import {
  nativeCurrentRosterRecord,nativeIdentityRecordPointer,
  nativeQueryCommonWord02
} from '../../src/native/functions/miscNativeFunctions';
import {
  nativeReadSurfaceWrapper4519e6
} from '../../src/native/functions/surfaceBlit';
import {nativeCameraStepFromRecord} from '../../src/native/functions/camera';

it('initializes the 0x42AA80 roster element tag',()=>{
  const record={bytes:new Uint8Array(5).fill(0xff)};
  nativeInitializeRosterElement(record);
  expect(new DataView(record.bytes.buffer).getUint16(0,true)).toBe(0x3000);
  expect(record.bytes[4]).toBe(0);
});

it('destroys the 0x42FA20 twelve viewport objects in reverse order',()=>{
  const calls:string[]=[];
  nativeDestroyViewportObjects(0x1000,{
    destroyRecord:(address,callback)=>calls.push(`${address.toString(16)}:${callback.toString(16)}`),
    finishDestruction:()=>calls.push('finish')
  });
  expect(calls).toHaveLength(13);
  expect(calls[0]).toBe('1110:42b510');
  expect(calls.at(-2)).toBe('1008:42b510');
  expect(calls.at(-1)).toBe('finish');
});

it('preserves common and roster identity pointer wrappers',()=>{
  const common={bytes:Uint8Array.of(0,0,0x34,0x12)};
  expect(nativeQueryCommonWord02(common)).toBe(0x1234);
  expect(nativeIdentityRecordPointer(0x1003)).toBe(0x004a1b68+3*0x48);
  expect(nativeIdentityRecordPointer(0x2003)).toBe(0x004a1100);
  expect(nativeCurrentRosterRecord({value:0xffff}))
    .toBe(0x0049cf68+0x80*0x40);
  expect(nativeCurrentRosterRecord({value:2}))
    .toBe(0x0049cf68+2*0x40);
});

it('forwards the 0x4519E6 surface read arguments',()=>{
  const state={
    currentSurface:0,originX:[0],originY:[0],
    clipRects:[{x:0,y:0,right:3,bottom:3}],
    drawModes:[4],strides:[4]
  };
  const bytes=Uint8Array.from({length:16},(_,index)=>index);
  const destination=new Uint8Array(4);
  nativeReadSurfaceWrapper4519e6(
    state,1,1,2,2,destination,
    {surfaceBytes:()=>bytes,surfaceOffset:(_index,x,y)=>y*4+x}
  );
  expect([...destination]).toEqual([5,6,9,10]);
});

it('commits every 0x45573C camera step',()=>{
  const record={bytes:new Uint8Array(0x50)};
  const view=new DataView(record.bytes.buffer);
  view.setInt32(4,0,true);view.setInt32(8,0,true);
  view.setInt32(0x48,0x30*5,true);view.setInt32(0x4c,0x30*3,true);
  const commits:Array<{x:number;y:number}>=[];
  const steps=nativeCameraStepFromRecord(record,step=>commits.push(step));
  expect(steps.length).toBeGreaterThan(1);
  expect(steps.at(-1)).toEqual({x:5,y:3});
  expect(commits).toEqual(steps);
  expect(view.getInt32(4,true)).toBe(5*0x30);
  expect(view.getInt32(8,true)).toBe(3*0x30);
});
