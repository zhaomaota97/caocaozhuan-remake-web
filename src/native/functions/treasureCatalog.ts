import {defineNativeFunction} from '../registry';

export const NATIVE_TREASURE_COLUMNS=3;
export const NATIVE_TREASURE_VISIBLE_ROWS=6;
export const NATIVE_TREASURE_VISIBLE_ENTRIES=NATIVE_TREASURE_VISIBLE_ROWS;
export const NATIVE_TREASURE_ENTRY_COUNT=0x32;

export interface NativeTreasureEntry {
  number:number;
  itemId:number;
  name:string;
  categoryLabel:string;
  price:number|null;
  discovered:boolean;
  iconIndex:number;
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

export interface NativeTreasureGridState {
  columns:number;
  visibleRows:number;
}

export interface NativeTreasureGridHost {
  cardSize():{width:number;height:number};
  scrollPosition():number;
  lockWindowUpdate():void;
  moveCard(index:number,x:number,y:number):void;
  unlockWindowUpdate():void;
  setScrollInfo(
    minimum:number,maximum:number,page:number,position:number,redraw:boolean
  ):void;
}

export interface NativeTreasureEntryView {
  title:string;
  effect:string;
  additionalEffect:string;
  iconIndex:number;
  enabled:boolean;
}

export function nativeTreasureEntryView(
  entry:NativeTreasureEntry
):NativeTreasureEntryView{
  const number=String(entry.number).padStart(2,'0');
  if(!entry.discovered){
    return {
      title:`No.${number}: \u672a\u77e5`,
      effect:'',
      additionalEffect:'',
      iconIndex:0x68,
      enabled:false
    };
  }
  return {
    title:`No.${number}: ${entry.name}`,
    effect:entry.effectText,
    additionalEffect:entry.additionalEffectText,
    iconIndex:entry.iconIndex&0xff,
    enabled:true
  };
}

export interface NativeTreasureEntryHost {
  attachSubclass(controlId:number):void;
  setItemText(controlId:number,text:string):void;
  enableItem(controlId:number,enabled:boolean):void;
  moveIcon(imageIndex:number):void;
}

/** Original 0x470493 entry-card text, enable and icon-index update. */
export const nativeTreasureEntryText=defineNativeFunction(
  {
    address:'0x00470493',
    name:'FUN_00470493',
    evidence:'docs/native-main/pseudocode/00470493.c'
  },
  (entry:NativeTreasureEntry,host:NativeTreasureEntryHost):void=>{
    host.attachSubclass(0x415);
    const view=nativeTreasureEntryView(entry);
    host.setItemText(0x3f8,view.title);
    if(!view.enabled){
      host.enableItem(0x3f8,false);
      host.moveIcon(view.iconIndex);
      return;
    }
    host.setItemText(0x5af,view.additionalEffect);
    host.moveIcon(view.iconIndex);
  }
);

/** Original 0x470B00 fifty-card treasure-grid reflow. */
export const nativeTreasureGridPage=defineNativeFunction(
  {
    address:'0x00470B00',
    name:'FUN_00470b00',
    evidence:'docs/native-main/pseudocode/00470b00.c'
  },
  (
    state:NativeTreasureGridState,
    width:number,height:number,host:NativeTreasureGridHost
  ):void=>{
    const card=host.cardSize();
    if(card.width===0||card.height===0)return;
    let columns=Math.trunc((width&0xffff)/card.width);
    if(columns<1)columns=1;
    const scroll=host.scrollPosition()|0;
    let scrollRow=Math.trunc(scroll*state.columns/columns);
    state.columns=columns;
    state.visibleRows=Math.trunc((height&0xffff)/card.height);
    const maximumRow=Math.trunc(
      (NATIVE_TREASURE_ENTRY_COUNT-1)/columns
    );
    if(maximumRow-state.visibleRows+1<scrollRow){
      scrollRow=maximumRow-state.visibleRows+1;
    }
    host.lockWindowUpdate();
    for(let index=0;index<NATIVE_TREASURE_ENTRY_COUNT;index++){
      host.moveCard(
        index,
        card.width*(index%columns),
        card.height*(Math.trunc(index/columns)-scrollRow)
      );
    }
    host.unlockWindowUpdate();
    host.setScrollInfo(0,maximumRow,state.visibleRows,scrollRow,true);
  }
);
