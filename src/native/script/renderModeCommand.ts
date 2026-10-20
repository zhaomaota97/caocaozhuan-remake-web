import {defineNativeFunction} from '../registry';

/** Original 0x416FD8 render-mode byte update. */
export const nativeEexRenderModeCommand=defineNativeFunction(
  {
    address:'0x00416FD8',
    name:'FUN_00416fd8',
    evidence:'docs/native-main/pseudocode/00416fd8.c'
  },
  (value:number,current:number):number=>{
    const mode=value&255,previous=current&255;
    return mode===0xff?previous&0xe0:(previous&0xf0)|mode;
  }
);
