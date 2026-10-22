import {expect,it} from 'vitest';
import {
  nativeActivateColumnListSelection,nativeRefreshColumnList
} from '../../src/native/functions/listController';

it('preserves 0x4676EF selection message and column refresh order',()=>{
  const controller={bytes:new Uint8Array(0x15)};
  new DataView(controller.bytes.buffer).setUint32(0x10,0x1234,true);
  controller.bytes[0x14]=1;
  const selected={bytes:new Uint8Array(4)};
  new DataView(selected.bytes.buffer).setUint32(0,77,true);
  const calls:string[]=[];
  nativeActivateColumnListSelection(controller,selected,[0],{
    clientWidth:()=>80,
    itemWidth:()=>80,
    send:(window,message,wParam,lParam)=>{
      calls.push(`${window}:${message}:${wParam}:${lParam}`);
      return 80;
    },
    showWindow:(window,visible)=>calls.push(`show:${window}:${visible}`),
    mulDiv:(value,numerator,denominator)=>
      Math.floor(value*numerator/denominator),
    setColumn:(window,column,label,align)=>
      calls.push(`column:${window}:${column}:${label}:${align}`)
  });
  expect(calls).toEqual([
    '4660:4099:1:77',
    '4660:4125:0:0',
    `column:4660:0:\u540d\u79f0:0`
  ]);
});

it('preserves the 0x466548 native column table and repeated fit pass',()=>{
  const controller={bytes:new Uint8Array(0x15)};
  new DataView(controller.bytes.buffer).setUint32(0x10,9,true);
  controller.bytes[0x14]=3;
  const widths=[20,30,50];
  const calls:string[]=[];
  nativeRefreshColumnList(controller,[0,1,2],{
    clientWidth:()=>120,
    itemWidth:index=>widths[index]!,
    send:(_window,message,wParam,_lParam)=>{
      calls.push(`${message}:${wParam}`);
      return message===0x101d?widths[wParam]!:0;
    },
    showWindow:(_window,visible)=>calls.push(`show:${visible}`),
    mulDiv:(value,numerator,denominator)=>
      Math.floor(value*numerator/denominator),
    setColumn:(_window,_column,label,align)=>calls.push(`${label}:${align}`)
  });
  expect(calls).toEqual([
    '4125:0','4125:1','4125:2',
    'show:false','4126:2','4126:1','4126:0','show:true',
    `\u540d\u79f0:0`,
    '4125:0','4125:1','4125:2',
    'show:false','4126:2','4126:1','4126:0','show:true',
    'Lv:1',
    '4125:0','4125:1','4125:2',
    'show:false','4126:2','4126:1','4126:0','show:true',
    'Exp:1'
  ]);
});
