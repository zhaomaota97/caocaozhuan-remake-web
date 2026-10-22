import {defineNativeFunction} from '../registry';
import {
  nativeConfigByte10,nativeBattleByte0f
} from './recordFields';
import {
  nativeRecordByte0c,nativeRecordByte0e,nativeEffectShape
} from './accessors';
import {
  nativeMoveImage,type NativeImageControlHost
} from './imageControl';
import {
  nativeBuildItemDescription,type NativeModalRecord
} from './modalDialog';
import {
  nativeBindWindowController,type NativeWindowControllerRegistry,
  type NativeWindowSubclassHost
} from './windowSubclass';
import {
  nativeOpenE5Container,nativeReadE5Resource,
  type NativeE5Container
} from './e5Container';
import {
  nativeSelectGraphicsSurface,type NativeGraphicsSurfaceState
} from './windowSurfaceState';
import {
  nativeSetSurfaceDrawMode,nativeSetSurfaceDrawParameters,
  type NativeSurfaceDrawState
} from './windowDrawingState';
import {
  nativeChildClientRect,type NativeChildRectHost,type NativeRectValue
} from './toolbarControl';

function readU32(record:NativeModalRecord,offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native item-detail record is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(offset,true);
}

function writeU32(
  record:NativeModalRecord,offset:number,value:number
):void{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native item-detail record is truncated');
  }
  new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).setUint32(offset,value>>>0,true);
}

function subRecord(
  record:NativeModalRecord,offset:number
):NativeModalRecord{
  if(offset<0||offset>=record.bytes.length){
    throw new RangeError('Native item-detail sub-record is outside the allocation');
  }
  return {bytes:record.bytes.subarray(offset)};
}

export type NativeItemAreaKind='hit'|'effect';

export interface NativeItemDetailHost extends NativeImageControlHost,
  NativeWindowSubclassHost, NativeChildRectHost {
  itemRecord(itemId:number):Uint8Array;
  itemImageList():number;
  effectLabel(kind:number):Uint8Array;
  dialogItem(window:number,control:number):number;
  setDlgItemText(window:number,control:number,text:Uint8Array):void;
  setDlgItemInt(
    window:number,control:number,value:number,signed:boolean
  ):void;
  messageBlock(index:number):Uint8Array|undefined;
  resource(name:string):Uint8Array|undefined;
  areaDestination(
    controller:NativeModalRecord,kind:NativeItemAreaKind
  ):Uint8Array;
  areaWindow(kind:NativeItemAreaKind):number;
  areaSize(kind:NativeItemAreaKind):{width:number;height:number};
  showWindow(window:number,command:number):void;
  surfaceState():NativeGraphicsSurfaceState;
  drawState():NativeSurfaceDrawState;
  lockSurface(index:number):number;
  blitArea(
    controller:NativeModalRecord,kind:NativeItemAreaKind,
    width:number,height:number,destination:Uint8Array
  ):void;
  setParent(child:number,parent:number):void;
  moveWindow(
    window:number,x:number,y:number,width:number,height:number,flags:number
  ):void;
}

function renderArea(
  controller:NativeModalRecord,kind:NativeItemAreaKind,
  resourceName:string,index:number,destination:Uint8Array,
  host:NativeItemDetailHost
):void{
  const container:NativeE5Container={
    bytes:new Uint8Array(),dictionary:new Uint8Array(0x100)
  };
  if(!nativeOpenE5Container(container,resourceName,{
    load:name=>host.resource(name)
  }))return;
  const resource=nativeReadE5Resource(container,index);
  if(resource.output){
    destination.set(
      resource.output.subarray(0,Math.min(resource.output.length,destination.length))
    );
  }
  host.showWindow(host.areaWindow(kind),0);
  const surface=host.surfaceState();
  const draw=host.drawState();
  nativeSelectGraphicsSurface(surface,0xb,host);
  draw.currentSurface=surface.current;
  nativeSetSurfaceDrawMode(draw,7);
  nativeSetSurfaceDrawParameters(draw,0,0,0);
  const size=host.areaSize(kind);
  host.blitArea(controller,kind,size.width,size.height,destination);
  nativeSelectGraphicsSurface(surface,0,host);
  draw.currentSurface=surface.current;
}

/** Original 0x46FC40 HitArea.E5 resource selection and present order. */
export const nativeRenderHitArea=defineNativeFunction(
  {
    address:'0x0046FC40',
    name:'FUN_0046fc40',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046fc40.c'
  },
  (
    controller:NativeModalRecord,itemRecord:Uint8Array,
    host:NativeItemDetailHost
  ):void=>{
    let index=nativeRecordByte0c({bytes:itemRecord});
    if(index===0xff)index=0x10;
    renderArea(
      controller,'hit','HITAREA.E5',index,
      host.areaDestination(controller,'hit'),host
    );
  }
);

/** Original 0x46FD6F EffArea.E5 resource selection and present order. */
export const nativeRenderEffectArea=defineNativeFunction(
  {
    address:'0x0046FD6F',
    name:'FUN_0046fd6f',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046fd6f.c'
  },
  (
    controller:NativeModalRecord,itemRecord:Uint8Array,
    host:NativeItemDetailHost
  ):void=>{
    let index=nativeEffectShape({bytes:itemRecord});
    if(index===0xff)index=1;
    renderArea(
      controller,'effect','EFFAREA.E5',index,
      host.areaDestination(controller,'effect'),host
    );
  }
);

function areaControlLayout(
  controller:NativeModalRecord,kind:NativeItemAreaKind,controlId:number,
  host:NativeItemDetailHost
):void{
  const window=readU32(controller,4);
  const control=host.dialogItem(window,controlId);
  const rect=nativeChildClientRect(control,host).rect;
  const size=host.areaSize(kind);
  const x=Math.trunc(
    (rect.left-2+rect.right-size.width)/2
  );
  const y=Math.trunc(
    (rect.top-2+rect.bottom-size.height)/2
  );
  host.setWindowPosition(
    control,x,y,size.width+2,size.height+2,0xc
  );
  host.setParent(host.areaWindow(kind),control);
  host.moveWindow(host.areaWindow(kind),0,0,size.width,size.height,0);
}

/** Original 0x46FE96 HitArea/EffArea control layout and parenting. */
export const nativeLayoutItemAreas=defineNativeFunction(
  {
    address:'0x0046FE96',
    name:'FUN_0046fe96',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046fe96.c'
  },
  (
    controller:NativeModalRecord,host:NativeItemDetailHost
  ):void=>{
    areaControlLayout(controller,'hit',0x527,host);
    areaControlLayout(controller,'effect',0x528,host);
    host.showWindow(host.areaWindow('hit'),5);
    host.showWindow(host.areaWindow('effect'),5);
  }
);

export type NativeItemDetailInitializeHost=NativeItemDetailHost;

/**
 * Original 0x46FA85 item-detail initialization. The selected item index is
 * byte +0x2024, the embedded image controller begins at +0x2028, and the
 * page controllers are called HitArea -> EffArea -> layout -> surface zero.
 */
export const nativeInitializeItemDetail=defineNativeFunction(
  {
    address:'0x0046FA85',
    name:'FUN_0046fa85',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046fa85.c'
  },
  (
    controller:NativeModalRecord,itemId:number,
    global:{registry?:NativeWindowControllerRegistry},
    host:NativeItemDetailInitializeHost
  ):void=>{
    const window=readU32(controller,4);
    const item=host.itemRecord(itemId);
    host.setDlgItemText(window,0x523,Uint8Array.from([0]));
    host.setDlgItemText(window,0x522,item);
    const imageController=subRecord(controller,0x2028);
    const imageWindow=host.dialogItem(window,0x526);
    const state={
      window:readU32(imageController,8),
      oldWindowProc:readU32(imageController,4),
      controller:imageController
    };
    nativeBindWindowController(global,state,imageWindow,host);
    writeU32(imageController,8,state.window);
    writeU32(imageController,4,state.oldWindowProc);
    nativeMoveImage(
      imageController,host.itemImageList(),
      nativeConfigByte10({bytes:item}),host
    );
    host.setDlgItemText(
      window,0x3ff,host.effectLabel(nativeBattleByte0f({bytes:item}))
    );
    host.setDlgItemInt(
      window,0x3f2,nativeRecordByte0e({bytes:item}),false
    );
    const description=new Uint8Array(204);
    nativeBuildItemDescription(description,itemId,host);
    host.setDlgItemText(window,0x525,description);
    nativeRenderHitArea(controller,item,host);
    nativeRenderEffectArea(controller,item,host);
    nativeLayoutItemAreas(controller,host);
    nativeSelectGraphicsSurface(host.surfaceState(),0,host);
  }
);
