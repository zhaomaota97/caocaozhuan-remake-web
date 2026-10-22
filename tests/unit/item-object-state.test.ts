import {expect,it} from 'vitest';
import {
  nativeCancelItemDialog,nativeDestroyItemControl,
  nativeDispatchItemObjectCallback,nativeDrawItemBackground,
  nativeDrawItemFrame,nativeDrawItemFrameExtra,
  nativeInitializeItemControl,nativeInitializeItemDialogState,
  nativeInitializeItemListControl,nativeInitializeItemObjectBase,
  nativeInitializeItemObjectWithControl
} from '../../src/native/functions/itemObjectState';

function dword(bytes:Uint8Array,offset:number):number{
  return new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
    .getUint32(offset,true);
}

it('constructs 0x40E3A0/410/3E0 item objects without duplicating layout',()=>{
  const base={bytes:new Uint8Array(0x20)};
  nativeInitializeItemObjectBase(base);
  expect([0,4,8].map(offset=>dword(base.bytes,offset)))
    .toEqual([0x486590,0,1]);

  const object={bytes:new Uint8Array(0x50)};
  const global={count:0};
  nativeInitializeItemObjectWithControl(object,global);
  expect(dword(object.bytes,0)).toBe(0x4865b8);
  expect(dword(object.bytes,0xc)).toBe(0x4865e0);
  expect([0x18,0x1c,0x20].map(offset=>dword(object.bytes,offset)))
    .toEqual([0,0,0]);
  expect(global.count).toBe(1);

  const control={bytes:new Uint8Array(0x20)};
  nativeInitializeItemControl(control,global);
  expect(dword(control.bytes,0)).toBe(0x4865e0);
  expect(global.count).toBe(2);
  const list={bytes:new Uint8Array(0x20)};
  nativeInitializeItemListControl(list,global);
  expect(dword(list.bytes,0)).toBe(0x486580);
  expect(global.count).toBe(3);
});

it('destroys embedded item control through 0x40E1F0',()=>{
  const record={bytes:new Uint8Array(0x20)};
  new DataView(record.bytes.buffer).setUint32(8,0x1234,true);
  const calls:string[]=[];
  nativeDestroyItemControl(record,{count:1,registry:{head:undefined}},{
    setVtable:()=>calls.push('vtable'),
    releaseExtra:()=>{},
    destroyExtension:()=>{},
    remove:(_registry:unknown,window:number)=>calls.push(`remove:${window}`),
    setWindowProc:(window:number,procedure:number)=>
      calls.push(`proc:${window}:${procedure}`),
    releaseRegistry:()=>calls.push('registry')
  } as any);
  expect(calls).toEqual(['remove:0','proc:0:4660','registry']);
  expect(dword(record.bytes,4)).toBe(0);
  expect(dword(record.bytes,8)).toBe(0);
});

it('initializes 0x40EAB7 dialog fields and ten-byte tail',()=>{
  const record={bytes:new Uint8Array(0x60)};
  record.bytes.fill(0xaa);
  nativeInitializeItemDialogState(record);
  expect([4,8,0xc,0x14,0x20,0x34,0x38,0x3c].map(offset=>dword(record.bytes,offset)))
    .toEqual([0,0,0,0,0,0,0,0]);
  expect(dword(record.bytes,0x10)).toBe(0x9f);
  expect(dword(record.bytes,0x18)).toBe(0x3d8);
  expect(dword(record.bytes,0x1c)).toBe(8);
  expect([record.bytes[0x24],record.bytes[0x25]]).toEqual([0x12,0]);
  expect([...record.bytes.slice(0x40,0x4a)]).toEqual(Array(10).fill(0));
});

it('preserves 0x40E2C0/2F0 callback and cancel side effects',()=>{
  const record={bytes:new Uint8Array(0x10)};
  new DataView(record.bytes.buffer).setUint32(4,0x55,true);
  const calls:string[]=[];
  const host={
    invokeCallback:(offset:number,...values:unknown[])=>
      calls.push(`callback:${offset}:${values.join(',')}`),
    endDialog:(window:number,result:number)=>
      calls.push(`end:${window}:${result}`)
  };
  nativeDispatchItemObjectCallback(record,1,2,3,host);
  nativeCancelItemDialog(record,host);
  expect(calls).toEqual(['callback:4:1,2,3','end:85:255']);
});

it('forwards 0x40E310/340/370 through one system drawing host',()=>{
  const calls:string[]=[];
  const host={
    systemColor:(index:number)=>{calls.push(`color:${index}`);return index;},
    drawBackground:(_context:unknown,_window:unknown,color:number,mode:number)=>
      calls.push(`background:${color}:${mode}`),
    drawFrame:(_context:unknown,_window:unknown,background:number,foreground:number,mode:number)=>
      calls.push(`frame:${background}:${foreground}:${mode}`),
    drawFrameExtra:(_context:unknown,_window:unknown,background:number,foreground:number,mode:number)=>
      calls.push(`extra:${background}:${foreground}:${mode}`),
    drawPanel:()=>{}
  };
  nativeDrawItemBackground('dc','window',host);
  nativeDrawItemFrame('dc','window',host);
  nativeDrawItemFrameExtra('dc','window',host);
  expect(calls).toEqual([
    'color:15','background:15:1',
    'color:8','color:15','frame:15:8:1',
    'color:8','color:15','extra:15:8:1'
  ]);
});
