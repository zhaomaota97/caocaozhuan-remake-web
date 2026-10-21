import {describe,expect,it} from 'vitest';
import {
  nativeEexFlagPredicateHandler,nativeEexItemSlotHandler,
  nativeEexMapSceneHandler,nativeEexPartySetupHandler,nativeEexSceneSwitchHandler,
  nativeEexPreapply69Handler,nativeEexPreapply70Handler,
  nativeEexPreapply71Handler,nativeEexPreapply72Handler
} from '../../src/native/script/eexRemainingHandlers';

describe('remaining native EEX handlers',()=>{
  it('evaluates required and forbidden flags',()=>{
    const flags=[1,1,0];
    expect(nativeEexFlagPredicateHandler([0,1],[2],flags)).toBe(1);
    expect(nativeEexFlagPredicateHandler([0,2],[],flags)).toBe(0);
    expect(nativeEexFlagPredicateHandler([0],[1],flags)).toBe(0);
    expect(nativeEexFlagPredicateHandler([0x8000],[],flags)).toBe(5);
  });

  it('preserves party setup and scene switch commands',()=>{
    expect(nativeEexPartySetupHandler([
      0,3,5,6,0xffff,0xffff,0xffff,7,0xffff,0xffff,0xffff,0xffff
    ])).toEqual({
      status:1,
      command:{
        mode:0,limit:3,forced:[5,6,0xffff,0xffff,0xffff],
        excluded:[7,0xffff,0xffff,0xffff,0xffff]
      }
    });
    expect(nativeEexSceneSwitchHandler([1,9,10,0xffff,11])).toEqual({
      status:2,command:{mode:1,value:10}
    });
    expect(nativeEexSceneSwitchHandler([3,1,2,3,4])).toEqual({
      status:2,command:{mode:3,value:4}
    });
  });

  it('preserves map scene and item-slot reads',()=>{
    expect(nativeEexMapSceneHandler([2,10,11,3,4])).toEqual({
      status:1,command:{mode:2,x:10,y:11,first:3,second:4}
    });
    expect(nativeEexItemSlotHandler([
      17,5,1,6,2,7,0xffff
    ])).toEqual({
      status:1,
      command:{
        unitId:17,
        slots:[
          {slot:0,itemId:5,parameter:1},
          {slot:1,itemId:6,parameter:2},
          {slot:2,itemId:7,parameter:255}
        ]
      }
    });
    expect(nativeEexItemSlotHandler([0x200,0,0,0,0,0,0])).toEqual({status:0});
  });

  it('reads every preapplied battle setup frame before fixture handoff',()=>{
    expect(nativeEexPreapply69Handler(Array.from({length:10},(_,i)=>i))).toEqual({
      status:1,command:{opcode:69,rows:[Array.from({length:10},(_,i)=>i)]}
    });
    expect(nativeEexPreapply70Handler(Array.from({length:22},(_,i)=>i))).toEqual({
      status:1,command:expect.objectContaining({
        opcode:70,rows:[Array.from({length:11},(_,i)=>i),Array.from({length:11},(_,i)=>i+11)]
      })
    });
    expect(nativeEexPreapply71Handler(Array.from({length:22},(_,i)=>i))).toEqual({
      status:1,command:expect.objectContaining({opcode:71,rows:expect.any(Array)})
    });
    expect(nativeEexPreapply72Handler(Array.from({length:6},(_,i)=>i))).toEqual({
      status:1,command:{opcode:72,rows:[Array.from({length:6},(_,i)=>i)]}
    });
    expect(nativeEexPreapply69Handler([0x8000])).toEqual({status:5});
  });
});
