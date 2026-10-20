import {defineNativeFunction} from '../registry';

/** Original 0x439576 effect class grouping used by AI score dispatch. */
export const nativeEffectClassGroup=defineNativeFunction(
  {
    address:'0x00439576',
    name:'FUN_00439576',
    evidence:'docs/native-main/pseudocode/00439576.c'
  },
  (effectId:number):0|1=>{
    const id=effectId&255;
    if(id<0x27)return 0;
    if(id<0x40||id>0x43)return 1;
    return 0;
  }
);

/**
 * Original 0x439522 target geometry selector. The category byte is
 * effect-table +0x0D read by 0x425B50.
 */
export const nativeEffectTargetKind=defineNativeFunction(
  {
    address:'0x00439522',
    name:'FUN_00439522',
    evidence:'docs/native-main/pseudocode/00439522.c'
  },
  (effectId:number,effectCategory:number):0|1|2=>{
    if((effectCategory&255)===0)return 0;
    const id=effectId&255;
    return id<0x27||id>0x39?1:2;
  }
);
