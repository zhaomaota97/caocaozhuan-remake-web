import {defineNativeFunction} from '../registry';

export const NATIVE_TICK_MS=50;

/** Original 0x47EB97: floor(GetTickCount() / 50). */
export const nativeTick=defineNativeFunction(
  {address:'0x0047EB97',name:'FUN_0047EB97',evidence:'docs/native-main/pseudocode/0047eb97.c'},
  (nowMs:number)=>Math.floor(nowMs/NATIVE_TICK_MS)
);

/** Original 0x403340 followed by 0x42C45F. */
export function nativeDeadline(nowMs:number,ticks=1):number{
  return (nativeTick(nowMs)+Math.max(0,Math.floor(ticks)))*NATIVE_TICK_MS;
}

export function nativeTickWaitMs(nowMs:number,ticks=1):number{
  return Math.max(0,nativeDeadline(nowMs,ticks)-nowMs);
}

