import {describe,expect,it} from 'vitest';
import {
  nativeElapsedTicks,nativeStartElapsedTimer
} from '../../src/native/functions/clock';

describe('native elapsed clock',()=>{
  it('preserves 0x42C4AC/0x42C4BB tick boundaries',()=>{
    const timer={startTick:0};
    nativeStartElapsedTimer(timer,9_999);
    expect(timer.startTick).toBe(199);
    expect(nativeElapsedTicks(timer,10_000)).toBe(1);
    expect(nativeElapsedTicks(timer,9_999)).toBe(0);
    nativeStartElapsedTimer(timer,10_000);
    expect(nativeElapsedTicks(timer,10_000)).toBe(0);
  });
});
