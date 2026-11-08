import {defineNativeFunction} from '../registry';
import {
  nativeCameraSetPosition,type NativeCamera
} from './camera';
import {
  nativeRefreshPendingBattleView,
  type NativeBattleViewRefreshHost,type NativeBattleViewState
} from './battleView';
import {
  nativeMenuTextMouseAction,type NativeMenuDrawPacingHost
} from './menuDialog';
import {nativeScheduleWait,nativeWaitForTimer} from './clock';

export interface NativeBattleEdgeScrollHost {
  view:NativeBattleViewState;
  camera:NativeCamera;
  mapWidth:number;
  mapHeight:number;
  clientRect:{left:number;top:number;right:number;bottom:number};
  popupUnderCursor():boolean;
  activeWindowIsMain():boolean;
  direction:{value:number};
  menu:NativeMenuDrawPacingHost;
  refreshViewHost:NativeBattleViewRefreshHost;
  setCursorMode(mode:number):void;
}

function readI32(view:NativeBattleViewState,offset:number):number{
  if(offset+4>view.bytes.length){
    throw new RangeError(`Native edge-scroll dword +0x${offset.toString(16)} is missing`);
  }
  return new DataView(
    view.bytes.buffer,view.bytes.byteOffset,view.bytes.byteLength
  ).getInt32(offset,true);
}

function writeI32(
  view:NativeBattleViewState,offset:number,value:number
):void{
  if(offset+4>view.bytes.length){
    throw new RangeError(`Native edge-scroll dword +0x${offset.toString(16)} is missing`);
  }
  new DataView(
    view.bytes.buffer,view.bytes.byteOffset,view.bytes.byteLength
  ).setInt32(offset,value|0,true);
}

/**
 * Original 0x454709 cursor-edge camera scroll.
 *
 * The function resolves top-left/bottom-right edge bands from the native view
 * rectangle, combines them into the original cursor codes, applies the
 * click-speed multiplier, clamps camera cells to the map, refreshes the
 * pending battlefield view, commits `0x454B7E` and waits two ticks.
 */
export const nativeScrollBattlefieldAtEdges454709=defineNativeFunction(
  {
    address:'0x00454709',
    name:'FUN_00454709',
    evidence:
      'docs/native-main/pseudocode/00454709.c; exact four edge bands, ' +
      'direction combination, multiplier and refresh/timer order'
  },
  (host:NativeBattleEdgeScrollHost):0|1=>{
    const view=host.view;
    const mouseX=readI32(view,0x1b70);
    const mouseY=readI32(view,0x1b74);
    const client=host.clientRect;
    if(host.popupUnderCursor()){
      host.setCursorMode(0x0c);
      return 0;
    }
    if(
      client.left<mouseX&&mouseX<client.right
      &&3<mouseY&&mouseY<readI32(view,0x40)
    ){
      host.setCursorMode(0x0c);
      return 0;
    }
    if(!host.activeWindowIsMain())return 0;

    const viewX=readI32(view,0x3c);
    const viewY=readI32(view,0x40);
    const viewportWidth=readI32(view,0x14);
    const viewportHeight=readI32(view,0x18);
    let vertical=0,horizontal=0;
    if(
      viewX<=mouseX&&mouseX<viewX+0x30
      &&viewY<=mouseY&&mouseY<viewY+viewportHeight
      &&readI32(view,4)>0
    )vertical=6;
    if(
      viewY<=mouseY&&mouseY<viewY+0x30
      &&viewX<=mouseX&&mouseX<viewX+viewportWidth
      &&readI32(view,8)>0
    )horizontal=4;
    if(
      viewX-0x30+viewportWidth<=mouseX&&mouseX<viewX+viewportWidth
      &&viewY<=mouseY&&mouseY<viewY+viewportHeight
      &&readI32(view,4)<host.mapWidth*0x30-viewportWidth
    )vertical=2;
    if(
      viewY-0x30+viewportHeight<=mouseY&&mouseY<viewY+viewportHeight
      &&viewX<=mouseX&&mouseX<viewX+viewportWidth
      &&readI32(view,8)<host.mapHeight*0x30-viewportHeight
    )horizontal=8;

    let cursorMode=0;
    if(vertical===0)cursorMode=horizontal;
    else if(horizontal===0)cursorMode=vertical;
    else if(horizontal===8&&vertical===2)cursorMode=9;
    else cursorMode=Math.trunc((vertical+horizontal)/2);
    host.setCursorMode(cursorMode);
    host.direction.value=cursorMode&0xff;

    let cellX=Math.trunc(readI32(view,4)/0x30);
    let cellY=Math.trunc(readI32(view,8)/0x30);
    const speed=nativeMenuTextMouseAction(host.menu)===1?8:1;
    let moved=0;
    if(cursorMode!==0){
      if(vertical===2){
        cellX+=speed;
        const limit=host.mapWidth-Math.trunc(viewportWidth/0x30);
        if(limit<cellX)cellX=limit;
      }else if(vertical===6){
        cellX-=speed;
        if(cellX<0)cellX=0;
      }
      if(horizontal===8){
        cellY+=speed;
        const limit=host.mapHeight-Math.trunc(viewportHeight/0x30);
        if(limit<cellY)cellY=limit;
      }else if(horizontal===4){
        cellY-=speed;
        if(cellY<0)cellY=0;
      }
      moved=1;
    }
    if(moved!==0){
      nativeScheduleWait(host.menu.timer,2,host.menu.nowMs());
      nativeRefreshPendingBattleView(view,host.refreshViewHost);
      nativeCameraSetPosition(host.camera,cellX,cellY,0);
      writeI32(view,4,host.camera.x);
      writeI32(view,8,host.camera.y);
      view.x=host.camera.x;
      view.y=host.camera.y;
      nativeWaitForTimer(host.menu.timer,host.menu.nowMs,host.menu.pump);
    }
    return moved as 0|1;
  }
);
