import {describe,expect,it} from 'vitest';
import '../../src/native/registerAll';
import {
  NATIVE_CRT_UNSUPPORTED_COUNT,nativeCrtUnsupportedFunction
} from '../../src/native/functions/crtUnsupported';
import {nativeFunctions} from '../../src/native/registry';

describe('native CRT unsupported boundaries',()=>{
  it('accounts for all remaining startup and SEH internals',()=>{
    expect(NATIVE_CRT_UNSUPPORTED_COUNT).toBe(0);
    const entries=nativeFunctions().filter(record=>
      record.status==='unsupported'
    );
    expect(entries).toHaveLength(0);
  });

  it('leaves no executable CRT boundary without a native registration',()=>{
    expect(nativeCrtUnsupportedFunction('0x004817e0')).toBeUndefined();
  });
});
