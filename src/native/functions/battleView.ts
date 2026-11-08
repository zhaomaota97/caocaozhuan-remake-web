import {defineNativeFunction} from '../registry';
import {
  nativeDialogDword04,nativeDialogDword08,
  nativeDialogDword04b,nativeDialogDword08b,
  nativeDialogDword14,nativeDialogDword18,
  nativeDialogDword34,nativeDialogDword38,nativeDialogDword40,
  nativeDialogDword50,nativeDialogSetDword04b,
  nativeDialogSetDword08b,nativeDialogSetDword14,
  nativeDialogSetDword18,nativeDialogSetDword50
} from './recordFields';
import {nativeReadFirstDwordAlt} from './miscNativeFunctions';
import {
  nativeCameraSetPosition,type NativeCamera
} from './camera';

export interface NativeBattleViewState {
  bytes:Uint8Array;
  x:number;
  y:number;
  width:number;
  height:number;
  cellWidth:number;
  cellHeight:number;
}

/** Original 0x453E97 pending-view flag getter. */
export const nativeBattleViewPending=(state:NativeBattleViewState):boolean=>
  nativeDialogDword50(state)!==0;

/** Original 0x453E81 pending-view flag setter. */
export const nativeSetBattleViewPending=(
  state:NativeBattleViewState,pending:boolean
):void=>{
  nativeDialogSetDword50(state,pending?1:0);
};

export interface NativeBattlefieldDrawHost {
  drawBattlefield(
    x:number,y:number,width:number,height:number
  ):void;
}

/** Original 0x453B48 draw the supplied battlefield rectangle. */
export const nativeDrawBattlefieldView=defineNativeFunction(
  {
    address:'0x00453B48',name:'FUN_00453b48',
    evidence:'docs/native-main/pseudocode/00453b48.c'
  },
  (
    _state:NativeBattleViewState,
    x:number,y:number,width:number,height:number,
    host:NativeBattlefieldDrawHost
  ):void=>{
    host.drawBattlefield(x,y,width,height);
  }
);

/** Original 0x453B13 draw the complete cell viewport. */
export const nativeDrawBattlefieldCells=defineNativeFunction(
  {
    address:'0x00453B13',name:'FUN_00453b13',
    evidence:'docs/native-main/pseudocode/00453b13.c'
  },
  (
    state:NativeBattleViewState,host:NativeBattlefieldDrawHost
  ):void=>{
    host.drawBattlefield(
      0,0,
      Math.trunc(state.cellWidth/0x30),
      Math.trunc(state.cellHeight/0x30)
    );
  }
);

export interface NativeMapTileDrawHost {
  beginDrawing():void;
  tileAt(resourceOffset:number):unknown;
  drawTile(
    source:unknown,x:number,y:number,width:number,height:number
  ):void;
  endDrawing():void;
}

/**
 * Original 0x4036F9 viewport-tile draw. Camera offsets at view +0x04/+0x08
 * select a 0x900-byte tile from the map bank before the 0x30-square blit at
 * `(x*0x30, y*0x30+0x38)`.
 */
export const nativeDrawBattlefieldTile=defineNativeFunction(
  {
    address:'0x004036F9',
    name:'FUN_004036f9',
    evidence:'docs/native-main/pseudocode/004036f9.c'
  },
  (
    view:NativeBattleViewState,x:number,y:number,mapWidth:number,
    host:NativeMapTileDrawHost
  ):void=>{
    const cameraX=nativeDialogDword04b(view);
    const cameraY=nativeDialogDword08b(view);
    host.beginDrawing();
    const index=(
      x+Math.trunc(cameraX/0x30)
      +(y+Math.trunc(cameraY/0x30))*mapWidth
    )*0x900;
    host.drawTile(
      host.tileAt(index),x*0x30,y*0x30+0x38,0x30,0x30
    );
    host.endDrawing();
  }
);

export interface NativeMouseWheelViewportHost {
  sendScroll(message:number,wParam:number,lParam:number):void;
  refreshPendingView:NativeBattleViewRefreshHost;
  camera:NativeCamera;
  invalidate(window:unknown):void;
  update(window:unknown):void;
}

/**
 * Original 0x47BF83 mouse-wheel viewport update. It forwards the wheel
 * message, flushes a pending view, adjusts the native client width/height by
 * the wheel deltas, clamps at the right/bottom bounds, commits the camera in
 * whole cells and invalidates the full window.
 */
export const nativeHandleMouseWheelViewport=defineNativeFunction(
  {
    address:'0x0047BF83',
    name:'FUN_0047bf83',
    evidence:'docs/native-main/pseudocode/0047bf83.c'
  },
  (
    window:unknown,wParam:number,lParam:number,
    view:NativeBattleViewState,host:NativeMouseWheelViewportHost
  ):void=>{
    host.sendScroll(5,wParam,lParam);
    if(nativeReadFirstDwordAlt(view)===0)return;
    if(nativeDialogDword50(view)!==0){
      nativeRefreshPendingBattleView(view,host.refreshPendingView);
    }
    const low=lParam&0xffff,high=(lParam>>>16)&0xffff;
    nativeDialogSetDword14(view,low);
    nativeDialogSetDword18(
      view,(high-nativeDialogDword40(view))>>>0
    );
    const widthLimit=nativeDialogDword34(view);
    const heightLimit=nativeDialogDword38(view);
    const width=nativeDialogDword04(view);
    if(widthLimit<(width+low)>>>0){
      nativeDialogSetDword04b(
        view,(widthLimit-low)>>>0
      );
    }
    const height=nativeDialogDword08(view);
    const highDelta=(high-0x38)>>>0;
    if(heightLimit<(height+highDelta)>>>0){
      nativeDialogSetDword08b(
        view,(heightLimit-highDelta)>>>0
      );
    }
    nativeCameraSetPosition(
      host.camera,
      Math.trunc(nativeDialogDword04(view)/0x30),
      Math.trunc(nativeDialogDword08(view)/0x30),
      0
    );
    host.invalidate(window);
    host.update(window);
  }
);

export interface NativeBattleViewRefreshHost
  extends NativeBattlefieldDrawHost {
  beginDrawing():void;
  clearBattlefield(mode:number):void;
  endDrawing():void;
}

/**
 * Original 0x453E32 pending refresh transaction. The flag is tested first,
 * then cleared before drawing, and the transaction always closes after the
 * view and background callbacks.
 */
export const nativeRefreshPendingBattleView=defineNativeFunction(
  {
    address:'0x00453E32',name:'FUN_00453e32',
    evidence:'docs/native-main/pseudocode/00453e32.c'
  },
  (
    state:NativeBattleViewState,host:NativeBattleViewRefreshHost
  ):void=>{
    if(!nativeBattleViewPending(state))return;
    host.beginDrawing();
    nativeSetBattleViewPending(state,false);
    host.clearBattlefield(0);
    if(state.bytes.length<0x48){
      throw new RangeError('Native battlefield view rectangle is truncated');
    }
    nativeDrawBattlefieldView(
      state,
      state.bytes[0x44]!,state.bytes[0x45]!,
      state.bytes[0x46]!,state.bytes[0x47]!,
      host
    );
    host.endDrawing();
  }
);

export interface NativeUnitCellRefreshHost {
  drawCells(x:number,y:number,width:number,height:number):void;
}

function signedByte(value:number):number{
  return value>0x7f?value-0x100:value;
}

export interface NativeBattleViewportCoordinateHost {
  objectRecord(objectId:number):{bytes:Uint8Array};
}

/**
 * Original 0x44FC4B battle-viewport coordinate projection.
 *
 * The low x/high y bytes are translated by the view origin in 48-pixel cells.
 * For the 0xFF object selector, only the raw offset is reported. Otherwise the
 * selected object's +6 coordinate word drives the native horizontal/vertical
 * correction loop.
 */
export const nativeProjectBattleViewportCoordinate=defineNativeFunction(
  {
    address:'0x0044FC4B',
    name:'FUN_0044fc4b',
    evidence:'docs/native-main/pseudocode/0044fc4b.c'
  },
  (
    screenCoordinate:number,width:number,height:number,objectId:number,
    view:{bytes:Uint8Array},host:NativeBattleViewportCoordinateHost
  ):number=>{
    const cameraCellX=Math.trunc(nativeDialogDword04b(view)/0x30);
    const cameraCellY=Math.trunc(nativeDialogDword08b(view)/0x30);
    let x=((screenCoordinate&0xff)-cameraCellX)&0xff;
    let y=(((screenCoordinate>>>8)&0xff)-cameraCellY)&0xff;
    const oldX=x,oldY=y;
    const halfWidth=Math.trunc(nativeDialogDword14(view)/0x60)&0xff;
    const halfHeight=Math.trunc(nativeDialogDword18(view)/0x60)&0xff;
    const step=signedByte(width&0xff);
    if((objectId&0xff)===0xff){
      x=(x+(x<halfWidth?1:-step))&0xff;
      y=(y+(y<halfHeight?0:-(height-1)))&0xff;
      return x|(y<<8);
    }

    const object=host.objectRecord(objectId&0xff);
    if(object.bytes.length<8){
      throw new RangeError('Native viewport object record is truncated');
    }
    const targetX=(object.bytes[6]!-cameraCellX)&0xff;
    const targetY=(object.bytes[7]!-cameraCellY)&0xff;
    x=(x+(oldX<halfWidth?1:-step))&0xff;
    y=(y+(oldY<halfHeight?0:-(height-1)))&0xff;
    const byteWidth=width&0xff,byteHeight=height&0xff;
    if(
      x<=targetX&&targetX<x+byteWidth
      &&y<=targetY&&targetY<y+byteHeight
    ){
      if(oldX<halfWidth&&byteWidth<=oldX){
        x=(x-(step+1))&0xff;
      }else if(
        halfWidth<=oldX
        &&byteWidth<Math.trunc(nativeDialogDword14(view)/0x30)-oldX
      ){
        x=(x+step+1)&0xff;
      }
      coordinateLoop: for(;;){
        while(true){
          if(
            targetX<x||x+byteWidth<=targetX
            ||targetY<y||y+byteHeight<=targetY
          )break coordinateLoop;
          if(halfHeight<=oldY)break;
          y=(y+1)&0xff;
          if(
            Math.trunc(nativeDialogDword18(view)/0x30)<=y+byteHeight
          )break coordinateLoop;
        }
        y=(y-1)&0xff;
        if(y===0)break;
      }
    }
    return x|(y<<8);
  }
);

/** Original 0x43FCC9 refresh the selected active unit's 48x48 cell. */
export const nativeRefreshUnitCell=defineNativeFunction(
  {
    address:'0x0043FCC9',name:'FUN_0043fcc9',
    evidence:'docs/native-main/pseudocode/0043fcc9.c'
  },
  (
    unit:{bytes:Uint8Array},view:{bytes:Uint8Array},
    host:NativeUnitCellRefreshHost
  ):void=>{
    if(unit.bytes[0x0c]!==2)return;
    if(unit.bytes[6]===undefined||unit.bytes[7]===undefined){
      throw new RangeError('Native unit cell record is truncated');
    }
    const cameraY=signedByte(Math.trunc(nativeDialogDword08b(view)/0x30)&255);
    const relativeY=(signedByte(unit.bytes[7]!)-cameraY)&255;
    const cameraX=signedByte(Math.trunc(nativeDialogDword04b(view)/0x30)&255);
    const relativeX=(signedByte(unit.bytes[6]!)-cameraX)&255;
    host.drawCells(relativeX,relativeY,1,1);
  }
);
