import {defineNativeFunction} from '../registry';
import {nativeClampDifference} from '../script/scenarioConfigCommand';

export interface NativeCamera {
  x:number;
  y:number;
  width:number;
  height:number;
}

export interface NativeBattleCellPoint {
  x:number;
  y:number;
}

function readDword(record:Uint8Array,offset:number):number{
  if(offset+4>record.length){
    throw new RangeError(`Native camera dword +0x${offset.toString(16)} is missing`);
  }
  return (
    record[offset]|(record[offset+1]<<8)|
    (record[offset+2]<<16)|(record[offset+3]<<24)
  )>>>0;
}

function writeDword(record:Uint8Array,offset:number,value:number):void{
  if(offset+4>record.length){
    throw new RangeError(`Native camera dword +0x${offset.toString(16)} is missing`);
  }
  for(let index=0;index<4;index++)record[offset+index]=value>>>(index*8);
}

function truncDiv16(value:number):number{
  return Math.trunc(value/16);
}

/** Original 0x44FA7E battle-cell to client-pixel conversion. */
export const nativeBattleCellToClient=defineNativeFunction(
  {
    address:'0x0044FA7E',name:'FUN_0044fa7e',status:'ported',
    evidence:'docs/native-main/pseudocode/0044fa7e.c'
  },
  (
    view:{bytes:Uint8Array},packedCell:number
  ):NativeBattleCellPoint=>{
    const cameraX=truncDivCell(readDword(view.bytes,0x04));
    const cameraY=truncDivCell(readDword(view.bytes,0x08));
    return{
      x:((packedCell&0xff)-cameraX)*0x30,
      y:(((packedCell>>>8)&0xff)-cameraY)*0x30+0x38
    };
  }
);

/** Original 0x44FA1F client-cell to relative battle-cell conversion. */
export const nativeClientCellToBattleCell=defineNativeFunction(
  {
    address:'0x0044FA1F',name:'FUN_0044fa1f',status:'ported',
    evidence:'docs/native-main/pseudocode/0044fa1f.c'
  },
  (
    view:{bytes:Uint8Array},packedCell:number
  ):NativeBattleCellPoint=>{
    const cameraX=truncDivCell(readDword(view.bytes,0x04));
    const cameraY=truncDivCell(readDword(view.bytes,0x08));
    return{
      x:((packedCell&0xff)-cameraX)&255,
      y:(((packedCell>>>8)&0xff)-cameraY)&255
    };
  }
);

function truncDivCell(value:number):number{
  return Math.trunc(value/0x30)&255;
}

/**
 * Original 0x454B7E. Coordinates and camera fields are native pixels.
 * Mode 1 applies the viewport-origin clamp used by movement.
 */
export const nativeCameraSetPosition=defineNativeFunction(
  {address:'0x00454B7E',name:'FUN_00454B7E',evidence:'docs/native-main/pseudocode/00454b7e.c'},
  (camera:NativeCamera,x:number,y:number,mode=0,mapWidth=0,mapHeight=0):boolean=>{
    let localX=x,localY=y;
    if(mode===1){
      const halfWidth=truncDiv16(camera.width),halfHeight=truncDiv16(camera.height);
      localX=Math.max(0,x-halfWidth);
      localY=Math.max(0,y-halfHeight);
      localX=Math.min(mapWidth*3-halfWidth,localX);
      localY=Math.min(mapHeight*3-halfHeight,localY);
    }
    if(camera.x===localX*0x30&&camera.y===localY*0x30)return false;
    camera.x=localX*0x30;
    camera.y=localY*0x30;
    return true;
  }
);

/** Original 0x454CEF; emits every intermediate native camera commit. */
export const nativeCameraSteps=defineNativeFunction(
  {address:'0x00454CEF',name:'FUN_00454CEF',evidence:'docs/native-main/pseudocode/00454cef.c'},
  (from:{x:number;y:number},to:{x:number;y:number}):Array<{x:number;y:number}>=>{
    let x=from.x&255,y=from.y&255;
    const targetX=to.x&255,targetY=to.y&255;
    const steps:Array<{x:number;y:number}>=[];
    while(x!==targetX||y!==targetY){
      const deltaX=Math.abs(x-targetX),deltaY=Math.abs(y-targetY);
      const stepX=Math.min(4,Math.floor(deltaX/4)+1);
      const stepY=Math.min(4,Math.floor(deltaY/4)+1);
      if(x<targetX)x=Math.min(targetX,x+stepX);else if(x>targetX)x=Math.max(targetX,x-stepX);
      if(y<targetY)y=Math.min(targetY,y+stepY);else if(y>targetY)y=Math.max(targetY,y-stepY);
      steps.push({x,y});
    }
    return steps;
  }
);

/** Original 0x45573C camera step using record +0x48/+0x4C targets. */
export const nativeCameraStepFromRecord=defineNativeFunction(
  {
    address:'0x0045573C',name:'FUN_0045573c',
    evidence:'docs/native-main/pseudocode/0045573c.c'
  },
  (
    record:{bytes:Uint8Array},
    commit:(point:NativeBattleCellPoint)=>void
  ):Array<NativeBattleCellPoint>=>{
    if(record.bytes.length<0x50)throw new RangeError('Native camera record is truncated');
    const view=new DataView(
      record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
    );
    const from={x:Math.trunc(view.getInt32(4,true)/0x30)&255,
      y:Math.trunc(view.getInt32(8,true)/0x30)&255};
    const to={x:Math.trunc(view.getInt32(0x48,true)/0x30)&255,
      y:Math.trunc(view.getInt32(0x4c,true)/0x30)&255};
    const steps=nativeCameraSteps(from,to);
    for(const step of steps){
      view.setInt32(4,step.x*0x30,true);
      view.setInt32(8,step.y*0x30,true);
      commit(step);
    }
    return steps;
  }
);

function toInt8(value:number):number{
  return (value&255)>127?(value&255)-256:value&255;
}

/** Original 0x47FAD0 non-negative low-byte difference. */
export function nativeCameraOffsetDelta(target:number,originHalf:number):number{
  return nativeClampDifference(target&255,originHalf&255)&255;
}

/** Stateful path of original 0x454CEF over the shared step algorithm. */
export function nativeCameraStepTo(
  camera:NativeCamera,targetX:number,targetY:number,
  commit:(camera:NativeCamera,step:{x:number;y:number})=>void
):Array<{x:number;y:number}>{
  const steps=nativeCameraSteps(
    {x:Math.trunc(camera.x/0x30),y:Math.trunc(camera.y/0x30)},
    {x:targetX&255,y:targetY&255}
  );
  for(const step of steps){
    nativeCameraSetPosition(camera,step.x,step.y,0);
    commit(camera,step);
  }
  return steps;
}

/**
 * Original 0x455123 actor-follow target calculation and discrete camera
 * motion. `sourceX/Y` are the caller's presentation coordinates (the attacker
 * for ordinary attacks); `targetX/Y` are read from the selected target slot
 * record at `DAT_004B2C50 + slot*0x24 + 6`.
 */
export const nativeCameraFollowActor=defineNativeFunction(
  {
    address:'0x00455123',
    name:'FUN_00455123',
    evidence:'docs/native-main/pseudocode/00455123.c'
  },
  (
    camera:NativeCamera,
    sourceX:number,
    sourceY:number,
    targetX:number,
    targetY:number,
    mapWidth:number,
    mapHeight:number,
    commit:(camera:NativeCamera,step:{x:number;y:number})=>void
  ):Array<{x:number;y:number}>=>{
    const width=Math.trunc(camera.width/0x30)&255;
    const height=Math.trunc(camera.height/0x30)&255;
    let offsetX=nativeCameraOffsetDelta(sourceX,Math.trunc(width/2));
    let offsetY=nativeCameraOffsetDelta(sourceY,Math.trunc(height/2));
    if((mapWidth&255)<(offsetX+width)){
      offsetX=(mapWidth-width)&255;
    }
    if((mapHeight&255)<(offsetY+height)){
      offsetY=(mapHeight-height)&255;
    }
    let signedTargetX=toInt8(targetX);
    let signedOffsetX=toInt8(offsetX);
    while(signedTargetX-signedOffsetX<0)signedOffsetX=toInt8(signedOffsetX-1);
    while(width<=signedTargetX-signedOffsetX)signedOffsetX=toInt8(signedOffsetX+1);
    let signedTargetY=toInt8(targetY);
    let signedOffsetY=toInt8(offsetY);
    while(signedTargetY-signedOffsetY<0)signedOffsetY=toInt8(signedOffsetY-1);
    while(height<=signedTargetY-signedOffsetY)signedOffsetY=toInt8(signedOffsetY+1);
    return nativeCameraStepTo(
      camera,signedOffsetX&255,signedOffsetY&255,commit
    );
  }
);

export interface NativeCenterCameraInput {
  record:{bytes:Uint8Array};
  x:number;
  y:number;
  mapWidth:number;
  mapHeight:number;
}

/**
 * Original 0x45503F center request. The target is clamped to the map in tile
 * units, then every intermediate 0x454CEF camera commit is retained.
 */
export const nativeCenterCameraOnTile=defineNativeFunction(
  {
    address:'0x0045503F',
    name:'FUN_0045503f',
    evidence:'docs/native-main/pseudocode/0045503f.c'
  },
  (input:NativeCenterCameraInput):Array<{x:number;y:number}>=>{
    const width=Math.trunc(readDword(input.record.bytes,0x14)/0x30)&255;
    const height=Math.trunc(readDword(input.record.bytes,0x18)/0x30)&255;
    let targetX=nativeCameraOffsetDelta(input.x&255,Math.trunc(width/2));
    let targetY=nativeCameraOffsetDelta(input.y&255,Math.trunc(height/2));
    if((input.mapWidth&255)<(targetX+width)){
      targetX=(input.mapWidth-width)&255;
    }
    if((input.mapHeight&255)<(targetY+height)){
      targetY=(input.mapHeight-height)&255;
    }
    const from={
      x:Math.trunc(readDword(input.record.bytes,4)/0x30)&255,
      y:Math.trunc(readDword(input.record.bytes,8)/0x30)&255
    };
    const steps=nativeCameraSteps(from,{x:targetX,y:targetY});
    for(const step of steps){
      writeDword(input.record.bytes,4,step.x*0x30);
      writeDword(input.record.bytes,8,step.y*0x30);
    }
    return steps;
  }
);

export interface NativeActorMoveCenterState {
  waitFlag:number;
  coords:{x:number;y:number};
}

export interface NativeActorMoveCenterHost {
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x455298 post-move center command. Class 2 actors wait for the
 * native presentation flag to clear, copy the actor's target pair, clear the
 * cursor, center the camera and refresh the unit row.
 */
export const nativeCenterCameraAfterActorMove455298=defineNativeFunction(
  {
    address:'0x00455298',name:'FUN_00455298',
    evidence:'docs/native-main/pseudocode/00455298.c'
  },
  (
    state:NativeActorMoveCenterState,unitIndex:number,
    actorRecord:unknown,host:NativeActorMoveCenterHost
  ):void=>{
    host.call('45f710',state.coords);
    const pointer=0x004b2c50+((unitIndex&0xff)*0x24);
    if(host.call('418c90',pointer)!==2)return;
    while(state.waitFlag!==0)host.call('41e5f6');
    const target=host.call('403360',pointer);
    host.call('4065a0',state.coords,target);
    host.call('45461c',actorRecord);
    host.call('45503f',actorRecord,state.coords.x,state.coords.y);
    host.call('4544d3',actorRecord,state.coords);
    host.call('44049e',pointer);
  }
);

/**
 * Original 0x454F10 actor-visibility camera controller. The camera first
 * shifts only until the actor cell enters the viewport. Mode zero commits
 * that minimal shift; nonzero mode uses the centered 0x45503F target.
 */
export const nativeCameraFocusActor=defineNativeFunction(
  {
    address:'0x00454F10',
    name:'FUN_00454f10',
    evidence:'docs/native-main/pseudocode/00454f10.c'
  },
  (
    camera:NativeCamera,actorX:number,actorY:number,mode:number,
    mapWidth:number,mapHeight:number
  ):Array<{x:number;y:number}>=>{
    const width=Math.trunc(camera.width/0x30)&255;
    const height=Math.trunc(camera.height/0x30)&255;
    const from={
      x:Math.trunc(camera.x/0x30)&255,
      y:Math.trunc(camera.y/0x30)&255
    };
    const targetX=actorX&255,targetY=actorY&255;
    let x=from.x,y=from.y;
    while(toInt8(targetX)-toInt8(x)<0)x=(x-1)&255;
    while(width<=toInt8(targetX)-toInt8(x))x=(x+1)&255;
    while(toInt8(targetY)-toInt8(y)<0)y=(y-1)&255;
    while(height<=toInt8(targetY)-toInt8(y))y=(y+1)&255;
    if(x===from.x&&y===from.y)return[];
    let destination={x,y};
    if(mode!==0){
      let centeredX=nativeCameraOffsetDelta(targetX,Math.trunc(width/2));
      let centeredY=nativeCameraOffsetDelta(targetY,Math.trunc(height/2));
      if((mapWidth&255)<(centeredX+width)){
        centeredX=(mapWidth-width)&255;
      }
      if((mapHeight&255)<(centeredY+height)){
        centeredY=(mapHeight-height)&255;
      }
      destination={x:centeredX,y:centeredY};
    }
    const steps=nativeCameraSteps(from,destination);
    for(const step of steps){
      camera.x=step.x*0x30;
      camera.y=step.y*0x30;
    }
    return steps;
  }
);
