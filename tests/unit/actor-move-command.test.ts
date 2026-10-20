import {describe,expect,it} from 'vitest';
import {nativeEexActorMoveCommand} from '../../src/native/script/actorMoveCommand';

describe('native scripted actor move command',()=>{
  const context={
    battleStateIsThree:true,
    actorIdAtSlot:(slot:number)=>[0,91][slot],
    statusClassAtSlot:(slot:number)=>slot===1?3:2
  };

  it('resolves direct and current-slot targets',()=>{
    expect(nativeEexActorMoveCommand(0,71,0,23,17,3,context)).toEqual({
      status:1,command:{unitId:71,x:23,y:17,direction:3}
    });
    expect(nativeEexActorMoveCommand(1,65535,1,12,8,2,context)).toEqual({
      status:1,command:{unitId:91,x:12,y:8,direction:2}
    });
    expect(nativeEexActorMoveCommand(0,71,0,1,1,65535,context)).toEqual({
      status:1,command:{unitId:71,x:1,y:1,direction:2}
    });
  });

  it('preserves no-op, class-filter, and parameter-read branches',()=>{
    expect(nativeEexActorMoveCommand(2,71,0,1,1,0,context)).toEqual({status:1});
    expect(nativeEexActorMoveCommand(1,0,0,1,1,0,context)).toEqual({status:1});
    expect(nativeEexActorMoveCommand(0,71,0,1,1,0,{
      ...context,battleStateIsThree:false
    })).toEqual({status:1});
    expect(nativeEexActorMoveCommand(0x8000,71,0,1,1,0,context)).toEqual({status:5});
    expect(nativeEexActorMoveCommand(0,71,0,0x80000000,1,0,context)).toEqual({status:5});
  });
});
