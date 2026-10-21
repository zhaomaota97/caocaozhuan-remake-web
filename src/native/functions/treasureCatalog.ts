import {defineNativeFunction} from '../registry';

export const NATIVE_TREASURE_COLUMNS=3;
export const NATIVE_TREASURE_VISIBLE_ENTRIES=6;

export interface NativeTreasureEntry {
  number:number;
  itemId:number;
  name:string;
  categoryLabel:string;
  price:number|null;
  discovered:boolean;
  iconUrl:string;
  description:string;
  effectText:string;
  additionalEffectText:string;
  equipGroups:readonly boolean[];
}

export interface NativeTreasureCardRect {
  left:number;
  top:number;
  right:number;
  bottom:number;
}

export interface NativeTreasureCardHost {
  drawIcon(entry:NativeTreasureEntry,rect:NativeTreasureCardRect):void;
  drawTitle(text:string,rect:NativeTreasureCardRect):void;
  drawEffect(text:string,rect:NativeTreasureCardRect):void;
  drawAdditionalEffect(
    text:string,rect:NativeTreasureCardRect
  ):void;
}

/** Original 0x470493 entry-card text update. */
export const nativeTreasureEntryText=defineNativeFunction(
  {
    address:'0x00470493',
    name:'FUN_00470493',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00470493.c'
  },
  (entry:NativeTreasureEntry)=>{
    const number=String(entry.number).padStart(2,'0');
    if(!entry.discovered){
      return {
        title:`No.${number}: \u672a\u77e5`,
        effect:'',
        additionalEffect:''
      };
    }
    return {
      title:`No.${number}: ${entry.name}`,
      effect:entry.effectText,
      additionalEffect:entry.additionalEffectText
    };
  }
);

/**
 * Original 0x470B00 treasure-grid reflow. The native implementation keeps
 * fifty child windows and scrolls a 3-column grid; the host projects one
 * six-entry page into the resource-347 viewport.
 */
export const nativeTreasureGridPage=defineNativeFunction(
  {
    address:'0x00470B00',
    name:'FUN_00470b00',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00470b00.c'
  },
  (
    entries:readonly NativeTreasureEntry[],page:number,
    cardWidth:number,cardHeight:number,host:NativeTreasureCardHost
  ):void=>{
    const start=Math.max(0,Math.trunc(page))
      *NATIVE_TREASURE_VISIBLE_ENTRIES;
    for(let index=0;index<NATIVE_TREASURE_VISIBLE_ENTRIES;index++){
      const entry=entries[start+index];
      if(!entry)break;
      const column=index%NATIVE_TREASURE_COLUMNS;
      const row=Math.trunc(index/NATIVE_TREASURE_COLUMNS);
      const left=column*cardWidth;
      const top=row*cardHeight;
      const rect={
        left,top,right:left+cardWidth,bottom:top+cardHeight
      };
      const text=nativeTreasureEntryText(entry);
      host.drawIcon(entry,{...rect});
      host.drawTitle(text.title,{...rect});
      host.drawEffect(text.effect,{...rect});
      host.drawAdditionalEffect(text.additionalEffect,{...rect});
    }
  }
);
