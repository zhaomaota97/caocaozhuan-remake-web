import {defineNativeFunction} from '../registry';

export interface NativeItemDescriptorRecord {
  bytes:Uint8Array;
}

function require(
  record:NativeItemDescriptorRecord,offset:number,length:number
):void{
  if(offset<0||offset+length>record.bytes.length){
    throw new RangeError('Native item descriptor is truncated');
  }
}

function writeU32(
  record:NativeItemDescriptorRecord,offset:number,value:number
):void{
  require(record,offset,4);
  for(let index=0;index<4;index++)record.bytes[offset+index]=value>>>(index*8);
}

/**
 * Original 0x40DCCE 36-byte descriptor parser. Two little-endian words are
 * followed by two 16-byte tables; the consumed input cursor is returned.
 */
export const nativeParseItemDescriptor=defineNativeFunction(
  {
    address:'0x0040DCCE',
    name:'FUN_0040dcce',
    evidence:'docs/native-main/pseudocode/0040dcce.c'
  },
  (
    output:NativeItemDescriptorRecord,source:Uint8Array,offset=0
  ):number=>{
    if(offset+36>source.length){
      throw new RangeError('Native item descriptor input is truncated');
    }
    require(output,0,0x28);
    writeU32(output,0,source[offset]!|(source[offset+1]!<<8));
    writeU32(output,4,source[offset+2]!|(source[offset+3]!<<8));
    output.bytes.set(source.subarray(offset+4,offset+20),8);
    output.bytes.set(source.subarray(offset+20,offset+36),0x18);
    return offset+36;
  }
);

export interface NativeItemDescriptorLifecycleHost {
  initializeBase(record:NativeItemDescriptorRecord):void;
  initializeImage(record:NativeItemDescriptorRecord):void;
  destroyImage(record:NativeItemDescriptorRecord):void;
  destroyBase(record:NativeItemDescriptorRecord):void;
}

/** Original 0x40DF70 descriptor base constructor and vtable write. */
export const nativeInitializeItemDescriptorBase=defineNativeFunction(
  {
    address:'0x0040DF70',
    name:'FUN_0040df70',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040df70.c'
  },
  (
    record:NativeItemDescriptorRecord,
    host:NativeItemDescriptorLifecycleHost
  ):void=>{
    host.initializeBase(record);
    writeU32(record,0,0x00486480);
  }
);

/** Original 0x40DEC0 extended descriptor constructor. */
export const nativeInitializeItemDescriptor=defineNativeFunction(
  {
    address:'0x0040DEC0',
    name:'FUN_0040dec0',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040dec0.c'
  },
  (
    record:NativeItemDescriptorRecord,
    host:NativeItemDescriptorLifecycleHost
  ):void=>{
    nativeInitializeItemDescriptorBase(record,host);
    host.initializeImage({bytes:record.bytes.subarray(0x2c)});
    writeU32(record,0,0x00486458);
  }
);

/** Original 0x40DF90 descriptor base destructor. */
export const nativeDestroyItemDescriptorBase=defineNativeFunction(
  {
    address:'0x0040DF90',
    name:'FUN_0040df90',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040df90.c'
  },
  (
    record:NativeItemDescriptorRecord,
    host:NativeItemDescriptorLifecycleHost
  ):void=>host.destroyBase(record)
);

/** Original 0x40DF20 extended descriptor destructor. */
export const nativeDestroyItemDescriptor=defineNativeFunction(
  {
    address:'0x0040DF20',
    name:'FUN_0040df20',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040df20.c'
  },
  (
    record:NativeItemDescriptorRecord,
    host:NativeItemDescriptorLifecycleHost
  ):void=>{
    host.destroyImage({bytes:record.bytes.subarray(0x2c)});
    nativeDestroyItemDescriptorBase(record,host);
  }
);
