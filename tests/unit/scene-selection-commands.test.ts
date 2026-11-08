import {describe,expect,it} from 'vitest';
import {
  nativeLookupUnitName406760,
  nativeSelectSceneWithMask418238,
  nativeSelectSceneWithParameter4181dd
} from '../../src/native/functions/sceneSelectionCommands';

function record(size:number){
  return {bytes:new Uint8Array(size)};
}

describe('native scene selection commands',()=>{
  it('preserves 0x4181DD common-word, slot and queue ordering',()=>{
    const events:string[]=[];
    const common=record(0x10);
    const scene=record(0x20);
    new DataView(common.bytes.buffer).setUint16(0,0x1234,true);
    nativeSelectSceneWithParameter4181dd(common,scene,0x55667788,{
      queue:record(0x40),
      queueHost:queueHost(events),
      resetHost:{call:(address:string)=>events.push(`reset:${address}`)} as never,
      copyObjectSlot:(_object,index,bytes)=>{
        events.push(`slot:${index}:${[...bytes].join(',')}`);
      }
    });
    expect(events[0]).toBe('slot:1:136,119,102,85');
    expect(events.some(event=>event.startsWith('reset:'))).toBe(true);
    expect(new DataView(common.bytes.buffer).getUint16(0,true)).toBe(0x1234);
  });

  it('preserves the 0x418238 read-modify-read mask sequence',()=>{
    const events:string[]=[];
    const common=record(0x10);
    new DataView(common.bytes.buffer).setUint16(0,0x1234,true);
    nativeSelectSceneWithMask418238(common,0x20,{
      queue:record(0x40),
      queueHost:queueHost(events),
      resetHost:{call:(address:string)=>events.push(`reset:${address}`)} as never,
      copyObjectSlot:()=>{}
    });
    expect(new DataView(common.bytes.buffer).getUint16(0,true)).toBe(0x1214);
    expect(events).toContain('reset:418e30');
  });

  it('bounds and strides 0x406760 unit-name records',()=>{
    const pointers:number[]=[];
    const unit=record(0x40);
    unit.bytes.set([...new TextEncoder().encode('A1B')],8);
    expect(nativeLookupUnitName406760(2,{
      record:(pointer)=>{
        pointers.push(pointer);
        return unit;
      }
    })).toBe(0x004a1b68+2*0x48+0x37);
    expect(pointers).toEqual([0x004a1b68+2*0x48]);
    expect(unit.bytes.subarray(0x37,0x3a)).toEqual(
      new TextEncoder().encode('AB\u0000')
    );
    expect(nativeLookupUnitName406760(0x200,{
      record:()=> {
        throw new Error('must not read');
      }
    })).toBe(0);
  });
});

function queueHost(events:string[]){
  return {
    currentWord:()=>{
      events.push('currentWord');
      return 1;
    },
    nextState:()=>{
      events.push('nextState');
      return 5;
    },
    entryCount:()=>{
      events.push('entryCount');
      return 0;
    },
    noAction:()=>0,
    clearInterpreter:()=>{}
  } as never;
}
