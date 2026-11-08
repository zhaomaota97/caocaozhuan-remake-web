import {describe,expect,it} from 'vitest';
import {
  nativeInitializeMenuLayout42f890,nativeSelectMenu42e4b9
} from '../../src/native/functions/menuLayout';

describe('native menu layout 0x42F890',()=>{
  it('measures entries, clamps selection and copies twelve caption bytes',()=>{
    const entries=[
      Uint8Array.of(0x41,0x42,0),
      Uint8Array.of(...new Array(11).fill(0x43),0),
      Uint8Array.of(0)
    ];
    const state={
      bytes:new Uint8Array(0x134),
      entries:[] as Uint8Array[],
      arrayPointer:null as unknown
    };
    const calls:unknown[][]=[];
    nativeInitializeMenuLayout42f890(
      state,entries,Uint8Array.of(1,2,3,4,5,6,7,8,9,10,11,12),
      5,2,{
        call:(address:string,...args:unknown[])=>{
          calls.push([address,...args]);return 0;
        }
      }
    );
    expect(state.bytes[0]).toBe(2);
    expect(state.bytes[1]).toBe(8);
    expect(Array.from(state.bytes.subarray(0x128,0x134)))
      .toEqual([1,2,3,4,5,6,7,8,9,10,11,12]);
    expect(calls[0]?.slice(0,4)).toEqual([
      '481440',expect.any(Uint8Array),0x18,0x0c
    ]);
    expect(state.entries).toBe(entries);
  });

  it('uses the eight-column minimum and full count fallback',()=>{
    const state={
      bytes:new Uint8Array(0x134).fill(0xaa),
      entries:[] as Uint8Array[],
      arrayPointer:null as unknown
    };
    nativeInitializeMenuLayout42f890(
      state,[Uint8Array.of(0x41,0),Uint8Array.of(0x42,0x43,0)],
      undefined,2,9,{call:()=>0}
    );
    expect(state.bytes[0]).toBe(2);
    expect(state.bytes[1]).toBe(8);
    expect(state.bytes.subarray(0x128,0x134).every(value=>value===0))
      .toBe(true);
  });

  it('selects a normal menu row and preserves the final call order',()=>{
    const calls:string[]=[];
    let actionReads=0;
    const result=nativeSelectMenu42e4b9(
      0,0,[Uint8Array.of(0x41,0),Uint8Array.of(0x42,0),Uint8Array.of(0x43,0)],
      4,0,undefined,5,undefined,{
        call:(address:string)=>{
          calls.push(address);
          if(address==='481440')return 0;
          if(address==='425c0d')return actionReads++===0?1:0;
          if(address==='4741df')return 1;
          if(address==='47fa40')return 0x4000;
          return 0;
        }
      }
    );
    expect(result).toBe(1);
    expect(calls[0]).toBe('42c557');
    expect(calls).toContain('4735bb');
    expect(calls).toContain('47e251');
    expect(calls).toContain('42f810');
    expect(calls).toContain('4740e5');
    expect(calls.slice(-4)).toEqual([
      '42c600','473623','42b510','42fa20'
    ]);
  });

  it('returns -1 for the native no-scroll cancel branch',()=>{
    const result=nativeSelectMenu42e4b9(
      0x20,0x40,[Uint8Array.of(0x41,0)],2,0,
      undefined,8,undefined,{
        call:(address:string)=>{
          if(address==='425c0d')return 1;
          if(address==='4741df')return 0xff;
          if(address==='474237')return 0;
          return 0;
        }
      }
    );
    expect(result).toBe(-1);
  });

  it('uses the scroll-strip path and preserves the persistent index',()=>{
    const calls:string[]=[];
    const persistent=Uint8Array.of(1);
    const entries=Array.from(
      {length:5},(_,index)=>Uint8Array.of(0x41+index,0)
    );
    const result=nativeSelectMenu42e4b9(
      0x20,0x40,entries,2,0xa0,
      undefined,8,persistent,{
        call:(address:string)=>{
          calls.push(address);
          if(address==='425c0d')return 2;
          if(address==='47fc5a')return 1;
          return 0;
        }
      }
    );
    expect(result).toBe(-1);
    expect(persistent[0]).toBe(1);
    expect(calls.filter(address=>address==='47fc5a')).toHaveLength(2);
    expect(calls).toContain('473a5b');
    expect(calls).toContain('4736ec');
  });
});
