import {expect,it} from 'vitest';
import {
  NATIVE_ITEM_COLUMN_TYPES,nativeItemColumnLabel,
  nativeItemColumnWidth,nativeItemIconAssetIndex,nativeItemListEffectLabel,
  nativePaintItemRow,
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

it('resolves the 0x46776A type-four effect label through 0x40C812',()=>{
  const bytes=new Uint8Array(0x19);
  bytes[0x11]=0x3f;
  expect(nativeItemListEffectLabel({bytes})).toBe('\u6062\u590dHP');
});

it('maps item record +0x13 through the native 16-pixel ItemIcon list',()=>{
  const bytes=new Uint8Array(0x19);
  bytes[0x13]=87;
  expect(nativeItemIconAssetIndex({bytes})).toBe(174);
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
    attribute:'\u5251',effectLabel:'\u6bcf\u56de\u5408\u6062\u590dHP',
    effect:'10',price:1125,total:2,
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
    attribute:'',effectLabel:'\u6062\u590dHP',effect:'144',price:0,total:7,
    equipped:false,salePrice:null,special:null,stock:7,owner:null
  },{
    rowRect:()=>({left:0,top:0,right:700,bottom:19}),
    beginRow:()=>{},
    columnWidth:()=>40,
    columnState:()=>0,
    drawCell:(_column,text)=>cells.push(text)
  });
  expect(cells).toEqual([
    '\u6062\u590d\u7528\u8c46','7','\u6062\u590dHP','144'
  ]);
});

it('draws type-zero icons at the native 16-pixel row offset',()=>{
  const images:Array<[number,number,number]>=[];const cells:number[]=[];
  nativePaintItemRow([0],{
    name:'item',level:null,maxLevel:null,attribute:'',effectLabel:'',
    effect:'',iconIndex:87,price:0,total:0,equipped:false,
    salePrice:null,special:null,stock:0,owner:null
  },{
    rowRect:()=>({left:10,top:20,right:100,bottom:37}),
    beginRow:()=>{},columnWidth:()=>80,columnState:()=>0,
    drawImage:(_index,x,y)=>images.push([87,x,y]),
    drawCell:(_column,_text,rect)=>{cells.push(rect.left);}
  });
  expect(images).toEqual([[87,11,20]]);
  expect(cells).toEqual([27]);
});

it('applies 0x46776A unselected disabled colors',()=>{
  const colors:Array<number|undefined>=[];
  const row={
    name:'item',level:null,maxLevel:null,attribute:'',effectLabel:'',
    effect:'',price:0,priceDisabled:true,total:0,equipped:false,salePrice:null,
    special:true,stock:0,owner:null
  };
  const paint=(selected:boolean)=>nativePaintItemRow(
    [6,8,9,10,12],row,{
      rowRect:()=>({left:0,top:0,right:200,bottom:16}),
      beginRow:()=>{},columnWidth:()=>40,columnState:()=>0,
      rowSelected:()=>selected,
      drawCell:(_column,_text,_rect,_align,color)=>colors.push(color)
    }
  );
  paint(false);
  expect(colors).toEqual([0x80,0x80,0x80,0x80,0x80]);
  colors.length=0;
  paint(true);
  expect(colors.every(color=>color===undefined)).toBe(true);
});
