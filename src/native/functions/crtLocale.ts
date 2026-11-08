import {defineNativeFunction} from '../registry';

export interface NativeCrtLocaleState {
  mode:number;
}

export interface NativeCrtLocaleHost {
  probeWideCase():number;
  probeAnsiCase():number;
  lcmapAnsi(
    lcid:number,flags:number,input:Uint8Array,length:number,
    output:Uint8Array|undefined,outputLength:number
  ):number;
  multiByteToWideChar(
    codePage:number,flags:number,input:Uint8Array,length:number,
    output:Uint16Array|undefined,outputLength:number
  ):number;
  lcmapWide(
    lcid:number,flags:number,input:Uint16Array,length:number,
    output:Uint16Array|undefined,outputLength:number
  ):number;
  wideCharToMultiByte(
    codePage:number,flags:number,input:Uint16Array,length:number,
    output:Uint8Array|undefined,outputLength:number
  ):number;
  allocateWide(length:number):Uint16Array|undefined;
  allocateAnsi(length:number):Uint8Array|undefined;
  free(buffer:Uint16Array|Uint8Array|undefined):void;
  defaultCodePage:number;
}

/** Original 0x4848C0 bounded NUL length. */
export const nativeCrtBoundedLength4848c0=defineNativeFunction(
  {
    address:'0x004848C0',name:'FUN_004848c0',
    evidence:'docs/native-main/pseudocode/004848c0.c'
  },
  (input:Uint8Array,countValue:number):number=>{
    const count=countValue|0;
    let index=0;
    while(index<count&&(input[index]??0)!==0)index++;
    return index<count?index:count;
  }
);

/**
 * Original 0x484690 CRT LCMapString wrapper.
 *
 * The first call probes wide then ANSI locale support and caches mode 1/2.
 * Unicode mode performs bounded-length, MultiByteToWideChar, LCMapStringW,
 * optional second LCMapStringW and WideCharToMultiByte calls with the original
 * cleanup order.
 */
export const nativeCrtLcmapString484690=defineNativeFunction(
  {
    address:'0x00484690',name:'FUN_00484690',
    evidence:
      'docs/native-main/pseudocode/00484690.c; Windows locale and code-page ' +
      'operations remain host sinks'
  },
  (
    state:NativeCrtLocaleState,lcid:number,flags:number,
    input:Uint8Array,inputLengthValue:number,
    output:Uint8Array,outputSize:number,codePageValue:number,
    strictFlags:number,host:NativeCrtLocaleHost
  ):number=>{
    if(state.mode===0){
      if(host.probeWideCase()!==0)state.mode=1;
      else if(host.probeAnsiCase()!==0)state.mode=2;
      else return 0;
    }
    const inputLength=inputLengthValue>0
      ?nativeCrtBoundedLength4848c0(input,inputLengthValue)
      :inputLengthValue;
    if(state.mode===2){
      return host.lcmapAnsi(
        lcid,flags,input,inputLength,output,outputSize
      );
    }
    if(state.mode!==1)return state.mode;

    const codePage=codePageValue===0?host.defaultCodePage:codePageValue;
    const wideLength=host.multiByteToWideChar(
      codePage,(strictFlags!==0?8:0)+1,input,inputLength,undefined,0
    );
    if(wideLength===0)return 0;
    const wide=host.allocateWide(wideLength);
    if(!wide)return 0;
    let mapped:Uint16Array|undefined;
    try{
      const converted=host.multiByteToWideChar(
        codePage,1,input,inputLength,wide,wideLength
      );
      if(converted===0)return 0;
      const mappedLength=host.lcmapWide(
        lcid,flags,wide,wideLength,undefined,0
      );
      if(mappedLength===0)return 0;
      let result=mappedLength;
      if((flags&0x400)===0){
        mapped=host.allocateWide(mappedLength);
        if(!mapped)return 0;
        if(host.lcmapWide(
          lcid,flags,wide,wideLength,mapped,mappedLength
        )===0)return 0;
        result=host.wideCharToMultiByte(
          codePage,0x220,mapped,mappedLength,outputSize===0?undefined:output,
          outputSize
        );
        if(result===0)return 0;
      }else{
        if(outputSize===0)return mappedLength;
        if(outputSize<mappedLength)return 0;
        if(host.lcmapWide(
          lcid,flags,wide,wideLength,
          outputSize===0?undefined:
            new Uint16Array(output.buffer,output.byteOffset,
              Math.trunc(output.length/2)),
          outputSize
        )===0)return 0;
      }
      return result;
    }finally{
      host.free(wide);
      host.free(mapped);
    }
  }
);

export interface NativeCrtStringTypeHost extends NativeCrtGetStringTypeHost {
  singleByteType(value:number):number;
  requiresDoubleByte(value:number):boolean;
}

export interface NativeCrtGetStringTypeHost extends NativeCrtLocaleHost {
  getStringTypeA(
    locale:number,type:number,input:Uint8Array,length:number,
    output:Uint16Array
  ):number;
  getStringTypeW(
    type:number,input:Uint16Array,length:number,output:Uint16Array
  ):number;
  defaultLocale:number;
}

/** Original 0x4848F0 character-map type wrapper for one byte pair. */
export const nativeCrtStringType4848f0=defineNativeFunction(
  {
    address:'0x004848F0',name:'FUN_004848f0',
    evidence:
      'docs/native-main/pseudocode/004848f0.c; call chain 0x4848F0 -> ' +
      '0x484990; Windows locale operations remain host sinks'
  },
  (
    state:NativeCrtLocaleState,value:number,flags:number,
    host:NativeCrtStringTypeHost
  ):number=>{
    const character=value>>>0;
    if(character<=0xff){
      return host.singleByteType(character)&flags&0xffff;
    }
    const length=host.requiresDoubleByte(character)?2:1;
    const input=length===2
      ?Uint8Array.of(
        (character>>>8)&0xff,
        character&0xff
      )
      :Uint8Array.of(character&0xff);
    const output=new Uint16Array(1);
    if(nativeCrtGetStringType484990(
      state,1,input,length,output,0,0,1,host
    )===0)return 0;
    return output[0]&0xffff&flags;
  }
);

/**
 * Original 0x484990 GetStringTypeW/A wrapper.
 *
 * DAT_004BD020 is independent from the LCMapString capability cache, so this
 * function receives its own state object. Unicode mode performs the native
 * size query, zero-filled allocation, second conversion, GetStringTypeW call
 * and null-tolerant free sequence. ANSI mode substitutes DAT_004BCCC0 when
 * the caller passes locale zero.
 */
export const nativeCrtGetStringType484990=defineNativeFunction(
  {
    address:'0x00484990',name:'FUN_00484990',
    evidence:
      'docs/native-main/pseudocode/00484990.c; GetStringTypeW/A, ' +
      'MultiByteToWideChar, allocation and free remain host sinks'
  },
  (
    state:NativeCrtLocaleState,type:number,input:Uint8Array,
    inputLengthValue:number,output:Uint16Array,codePageValue:number,
    localeValue:number,strictFlags:number,host:NativeCrtGetStringTypeHost
  ):number=>{
    const inputLength=inputLengthValue|0;
    if(state.mode===0){
      if(host.probeWideCase()!==0)state.mode=1;
      else if(host.probeAnsiCase()!==0)state.mode=2;
      else return 0;
    }
    if(state.mode===2){
      return host.getStringTypeA(
        localeValue===0?host.defaultLocale:localeValue,
        type,input,inputLength,output
      );
    }

    let result=state.mode;
    if(state.mode===1){
      result=0;
      const codePage=codePageValue===0
        ?host.defaultCodePage
        :codePageValue;
      const wideLength=host.multiByteToWideChar(
        codePage,(strictFlags!==0?8:0)+1,input,inputLength,undefined,0
      );
      let wide:Uint16Array|undefined;
      if(wideLength!==0){
        wide=host.allocateWide(wideLength);
        if(wide){
          const converted=host.multiByteToWideChar(
            codePage,1,input,inputLength,wide,wideLength
          );
          if(converted!==0){
            result=host.getStringTypeW(
              type,wide,converted,output
            );
            host.free(wide);
            return result;
          }
        }
      }
      host.free(wide);
    }
    return result;
  }
);
