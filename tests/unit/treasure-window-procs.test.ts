import {describe,expect,it} from 'vitest';
import {
  nativeBindTreasureItem470103,
  nativeBuildTreasureGrid47072d,
  nativeLayoutTreasureDialog470e93,
  nativeCloseTreasureDialog470036,
  nativePaintTreasureItemPane47018c,
  nativeMoveTreasureRect4708f1,
  nativeScrollTreasureRows470c62,
  nativeTreasureScrollCommand470df3,
  nativeTreasureMouseProc47026d
} from '../../src/native/functions/treasureWindowProcs';

function fixture(){
  const state={
    window:'window',
    firstWindow:'first',
    secondWindow:'second',
    mainWindow:'main',
    bindState:'bind',
    itemIndex:3,
    itemPointer:'item',
    itemExtra:7,
    colorIndex:4,
    itemValue:9,
    dragging:0
  };
  const calls:unknown[][]=[];
  const host={
    moduleHandle:'module',
    showWindow:(window:unknown,command:number)=>{
      calls.push(['show',window,command]);
    },
    setParent:(window:unknown,parent:unknown)=>{
      calls.push(['parent',window,parent]);
    },
    dialogItem:(_window:unknown,id:number)=>{
      calls.push(['item',id]);return id===0x415?'name':'color';
    },
    bindWindow:(controller:unknown,window:unknown)=>{
      calls.push(['bind',controller,window]);
    },
    moveText:(target:unknown,x:number,y:number)=>{
      calls.push(['move-text',target,x,y]);
    },
    clientRect:()=>({left:0,top:0,right:100,bottom:20}),
    clientToScreen:(
      _window:unknown,point:{x:number;y:number}
    )=>calls.push(['client-screen',point]),
    windowRect:()=>({left:0,top:0,right:100,bottom:100}),
    pointInRect:()=>true,
    captureWindow:()=> 'window',
    setCapture:(window:unknown)=>calls.push(['capture',window]),
    releaseCapture:()=>calls.push(['release']),
    dispatchBase:(
      message:number,wParam:unknown,lParam:unknown
    )=>{
      calls.push(['base',message,wParam,lParam]);return 0;
    },
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);
      if(address==='472c70')return 5;
      if(address==='45f670')return 11;
      if(address==='472840')return 1;
      return 0;
    }
  };
  return{state:state as any,host,calls};
}

describe('native treasure window procedures',()=>{
  it('closes and reparents both 0x470036 windows',()=>{
    const test=fixture();
    nativeCloseTreasureDialog470036(test.state,test.host);
    expect(test.calls).toEqual([
      ['show','first',0],['show','second',0],
      ['parent','first','main'],['parent','second','main'],
      ['46e9db',test.state]
    ]);
  });

  it('binds and updates the 0x470103 item controls',()=>{
    const test=fixture();
    nativeBindTreasureItem470103(test.state,test.host);
    expect(test.calls).toEqual([
      ['item',0x415],['bind','bind','name'],
      ['472c70',0x004a1140+3*0x19],
      ['45f670',0x00492e14],
      ['move-text','bind',11,5],
      ['40c843',0x004a1140+3*0x19,'window','item',7]
    ]);
  });

  it('paints the 0x47018C item color pane',()=>{
    const test=fixture();
    test.host.dialogItem=()=> 'color';
    nativePaintTreasureItemPane47018c(
      test.state,'dc','color',test.host
    );
    expect(test.calls[0]).toEqual(['40e340','dc','color']);
    expect(test.calls).toContainEqual([
      '46146f',expect.any(Uint8Array),'dc',
      {left:0,top:0,right:100,bottom:20},0,5
    ]);
  });

  it('preserves 0x47026D drag, release and dispatch paths',()=>{
    const test=fixture();
    nativeTreasureMouseProc47026d(
      test.state,0x202,0,0,test.host
    );
    expect(test.calls).toEqual([
      ['472840',test.state],['47024b',test.state,0],
      ['40bef7','window',9,1,0],['release'],
      ['base',0x202,0,0]
    ]);
  });

  it('expands 0x4708F1 treasure rectangles in all eight directions',()=>{
    const host={
      windowRect:()=>({left:0,top:0,right:102,bottom:104}),
      clientRect:()=>({left:0,top:0,right:100,bottom:100}),
      cellSize:()=>({width:20,height:20}),
      scrollRange:()=>({minimum:0,maximum:10}),
      scrollPosition:()=>0,
      scrollWindow:()=>{},
      invalidateRect:()=>{},
      setScrollPosition:()=>{},
      setScrollTo:()=>{}
    };
    const state={window:'window',columns:3,rows:6};
    const left:[number,number,number,number]=[10,10,50,50];
    expect(nativeMoveTreasureRect4708f1(
      state,1,left,host
    )).toBe(1);
    expect(left[0]).toBe(28);
    const all:[number,number,number,number]=[10,10,10,10];
    expect(nativeMoveTreasureRect4708f1(state,8,all,host)).toBe(1);
    expect(all[2]).toBe(32);
    expect(all[3]).toBe(34);
    expect(nativeMoveTreasureRect4708f1(state,9,all,host)).toBe(0);
  });

  it('preserves 0x470C62 scroll and 0x470DF3 command mapping',()=>{
    const calls:unknown[][]=[];
    const host={
      windowRect:()=>({left:0,top:0,right:0,bottom:0}),
      clientRect:()=>({left:0,top:0,right:100,bottom:100}),
      cellSize:()=>({width:20,height:20}),
      scrollRange:()=>({minimum:0,maximum:10}),
      scrollPosition:()=>2,
      scrollWindow:(
        _window:unknown,dx:number,dy:number,
        scrollRect:unknown,clipRect:unknown,flags:number
      )=>calls.push(['scroll-window',dx,dy,scrollRect,clipRect,flags]),
      invalidateRect:(
        _window:unknown,rect:unknown,erase:boolean
      )=>calls.push(['invalidate',rect,erase]),
      setScrollPosition:(
        _window:unknown,position:number,redraw:boolean
      )=>calls.push(['set-scroll',position,redraw]),
      setScrollTo:(position:number)=>calls.push(['scroll-to',position])
    };
    const state={window:'window',columns:3,rows:6};
    nativeScrollTreasureRows470c62(state,4,host);
    expect(calls[0]).toEqual([
      'scroll-window',0,-40,
      {left:0,top:-40,right:60,bottom:300},
      {left:0,top:0,right:100,bottom:100},3
    ]);
    expect(calls.at(-1)).toEqual(['set-scroll',4,true]);
    calls.length=0;
    nativeTreasureScrollCommand470df3(state,2,-1,host);
    expect(calls.at(-1)).toEqual(['set-scroll',0,true]);
  });

  it('builds the 0x47072D treasure grid and native window size',()=>{
    const calls:unknown[][]=[];
    const state={
      window:'grid',
      columns:0,rows:0,visibleCount:0,entryCount:0,
      entries:[] as Array<{index:number;itemId:number;window:unknown}>
    };
    nativeBuildTreasureGrid47072d(state,{
      clientRect:()=>({left:0,top:0,right:100,bottom:100}),
      parentWindow:()=> 'parent',
      windowRect:(window:unknown)=>window==='parent'
        ?{left:0,top:0,right:200,bottom:200}
        :{left:0,top:0,right:102,bottom:104},
      fixedClientRect:()=>({left:0,top:0,right:100,bottom:100}),
      cellSize:()=>({width:20,height:20}),
      setScrollPosition:(window:unknown,position:number,redraw:boolean)=>{
        calls.push(['scroll',window,position,redraw]);
      },
      moveWindow:(
        window:unknown,x:number,y:number,
        width:number,height:number,flags:number
      )=>calls.push(['move',window,x,y,width,height,flags]),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='409600'){
          return args[0]===0x004a1140 ||
            args[0]===0x004a1140+2*0x19||
            args[0]===0x004a1140+3*0x19?1:0;
        }
        if(address==='470664')return args[0]===state.entries[1]?1:0;
        return 0;
      }
    });
    expect(state.columns).toBe(3);
    expect(state.rows).toBe(6);
    expect(state.entryCount).toBe(3);
    expect(state.visibleCount).toBe(1);
    expect(calls).toContainEqual(['scroll','grid',0,false]);
    expect(calls.at(-1)).toEqual([
      'move','grid',69,38,62,124,0
    ]);
  });

  it('resizes 0x470E93 number-entry controls from native dialog units',()=>{
    const calls:unknown[][]=[];
    nativeLayoutTreasureDialog470e93({
      dialogWindow:'dialog',mainWindow:'main',controllerState:'controller'
    },{
      bindController:(
        controller:unknown,resourceId:number,window:unknown
      )=>calls.push(['bind',controller,resourceId,window]),
      controllerWindow:()=> 'control-window',
      dialogItem:(_window:unknown,id:number)=>{
        calls.push(['item',id]);return `item-${id}`;
      },
      setWindowPosition:(
        window:unknown,x:number,y:number,
        width:number,height:number,flags:number
      )=>calls.push(['position',window,x,y,width,height,flags]),
      windowRect:(window:unknown)=>window==='dialog'
        ?{left:0,top:0,right:300,bottom:200}
        :{left:0,top:0,right:200,bottom:100},
      clientRect:()=>({left:0,top:0,right:100,bottom:80}),
      controlRect:(control:unknown)=>control==='item-2'
        ?{left:20,top:20,right:60,bottom:40}
        :{left:5,top:30,right:50,bottom:50},
      dialogBaseUnitsHeight:()=>8,
      setControlText:(control:unknown,textId:number)=>{
        calls.push(['text',control,textId]);
      },
      showWindow:(window:unknown,command:number)=>{
        calls.push(['show',window,command]);
      },
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    });
    expect(calls).toContainEqual([
      'position','item-2',120,108,0,0,5
    ]);
    expect(calls).toContainEqual([
      'position',`item-${0x59d}`,5,118,0,0,5
    ]);
    expect(calls).toContainEqual([
      'position','dialog',0,0,400,288,6
    ]);
    expect(calls).toContainEqual(['text',`item-${0x59d}`,0x00486ec8]);
    expect(calls.at(-1)).toEqual(['show','control-window',5]);
  });
});
