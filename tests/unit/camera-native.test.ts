import {describe,expect,it} from 'vitest';
import {
  nativeCameraFollowActor,nativeCameraOffsetDelta,nativeCameraStepTo
} from '../../src/native/functions/camera';

describe('native camera chain',()=>{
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
      fromOrigin,10,9,20,20,(_camera,step)=>{
        first.push({x:step.x,y:step.y});
      }
    );
    expect(first.at(-1)).toEqual({x:11,y:10});

    const centered={x:10*0x30,y:10*0x30,width:960,height:640};
    const second:Array<{x:number;y:number}>=[];
    nativeCameraFollowActor(
      centered,10,10,20,20,(_camera,step)=>{
        second.push({x:step.x,y:step.y});
      }
    );
    expect(second).toEqual([
      {x:8,y:8},{x:7,y:7},{x:6,y:6},{x:5,y:5}
    ]);
  });
});
