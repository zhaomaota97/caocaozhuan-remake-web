import {defineNativeFunction} from '../registry';
import {nativePositionsEqual} from './recordLeaves';

export interface NativeBattleHoverView {
  bytes:Uint8Array;
}

export interface NativeBattleHoverCellState {
  view:NativeBattleHoverView;
  cache:Uint8Array;
  initialized:boolean;
}

export interface NativeBattleHoverCellHost {
  call(address:string,...args:unknown[]):number;
  clientRect():{right:number;bottom:number};
  activeWindow():unknown;
  mainWindow:unknown;
}

function viewDword(view:NativeBattleHoverView,offset:number):number{
  if(offset<0||offset+4>view.bytes.length){
    throw new RangeError(`Native hover view dword +0x${offset.toString(16)} is missing`);
  }
  return new DataView(
    view.bytes.buffer,view.bytes.byteOffset+offset,4
  ).getInt32(0,true);
}

function assertPair(pair:Uint8Array):void{
  if(pair.length<2)throw new RangeError('Native hover cell pair is truncated');
}

function readCursor(view:NativeBattleHoverView):{x:number;y:number}{
  return {x:viewDword(view,0x1b70),y:viewDword(view,0x1b74)};
}

function insideView(
  view:NativeBattleHoverView,x:number,y:number
):boolean{
  const left=viewDword(view,0x3c),top=viewDword(view,0x40);
  const width=viewDword(view,0x14),height=viewDword(view,0x18);
  return !(
    x<left||y<top||left+width<=x||top+height<=y
  );
}

/**
 * Original 0x453EE3 cached view-cell hover query.
 *
 * The cache is global in the native image. The caller supplies that pair and
 * the view transaction object. Invalid or outside-view positions use FF/FF.
 */
export const nativeQueryBattleHoverCell453ee3=defineNativeFunction(
  {
    address:'0x00453EE3',name:'FUN_00453ee3',status:'ported',
    evidence:
      'docs/native-main/pseudocode/00453ee3.c; ' +
      'docs/native-main/pseudocode/0043b420.c'
  },
  (
    state:NativeBattleHoverCellState,host:NativeBattleHoverCellHost
  ):Uint8Array=>{
    assertPair(state.cache);
    if(!state.initialized){
      state.initialized=true;
      host.call('45f710',state.cache);
      host.call('481100',0x00453ffe);
    }
    const local=Uint8Array.of(0xff,0xff);
    host.call('45f710',local);
    const cursor=readCursor(state.view);
    if(insideView(state.view,cursor.x,cursor.y)){
      local[0]=Math.trunc(
        (cursor.x-viewDword(state.view,0x3c))/0x30
      )&0xff;
      local[1]=Math.trunc(
        (cursor.y-viewDword(state.view,0x40))/0x30
      )&0xff;
    }
    if(state.view.bytes[0x54]===0xff)state.cache[0]=0xff;
    if(nativePositionsEqual({bytes:state.cache},{bytes:local})===0){
      state.cache[0]=local[0]!;
      state.cache[1]=local[1]!;
    }
    return state.cache;
  }
);

/**
 * Original 0x454003 client-cell hover query and redraw transaction.
 *
 * Unlike 0x453EE3, the cell is derived from the viewport camera origin and is
 * rejected when the client rect or active window does not match.
 */
export const nativeQueryBattleHoverCell454003=defineNativeFunction(
  {
    address:'0x00454003',name:'FUN_00454003',status:'ported',
    evidence:
      'docs/native-main/pseudocode/00454003.c; ' +
      'docs/native-main/pseudocode/004544d3.c'
  },
  (
    state:NativeBattleHoverCellState,host:NativeBattleHoverCellHost
  ):Uint8Array=>{
    assertPair(state.cache);
    if(!state.initialized){
      state.initialized=true;
      host.call('45f710',state.cache);
      host.call('481100',0x0045418a);
    }
    const local=Uint8Array.of(0xff,0xff);
    host.call('45f710',local);
    const cursor=readCursor(state.view);
    const client=host.clientRect();
    if(insideView(state.view,cursor.x,cursor.y)){
      if(cursor.x<client.right&&cursor.y<client.bottom){
        if(host.mainWindow===host.activeWindow()){
          local[0]=Math.trunc((
            cursor.x-viewDword(state.view,0x3c)
            +viewDword(state.view,4)
          )/0x30)&0xff;
          local[1]=Math.trunc((
            cursor.y-viewDword(state.view,0x40)
            +viewDword(state.view,8)
          )/0x30)&0xff;
        }
      }
    }
    if(state.view.bytes[0x54]===0xff)state.cache[0]=0xff;
    if(nativePositionsEqual({bytes:state.cache},{bytes:local})===0){
      if(state.cache[0]!==0xff)host.call('45461c',state.view);
      state.cache[0]=local[0]!;
      state.cache[1]=local[1]!;
      host.call('41e5db');
      host.call('4544d3',state.view,state.cache);
      host.call('41e5f6');
    }
    return state.cache;
  }
);
