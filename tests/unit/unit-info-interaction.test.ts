import {expect,it} from 'vitest';
import {
  nativeHitTestUnitInfoEquipment,nativeRedrawUnitInfoValues,
  nativeSetUnitInfoScrollRange
} from '../../src/native/functions/unitInfoInteraction';

it('writes 0x476930 scroll range before position and masks native words',()=>{
  const calls:string[]=[];
  nativeSetUnitInfoScrollRange(7,0x12345678,0xabcdef01,0x12345678,{
    dialogItem:(dialog,id)=>{
      calls.push(`item:${String(dialog)}:${id}`);return 'scroll';
    },
    sendMessage:(window,message,wParam,lParam)=>{
      calls.push(`send:${String(window)}:${message}:${wParam}:${lParam}`);
      return 0;
    }
  });
  expect(calls).toEqual([
    'item:7:22136',
    'send:scroll:1025:0:1450704896',
    'send:scroll:1026:61185:0'
  ]);
});

it('redraws 0x476A79 controls in ascending native order',()=>{
  const calls:string[]=[];
  nativeRedrawUnitInfoValues('dialog',{
    dialogItem:(_dialog,id)=>{
      calls.push(`item:${id}`);return id;
    },
    redrawWindow:(window,flags)=>calls.push(`redraw:${String(window)}:${flags}`)
  });
  expect(calls).toEqual([
    'item:1382','redraw:1382:1',
    'item:1383','redraw:1383:1',
    'item:1384','redraw:1384:1',
    'item:1385','redraw:1385:1',
    'item:1386','redraw:1386:1'
  ]);
});

it('joins 0x47733C effect/footer rectangles and returns 0xFF on miss',()=>{
  const calls:string[]=[];
  const host={
    cursorPosition:()=>({x:25,y:25}),
    windowFromPoint:()=> 'child',
    parentWindow:()=> 'dialog',
    dialogItem:(_dialog:unknown,id:number)=>{
      calls.push(`item:${id}`);return id;
    },
    windowRect:(window:number)=>({
      left:window===0x572?20:0,top:window===0x572?20:0,
      right:window===0x578?30:10,bottom:window===0x578?30:10
    }),
    pointInRect:(
      rect:{left:number;top:number;right:number;bottom:number},
      point:{x:number;y:number}
    )=>
      point.x>=rect.left&&point.x<rect.right
      &&point.y>=rect.top&&point.y<rect.bottom
  };
  expect(nativeHitTestUnitInfoEquipment('dialog',host)).toBe(1);
  expect(calls).toEqual([
    'item:1391','item:1401','item:1394','item:1400'
  ]);
  host.cursorPosition=()=>({x:100,y:100});
  expect(nativeHitTestUnitInfoEquipment('dialog',host)).toBe(0xff);
});
