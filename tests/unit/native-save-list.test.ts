import {expect,it} from 'vitest';
import {
  nativeFormatSaveSlotFilename,nativePaintSaveListRow,
  nativeInitializeSaveList,
  type NativeSaveListPaintHost
} from '../../src/native/save/list';

it('formats the original D/E/S slot partition names',()=>{
  expect(nativeFormatSaveSlotFilename(0,0)).toBe('SV00D.E5S');
  expect(nativeFormatSaveSlotFilename(8,1)).toBe('SV08E.E5S');
  expect(nativeFormatSaveSlotFilename(9,2)).toBe('SV09S.E5S');
  expect(nativeFormatSaveSlotFilename(103,0)).toBe('SV03D.E5S');
});

it('paints No., level and the native description columns',()=>{
  const cells:Array<{
    index:number;text:string;rect:{left:number;right:number};
    align:string;
  }>=[];
  const host:NativeSaveListPaintHost={
    rowRect:()=>({left:0,top:0,right:458,bottom:19}),
    beginRow:()=>{},
    columnCount:()=>3,
    columnState:()=>0,
    columnWidth:index=>[48,48,362][index]!,
    drawCell:(index,text,rect,align)=>{
      cells.push({index,text,rect,align});
    }
  };
  nativePaintSaveListRow(0,{
    version:5,level:30,mode:4,
    title:'\u6700\u540e\u7684\u6c34\u6218',
    battleName:'\u6fe1\u987b\u53e3\u4e4b\u6218',
    turn:9
  },host);
  expect(cells.map(cell=>cell.text)).toEqual([
    'No. 1','Lv.30',
    '\u6700\u540e\u7684\u6c34\u6218 - \u6fe1\u987b\u53e3\u4e4b\u6218 - \u6218\u6597\u7ed3\u675f'
  ]);
  expect(cells.map(cell=>[cell.rect.left,cell.rect.right]))
    .toEqual([[5,43],[53,91],[101,453]]);
});

it('uses the native unused label and turn suffix',()=>{
  const texts:string[]=[];
  const base:NativeSaveListPaintHost={
    rowRect:()=>({left:0,top:0,right:458,bottom:19}),
    beginRow:()=>{},
    columnCount:()=>3,
    columnState:()=>0,
    columnWidth:index=>[48,48,362][index]!,
    drawCell:(_index,text)=>texts.push(text)
  };
  nativePaintSaveListRow(5,{
    version:0,level:0,mode:0,title:'',battleName:'',turn:0
  },base);
  expect(texts[2]).toBe('\u672a\u4f7f\u7528\u4fdd\u5b58\u8fdb\u5ea6');
  texts.length=0;
  nativePaintSaveListRow(0,{
    version:5,level:39,mode:3,title:'\u5218\u5907\u5efa\u7acb\u7684\u56fd\u5bb6',
    battleName:'\u6210\u90fd\u5165\u4fb5\u6218',turn:1
  },base);
  expect(texts[2]).toBe(
    '\u5218\u5907\u5efa\u7acb\u7684\u56fd\u5bb6 - \u6210\u90fd\u5165\u4fb5\u6218 - (\u7b2c 1\u56de\u5408)'
  );
});

it('initializes all ten d/s slots and native list columns',()=>{
  const data=new Uint8Array(53);
  data[0]=5;data[1]=12;data[2]=4;data[4]=7;
  data.set(new TextEncoder().encode('Save Title'),5);
  data.set(new TextEncoder().encode('Battle'),27);
  const battle=new Uint8Array(50);battle[2]=9;
  const state={
    columns:{count:0,values:undefined as Uint32Array|undefined},
    slotLevels:[] as number[],descriptions:[] as string[]
  };
  const calls:string[]=[];
  nativeInitializeSaveList(state,{
    dialogWindow:7,
    releaseColumnArray:values=>calls.push(`release:${String(values)}`),
    clientWidth:()=>{calls.push('width');return 474;},
    measureColumnText:kind=>{calls.push(`measure:${kind}`);return kind===0?30:25;},
    setColumn:(index,align,width,key)=>
      calls.push(`column:${index}:${align}:${width}:${key}`),
    readSlot:(slot,part)=>{
      calls.push(`read:${slot}:${part}`);
      if(slot!==0)return undefined;
      return part===0?data:battle;
    },
    releaseReader:()=>calls.push('release-reader'),
    createImageList:()=>calls.push('image-list'),
    currentSelection:()=>3,
    sendToolbar:(message,wParam,packet)=>{
      calls.push(`send:${message}:${wParam}:${[...packet]}`);
      return 1;
    }
  });
  expect(state.columns).toMatchObject({count:3});
  expect([...state.columns.values!]).toEqual([0,1,2]);
  expect(calls.slice(0,5)).toEqual([
    'width',
    'measure:0','column:0:0:42:0x48B518',
    'measure:1','column:1:2:37:0x48B520'
  ]);
  expect(calls).toContain('column:2:0:395:');
  expect(state.slotLevels).toEqual([12,0,0,0,0,0,0,0,0,0]);
  expect(state.descriptions[0])
    .toBe('Save Title - Battle - \u6218\u6597\u7ed3\u675f');
  expect(state.descriptions[1]).toBe('\u672a\u4f7f\u7528\u4fdd\u5b58\u8fdb\u5ea6');
  expect(calls).toContain('image-list');
  expect(calls.filter(value=>value.startsWith('send:'))).toHaveLength(10);
    expect(calls.at(-1)).toBe('release-reader');
});
