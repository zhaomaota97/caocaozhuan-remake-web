import {defineNativeFunction} from '../registry';
import {nativeActorFriendlyByte04} from './miscNativeFunctions';
import {nativeWeaponClassOrder} from './ai';

export const NATIVE_ROSTER_COLUMN_TYPES=[
  0,1,2,3,4,5,6,7,8,9,10
] as const;

export const NATIVE_ROSTER_COLUMN_LABELS=[
  '\u6b66\u5c06\u540d',
  '\u90e8\u961f\u5c5e\u6027',
  'Lv',
  'Exp',
  'HP',
  'MP',
  '\u653b\u51fb',
  '\u7cbe\u795e',
  '\u9632\u5fa1',
  '\u7206\u53d1',
  '\u58eb\u6c14'
] as const;

export interface NativeRosterRow {
  battleSlot:number;
  unitId:number;
  statusClass:number;
  classId:number;
  name:string;
  className:string;
  level:number;
  experience:number;
  hp:number;
  maxHp:number;
  mp:number;
  maxMp:number;
  attack:number;
  spirit:number;
  defense:number;
  agility:number;
  luck:number;
  actorFlags1e?:number;
  attackTier?:number;
  spiritTier?:number;
  defenseTier?:number;
  agilityTier?:number;
  luckTier?:number;
  classDisabled?:boolean;
}

/** The friendly/enemy split used by original 0x47980D. */
export function nativeRosterRowFriendly(row:NativeRosterRow):boolean{
  const bytes=new Uint8Array(5);
  bytes[4]=row.battleSlot&255;
  return nativeActorFriendlyByte04({bytes});
}

/**
 * Original 0x479F91 roster column comparator. The native return value is
 * `second - first`.
 */
export const nativeCompareRosterRows=defineNativeFunction(
  {
    address:'0x00479F91',
    name:'FUN_00479f91',
    evidence:
      'docs/native-main/pseudocode/00479f91.c; row field sources are supplied ' +
      'by the native roster view model'
  },
  (first:NativeRosterRow,second:NativeRosterRow,column:number):number=>{
    switch(column&255){
      case 0:return second.unitId-first.unitId;
      case 1:return nativeWeaponClassOrder(second.classId)
        -nativeWeaponClassOrder(first.classId);
      case 2:return second.level-first.level;
      case 3:return second.experience-first.experience;
      case 4:return second.hp-first.hp;
      case 5:return second.mp-first.mp;
      case 6:return second.attack-first.attack;
      case 7:return second.spirit-first.spirit;
      case 8:return second.defense-first.defense;
      case 9:return second.agility-first.agility;
      case 10:return second.luck-first.luck;
      default:return 0;
    }
  }
);

export interface NativeRosterRowRect {
  left:number;
  top:number;
  right:number;
  bottom:number;
}

export interface NativeRosterPaintHost {
  rowRect():NativeRosterRowRect;
  beginRow():void;
  columnWidth(column:number):number;
  columnState(column:number):number;
  rowSelected?():boolean;
  drawCell(
    column:number,text:string,rect:NativeRosterRowRect,
    align:'left'|'center'|'right',color?:number
  ):void;
}

const nativeRosterMeasureText:Record<number,string>={
  0:'\u6700\u591a\u6b66\u5c06\u6570',
  1:'\u90e8\u961f\u5c5e\u6027',
  2:'Lv',
  3:'MAX',
  4:'999/999',
  5:'999/999',
  6:'\u653b\u51fb',
  7:'\u7cbe\u795e',
  8:'\u9632\u5fa1',
  9:'\u7206\u53d1',
  10:'\u58eb\u6c14'
};

/** Original 0x479DA1 roster ListView column width. */
export const nativeRosterColumnWidth=defineNativeFunction(
  {
    address:'0x00479DA1',
    name:'FUN_00479da1',
    evidence:
      'docs/native-main/pseudocode/00479da1.c; ListView text measurement is ' +
      'supplied by the host'
  },
  (type:number,measure:(text:string)=>number):number=>{
    const sample=nativeRosterMeasureText[type];
    if(sample===undefined)return 0;
    const padding=type===3||type===4||type===5?10:12;
    return measure(sample)+padding;
  }
);

function rosterCell(type:number,row:NativeRosterRow):string{
  switch(type){
    case 0:return row.name;
    case 1:return row.className;
    case 2:return String(row.level);
    case 3:return row.experience<0?'MAX':String(row.experience);
    case 4:return `${String(row.hp).padStart(3,' ')}/${String(row.maxHp).padStart(3,' ')}`;
    case 5:return `${String(row.mp).padStart(3,' ')}/${String(row.maxMp).padStart(3,' ')}`;
    case 6:return String(row.attack);
    case 7:return String(row.spirit);
    case 8:return String(row.defense);
    case 9:return String(row.agility);
    case 10:return String(row.luck);
    default:return '';
  }
}

function rosterCellColor(
  type:number,row:NativeRosterRow,selected:boolean
):number|undefined{
  if(selected)return undefined;
  const classDisabled=row.classDisabled??(
    row.unitId<0xae
    &&row.classId<0x27
    &&row.classId%3<2
    &&row.level>=(row.classId%3+1)*0x0f
  );
  if(type===1&&classDisabled)return 0x80;
  if(type===4&&((row.actorFlags1e??0)&0x10)!==0)return 0x80;
  if(type===5&&((row.actorFlags1e??0)&4)!==0)return 0x80;
  const tier=type===6?row.attackTier
    :type===7?row.spiritTier
    :type===8?row.defenseTier
    :type===9?row.agilityTier
    :type===10?row.luckTier:undefined;
  if(tier===undefined)return undefined;
  return tier<3?0x80:tier>3?0xff0000:undefined;
}

/**
 * Original 0x47A64F roster-list owner-draw pass.
 *
 * The native routine selects the row record through 0x463F9C, queries each
 * ListView subitem state/width, formats the eleven cells and delegates text
 * output to 0x464D62. HDC colors and status-specific text coloring remain a
 * host boundary because the current browser view model has no native actor HDC.
 */
export const nativePaintRosterRow=defineNativeFunction(
  {
    address:'0x0047A64F',
    name:'FUN_0047a64f',
    evidence:
      'docs/native-main/pseudocode/0047a64f.c; ListView state/measurement and ' +
      'HDC text drawing are supplied by the host'
  },
  (row:NativeRosterRow,host:NativeRosterPaintHost):void=>{
    const rect={...host.rowRect()};
    const selected=host.rowSelected?.()??false;
    host.beginRow();
    for(let column=0;column<NATIVE_ROSTER_COLUMN_TYPES.length;column++){
      const width=host.columnWidth(column);
      const cell={
        left:rect.left+5,
        top:rect.top,
        right:rect.left-5+width,
        bottom:rect.bottom
      };
      const state=host.columnState(column)&3;
      const align=state===1?'right':state===2?'center':'left';
      const type=NATIVE_ROSTER_COLUMN_TYPES[column]!;
      host.drawCell(
        column,rosterCell(type,row),cell,align,
        rosterCellColor(type,row,selected)
      );
      rect.left=cell.right+5;
    }
  }
);
