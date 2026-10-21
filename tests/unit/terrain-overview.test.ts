import {expect,it} from 'vitest';
import {
  NATIVE_TERRAIN_COLUMN_LABELS,nativePaintTerrainRow,
  nativeTerrainColumnWidth,type NativeTerrainPaintHost
} from '../../src/native/functions/terrainOverview';

it('keeps the native terrain column labels and width rules',()=>{
  expect(NATIVE_TERRAIN_COLUMN_LABELS).toEqual([
    '\u5730\u5f62','\u541b\u4e3b','\u6b65\u5175','\u5f13\u5175',
    '\u9a91\u5175','\u5f13\u9a91','\u70ae\u8f66','\u6b66\u672f',
    '\u8d3c\u5175','\u7b56\u58eb','\u98ce\u6c34','\u9053\u58eb',
    '\u9a91\u7b56','\u821e\u5a18'
  ]);
  expect(nativeTerrainColumnWidth(0,()=>10)).toBe(105);
  expect(nativeTerrainColumnWidth(1,()=>10)).toBe(20);
});

it('paints the terrain icon, name and movement costs',()=>{
  const cells:Array<{column:number;text:string;left:number}>=[];
  const icons:number[]=[];
  const host:NativeTerrainPaintHost={
    rowRect:()=>({left:0,top:0,right:1000,bottom:48}),
    beginRow:()=>{},
    columnWidth:()=>40,
    columnState:()=>0,
    drawTerrainIcon:id=>icons.push(id),
    drawCell:(column,text,rect)=>{
      cells.push({column,text,left:rect.left});
    }
  };
  nativePaintTerrainRow({
    terrainId:2,name:'\u6811\u6797',
    costs:[2,1,1,2,2,2,1,1,1,2,2,2,1]
  },host);
  expect(icons).toEqual([2]);
  expect(cells[0]).toEqual({column:0,text:'\u6811\u6797',left:58});
  expect(cells.slice(1).map(cell=>cell.text)).toEqual([
    '2','1','1','2','2','2','1','1','1','2','2','2','1'
  ]);
});

it('formats impassable terrain as the native double dash',()=>{
  const texts:string[]=[];
  nativePaintTerrainRow({
    terrainId:5,name:'\u5ca9\u5c71',costs:Array(13).fill(255)
  },{
    rowRect:()=>({left:0,top:0,right:1000,bottom:48}),
    beginRow:()=>{},
    columnWidth:()=>40,
    columnState:()=>0,
    drawTerrainIcon:()=>{},
    drawCell:(_column,text)=>texts.push(text)
  });
  expect(texts.slice(1)).toEqual(Array(13).fill('--'));
});
