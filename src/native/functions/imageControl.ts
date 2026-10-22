import {defineNativeFunction} from '../registry';
import {
  nativeResetMenuListState,type NativeMenuListRecord
} from './listController';

export interface NativeImageListSizeHost {
  iconSize(imageList:number):{
    width:number;
    height:number;
    success:boolean;
  };
}

/** Original 0x40B7BC ImageList icon-height query with zero fallback. */
export const nativeImageHeight=defineNativeFunction(
  {
    address:'0x0040B7BC',
    name:'FUN_0040b7bc',
    evidence:'docs/native-main/pseudocode/0040b7bc.c'
  },
  (imageList:number,host:NativeImageListSizeHost):number=>{
    const size=host.iconSize(imageList);
    return size.success?size.height:0;
  }
);

/** Original 0x40B78D ImageList icon-width query with zero fallback. */
export const nativeImageWidth=defineNativeFunction(
  {
    address:'0x0040B78D',
    name:'FUN_0040b78d',
    evidence:'docs/native-main/pseudocode/0040b78d.c'
  },
  (imageList:number,host:NativeImageListSizeHost):number=>{
    const size=host.iconSize(imageList);
    return size.success?size.width:0;
  }
);

export interface NativeImageControlRecord {
  bytes:Uint8Array;
}

function readU32(record:NativeImageControlRecord,offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native image-control record is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(offset,true);
}

function writeU32(
  record:NativeImageControlRecord,offset:number,value:number
):void{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native image-control record is truncated');
  }
  new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).setUint32(offset,value>>>0,true);
}

export interface NativeImageControlHost extends NativeImageListSizeHost {
  setWindowPosition(
    window:number,x:number,y:number,
    width:number,height:number,flags:number
  ):void;
  isWindowVisible(window:number):boolean;
  invalidateRect(window:number,erase:boolean):void;
  updateWindow(window:number):void;
}

/**
 * Original 0x46337D image-list selection. A non-null list resizes the control
 * to the ImageList width/height plus two in both axes.
 */
export const nativeSetImageList=defineNativeFunction(
  {
    address:'0x0046337D',
    name:'FUN_0046337d',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046337d.c'
  },
  (
    record:NativeImageControlRecord,imageList:number,
    host:NativeImageControlHost
  ):void=>{
    writeU32(record,0xc,imageList);
    if(readU32(record,0xc)===0)return;
    const height=nativeImageHeight(imageList,host)+2;
    const width=nativeImageWidth(imageList,host)+2;
    host.setWindowPosition(
      readU32(record,8),0,0,width,height,6
    );
  }
);

/** Original 0x4633CF image index write and visible-control refresh. */
export const nativeSetImageIndex=defineNativeFunction(
  {
    address:'0x004633CF',
    name:'FUN_004633cf',
    status:'partial',
    evidence:'docs/native-main/pseudocode/004633cf.c'
  },
  (
    record:NativeImageControlRecord,index:number,
    host:NativeImageControlHost
  ):void=>{
    writeU32(record,0x10,index);
    if(readU32(record,0xc)===0)return;
    const window=readU32(record,8);
    if(!host.isWindowVisible(window))return;
    host.invalidateRect(window,true);
    host.updateWindow(window);
  }
);

/** Original 0x46341D two-step image-list and image-index move. */
export const nativeMoveImage=defineNativeFunction(
  {
    address:'0x0046341D',
    name:'MoveToXY',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046341d.c'
  },
  (
    record:NativeImageControlRecord,imageList:number,index:number,
    host:NativeImageControlHost
  ):void=>{
    nativeSetImageList(record,imageList,host);
    nativeSetImageIndex(record,index,host);
  }
);

export interface NativeSharedImageListState {
  count:number;
  imageList:unknown;
}

/**
 * Original 0x46CBC9 shared image-list release. A positive reference count is
 * decremented, and reaching zero destroys the image list before clearing its
 * handle. The caller's list state then resets through 0x464FEF.
 */
export const nativeReleaseSharedImageList=defineNativeFunction(
  {
    address:'0x0046CBC9',name:'FUN_0046cbc9',
    evidence:'docs/native-main/pseudocode/0046cbc9.c'
  },
  (
    shared:NativeSharedImageListState,record:NativeMenuListRecord,
    host:{
      destroyImageList(imageList:unknown):void;
      free(pointer:unknown):void;
    }
  ):void=>{
    if(shared.count>0){
      shared.count--;
      if(shared.count===0){
        host.destroyImageList(shared.imageList);
        shared.imageList=undefined;
      }
    }
    nativeResetMenuListState(record,{free:host.free});
  }
);

export interface NativeImageListCreateHost {
  acquireDC(window:unknown):unknown;
  deviceVerticalResolution(dc:unknown):number;
  createImageList(
    width:number,height:number,flags:number,initial:number,grow:number
  ):unknown;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:unknown
  ):unknown;
  releaseDC(window:unknown,dc:unknown):void;
}

/**
 * Original 0x46436D list ImageList creation. The height is the native
 * nine-point MulDiv result plus one; creation precedes LVM_SETIMAGELIST (1),
 * and the DC is released last.
 */
export const nativeCreateListImageList=defineNativeFunction(
  {
    address:'0x0046436D',name:'FUN_0046436d',
    evidence:'docs/native-main/pseudocode/0046436d.c'
  },
  (window:unknown,host:NativeImageListCreateHost):void=>{
    const dc=host.acquireDC(window);
    const height=Math.round(
      9*host.deviceVerticalResolution(dc)/0x48
    )+1;
    const imageList=host.createImageList(1,height,0,0,0);
    host.sendMessage(window,0x1003,1,imageList);
    host.releaseDC(window,dc);
  }
);
