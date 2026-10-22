import {defineNativeFunction} from '../registry';

export interface NativeE5ContainerHost {
  load(name:string):Uint8Array|undefined;
}

export interface NativeE5Container {
  bytes:Uint8Array;
  dictionary:Uint8Array;
}

export interface NativeE5ReadState {
  source:Uint8Array;
  cursor:number;
  byte:number;
  bitsLeft:number;
}

function readBigEndianU32(bytes:Uint8Array,offset:number):number{
  if(offset<0||offset+4>bytes.length){
    throw new RangeError('Native E5 header is truncated');
  }
  return (
    bytes[offset]!*0x1000000
    +bytes[offset+1]!*0x10000
    +bytes[offset+2]!*0x100
    +bytes[offset+3]!
  )>>>0;
}

function emptyReadState():NativeE5ReadState{
  return{source:new Uint8Array(0),cursor:0,byte:0,bitsLeft:0};
}

/** Original 0x41FB35 container initialization through its file-read sink. */
export const nativeOpenE5Container=defineNativeFunction(
  {
    address:'0x0041FB35',
    name:'FUN_0041fb35',
    evidence:'docs/native-main/pseudocode/0041fb35.c'
  },
  (
    record:NativeE5Container,name:string,host:NativeE5ContainerHost
  ):boolean=>{
    const bytes=host.load(name);
    if(!bytes)return false;
    record.bytes=bytes;
    record.dictionary=bytes.slice(0x10,0x110);
    return true;
  }
);

/**
 * Original 0x41F9B0 buffered byte source.
 *
 * The native function fills a 1024-byte file buffer through 0x419167. The
 * browser port supplies the complete container, so this sink reads directly
 * from that byte source while retaining the same bit-buffer state.
 */
export const nativeReadE5Byte=defineNativeFunction(
  {
    address:'0x0041F9B0',
    name:'FUN_0041f9b0',
    evidence:'docs/native-main/pseudocode/0041f9b0.c'
  },
  (state:NativeE5ReadState):number=>{
    if(state.cursor>=state.source.length)return 0xffffffff;
    return state.source[state.cursor++]!;
  }
);

/** Original 0x41FA24 MSB-first bit reader. */
export const nativeReadE5Bits=defineNativeFunction(
  {
    address:'0x0041FA24',
    name:'FUN_0041fa24',
    evidence:'docs/native-main/pseudocode/0041fa24.c'
  },
  (state:NativeE5ReadState,count:number):number=>{
    let value=0;
    while(count!==0){
      if(state.bitsLeft===0){
        const next=nativeReadE5Byte(state);
        if(next===0xffffffff)return -1;
        state.byte=next;
        state.bitsLeft=8;
      }
      state.bitsLeft--;
      value=(state.byte&0x80)!==0?value*2+1:value*2;
      state.byte=state.byte<<1;
      count--;
    }
    return value;
  }
);

/** Original 0x41FABA prefix/width integer reader. */
export const nativeReadE5Integer=defineNativeFunction(
  {
    address:'0x0041FABA',
    name:'FUN_0041faba',
    evidence:'docs/native-main/pseudocode/0041faba.c'
  },
  (state:NativeE5ReadState):number=>{
    let prefix=0,width=0;
    do{
      const bit=nativeReadE5Bits(state,1);
      if(bit===-1)return -1;
      prefix=prefix*2+bit;
      width++;
    }while((prefix&1)!==0);
    const suffix=nativeReadE5Bits(state,width);
    return suffix===-1?-1:prefix+suffix;
  }
);

/** Original 0x41FBD7 dictionary/back-reference expansion. */
export const nativeDecompressE5Resource=defineNativeFunction(
  {
    address:'0x0041FBD7',
    name:'FUN_0041fbd7',
    evidence:'docs/native-main/pseudocode/0041fbd7.c'
  },
  (
    state:NativeE5ReadState,dictionary:Uint8Array,outputSize:number
  ):Uint8Array=>{
    if(dictionary.length!==0x100){
      throw new RangeError('Native E5 dictionary must contain 256 bytes');
    }
    if(outputSize<0)throw new RangeError('Native E5 output size is negative');
    const output:number[]=[];
    while(output.length!==outputSize){
      const token=nativeReadE5Integer(state);
      if(token<0)throw new RangeError('Native E5 compressed stream ended');
      if(token<0x100){
        output.push(dictionary[token]!);
        continue;
      }
      const distance=token-0x100;
      const lengthCode=nativeReadE5Integer(state);
      if(lengthCode<0)throw new RangeError('Native E5 length stream ended');
      const length=lengthCode+3;
      if(distance<=0||distance>output.length){
        throw new RangeError(`Invalid native E5 distance ${distance}`);
      }
      for(let index=0;index<length;index++){
        output.push(output[output.length-distance]!);
        if(output.length>outputSize){
          throw new RangeError('Native E5 output exceeds declared size');
        }
      }
    }
    return Uint8Array.from(output);
  }
);

/** Original 0x41FC89 indexed resource read and decompression. */
export const nativeReadE5Resource=defineNativeFunction(
  {
    address:'0x0041FC89',
    name:'FUN_0041fc89',
    evidence:'docs/native-main/pseudocode/0041fc89.c'
  },
  (
    record:NativeE5Container,index:number,
    state:NativeE5ReadState=emptyReadState()
  ):{outputSize:number;output?:Uint8Array}=>{
    if(index<0)throw new RangeError('Native E5 index is negative');
    const header=0x110+index*0xc;
    const compressed=readBigEndianU32(record.bytes,header);
    const outputSize=readBigEndianU32(record.bytes,header+4);
    const offset=readBigEndianU32(record.bytes,header+8);
    let output:Uint8Array|undefined;
    if(compressed===outputSize){
      if(offset+compressed>record.bytes.length){
        throw new RangeError('Native E5 resource span is truncated');
      }
      output=record.bytes.slice(offset,offset+compressed);
    }else{
      if(offset>=record.bytes.length){
        throw new RangeError('Native E5 resource offset is outside the file');
      }
      state.source=record.bytes;
      state.cursor=offset;
      state.byte=0;
      state.bitsLeft=0;
      output=nativeDecompressE5Resource(
        state,record.dictionary,outputSize
      );
    }
    return{outputSize,output};
  }
);
