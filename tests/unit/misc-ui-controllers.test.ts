import {expect,it} from 'vitest';
import {
  nativeEquipmentControllerWindowProc,nativeFormatLevelBadge,
  nativeResumeWorkerThread,nativeSuspendWorkerThread
} from '../../src/native/functions/miscUiControllers';

it('maps 0x46CC75 level thresholds and colors in order',()=>{
  const cases=[
    [0,'--',0x100001e],[8,'\u00d7',0x1000075],[9,'\u25b3',0x100003d],
    [10,'\u25cb',0x100005b],[11,'\u25ce',0x1000026],
    [12,'\u2605',0x1000024]
  ] as const;
  for(const [value,text,color] of cases){
    expect(nativeFormatLevelBadge({
      invokeSlot54:()=>value
    },1,2)).toEqual({text,color});
  }
});

it('forwards 0x46CF36 when a controller is present',()=>{
  const extension={bytes:new Uint8Array(4)};
  new DataView(extension.bytes.buffer).setUint32(0,0x00488000,true);
  const controller={bytes:new Uint8Array(0x300),extension};
  const calls:string[]=[];
  const result=nativeEquipmentControllerWindowProc(
    {controller:controller as any},0x1111,0x123,7,8,{
      equipmentWindowProcHost:()=>({
        callBaseProcedure:()=>{
          calls.push('base');return 1;
        }
      })
    } as any
  );
  expect(result).toBe(1);
  expect(calls).toEqual(['base']);
});

it('clears 0x46CF36 controller state on close',()=>{
  const extension={bytes:new Uint8Array(4)};
  new DataView(extension.bytes.buffer).setUint32(0,0x00488000,true);
  const controller={bytes:new Uint8Array(0x300),extension};
  const global={controller:controller as any};
  expect(nativeEquipmentControllerWindowProc(
    global,0x1111,2,0,0,{
      equipmentWindowProcHost:()=>({
        callBaseProcedure:()=>1
      })
    } as any
  )).toBe(0);
  expect(global.controller).toBeUndefined();
  expect(new DataView(controller.bytes.buffer).getUint32(0,true)).toBe(0);
});

it('suspends and resumes 0x47C368/0x47C39A only on state transitions',()=>{
  const state={bytes:new Uint8Array(0x10)};
  const data=new DataView(state.bytes.buffer);
  data.setInt32(0,0x1234,true);
  data.setInt32(8,1,true);
  const calls:string[]=[];
  const host={
    suspendThread:(handle:number)=>calls.push(`suspend:${handle}`),
    resumeThread:(handle:number)=>calls.push(`resume:${handle}`)
  };
  nativeSuspendWorkerThread(state,host);
  nativeSuspendWorkerThread(state,host);
  expect(calls).toEqual(['suspend:4660']);
  nativeResumeWorkerThread(state,host);
  nativeResumeWorkerThread(state,host);
  expect(calls).toEqual(['suspend:4660','resume:4660']);
  expect(data.getInt32(8,true)).toBe(1);
});
