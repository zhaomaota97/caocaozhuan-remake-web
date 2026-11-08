import {describe,expect,it} from 'vitest';
import {nativeEexTerminateScriptHandler} from '../../src/native/script/handlers';

describe('native EEX opcode 13 termination',()=>{
  it('writes common word +2 and refreshes only runtime mode two',()=>{
    const common={bytes:new Uint8Array(0x20)};
    new DataView(common.bytes.buffer).setUint16(2,0x1234,true);
    common.bytes[7]=0x5a;
    let refreshes=0;
    const runtimeTwo={bytes:Uint8Array.of(2)};
    expect(nativeEexTerminateScriptHandler(
      common,runtimeTwo,()=>{refreshes++;}
    )).toBe(7);
    expect(new DataView(common.bytes.buffer).getUint16(2,true)).toBe(0);
    expect(common.bytes[7]).toBe(0x5a);
    expect(refreshes).toBe(1);

    nativeEexTerminateScriptHandler(
      common,{bytes:Uint8Array.of(3)},()=>{refreshes++;}
    );
    expect(refreshes).toBe(1);
  });
});
