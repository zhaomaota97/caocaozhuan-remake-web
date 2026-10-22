import {defineNativeFunction} from '../registry';
import {
  nativeOpenE5Container,nativeReadE5Resource,type NativeE5Container,
  type NativeE5ContainerHost,type NativeE5ReadState
} from './e5Container';
import {nativeLoadEffectLearningTable,type NativeEffectBytesRecord} from './effectTable';
import {
  nativeCloseResourceHandle,nativeCloseResourceHandleWrapper4032,
  nativeInitializeResourceHandle,type NativeHandleDependencies,
  type NativeHandleRecord
} from './frameResource';
import {nativeParseItemDescriptor} from './itemRecordLifecycle';

export interface NativeDataBytesRecord {
  bytes:Uint8Array;
}

export interface NativeDataResourceLoadHost
  extends NativeE5ContainerHost,NativeHandleDependencies {}

const DATA_RESOURCE='DATA.E5';

function emptyContainer():NativeE5Container{
  return{bytes:new Uint8Array(0),dictionary:new Uint8Array(0)};
}

function requireRecord(record:NativeDataBytesRecord,length:number,label:string):void{
  if(record.bytes.length<length)throw new RangeError(`${label} is truncated`);
}

/** Original 0x41C350 indexed DATA resource wrapper. */
export const nativeReadDataResource=defineNativeFunction(
  {
    address:'0x0041C350',
    name:'FUN_0041c350',
    evidence:'docs/native-main/pseudocode/0041c350.c'
  },
  (
    container:NativeE5Container,index:number,destination?:Uint8Array,
    state?:NativeE5ReadState
  ):number=>{
    const result=nativeReadE5Resource(container,index,state);
    if(result.output&&destination){
      if(destination.length<result.output.length){
        throw new RangeError('Native DATA destination is truncated');
      }
      destination.set(result.output,0);
    }
    return result.outputSize;
  }
);

/**
 * Original 0x41B51E container-open/read/close wrapper. The native temporary
 * read context is initialized and destroyed around one indexed resource.
 */
export const nativeLoadDataResource=defineNativeFunction(
  {
    address:'0x0041B51E',
    name:'FUN_0041b51e',
    evidence:'docs/native-main/pseudocode/0041b51e.c'
  },
  (
    host:NativeDataResourceLoadHost,name:string,index:number,
    destination?:Uint8Array
  ):0|1=>{
    const handle:NativeHandleRecord={handle:0};
    nativeInitializeResourceHandle(handle);
    const container=emptyContainer();
    if(!nativeOpenE5Container(container,name,host)){
      nativeCloseResourceHandleWrapper4032(handle,host);
      return 0;
    }
    handle.handle=1;
    let outputSize=0;
    try{
      outputSize=nativeReadDataResource(container,index,destination);
    }finally{
      nativeCloseResourceHandle(handle,host);
      nativeCloseResourceHandleWrapper4032(handle,host);
    }
    return outputSize===0?0:1;
  }
);

/**
 * Original 0x408BE3 32-byte character source parser. The routine writes the
 * native 72-byte record fields in place and returns source + 0x20.
 */
export const nativeParseCharacterRecord=defineNativeFunction(
  {
    address:'0x00408BE3',
    name:'FUN_00408be3',
    evidence:'docs/native-main/pseudocode/00408be3.c'
  },
  (
    output:NativeDataBytesRecord,recordId:number,source:Uint8Array,
    sourceOffset=0,copyIdentity=true
  ):number=>{
    requireRecord(output,0x48,'Native character record');
    if(sourceOffset<0||sourceOffset+0x20>source.length){
      throw new RangeError('Native character source is truncated');
    }
    const read=(offset:number)=>source[sourceOffset+offset]!;
    const write=(offset:number,value:number)=>{
      output.bytes[offset]=value&0xff;
    };
    const firstWord=((recordId&0xffff)|0x1000)&0xffff;
    write(0,firstWord);
    write(1,firstWord>>>8);
    for(let index=0;index<0x0c;index++)write(8+index,read(index));
    write(0x14,0);
    if(copyIdentity){
      write(0x04,read(0x0d));
      write(0x05,read(0x0e));
      write(0x06,0);
      write(0x07,0);
      write(0x02,read(0x0f));
    }
    write(0x26,read(0x10));
    write(0x2a,read(0x11));
    for(let index=0;index<5;index++){
      const value=read(0x12+index);
      write(0x15+index,value);
      write(0x21+index,value);
    }
    write(0x1c,read(0x17));
    write(0x1d,read(0x18));
    write(0x1e,0);
    write(0x1f,0);
    write(0x20,Math.min(read(0x19),0xfa));
    write(0x27,0);
    write(0x28,0);
    write(0x29,0);
    write(0x2b,read(0x1a));
    write(0x2c,read(0x1b));
    if(read(0x1b)===0)write(0x2c,1);
    write(0x2d,read(0x1c));
    for(let index=0;index<2;index++){
      const equipment=read(0x1d+index);
      write(0x2e+index*3,equipment);
      write(0x2f+index*3,equipment===0xff?0xff:1);
      write(0x30+index*3,equipment===0xff?0xff:0);
    }
    write(0x34,read(0x1f));
    write(0x35,0xff);
    write(0x36,0xff);
    const maxHp=output.bytes[0x1c]!|(output.bytes[0x1d]!<<8);
    if(maxHp>500){
      write(0x1c,500&0xff);
      write(0x1d,500>>>8);
    }
    return sourceOffset+0x20;
  }
);

/** Original 0x40C537 25-byte item table record parser. */
export const nativeParseItemRecord=defineNativeFunction(
  {
    address:'0x0040C537',
    name:'FUN_0040c537',
    evidence:'docs/native-main/pseudocode/0040c537.c'
  },
  (
    output:NativeDataBytesRecord,source:Uint8Array,sourceOffset=0
  ):number=>{
    requireRecord(output,0x19,'Native item record');
    if(sourceOffset+0x19>source.length){
      throw new RangeError('Native item source is truncated');
    }
    output.bytes.set(source.subarray(sourceOffset,sourceOffset+0x10),0);
    output.bytes[0x10]=0;
    output.bytes[0x11]=source[sourceOffset+0x11]!;
    output.bytes[0x14]=source[sourceOffset+0x12]!;
    output.bytes[0x12]=source[sourceOffset+0x13]!;
    output.bytes[0x13]=source[sourceOffset+0x14]!;
    for(let index=0x15;index<=0x18;index++){
      output.bytes[index]=source[sourceOffset+index]!;
    }
    return sourceOffset+0x19;
  }
);

/** Original 0x4093EF 27-byte class-growth record parser. */
export const nativeParseClassGrowthRecord=defineNativeFunction(
  {
    address:'0x004093EF',
    name:'FUN_004093ef',
    evidence:'docs/native-main/pseudocode/004093ef.c'
  },
  (
    output:NativeDataBytesRecord,source:Uint8Array,sourceOffset=0
  ):number=>{
    requireRecord(output,0x1b,'Native class-growth record');
    if(sourceOffset+0x1b>source.length){
      throw new RangeError('Native class-growth source is truncated');
    }
    output.bytes.set(source.subarray(sourceOffset,sourceOffset+0x1b),0);
    return sourceOffset+0x1b;
  }
);

/** Original 0x40948A 60-byte equipment table record parser. */
export const nativeParseEquipmentRecord=defineNativeFunction(
  {
    address:'0x0040948A',
    name:'FUN_0040948a',
    evidence:'docs/native-main/pseudocode/0040948a.c'
  },
  (
    output:NativeDataBytesRecord,source:Uint8Array,sourceOffset=0
  ):number=>{
    requireRecord(output,0x3c,'Native equipment record');
    if(sourceOffset+0x3c>source.length){
      throw new RangeError('Native equipment source is truncated');
    }
    output.bytes.set(source.subarray(sourceOffset,sourceOffset+0x3c),0);
    return sourceOffset+0x3c;
  }
);

export interface NativeCharacterSlotHost {
  characterRecord(index:number):NativeDataBytesRecord;
}

/** Original 0x41B606 indexed character-record writeback. */
export const nativeLoadCharacterSlot=defineNativeFunction(
  {
    address:'0x0041B606',
    name:'FUN_0041b606',
    evidence:'docs/native-main/pseudocode/0041b606.c'
  },
  (
    host:NativeCharacterSlotHost,source:Uint8Array,index:number,
    sourceOffset=0,copyIdentity=true
  ):number=>nativeParseCharacterRecord(
    host.characterRecord(index),index,source,sourceOffset,copyIdentity
  )
);

export interface NativeDataInitializationHost
  extends NativeDataResourceLoadHost {
  readonly scratchBuffer:Uint8Array;
  characterRecord(index:number):NativeDataBytesRecord;
  itemRecord(index:number):NativeDataBytesRecord;
  classGrowthRecord(index:number):NativeDataBytesRecord;
  equipmentRecord(index:number):NativeDataBytesRecord;
  itemDescriptorRecord(index:number):NativeDataBytesRecord;
  effectRecord(index:number):NativeEffectBytesRecord;
  loadDataEntry(entry:number):Uint8Array|undefined;
  loadSvcmn():Uint8Array|undefined;
  writeSvcmn(offset:number,bytes:Uint8Array):void;
  readonly logoMode:{value:number};
  readonly logoBuffer:NativeDataBytesRecord;
}

function loadIntoScratch(
  host:NativeDataInitializationHost,index:number,minimum:number
):boolean{
  if(host.scratchBuffer.length<minimum){
    throw new RangeError('Native DATA scratch buffer is truncated');
  }
  return nativeLoadDataResource(
    host,DATA_RESOURCE,index,host.scratchBuffer
  )!==0;
}

/** Original 0x41B666 DATA.E5 character-table loader. */
export const nativeLoadCharacterTable=defineNativeFunction(
  {
    address:'0x0041B666',
    name:'FUN_0041b666',
    evidence:'docs/native-main/pseudocode/0041b666.c'
  },
  (host:NativeDataInitializationHost):void=>{
    if(!loadIntoScratch(host,0,0x200*0x20))return;
    let cursor=0;
    for(let index=0;index<0x200;index++){
      cursor=nativeLoadCharacterSlot(host,host.scratchBuffer,index,cursor,true);
    }
  }
);

/** Original 0x41B6CF DATA.E5 item-table loader. */
export const nativeLoadItemTable=defineNativeFunction(
  {
    address:'0x0041B6CF',
    name:'FUN_0041b6cf',
    evidence:'docs/native-main/pseudocode/0041b6cf.c'
  },
  (host:NativeDataInitializationHost):void=>{
    if(!loadIntoScratch(host,1,0x68*0x19))return;
    let cursor=0;
    for(let index=0;index<0x68;index++){
      cursor=nativeParseItemRecord(host.itemRecord(index),host.scratchBuffer,cursor);
    }
  }
);

/** Original 0x41B72F DATA.E5 class-growth-table loader. */
export const nativeLoadClassGrowthTable=defineNativeFunction(
  {
    address:'0x0041B72F',
    name:'FUN_0041b72f',
    evidence:'docs/native-main/pseudocode/0041b72f.c'
  },
  (host:NativeDataInitializationHost):void=>{
    if(!loadIntoScratch(host,3,0x35*0x1b))return;
    let cursor=0;
    for(let index=0;index<0x35;index++){
      cursor=nativeParseClassGrowthRecord(
        host.classGrowthRecord(index),host.scratchBuffer,cursor
      );
    }
  }
);

/** Original 0x41B78F DATA.E5 equipment-table loader. */
export const nativeLoadEquipmentTable=defineNativeFunction(
  {
    address:'0x0041B78F',
    name:'FUN_0041b78f',
    evidence:'docs/native-main/pseudocode/0041b78f.c'
  },
  (host:NativeDataInitializationHost):void=>{
    if(!loadIntoScratch(host,4,0x1b*0x3c))return;
    let cursor=0;
    for(let index=0;index<0x1b;index++){
      cursor=nativeParseEquipmentRecord(
        host.equipmentRecord(index),host.scratchBuffer,cursor
      );
    }
  }
);

/** Original 0x41B7EF DATA.E5 item-descriptor-table loader. */
export const nativeLoadItemDescriptorTable=defineNativeFunction(
  {
    address:'0x0041B7EF',
    name:'FUN_0041b7ef',
    evidence:'docs/native-main/pseudocode/0041b7ef.c'
  },
  (host:NativeDataInitializationHost):void=>{
    if(!loadIntoScratch(host,2,0x3a*0x24))return;
    let cursor=0;
    for(let index=0;index<0x3a;index++){
      cursor=nativeParseItemDescriptor(
        host.itemDescriptorRecord(index),host.scratchBuffer,cursor
      );
    }
  }
);

/** Original 0x41A284 SVCMN.E5S one-byte reader. */
export const nativeReadSvcmnByte=defineNativeFunction(
  {
    address:'0x0041A284',
    name:'FUN_0041a284',
    evidence:'docs/native-main/pseudocode/0041a284.c'
  },
  (
    index:number,
    host:Pick<NativeDataInitializationHost,'loadSvcmn'|'writeSvcmn'>
  ):number=>{
    const source=host.loadSvcmn();
    const bytes=new Uint8Array(0x6c);
    if(source){
      bytes.set(source.subarray(0,Math.min(source.length,0x6c)));
    }else{
      // 0x41A284 creates the missing SVCMN.E5S file and writes 0x6C zeros
      // before reading the requested byte from offset zero.
      host.writeSvcmn(0,bytes);
    }
    return bytes[index&0xff]!;
  }
);

/** Original 0x41A1B0 SVCMN.E5S one-byte writer. */
export const nativeWriteSvcmnByte=defineNativeFunction(
  {
    address:'0x0041A1B0',
    name:'FUN_0041a1b0',
    evidence:'docs/native-main/pseudocode/0041a1b0.c'
  },
  (
    index:number,value:number,
    host:Pick<NativeDataInitializationHost,'loadSvcmn'|'writeSvcmn'>
  ):void=>{
    const source=host.loadSvcmn();
    if(!source){
      const bytes=new Uint8Array(0x6c);
      bytes[index&0xff]=value;
      host.writeSvcmn(0,bytes);
      return;
    }
    host.writeSvcmn(index&0xff,Uint8Array.of(value&0xff));
  }
);

export interface NativeLogoModeState {
  value:number;
}

export interface NativeLogoModeHost extends NativeDataResourceLoadHost {
  readonly logoBuffer:NativeDataBytesRecord;
  loadSvcmn():Uint8Array|undefined;
  writeSvcmn(offset:number,bytes:Uint8Array):void;
}

/** Original 0x40AF77 logo resource/state selector. */
export const nativeSetLogoMode=defineNativeFunction(
  {
    address:'0x0040AF77',
    name:'FUN_0040af77',
    evidence:'docs/native-main/pseudocode/0040af77.c'
  },
  (
    state:NativeLogoModeState,requested:number,persist:number,
    host:NativeLogoModeHost
  ):number=>{
    const previous=state.value&0xff;
    const next=requested&0xff;
    if(state.value!==next){
      state.value=next;
      if((state.value|0)<4){
        nativeLoadDataResource(
          host,'LOGO.E5',state.value+8,host.logoBuffer.bytes
        );
      }
    }
    if(persist!==0){
      const stored=nativeReadSvcmnByte(0x6b,host);
      if(next!==stored)nativeWriteSvcmnByte(0x6b,next,host);
    }
    return previous;
  }
);

/** Original 0x40B088 DATA initialization logo-mode patch. */
export const nativePatchDataLogoMode=defineNativeFunction(
  {
    address:'0x0040B088',
    name:'FUN_0040b088',
    evidence:'docs/native-main/pseudocode/0040b088.c'
  },
  (state:NativeLogoModeState,host:NativeDataInitializationHost):void=>{
    const persisted=nativeReadSvcmnByte(0x6b,host);
    if((state.value|0)<5)nativeSetLogoMode(state,persisted,0,host);
  }
);

/**
 * Original 0x41B639 DATA initialization sequence. Record parsers, ordering,
 * the logo-mode patch and effect-learning load remain in native control flow.
 */
export const nativeInitializeDataTables=defineNativeFunction(
  {
    address:'0x0041B639',
    name:'FUN_0041b639',
    evidence:'docs/native-main/pseudocode/0041b639.c'
  },
  (host:NativeDataInitializationHost):void=>{
    nativeLoadCharacterTable(host);
    nativeLoadItemTable(host);
    nativeLoadClassGrowthTable(host);
    nativeLoadEquipmentTable(host);
    nativeLoadItemDescriptorTable(host);
    nativePatchDataLogoMode(host.logoMode,host);
    nativeLoadEffectLearningTable(host);
  }
);
