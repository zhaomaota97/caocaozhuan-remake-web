import {defineNativeFunction} from '../registry';
import {
  nativeDialogDword04,nativeDialogDword08,nativeDialogDword14,
  nativeDialogDword18,nativeDialogDword34,nativeDialogDword38,
  nativeDialogSetDword04b,nativeDialogSetDword08b
} from './recordFields';
import {nativeClearStrategyCursor} from './strategyPresentation';
import {nativeSetPaneBorders} from './mfcWindowState';

export interface NativeSmallMapUnit {
  x:number;
  y:number;
  affiliation:number;
  flags:number;
  active:boolean;
}

export interface NativeSmallMapPaintHost {
  setInk(mode:number,color:number,secondary:number):void;
  drawRectangle(
    left:number,top:number,right:number,bottom:number,operation:number
  ):void;
  selectSurface(index:number):void;
  setRenderMode(mode:number):void;
}

/**
 * Original 0x44A436 small-map unit overlay.
 *
 * Actor status class +0x0C must be 2. Affiliation +0x05 selects palette
 * 0x2A, 0xAD or 0xAC, falling back to 0xAC outside 0..2. Each minimap token is
 * a five-by-five rectangle. Player tokens with both +0x0D bits 2 and 4 also
 * receive the native 3x3 palette-0x2E marker.
 */
export const nativePaintSmallMapUnits=defineNativeFunction(
  {
    address:'0x0044A436',name:'FUN_0044a436',
    evidence:'docs/native-main/pseudocode/0044a436.c'
  },
  (
    units:readonly NativeSmallMapUnit[],
    originX:number,originY:number,
    host:NativeSmallMapPaintHost
  ):void=>{
    host.selectSurface(3);
    host.setRenderMode(7);
    for(const unit of units){
      if(!unit.active)continue;
      const affiliation=unit.affiliation<4?unit.affiliation:0;
      const color=affiliation===0
        ?0x2a
        :affiliation===1?0xad:0xac;
      host.setInk(4,color,0);
      const left=unit.x*6+originX;
      const top=unit.y*6+originY;
      host.drawRectangle(left,top,left+4,top+4,0);
      if(color!==0x2a)continue;
      if((unit.flags&2)!==2||(unit.flags&4)!==4)continue;
      host.setInk(4,0x2e,0);
      host.drawRectangle(left+1,top+1,left+3,top+3,0);
    }
    host.setInk(4,0x1f,0);
    host.selectSurface(0);
  }
);

export interface NativeSmallMapViewportState {
  visible:boolean;
  left:number;
  top:number;
  right:number;
  bottom:number;
}

export interface NativeSmallMapViewportHost {
  drawBorder(
    left:number,top:number,right:number,bottom:number,
    operation:number
  ):void;
  selectSurface(index:number):void;
  setRenderMode(mode:number):void;
}

function readU32(bytes:Uint8Array,offset:number):number{
  if(offset+4>bytes.length){
    throw new RangeError(`Native small-map dword +0x${offset.toString(16)} is missing`);
  }
  return (
    bytes[offset]|(bytes[offset+1]<<8)|
    (bytes[offset+2]<<16)|(bytes[offset+3]<<24)
  )>>>0;
}

function writeU32(bytes:Uint8Array,offset:number,value:number):void{
  if(offset+4>bytes.length){
    throw new RangeError(`Native small-map dword +0x${offset.toString(16)} is missing`);
  }
  new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
    .setUint32(offset,value>>>0,true);
}

function readI32(bytes:Uint8Array,offset:number):number{
  return readU32(bytes,offset)|0;
}

export interface NativeSmallMapDragState {
  bytes:Uint8Array;
}

export interface NativeSmallMapDragHost {
  setCapture(window:unknown):void;
}

/**
 * Original 0x460D59 small-map drag reset. It clears the four active/start/
 * current dwords, copies the CPane selection and bound rectangles, derives
 * their extents, samples the two origin bytes at +0x508/+0x509 and expands the
 * viewport cell dimensions through the native `*6/0x30` rule.
 */
export const nativeResetSmallMapDrag=defineNativeFunction(
  {
    address:'0x00460D59',name:'FUN_00460d59',
    evidence:'docs/native-main/pseudocode/00460d59.c'
  },
  (
    state:NativeSmallMapDragState,
    configuration:{bytes:Uint8Array},
    view:{bytes:Uint8Array}
  ):void=>{
    if(state.bytes.length<0x50||configuration.bytes.length<0x51c){
      throw new RangeError('Native small-map drag record is truncated');
    }
    writeU32(state.bytes,0x10,0);
    writeU32(state.bytes,0x14,0);
    writeU32(state.bytes,0x8,0);
    writeU32(state.bytes,0xc,0);
    for(let index=0;index<4;index++){
      writeU32(
        state.bytes,0x38+index*4,
        readI32(configuration.bytes,0x50c+index*4)
      );
    }
    for(let index=0;index<4;index++){
      writeU32(
        state.bytes,0x28+index*4,
        readI32(configuration.bytes,0x508+index*4)
      );
    }
    writeU32(
      state.bytes,0x48,
      readI32(state.bytes,0x30)-readI32(state.bytes,0x28)
    );
    writeU32(
      state.bytes,0x4c,
      readI32(state.bytes,0x34)-readI32(state.bytes,0x2c)
    );
    writeU32(state.bytes,0x18,configuration.bytes[0x508]!);
    writeU32(state.bytes,0x1c,configuration.bytes[0x509]!);
    writeU32(
      state.bytes,0x20,
      readI32(state.bytes,0x18)-1
        +Math.trunc((nativeDialogDword34(view)*6)/0x30)
    );
    writeU32(
      state.bytes,0x24,
      readI32(state.bytes,0x1c)-1
        +Math.trunc((nativeDialogDword38(view)*6)/0x30)
    );
    writeU32(state.bytes,0,0);
  }
);

/**
 * Original 0x461C20 drag-object constructor. The native mode field +0x04 is
 * set to one before the common reset runs.
 */
export const nativeInitializeSmallMapDrag=defineNativeFunction(
  {
    address:'0x00461C20',name:'FUN_00461c20',
    evidence:'docs/native-main/pseudocode/00461c20.c'
  },
  (
    state:NativeSmallMapDragState,
    configuration:{bytes:Uint8Array},
    view:{bytes:Uint8Array}
  ):NativeSmallMapDragState=>{
    writeU32(state.bytes,4,1);
    nativeResetSmallMapDrag(state,configuration,view);
    return state;
  }
);

/**
 * Original 0x460CB1 small-map drag start. The reset always runs first. A
 * point outside the CPane bounds triggers a second reset; a valid point
 * captures the window, records the start position and sets the active dword.
 */
export const nativeBeginSmallMapDrag=defineNativeFunction(
  {
    address:'0x00460CB1',name:'FUN_00460cb1',
    evidence:'docs/native-main/pseudocode/00460cb1.c'
  },
  (
    state:NativeSmallMapDragState,
    configuration:{bytes:Uint8Array},
    view:{bytes:Uint8Array},
    window:unknown,
    point:number,
    host:NativeSmallMapDragHost
  ):void=>{
    nativeResetSmallMapDrag(state,configuration,view);
    const x=point&0xffff,y=(point>>>16)&0xffff;
    writeU32(state.bytes,0x10,x);
    writeU32(state.bytes,0x14,y);
    if(
      x<readI32(state.bytes,0x28)||readI32(state.bytes,0x30)<x
      ||y<readI32(state.bytes,0x2c)||readI32(state.bytes,0x34)<y
    ){
      nativeResetSmallMapDrag(state,configuration,view);
      return;
    }
    host.setCapture(window);
    writeU32(state.bytes,0x8,x);
    writeU32(state.bytes,0xc,y);
    writeU32(state.bytes,0,1);
  }
);

export interface NativeSmallMapDragFrameHost {
  releaseCapture(window:unknown):void;
  eraseSelectionFrame(
    left:number,top:number,right:number,bottom:number
  ):void;
  drawSelectionFrame(
    left:number,top:number,right:number,bottom:number
  ):void;
  refresh(mode:number):void;
}

/**
 * Original 0x460EC2 active drag update. Horizontal and vertical deltas are
 * truncated to six-pixel cells, the viewport rectangle is clamped to the
 * native bounds, and the previous/new rectangles are redrawn in native order.
 * Crossing the bounds erases the new frame, resets the drag state, draws the
 * reset frame and releases capture.
 */
export const nativeMoveSmallMapDrag=defineNativeFunction(
  {
    address:'0x00460EC2',name:'FUN_00460ec2',
    evidence:'docs/native-main/pseudocode/00460ec2.c'
  },
  (
    state:NativeSmallMapDragState,
    configuration:{bytes:Uint8Array},
    view:{bytes:Uint8Array},
    window:unknown,
    point:number,
    host:NativeSmallMapDragFrameHost
  ):void=>{
    if(readI32(state.bytes,0)===0)return;
    const x=point&0xffff,y=(point>>>16)&0xffff;
    writeU32(state.bytes,0x10,x);
    writeU32(state.bytes,0x14,y);
    if(
      readI32(state.bytes,0x8)!==x
      ||readI32(state.bytes,0xc)!==y
    ){
      host.refresh(3);
      host.eraseSelectionFrame(
        readI32(state.bytes,0x38),readI32(state.bytes,0x3c),
        readI32(state.bytes,0x40),readI32(state.bytes,0x44)
      );
      let left=readI32(state.bytes,0x28)
        +Math.trunc((x-readI32(state.bytes,0x8))/6)*6;
      let right=readI32(state.bytes,0x30)
        +Math.trunc((x-readI32(state.bytes,0x8))/6)*6;
      if(left<readI32(state.bytes,0x18)){
        left=readI32(state.bytes,0x18);
        right=left+readI32(state.bytes,0x48);
      }else if(readI32(state.bytes,0x20)<right){
        right=readI32(state.bytes,0x20);
        left=right-readI32(state.bytes,0x48);
      }
      let top=readI32(state.bytes,0x2c)
        +Math.trunc((y-readI32(state.bytes,0xc))/6)*6;
      let bottom=readI32(state.bytes,0x34)
        +Math.trunc((y-readI32(state.bytes,0xc))/6)*6;
      if(top<readI32(state.bytes,0x1c)){
        top=readI32(state.bytes,0x1c);
        bottom=top+readI32(state.bytes,0x4c);
      }else if(readI32(state.bytes,0x24)<bottom){
        bottom=readI32(state.bytes,0x24);
        top=bottom-readI32(state.bytes,0x4c);
      }
      writeU32(state.bytes,0x38,left);
      writeU32(state.bytes,0x3c,top);
      writeU32(state.bytes,0x40,right);
      writeU32(state.bytes,0x44,bottom);
      host.drawSelectionFrame(left,top,right,bottom);
      if(
        x<readI32(state.bytes,0x18)||readI32(state.bytes,0x20)<x
        ||y<readI32(state.bytes,0x1c)||readI32(state.bytes,0x24)<y
      ){
        host.eraseSelectionFrame(left,top,right,bottom);
        nativeResetSmallMapDrag(state,configuration,view);
        host.drawSelectionFrame(
          readI32(state.bytes,0x38),readI32(state.bytes,0x3c),
          readI32(state.bytes,0x40),readI32(state.bytes,0x44)
        );
        host.releaseCapture(window);
      }
    }
    host.refresh(0);
  }
);

export interface NativeSmallMapDragEndHost
  extends NativeSmallMapDragHost {
  releaseCapture(window:unknown):void;
  refresh(mode:number):void;
}

/**
 * Original 0x461157 drag completion. The battle cursor is cleared before
 * CPane borders and view-origin dwords are committed; drag state is then
 * reset, capture released and the native surface refreshed.
 */
export const nativeEndSmallMapDrag=defineNativeFunction(
  {
    address:'0x00461157',name:'FUN_00461157',
    evidence:'docs/native-main/pseudocode/00461157.c'
  },
  (
    state:NativeSmallMapDragState,
    configuration:{bytes:Uint8Array},
    view:{bytes:Uint8Array},
    window:unknown,
    host:NativeSmallMapDragEndHost
  ):void=>{
    if(readI32(state.bytes,0)!==0){
      nativeClearStrategyCursor({
        record:view.bytes,
        applyMove:()=>{},
        flushCursor:()=>{}
      });
      nativeSetPaneBorders(configuration,{
        left:readI32(state.bytes,0x38),
        top:readI32(state.bytes,0x3c),
        right:readI32(state.bytes,0x40),
        bottom:readI32(state.bytes,0x44)
      });
      nativeDialogSetDword04b(view,Math.trunc(
        (readI32(state.bytes,0x38)-configuration.bytes[0x508]!)*0x30/6
      ));
      nativeDialogSetDword08b(view,Math.trunc(
        (readI32(state.bytes,0x3c)-configuration.bytes[0x509]!)*0x30/6
      ));
      nativeResetSmallMapDrag(state,configuration,view);
      host.releaseCapture(window);
    }
    host.refresh(0);
  }
);

/**
 * Original 0x44A6DB viewport-rectangle update. Camera and view dimensions are
 * mapped from six-pixel minimap cells; the previous rectangle is erased
 * before the current one is committed when visible.
 */
export const nativeUpdateSmallMapViewport=defineNativeFunction(
  {
    address:'0x0044A6DB',name:'FUN_0044a6db',
    evidence:'docs/native-main/pseudocode/0044a6db.c'
  },
  (
    view:{bytes:Uint8Array},
    originX:number,originY:number,
    state:NativeSmallMapViewportState,
    host:NativeSmallMapViewportHost
  ):void=>{
    host.selectSurface(3);
    host.setRenderMode(7);
    if(state.visible){
      host.drawBorder(
        state.left,state.top,state.right,state.bottom,1
      );
    }
    state.left=Math.trunc((nativeDialogDword04(view)*6)/0x30)+originX;
    state.top=Math.trunc((nativeDialogDword08(view)*6)/0x30)+originY;
    state.right=state.left-1
      +Math.trunc((nativeDialogDword14(view)*6)/0x30);
    state.bottom=state.top-1
      +Math.trunc((nativeDialogDword18(view)*6)/0x30);
    host.drawBorder(
      state.left,state.top,state.right,state.bottom,0
    );
    state.visible=true;
    host.selectSurface(0);
  }
);

export interface NativeSmallMapRenderHost
  extends NativeSmallMapPaintHost,NativeSmallMapViewportHost {
  beginLayer():void;
  drawMap(
    x:number,y:number,width:number,height:number
  ):void;
  endLayer():void;
  activateMainWindow():void;
}

/**
 * Original 0x44A88A complete small-map render transaction.
 *
 * The extracted Smlmap bitmap and draw surfaces are host sinks, while surface
 * selection, mode 7, ink values, map cell scaling, unit overlay, viewport
 * update and layer close order match the native function.
 */
export const nativeRenderSmallMap=defineNativeFunction(
  {
    address:'0x0044A88A',name:'FUN_0044a88a',
    evidence:'docs/native-main/pseudocode/0044a88a.c'
  },
  (
    view:{bytes:Uint8Array},
    originX:number,originY:number,
    units:readonly NativeSmallMapUnit[],
    viewport:NativeSmallMapViewportState,
    host:NativeSmallMapRenderHost
  ):void=>{
    const mapWidth=Math.trunc((nativeDialogDword34(view)/0x30)*6);
    const mapHeight=Math.trunc((nativeDialogDword38(view)/0x30)*6);
    host.selectSurface(3);
    host.setRenderMode(7);
    host.setInk(0,0x12,0);
    host.beginLayer();
    host.drawMap(originX,originY,mapWidth,mapHeight);
    nativePaintSmallMapUnits(units,originX,originY,host);
    viewport.visible=false;
    nativeUpdateSmallMapViewport(
      view,originX,originY,viewport,host
    );
    host.selectSurface(3);
    host.endLayer();
    host.selectSurface(0);
    host.setInk(4,0x12,0);
    host.activateMainWindow();
  }
);

export interface NativeSmallMapVisibilityState {
  windows:ArrayLike<unknown>;
  commandWindow:unknown;
}

export interface NativeSmallMapVisibilityHost {
  showWindow(window:unknown,visible:boolean):void;
  sendCommand(
    window:unknown,message:number,wParam:number,lParam:number
  ):void;
  refresh():void;
}

/**
 * Original 0x4607FF battle-window close path. Slots 0..0x14 are walked in
 * order; slot 2 receives the SmallMap close command while all other slots are
 * hidden, then the native surface refresh runs.
 */
export const nativeHideSmallMapWindows=defineNativeFunction(
  {
    address:'0x004607FF',name:'FUN_004607ff',
    evidence:'docs/native-main/pseudocode/004607ff.c'
  },
  (
    state:NativeSmallMapVisibilityState,
    host:NativeSmallMapVisibilityHost
  ):void=>{
    if(state.windows.length<0x15){
      throw new RangeError('Native small-map window table is truncated');
    }
    for(let index=0;index<0x15;index++){
      if(index===2){
        host.sendCommand(state.commandWindow,0x111,0x9cbd,0);
      }else{
        host.showWindow(state.windows[index],false);
      }
    }
    host.refresh();
  }
);

export interface NativeWorkArea {
  left:number;
  top:number;
  right:number;
  bottom:number;
}

export interface NativeWorkAreaClientSizeHost {
  workArea():NativeWorkArea|undefined;
  systemMetric(index:number):number;
}

/**
 * Original 0x47EC2B work-area client extent. The menu and caption heights are
 * removed from the vertical extent after reading SPI_GETWORKAREA.
 */
export const nativeWorkAreaClientSize=defineNativeFunction(
  {
    address:'0x0047EC2B',name:'FUN_0047ec2b',
    evidence:'docs/native-main/pseudocode/0047ec2b.c'
  },
  (host:NativeWorkAreaClientSizeHost):{width:number;height:number}=>{
    const area=host.workArea();
    if(area===undefined){
      return{
        width:host.systemMetric(0),
        height:host.systemMetric(1)
          -(host.systemMetric(0x0f)+host.systemMetric(4))
      };
    }
    return{
      width:area.right-area.left,
      height:area.bottom-area.top
        -(host.systemMetric(0x0f)+host.systemMetric(4))
    };
  }
);

export interface NativeSmallMapWindowState {
  x:number;
  y:number;
}

export interface NativeSmallMapWindowHost
  extends NativeWorkAreaClientSizeHost {
  clientToScreen(point:NativeBattleCellPoint):NativeBattleCellPoint;
  smallMapStyle():number;
  adjustWindowRect(
    rect:NativeWorkArea,style:number,menu:boolean
  ):NativeWorkArea;
  moveWindow(
    x:number,y:number,width:number,height:number
  ):void;
  smallMapClientHeight():number;
  textMetricsHeight():number;
  loadSmallMap(mapIndex:number):void;
}

export interface NativeBattleCellPoint {
  x:number;
  y:number;
}

/**
 * Original 0x44A971 small-map window initialization and resource load.
 *
 * Window placement begins at the main client's right edge. The map image size
 * is `(pixelWidth - 1) * 6 / 0x30` in both axes before AdjustWindowRect. If
 * the resulting client is shorter than `mapPixelHeight / 8`, the native text
 * metric height is added and the window is moved again.
 */
export const nativeInitializeSmallMapWindow=defineNativeFunction(
  {
    address:'0x0044A971',name:'FUN_0044a971',
    evidence:'docs/native-main/pseudocode/0044a971.c'
  },
  (
    view:{bytes:Uint8Array},
    mapIndex:number,
    state:NativeSmallMapWindowState,
    host:NativeSmallMapWindowHost
  ):NativeWorkArea=>{
    const work=nativeWorkAreaClientSize(host);
    const point=host.clientToScreen({
      x:nativeDialogDword14(view),y:0
    });
    let rect:NativeWorkArea={
      left:0,top:0,
      right:Math.trunc(
        ((nativeDialogDword34(view)-1)*6)/0x30
      ),
      bottom:Math.trunc(
        ((nativeDialogDword38(view)-1)*6)/0x30
      )
    };
    rect=host.adjustWindowRect(rect,host.smallMapStyle(),false);
    const width=rect.right-rect.left+1;
    let height=rect.bottom-rect.top+1;
    if(work.width<point.x+width+1){
      point.x=(rect.left-rect.right)-1+work.width;
    }
    state.x=0;
    state.y=0;
    host.moveWindow(point.x,point.y,width,height);
    if(
      host.smallMapClientHeight()+1
      <Math.trunc(nativeDialogDword38(view)/8)
    ){
      height+=host.textMetricsHeight();
      host.moveWindow(point.x,point.y,width,height);
    }
    host.loadSmallMap(mapIndex);
    return{
      left:point.x,top:point.y,
      right:point.x+width,bottom:point.y+height
    };
  }
);
