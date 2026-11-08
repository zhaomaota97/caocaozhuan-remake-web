import {defineNativeFunction} from '../registry';

export interface NativeListRowRect {
  left:number;
  top:number;
  right:number;
  bottom:number;
}

export interface NativeListRowDrawState {
  window:unknown;
  selectionColorA:number;
  selectionColorB:number;
  columnCount:number;
}

export interface NativeListRowDrawHost {
  brushesInitialized:boolean;
  initializeBrushes():void;
  rootWindow(window:unknown):unknown;
  clientToScreen(
    window:unknown,point:{x:number;y:number}
  ):{x:number;y:number};
  screenToClient(
    window:unknown,point:{x:number;y:number}
  ):{x:number;y:number};
  rowRectangle(state:NativeListRowDrawState):NativeListRowRect;
  selectedIndex(state:NativeListRowDrawState):number;
  paintBrush(
    brush:number,hdc:unknown,color:number,
    rectangle:NativeListRowRect,origin:{x:number;y:number}
  ):boolean;
  fillRectangle(
    hdc:unknown,rectangle:NativeListRowRect,color:number
  ):void;
  createPen(color:number,width:number,style:number):unknown;
  selectObject(hdc:unknown,object:unknown):unknown;
  moveTo(hdc:unknown,x:number,y:number):void;
  lineTo(hdc:unknown,x:number,y:number):void;
  columnWidth(window:unknown,index:number):number;
  deleteObject(object:unknown):void;
}

/**
 * Original 0x4646AF owner draw for the native list control.
 */
export const nativeDrawListRow4646af=defineNativeFunction(
  {
    address:'0x004646AF',
    name:'FUN_004646af',
    evidence:
      'docs/native-main/pseudocode/004646af.c; window coordinate, brush, ' +
      'pen and column operations are explicit UI host sinks'
  },
  (
    state:NativeListRowDrawState,hdc:unknown,row:number,colorValue:number,
    host:NativeListRowDrawHost
  ):void=>{
    if(!host.brushesInitialized){
      host.brushesInitialized=true;
      host.initializeBrushes();
    }
    const color=colorValue|0;
    const brush=color===state.selectionColorA?0
      :color===state.selectionColorB?1
        :color===0x10000aa?2:3;
    const root=host.rootWindow(state.window);
    let origin=host.clientToScreen(state.window,{x:0,y:0});
    origin=host.screenToClient(root,origin);
    const rectangle=host.rowRectangle(state);
    const rowHeight=rectangle.bottom-rectangle.top;
    const selected=host.selectedIndex(state);
    if(selected<=row){
      const delta=(row-selected)*rowHeight;
      rectangle.top+=delta;
      rectangle.bottom+=delta;
      origin.y+=rowHeight*selected;
    }
    if(!host.paintBrush(brush,hdc,color,rectangle,origin)){
      host.fillRectangle(hdc,rectangle,color);
    }

    const whitePen=host.createPen(0xffffff,1,0);
    const separatorColor=color===0x1000015?0xa4a0a0:0xc0c0c0;
    const separatorPen=host.createPen(separatorColor,1,0);
    const previous=host.selectObject(hdc,separatorPen);
    let columnX=rectangle.left;
    for(let column=0;column<(state.columnCount&255);column++){
      host.selectObject(hdc,whitePen);
      host.moveTo(hdc,columnX,rectangle.top);
      host.lineTo(hdc,rectangle.right,rectangle.top);
      columnX+=host.columnWidth(state.window,column);
      host.selectObject(hdc,separatorPen);
      host.moveTo(hdc,columnX-1,rectangle.top);
      host.lineTo(hdc,columnX-1,rectangle.bottom);
    }
    host.selectObject(hdc,previous);
    host.deleteObject(whitePen);
    host.deleteObject(separatorPen);
  }
);

