import {defineNativeFunction} from '../registry';
import {
  nativeDialogDword04b,nativeDialogDword08b,
  nativeDialogDword50,nativeDialogSetDword50
} from './recordFields';

export interface NativeBattleViewState {
  bytes:Uint8Array;
  x:number;
  y:number;
  width:number;
  height:number;
  cellWidth:number;
  cellHeight:number;
}

/** Original 0x453E97 pending-view flag getter. */
export const nativeBattleViewPending=(state:NativeBattleViewState):boolean=>
  nativeDialogDword50(state)!==0;

/** Original 0x453E81 pending-view flag setter. */
export const nativeSetBattleViewPending=(
  state:NativeBattleViewState,pending:boolean
):void=>{
  nativeDialogSetDword50(state,pending?1:0);
};

export interface NativeBattlefieldDrawHost {
  drawBattlefield(
    x:number,y:number,width:number,height:number
  ):void;
}

/** Original 0x453B48 draw from the view's four native byte fields. */
export const nativeDrawBattlefieldView=defineNativeFunction(
  {
    address:'0x00453B48',name:'FUN_00453b48',
    evidence:'docs/native-main/pseudocode/00453b48.c'
  },
  (
    state:NativeBattleViewState,host:NativeBattlefieldDrawHost
  ):void=>{
    host.drawBattlefield(state.x,state.y,state.width,state.height);
  }
);

/** Original 0x453B13 draw the complete cell viewport. */
export const nativeDrawBattlefieldCells=defineNativeFunction(
  {
    address:'0x00453B13',name:'FUN_00453b13',
    evidence:'docs/native-main/pseudocode/00453b13.c'
  },
  (
    state:NativeBattleViewState,host:NativeBattlefieldDrawHost
  ):void=>{
    host.drawBattlefield(
      0,0,
      Math.trunc(state.cellWidth/0x30),
      Math.trunc(state.cellHeight/0x30)
    );
  }
);

export interface NativeBattleViewRefreshHost
  extends NativeBattlefieldDrawHost {
  beginDrawing():void;
  clearBattlefield(mode:number):void;
  endDrawing():void;
}

/**
 * Original 0x453E32 pending refresh transaction. The flag is tested first,
 * then cleared before drawing, and the transaction always closes after the
 * view and background callbacks.
 */
export const nativeRefreshPendingBattleView=defineNativeFunction(
  {
    address:'0x00453E32',name:'FUN_00453e32',
    evidence:'docs/native-main/pseudocode/00453e32.c'
  },
  (
    state:NativeBattleViewState,host:NativeBattleViewRefreshHost
  ):void=>{
    if(!nativeBattleViewPending(state))return;
    host.beginDrawing();
    nativeSetBattleViewPending(state,false);
    host.clearBattlefield(0);
    nativeDrawBattlefieldView(state,host);
    host.endDrawing();
  }
);

export interface NativeUnitCellRefreshHost {
  drawCells(x:number,y:number,width:number,height:number):void;
}

function signedByte(value:number):number{
  return value>0x7f?value-0x100:value;
}

/** Original 0x43FCC9 refresh the selected active unit's 48x48 cell. */
export const nativeRefreshUnitCell=defineNativeFunction(
  {
    address:'0x0043FCC9',name:'FUN_0043fcc9',
    evidence:'docs/native-main/pseudocode/0043fcc9.c'
  },
  (
    unit:{bytes:Uint8Array},view:{bytes:Uint8Array},
    host:NativeUnitCellRefreshHost
  ):void=>{
    if(unit.bytes[0x0c]!==2)return;
    if(unit.bytes[6]===undefined||unit.bytes[7]===undefined){
      throw new RangeError('Native unit cell record is truncated');
    }
    const cameraY=signedByte(Math.trunc(nativeDialogDword08b(view)/0x30)&255);
    const relativeY=(signedByte(unit.bytes[7]!)-cameraY)&255;
    const cameraX=signedByte(Math.trunc(nativeDialogDword04b(view)/0x30)&255);
    const relativeX=(signedByte(unit.bytes[6]!)-cameraX)&255;
    host.drawCells(relativeX,relativeY,1,1);
  }
);
