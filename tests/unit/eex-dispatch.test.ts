import {describe,expect,it} from 'vitest';
import {
  nativeDispatchEexHandler4109ef
} from '../../src/native/script/eexDispatch';

function interpreter(opcode:number){
  const bytes=new Uint8Array(0x20);
  new DataView(bytes.buffer).setUint16(0,opcode,true);
  return {bytes,base:0};
}

describe('native EEX handler dispatch',()=>{
  it('preserves opcode zero, one and default return constants',()=>{
    const host={dispatch:()=>99};
    expect(nativeDispatchEexHandler4109ef(interpreter(0),host)).toBe(3);
    expect(nativeDispatchEexHandler4109ef(interpreter(1),host)).toBe(4);
    expect(nativeDispatchEexHandler4109ef(interpreter(0x6c),host)).toBe(5);
  });

  it('passes the interpreter only to handlers that consume it',()=>{
    const calls:Array<[string,unknown]>=[];
    const host={
      dispatch:(target:string,record:unknown)=>{
        calls.push([target,record]);
        return target==='0x00411fdc'?7:8;
      }
    };
    const first=interpreter(2);
    expect(nativeDispatchEexHandler4109ef(first,host)).toBe(7);
    expect(calls[0]).toEqual(['0x00411fdc',first]);
    const second=interpreter(3);
    expect(nativeDispatchEexHandler4109ef(second,host)).toBe(8);
    expect(calls[1]).toEqual(['0x004112df',undefined]);
  });

  it('retains the final 0x6B handler target',()=>{
    const calls:string[]=[];
    expect(nativeDispatchEexHandler4109ef(interpreter(0x6b),{
      dispatch:(target,record)=>{
        calls.push(`${target}:${record===undefined?'none':'record'}`);
        return 12;
      }
    })).toBe(12);
    expect(calls).toEqual(['0x0041405b:record']);
  });
});
