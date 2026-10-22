import {defineNativeFunction} from '../registry';

export interface NativeUnitInfoScrollHost {
  dialogItem(dialog:unknown,controlId:number):unknown;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:number
  ):number;
}

/** Original 0x476930 numeric-scroll control writes. */
export const nativeSetUnitInfoScrollRange=defineNativeFunction(
  {
    address:'0x00476930',name:'FUN_00476930',
    evidence:'docs/native-main/pseudocode/00476930.c'
  },
  (
    dialog:unknown,controlId:number,position:number,
    range:number,host:NativeUnitInfoScrollHost
  ):void=>{
    const control=host.dialogItem(dialog,controlId&0xffff);
    host.sendMessage(control,0x401,0,(range<<16)|0);
    host.sendMessage(control,0x402,position&0xffff,0);
  }
);

export interface NativeUnitInfoRedrawHost {
  dialogItem(dialog:unknown,controlId:number):unknown;
  redrawWindow(window:unknown,flags:number):void;
}

const unitInfoValueControls=[0x566,0x567,0x568,0x569,0x56a] as const;

/** Original 0x476A79 five attribute-control redraws. */
export const nativeRedrawUnitInfoValues=defineNativeFunction(
  {
    address:'0x00476A79',name:'FUN_00476a79',
    evidence:'docs/native-main/pseudocode/00476a79.c'
  },
  (dialog:unknown,host:NativeUnitInfoRedrawHost):void=>{
    for(const controlId of unitInfoValueControls){
      host.redrawWindow(host.dialogItem(dialog,controlId),1);
    }
  }
);

export interface NativeUnitInfoHoverHost {
  cursorPosition():{x:number;y:number};
  windowFromPoint(x:number,y:number):unknown;
  parentWindow(window:unknown):unknown;
  dialogItem(dialog:unknown,controlId:number):unknown;
  windowRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  pointInRect(
    rect:{left:number;top:number;right:number;bottom:number},
    point:{x:number;y:number}
  ):boolean;
}

const unitInfoEffectControls=[0x56f,0x572,0x575] as const;
const unitInfoFooterControls=[0x579,0x578,0x57a] as const;

/**
 * Original 0x47733C equipment-area hover index. Each slot joins the top/left
 * rectangle of its effect control with the right/bottom of its footer control.
 */
export const nativeHitTestUnitInfoEquipment=defineNativeFunction(
  {
    address:'0x0047733C',name:'FUN_0047733c',
    evidence:'docs/native-main/pseudocode/0047733c.c'
  },
  (dialog:unknown,host:NativeUnitInfoHoverHost):number=>{
    const point=host.cursorPosition();
    const window=host.windowFromPoint(point.x,point.y);
    if(window!==dialog&&host.parentWindow(window)!==dialog)return 0xff;
    for(let slot=0;slot<3;slot++){
      const effect=host.dialogItem(dialog,unitInfoEffectControls[slot]!);
      const effectRect=host.windowRect(effect);
      const footer=host.dialogItem(dialog,unitInfoFooterControls[slot]!);
      const footerRect=host.windowRect(footer);
      const rect={
        left:effectRect.left,top:effectRect.top,
        right:footerRect.right,bottom:footerRect.bottom
      };
      if(host.pointInRect(rect,point))return slot;
    }
    return 0xff;
  }
);
