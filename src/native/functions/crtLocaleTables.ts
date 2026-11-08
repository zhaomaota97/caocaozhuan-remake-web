import {defineNativeFunction} from '../registry';
import {
  nativeCrtGetStringType484990,
  nativeCrtLcmapString484690,
  type NativeCrtGetStringTypeHost,
  type NativeCrtLocaleState
} from './crtLocale';
import {
  nativeMapCodePage483730,nativeResetLocaleTables483790,
  nativeSelectCodePage4836e0
} from './crtSupportLeaves';

export interface NativeCrtCodePageInfo {
  maxCharSize:number;
  /** Raw CPINFO.LeadByte[12] pairs, including the terminating pair. */
  leadBytes:Uint8Array;
}

export interface NativeCrtCharacterTableHost
  extends NativeCrtGetStringTypeHost {
  getCPInfo(codePage:number):NativeCrtCodePageInfo|undefined;
}

export interface NativeCrtCharacterTableState {
  /** DAT_004BCDE8, including the unused byte at index zero. */
  attributes:Uint8Array;
  /** Native WORD character-type array consumed by 0x482F90 and 0x4837D0. */
  c1:Uint16Array;
  /** DAT_004BCEF0, the 256-byte upper/lower conversion table. */
  caseMap:Uint8Array;
  fields:{
    cff0:number;
    d884:number;
    cff4:number;
    cff8:number;
    cffc:number;
    d000:number;
  };
}

function requireCharacterTableState(
  state:NativeCrtCharacterTableState
):void{
  if(
    state.attributes.length<0x101
    ||state.c1.length<0x100
    ||state.caseMap.length<0x100
  ){
    throw new RangeError('Native character-table state is truncated');
  }
}

/**
 * Original 0x4837D0 code-page character-table construction.
 *
 * GetCPInfo selects the locale ctype path. Lead-byte ranges become spaces in
 * the conversion input, then GetStringTypeA and lower/upper LCMapString calls
 * produce the native ctype bits and case map. A failed GetCPInfo falls back to
 * ASCII A-Z/a-z rules without clearing the existing attribute bytes.
 */
export const nativeBuildCharacterTables4837d0=defineNativeFunction(
  {
    address:'0x004837D0',
    name:'FUN_004837d0',
    evidence:
      'docs/native-main/pseudocode/004837d0.c; original disassembly ' +
      'Ekd5.exe:0x004837d0; calls 0x484990 and 0x484690'
  },
  (
    state:NativeCrtCharacterTableState,
    getStringTypeState:NativeCrtLocaleState,
    lcmapState:NativeCrtLocaleState,
    host:NativeCrtCharacterTableHost
  ):void=>{
    requireCharacterTableState(state);
    const codePage=state.fields.cff0>>>0;
    const locale=state.fields.cff4>>>0;
    const info=host.getCPInfo(codePage);
    if(info){
      if(info.leadBytes.length<12){
        throw new RangeError('Native CPINFO lead-byte table is truncated');
      }
      const characters=new Uint8Array(0x100);
      for(let value=0;value<0x100;value++)characters[value]=value;
      characters[0]=0x20;

      let first=info.leadBytes[0]!;
      let cursor=1;
      while(first!==0){
        const last=info.leadBytes[cursor]!;
        if(first<=last){
          characters.fill(0x20,first,last+1);
        }
        first=info.leadBytes[cursor+1]!;
        cursor+=2;
      }

      nativeCrtGetStringType484990(
        getStringTypeState,1,characters,0x100,state.c1,
        codePage,locale,0,host
      );
      const lower=new Uint8Array(0x100);
      const upper=new Uint8Array(0x100);
      nativeCrtLcmapString484690(
        lcmapState,locale,0x100,characters,0x100,lower,
        lower.length,codePage,0,host
      );
      nativeCrtLcmapString484690(
        lcmapState,locale,0x200,characters,0x100,upper,
        upper.length,codePage,0,host
      );
      for(let value=0;value<0x100;value++){
        const type=state.c1[value]!;
        if((type&1)===0){
          if((type&2)===0){
            state.caseMap[value]=0;
          }else{
            state.attributes[value+1]!|=0x20;
            state.caseMap[value]=upper[value]!;
          }
        }else{
          state.attributes[value+1]!|=0x10;
          state.caseMap[value]=lower[value]!;
        }
      }
      return;
    }

    for(let value=0;value<0x100;value++){
      if((value<0x41||0x5a<value)&&(value<0x61||0x7a<value)){
        state.caseMap[value]=0;
      }else if(value<0x61){
        state.attributes[value+1]!|=0x10;
        state.caseMap[value]=(value+0x20)&0xff;
      }else{
        state.attributes[value+1]!|=0x20;
        state.caseMap[value]=(value-0x20)&0xff;
      }
    }
  }
);

interface NativeCrtCodePageEntry {
  codePage:number;
  fields:readonly [number,number,number];
  /** Four eight-byte pair arrays at Ekd5.exe:0x48F3E8. */
  groups:readonly [
    Uint8Array,Uint8Array,Uint8Array,Uint8Array
  ];
}

/**
 * Captured bytes at Ekd5.exe:0x0048F3D8..0x0048F4C8. Each record is 0x30
 * bytes: code page, three native fields, then four eight-byte pair sets.
 */
const NATIVE_CODE_PAGE_TABLE:readonly NativeCrtCodePageEntry[]=[
  {
    codePage:0x3a4,fields:[0x82798260,0x21,0],
    groups:[
      Uint8Array.of(0xa6,0xdf,0,0,0,0,0,0),
      Uint8Array.of(0xa1,0xa5,0,0,0,0,0,0),
      Uint8Array.of(0x81,0x9f,0xe0,0xfc,0,0,0,0),
      Uint8Array.of(0x40,0x7e,0x80,0xfc,0,0,0,0)
    ]
  },
  {
    codePage:0x3a8,fields:[0xa3daa3c1,0x20,0],
    groups:[
      Uint8Array.of(0,0,0,0,0,0,0,0),
      Uint8Array.of(0,0,0,0,0,0,0,0),
      Uint8Array.of(0x81,0xfe,0,0,0,0,0,0),
      Uint8Array.of(0x40,0xfe,0,0,0,0,0,0)
    ]
  },
  {
    codePage:0x3b5,fields:[0xa3daa3c1,0x20,0],
    groups:[
      Uint8Array.of(0,0,0,0,0,0,0,0),
      Uint8Array.of(0,0,0,0,0,0,0,0),
      Uint8Array.of(0x81,0xfe,0,0,0,0,0,0),
      Uint8Array.of(0x41,0xfe,0,0,0,0,0,0)
    ]
  },
  {
    codePage:0x3b6,fields:[0xa2e4a2cf,0xa2e5001a,0x5ba2e8],
    groups:[
      Uint8Array.of(0,0,0,0,0,0,0,0),
      Uint8Array.of(0,0,0,0,0,0,0,0),
      Uint8Array.of(0x81,0xfe,0,0,0,0,0,0),
      Uint8Array.of(0x40,0x7e,0xa1,0xfe,0,0,0,0)
    ]
  },
  {
    codePage:0x551,fields:[0xda5eda51,0xda5f0020,0x32da6a],
    groups:[
      Uint8Array.of(0,0,0,0,0,0,0,0),
      Uint8Array.of(0,0,0,0,0,0,0,0),
      Uint8Array.of(0x81,0xd3,0xd8,0xde,0xe0,0xf9,0,0),
      Uint8Array.of(0x31,0x7e,0x81,0xfe,0,0,0,0)
    ]
  }
];

const NATIVE_CODE_PAGE_MASKS=Uint8Array.of(1,2,4,8);

export interface NativeCrtCodePageHost extends NativeCrtCharacterTableHost {
  oemCodePage():number;
  ansiCodePage():number;
}

function clearNativeAttributes(state:NativeCrtCharacterTableState):void{
  state.attributes.fill(0,0,0x101);
}

function resetNativeTables(
  state:NativeCrtCharacterTableState
):void{
  const resetState={
    bytes:state.attributes,
    fields:{...state.fields}
  };
  nativeResetLocaleTables483790(resetState);
  state.fields=resetState.fields;
}

function applyNativePairs(
  attributes:Uint8Array,pairs:Uint8Array,mask:number
):void{
  for(let index=0;index+1<pairs.length;index+=2){
    const first=pairs[index]!;
    const last=pairs[index+1]!;
    if(first===0||last===0)break;
    if(first>last)continue;
    for(let value=first;value<=last;value++){
      attributes[value+1]!|=mask;
    }
  }
}

function buildNativeCharacterTables(
  state:NativeCrtCharacterTableState,
  getStringTypeState:NativeCrtLocaleState,
  lcmapState:NativeCrtLocaleState,
  host:NativeCrtCodePageHost
):void{
  nativeBuildCharacterTables4837d0(
    state,getStringTypeState,lcmapState,host
  );
}

/**
 * Original 0x4834D0 code-page selection and ctype-table construction.
 *
 * Code-page selection runs first. A matching built-in code page uses the five
 * captured records and masks at Ekd5.exe:0x48F3D0; otherwise GetCPInfo drives
 * the generic SBCS/MBCS setup. Every successful path then calls 0x4837D0.
 */
export const nativeSetCodePage4834d0=defineNativeFunction(
  {
    address:'0x004834D0',
    name:'FUN_004834d0',
    evidence:
      'docs/native-main/pseudocode/004834d0.c; original disassembly ' +
      'Ekd5.exe:0x004834d0; static bytes 0x0048F3D0..0x0048F4C8'
  },
  (
    requestedCodePage:number,
    selectState:{explicit:number;current:number},
    state:NativeCrtCharacterTableState,
    getStringTypeState:NativeCrtLocaleState,
    lcmapState:NativeCrtLocaleState,
    host:NativeCrtCodePageHost
  ):number=>{
    requireCharacterTableState(state);
    const codePage=nativeSelectCodePage4836e0(
      requestedCodePage,selectState,host
    )>>>0;
    if(codePage===state.fields.cff0)return 0;
    if(codePage===0){
      resetNativeTables(state);
      buildNativeCharacterTables(
        state,getStringTypeState,lcmapState,host
      );
      return 0;
    }

    const builtIn=NATIVE_CODE_PAGE_TABLE.find(
      entry=>entry.codePage===codePage
    );
    if(builtIn){
      clearNativeAttributes(state);
      for(let group=0;group<4;group++){
        applyNativePairs(
          state.attributes,builtIn.groups[group]!,
          NATIVE_CODE_PAGE_MASKS[group]!
        );
      }
      state.fields.d884=1;
      state.fields.cff0=codePage;
      state.fields.cff4=nativeMapCodePage483730(codePage)>>>0;
      state.fields.cff8=builtIn.fields[0]>>>0;
      state.fields.cffc=builtIn.fields[1]>>>0;
      state.fields.d000=builtIn.fields[2]>>>0;
      buildNativeCharacterTables(
        state,getStringTypeState,lcmapState,host
      );
      return 0;
    }

    const info=host.getCPInfo(codePage);
    if(!info){
      if(selectState.explicit===0)return 0xffffffff;
      resetNativeTables(state);
      buildNativeCharacterTables(
        state,getStringTypeState,lcmapState,host
      );
      return 0;
    }
    if(info.leadBytes.length<12){
      throw new RangeError('Native CPINFO lead-byte table is truncated');
    }

    clearNativeAttributes(state);
    state.fields.cff4=0;
    if(info.maxCharSize<2){
      state.fields.d884=0;
      state.fields.cff0=codePage;
    }else{
      state.fields.cff0=codePage;
      applyNativePairs(state.attributes,info.leadBytes,4);
      for(let value=1;value<0xff;value++){
        state.attributes[value+1]!|=8;
      }
      state.fields.cff4=nativeMapCodePage483730(codePage)>>>0;
      state.fields.d884=1;
    }
    state.fields.cff8=0;
    state.fields.cffc=0;
    state.fields.d000=0;
    buildNativeCharacterTables(
      state,getStringTypeState,lcmapState,host
    );
    return 0;
  }
);
