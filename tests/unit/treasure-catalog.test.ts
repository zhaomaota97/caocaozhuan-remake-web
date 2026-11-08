import {expect,it} from 'vitest';
import {
  NATIVE_TREASURE_COLUMNS,NATIVE_TREASURE_VISIBLE_ENTRIES,
  nativeTreasureEntryText,nativeTreasureEntryView,
  nativeTreasureGridPage
} from '../../src/native/functions/treasureCatalog';

it('formats the native treasure entry title and effect lines',()=>{
  const entry={
    number:1,itemId:21,name:'\u96cc\u96c4\u53cc\u5251',
    categoryLabel:'\u5251',price:null,discovered:true,
    iconIndex:21,iconUrl:'icon',description:'description',
    effectText:'\u653b\u51fb\u529b +16',
    additionalEffectText:'\u9047\u53cd\u51fb\u540e\u53cd\u51fb',
    equipGroups:Array(13).fill(false)
  };
  expect(nativeTreasureEntryView(entry)).toEqual({
    title:'No.01: \u96cc\u96c4\u53cc\u5251',
    effect:'\u653b\u51fb\u529b +16',
    additionalEffect:'\u9047\u53cd\u51fb\u540e\u53cd\u51fb',
    iconIndex:21,enabled:true
  });
  const calls:string[]=[];
  nativeTreasureEntryText(entry,{
    attachSubclass:id=>calls.push(`subclass:${id}`),
    setItemText:(id,text)=>calls.push(`text:${id}:${text}`),
    enableItem:(id,enabled)=>calls.push(`enable:${id}:${enabled}`),
    moveIcon:index=>calls.push(`icon:${index}`)
  });
  expect(calls).toEqual([
    'subclass:1045','text:1016:No.01: 雌雄双剑',
    'text:1455:遇反击后反击','icon:21'
  ]);
});

it('lays out one native page as three columns and six entries',()=>{
  const positions:Array<[number,number,number]>=[];
  const scrolls:string[]=[];
  const state={columns:3,visibleRows:2};
  nativeTreasureGridPage(state,300,120,{
    cardSize:()=>({width:100,height:60}),
    scrollPosition:()=>0,
    lockWindowUpdate:()=>{},
    moveCard:(index,x,y)=>positions.push([index,x,y]),
    unlockWindowUpdate:()=>{},
    setScrollInfo:(minimum,maximum,page,position,redraw)=>
      scrolls.push(`${minimum}:${maximum}:${page}:${position}:${redraw}`)
  });
  expect(NATIVE_TREASURE_COLUMNS).toBe(3);
  expect(NATIVE_TREASURE_VISIBLE_ENTRIES).toBe(6);
  expect(state).toEqual({columns:3,visibleRows:2});
  expect(positions.slice(0,7)).toEqual([
    [0,0,0],[1,100,0],[2,200,0],
    [3,0,60],[4,100,60],[5,200,60],
    [6,0,120]
  ]);
  expect(positions).toHaveLength(0x32);
  expect(scrolls).toEqual(['0:16:2:0:true']);
});
