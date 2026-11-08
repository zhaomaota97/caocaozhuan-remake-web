import {describe,expect,it} from 'vitest';
import {
  nativeDrawMenuRow473c61,
  nativeFindPressedMenuRow4741df,
  nativeHitTestMenuRow473e33,
  nativePaintMenuRows4740e5,
  nativeUpdateMenuScroll47371d
} from '../../src/native/functions/menuViewport';

function row(index=0){
  return{
    x:16,y:10,width:80,height:20,flags:0,
    text:Uint8Array.of(0x41,0x42,0x43,0),
    index,pressed:0
  };
}

function inputHost(
  point:{x:number;y:number},action:number,calls:unknown[][],
  onPump=()=>{}
){
  const window={};
  const mouseState={bytes:new Uint8Array(0x40),window};
  new DataView(mouseState.bytes.buffer).setInt32(0x28,action,true);
  return{
    mouseState,cursorVisibility:{visible:1},
    showCursor:(command:number)=>calls.push(['show',command]),
    pumpOne:onPump,
    activeWindow:()=>window,mainWindow:()=>window,
    cursorPosition:()=>point,
    screenToClient:(_window:unknown,input:{x:number;y:number})=>input,
    clientRect:()=>({left:0,top:0,right:100,bottom:100}),
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);return 0;
    }
  };
}

describe('native menu viewport',()=>{
  it('draws the 0x473C61 menu border and centered label',()=>{
    const calls:unknown[][]=[];
    const target=row(2);
    nativeDrawMenuRow473c61(target,{
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return address==='47fc5a'?3:0;
      }
    });
    expect(calls.map(([address])=>address)).toEqual([
      '47fc5a','40ed36','40ec84','40ecbc','47cae3','41e5db',
      '47d1f1','47dbc3','47d1f1','47dbc3','47d1f1','47dbc3',
      '47d1f1','MoveToXY','MoveToXY','40faa0','41e5f6'
    ]);
    expect(calls[2]).toEqual(['40ec84',0x00492f38,0x3a]);
    expect(calls[13]).toEqual(['MoveToXY',0x00492f38,3,12]);
    expect(calls[15]).toEqual(['40faa0',target.text]);
    expect(calls[14]).toEqual(['MoveToXY',0x00492f38,5,12]);
  });

  it('keeps the 0x473C61 text draw when the string is empty',()=>{
    const calls:string[]=[];
    const empty=row(0);
    empty.text=Uint8Array.of(0);
    nativeDrawMenuRow473c61(empty,{
      call:(address:string)=>{
        calls.push(address);
        return 0;
      }
    });
    expect(calls.filter(address=>address==='MoveToXY')).toHaveLength(2);
    expect(calls.at(-2)).toBe('40faa0');
    expect(calls.at(-1)).toBe('41e5f6');
  });

  it('preserves 0x473E33 pressed-row selection and outside release',()=>{
    const target=row(4);
    const calls:unknown[][]=[];
    let updates=0;
    const host=inputHost({x:20,y:12},1,calls,()=>{updates++;});
    expect(nativeHitTestMenuRow473e33(target,host)).toBe(4);
    expect(updates).toBe(3);
    expect(calls).toContainEqual(['47467a',0x004b69b0,0,1]);
    expect(calls).toContainEqual(['42c4e0']);

    target.pressed=0;
    expect(nativeHitTestMenuRow473e33(
      target,inputHost({x:1,y:1},1,calls)
    )).toBe(0xff);
    expect(target.pressed).toBe(0);
  });

  it('paints all 0x4740E5 rows with native compact offsets and flags',()=>{
    const calls:unknown[][]=[];
    const rows=[row(0),row(1)];
    nativePaintMenuRows4740e5({
      count:2,byte1:4,rows,rowFlags:[1,0]
    },3,5,20,false,{
      ...inputHost({x:0,y:0},0,calls),
      rowText:(index:number)=>index,
    });
    expect(calls.filter(([address])=>address==='42fab0')).toEqual([
      ['42fab0',rows[0],3,5,6,0x14,0,0,0x40],
      ['42fab0',rows[1],3,25,6,0x14,1,1,0x100]
    ]);
  });

  it('stops 0x4741DF at the first non-0xFF row',()=>{
    const rows=[row(0),row(1),row(2)];
    let count=0;
    expect(nativeFindPressedMenuRow4741df({
      count:3,byte1:4,rows,rowFlags:[1,1,1]
    },{
      ...inputHost({x:20,y:12},1,[]),
      call:(_address:string,..._args:unknown[])=>{count++;return 0;}
    })).toBe(0);
    expect(count).toBeGreaterThan(0);
  });

  it('moves one menu row for a scrollbar event and returns the old top',()=>{
    const calls:unknown[][]=[];
    const state={
      dwords:[0,10,100,4,12,2] as
        [number,number,number,number,number,number]
    };
    expect(nativeUpdateMenuScroll47371d(state,{
      updateMouse:()=>{},
      mousePosition:()=>({x:20,y:0}),
      mouseAction:()=>0,
      rowHeight:()=>20,
      scroll:(operation:number)=>calls.push(['scroll',operation]),
      rowAtY:()=>0,
      setTopRow:(value:number)=>calls.push(['top',value]),
      restoreCursor:()=>calls.push(['restore']),
      wait:()=>calls.push(['wait'])
    })).toBe(2);
    expect(calls).toEqual([
      ['scroll',2],['restore'],['wait'],['scroll',1],['top',1]
    ]);
  });
});
