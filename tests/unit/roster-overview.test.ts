import {expect,it} from 'vitest';
import {
  NATIVE_ROSTER_COLUMN_LABELS,nativePaintRosterRow,
  nativeCompareRosterRows,nativeRosterColumnWidth,nativeRosterRowFriendly,
  type NativeRosterPaintHost
} from '../../src/native/functions/rosterOverview';

it('uses the native roster column samples and padding',()=>{
  const requested:string[]=[];
  const widths=NATIVE_ROSTER_COLUMN_LABELS.map((_,column)=>
    nativeRosterColumnWidth(column,text=>{
      requested.push(text);
      return 20;
    })
  );
  expect(requested).toEqual([
    '\u6700\u591a\u6b66\u5c06\u6570','\u90e8\u961f\u5c5e\u6027','Lv','MAX',
    '999/999','999/999','\u653b\u51fb','\u7cbe\u795e',
    '\u9632\u5fa1','\u7206\u53d1','\u58eb\u6c14'
  ]);
  expect(widths).toEqual([
    32,32,32,30,30,30,32,32,32,32,32
  ]);
  const nativeMeasured=[60,48,12,18,42,42,24,24,24,24,24];
  expect(nativeMeasured.map((width,column)=>
    nativeRosterColumnWidth(column,()=>width)
  )).toEqual([72,60,24,28,52,52,36,36,36,36,36]);
});

it('formats the eleven native roster cells',()=>{
  const cells:Array<{column:number;text:string;left:number;right:number}>=[];
  const host:NativeRosterPaintHost={
    rowRect:()=>({left:0,top:0,right:700,bottom:19}),
    beginRow:()=>{},
    columnWidth:()=>40,
    columnState:()=>0,
    drawCell:(column,text,rect)=>{
      cells.push({column,text,left:rect.left,right:rect.right});
    }
  };
  nativePaintRosterRow({
    battleSlot:0,unitId:0,statusClass:2,classId:0,
    name:'\u66f9\u64cd',className:'\u7fa4\u96c4',
    level:3,experience:0,
    hp:117,maxHp:117,mp:33,maxMp:33,attack:66,spirit:55,
    defense:68,agility:49,luck:51
  },host);
  expect(cells.map(cell=>cell.text)).toEqual([
    '\u66f9\u64cd','\u7fa4\u96c4','3','0','117/117',' 33/ 33',
    '66','55','68','49','51'
  ]);
  expect(cells[0]).toMatchObject({left:5,right:35});
  expect(cells[10]).toMatchObject({left:405,right:435});
});

it('uses the native actor +4 split for friendly and enemy rows',()=>{
  const row=(battleSlot:number)=>({
    battleSlot,unitId:battleSlot,statusClass:2,classId:1,
    name:'',className:'',level:1,experience:0,
    hp:1,maxHp:1,mp:0,maxMp:0,attack:0,spirit:0,
    defense:0,agility:0,luck:0
  });
  expect(nativeRosterRowFriendly(row(0))).toBe(true);
  expect(nativeRosterRowFriendly(row(34))).toBe(true);
  expect(nativeRosterRowFriendly(row(35))).toBe(false);
  expect(nativeRosterRowFriendly(row(255))).toBe(false);
});

it('preserves the native 0x479F91 second-minus-first comparator',()=>{
  const first={
    battleSlot:0,unitId:10,statusClass:2,classId:1,
    name:'A',className:'',level:2,experience:3,hp:40,maxHp:50,
    mp:5,maxMp:10,attack:20,spirit:21,defense:22,agility:23,luck:24
  };
  const second={...first,unitId:20,level:4,experience:7,hp:60,mp:8,
    attack:25,spirit:26,defense:27,agility:28,luck:29};
  expect(nativeCompareRosterRows(first,second,0)).toBe(10);
  expect(nativeCompareRosterRows(first,second,2)).toBe(2);
  expect(nativeCompareRosterRows(first,second,4)).toBe(20);
  expect(nativeCompareRosterRows(first,second,10)).toBe(5);
  expect(nativeCompareRosterRows(first,second,99)).toBe(0);
});

it('applies the native 0x47A64F selected, disabled and tier colors',()=>{
  const colors:Array<number|undefined>=[];
  const row={
    battleSlot:0,unitId:0,statusClass:2,classId:0,
    name:'A',className:'B',level:15,experience:0,
    hp:1,maxHp:2,mp:3,maxMp:4,attack:5,spirit:6,
    defense:7,agility:8,luck:9,
    actorFlags1e:0x14,attackTier:2,spiritTier:4,
    defenseTier:3,agilityTier:3,luckTier:3
  };
  const paint=(rowSelected:boolean)=>nativePaintRosterRow(row,{
    rowRect:()=>({left:0,top:0,right:700,bottom:16}),
    beginRow:()=>{},
    columnWidth:()=>40,
    columnState:()=>0,
    rowSelected:()=>rowSelected,
    drawCell:(_column,_text,_rect,_align,color)=>colors.push(color)
  });
  paint(false);
  expect(colors[1]).toBe(0x80);
  expect(colors.slice(4,9)).toEqual([
    0x80,0x80,0x80,0xff0000,undefined
  ]);
  colors.length=0;
  paint(true);
  expect(colors.every(color=>color===undefined)).toBe(true);
});
