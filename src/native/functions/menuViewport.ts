import {defineNativeFunction} from '../registry';
import {
  nativeMouseActionState,nativeRefreshBattleMousePosition,
  type NativeMouseState,type NativeMouseTrackingHost
} from './battleWindowProcedures';
import {nativeEffectDword18,nativeEffectDword1c} from './recordFields';
import {
  nativeRestoreCursorVisibility,type NativeCursorVisibilityState
} from './windowMessages';

export interface NativeMenuRowState {
  x:number;
  y:number;
  width:number;
  height:number;
  flags:number;
  text:Uint8Array;
  index:number;
  pressed:number;
}

export interface NativeMenuRowDrawHost {
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x473C61 menu-row border and centered label draw.
 */
export const nativeDrawMenuRow473c61=defineNativeFunction(
  {
    address:'0x00473C61',name:'FUN_00473c61',
    evidence:
      'docs/native-main/pseudocode/00473c61.c; drawing-state and raster text ' +
      'operations are supplied by the host'
  },
  (row:NativeMenuRowState,host:NativeMenuRowDrawHost):void=>{
    const length=host.call('47fc5a',row.text);
    host.call('40ed36',0x00492f38,4);
    host.call(
      '40ec84',0x00492f38,(row.flags&0x40)!==0?0x55:0x3a
    );
    host.call('40ecbc',0x00492f38,0);
    host.call('47cae3',0);
    host.call('41e5db');
    host.call('47d1f1',4,0x12,0);
    host.call(
      '47dbc3',row.x,row.y,
      row.x+row.width,row.y+0x13,0
    );
    host.call('47d1f1',0,0x18,0);
    host.call(
      '47dbc3',row.x+2,row.y+2,
      row.x+row.width,row.y+0x13,0
    );
    host.call('47d1f1',4,0x15,0);
    host.call(
      '47dbc3',row.x+2,row.y+2,
      row.x-2+row.width,row.y+0x11,0
    );
    host.call('47d1f1',4,0x1f,0);
    host.call(
      'MoveToXY',0x00492f38,(row.x>>>3)+1,row.y+2
    );
    if((row.flags&3)<2){
      host.call(
        'MoveToXY',0x00492f38,
        (row.x>>>3)+((row.width>>>3)-length>>1),
        row.y+2
      );
      host.call('40faa0',row.text);
    }
    host.call('41e5f6');
  }
);

export type NativeMenuRowInputState=NativeMenuRowState;

export interface NativeMenuRowInputHost extends NativeMouseTrackingHost {
  mouseState:NativeMouseState;
  cursorVisibility:NativeCursorVisibilityState;
  showCursor(command:number):void;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x473E33 menu-row mouse press/selection check.
 */
export const nativeHitTestMenuRow473e33=defineNativeFunction(
  {
    address:'0x00473E33',name:'FUN_00473e33',
    evidence:
      'docs/native-main/pseudocode/00473e33.c; mouse state, indexed surfaces ' +
      'and timing are supplied by the host'
  },
  (
    row:NativeMenuRowInputState,
    host:NativeMenuRowInputHost
  ):number=>{
    nativeRefreshBattleMousePosition(host.mouseState,host);
    const first={
      x:nativeEffectDword18(host.mouseState),
      y:nativeEffectDword1c(host.mouseState)
    };
    row.pressed=0;
    let selected=0xff;
    if(
      nativeMouseActionState(host.mouseState,host)===1
      &&(row.flags&0x40)===0
      &&(
        (row.flags&0x80)!==0
        ||(
          row.x<=first.x&&row.y<=first.y
          &&first.x<row.x+row.width
          &&first.y<row.y+row.height
        )
      )
    ){
      nativeRestoreCursorVisibility(host.cursorVisibility,host);
      host.call('47467a',0x004b69b0,0,1);
      host.call('41e5db');
      const capture=host.call('40e090','4af490');
      host.call(
        '47e251',row.x+8,row.y+2,row.width-0x10,0x10,capture
      );
      host.call('47d1f1',4,0x18,0);
      host.call(
        '47dbc3',row.x,row.y,row.x+row.width,row.y+0x13,0
      );
      host.call('47d1f1',0,0x12,0);
      host.call(
        '47dbc3',row.x+2,row.y+2,row.x+row.width,row.y+0x13,0
      );
      host.call('47d1f1',4,0x15,0);
      host.call(
        '47dbc3',row.x+2,row.y+2,
        row.x-2+row.width,row.y+0x11,0
      );
      host.call('47d1f1',4,0x1f,0);
      const restore=host.call('40e090','4af490');
      host.call(
        '47e09b',row.x+8,row.y+2,row.width-0x10,0x10,restore
      );
      host.call('41e5f6');
      host.call('42c600');
      nativeRefreshBattleMousePosition(host.mouseState,host);
      const released={
        x:nativeEffectDword18(host.mouseState),
        y:nativeEffectDword1c(host.mouseState)
      };
      host.call('42c4cb',2);
      host.call('42c4e0');
      nativeDrawMenuRow473c61(row,host);
      if(
        released.x<row.x||released.y<row.y
        ||row.x+row.width<=released.x
        ||row.y+row.height<=released.y
      ){
        nativeRestoreCursorVisibility(host.cursorVisibility,host);
        row.pressed=1;
      }else{
        selected=row.index&0xff;
      }
    }
    return selected;
  }
);

export interface NativeMenuRowsState {
  count:number;
  byte1:number;
  rows:NativeMenuRowState[];
  rowFlags:readonly number[];
}

export interface NativeMenuRowsHost extends NativeMenuRowInputHost {
  rowText(index:number):unknown;
}

/**
 * Original 0x4740E5 visible menu-row paint loop.
 */
export const nativePaintMenuRows4740e5=defineNativeFunction(
  {
    address:'0x004740E5',name:'FUN_004740e5',
    evidence:
      'docs/native-main/pseudocode/004740e5.c; text layout and row ' +
      'rasterization are supplied by the host'
  },
  (
    state:NativeMenuRowsState,x:number,y:number,stride:number,
    compact:boolean,host:NativeMenuRowsHost
  ):void=>{
    host.call('41e5db');
    for(let row=0;row<state.count;row++){
      const record=state.rows[row];
      if(!record)throw new RangeError('Native menu row is missing');
      const offset=compact?0:row*stride;
      host.call(
        '42fab0',record,x,y+offset,state.byte1+2,0x14,
        host.rowText(row),row,
        ((state.rowFlags[row]!==1?0xc0:0)+0x40)
      );
      nativeDrawMenuRow473c61(record,host);
    }
    host.call('41e5f6');
  }
);

/** Original 0x4741DF first pressed menu row scan. */
export const nativeFindPressedMenuRow4741df=defineNativeFunction(
  {
    address:'0x004741DF',name:'FUN_004741df',
    evidence:'docs/native-main/pseudocode/004741df.c'
  },
  (
    state:NativeMenuRowsState,host:NativeMenuRowInputHost
  ):number=>{
    let selected=0xff;
    for(let row=0;row<state.count&&selected===0xff;row++){
      const record=state.rows[row];
      if(!record)throw new RangeError('Native menu row is missing');
      selected=nativeHitTestMenuRow473e33(record,host);
    }
    return selected;
  }
);

export interface NativeMenuScrollState {
  dwords:[number,number,number,number,number,number];
}

export interface NativeMenuScrollHost {
  updateMouse():void;
  mousePosition():{x:number;y:number};
  mouseAction():number;
  rowHeight():number;
  scroll(operation:number):void;
  rowAtY(y:number):number;
  setTopRow(row:number):void;
  restoreCursor():void;
  wait():void;
}

/**
 * Original 0x47371D menu scrollbar and drag controller.
 */
export const nativeUpdateMenuScroll47371d=defineNativeFunction(
  {
    address:'0x0047371D',name:'FUN_0047371d',
    evidence:
      'docs/native-main/pseudocode/0047371d.c; mouse, scroll and timing sinks ' +
      'are supplied by the host'
  },
  (
    state:NativeMenuScrollState,host:NativeMenuScrollHost
  ):number=>{
    host.updateMouse();
    const first=host.mousePosition();
    let top=state.dwords[5];
    if(
      state.dwords[0]<=first.x
      &&state.dwords[1]<=first.y
      &&first.x<state.dwords[0]+0x10
      &&first.y<state.dwords[1]+state.dwords[2]
      &&host.mouseAction()===1
    ){
      if(first.y<state.dwords[1]||state.dwords[1]+0x10<=first.y){
        const height=host.rowHeight();
        if(
          first.y<state.dwords[1]+0x10
          ||state.dwords[1]+height<=first.y
        ){
          if(
            first.y<state.dwords[1]+0x10+height
            ||state.dwords[1]-0x10+state.dwords[2]<=first.y
          ){
            if(
              state.dwords[1]-0x10+state.dwords[2]<=first.y
              &&first.y<state.dwords[1]+state.dwords[2]
              &&state.dwords[5]<
                state.dwords[4]-state.dwords[3]
            ){
              top++;
              host.scroll(4);
              host.restoreCursor();
              host.wait();
              host.scroll(3);
            }
          }else{
            if(
              state.dwords[5]+state.dwords[3]
              <state.dwords[4]-state.dwords[3]
            ){
              top+=state.dwords[3];
            }else{
              top=state.dwords[4]-state.dwords[3];
            }
            host.wait();
          }
        }else{
          let dragging=false;
          while(host.mouseAction()===1){
            host.updateMouse();
            const point=host.mousePosition();
            if(
              point.x<state.dwords[0]
              ||point.y<state.dwords[1]+0x10
              ||state.dwords[0]+0x10<=point.x
              ||state.dwords[1]-0x10+state.dwords[2]<=point.y
            )break;
            top=host.rowAtY(point.y);
            if(state.dwords[5]!==top)dragging=true;
            host.setTopRow(top);
            if(dragging){
              host.restoreCursor();
              dragging=false;
            }
          }
        }
      }else{
        if(state.dwords[3]<state.dwords[5]){
          top-=state.dwords[3];
        }else{
          top=0;
        }
        host.wait();
      }
    }else if(state.dwords[5]!==0){
      top--;
      host.scroll(2);
      host.restoreCursor();
      host.wait();
      host.scroll(1);
    }
    host.setTopRow(top);
    return state.dwords[5];
  }
);
