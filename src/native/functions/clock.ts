import {defineNativeFunction} from '../registry';

export const NATIVE_TICK_MS=50;

/** Original 0x47EB97: floor(GetTickCount() / 50). */
export const nativeTick=defineNativeFunction(
  {address:'0x0047EB97',name:'FUN_0047EB97',evidence:'docs/native-main/pseudocode/0047eb97.c'},
  (nowMs:number)=>Math.floor(nowMs/NATIVE_TICK_MS)
);

export interface NativeElapsedTimer {
  startTick:number;
}

/** Original 0x42C4AC elapsed-timer start write. */
export const nativeStartElapsedTimer=defineNativeFunction(
  {
    address:'0x0042C4AC',
    name:'FUN_0042c4ac',
    evidence:'docs/native-main/pseudocode/0042c4ac.c'
  },
  (timer:NativeElapsedTimer,nowMs:number):void=>{
    timer.startTick=nativeTick(nowMs)>>>0;
  }
);

/** Original 0x42C4BB elapsed native ticks. */
export const nativeElapsedTicks=defineNativeFunction(
  {
    address:'0x0042C4BB',
    name:'FUN_0042c4bb',
    evidence:'docs/native-main/pseudocode/0042c4bb.c'
  },
  (timer:NativeElapsedTimer,nowMs:number):number=>
    (nativeTick(nowMs)-(timer.startTick>>>0))|0
);

export interface NativeTimer {value:number;}

/** Original 0x42C45F: timer deadline is current native tick plus requested steps. */
export const nativeSetWaitDeadline=defineNativeFunction(
  {address:'0x0042C45F',name:'FUN_0042c45f',evidence:'docs/native-main/pseudocode/0042c45f.c'},
  (timer:NativeTimer,ticks:number,nowMs:number):number=>{
    timer.value=(nativeTick(nowMs)+ticks)>>>0;
    return timer.value;
  }
);

/**
 * Original 0x42C479. The native function reads the clock again only while the
 * deadline is still in the future; the retry input preserves that branch.
 */
export const nativeRemainingWaitTicks=defineNativeFunction(
  {address:'0x0042C479',name:'FUN_0042c479',evidence:'docs/native-main/pseudocode/0042c479.c'},
  (deadline:number,nowMs:number,retryNowMs=nowMs):number=>{
    const first=nativeTick(nowMs);
    const current=(first|0)<(deadline|0)?nativeTick(retryNowMs):deadline;
    return (deadline-current)>>>0;
  }
);

/** Original 0x42F7F0: true exactly when 0x42C479 reports no remaining ticks. */
export const nativeWaitExpired=defineNativeFunction(
  {address:'0x0042F7F0',name:'FUN_0042f7f0',evidence:'docs/native-main/pseudocode/0042f7f0.c'},
  (deadline:number,nowMs:number,retryNowMs=nowMs):boolean=>
    nativeRemainingWaitTicks(deadline,nowMs,retryNowMs)===0
);

/** Original 0x42C4CB: native waits are scheduled as twice the requested ticks. */
export const nativeScheduleScaledWait=defineNativeFunction(
  {address:'0x0042C4CB',name:'FUN_0042c4cb',evidence:'docs/native-main/pseudocode/0042c4cb.c'},
  (timer:NativeTimer,ticks:number,nowMs:number):number=>
    nativeScheduleWait(timer,ticks<<1,nowMs)
);

/** Original 0x42C4E0: pump until 0x42F7F0 reports the timer expired. */
export const nativeWaitForTimer=defineNativeFunction(
  {address:'0x0042C4E0',name:'FUN_0042c4e0',evidence:'docs/native-main/pseudocode/0042c4e0.c'},
  (timer:NativeTimer,nowMs:()=>number,pump:()=>void):void=>{
    while(!nativeWaitExpired(timer.value,nowMs(),nowMs()))pump();
  }
);

/** Original 0x42C522: schedule and pump only for a nonzero wait. */
export const nativeWaitTicks=defineNativeFunction(
  {address:'0x0042C522',name:'FUN_0042c522',evidence:'docs/native-main/pseudocode/0042c522.c'},
  (timer:NativeTimer,ticks:number,nowMs:()=>number,pump:()=>void):void=>{
    if(ticks!==0){
      nativeScheduleScaledWait(timer,ticks,nowMs());
      nativeWaitForTimer(timer,nowMs,pump);
    }
  }
);

/** Original 0x403340 thunk into 0x42C45F. */
export const nativeScheduleWait=defineNativeFunction(
  {address:'0x00403340',name:'FUN_00403340',evidence:'docs/native-main/pseudocode/00403340.c'},
  (timer:NativeTimer,ticks:number,nowMs:number):number=>
    nativeSetWaitDeadline(timer,ticks,nowMs)
);

/** Browser adapter helper built from the registered 0x403340/0x42C45F path. */
export function nativeDeadline(nowMs:number,ticks=1):number{
  const timer:NativeTimer={value:0};
  nativeScheduleWait(timer,Math.max(0,Math.floor(ticks)),nowMs);
  return timer.value*NATIVE_TICK_MS;
}

export function nativeTickWaitMs(nowMs:number,ticks=1):number{
  return Math.max(0,nativeDeadline(nowMs,ticks)-nowMs);
}

