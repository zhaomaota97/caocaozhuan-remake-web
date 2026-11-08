import {describe,expect,it} from 'vitest';
import {
  NATIVE_APPLICATION_ERROR_TITLE,nativeOpenNamedFile41fb86,
  nativePlayMediaOverlayWrapper41f88f,nativeReadFixedHeader402805,
  nativeRunThreadStartup402574,nativeShowExecutionError419529
} from '../../src/native/functions/applicationWrappers';
import {
  NATIVE_FILE_OPEN_ERROR_FORMAT,type NativeFormattedMessageTail
} from '../../src/native/functions/nativeMessages';

describe('native application wrappers',()=>{
  it('reads the 0x41FB86 0x100-byte header after open',()=>{
    const state={bytes:new Uint8Array(0x110)};
    const events:string[]=[];
    expect(nativeOpenNamedFile41fb86(state,'name',{
      open:()=>1,
      read:(_record,offset,size,destination)=>{
        events.push(`read:${offset}:${size}:${destination.length}`);
        return size;
      },
      pathBytes:path=>new TextEncoder().encode(String(path)),
      call:()=>0
    })).toBe(true);
    expect(events).toEqual(['read:16:256:256']);

    events.length=0;
    expect(nativeOpenNamedFile41fb86(state,'bad',{
      open:()=>0,
      read:()=>0,
      pathBytes:path=>new TextEncoder().encode(String(path)),
      call:(address,...args)=>{
        const tail=args[0] as NativeFormattedMessageTail;
        expect(tail.format).toEqual(NATIVE_FILE_OPEN_ERROR_FORMAT);
        expect(new TextDecoder().decode(tail.args[0] as Uint8Array)).toBe('bad');
        events.push(`${address}:${args.at(-1)}`);
        return 0;
      }
    })).toBe(false);
    expect(events).toEqual(['42f699:0']);
  });

  it('forwards the complete 0x41F88F media argument list',()=>{
    const calls:unknown[][]=[];
    expect(nativePlayMediaOverlayWrapper41f88f(
      3,4,5,6,{call:(address,...args)=>{
        calls.push([address,...args]);
        return 9;
      }}
    )).toBe(9);
    expect(calls).toEqual([[
      '41f4bd',0x00497a78,0x004b6a68,3,4,5,6,1,0
    ]]);
  });

  it('divides the 0x402805 header dword only after a full read',()=>{
    const state={bytes:new Uint8Array(0x24),stream:'stream'};
    new DataView(state.bytes.buffer).setUint32(0x20,500,true);
    expect(nativeReadFixedHeader402805(state,{
      read:(_stream,_offset,size)=>(size===0x14?0x14:0)
    })).toBe(true);
    expect(new DataView(state.bytes.buffer).getUint32(0x20,true)).toBe(10);
    expect(nativeReadFixedHeader402805(state,{read:()=>0})).toBe(false);
  });

  it('preserves 0x402574 cleanup branches and exit code',()=>{
    const events:string[]=[];
    let run=1;
    const host={
      run:()=>run,
      call:(address:string)=>events.push(address),
      exitThread:(code:number):never=>{
        events.push(`exit:${code}`);
        throw {code};
      }
    };
    expect(()=>nativeRunThreadStartup402574({exitCode:7},host))
      .toThrow();
    run=0;
    expect(()=>nativeRunThreadStartup402574({exitCode:8},host))
      .toThrow();
    expect(events).toEqual([
      '4036a0','exit:7','4025ae','exit:8'
    ]);
  });

  it('uses the captured 0x419529 title and flags',()=>{
    const events:string[]=[];
    nativeShowExecutionError419529('error',{
      showError:(message,title,flags)=>
        events.push(`${message}:${title}:${flags}`),
      call:address=>events.push(address)
    });
    expect(events).toEqual([
      `error:${NATIVE_APPLICATION_ERROR_TITLE}:8240`,'474ba7'
    ]);
  });
});
