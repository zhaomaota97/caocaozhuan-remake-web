import {defineNativeFunction} from '../registry';

export interface NativeCameraRectangleCommand {
  left:number;
  top:number;
  right:number;
  bottom:number;
  mode:number;
  centerX:number;
  centerY:number;
}

/** Original 0x45A0CE clipped camera rectangle and center calculation. */
export const nativeCameraRectangle=defineNativeFunction(
  {
    address:'0x0045A0CE',
    name:'FUN_0045a0ce',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045a0ce.c'
  },
  (left:number,top:number,right:number,bottom:number,mode:number,
    width:number,height:number):NativeCameraRectangleCommand|undefined=>{
    const l=Math.min(left&255,Math.max(0,width-1));
    const t=Math.min(top&255,Math.max(0,height-1));
    const r=Math.min(right&255,Math.max(0,width-1));
    const b=Math.min(bottom&255,Math.max(0,height-1));
    if(l>r||t>b)return undefined;
    const centerX=r-l>2?l+Math.ceil((r-l)/2):l;
    const centerY=b-t>2?t+Math.ceil((b-t)/2):t;
    return {left:l,top:t,right:r,bottom:b,mode:mode&0xffff,centerX,centerY};
  }
);

/** Original 0x416CBB camera rectangle command parser. */
export const nativeEexCameraCommand=defineNativeFunction(
  {
    address:'0x00416CBB',
    name:'FUN_00416cbb',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00416cbb.c'
  },
  (values:readonly number[],width:number,height:number)=>
    nativeCameraRectangle(values[0],values[1],values[2],values[3],values[4],width,height)
);
