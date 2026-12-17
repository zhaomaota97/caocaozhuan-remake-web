export const NATIVE_PLAYBACK_RATES = Object.freeze([0.5, 1, 2, 3, 5]);

let playbackRateValue = 1;
let wallAnchorMs = performance.now();
let gameAnchorMs = wallAnchorMs;
const listeners = new Set();

function updateClock(nowWallMs = performance.now()) {
  const elapsedWallMs = Math.max(0, nowWallMs - wallAnchorMs);
  gameAnchorMs += elapsedWallMs * playbackRateValue;
  wallAnchorMs = nowWallMs;
  return gameAnchorMs;
}

export function nativePlaybackRate() {
  return playbackRateValue;
}

export function nativePlaybackNowMs(nowWallMs = performance.now()) {
  return updateClock(nowWallMs);
}

export function setNativePlaybackRate(rate) {
  if (!NATIVE_PLAYBACK_RATES.includes(rate) || rate === playbackRateValue) {
    return playbackRateValue;
  }
  updateClock();
  playbackRateValue = rate;
  for (const listener of [...listeners]) listener(rate);
  return playbackRateValue;
}

export function cycleNativePlaybackRate() {
  const index = NATIVE_PLAYBACK_RATES.indexOf(playbackRateValue);
  return setNativePlaybackRate(
    NATIVE_PLAYBACK_RATES[(index + 1) % NATIVE_PLAYBACK_RATES.length],
  );
}

export function subscribeNativePlaybackRate(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
