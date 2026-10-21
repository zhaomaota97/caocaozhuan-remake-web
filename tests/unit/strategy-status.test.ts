import {describe,expect,it} from 'vitest';
import {
  nativeApplyActorStatusMask,nativeApplyEffectStatus,nativeSetActorStatusLevel
} from '../../src/native/functions/strategyStatus';

describe('native strategy status leaves',()=>{
  it('preserves every 0x43F98E level transition',()=>{
    for(const [current,setLevel,expected] of [
      [0,0,0],[0,1,3],[2,1,3],[3,0,0],[3,1,6],
      [4,0,3],[4,1,6],[6,0,3],[6,1,6]
    ] as const){
      const record={bytes:new Uint8Array(0x24)};
      record.bytes[0x1b]=current;
      nativeSetActorStatusLevel(record,3,setLevel);
      expect(record.bytes[0x1b],`${current}/${setLevel}`).toBe(expected);
    }
  });

  it('preserves 0x420E25 status masks and refresh actor id',()=>{
    for(const [effect,mask] of [
      [0x1f,8],[0x20,8],[0x21,0x10],[0x22,0x10],
      [0x23,2],[0x24,2],[0x25,4]
    ] as const){
      const record={bytes:new Uint8Array(0x24)};
      record.bytes[0]=7;
      const refresh:string[]=[];
      nativeApplyActorStatusMask(effect,0,[record],{
        refresh:(actor)=>refresh.push(`refresh:${actor}`)
      });
      expect(record.bytes[0x1e]).toBe(mask);
      expect(refresh).toEqual(['refresh:7']);
    }
    const cleared={bytes:new Uint8Array(0x24)};
    cleared.bytes[0x1e]=0xff;cleared.bytes[0]=8;
    const refresh:string[]=[];
    nativeApplyActorStatusMask(0x43,0,[cleared],{
      refresh:(actor)=>refresh.push(`refresh:${actor}`)
    });
    expect(cleared.bytes[0x1e]).toBe(0xe1);
    expect(refresh).toEqual(['refresh:8']);
  });

  it('preserves 0x420CB2 status index and set/clear mapping',()=>{
    const cases:[number,number,number][]=[
      [0x17,0x1b,0],[0x19,0x1c,0],[0x1b,0x18,0],[0x1b,0x1a,0],
      [0x1d,0x19,0],[0x30,0x1d,3],[0x31,0x1b,3],[0x33,0x1c,3],
      [0x35,0x1a,3],[0x37,0x19,3]
    ];
    for(const [effect,offset,expected] of cases){
      const record={bytes:new Uint8Array(0x24)};
      record.bytes[0]=9;
      const refresh:string[]=[];
      nativeApplyEffectStatus({
        effectId:effect,targetSlot:0,battleRecords:[record],classIds:[24],
        dependencies:{refresh:(actor)=>refresh.push(`refresh:${actor}`)}
      });
      expect(record.bytes[offset],`${effect}/${offset}`).toBe(expected);
      expect(refresh).toEqual(['refresh:9']);
    }
  });
});
