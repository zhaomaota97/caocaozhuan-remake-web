import {defineNativeFunction} from '../registry';
import {
  nativeChangeToolbarBitmap,nativeSetToolbarCommandArray,
  type NativeToolbarArrayState
} from '../functions/toolbarControl';
import {nativeDecodeSaveHeader} from './header';

export interface NativeSaveListHeader {
  version:number;
  level:number;
  mode:number;
  title:string;
  battleName:string;
  turn:number;
}

export interface NativeSaveListRowRect {
  left:number;
  top:number;
  right:number;
  bottom:number;
}

export type NativeSaveListAlign='left'|'center'|'right';

export interface NativeSaveListPaintHost {
  rowRect():NativeSaveListRowRect;
  beginRow():void;
  columnCount():number;
  columnState(index:number):number;
  columnWidth(index:number):number;
  drawCell(
    index:number,text:string,rect:NativeSaveListRowRect,
    align:NativeSaveListAlign
  ):void;
}

function padded2(value:number):string{
  return String(Math.trunc(value)).padStart(2,' ');
}

/** Original 0x41A995 formatting of a slot D/E/S partition filename. */
export const nativeFormatSaveSlotFilename=defineNativeFunction(
  {
    address:'0x0041A995',
    name:'FUN_0041a995',
    evidence:'docs/native-main/pseudocode/0041a995.c'
  },
  (slot:number,part:0|1|2):string=>{
    const hundreds=(Math.trunc(slot/10)%10+10)%10;
    const ones=((slot%10)+10)%10;
    const suffix=part===1?'E':part===2?'S':'D';
    return `SV${hundreds}${ones}${suffix}.E5S`;
  }
);

export function nativeSaveListDescription(
  header:NativeSaveListHeader
):string{
  if(header.version===0)return '\u672a\u4f7f\u7528\u4fdd\u5b58\u8fdb\u5ea6';
  if(header.mode===3){
    return `${header.title} - ${header.battleName} - `
      +`(\u7b2c${padded2(header.turn)}\u56de\u5408)`;
  }
  if(header.mode===4){
    return `${header.title} - ${header.battleName} - \u6218\u6597\u7ed3\u675f`;
  }
  return `${header.title}  ${header.battleName}`.trimEnd();
}

/**
 * Original 0x41AA4D save-list row paint pass.
 *
 * The three columns are No.%2d, Lv.%2d/-- and the description assembled by
 * 0x41A518. ListView subitem geometry, owner-draw colors and HDC output are
 * supplied by the host because they belong to the Win32 presentation layer.
 */
export const nativePaintSaveListRow=defineNativeFunction(
  {
    address:'0x0041AA4D',
    name:'FUN_0041aa4d',
    evidence:'docs/native-main/pseudocode/0041aa4d.c'
  },
  (
    rowIndex:number,
    header:NativeSaveListHeader,
    host:NativeSaveListPaintHost
  ):void=>{
    const rect={...host.rowRect()};
    host.beginRow();
    for(let column=0;column<host.columnCount();column++){
      const width=host.columnWidth(column);
      const cell={
        left:rect.left+5,
        top:rect.top,
        right:rect.left-5+width,
        bottom:rect.bottom
      };
      const state=host.columnState(column)&3;
      const align:NativeSaveListAlign=
        state===1?'right':state===2?'center':'left';
      let text:string;
      if(column===0)text=`No.${padded2(rowIndex+1)}`;
      else if(column===1){
        text=header.level<1?'--':`Lv.${padded2(header.level)}`;
      }else if(column===2){
        text=nativeSaveListDescription(header);
      }else{
        text='';
      }
      host.drawCell(column,text,cell,align);
      rect.left=cell.right+5;
    }
  }
);

export interface NativeSaveListInitializationState {
  columns:NativeToolbarArrayState;
  slotLevels:number[];
  descriptions:string[];
}

export interface NativeSaveListInitializationHost {
  dialogWindow:number;
  releaseColumnArray(values:Uint32Array|undefined):void;
  clientWidth():number;
  measureColumnText(kind:0|1):number;
  setColumn(
    index:number,align:number,width:number,textKey:string
  ):void;
  readSlot(slot:number,part:0|1|2):Uint8Array|undefined;
  releaseReader():void;
  createImageList():void;
  currentSelection():number;
  sendToolbar(
    message:number,wParam:number,state:Int32Array
  ):number;
}

/**
 * Original 0x41A518 save-list initialization.
 *
 * Columns are installed as `[0,1,2]`. Column 0/1 use native sample text
 * `No.99` and `Lv.99` plus 12 pixels; column 2 consumes the remaining client
 * width. All ten D/S headers are then read, decoded and formatted before the
 * image list is created and the native bitmap notifications are sent.
 */
export const nativeInitializeSaveList=defineNativeFunction(
  {
    address:'0x0041A518',name:'FUN_0041a518',
    evidence:'docs/native-main/pseudocode/0041a518.c'
  },
  (
    state:NativeSaveListInitializationState,
    host:NativeSaveListInitializationHost
  ):void=>{
    nativeSetToolbarCommandArray(
      state.columns,3,[0,1,2],{release:host.releaseColumnArray}
    );
    let remaining=host.clientWidth();
    for(let index=0;index<state.columns.count;index++){
      const type=state.columns.values?.[index]??0;
      let align=0;
      let width=remaining;
      let textKey='';
      if(type===0){
        textKey='0x48B518';
        width=host.measureColumnText(0)+0x0c;
        remaining-=width;
      }else if(type===1){
        align=2;
        textKey='0x48B520';
        width=host.measureColumnText(1)+0x0c;
        remaining-=width;
      }
      host.setColumn(index,align,width,textKey);
    }
    state.slotLevels.length=10;
    state.descriptions.length=10;
    for(let slot=0;slot<10;slot++){
      const data=host.readSlot(slot,0);
      const battle=host.readSlot(slot,2);
      let version=0;
      let level=0;
      let description='';
      if(data&&battle&&data.length>=0x31&&battle.length>=0x32){
        const header=nativeDecodeSaveHeader(data,battle,{
          title:[5,27],battleName:[27,53]
        });
        version=header.version;
        level=header.level;
        description=version===0
          ?'\u672a\u4f7f\u7528\u4fdd\u5b58\u8fdb\u5ea6'
          :nativeSaveListDescription(header);
      }else{
        description='\u672a\u4f7f\u7528\u4fdd\u5b58\u8fdb\u5ea6';
      }
      state.slotLevels[slot]=version===0?0:level;
      state.descriptions[slot]=description;
    }
    host.createImageList();
    for(let slot=0;slot<10;slot++){
      nativeChangeToolbarBitmap(
        {send:host.sendToolbar},
        host.currentSelection(),
        slot
      );
    }
    host.releaseReader();
  }
);
