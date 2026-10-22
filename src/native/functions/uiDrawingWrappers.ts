import {defineNativeFunction} from '../registry';

export interface NativeSystemDrawingHost {
  systemColor(index:number):number;
  drawBackground(
    drawContext:unknown,window:unknown,color:number,
    mode:number,rect:unknown
  ):void;
  drawFrame(
    drawContext:unknown,window:unknown,background:number,
    foreground:number,mode:number,rect:unknown
  ):void;
  drawFrameExtra(
    drawContext:unknown,window:unknown,background:number,
    foreground:number,mode:number,extra:unknown,rect:unknown
  ):void;
  drawPanel(
    context:unknown,color:number,mode:number,rect:unknown
  ):void;
}

/** Original 0x47128B system-background drawing wrapper. */
export const nativeDrawSystemBackground=defineNativeFunction(
  {
    address:'0x0047128B',name:'FUN_0047128b',
    evidence:'docs/native-main/pseudocode/0047128b.c'
  },
  (
    drawContext:unknown,window:unknown,mode:number,rect:unknown,
    host:NativeSystemDrawingHost
  ):void=>{
    host.drawBackground(
      drawContext,window,host.systemColor(0x0f),mode,rect
    );
  }
);

/** Original 0x47158B system frame drawing wrapper. */
export const nativeDrawSystemFrame=defineNativeFunction(
  {
    address:'0x0047158B',name:'FUN_0047158b',
    evidence:'docs/native-main/pseudocode/0047158b.c'
  },
  (
    drawContext:unknown,window:unknown,mode:number,rect:unknown,
    host:NativeSystemDrawingHost
  ):void=>{
    const foreground=host.systemColor(8);
    const background=host.systemColor(0x0f);
    host.drawFrame(
      drawContext,window,background,foreground,mode,rect
    );
  }
);

/** Original 0x471981 system frame drawing wrapper with extra state. */
export const nativeDrawSystemFrameExtra=defineNativeFunction(
  {
    address:'0x00471981',name:'FUN_00471981',
    evidence:'docs/native-main/pseudocode/00471981.c'
  },
  (
    drawContext:unknown,window:unknown,mode:number,
    extra:unknown,rect:unknown,host:NativeSystemDrawingHost
  ):void=>{
    const foreground=host.systemColor(8);
    const background=host.systemColor(0x0f);
    host.drawFrameExtra(
      drawContext,window,background,foreground,mode,extra,rect
    );
  }
);

/** Original 0x471FDE system-window panel wrapper. */
export const nativeDrawSystemPanel=defineNativeFunction(
  {
    address:'0x00471FDE',name:'FUN_00471fde',
    evidence:'docs/native-main/pseudocode/00471fde.c'
  },
  (
    context:unknown,mode:number,rect:unknown,
    host:NativeSystemDrawingHost
  ):void=>{
    host.drawPanel(context,host.systemColor(0x0f),mode,rect);
  }
);

export interface NativeTemporarySurfaceState {
  surface:unknown;
  mainWindow:unknown;
}

export interface NativeTemporarySurfaceHost {
  setParent(window:unknown,parent:unknown):void;
  selectSurface(index:number):void;
  setMode(mode:number):void;
  drawPanel(x:number,y:number):void;
}

/**
 * Original 0x47252B temporary surface-21 repair pass. The surface returns to
 * the main window and surface zero even when the intermediate draw is host
 * owned.
 */
export const nativeRefreshTemporarySurface=defineNativeFunction(
  {
    address:'0x0047252B',name:'FUN_0047252b',
    evidence:'docs/native-main/pseudocode/0047252b.c'
  },
  (
    state:NativeTemporarySurfaceState,window:unknown,
    host:NativeTemporarySurfaceHost
  ):void=>{
    host.setParent(state.surface,window);
    host.selectSurface(0x15);
    host.setMode(7);
    host.drawPanel(0,0);
    host.setParent(state.surface,state.mainWindow);
    host.selectSurface(0);
  }
);
