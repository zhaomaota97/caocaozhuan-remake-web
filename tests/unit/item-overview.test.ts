import {expect,it} from 'vitest';
import {
  NATIVE_ITEM_COLUMN_TYPES,nativeItemColumnLabel,
  nativeItemColumnWidth,nativePaintItemRow,
  type NativeItemPaintHost
} from '../../src/native/functions/itemOverview';

it('uses the two native item tab column layouts',()=>{
  expect(NATIVE_ITEM_COLUMN_TYPES).toEqual({
    weapons:[0,3,8,5,11,7,6],
    items:[0,11,4,5]
  });
  expect([
    nativeItemColumnLabel(0),nativeItemColumnLabel(3),
    nativeItemColumnLabel(8),nativeItemColumnLabel(5)
  ]).toEqual([
    '\u540d\u79f0','\u5c5e\u6027','\u88c5\u5907','\u6548\u679c'
  ]);
  expect(nativeItemColumnWidth(0,()=>20)).toBe(43);
  expect(nativeItemColumnWidth(2,()=>20)).toBe(30);
});

it('formats the seven weapon columns',()=>{
  const cells:string[]=[];
  const host:NativeItemPaintHost={
    rowRect:()=>({left:0,top:0,right:700,bottom:19}),
    beginRow:()=>{},
    columnWidth:()=>40,
    columnState:()=>0,
    drawCell:(_column,text)=>cells.push(text)
  };
  nativePaintItemRow(NATIVE_ITEM_COLUMN_TYPES.weapons,{
    name:'\u94a2\u5251',level:null,maxLevel:null,
    attribute:'\u5251',upgrade:'--',effect:'10',price:1125,total:2,
    equipped:true,salePrice:null,special:false,stock:2,owner:null
  },host);
  expect(cells).toEqual([
    '\u94a2\u5251','\u5251','\u25cb','10','2','2','1125'
  ]);
});

it('formats the four consumable columns and unknown sale fields',()=>{
  const cells:string[]=[];
  nativePaintItemRow(NATIVE_ITEM_COLUMN_TYPES.items,{
    name:'\u6062\u590d\u7528\u8c46',level:null,maxLevel:null,
    attribute:'',upgrade:'--',effect:'144',price:0,total:7,
    equipped:false,salePrice:null,special:null,stock:7,owner:null
  },{
    rowRect:()=>({left:0,top:0,right:700,bottom:19}),
    beginRow:()=>{},
    columnWidth:()=>40,
    columnState:()=>0,
    drawCell:(_column,text)=>cells.push(text)
  });
  expect(cells).toEqual([
    '\u6062\u590d\u7528\u8c46','7','--','144'
  ]);
});
