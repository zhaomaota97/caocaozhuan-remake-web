import {defineNativeFunction} from '../registry';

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

