import {expect,it} from 'vitest';
import {
  NATIVE_TREASURE_COLUMNS,NATIVE_TREASURE_VISIBLE_ENTRIES,
  nativeTreasureEntryText,nativeTreasureGridPage,
  type NativeTreasureCardHost
} from '../../src/native/functions/treasureCatalog';

it('formats the native treasure entry title and effect lines',()=>{
  expect(nativeTreasureEntryText({
    number:1,itemId:21,name:'\u96cc\u96c4\u53cc\u5251',
    categoryLabel:'\u5251',price:null,discovered:true,
    iconUrl:'icon',description:'description',
    effectText:'\u653b\u51fb\u529b +16',
    additionalEffectText:'\u9047\u53cd\u51fb\u540e\u53cd\u51fb',
    equipGroups:Array(13).fill(false)
  })).toEqual({
    title:'No.01: \u96cc\u96c4\u53cc\u5251',
    effect:'\u653b\u51fb\u529b +16',
    additionalEffect:'\u9047\u53cd\u51fb\u540e\u53cd\u51fb'
  });
});

it('lays out one native page as three columns and six entries',()=>{
  const titles:string[]=[];
  const positions:Array<[number,number]>=[];
  const host:NativeTreasureCardHost={
    drawIcon:()=>{},
    drawTitle:(text,rect)=>{
      titles.push(text);
      positions.push([rect.left,rect.top]);
    },
    drawEffect:()=>{},
    drawAdditionalEffect:()=>{}
  };
  const entries=Array.from({length:6},(_,index)=>({
    number:index+1,itemId:index,name:`item-${index}`,
    categoryLabel:'category',price:null,discovered:true,
    iconUrl:'icon',description:'description',
    effectText:'effect',additionalEffectText:'additional',
    equipGroups:Array(13).fill(false)
  }));
  nativeTreasureGridPage(entries,0,100,60,host);
  expect(NATIVE_TREASURE_COLUMNS).toBe(3);
  expect(NATIVE_TREASURE_VISIBLE_ENTRIES).toBe(6);
  expect(titles).toHaveLength(6);
  expect(positions).toEqual([
    [0,0],[100,0],[200,0],
    [0,60],[100,60],[200,60]
  ]);
});
