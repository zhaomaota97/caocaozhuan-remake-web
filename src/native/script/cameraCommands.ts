import {defineNativeFunction} from '../registry';
import {nativeCenterCameraOnTile} from '../functions/camera';
import {
  nativeDialogDword04b,nativeDialogDword08b,
  nativeInitDialogByte6c
} from '../functions/recordFields';
import {nativeDialogInitByte6c} from '../functions/miscNativeFunctions';
import {nativeClampDifference} from './scenarioConfigCommand';

export interface NativeCameraRectangleCommand {
  left:number;
  top:number;
  right:number;
  bottom:number;
  mode:number;
  centerX:number;
  centerY:number;
}

export interface NativeCameraRectangleHost {
  view:{bytes:Uint8Array};
  mapWidth:number;
  mapHeight:number;
  drawRange(x:number,y:number,width:number,height:number):void;
  waitTicks(ticks:number):void;
}

export interface NativeCameraCommandHost extends NativeCameraRectangleHost {
  runtimeModeIsThree:boolean;
  rectangle:Uint8Array;
  signal:{value:number};
}

function clipCameraRectangle(
  left:number,top:number,right:number,bottom:number,
  mode:number,width:number,height:number
):NativeCameraRectangleCommand|undefined{
  const l=Math.min(left&255,Math.max(0,width-1));
  const t=Math.min(top&255,Math.max(0,height-1));
  const r=Math.min(right&255,Math.max(0,width-1));
  const b=Math.min(bottom&255,Math.max(0,height-1));
  if(l>r||t>b)return undefined;
  return{
    left:l,top:t,right:r,bottom:b,mode:mode&0xffff,
    centerX:r-l>2?l+Math.ceil((r-l)/2):l,
    centerY:b-t>2?t+Math.ceil((b-t)/2):t
  };
}

/** Original 0x45A0CE camera rectangle flash. */
export const nativeCameraRectangle=defineNativeFunction(
  {
    address:'0x0045A0CE',
    name:'FUN_0045a0ce',
    evidence:
      'docs/native-main/pseudocode/0045a0ce.c; range drawing and clock ' +
      'operations remain host sinks'
  },
  (
    left:number,top:number,right:number,bottom:number,mode:number,
    signal:number,host:NativeCameraRectangleHost
  ):NativeCameraRectangleCommand|undefined=>{
    if(signal===0&&(mode&0xffff)===0)return undefined;
    const rectangle=clipCameraRectangle(
      left,top,right,bottom,mode,host.mapWidth,host.mapHeight
    );
    if(!rectangle)return undefined;
    nativeCenterCameraOnTile({
      record:host.view,
      x:rectangle.centerX,y:rectangle.centerY,
      mapWidth:host.mapWidth,mapHeight:host.mapHeight
    });
    const cameraX=Math.trunc(nativeDialogDword04b(host.view)/0x30)&255;
    const cameraY=Math.trunc(nativeDialogDword08b(host.view)/0x30)&255;
    const x1=nativeClampDifference(rectangle.left,cameraX)&255;
    const y1=nativeClampDifference(rectangle.top,cameraY)&255;
    const x2=nativeClampDifference(rectangle.right,cameraX)&255;
    const y2=nativeClampDifference(rectangle.bottom,cameraY)&255;
    const width=(x2-x1+1)&255;
    const height=(y2-y1+1)&255;
    for(let flash=0;flash<3;flash++){
      nativeDialogInitByte6c(host.view,0x28);
      host.drawRange(x1,y1,width,height);
      host.waitTicks(10);
      nativeInitDialogByte6c(host.view);
      host.drawRange(x1,y1,width,height);
      host.waitTicks(10);
    }
    return rectangle;
  }
);

/** Original 0x416CBB camera rectangle command parser. */
export const nativeCameraCommand416cbb=defineNativeFunction(
  {
    address:'0x00416CBB',
    name:'FUN_00416cbb',
    evidence:'docs/native-main/pseudocode/00416cbb.c'
  },
  (
    values:readonly number[],host:NativeCameraCommandHost
  ):{
    status:1|5;
    rectangle?:NativeCameraRectangleCommand;
  }=>{
    for(let index=0;index<5;index++){
      if((Number(values[index]??0)&0xffff)===0x8000)return{status:5};
    }
    const modeValue=Number(values[4]??0)&0xffff;
    const mode=modeValue===0xffff?0:modeValue;
    if(host.rectangle.length<4){
      throw new RangeError('Native camera rectangle state is truncated');
    }
    if(host.runtimeModeIsThree){
      host.rectangle[0]=Number(values[0])&255;
      host.rectangle[1]=Number(values[1])&255;
      host.rectangle[2]=Number(values[2])&255;
      host.rectangle[3]=Number(values[3])&255;
      host.signal.value=mode===0?1:0;
      const rectangle=nativeCameraRectangle(
        host.rectangle[0],host.rectangle[1],
        host.rectangle[2],host.rectangle[3],
        mode,host.signal.value,host
      );
      return{status:1,rectangle};
    }
    return{status:1};
  }
);

export function nativeEexCameraCommand(
  values:readonly number[],width:number,height:number
):NativeCameraRectangleCommand|undefined{
  for(let index=0;index<5;index++){
    if((Number(values[index]??0)&0xffff)===0x8000)return undefined;
  }
  const mode=(Number(values[4]??0)&0xffff)===0xffff
    ?0:Number(values[4])&0xffff;
  return clipCameraRectangle(
    values[0],values[1],values[2],values[3],mode,width,height
  );
}
