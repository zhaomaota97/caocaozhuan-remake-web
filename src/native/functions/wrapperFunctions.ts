import {defineNativeFunction} from '../registry';
import {
  nativeInterpreterArrayDword,nativeInterpreterIndexedByte
} from './miscNativeFunctions';
import {nativeConfigSetByte00} from './recordFields';
import {
  nativeCopyMessageBlock,type NativeUnitInfoMessageHost
} from './unitInfo';
import {
  nativeCloseResourceHandleWrapper,type NativeHandleDependencies,
  type NativeHandleRecord
} from './frameResource';
import {nativeUnitByte2b} from './accessors';
import {nativeFormatUnitName} from './recordLeaves';
import {
  nativeCharacterByte2a,nativeConfigSetByte2a
} from './recordFields';
import {nativeAttackTargetShape} from './combat';
import {
  nativeReadE5Resource,type NativeE5Container,type NativeE5ReadState
} from './e5Container';
import {
  nativeThunk40b639,nativeThunk40b685,nativeThunk40b6d1,
  nativeThunk40b71d,type NativeThunkHost
} from './thunks';

function readI32(bytes:Uint8Array,offset:number):number{
  if(offset+4>bytes.length)throw new RangeError('Native wrapper record is truncated');
  return new DataView(
    bytes.buffer,bytes.byteOffset,bytes.byteLength
  ).getInt32(offset,true);
}

function writeI32(bytes:Uint8Array,offset:number,value:number):void{
  if(offset+4>bytes.length)throw new RangeError('Native wrapper record is truncated');
  new DataView(
    bytes.buffer,bytes.byteOffset,bytes.byteLength
  ).setInt32(offset,value|0,true);
}

/** Original 0x40B900 runtime-mode byte write at 0x4AC63C. */
export const nativeSetRuntimeModeByte=defineNativeFunction(
  {
    address:'0x0040B900',name:'FUN_0040b900',
    evidence:'docs/native-main/pseudocode/0040b900.c'
  },
  (record:{bytes:Uint8Array},value:number):void=>{
    nativeConfigSetByte00(record,value);
  }
);

/** Original 0x40BFA4 battle message-block wrapper, indexes 0xFA..0x134. */
export const nativeCopyBattleMessageBlock=defineNativeFunction(
  {
    address:'0x0040BFA4',name:'FUN_0040bfa4',
    evidence:'docs/native-main/pseudocode/0040bfa4.c'
  },
  (
    output:Uint8Array,index:number,host:NativeUnitInfoMessageHost
  ):void=>{
    if((index>>>0)<0x3b)nativeCopyMessageBlock(output,(index>>>0)+0xfa,host);
  }
);

/** Original 0x40C00D strategy message-block wrapper, indexes 0x28A..0x2A3. */
export const nativeCopyStrategyMessageBlock=defineNativeFunction(
  {
    address:'0x0040C00D',name:'FUN_0040c00d',
    evidence:'docs/native-main/pseudocode/0040c00d.c'
  },
  (
    output:Uint8Array,index:number,host:NativeUnitInfoMessageHost
  ):void=>{
    if((index>>>0)<0x1a)nativeCopyMessageBlock(output,(index>>>0)+0x28a,host);
  }
);

/** Original 0x40FB78 interpreter row update at +8/+0C. */
export const nativeUpdateInterpreterRow=defineNativeFunction(
  {
    address:'0x0040FB78',name:'FUN_0040fb78',
    evidence:'docs/native-main/pseudocode/0040fb78.c'
  },
  (record:{bytes:Uint8Array}):void=>{
    const value=nativeInterpreterArrayDword(record);
    writeI32(record.bytes,8,0);
    writeI32(record.bytes,0x0c,readI32(record.bytes,0x20)+value);
  }
);

/** Original 0x40FD9B little-endian byte-pair read. */
export const nativeReadInterpreterWord=defineNativeFunction(
  {
    address:'0x0040FD9B',name:'FUN_0040fd9b',
    evidence:'docs/native-main/pseudocode/0040fd9b.c'
  },
  (record:{bytes:Uint8Array},index:number):number=>{
    const low=nativeInterpreterIndexedByte(record,index);
    const high=nativeInterpreterIndexedByte(record,index+1);
    return low|(high<<8);
  }
);

export interface NativeResourceWordHost {
  resourceWord(offset:number):number;
}

/** Original 0x426BB6 word read from resource view DAT_004AEB38. */
export const nativeReadResourceWord426bb6=defineNativeFunction(
  {
    address:'0x00426BB6',name:'FUN_00426bb6',
    evidence:'docs/native-main/pseudocode/00426bb6.c'
  },
  (offset:number,host:NativeResourceWordHost):number=>
    host.resourceWord(offset&0xffff)&0xffff
);

export interface NativeDeleteFileHost extends NativeHandleDependencies {
  deleteFile(path:number):void;
}

/** Original 0x419301 close-handle then delete-file wrapper. */
export const nativeCloseAndDeleteFile=defineNativeFunction(
  {
    address:'0x00419301',name:'FUN_00419301',
    evidence:'docs/native-main/pseudocode/00419301.c'
  },
  (
    record:NativeHandleRecord,path:number,host:NativeDeleteFileHost
  ):void=>{
    nativeCloseResourceHandleWrapper(record,host);
    host.deleteFile(path);
  }
);

/** Original 0x41DD50 object identity field +0x19 initialization. */
export const nativeInitializeObjectIdentity=defineNativeFunction(
  {
    address:'0x0041DD50',name:'FUN_0041dd50',
    evidence:'docs/native-main/pseudocode/0041dd50.c'
  },
  (
    pointer:number,
    identity:(address:number)=>number
  ):number=>{
    identity((pointer+0x19)>>>0);
    return pointer;
  }
);

export interface NativeCharacterRecordHost {
  characterRecord(index:number):{bytes:Uint8Array};
}

/** Original 0x41DF70 character class-byte query by object first dword. */
export const nativeQueryObjectClass=defineNativeFunction(
  {
    address:'0x0041DF70',name:'FUN_0041df70',
    evidence:'docs/native-main/pseudocode/0041df70.c'
  },
  (object:{bytes:Uint8Array},host:NativeCharacterRecordHost):void=>{
    if(object.bytes.length<4)throw new RangeError('Native object id is truncated');
    const unitId=new DataView(
      object.bytes.buffer,object.bytes.byteOffset,object.bytes.byteLength
    ).getInt32(0,true);
    nativeUnitByte2b(host.characterRecord(unitId));
  }
);

/** Original 0x4430E0 character name formatter by object first dword. */
export const nativeFormatObjectUnitName=defineNativeFunction(
  {
    address:'0x004430E0',name:'FUN_004430e0',
    evidence:'docs/native-main/pseudocode/004430e0.c'
  },
  (object:{bytes:Uint8Array},host:NativeCharacterRecordHost):void=>{
    if(object.bytes.length<4)throw new RangeError('Native object id is truncated');
    const unitId=new DataView(
      object.bytes.buffer,object.bytes.byteOffset,object.bytes.byteLength
    ).getInt32(0,true);
    nativeFormatUnitName(host.characterRecord(unitId));
  }
);

/** Original 0x40BC1A actor resource read, indexes below 0x73. */
export const nativeReadActorResource=defineNativeFunction(
  {
    address:'0x0040BC1A',name:'FUN_0040bc1a',
    evidence:'docs/native-main/pseudocode/0040bc1a.c'
  },
  (
    container:NativeE5Container,index:number,destination:Uint8Array,
    state?:NativeE5ReadState
  ):number=>{
    if((index>>>0)>=0x73)return 0;
    const result=nativeReadE5Resource(container,index>>>0,state);
    if(result.output){
      if(destination.length<result.output.length){
        throw new RangeError('Native actor resource destination is truncated');
      }
      destination.set(result.output,0);
    }
    return result.outputSize;
  }
);

/** Original 0x41E6E2 fixed 0x4AC538 container resource read. */
export const nativeReadCharacterContainerResource=defineNativeFunction(
  {
    address:'0x0041E6E2',name:'FUN_0041e6e2',
    evidence:'docs/native-main/pseudocode/0041e6e2.c'
  },
  (
    container:NativeE5Container,index:number,destination:Uint8Array,
    state?:NativeE5ReadState
  ):number=>{
    return nativeReadActorResource(container,index,destination,state);
  }
);

export interface NativeTargetShapeRecordHost {
  hasPlusEquipment(record:{bytes:Uint8Array}):boolean;
  plusValue(record:{bytes:Uint8Array}):number;
}

/** Original 0x43F917 character-record attack target-shape selection. */
export const nativeCharacterAttackTargetShape=defineNativeFunction(
  {
    address:'0x0043F917',name:'FUN_0043f917',
    evidence:'docs/native-main/pseudocode/0043f917.c'
  },
  (
    object:{bytes:Uint8Array},host:NativeCharacterRecordHost&NativeTargetShapeRecordHost
  ):number=>{
    if(object.bytes.length<4)throw new RangeError('Native object id is truncated');
    const unitId=new DataView(
      object.bytes.buffer,object.bytes.byteOffset,object.bytes.byteLength
    ).getInt32(0,true);
    const character=host.characterRecord(unitId);
    const status=nativeUnitByte2b(character);
    const hasPlus=host.hasPlusEquipment(character);
    return nativeAttackTargetShape(
      status,hasPlus,hasPlus?host.plusValue(character):0
    );
  }
);

export interface NativeProgressBarHost {
  setProgress(current:number,maximum:number):void;
}

/** Original 0x449ECA progress value and maximum write. */
export const nativeWriteProgressBar=defineNativeFunction(
  {
    address:'0x00449ECA',name:'FUN_00449eca',
    evidence:'docs/native-main/pseudocode/00449eca.c'
  },
  (
    record:{bytes:Uint8Array},host:NativeProgressBarHost
  ):void=>{
    if(record.bytes.length<4)throw new RangeError('Native progress record is truncated');
    host.setProgress((record.bytes[2]+1)&0xff,record.bytes[3]);
  }
);

/** Original 0x451A07 four-field object identity initialization. */
export const nativeInitializeFourObjectFields=defineNativeFunction(
  {
    address:'0x00451A07',name:'FUN_00451a07',
    evidence:'docs/native-main/pseudocode/00451a07.c'
  },
  (
    object:number,identity:(address:number)=>number
  ):number=>{
    for(const offset of [0x44,0x46,0x54,0x1b86]){
      identity((object+offset)>>>0);
    }
    return object;
  }
);

export interface NativeCharacterStateHost extends NativeCharacterRecordHost {}

/** Original 0x43F935 conditional character status-byte clear. */
export const nativeClearCharacterStatusByte=defineNativeFunction(
  {
    address:'0x0043F935',name:'FUN_0043f935',
    evidence:'docs/native-main/pseudocode/0043f935.c'
  },
  (
    object:{bytes:Uint8Array},host:NativeCharacterStateHost
  ):number=>{
    if(object.bytes.length<4)throw new RangeError('Native object id is truncated');
    const unitId=new DataView(
      object.bytes.buffer,object.bytes.byteOffset,object.bytes.byteLength
    ).getInt32(0,true);
    const character=host.characterRecord(unitId);
    const value=nativeCharacterByte2a(character);
    if(value!==0&&value!==0xff)nativeConfigSetByte2a(character,0xff);
    return value!==0&&value!==0xff?0xff:value;
  }
);

export interface NativeImageListRecord {
  bytes:Uint8Array;
}

export interface NativeImageListHost {
  destroyImageList(handle:number):void;
}

/** Original 0x40B17F ImageList handle destruction. */
export const nativeDestroyImageList=defineNativeFunction(
  {
    address:'0x0040B17F',name:'FUN_0040b17f',
    evidence:'docs/native-main/pseudocode/0040b17f.c'
  },
  (record:NativeImageListRecord,host:NativeImageListHost):void=>{
    if(record.bytes.length<4)throw new RangeError('Native image-list record is truncated');
    const handle=new DataView(
      record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
    ).getUint32(0,true);
    if(handle!==0)host.destroyImageList(handle);
  }
);

export interface NativeGlobalImageListHost extends NativeImageListHost {
  record(address:number):NativeImageListRecord;
  invoke(address:string):number;
}

/** Original 0x40B5FF fixed 0x492E0C image-list destruction. */
export const nativeDestroyGlobalImageList=defineNativeFunction(
  {
    address:'0x0040B5FF',name:'FUN_0040b5ff',
    evidence:'docs/native-main/pseudocode/0040b5ff.c'
  },
  (host:NativeGlobalImageListHost):void=>{
    nativeDestroyImageList(host.record(0x00492e0c),host);
  }
);

/** Original 0x40B5C2 two-step image-list teardown sequence. */
export const nativeDestroyImageListSequence40b5c2=defineNativeFunction(
  {
    address:'0x0040B5C2',name:'FUN_0040b5c2',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040b5c2.c'
  },
  (host:NativeGlobalImageListHost):void=>{
    host.invoke('40b5d1');
    host.invoke('40b5ed');
  }
);

/** Original 0x40B583 two-step resource teardown sequence. */
export const nativeDestroyResourceSequence40b583=defineNativeFunction(
  {
    address:'0x0040B583',name:'FUN_0040b583',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040b583.c'
  },
  (host:NativeGlobalImageListHost):void=>{
    host.invoke('40b592');
    host.invoke('40b5a1');
  }
);

export interface NativeIconImageListHost {
  resolveLibraryName(pointer:number):string;
  loadLibrary(name:string):number;
  freeLibrary(handle:number):void;
  createImageList(
    record:NativeImageListRecord,size:number,hasMask:number,count:number
  ):number;
  destroyImageList(handle:number):void;
  addImage(
    handle:number,library:number,resourceId:number,
    hasMask:number,size:number
  ):void;
  reportImageListFailure():void;
}

/** Original 0x40B19E DLL resource-to-ImageList loop. */
export const nativeLoadIconImageList=defineNativeFunction(
  {
    address:'0x0040B19E',name:'FUN_0040b19e',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040b19e.c'
  },
  (
    record:NativeImageListRecord,library:number,count:number,
    hasMask:number,sizeMode:number,start:number,
    host:NativeIconImageListHost
  ):number=>{
    const size=sizeMode===0?0x10:sizeMode===1?0x20:sizeMode;
    if(record.bytes.length>=4){
      const old=new DataView(
        record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
      ).getUint32(0,true);
      if(old!==0)host.destroyImageList(old);
    }
    const handle=host.createImageList(record,size,hasMask,count);
    if(handle===0)host.reportImageListFailure();
    const end=count+(start-100);
    for(let index=start-100;index<end;index++){
      const resourceId=sizeMode<2?sizeMode+100+index*2:index+100;
      host.addImage(handle,library,resourceId,hasMask,size);
    }
    return handle;
  }
);

/** Original 0x40B127 ImageList loader returning its native record receiver. */
export const nativeLoadIconImageListRecord40b127=defineNativeFunction(
  {
    address:'0x0040B127',name:'FUN_0040b127',
    evidence:'docs/native-main/pseudocode/0040b127.c'
  },
  (
    record:NativeImageListRecord,library:number,count:number,
    hasMask:number,sizeMode:number,start:number,
    host:NativeIconImageListHost
  ):NativeImageListRecord=>{
    nativeLoadIconImageList(
      record,library,count,hasMask,sizeMode,start,host
    );
    return record;
  }
);

/** Original 0x40B338 LoadLibrary/load/FreeLibrary wrapper. */
export const nativeLoadIconLibrary=defineNativeFunction(
  {
    address:'0x0040B338',name:'FUN_0040b338',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040b338.c'
  },
  (
    record:NativeImageListRecord,libraryName:number,count:number,
    hasMask:number,sizeMode:number,start:number,
    host:NativeIconImageListHost
  ):number=>{
    const name=host.resolveLibraryName(libraryName);
    const library=host.loadLibrary(name);
    const handle=nativeLoadIconImageList(
      record,library,count,hasMask,sizeMode,start,host
    );
    host.freeLibrary(library);
    if(record.bytes.length>=4){
      new DataView(
        record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
      ).setUint32(0,handle>>>0,true);
    }
    return handle;
  }
);

/** Original 0x40B153 resource ImageList loading wrapper. */
export const nativeLoadIconLibraryRecord=defineNativeFunction(
  {
    address:'0x0040B153',name:'FUN_0040b153',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040b153.c'
  },
  (
    record:NativeImageListRecord,libraryName:number,count:number,
    hasMask:number,sizeMode:number,start:number,
    host:NativeIconImageListHost
  ):NativeImageListRecord=>{
    nativeLoadIconLibrary(
      record,libraryName,count,hasMask,sizeMode,start,host
    );
    return record;
  }
);

export interface NativeFixedIconHost extends NativeIconImageListHost {
  record(address:number):NativeImageListRecord;
}

/** Original 0x40B5D1 MgcIcon.dll ImageList initialization. */
export const nativeLoadMgcIconList=defineNativeFunction(
  {
    address:'0x0040B5D1',name:'FUN_0040b5d1',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040b5d1.c'
  },
  (host:NativeFixedIconHost):void=>{
    nativeLoadIconLibraryRecord(
      host.record(0x00492e0c),0x0048b1b0,0x1f,0,0,0,host
    );
  }
);

/** Original 0x40B61D masked MgcIcon.dll ImageList initialization. */
export const nativeLoadMaskedMgcIconList=defineNativeFunction(
  {
    address:'0x0040B61D',name:'FUN_0040b61d',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040b61d.c'
  },
  (host:NativeFixedIconHost):void=>{
    nativeLoadIconLibraryRecord(
      host.record(0x00492e10),0x0048b1bc,0x1f,1,1,1,host
    );
  }
);

/** Original 0x40B669 ItemIcon.dll ImageList initialization. */
export const nativeLoadItemIconList=defineNativeFunction(
  {
    address:'0x0040B669',name:'FUN_0040b669',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040b669.c'
  },
  (host:NativeFixedIconHost):void=>{
    nativeLoadIconLibraryRecord(
      host.record(0x00492e18),0x0048b1c8,0x69,1,0,1,host
    );
  }
);

/** Original 0x40B6B5 masked ItemIcon.dll ImageList initialization. */
export const nativeLoadMaskedItemIconList=defineNativeFunction(
  {
    address:'0x0040B6B5',name:'FUN_0040b6b5',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040b6b5.c'
  },
  (host:NativeFixedIconHost):void=>{
    nativeLoadIconLibraryRecord(
      host.record(0x00492e14),0x0048b1d8,0x69,1,1,1,host
    );
  }
);

/** Original 0x40B701 CmdIcon.dll ImageList initialization. */
export const nativeLoadCommandIconList=defineNativeFunction(
  {
    address:'0x0040B701',name:'FUN_0040b701',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0040b701.c'
  },
  (host:NativeFixedIconHost):void=>{
    nativeLoadIconLibraryRecord(
      host.record(0x00492e1c),0x0048b1e8,4,1,0x10,0x10,host
    );
  }
);

export interface NativeIconListDrawHost {
  getIcon(imageList:number,index:number,flags:number):void;
  drawIcon(
    imageList:number,index:number,dc:unknown,x:number,y:number,flags:number
  ):void;
  getIconSize(
    imageList:number
  ):{width:number;height:number};
}

/** Original 0x40B38B ImageList_GetIcon wrapper. */
export const nativeGetIcon40b38b=defineNativeFunction(
  {
    address:'0x0040B38B',name:'FUN_0040b38b',
    evidence:'docs/native-main/pseudocode/0040b38b.c'
  },
  (
    state:{imageList:number},index:number,flags:number,
    host:NativeIconListDrawHost
  ):void=>host.getIcon(state.imageList,index,flags)
);

/** Original 0x40B75F ImageList_Draw wrapper using the stored index. */
export const nativeDrawStoredIcon40b75f=defineNativeFunction(
  {
    address:'0x0040B75F',name:'FUN_0040b75f',
    evidence:'docs/native-main/pseudocode/0040b75f.c'
  },
  (
    state:{imageList:number;index:number},dc:unknown,x:number,y:number,
    host:NativeIconListDrawHost
  ):void=>host.drawIcon(state.imageList,state.index,dc,x,y,0)
);

/** Original 0x40B7EB ImageList_GetIconSize wrapper. */
export const nativeGetIconSize40b7eb=defineNativeFunction(
  {
    address:'0x0040B7EB',name:'FUN_0040b7eb',
    evidence:'docs/native-main/pseudocode/0040b7eb.c'
  },
  (
    state:{imageList:number},output:{width:number;height:number},
    host:NativeIconListDrawHost
  ):void=>{
    const size=host.getIconSize(state.imageList);
    output.width=size.width;
    output.height=size.height;
  }
);

/** Original 0x40B80C ImageList_GetIcon using record fields +0/+4. */
export const nativeGetRecordIcon40b80c=defineNativeFunction(
  {
    address:'0x0040B80C',name:'FUN_0040b80c',
    evidence:'docs/native-main/pseudocode/0040b80c.c'
  },
  (
    state:{imageList:number;index:number},
    host:NativeIconListDrawHost
  ):void=>host.getIcon(state.imageList,state.index,0)
);

export interface NativeIconInitializationHost
  extends NativeFixedIconHost,NativeThunkHost {}

/** Original 0x40B60E masked MgcIcon list plus thunk 0x40B639. */
export const nativeInitializeMgcMaskedIcons40b60e=defineNativeFunction(
  {
    address:'0x0040B60E',name:'FUN_0040b60e',
    evidence:'docs/native-main/pseudocode/0040b60e.c'
  },
  (host:NativeIconInitializationHost):void=>{
    nativeLoadMaskedMgcIconList(host);
    nativeThunk40b639(host);
  }
);

/** Original 0x40B65A item list plus thunk 0x40B685. */
export const nativeInitializeItemIcons40b65a=defineNativeFunction(
  {
    address:'0x0040B65A',name:'FUN_0040b65a',
    evidence:'docs/native-main/pseudocode/0040b65a.c'
  },
  (host:NativeIconInitializationHost):void=>{
    nativeLoadItemIconList(host);
    nativeThunk40b685(host);
  }
);

/** Original 0x40B6A6 masked item list plus thunk 0x40B6D1. */
export const nativeInitializeItemMaskedIcons40b6a6=defineNativeFunction(
  {
    address:'0x0040B6A6',name:'FUN_0040b6a6',
    evidence:'docs/native-main/pseudocode/0040b6a6.c'
  },
  (host:NativeIconInitializationHost):void=>{
    nativeLoadMaskedItemIconList(host);
    nativeThunk40b6d1(host);
  }
);

/** Original 0x40B6F2 command list plus thunk 0x40B71D. */
export const nativeInitializeCommandIcons40b6f2=defineNativeFunction(
  {
    address:'0x0040B6F2',name:'FUN_0040b6f2',
    evidence:'docs/native-main/pseudocode/0040b6f2.c'
  },
  (host:NativeIconInitializationHost):void=>{
    nativeLoadCommandIconList(host);
    nativeThunk40b71d(host);
  }
);

export interface NativePaletteRecord {
  bytes:Uint8Array;
}

export interface NativePaletteHost {
  destroyPalette(handle:number):void;
  colorDepth():number;
  paletteBytes():ArrayLike<number>;
  createPalette(entries:Uint8Array,version:number,count:number):number;
  selectPalette(dc:number,handle:number,background:number):void;
  realizePalette(dc:number):void;
}

function paletteHandle(record:NativePaletteRecord):number{
  if(record.bytes.length<4)throw new RangeError('Native palette record is truncated');
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(0,true);
}

function writePaletteHandle(record:NativePaletteRecord,handle:number):void{
  if(record.bytes.length<4)throw new RangeError('Native palette record is truncated');
  new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).setUint32(0,handle>>>0,true);
}

/** Original 0x40B518 palette handle destruction and clear. */
export const nativeDestroyPalette=defineNativeFunction(
  {
    address:'0x0040B518',name:'FUN_0040b518',
    evidence:'docs/native-main/pseudocode/0040b518.c'
  },
  (record:NativePaletteRecord,host:NativePaletteHost):void=>{
    const handle=paletteHandle(record);
    if(handle!==0){
      host.destroyPalette(handle);
      writePaletteHandle(record,0);
    }
  }
);

/** Original 0x40B8E0 palette-destruction wrapper. */
export const nativeDestroyPalette40b8e0=defineNativeFunction(
  {
    address:'0x0040B8E0',name:'FUN_0040b8e0',
    evidence:'docs/native-main/pseudocode/0040b8e0.c'
  },
  (record:NativePaletteRecord,host:NativePaletteHost):void=>{
    nativeDestroyPalette(record,host);
  }
);

/** Original 0x40B3AC 256-entry palette construction. */
export const nativeCreatePalette40b3ac=defineNativeFunction(
  {
    address:'0x0040B3AC',name:'FUN_0040b3ac',
    evidence:'docs/native-main/pseudocode/0040b3ac.c'
  },
  (record:NativePaletteRecord,host:NativePaletteHost):number=>{
    nativeDestroyPalette(record,host);
    const entries=new Uint8Array(0x400);
    if(host.colorDepth()===8){
      for(let index=0;index<0x100;index++){
        entries[index*4]=index;
        entries[index*4+1]=0;
        entries[index*4+2]=0;
        entries[index*4+3]=2;
      }
    }else{
      const palette=host.paletteBytes();
      for(let index=0;index<0x100;index++){
        entries[index*4]=(palette[index*3]??0)<<4;
        entries[index*4+1]=(palette[index*3+1]??0)<<4;
        entries[index*4+2]=(palette[index*3+2]??0)<<4;
        entries[index*4+3]=0;
      }
    }
    const handle=host.createPalette(entries,0x300,0x100);
    writePaletteHandle(record,handle);
    return handle;
  }
);

/** Original 0x40B540 lazy palette selection and realization. */
export const nativeSelectPalette40b540=defineNativeFunction(
  {
    address:'0x0040B540',name:'FUN_0040b540',
    evidence:'docs/native-main/pseudocode/0040b540.c'
  },
  (
    record:NativePaletteRecord,dc:number,background:number,
    host:NativePaletteHost
  ):void=>{
    if(paletteHandle(record)===0)nativeCreatePalette40b3ac(record,host);
    const handle=paletteHandle(record);
    if(handle!==0){
      host.selectPalette(dc,handle,background);
      host.realizePalette(dc);
    }
  }
);
