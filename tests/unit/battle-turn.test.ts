import {describe,expect,it} from 'vitest';
import {
  nativeAlternateTurnRefresh,nativeClearActiveTurnMarker,
  nativePlayerTurnRefresh,nativeSetActiveTurnMarker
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

  it('runs the player refresh controller in native order',()=>{
    const events:string[]=[];
    const host={
      activeIndex:0x0201,
      playerUnitId:11,
      enemyUnitId:77,
      cameraUnitId:11,
      occupancyWidth:20,
      resolveSceneCell:(packed:number)=>({x:packed&0xff,y:(packed>>>8)&0xff}),
      setOccupancyCell:(x:number,y:number,value:number)=>
        events.push(`marker:${x}:${y}:${value}`),
      refreshSceneCell:()=>{},
      actorPosition:()=>({x:7,y:9}),
      waitTicks:(ticks:number)=>events.push(`wait:${ticks}`),
      call:(address:string,...args:number[])=>{
        events.push(`${address}:${args.join(',')}`);
        if(address==='43f74f')return 7;
        if(address==='43f8be')return 5;
        return 0;
      }
    };
    nativePlayerTurnRefresh(host);
    expect(host.activeIndex).toBe(0x0200);
    expect(events).toContain('wait:4');
    expect(events).toContain('47467a:4942256,0,1');
    expect(events).toContain('47467a:4942256,2,1');
    expect(events).toContain('438308:11,2311,7,0,255,255,1');
    expect(events.filter(event=>event.startsWith('marker:'))).toEqual([
      'marker:1:2:3','marker:1:2:255','marker:0:2:3','marker:0:2:255'
    ]);
  });

  it('runs the alternate controller including six reverse high-byte steps',()=>{
    const events:string[]=[];
    const waits:number[]=[];
    const host={
      activeIndex:0x0302,
      playerUnitId:11,
      enemyUnitId:77,
      cameraUnitId:11,
      occupancyWidth:20,
      resolveSceneCell:(packed:number)=>({x:packed&0xff,y:(packed>>>8)&0xff}),
      setOccupancyCell:()=>{},
      refreshSceneCell:()=>{},
      actorPosition:()=>({x:7,y:9}),
      waitTicks:(ticks:number)=>{waits.push(ticks);events.push(`wait:${ticks}`);},
      call:(address:string,...args:number[])=>{
        events.push(`${address}:${args.join(',')}`);
        if(address==='43f74f')return 7;
        if(address==='43f8be')return 5;
        return 0;
      }
    };
    nativeAlternateTurnRefresh(host);
    expect(host.activeIndex).toBe(0xfd03);
    expect(waits).toEqual([4,4,4,4,4,4,4]);
    expect(events).toContain('47467a:4942256,1,1');
    expect(events.filter(event=>event.startsWith('438308:'))).toEqual([
      '438308:77,2311,7,0,255,255,1','438308:77,2311,7,0,255,255,1'
    ]);
    expect(events.some(event=>event.startsWith('5bba0:'))).toBe(true);
  });
});
