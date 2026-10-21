import {defineNativeFunction} from '../registry';

export const NATIVE_ITEM_COLUMN_TYPES={
  weapons:[0,3,8,5,11,7,6],
  items:[0,11,4,5]
} as const;

const NATIVE_ITEM_COLUMN_LABELS:[string,string,string,string,string,string,string,string,string,string,string,string,string]=[
  '\u540d\u79f0',
  'Lv',
  'Exp',
  '\u5c5e\u6027',
  '\u529f\u6548',
  '\u6548\u679c',
  '\u4ef7\u683c',
  '\u603b\u6570',
  '\u88c5\u5907',
  '\u5356\u4ef7',
  '\u7279\u6b8a\u6548\u679c',
  '\u5e93\u5b58',
  '\u6301\u6709\u8005'
];

const NATIVE_ITEM_WIDTH_SAMPLES:[string,string,string,string,string,string,string,string,string,string,string,string,string]=[
  '\u9053\u5177\u540d\u6587\u5b57\u6570',
  'Lv',
  'MAX',
  '\u5c5e\u6027',
  '\u5175\u79cd\u4e0a\u5347',
  '\u6548\u679c',
  '\u4ef7\u683c',
  '\u603b\u6570',
  '\u88c5\u5907',
  '\u4ef7\u683c',
  '\u7279\u6b8a\u6548\u679c',
  '\u5e93\u5b58',
  '\u6301\u6709\u8005'
];

export interface NativeItemRow {
  name:string;
  level:number|null;
  maxLevel:number|null;
  attribute:string;
  upgrade:string;
  effect:string;
  price:number;
  total:number;
  equipped:boolean;
  salePrice:number|null;
  special:boolean|null;
  stock:number;
  owner:string|null;
}

export interface NativeItemRowRect {
  left:number;
  top:number;
  right:number;
  bottom:number;
}

export interface NativeItemPaintHost {
  rowRect():NativeItemRowRect;
  beginRow():void;
  columnWidth(type:number):number;
  columnState(column:number):number;
  drawCell(
    column:number,text:string,rect:NativeItemRowRect,
    align:'left'|'center'|'right'
  ):void;
}

/** Original 0x466EAF item-list column width. */
export const nativeItemColumnWidth=defineNativeFunction(
  {
    address:'0x00466EAF',
    name:'FUN_00466eaf',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00466eaf.c'
  },
  (type:number,measure:(text:string)=>number):number=>{
    const sample=NATIVE_ITEM_WIDTH_SAMPLES[type];
    if(sample===undefined)return 0;
    const padding=type===0?0x17:type===2?10:12;
    return measure(sample)+padding;
  }
);

function itemCell(type:number,row:NativeItemRow):string{
  switch(type){
    case 0:return row.name;
    case 1:return row.level===null?'--':String(row.level);
    case 2:return row.maxLevel===null?'--':String(row.maxLevel);
    case 3:return row.attribute;
    case 4:return row.upgrade;
    case 5:return row.effect;
    case 6:return String(row.price);
    case 7:return String(row.total);
    case 8:return row.equipped?'\u25cb':'\u00d7';
    case 9:return row.salePrice===null?'---':String(row.salePrice);
    case 10:return row.special===null?'--':row.special?'\u6709':'\u65e0';
    case 11:return String(row.stock);
    case 12:return row.owner??'\u4ed3\u5e93';
    default:return '';
  }
}

/** Original 0x46776A item-list owner-draw pass. */
export const nativePaintItemRow=defineNativeFunction(
  {
    address:'0x0046776A',
    name:'FUN_0046776a',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046776a.c'
  },
  (
    types:readonly number[],row:NativeItemRow,
    host:NativeItemPaintHost
  ):void=>{
    const rect={...host.rowRect()};
    host.beginRow();
    for(let column=0;column<types.length;column++){
      const type=types[column]!;
      const width=host.columnWidth(type);
      const cell={
        left:rect.left+5,
        top:rect.top,
        right:rect.left-5+width,
        bottom:rect.bottom
      };
      const state=host.columnState(column)&3;
      const align=state===1?'right':state===2?'center':'left';
      host.drawCell(
        column,itemCell(type,row),cell,align
      );
      rect.left=cell.right+5;
    }
  }
);

export function nativeItemColumnLabel(type:number):string{
  return NATIVE_ITEM_COLUMN_LABELS[type]??'';
}
