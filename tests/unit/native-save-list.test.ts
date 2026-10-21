import {expect,it} from 'vitest';
import {
  nativeFormatSaveSlotFilename,nativePaintSaveListRow,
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
