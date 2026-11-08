import {describe,expect,it} from 'vitest';
import {
  nativeCrtBoundedLength4848c0,nativeCrtGetStringType484990,
  nativeCrtLcmapString484690,nativeCrtStringType4848f0
} from '../../src/native/functions/crtLocale';

describe('native CRT locale adapters',()=>{
  it('preserves bounded NUL length semantics',()=>{
    expect(nativeCrtBoundedLength4848c0(
      Uint8Array.of(65,66,0,67),4
    )).toBe(2);
    expect(nativeCrtBoundedLength4848c0(
      Uint8Array.of(65,66,67,68),3
    )).toBe(3);
  });

  it('runs the Unicode locale path with the native two-pass order',()=>{
    const calls:string[]=[];
    const wide=new Uint16Array(1);
    const mapped=new Uint16Array(1);
    const output=new Uint8Array(4);
    const host={
      probeWideCase:()=>1,probeAnsiCase:()=>0,
      lcmapAnsi:()=>0,
      multiByteToWideChar:(
        _cp:number,_flags:number,input:Uint8Array,length:number,
        result:Uint16Array|undefined,total:number
      )=>{
        calls.push(`mb:${length}:${total}`);
        if(result)result[0]=0x4e00;
        return 1;
      },
      lcmapWide:(
        _lcid:number,_flags:number,_input:Uint16Array,length:number,
        result:Uint16Array|undefined,total:number
      ):number=>{
        calls.push(`wide-map:${length}:${total}`);
        if(result)result[0]=0x4e01;
        return 1;
      },
      wideCharToMultiByte:(
        _cp:number,_flags:number,_input:Uint16Array,length:number,
        result:Uint8Array|undefined,total:number
      ):number=>{
        calls.push(`wc:${length}:${total}`);
        if(result)result.set([0x41,0x42]);
        return 2;
      },
      allocateWide:(length:number)=>{
        calls.push(`alloc-wide:${length}`);
        return length===1?wide:mapped;
      },
      allocateAnsi:()=>output,
      free:(buffer:Uint16Array|Uint8Array)=>
        calls.push(`free:${buffer.length}`),
      defaultCodePage:936
    };
    const state={mode:0};
    expect(nativeCrtLcmapString484690(
      state,0x804,0x100,Uint8Array.of(0x81,0x40,0),2,
      output,4,936,0,host
    )).toBe(2);
    expect(state.mode).toBe(1);
    expect(calls).toEqual([
      'mb:2:0','alloc-wide:1','mb:2:1','wide-map:1:0',
      'alloc-wide:1','wide-map:1:1','wc:1:4','free:1','free:1'
    ]);
  });

  it('uses ANSI mode after a failed wide probe and maps character flags',()=>{
    const output=new Uint8Array(3);
    const state={mode:0};
    expect(nativeCrtLcmapString484690(
      state,0,0x100,Uint8Array.of(65,0),1,output,3,0,0,{
        probeWideCase:()=>0,probeAnsiCase:()=>1,
        lcmapAnsi:(_lcid,_flags,_input,_length,result)=>{
          result?.set([65,0]);
          return 1;
        },
        multiByteToWideChar:()=>0,lcmapWide:()=>0,
        wideCharToMultiByte:()=>0,allocateWide:()=>undefined,
        allocateAnsi:()=>output,free:()=>{},defaultCodePage:936
      }
    )).toBe(1);
    expect(state.mode).toBe(2);
    const stringTypeHost={
      probeWideCase:()=>0,probeAnsiCase:()=>1,
      lcmapAnsi:()=>0,multiByteToWideChar:()=>0,
      lcmapWide:()=>0,wideCharToMultiByte:()=>0,
      allocateWide:()=>undefined,allocateAnsi:()=>undefined,
      free:()=>{},defaultCodePage:936,defaultLocale:0x804,
      getStringTypeW:()=>0,
      singleByteType:()=>0x21,
      requiresDoubleByte:()=>false,
      getStringTypeA:()=>0x11
    };
    expect(nativeCrtStringType4848f0(
      {mode:0},65,0x21,stringTypeHost
    )).toBe(0x21);
    expect(nativeCrtStringType4848f0(
      {mode:2},0x8140,0x21,{
      ...stringTypeHost,
      singleByteType:()=>0x21,
      requiresDoubleByte:()=>true,
      getStringTypeA:(
        _locale:number,_type:number,_input:Uint8Array,_length:number,
        output:Uint16Array
      ):number=>{
        output[0]=0x11;
        return 1;
      }
    })).toBe(0x01);
  });

  it('runs the GetStringType Unicode conversion and cleanup order',()=>{
    const calls:string[]=[];
    const wide=new Uint16Array(2);
    const output=new Uint16Array(2);
    const state={mode:0};
    const result=nativeCrtGetStringType484990(
      state,1,Uint8Array.of(0x81,0x40),2,output,0,0,1,{
        probeWideCase:()=>1,
        probeAnsiCase:()=>0,
        lcmapAnsi:()=>0,
        multiByteToWideChar:(
          codePage:number,flags:number,_input:Uint8Array,length:number,
          destination:Uint16Array|undefined,total:number
        ):number=>{
          calls.push(`mb:${codePage}:${flags}:${length}:${total}`);
          if(destination)destination[0]=0x9f98;
          return 1;
        },
        lcmapWide:()=>0,
        wideCharToMultiByte:()=>0,
        allocateWide:(length:number)=>{
          calls.push(`alloc:${length}`);
          return wide;
        },
        allocateAnsi:()=>undefined,
        free:(buffer)=>{
          calls.push(`free:${buffer?.length??'null'}`);
        },
        defaultCodePage:936,
        defaultLocale:0x804,
        getStringTypeA:()=>0,
        getStringTypeW:(
          type:number,input:Uint16Array,length:number,destination:Uint16Array
        ):number=>{
          calls.push(`gsw:${type}:${input[0]}:${length}`);
          destination[0]=0x11;
          return 1;
        }
      }
    );
    expect(result).toBe(1);
    expect(state.mode).toBe(1);
    expect(output[0]).toBe(0x11);
    expect(calls).toEqual([
      'mb:936:9:2:0','alloc:1','mb:936:1:2:1',
      'gsw:1:40856:1','free:2'
    ]);
  });

  it('uses the default locale in the GetStringType ANSI path',()=>{
    const calls:string[]=[];
    const output=new Uint16Array(2);
    const state={mode:0};
    expect(nativeCrtGetStringType484990(
      state,1,Uint8Array.of(65,66),2,output,0,0,0,{
        probeWideCase:()=>0,
        probeAnsiCase:()=>1,
        lcmapAnsi:()=>0,
        multiByteToWideChar:()=>0,
        lcmapWide:()=>0,
        wideCharToMultiByte:()=>0,
        allocateWide:()=>undefined,
        allocateAnsi:()=>undefined,
        free:()=>{},
        defaultCodePage:936,
        defaultLocale:0x804,
        getStringTypeA:(
          locale:number,type:number,input:Uint8Array,length:number,
          destination:Uint16Array
        ):number=>{
          calls.push(`gsa:${locale}:${type}:${input[0]}:${length}`);
          destination[0]=0x21;
          return 1;
        },
        getStringTypeW:()=>0
      }
    )).toBe(1);
    expect(state.mode).toBe(2);
    expect(output[0]).toBe(0x21);
    expect(calls).toEqual(['gsa:2052:1:65:2']);
  });

  it('returns zero when both GetStringType capability probes fail',()=>{
    const state={mode:0};
    expect(nativeCrtGetStringType484990(
      state,1,Uint8Array.of(65),1,new Uint16Array(1),936,0,0,{
        probeWideCase:()=>0,
        probeAnsiCase:()=>0,
        lcmapAnsi:()=>0,
        multiByteToWideChar:()=>0,
        lcmapWide:()=>0,
        wideCharToMultiByte:()=>0,
        allocateWide:()=>undefined,
        allocateAnsi:()=>undefined,
        free:()=>{},
        defaultCodePage:936,
        defaultLocale:0,
        getStringTypeA:()=>0,
        getStringTypeW:()=>0
      }
    )).toBe(0);
    expect(state.mode).toBe(0);
  });

  it('frees the null wide pointer when conversion allocation fails',()=>{
    const calls:string[]=[];
    const state={mode:1};
    expect(nativeCrtGetStringType484990(
      state,1,Uint8Array.of(65),1,new Uint16Array(1),936,0,0,{
        probeWideCase:()=>1,
        probeAnsiCase:()=>0,
        lcmapAnsi:()=>0,
        multiByteToWideChar:()=>1,
        lcmapWide:()=>0,
        wideCharToMultiByte:()=>0,
        allocateWide:()=>undefined,
        allocateAnsi:()=>undefined,
        free:(buffer)=>calls.push(`free:${buffer?.length??'null'}`),
        defaultCodePage:936,
        defaultLocale:0,
        getStringTypeA:()=>0,
        getStringTypeW:()=>1
      }
    )).toBe(0);
    expect(calls).toEqual(['free:null']);
  });
});
