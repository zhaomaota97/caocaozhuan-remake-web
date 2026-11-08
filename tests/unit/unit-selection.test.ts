import {describe,expect,it} from 'vitest';
import {
  createNativeUnitSelection4541a9,
  nativeRunUnitSelection4541a9,
  nativeSelectUnit45418f
} from '../../src/native/functions/unitSelection';

function state(){
  return{
    initialized:true,
    selection:Uint8Array.of(5,6),
    selectionActive:false,
    currentActorSlot:1
  };
}

describe('native unit selection controller',()=>{
  it('takes the native immediate-exit path without clearing the selection',()=>{
    const calls:unknown[][]=[];
    const initial=state();
    const result=nativeSelectUnit45418f(initial,{
      mainWindow:'main',
      mapWidth:20,
      actors:[],
      currentSelection:()=>Uint8Array.of(5,6),
      buffer:()=>Uint8Array.of(0),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='435884')return 4;
        if(address==='42c56b')return 1;
        return 0;
      }
    });
    expect(result).toBe(initial.selection);
    expect(Array.from(result)).toEqual([5,6]);
    expect(calls.map(([address])=>address)).toEqual([
      '453e32','453ea8','435884','SendMessageA',
      '42c56b','42c56b','453e32'
    ]);
  });

  it('clears selection byte zero when the loop exits through action two',()=>{
    const calls:string[]=[];
    let actions=0;
    const selected=state();
    nativeRunUnitSelection4541a9(selected,0,0xff,{
      mainWindow:'main',
      mapWidth:20,
      actors:[],
      currentSelection:()=>Uint8Array.of(5,6),
      buffer:()=>Uint8Array.of(0),
      call:(address:string)=>{
        calls.push(address);
        if(address==='42c56b')return actions++===0?0:2;
        if(address==='454709')return 1;
        return 0;
      }
    });
    expect(selected.selection[0]).toBe(0xff);
    expect(selected.selection[1]).toBe(6);
    expect(calls).toContain('47eac4');
    expect(calls.filter(address=>address==='453e32')).toHaveLength(2);
  });

  it('preserves class-2 comparison and panel dispatch order',()=>{
    const actors=Array.from(
      {length:5},(_,index)=>({bytes:Uint8Array.of(index,0,0,0,1)})
    );
    actors[1]!.bytes[4]=0x23;
    actors[3]!.bytes[4]=1;
    actors[3]!.bytes[0]=0x33;
    const calls:unknown[][]=[];
    let slotReads=0,actions=0;
    const selected=state();
    nativeRunUnitSelection4541a9(selected,0,0xff,{
      mainWindow:'main',
      mapWidth:20,
      actors,
      currentSelection:()=>Uint8Array.of(2,4),
      buffer:()=>Uint8Array.of(0),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='42c56b')return actions++===0?0:2;
        if(address==='435884')return slotReads++===0?0xff:3;
        if(address==='454709')return 1;
        if(address==='418c90')return 2;
        if(address==='406710'){
          return (args[0] as {bytes:Uint8Array}).bytes[4]!<0x23?1:0;
        }
        if(address==='45f670')return 0x33;
        if(address==='IsWindowVisible')return 1;
        return 0;
      }
    });
    expect(selected.selection[0]).toBe(0xff);
    expect(calls).toContainEqual(['4404bd',actors[3],0,1,0xff]);
    expect(calls).toContainEqual(['479795',0x33]);
    expect(calls.some(([address])=>address==='44049e')).toBe(false);
  });

  it('advances 0x4541A9 one native message-loop frame at a time',()=>{
    const calls:string[]=[];
    let actionReads=0;
    let slotReads=0;
    const selected=state();
    const actors=Array.from({length:4},()=>({
      bytes:Uint8Array.of(0,0,0,0,1)
    }));
    const continuation=createNativeUnitSelection4541a9(
      selected,4,0xff,{
        mainWindow:'main',mapWidth:20,actors,
        currentSelection:()=>Uint8Array.of(2,4),
        buffer:()=>Uint8Array.of(0xff),
        call:(address:string)=>{
          calls.push(address);
          if(address==='42c56b')return actionReads++<2?0:2;
          if(address==='435884')return slotReads++===0?0xff:3;
          if(address==='418c90')return 2;
          return 0;
        }
      }
    );
    expect(continuation.next()).toEqual({status:'poll'});
    const firstFrameCalls=[...calls];
    expect(firstFrameCalls).toContain('47eac4');
    expect(firstFrameCalls).toContain('44049e');
    expect(firstFrameCalls.filter(address=>address==='42c56b'))
      .toHaveLength(2);
    expect(continuation.next()).toEqual({
      status:'complete',selection:selected.selection
    });
    expect(selected.selection[0]).toBe(0xff);
    expect(calls.filter(address=>address==='42c56b')).toHaveLength(4);
  });
});
