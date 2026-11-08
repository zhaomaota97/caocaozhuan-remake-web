import {expect,it} from 'vitest';
import {
  nativeHideBattleWindow44a3f6,nativeRunThunks449a90,
  nativeWaitForWorkerThread44c36b
} from '../../src/native/functions/miscStateOps';

it('waits and pumps until 0x44C36B thread completion',()=>{
  const state={bytes:new Uint8Array(4)};
  new DataView(state.bytes.buffer).setInt32(0,5,true);
  let checks=0,pumps=0;
  nativeWaitForWorkerThread44c36b(state,{
    getExitCodeThread:()=>++checks<3?0x103:0,
    terminateThread:()=>{},
    pumpMessage:()=>{},
    exitThread:()=>{},
    pumpOne:()=>{pumps++;}
  });
  expect(checks).toBe(3);
  expect(pumps).toBe(2);
});

it('sets 0x44A3F6 hidden battle-window state',()=>{
  const state={bytes:new Uint8Array(0x19)};
  state.bytes[0x18]=9;
  const calls:string[]=[];
  nativeHideBattleWindow44a3f6(state,'window',{
    showWindow:(window,command)=>
      calls.push(`${String(window)}:${command}`)
  });
  expect(new DataView(state.bytes.buffer).getUint32(0x14,true)).toBe(1);
  expect(state.bytes[0x18]).toBe(0);
  expect(calls).toEqual(['window:0']);
});

it('runs the 0x449A90 thunk order',()=>{
  const calls:string[]=[];
  nativeRunThunks449a90({
    call:(address:string)=>{calls.push(address);return 0;},
    appendCallback:(callback:number)=>{
      calls.push(callback.toString(16));return true;
    }
  });
  expect(calls).toEqual(['44f8a0','449ac0']);
});
