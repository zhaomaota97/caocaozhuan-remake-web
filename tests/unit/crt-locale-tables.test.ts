import {describe,expect,it} from 'vitest';
import '../../src/native/registerAll';
import {
  nativeBuildCharacterTables4837d0,
  nativeSetCodePage4834d0,
  type NativeCrtCharacterTableHost,
  type NativeCrtCharacterTableState,
  type NativeCrtCodePageHost
} from '../../src/native/functions/crtLocaleTables';

class CharacterTableHost implements NativeCrtCharacterTableHost {
  readonly events:string[]=[];
  readonly defaultCodePage=932;
  readonly defaultLocale=0x411;
  codePageInfo:{
    maxCharSize:number;
    leadBytes:Uint8Array;
  }|undefined={
      maxCharSize:2,
      leadBytes:Uint8Array.from([
        0x81,0x9f,0xe0,0xfc,0,0,0,0,0,0,0,0
      ])
    };

  probeWideCase():number{
    this.events.push('probe-w');
    return 0;
  }
  oemCodePage():number{
    this.events.push('oem');
    return 0x999;
  }
  ansiCodePage():number{
    this.events.push('ansi');
    return 1252;
  }
  probeAnsiCase():number{
    this.events.push('probe-a');
    return 1;
  }
  getCPInfo(_codePage:number){
    this.events.push('cpinfo');
    return this.codePageInfo;
  }
  getStringTypeA(
    _locale:number,_type:number,_input:Uint8Array,_length:number,
    output:Uint16Array
  ):number{
    this.events.push('gsta');
    output[0x41]=1;
    output[0x61]=2;
    return 1;
  }
  getStringTypeW(
    _type:number,_input:Uint16Array,_length:number,_output:Uint16Array
  ):number{
    throw new Error('unexpected wide GetStringTypeW');
  }
  lcmapAnsi(
    _locale:number,flags:number,input:Uint8Array,length:number,
    output:Uint8Array,outputLength:number
  ):number{
    this.events.push(`lcmap:${flags.toString(16)}`);
    if(input[0x81]!==0x20)throw new Error('lead-byte range was not blanked');
    const count=Math.min(length,outputLength,output.length);
    for(let index=0;index<count;index++){
      const value=input[index]!;
      output[index]=(flags&0x100)!==0
        ?value>=0x41&&value<=0x5a?value+0x20:value
        :value>=0x61&&value<=0x7a?value-0x20:value;
    }
    return count;
  }
  lcmapWide(
    _locale:number,_flags:number,_input:Uint16Array,_length:number,
    _output:Uint16Array|undefined,_outputLength:number
  ):number{
    throw new Error('unexpected wide LCMapStringW');
  }
  multiByteToWideChar(
    _codePage:number,_flags:number,_input:Uint8Array,_length:number,
    _output:Uint16Array|undefined,_outputLength:number
  ):number{
    throw new Error('unexpected MultiByteToWideChar');
  }
  wideCharToMultiByte(
    _codePage:number,_flags:number,_input:Uint16Array,_length:number,
    _output:Uint8Array|undefined,_outputLength:number
  ):number{
    throw new Error('unexpected WideCharToMultiByte');
  }
  allocateWide(_length:number):Uint16Array|undefined{
    throw new Error('unexpected wide allocation');
  }
  allocateAnsi(_length:number):Uint8Array|undefined{
    throw new Error('unexpected ANSI allocation');
  }
  free(_buffer:Uint16Array|Uint8Array|undefined):void{
    throw new Error('unexpected locale free');
  }
  singleByteType(_value:number):number{
    return 0;
  }
  requiresDoubleByte(_value:number):boolean{
    return false;
  }
}

function tableState():NativeCrtCharacterTableState{
  return {
    attributes:new Uint8Array(0x101),
    c1:new Uint16Array(0x100),
    caseMap:new Uint8Array(0x100),
    fields:{
      cff0:932,
      d884:1,
      cff4:0x411,
      cff8:0,
      cffc:0,
      d000:0
    }
  };
}

describe('native CRT character tables 0x4837D0',()=>{
  it('queries ctype first, then lower and upper character maps',()=>{
    const host=new CharacterTableHost();
    const state=tableState();
    nativeBuildCharacterTables4837d0(
      state,{mode:0},{mode:0},host
    );

    expect(state.attributes[0x42]).toBe(0x10);
    expect(state.attributes[0x62]).toBe(0x20);
    expect(state.caseMap[0x41]).toBe(0x61);
    expect(state.caseMap[0x61]).toBe(0x41);
    expect(state.caseMap[0x31]).toBe(0);
    expect(host.events).toEqual([
      'cpinfo','probe-w','probe-a','gsta',
      'probe-w','probe-a','lcmap:100',
      'lcmap:200'
    ]);
  });

  it('ORs ASCII ctype bits onto existing attributes on CPINFO failure',()=>{
    const host=new CharacterTableHost();
    host.codePageInfo=undefined;
    const state=tableState();
    state.attributes[0x42]=0x40;

    nativeBuildCharacterTables4837d0(
      state,{mode:0},{mode:0},host
    );

    expect(state.attributes[0x42]).toBe(0x50);
    expect(state.attributes[0x62]).toBe(0x20);
    expect(state.attributes[0x31]).toBe(0);
    expect(state.caseMap[0x41]).toBe(0x61);
    expect(state.caseMap[0x61]).toBe(0x41);
    expect(state.caseMap[0x31]).toBe(0);
    expect(host.events).toEqual(['cpinfo']);
  });
});

describe('native CRT code-page switch 0x4834D0',()=>{
  it('applies the captured built-in ranges and native table fields',()=>{
    const host=new CharacterTableHost();
    host.codePageInfo={
      maxCharSize:2,
      leadBytes:Uint8Array.from([
        0x81,0x9f,0xe0,0xfc,0,0,0,0,0,0,0,0
      ])
    };
    const state=tableState();
    state.fields.cff0=0;
    const select={explicit:0,current:0};

    expect(nativeSetCodePage4834d0(
      0x3a4,select,state,{mode:0},{mode:0},
      host as NativeCrtCodePageHost
    )).toBe(0);
    expect(state.fields).toEqual({
      cff0:0x3a4,
      d884:1,
      cff4:0x411,
      cff8:0x82798260,
      cffc:0x21,
      d000:0
    });
    expect(state.attributes[0xa7]).toBe(9);
    expect(state.attributes[0xa2]).toBe(10);
    expect(state.attributes[0x82]).toBe(12);
    expect(state.attributes[0x42]).toBe(0x18);
    expect(host.events).toEqual([
      'cpinfo','probe-w','probe-a','gsta',
      'probe-w','probe-a','lcmap:100','lcmap:200'
    ]);
  });

  it('returns immediately when the selected code page is current',()=>{
    const host=new CharacterTableHost();
    const state=tableState();
    state.fields.cff0=0x3a4;
    expect(nativeSetCodePage4834d0(
      0x3a4,{explicit:0,current:0},state,{mode:0},{mode:0},
      host as NativeCrtCodePageHost
    )).toBe(0);
    expect(host.events).toEqual([]);
  });

  it('preserves the unsupported-code-page return without fallback',()=>{
    const host=new CharacterTableHost();
    host.codePageInfo=undefined;
    const state=tableState();
    state.fields.cff0=0;
    expect(nativeSetCodePage4834d0(
      0x999,{explicit:0,current:0},state,{mode:0},{mode:0},
      host as NativeCrtCodePageHost
    )).toBe(0xffffffff);
    expect(host.events).toEqual(['cpinfo']);
  });

  it('sets generic MBCS bits before rebuilding through 0x4837D0',()=>{
    const host=new CharacterTableHost();
    host.codePageInfo={
      maxCharSize:2,
      leadBytes:Uint8Array.from([
        0x81,0x9f,0xe0,0xfc,0,0,0,0,0,0,0,0
      ])
    };
    const state=tableState();
    state.fields.cff0=0;

    expect(nativeSetCodePage4834d0(
      0x999,{explicit:0,current:0},state,{mode:0},{mode:0},
      host as NativeCrtCodePageHost
    )).toBe(0);
    expect(state.fields).toMatchObject({
      cff0:0x999,d884:1,cff4:0,cff8:0,cffc:0,d000:0
    });
    expect(state.attributes[0x82]).toBe(0x0c);
    expect(state.attributes[0xfe]).toBe(8);
  });

  it('resets and rebuilds when an explicit OEM code page is unavailable',()=>{
    const host=new CharacterTableHost();
    host.codePageInfo=undefined;
    const state=tableState();
    state.fields.cff0=0x3a4;
    state.attributes.fill(0x7f);
    const select={explicit:0,current:0};

    expect(nativeSetCodePage4834d0(
      -2,select,state,{mode:0},{mode:0},
      host as NativeCrtCodePageHost
    )).toBe(0);
    expect(select.explicit).toBe(1);
    expect(host.events).toEqual(['oem','cpinfo','cpinfo']);
    expect(state.fields).toEqual({
      cff0:0,d884:0,cff4:0,cff8:0,cffc:0,d000:0
    });
    expect(state.attributes[0x42]).toBe(0x10);
    expect(state.attributes[0x62]).toBe(0x20);
  });
});
