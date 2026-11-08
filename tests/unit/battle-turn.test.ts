import {describe,expect,it} from 'vitest';
import {
  nativeAlternateTurnRefresh,nativeClearActiveTurnMarker,
  nativeFindBattleCoordinates44c38b,nativeLoadHexzMap44c1cb,
  nativeLoadHexzMap44c188,nativePlayerTurnRefresh,
  nativeSetActiveTurnMarker,nativeSetSceneNumber44c2e3
} from '../../src/native/functions/battleTurn';

describe('native battle-turn markers',()=>{
  it('loads HEXZMAP dimensions and copies the map work block',()=>{
    const destination=new Uint8Array(0x640).fill(0xaa);
    const source=Uint8Array.of(1,2,3,4,5,6);
    const calls:string[]=[];
    const state={
      index:Uint8Array.of(4),width:0,height:0
    };
    nativeLoadHexzMap44c1cb(state,{
      beginResource:()=>calls.push('4032b0:'),
      openResource:(name:string)=>calls.push(`41fb35:${name}`),
      readResource:(index:number,output:unknown)=>calls.push(
        `41fc89:${index},${String(output)}`
      ),
      closeResource:()=>calls.push('4192c5:'),
      endResource:()=>calls.push('4032d0:'),
      call:(address:string,...args:unknown[])=>{
        calls.push(`${address}:${args.map(String).join(',')}`);
        if(address==='47fa40'){
          if(args[0]==='4aeb38')return destination;
          if(args[1]===0)return Uint8Array.of(9);
          if(args[1]===1)return Uint8Array.of(6);
          if(args[1]===2)return source;
        }
        return 0;
      }
    });
    expect(state.width).toBe(3);
    expect(state.height).toBe(2);
    expect(Array.from(destination.subarray(0,6))).toEqual([1,2,3,4,5,6]);
    expect(calls[0]).toBe('4032b0:');
    expect(calls[1]).toBe('41fb35:HEXZMAP.E5');
    expect(calls.at(-1)).toBe('4032d0:');
  });

  it('clears the 0x640 layer after the native map load',()=>{
    const layer=new Uint8Array(8000).fill(0xaa);
    const events:string[]=[];
    const state={
      index:Uint8Array.of(0),width:0,height:0
    };
    nativeLoadHexzMap44c188(state,{
      beginResource:()=>events.push('4032b0'),
      openResource:()=>events.push('41fb35'),
      readResource:()=>events.push('41fc89'),
      closeResource:()=>events.push('4192c5'),
      endResource:()=>events.push('4032d0'),
      call:(address:string,...args:unknown[])=>{
        events.push(address);
        if(address==='47fa40'){
          if(args[0]==='4aeb38'&&args[1]===8000)return layer;
          if(args[0]==='4aeb38')return new Uint8Array(0x640);
          if(args[1]===0)return Uint8Array.of(3);
          if(args[1]===1)return Uint8Array.of(3);
          if(args[1]===2)return new Uint8Array(1);
        }
        return 0;
      }
    });
    expect(layer.subarray(0,0x640).every(value=>value===0xff)).toBe(true);
    expect(layer[0x640]).toBe(0xaa);
    expect(events.at(-1)).toBe('456de6');
  });

  it('writes both ASCII scene-number digits before presenting',()=>{
    const state={
      bytes:Uint8Array.of(0),
      display:new Uint8Array(4),
      sceneIndex:-1
    };
    const calls:unknown[][]=[];
    nativeSetSceneNumber44c2e3(state,37,{
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return address==='40e090'?0x1234:0;
      }
    });
    expect(state.bytes[0]).toBe(37);
    expect(Array.from(state.display.subarray(2))).toEqual([0x33,0x37]);
    expect(state.sceneIndex).toBe(37);
    expect(calls).toEqual([
      ['40e090','4ae4a8'],
      ['47c5b4','4b7558','48e1f0',0x1234]
    ]);
  });

  it('uses the mode-dependent class-2 coordinate fallback order',()=>{
    const actors=Array.from(
      {length:0x73},(_,index)=>({bytes:Uint8Array.of(index)})
    );
    const calls:number[]=[];
    const host={
      actor:(slot:number)=>actors[slot],
      readWord:()=>(21<<8)|17,
      call:(address:string,...args:unknown[])=>{
        if(address==='418c90'){
          calls.push(Number((args[0] as {bytes:Uint8Array}).bytes[0]));
          return Number((args[0] as {bytes:Uint8Array}).bytes[0])===40?2:0;
        }
        return 0x2000;
      }
    };
    const forward=new Uint8Array(2);
    nativeFindBattleCoordinates44c38b(forward,1,host);
    expect(Array.from(forward)).toEqual([17,21]);
    expect(calls.at(-1)).toBe(40);

    calls.length=0;
    const reverse=new Uint8Array(2);
    nativeFindBattleCoordinates44c38b(reverse,0,host);
    expect(calls.slice(0,15)).toEqual(
      Array.from({length:0x0f},(_,index)=>index)
    );
    expect(calls[15]).toBe(0x23);
  });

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
    expect(events).toContain('4539dc:4932176,2311,5,0');
    expect(events.filter(event=>event.startsWith('438308:'))).toEqual([
      '438308:77,2311,7,0,255,255,1','438308:77,2311,7,0,255,255,1'
    ]);
    expect(events.some(event=>event.startsWith('45bba0:'))).toBe(true);
  });
});
