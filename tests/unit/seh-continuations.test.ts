import {describe,expect,it} from 'vitest';
import {
  NATIVE_UNWIND_COUNT,nativeFunctions,nativeUnwindContinuation
} from './seh-test-imports';

describe('native SEH continuations',()=>{
  it('registers all 168 unwind entries with their direct cleanup target',()=>{
    expect(NATIVE_UNWIND_COUNT).toBe(168);
    const unwind=nativeFunctions().filter(record=>
      record.name.startsWith('Unwind@')
    );
    expect(unwind).toHaveLength(168);
    expect(unwind.every(record=>record.status==='ported')).toBe(true);
  });

  it('resolves captured EBP-relative cleanup arguments',()=>{
    expect(nativeUnwindContinuation('0x00485d56')).toBeTypeOf('function');
    const calls:string[]=[];
    nativeUnwindContinuation('0x00485d56')!({
      frameAddress:offset=>{
        calls.push(`frame-address:${offset}`);
        return 0;
      },
      readFrameDword:offset=>{
        calls.push(`frame-dword:${offset}`);
        return 0x00420000;
      },
      call:(target,...args)=>calls.push(`${target}:${args.join(',')}`)
    });
    expect(calls).toEqual([
      'frame-dword:-64','0x00463c83:4325376'
    ]);

    calls.length=0;
    nativeUnwindContinuation('0x00484ef3')!({
      frameAddress:offset=>{
        calls.push(`frame-address:${offset}`);
        return 0x00430000;
      },
      readFrameDword:()=>0,
      call:(target,...args)=>calls.push(`${target}:${args.join(',')}`)
    });
    expect(calls).toEqual([
      'frame-address:-272','0x004032d0:4390912'
    ]);
  });
});
