import {defineNativeFunction} from '../registry';

export interface NativeTreasureDialogState {
  window:unknown;
  firstWindow:unknown;
  secondWindow:unknown;
  mainWindow:unknown;
  bindState:unknown;
  itemIndex:number;
  itemPointer:unknown;
  itemExtra:number;
}

export interface NativeTreasureDialogHost {
  moduleHandle:unknown;
  showWindow(window:unknown,command:number):void;
  setParent(window:unknown,parent:unknown):void;
  dialogItem(window:unknown,controlId:number):unknown;
  bindWindow(controller:unknown,window:unknown):void;
  moveText(target:unknown,x:number,y:number):void;
  clientRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  clientToScreen(
    window:unknown,point:{x:number;y:number}
  ):void;
  windowRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  pointInRect(
    rect:{left:number;top:number;right:number;bottom:number},
    point:{x:number;y:number}
  ):boolean;
  captureWindow():unknown;
  setCapture(window:unknown):void;
  releaseCapture():void;
  dispatchBase(
    message:number,wParam:unknown,lParam:unknown
  ):number;
  call(address:string,...args:unknown[]):number;
}

function itemAddress(index:number):number{
  return (0x004a1140+index*0x19)>>>0;
}

/** Original 0x470036 treasure dialog close/reparent sequence. */
export const nativeCloseTreasureDialog470036=defineNativeFunction(
  {
    address:'0x00470036',name:'FUN_00470036',
    evidence:'docs/native-main/pseudocode/00470036.c'
  },
  (
    state:NativeTreasureDialogState,host:NativeTreasureDialogHost
  ):void=>{
    host.showWindow(state.firstWindow,0);
    host.showWindow(state.secondWindow,0);
    host.setParent(state.firstWindow,state.mainWindow);
    host.setParent(state.secondWindow,state.mainWindow);
    host.call('46e9db',state);
  }
);

/** Original 0x470103 treasure-dialog item binding and text update. */
export const nativeBindTreasureItem470103=defineNativeFunction(
  {
    address:'0x00470103',name:'FUN_00470103',
    evidence:
      'docs/native-main/pseudocode/00470103.c; control binding, text positioning ' +
      'and item dispatch remain host adapters'
  },
  (
    state:NativeTreasureDialogState,host:NativeTreasureDialogHost
  ):void=>{
    const control=host.dialogItem(state.window,0x415);
    host.bindWindow(state.bindState,control);
    const value=host.call('472c70',itemAddress(state.itemIndex))&0xff;
    const actor=host.call('45f670',0x00492e14);
    host.moveText(state.bindState,actor,value);
    host.call(
      '40c843',itemAddress(state.itemIndex),state.window,
      state.itemPointer,state.itemExtra
    );
  }
);

export interface NativeTreasureItemPaneState {
  window:unknown;
  colorIndex:number;
}

/** Original 0x47018C treasure item-color pane paint. */
export const nativePaintTreasureItemPane47018c=defineNativeFunction(
  {
    address:'0x0047018C',name:'FUN_0047018c',
    evidence:'docs/native-main/pseudocode/0047018c.c'
  },
  (
    state:NativeTreasureItemPaneState,dc:unknown,control:unknown,
    host:NativeTreasureDialogHost
  ):void=>{
    host.call('40e340',dc,control);
    const itemColor=host.dialogItem(state.window,0x565);
    if(control===itemColor){
      const gauge=new Uint8Array(0x30);
      host.call(
        '4613f3',gauge,state.colorIndex&0xff,100,100,0x26
      );
      host.call(
        '46146f',gauge,dc,host.clientRect(control),0,5
      );
    }
  }
);

export interface NativeTreasureMouseState {
  window:unknown;
  itemValue:number;
  dragging:number;
}

/** Original 0x47026D treasure item mouse/capture controller. */
export const nativeTreasureMouseProc47026d=defineNativeFunction(
  {
    address:'0x0047026D',name:'FUN_0047026d',
    evidence:
      'docs/native-main/pseudocode/0047026d.c; mouse capture, hit rectangle and ' +
      'base window dispatch remain host adapters'
  },
  (
    state:NativeTreasureMouseState,message:number,wParam:unknown,
    lParamValue:number,host:NativeTreasureDialogHost
  ):void=>{
    if(message===0x200){
      if(host.captureWindow()===state.window){
        const point={
          x:lParamValue&0xffff,y:(lParamValue>>>16)&0xffff
        };
        host.clientToScreen(state.window,point);
        const rect=host.windowRect(state.window);
        host.call(
          '47024b',state,host.pointInRect(rect,point)?1:0
        );
      }
    }else if(message===0x201||message===0x204){
      if(host.captureWindow()!==state.window){
        host.setCapture(state.window);
        host.call('47024b',state,1);
      }
    }else if(message===0x202||message===0x205){
      if(host.captureWindow()===state.window){
        if(host.call('472840',state)!==0){
          host.call('47024b',state,0);
          host.call(
            '40bef7',state.window,state.itemValue,1,0
          );
        }
        host.releaseCapture();
      }
    }else if(message===0x215){
      if(state.window!==lParamValue){
        host.call('47024b',state,0);
      }
    }
    host.dispatchBase(message,wParam,lParamValue);
  }
);

export interface NativeTreasureScrollState {
  window:unknown;
  columns:number;
  rows:number;
}

export interface NativeTreasureScrollHost {
  windowRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  clientRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  cellSize():{width:number;height:number};
  scrollRange():{minimum:number;maximum:number};
  scrollPosition():number;
  scrollWindow(
    window:unknown,dx:number,dy:number,
    scrollRect:unknown,clipRect:unknown,flags:number
  ):void;
  invalidateRect(window:unknown,rect:unknown,erase:boolean):void;
  setScrollPosition(
    window:unknown,position:number,redraw:boolean
  ):void;
  setScrollTo(position:number):void;
}

/**
 * Original 0x4708F1 treasure-grid directional rectangle expansion.
 */
export const nativeMoveTreasureRect4708f1=defineNativeFunction(
  {
    address:'0x004708F1',name:'FUN_004708f1',
    evidence:
      'docs/native-main/pseudocode/004708f1.c; window and grid geometry remain ' +
      'host adapters'
  },
  (
    state:NativeTreasureScrollState,direction:number,
    rect:[number,number,number,number],host:NativeTreasureScrollHost
  ):0|1=>{
    const windowRect=host.windowRect(state.window);
    const clientRect=host.clientRect(state.window);
    const frameWidth=
      (windowRect.right-windowRect.left)
      -(clientRect.right-clientRect.left);
    const frameHeight=
      (windowRect.bottom-windowRect.top)
      -(clientRect.bottom-clientRect.top);
    const cell=host.cellSize();
    if(cell.width===0||cell.height===0)return 0;
    let deltaX=(rect[2]-rect[0]-frameWidth)%cell.width;
    let deltaY=(rect[3]-rect[1]-frameHeight)%cell.height;
    if(Math.trunc((rect[2]-rect[0]-frameWidth)/cell.width)===0){
      deltaX-=cell.width;
    }
    if(Math.trunc((rect[3]-rect[1]-frameHeight)/cell.height)===0){
      deltaY-=cell.height;
    }
    switch(direction){
      case 1:rect[0]+=deltaX;break;
      case 2:rect[2]-=deltaX;break;
      case 3:rect[1]+=deltaY;break;
      case 4:rect[1]+=deltaY;rect[0]+=deltaX;break;
      case 5:rect[1]+=deltaY;rect[2]-=deltaX;break;
      case 6:rect[3]-=deltaY;break;
      case 7:rect[0]+=deltaX;rect[3]-=deltaY;break;
      case 8:rect[2]-=deltaX;rect[3]-=deltaY;break;
      default:return 0;
    }
    return 1;
  }
);

/**
 * Original 0x470C62 treasure-grid vertical scroll and invalidation.
 */
export const nativeScrollTreasureRows470c62=defineNativeFunction(
  {
    address:'0x00470C62',name:'FUN_00470c62',
    evidence:
      'docs/native-main/pseudocode/00470c62.c; Win32 scrolling and invalidation ' +
      'remain host adapters'
  },
  (
    state:NativeTreasureScrollState,requestedValue:number,
    host:NativeTreasureScrollHost
  ):void=>{
    const range=host.scrollRange();
    let position=requestedValue|0;
    if(position<range.minimum){
      position=range.minimum;
    }else if(range.maximum-state.rows+1<position){
      position=range.maximum-state.rows+1;
    }
    const cell=host.cellSize();
    if(cell.width===0||cell.height===0)return;
    const oldPosition=host.scrollPosition();
    const scrollRect={
      left:0,
      top:-cell.height*oldPosition,
      right:cell.width*state.columns,
      bottom:cell.height*(
        (Math.trunc(0x32/state.columns)-oldPosition)+1
      )
    };
    const client=host.clientRect(state.window);
    host.scrollWindow(
      state.window,0,cell.height*(oldPosition-position),
      scrollRect,client,3
    );
    if(range.maximum-state.rows+1===position){
      const remainder=0x32%state.columns;
      if(remainder!==0){
        host.invalidateRect(
          state.window,{
            ...scrollRect,
            top:cell.height*(state.rows-1),
            left:cell.width*remainder
          },true
        );
      }
      host.invalidateRect(
        state.window,{
          ...client,top:cell.height*state.rows
        },true
      );
    }
    host.setScrollPosition(state.window,position,true);
  }
);

/** Original 0x470DF3 treasure scrollbar command mapping. */
export const nativeTreasureScrollCommand470df3=defineNativeFunction(
  {
    address:'0x00470DF3',name:'FUN_00470df3',
    evidence:'docs/native-main/pseudocode/00470df3.c'
  },
  (
    state:NativeTreasureScrollState,command:number,thumbValue:number,
    host:NativeTreasureScrollHost
  ):void=>{
    let position=host.scrollPosition();
    switch(command){
      case 0:
      case 6:position--;break;
      case 1:
      case 7:position++;break;
      case 2:position-=state.rows;break;
      case 3:position+=state.rows;break;
      case 5:position=((thumbValue<<16)>>16);break;
      default:return;
    }
    nativeScrollTreasureRows470c62(state,position,host);
  }
);

export interface NativeTreasureGridState {
  window:unknown;
  columns:number;
  rows:number;
  visibleCount:number;
  entryCount:number;
  entries:Array<{index:number;itemId:number;window:unknown}>;
}

export interface NativeTreasureGridHost {
  clientRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  parentWindow(window:unknown):unknown;
  windowRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  fixedClientRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  cellSize():{width:number;height:number};
  setScrollPosition(window:unknown,position:number,redraw:boolean):void;
  moveWindow(
    window:unknown,x:number,y:number,width:number,height:number,flags:number
  ):void;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x47072D treasure-grid construction and window sizing.
 */
export const nativeBuildTreasureGrid47072d=defineNativeFunction(
  {
    address:'0x0047072D',name:'FUN_0047072d',
    evidence:
      'docs/native-main/pseudocode/0047072d.c; grid controls and window geometry ' +
      'remain host adapters'
  },
  (
    state:NativeTreasureGridState,host:NativeTreasureGridHost
  ):void=>{
    state.columns=3;
    state.rows=6;
    state.visibleCount=0;
    state.entryCount=0;
    state.entries.length=0;
    for(let item=0;item<0x68;item++){
      if(host.call('409600',itemAddress(item))===0)continue;
      const entry={
        index:state.entryCount,
        itemId:item,
        window:state.window
      };
      state.entries.push(entry);
      host.call(
        '4701fb',entry,state.entryCount+1,item,state.window
      );
      if(host.call('470664',entry)!==0)state.visibleCount++;
      state.entryCount++;
    }
    host.setScrollPosition(state.window,0,false);
    const outer=host.windowRect(state.window);
    const fixed=host.fixedClientRect(state.window);
    const frameWidth=
      (outer.right-outer.left)-(fixed.right-fixed.left);
    const frameHeight=
      (outer.bottom-outer.top)-(fixed.bottom-fixed.top);
    const cell=host.cellSize();
    const width=frameWidth+cell.width*state.columns;
    const height=frameHeight+cell.height*state.rows;
    const parent=host.parentWindow(state.window);
    const parentRect=host.windowRect(parent);
    const x=Math.trunc(
      ((parentRect.left+parentRect.right)-width)/2
    );
    const y=Math.trunc(
      ((parentRect.top+parentRect.bottom)-height)/2
    );
    host.moveWindow(state.window,x,y,width,height,0);
  }
);

export interface NativeTreasureLayoutState {
  dialogWindow:unknown;
  mainWindow:unknown;
  controllerState:unknown;
}

export interface NativeTreasureLayoutHost {
  bindController(
    controller:unknown,resourceId:number,window:unknown
  ):void;
  controllerWindow(controller:unknown):unknown;
  dialogItem(window:unknown,controlId:number):unknown;
  setWindowPosition(
    window:unknown,x:number,y:number,
    width:number,height:number,flags:number
  ):void;
  windowRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  clientRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  controlRect(control:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  dialogBaseUnitsHeight():number;
  setControlText(control:unknown,textId:number):void;
  showWindow(window:unknown,command:number):void;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x470E93 number-entry dialog resize and control placement.
 */
export const nativeLayoutTreasureDialog470e93=defineNativeFunction(
  {
    address:'0x00470E93',name:'FUN_00470e93',
    evidence:
      'docs/native-main/pseudocode/00470e93.c; dialog units, control rectangles ' +
      'and window placement remain host adapters'
  },
  (
    state:NativeTreasureLayoutState,host:NativeTreasureLayoutHost
  ):void=>{
    host.bindController(
      state.controllerState,0x15b,state.dialogWindow
    );
    const controllerWindow=host.controllerWindow(state.controllerState);
    host.setWindowPosition(controllerWindow,0,0,0,0,5);
    const controllerRect=host.windowRect(controllerWindow);
    const client=host.clientRect(state.dialogWindow);
    const cancel=host.dialogItem(state.dialogWindow,2);
    const cancelRect=host.controlRect(cancel);
    const widthDelta=
      (controllerRect.right-controllerRect.left)
      -(client.right-client.left);
    const heightDelta=
      (controllerRect.bottom-controllerRect.top)
      -(cancelRect.top-host.dialogBaseUnitsHeight());
    host.setWindowPosition(
      cancel,cancelRect.left+widthDelta,
      cancelRect.top+heightDelta,0,0,5
    );
    const edit=host.dialogItem(state.dialogWindow,0x59d);
    const editRect=host.controlRect(edit);
    host.setWindowPosition(
      edit,editRect.left,editRect.top+heightDelta,0,0,5
    );
    const dialogRect=host.windowRect(state.dialogWindow);
    host.setWindowPosition(
      state.dialogWindow,0,0,
      (dialogRect.right-dialogRect.left)+widthDelta,
      (dialogRect.bottom-dialogRect.top)+heightDelta,6
    );
    host.call('4623a6',state.dialogWindow,state.mainWindow);
    host.call('473140',state.controllerState);
    host.call('472840',state.controllerState);
    host.setControlText(edit,0x00486ec8);
    host.showWindow(controllerWindow,5);
  }
);
