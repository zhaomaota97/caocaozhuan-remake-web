import {expect,it} from 'vitest';
import {
  nativeCreateListImageList,
  nativeImageHeight,nativeImageWidth,nativeMoveImage,
  nativeReleaseSharedImageList,nativeSetImageIndex,nativeSetImageList
} from '../../src/native/functions/imageControl';

function record(){
  return {bytes:new Uint8Array(0x20)};
}

function write(bytes:Uint8Array,offset:number,value:number):void{
  new DataView(bytes.buffer).setUint32(offset,value,true);
}

function read(bytes:Uint8Array,offset:number):number{
  return new DataView(bytes.buffer).getUint32(offset,true);
}

it('queries ImageList width and height with zero fallback',()=>{
  expect(nativeImageWidth(7,{
    iconSize:()=>({width:16,height:18,success:true})
  })).toBe(16);
  expect(nativeImageHeight(7,{
    iconSize:()=>({width:16,height:18,success:true})
  })).toBe(18);
  expect(nativeImageWidth(8,{
    iconSize:()=>({width:16,height:18,success:false})
  })).toBe(0);
});

it('selects 0x46337D image lists and performs 0x4633CF refresh',()=>{
  const state=record();
  write(state.bytes,8,0x55);
  const calls:string[]=[];
  const host={
    iconSize:()=>({width:16,height:18,success:true}),
    setWindowPosition:(
      window:number,x:number,y:number,
      width:number,height:number,flags:number
    )=>calls.push(`size:${window}:${x}:${y}:${width}:${height}:${flags}`),
    isWindowVisible:()=>true,
    invalidateRect:(window:number,erase:boolean)=>
      calls.push(`invalidate:${window}:${erase}`),
    updateWindow:(window:number)=>calls.push(`update:${window}`)
  };
  nativeSetImageList(state,0x1234,host);
  nativeSetImageIndex(state,9,host);
  expect(calls).toEqual([
    'size:85:0:0:18:20:6','invalidate:85:true','update:85'
  ]);
  expect(read(state.bytes,0xc)).toBe(0x1234);
  expect(read(state.bytes,0x10)).toBe(9);
});

it('preserves 0x46341D MoveToXY list-before-index call order',()=>{
  const state=record();
  write(state.bytes,8,0x55);
  const calls:string[]=[];
  nativeMoveImage(state,0x1234,7,{
    iconSize:()=>{
      calls.push('icon-size');return {width:10,height:12,success:true};
    },
    setWindowPosition:()=>calls.push('resize'),
    isWindowVisible:()=>true,
    invalidateRect:()=>calls.push('invalidate'),
    updateWindow:()=>calls.push('update')
  });
  expect(calls).toEqual([
    'icon-size','icon-size','resize','invalidate','update'
  ]);
  expect(read(state.bytes,0xc)).toBe(0x1234);
  expect(read(state.bytes,0x10)).toBe(7);
});

it('releases 0x46CBC9 shared image lists at zero then resets the list',()=>{
  const shared={count:1,imageList:{id:7} as unknown};
  const state={bytes:new Uint8Array(0x24)};
  const data=new DataView(state.bytes.buffer);
  data.setUint32(0x18,0x1234,true);
  const calls:string[]=[];
  nativeReleaseSharedImageList(shared,state,{
    destroyImageList:image=>calls.push(`destroy:${String(image)}`),
    free:pointer=>calls.push(`free:${String(pointer)}`)
  });
  expect(shared).toEqual({count:0,imageList:undefined});
  expect(calls).toEqual(['destroy:[object Object]','free:4660']);
  expect(data.getUint32(0x18,true)).toBe(0);
  expect(data.getUint32(0x1c,true)).toBe(0xffffffff);
});

it('creates 0x46436D list ImageLists with the native nine-point height',()=>{
  const calls:string[]=[];
  nativeCreateListImageList('list',{
    acquireDC:window=>{
      calls.push(`dc:${String(window)}`);return 'dc';
    },
    deviceVerticalResolution:dc=>{
      calls.push(`caps:${String(dc)}`);return 96;
    },
    createImageList:(width,height,flags,initial,grow)=>{
      calls.push(`create:${width}:${height}:${flags}:${initial}:${grow}`);
      return 'images';
    },
    sendMessage:(window,message,wParam,lParam)=>
      calls.push(
        `send:${String(window)}:${message}:${wParam}:${String(lParam)}`
      ),
    releaseDC:(window,dc)=>calls.push(`release:${String(window)}:${String(dc)}`)
  });
  expect(calls).toEqual([
    'dc:list','caps:dc','create:1:13:0:0:0',
    'send:list:4099:1:images','release:list:dc'
  ]);
});
