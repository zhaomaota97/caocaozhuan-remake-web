import {defineNativeFunction} from '../registry';

/**
 * Masked branch of original 0x45137C. The native function has additional
 * terrain-13 compositing and blit side effects; this entry preserves the
 * verified terrain-to-MARK resource offset selection for 48/64-pixel draws.
 */
export const nativeUnitTerrainMaskOffset=defineNativeFunction(
  {
    address:'0x0045137C',
    name:'FUN_0045137c',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045137c.c'
  },
  (terrain:number,size:number):number|undefined=>{
    if(size===0x30){
      if(terrain===9||terrain===10)return 0x27c0;
      if(terrain===2)return 0x30c0;
      if(terrain===1)return 0x39c0;
      if(terrain===7)return 0x42c0;
    }else if(size===0x40){
      if(terrain===9||terrain===10)return 0x4bc0;
      if(terrain===2)return 0x5bc0;
      if(terrain===1)return 0x6bc0;
      if(terrain===7)return 0x7bc0;
    }
    return undefined;
  }
);
