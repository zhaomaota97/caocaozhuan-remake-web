import {defineNativeFunction} from '../registry';
import {nativeClampDifference} from '../script/scenarioConfigCommand';

export interface NativeCamera {
  x:number;
  y:number;
  width:number;
  height:number;
}

function truncDiv16(value:number):number{
  return Math.trunc(value/16);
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

/** Original 0x455123 actor-follow target calculation and discrete camera motion. */
export const nativeCameraFollowActor=defineNativeFunction(
  {
    address:'0x00455123',
    name:'FUN_00455123',
    evidence:'docs/native-main/pseudocode/00455123.c'
  },
  (
    camera:NativeCamera,
    targetX:number,
    targetY:number,
    mapWidth:number,
    mapHeight:number,
    commit:(camera:NativeCamera,step:{x:number;y:number})=>void
  ):Array<{x:number;y:number}>=>{
    const currentX=Math.trunc(camera.x/0x30)&255;
    const currentY=Math.trunc(camera.y/0x30)&255;
    let offsetX=nativeCameraOffsetDelta(targetX,Math.trunc(currentX/2));
    let offsetY=nativeCameraOffsetDelta(targetY,Math.trunc(currentY/2));
    if((mapWidth&255)<((offsetX+currentX)&255)){
      offsetX=(mapWidth-currentX)&255;
    }
    if((mapHeight&255)<((offsetY+currentY)&255)){
      offsetY=(mapHeight-currentY)&255;
    }
    let signedX=toInt8(targetX);
    let signedOffsetX=toInt8(offsetX);
    while(signedX-signedOffsetX<0)signedOffsetX=toInt8(signedOffsetX-1);
    while(currentX<=signedX-signedOffsetX)signedOffsetX=toInt8(signedOffsetX+1);
    let signedY=toInt8(targetY);
    let signedOffsetY=toInt8(offsetY);
    while(signedY-signedOffsetY<0)signedOffsetY=toInt8(signedOffsetY-1);
    while(currentY<=signedY-signedOffsetY)signedOffsetY=toInt8(signedOffsetY+1);
    return nativeCameraStepTo(
      camera,signedOffsetX&255,signedOffsetY&255,commit
    );
  }
);
