import {describe,expect,it} from 'vitest';
import {
  nativeClearActiveTurnMarker,nativeSetActiveTurnMarker
} from '../../src/native/functions/battleTurn';

describe('native battle-turn markers',()=>{
  it('writes world occupancy before refreshing the camera-relative cell',()=>{
    const events:string[]=[];
    const host={
      occupancyWidth:20,
      resolveSceneCell:(packedPosition:number)=>{
        events.push(`resolve:${packedPosition}`);
        return {x:packedPosition&0xff,y:(packedPosition>>>8)&0xff};
      },
      setOccupancyCell:(x:number,y:number,value:number)=>{
        events.push(`occupy:${x}:${y}:${value}`);
      },
      refreshSceneCell:(x:number,y:number,width:number,height:number)=>{
        events.push(`refresh:${x}:${y}:${width}:${height}`);
      }
    };
    nativeSetActiveTurnMarker(0x0704,host);
    nativeClearActiveTurnMarker(0x0704,host);
    expect(events).toEqual([
      'resolve:1796','occupy:4:7:3','refresh:4:7:1:1',
      'resolve:1796','occupy:4:7:255','refresh:4:7:1:1'
    ]);
  });
});
