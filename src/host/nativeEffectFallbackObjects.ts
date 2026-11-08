import type {NativeMemory} from '../native/memory';
import type {NativeRecord} from '../native/functions/recordFields';

/** 0x429017 scans DAT_0049CF30 through DAT_0049CF67 as four 14-byte rows. */
export const NATIVE_EFFECT_FALLBACK_BASE=0x0049cf30;
export const NATIVE_EFFECT_FALLBACK_STRIDE=0x0e;
export const NATIVE_EFFECT_FALLBACK_COUNT=4;

export function nativeEffectFallbackRecords(
  memory:NativeMemory
):NativeRecord[]{
  const start=NATIVE_EFFECT_FALLBACK_BASE-memory.base;
  const length=NATIVE_EFFECT_FALLBACK_STRIDE*NATIVE_EFFECT_FALLBACK_COUNT;
  if(start<0||start+length>memory.bytes.length){
    throw new RangeError('Native 0x429017 fallback table is unavailable');
  }
  return Array.from({length:NATIVE_EFFECT_FALLBACK_COUNT},(_,index)=>({
    bytes:memory.bytes.subarray(
      start+index*NATIVE_EFFECT_FALLBACK_STRIDE,
      start+(index+1)*NATIVE_EFFECT_FALLBACK_STRIDE
    )
  }));
}
