export const NATIVE_PLAYBACK_RATES=[0.5,1,2,3,5] as const;

export type NativePlaybackRate=typeof NATIVE_PLAYBACK_RATES[number];

type PlaybackRateListener=(rate:NativePlaybackRate)=>void;

let playbackRateValue:NativePlaybackRate=1;
let wallAnchorMs=performance.now();
let gameAnchorMs=wallAnchorMs;
const rateListeners=new Set<PlaybackRateListener>();

function updateGameClock(nowWallMs=performance.now()):number{
  const elapsedWallMs=Math.max(0,nowWallMs-wallAnchorMs);
  gameAnchorMs+=elapsedWallMs*playbackRateValue;
  wallAnchorMs=nowWallMs;
  return gameAnchorMs;
}

export function nativePlaybackRate():NativePlaybackRate{
  return playbackRateValue;
}

export function nativePlaybackNowMs(nowWallMs=performance.now()):number{
  return updateGameClock(nowWallMs);
}

export function setNativePlaybackRate(rate:NativePlaybackRate):void{
  if(rate===playbackRateValue)return;
  updateGameClock();
  playbackRateValue=rate;
  for(const listener of [...rateListeners])listener(rate);
}

export function cycleNativePlaybackRate():NativePlaybackRate{
  const currentIndex=NATIVE_PLAYBACK_RATES.indexOf(playbackRateValue);
  const next=NATIVE_PLAYBACK_RATES[
    (currentIndex+1)%NATIVE_PLAYBACK_RATES.length
  ]!;
  setNativePlaybackRate(next);
  return next;
}

export function subscribeNativePlaybackRate(
  listener:PlaybackRateListener
):()=>void{
  rateListeners.add(listener);
  return()=>rateListeners.delete(listener);
}

export function playbackIntervalMs(nativeMilliseconds:number):number{
  return Math.max(1,Math.round(nativeMilliseconds/playbackRateValue));
}

/**
 * Browser host for the native 50 ms message-pump waits. Deadlines use game
 * time, so changing the multiplier immediately reschedules an outstanding
 * movement, dialogue or combat wait without changing native tick constants.
 */
export function waitForPlaybackDeadline(deadlineGameMs:number):Promise<void>{
  return new Promise(resolve=>{
    let timer:ReturnType<typeof setTimeout>|undefined;
    let settled=false;
    const check=()=>{
      if(settled)return;
      const remaining=deadlineGameMs-nativePlaybackNowMs();
      if(remaining<=0){
        settled=true;
        unsubscribe();
        resolve();
        return;
      }
      if(timer!==undefined)clearTimeout(timer);
      timer=setTimeout(check,playbackIntervalMs(remaining));
    };
    const unsubscribe=subscribeNativePlaybackRate(()=>check());
    check();
  });
}
