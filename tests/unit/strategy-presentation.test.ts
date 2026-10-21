import {describe,expect,it,vi} from 'vitest';
import {
  nativeClearStrategyCursor,nativeCommitScreenPosition
} from '../../src/native/functions/strategyPresentation';

describe('native strategy presentation leaves',()=>{
  it('preserves all 0x45461C cursor size and coordinate branches',()=>{
    for(const [mode,x,y,expected] of [
      [0,18,20,[18,20,1,1]],
      [1,18,20,[17,19,3,3]],
      [2,0,20,[0,19,3,3]],
      [3,18,20,[16,18,5,5]],
      [4,18,20,[18,20,1,1]]
    ] as const){
      const record=new Uint8Array(0x70);
      record[0x54]=x;
      record[0x55]=y;
      record[0x61]=mode;
      const applyMove=vi.fn(),flushCursor=vi.fn();
      nativeClearStrategyCursor({record,applyMove,flushCursor});
      expect([record[0x54],record[0x55]]).toEqual([0xff,0xff]);
      expect(applyMove).toHaveBeenCalledWith(record,...expected);
      expect(flushCursor).toHaveBeenCalledOnce();
    }
    const missing=new Uint8Array(0x70);
    missing[0x54]=0xff;
    missing[0x55]=20;
    const applyMove=vi.fn(),flushCursor=vi.fn();
    nativeClearStrategyCursor({record:missing,applyMove,flushCursor});
    expect(applyMove).not.toHaveBeenCalled();
    expect(flushCursor).toHaveBeenCalledOnce();
  });

  it('preserves the 0x421879 set-wait-present order',()=>{
    const calls:string[]=[];
    nativeCommitScreenPosition(12,34,{
      setScreenPosition:(x,y)=>calls.push(`position:${x}:${y}`),
      wait:(frames)=>calls.push(`wait:${frames}`),
      present:()=>calls.push('present')
    });
    expect(calls).toEqual(['position:12:34','wait:4','present']);
  });
});
