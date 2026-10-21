import {expect,it} from 'vitest';
import {
  NATIVE_ROSTER_COLUMN_LABELS,nativePaintRosterRow,
  nativeRosterColumnWidth,nativeRosterRowFriendly,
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
    '\u6b66\u5c06\u540d','\u90e8\u961f\u5c5e\u6027','Lv','MAX',
    '999/999','999/999','\u653b\u51fb','\u7cbe\u795e',
    '\u9632\u5fa1','\u7206\u53d1','\u58eb\u6c14'
  ]);
  expect(widths).toEqual([
    32,32,32,30,30,30,32,32,32,32,32
  ]);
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
    battleSlot:0,unitId:0,statusClass:2,
    name:'\u5218\u5907',className:'\u6b65\u5175',
    level:39,experience:42,
    hp:77,maxHp:100,mp:13,maxMp:30,attack:88,spirit:33,
    defense:17,agility:42,luck:51
  },host);
  expect(cells.map(cell=>cell.text)).toEqual([
    '\u5218\u5907','\u6b65\u5175','39','42',' 77/100',' 13/ 30',
    '88','33','17','42','51'
  ]);
  expect(cells[0]).toMatchObject({left:5,right:35});
  expect(cells[10]).toMatchObject({left:405,right:435});
});

it('uses the native actor +4 split for friendly and enemy rows',()=>{
  const row=(battleSlot:number)=>({
    battleSlot,unitId:battleSlot,statusClass:2,
    name:'',className:'',level:1,experience:0,
    hp:1,maxHp:1,mp:0,maxMp:0,attack:0,spirit:0,
    defense:0,agility:0,luck:0
  });
  expect(nativeRosterRowFriendly(row(0))).toBe(true);
  expect(nativeRosterRowFriendly(row(34))).toBe(true);
  expect(nativeRosterRowFriendly(row(35))).toBe(false);
  expect(nativeRosterRowFriendly(row(255))).toBe(false);
});
