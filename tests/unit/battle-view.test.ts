import {describe,expect,it} from 'vitest';
import {
  nativeBattleViewPending,nativeDrawBattlefieldCells,
  nativeDrawBattlefieldTile,nativeDrawBattlefieldView,
  nativeHandleMouseWheelViewport,
  nativeProjectBattleViewportCoordinate,
  nativeRefreshPendingBattleView,
  nativeRefreshUnitCell,nativeSetBattleViewPending,
  type NativeBattleViewState
} from '../../src/native/functions/battleView';

function state():NativeBattleViewState{
  const bytes=Uint8Array.from({length:0x54},(_,index)=>index===0x50?1:0);
  bytes.set([1,2,20,15],0x44);
  return {
    bytes,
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
    nativeDrawBattlefieldView(state(),1,2,20,15,host);
    nativeDrawBattlefieldCells(state(),host);
    expect(calls).toEqual(['1:2:20:15','0:0:20:15']);
  });

  it('draws 0x4036F9 camera-offset map tiles in native order',()=>{
    const view=state();
    new DataView(view.bytes.buffer).setUint32(4,96,true);
    new DataView(view.bytes.buffer).setUint32(8,48,true);
    const calls:string[]=[];
    nativeDrawBattlefieldTile(view,2,3,10,{
      beginDrawing:()=>calls.push('begin'),
      tileAt:offset=>{
        calls.push(`tile:${offset}`);
        return 'tile';
      },
      drawTile:(source,x,y,width,height)=>
        calls.push(`${String(source)}:${x}:${y}:${width}:${height}`),
      endDrawing:()=>calls.push('end')
    });
    expect(calls).toEqual([
      'begin',`tile:${44*0x900}`,'tile:96:200:48:48','end'
    ]);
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

  it('preserves 0x47BF83 wheel, pending-refresh and camera order',()=>{
    const view=state();
    const data=new DataView(view.bytes.buffer);
    data.setUint32(0,1,true);
    data.setUint32(4,95,true);
    data.setUint32(8,90,true);
    data.setUint32(0x34,100,true);
    data.setUint32(0x38,100,true);
    data.setUint32(0x40,16,true);
    data.setUint32(0x50,1,true);
    const calls:string[]=[];
    const camera={x:0,y:0,width:0x270,height:0x180};
    nativeHandleMouseWheelViewport(
      'window',0,10|(100<<16),view,{
        sendScroll:(message,wParam,lParam)=>
          calls.push(`send:${message}:${wParam}:${lParam}`),
        refreshPendingView:{
          beginDrawing:()=>calls.push('begin'),
          clearBattlefield:mode=>calls.push(`clear:${mode}`),
          drawBattlefield:(x,y,width,height)=>
            calls.push(`draw:${x}:${y}:${width}:${height}`),
          endDrawing:()=>calls.push('end')
        },
        camera,
        invalidate:window=>calls.push(`invalidate:${String(window)}`),
        update:window=>calls.push(`update:${String(window)}`)
      }
    );
    expect(data.getUint32(0x14,true)).toBe(10);
    expect(data.getUint32(0x18,true)).toBe(84);
    expect(data.getUint32(4,true)).toBe(90);
    expect(data.getUint32(8,true)).toBe(56);
    expect(data.getUint32(0x50,true)).toBe(0);
    expect(camera).toMatchObject({x:48,y:48});
    expect(calls).toEqual([
      `send:5:0:${10|(100<<16)}`,
      'begin','clear:0','draw:1:2:20:15','end',
      'invalidate:window','update:window'
    ]);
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

  it('preserves 0x44FC4B raw and object-driven viewport projection',()=>{
    const view=state();
    const data=new DataView(view.bytes.buffer);
    data.setUint32(4,0x180,true);
    data.setUint32(8,0x120,true);
    data.setUint32(0x14,0xa80,true);
    data.setUint32(0x18,0x780,true);
    let recordReads=0,objectX=3;
    const host={objectRecord:()=>{
      recordReads++;
      return {bytes:Uint8Array.of(0,0,0,0,0,0,objectX,1)};
    }};
    expect(nativeProjectBattleViewportCoordinate(
      0x0c0a,4,2,0xff,view,host
    )).toBe(0x0603);
    expect(nativeProjectBattleViewportCoordinate(
      0x1e32,4,2,0xff,view,host
    )).toBe(0x1726);
    expect(recordReads).toBe(0);

    data.setUint32(4,0,true);
    data.setUint32(8,0,true);
    data.setUint32(0x14,0x180,true);
    data.setUint32(0x18,0x180,true);
    expect(nativeProjectBattleViewportCoordinate(
      0x0101,2,2,7,view,host
    )).toBe(0x0202);
    expect(recordReads).toBe(1);

    data.setUint32(0x14,0x180,true);
    objectX=4;
    expect(nativeProjectBattleViewportCoordinate(
      0x0103,2,2,7,view,host
    )).toBe(0x0101);
  });
});
