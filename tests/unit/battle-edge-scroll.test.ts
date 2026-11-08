import {describe,expect,it} from 'vitest';
import {nativeScrollBattlefieldAtEdges454709}
  from '../../src/native/functions/battleEdgeScroll';
import type {NativeBattleViewState}
  from '../../src/native/functions/battleView';

function setup(mouseX:number,mouseY:number){
  const bytes=new Uint8Array(0x1b90);
  const data=new DataView(bytes.buffer);
  data.setInt32(0x14,10*0x30,true);
  data.setInt32(0x18,10*0x30,true);
  data.setInt32(0x3c,0,true);
  data.setInt32(0x40,40,true);
  data.setInt32(0x50,0,true);
  data.setInt32(0x1b70,mouseX,true);
  data.setInt32(0x1b74,mouseY,true);
  const view:NativeBattleViewState={
    bytes,x:0,y:0,width:10,height:10,
    cellWidth:10*0x30,cellHeight:10*0x30
  };
  const mouseState={bytes:new Uint8Array(0x40),window:'main'};
  let now=0;
  const calls:string[]=[];
  return {
    view,calls,
    setMouseAction:(value:number)=>
      new DataView(mouseState.bytes.buffer).setUint32(0x28,value,true),
    host:{
      view,camera:{x:0,y:0,width:10*0x30,height:10*0x30},
      mapWidth:20,mapHeight:20,
      clientRect:{left:0,top:0,right:640,bottom:440},
      popupUnderCursor:()=>false,
      activeWindowIsMain:()=>true,
      direction:{value:-1},
      menu:{
        timer:{value:0},
        mouseState,
        mouse:{
          pumpOne:()=>calls.push('mouse-pump'),
          activeWindow:()=>'main',mainWindow:()=>'main',
          cursorPosition:()=>({x:0,y:0}),
          screenToClient:()=>({x:0,y:0}),
          clientRect:()=>({left:0,top:0,right:640,bottom:440})
        },
        nowMs:()=>now+=100,
        pump:()=>calls.push('pump')
      },
      refreshViewHost:{
        beginDrawing:()=>calls.push('begin'),
        clearBattlefield:(mode:number)=>calls.push(`clear:${mode}`),
        drawBattlefield:(x:number,y:number,width:number,height:number)=>
          calls.push(`draw:${x}:${y}:${width}:${height}`),
        endDrawing:()=>calls.push('end')
      },
      setCursorMode:(mode:number)=>calls.push(`cursor:${mode}`)
    }
  };
}

describe('native battle edge scrolling',()=>{
  it('moves one camera cell from the right edge',()=>{
    const base=setup(479,100);
    expect(nativeScrollBattlefieldAtEdges454709(base.host)).toBe(1);
    expect(new DataView(base.view.bytes.buffer).getInt32(4,true)).toBe(0x30);
    expect(base.host.direction.value).toBe(2);
    expect(base.calls).toContain('cursor:2');
  });

  it('uses the click-speed multiplier and clamps at the map edge',()=>{
    const base=setup(479,100);
    base.setMouseAction(1);
    expect(nativeScrollBattlefieldAtEdges454709(base.host)).toBe(1);
    expect(new DataView(base.view.bytes.buffer).getInt32(8,true)).toBe(0);
    expect(new DataView(base.view.bytes.buffer).getInt32(4,true)).toBe(8*0x30);
  });

  it('does not scroll from the top chrome strip',()=>{
    const base=setup(100,20);
    expect(nativeScrollBattlefieldAtEdges454709(base.host)).toBe(0);
    expect(base.calls).toEqual(['cursor:12']);
  });
});
