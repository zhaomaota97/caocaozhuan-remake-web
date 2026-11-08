import {expect,it} from 'vitest';
import {
  nativeInitializeItemDetail,nativeLayoutItemAreas,
  nativeRenderEffectArea,nativeRenderHitArea
} from '../../src/native/functions/itemDetail';

function writeDword(bytes:Uint8Array,offset:number,value:number):void{
  new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
    .setUint32(offset,value,true);
}

function writeBig(bytes:Uint8Array,offset:number,value:number):void{
  new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
    .setUint32(offset,value,false);
}

function e5Resource(index:number,value:number):Uint8Array{
  const offset=0x110+(index+1)*0xc;
  const bytes=new Uint8Array(offset+1);
  bytes.fill(0x11,0x10,0x110);
  writeBig(bytes,0x110+index*0xc,1);
  writeBig(bytes,0x110+index*0xc+4,1);
  writeBig(bytes,0x110+index*0xc+8,offset);
  bytes[offset]=value;
  return bytes;
}

function detailHost(calls:string[]){
  const surface={
    count:12,current:0,handles:Array(12).fill(0),
    width:Array(12).fill(640),height:Array(12).fill(480),
    flip:Array(12).fill(0),bases:Array(12).fill(0),baseAddress:0
  };
  const draw={
    currentSurface:0,deferred:false,
    surfaceWidth:Array(12).fill(640),surfaceHeight:Array(12).fill(480),
    dirty:{x:Array(12).fill(0),y:Array(12).fill(0),
      width:Array(12).fill(0),height:Array(12).fill(0)},
    drawModes:Array(12).fill(0),
    drawMasks:Array(12).fill(0),drawValues:Array(12).fill(0),
    drawParametersA:Array(12).fill(0),drawParametersB:Array(12).fill(0)
  };
  return {
    resource:(name:string)=>{
      calls.push(`resource:${name}`);
      return name==='HITAREA.E5'?e5Resource(16,0x41):e5Resource(1,0x42);
    },
    areaDestination:(controller:{bytes:Uint8Array},kind:string)=>{
      calls.push(`destination:${kind}`);
      return controller.bytes.subarray(kind==='hit'?0x24:0x1024);
    },
    areaWindow:(kind:string)=>kind==='hit'?0x61:0x62,
    areaSize:(kind:string)=>kind==='hit'
      ?{width:16,height:8}:{width:20,height:10},
    showWindow:(window:number,command:number)=>
      calls.push(`show:${window}:${command}`),
    surfaceState:()=>surface,
    drawState:()=>draw,
    lockSurface:(index:number)=>{
      calls.push(`surface:${index}`);return 0x1000+index;
    },
    blitArea:(_controller:unknown,kind:string,width:number,height:number)=>{
      calls.push(`blit:${kind}:${width}:${height}`);
    },
    dialogItem:(_window:number,control:number)=>{
      calls.push(`item:${control}`);return control;
    },
    parent:()=>0x55,
    clientToScreen:()=>true,
    screenToClient:()=>true,
    clientRect:(window:number)=>window===0x527
      ?{left:0,top:0,right:100,bottom:60}
      :{left:0,top:0,right:120,bottom:80},
    setWindowPosition:(
      window:number,x:number,y:number,
      width:number,height:number,flags:number
    )=>calls.push(`size:${window}:${x}:${y}:${width}:${height}:${flags}`),
    setParent:(child:number,parent:number)=>
      calls.push(`parent:${child}:${parent}`),
    moveWindow:(window:number,x:number,y:number,width:number,height:number,flags:number)=>
      calls.push(`move:${window}:${x}:${y}:${width}:${height}:${flags}`),
    iconSize:()=>({width:16,height:18,success:true}),
    isWindowVisible:()=>true,
    invalidateRect:(window:number,erase:boolean)=>
      calls.push(`invalidate:${window}:${erase}`),
    updateWindow:(window:number)=>calls.push(`update:${window}`),
    allocateRegistry:()=>({head:undefined}),
    initializeRegistry:()=>calls.push('registry'),
    setWindowProc:()=>0x111,
    allocateNode:(window:number,controller:unknown)=>{
      calls.push(`bind:${window}`);return {window,controller};
    },
    itemRecord:()=>{
      const item=new Uint8Array(0x46);
      item[0xc]=0xff;item[0xd]=0xff;item[0xe]=9;item[0xf]=3;item[0x10]=4;
      return item;
    },
    itemImageList:()=>0x1234,
    effectLabel:(kind:number)=>Uint8Array.from([0x30+kind,0]),
    setDlgItemText:(_window:number,control:number,text:Uint8Array)=>
      calls.push(`text:${control}:${text[0]}`),
    setDlgItemInt:(_window:number,control:number,value:number,signed:boolean)=>
      calls.push(`int:${control}:${value}:${signed}`),
    messageBlock:()=>{
      const block=new Uint8Array(200);block[0]=0x44;return block;
    }
  } as any;
}

it('renders HitArea and EffArea through E5 and native surface order',()=>{
  const controller={bytes:new Uint8Array(0x1100)};
  const item=new Uint8Array(0x20);
  item[0xc]=0xff;item[0xd]=0xff;
  const calls:string[]=[];
  const host=detailHost(calls);
  nativeRenderHitArea(controller,item,host);
  nativeRenderEffectArea(controller,item,host);
  expect(calls).toEqual([
    'destination:hit','resource:HITAREA.E5','show:97:0',
    'surface:11','blit:hit:16:8','surface:0',
    'destination:effect','resource:EFFAREA.E5','show:98:0',
    'surface:11','blit:effect:20:10','surface:0'
  ]);
  expect(controller.bytes[0x24]).toBe(0x41);
  expect(controller.bytes[0x1024]).toBe(0x42);
});

it('lays out 0x46FE96 area controls with native centering',()=>{
  const controller={bytes:new Uint8Array(0x20)};
  writeDword(controller.bytes,4,0x55);
  const calls:string[]=[];
  nativeLayoutItemAreas(controller,detailHost(calls));
  expect(calls).toEqual([
    'item:1319','size:1319:41:25:18:10:12',
    'parent:97:1319','move:97:0:0:16:8:0',
    'item:1320','size:1320:49:34:22:12:12',
    'parent:98:1320','move:98:0:0:20:10:0',
    'show:97:5','show:98:5'
  ]);
});

it('initializes 0x46FA85 fields before rendering detail pages',()=>{
  const controller={bytes:new Uint8Array(0x2060)};
  writeDword(controller.bytes,4,0x55);
  controller.bytes[0x2024]=3;
  const calls:string[]=[];
  nativeInitializeItemDetail(controller,{},detailHost(calls));
  expect(calls.slice(0,18)).toEqual([
    'text:1315:0','text:1314:0','item:1318',
    'registry','bind:1318','size:1318:0:0:18:20:6',
    'invalidate:1318:true','update:1318',
    'text:1023:51','int:1010:9:false',
    'text:1317:68',
    'destination:hit','resource:HITAREA.E5','show:97:0',
    'surface:11','blit:hit:16:8','surface:0',
    'destination:effect'
  ]);
  expect(calls).toContain('size:1319:41:25:18:10:12');
  expect(calls.slice(-3)).toEqual(['show:97:5','show:98:5','surface:0']);
});
