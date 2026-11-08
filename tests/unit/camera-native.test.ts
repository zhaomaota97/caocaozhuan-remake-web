import {describe,expect,it} from 'vitest';
import {
  nativeBattleCellToClient,nativeClientCellToBattleCell,
  nativeCameraFocusActor,nativeCameraFollowActor,
  nativeCameraOffsetDelta,nativeCameraStepTo,
  nativeCenterCameraAfterActorMove455298,nativeCenterCameraOnTile
} from '../../src/native/functions/camera';

describe('native camera chain',()=>{
  it('converts cells and camera offsets with native byte wrapping',()=>{
    const bytes=new Uint8Array(0x1c);
    const set=(offset:number,value:number)=>{
      for(let index=0;index<4;index++)bytes[offset+index]=value>>>(index*8);
    };
    set(0x04,0x60);set(0x08,0x30);
    const packed=(5&0xff)|((4&0xff)<<8);
    expect(nativeBattleCellToClient({bytes},packed)).toEqual({
      x:0x90,y:0xc8
    });
    expect(nativeClientCellToBattleCell({bytes},packed)).toEqual({
      x:3,y:3
    });
    expect(nativeClientCellToBattleCell(
      {bytes},(1&0xff)|((0&0xff)<<8)
    )).toEqual({x:0xff,y:0xff});
  });

  it('computes the half-viewport low-byte delta',()=>{
    expect(nativeCameraOffsetDelta(10,0)).toBe(10);
    expect(nativeCameraOffsetDelta(10,5)).toBe(5);
    expect(nativeCameraOffsetDelta(3,5)).toBe(0);
    expect(nativeCameraOffsetDelta(0xfe,1)).toBe(0xfd);
  });

  it('commits every discrete native camera step',()=>{
    const camera={x:0,y:0,width:960,height:640};
    const commits:Array<{x:number;y:number}>=[];
    nativeCameraStepTo(camera,4,4,(_camera,step)=>{
      commits.push({x:camera.x/0x30,y:camera.y/0x30});
      expect(step).toEqual(commits.at(-1));
    });
    expect(commits).toEqual([{x:2,y:2},{x:3,y:3},{x:4,y:4}]);
  });

  it('follows an actor through the native offset and clamp path',()=>{
    const fromOrigin={x:0,y:0,width:960,height:640};
    const first:Array<{x:number;y:number}>=[];
    nativeCameraFollowActor(
      fromOrigin,10,6,10,6,20,20,(_camera,step)=>{
        first.push({x:step.x,y:step.y});
      }
    );
    expect(first).toEqual([]);

    const edge={x:2*0x30,y:2*0x30,width:4*0x30,height:4*0x30};
    const second:Array<{x:number;y:number}>=[];
    nativeCameraFollowActor(
      edge,3,3,7,7,10,10,(_camera,step)=>{
        second.push({x:step.x,y:step.y});
      }
    );
    expect(second).toEqual([
      {x:3,y:3},{x:4,y:4}
    ]);
  });

  it('centers and clamps 0x45503F in native tile units',()=>{
    const bytes=new Uint8Array(0x20);
    const set=(offset:number,value:number)=>{
      for(let index=0;index<4;index++)bytes[offset+index]=value>>>(index*8);
    };
    set(0x14,0x60);set(0x18,0x60);
    const steps=nativeCenterCameraOnTile({
      record:{bytes},x:3,y:4,mapWidth:10,mapHeight:10
    });
    expect(steps).toEqual([{x:1,y:1},{x:2,y:2},{x:2,y:3}]);
    expect([bytes[4],bytes[8]]).toEqual([0x60,0x90]);

    set(4,0);set(8,0);
    nativeCenterCameraOnTile({
      record:{bytes},x:9,y:9,mapWidth:10,mapHeight:10
    });
    expect(Math.trunc((bytes[4]|(bytes[5]<<8))/0x30)).toBe(8);
    expect(Math.trunc((bytes[8]|(bytes[9]<<8))/0x30)).toBe(8);
  });

  it('preserves 0x454F10 minimal and centered actor camera paths',()=>{
    const camera={x:0,y:0,width:480,height:288};
    expect(nativeCameraFocusActor(camera,12,4,0,20,32))
      .toEqual([{x:1,y:0},{x:2,y:0},{x:3,y:0}]);
    expect(camera).toMatchObject({x:3*48,y:0});
    const centered={x:0,y:0,width:480,height:288};
    expect(nativeCameraFocusActor(centered,12,12,1,20,32).at(-1))
      .toEqual({x:7,y:9});
    const unchanged={x:48,y:48,width:480,height:288};
    expect(nativeCameraFocusActor(unchanged,5,5,0,20,32)).toEqual([]);
  });

  it('runs 0x455298 wait, target copy and center order',()=>{
    const calls:unknown[][]=[];
    const state={waitFlag:1,coords:{x:0,y:0}};
    nativeCenterCameraAfterActorMove455298(state,3,'actor',{
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='418c90')return 2;
        if(address==='41e5f6'){
          if(calls.filter(([name])=>name==='41e5f6').length===2){
            state.waitFlag=0;
          }
        }
        if(address==='403360')return 0x9000;
        if(address==='4065a0'){
          state.coords.x=7;
          state.coords.y=9;
        }
        return 0;
      }
    });
    expect(calls).toEqual([
      ['45f710',state.coords],
      ['418c90',0x004b2cbc],
      ['41e5f6'],['41e5f6'],
      ['403360',0x004b2cbc],
      ['4065a0',state.coords,0x9000],
      ['45461c','actor'],
      ['45503f','actor',7,9],
      ['4544d3','actor',state.coords],
      ['44049e',0x004b2cbc]
    ]);

    calls.length=0;
    state.waitFlag=1;
    nativeCenterCameraAfterActorMove455298(state,3,'actor',{
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return address==='418c90'?1:0;
      }
    });
    expect(calls).toEqual([
      ['45f710',state.coords],['418c90',0x004b2cbc]
    ]);
    expect(state.waitFlag).toBe(1);
  });
});
