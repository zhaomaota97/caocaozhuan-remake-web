import {describe,expect,it} from 'vitest';
import {
  nativeBattleViewPending,nativeDrawBattlefieldCells,
  nativeDrawBattlefieldView,nativeRefreshPendingBattleView,
  nativeRefreshUnitCell,nativeSetBattleViewPending,
  type NativeBattleViewState
} from '../../src/native/functions/battleView';

function state():NativeBattleViewState{
  return {
    bytes:Uint8Array.from({length:0x54},(_,index)=>index===0x50?1:0),
    x:1,y:2,width:20,height:15,
    cellWidth:960,cellHeight:720
  };
}

describe('native battle view refresh',()=>{
  it('preserves the 0x453E97/453E81 pending flag',()=>{
    const view=state();
    expect(nativeBattleViewPending(view)).toBe(true);
    nativeSetBattleViewPending(view,false);
    expect(nativeBattleViewPending(view)).toBe(false);
  });

  it('draws both native viewport forms',()=>{
    const calls:string[]=[];
    const host={drawBattlefield:(
      x:number,y:number,width:number,height:number
    )=>calls.push(`${x}:${y}:${width}:${height}`)};
    nativeDrawBattlefieldView(state(),host);
    nativeDrawBattlefieldCells(state(),host);
    expect(calls).toEqual(['1:2:20:15','0:0:20:15']);
  });

  it('preserves 0x453E32 transaction and pending clear order',()=>{
    const view=state();
    const calls:string[]=[];
    nativeRefreshPendingBattleView(view,{
      beginDrawing:()=>calls.push('begin'),
      clearBattlefield:mode=>calls.push(`clear:${mode}`),
      drawBattlefield:(x,y,width,height)=>
        calls.push(`draw:${x}:${y}:${width}:${height}`),
      endDrawing:()=>calls.push('end')
    });
    expect(nativeBattleViewPending(view)).toBe(false);
    expect(calls).toEqual([
      'begin','clear:0','draw:1:2:20:15','end'
    ]);
    calls.length=0;
    nativeRefreshPendingBattleView(view,{
      beginDrawing:()=>calls.push('begin'),
      clearBattlefield:()=>calls.push('clear'),
      drawBattlefield:()=>calls.push('draw'),
      endDrawing:()=>calls.push('end')
    });
    expect(calls).toEqual([]);
  });

  it('preserves 0x43FCC9 active-unit relative cell refresh',()=>{
    const view=state();
    new DataView(view.bytes.buffer).setUint32(4,96,true);
    new DataView(view.bytes.buffer).setUint32(8,48,true);
    const unit={bytes:new Uint8Array(0x24)};
    unit.bytes[0x0c]=2;
    unit.bytes[6]=10;
    unit.bytes[7]=20;
    const calls:string[]=[];
    nativeRefreshUnitCell(unit,view,{
      drawCells:(x,y,width,height)=>calls.push(`${x}:${y}:${width}:${height}`)
    });
    expect(calls).toEqual(['8:19:1:1']);
    unit.bytes[0x0c]=1;
    nativeRefreshUnitCell(unit,view,{
      drawCells:(x,y,width,height)=>calls.push(`${x}:${y}:${width}:${height}`)
    });
    expect(calls).toEqual(['8:19:1:1']);
  });
});
