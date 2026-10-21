import {defineNativeFunction} from '../registry';

export interface NativeWindowProcHost {
  defWindowProc(
    window:unknown,message:number,wParam:unknown,lParam:number
  ):number;
  dispatch(
    window:unknown,message:number,wParam:unknown,lParam:number
  ):number;
}

function simpleWindowProcedure(
  window:unknown,message:number,wParam:unknown,lParam:number,
  host:NativeWindowProcHost
):number{
  if(message===0x111){
    return host.defWindowProc(window,message,wParam,lParam);
  }
  return host.dispatch(window,message,wParam,lParam);
}

type SimpleNativeWindowProc=(
  window:unknown,message:number,wParam:unknown,lParam:number,
  host:NativeWindowProcHost
)=>number;

const soldierFaceWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeSoldierFaceWindowProc=defineNativeFunction(
  {address:'0x0046032B',name:'FUN_0046032b',status:'partial',
    evidence:'docs/native-main/pseudocode/0046032b.c'},
  soldierFaceWindowProc
);
const soldierCharWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeSoldierCharWindowProc=defineNativeFunction(
  {address:'0x00460376',name:'FUN_00460376',status:'partial',
    evidence:'docs/native-main/pseudocode/00460376.c'},
  soldierCharWindowProc
);
const weatherWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeWeatherWindowProc=defineNativeFunction(
  {address:'0x00460511',name:'FUN_00460511',status:'partial',
    evidence:'docs/native-main/pseudocode/00460511.c'},
  weatherWindowProc
);
const effectWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeEffectWindowProc=defineNativeFunction(
  {address:'0x0046055C',name:'FUN_0046055c',status:'partial',
    evidence:'docs/native-main/pseudocode/0046055c.c'},
  effectWindowProc
);
const influenceWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeInfluenceWindowProc=defineNativeFunction(
  {address:'0x004605A7',name:'FUN_004605a7',status:'partial',
    evidence:'docs/native-main/pseudocode/004605a7.c'},
  influenceWindowProc
);
const namePutWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeNamePutWindowProc=defineNativeFunction(
  {address:'0x004605F2',name:'FUN_004605f2',status:'partial',
    evidence:'docs/native-main/pseudocode/004605f2.c'},
  namePutWindowProc
);
const practiceWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativePracticeWindowProc=defineNativeFunction(
  {address:'0x0046063D',name:'FUN_0046063d',status:'partial',
    evidence:'docs/native-main/pseudocode/0046063d.c'},
  practiceWindowProc
);
const mgcEffectWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeMgcEffectWindowProc=defineNativeFunction(
  {address:'0x00460688',name:'FUN_00460688',status:'partial',
    evidence:'docs/native-main/pseudocode/00460688.c'},
  mgcEffectWindowProc
);
const mgcInfluenceWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeMgcInfluenceWindowProc=defineNativeFunction(
  {address:'0x004606D3',name:'FUN_004606d3',status:'partial',
    evidence:'docs/native-main/pseudocode/004606d3.c'},
  mgcInfluenceWindowProc
);
const pracMesBoxWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativePracMesBoxWindowProc=defineNativeFunction(
  {address:'0x0046071E',name:'FUN_0046071e',status:'partial',
    evidence:'docs/native-main/pseudocode/0046071e.c'},
  pracMesBoxWindowProc
);
const tokugiEffWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeTokugiEffWindowProc=defineNativeFunction(
  {address:'0x00460769',name:'FUN_00460769',status:'partial',
    evidence:'docs/native-main/pseudocode/00460769.c'},
  tokugiEffWindowProc
);
const tokugiInfWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeTokugiInfWindowProc=defineNativeFunction(
  {address:'0x004607B4',name:'FUN_004607b4',status:'partial',
    evidence:'docs/native-main/pseudocode/004607b4.c'},
  tokugiInfWindowProc
);
const hexMapNameWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeHexMapNameWindowProc=defineNativeFunction(
  {address:'0x00460295',name:'FUN_00460295',status:'partial',
    evidence:'docs/native-main/pseudocode/00460295.c'},
  hexMapNameWindowProc
);
const hexTurnNameWindowProc:SimpleNativeWindowProc=(
  window,message,wParam,lParam,host
)=>simpleWindowProcedure(window,message,wParam,lParam,host);
export const nativeHexTurnNameWindowProc=defineNativeFunction(
  {address:'0x004602E0',name:'FUN_004602e0',status:'partial',
    evidence:'docs/native-main/pseudocode/004602e0.c'},
  hexTurnNameWindowProc
);

export interface NativeSmallMapWindowProcHost extends NativeWindowProcHost {
  showWindow(window:unknown,visible:boolean):void;
  canHandleSmallMapInput():boolean;
  canAcceptBattleMapInput():boolean;
  mouseMove(window:unknown,lParam:number):void;
  leftButtonDown(window:unknown,lParam:number):void;
  leftButtonUp(window:unknown):void;
  refresh(window:unknown):void;
}

/** Original 0x4603C1 SmallMap window procedure. */
export const nativeSmallMapWindowProc=defineNativeFunction(
  {
    address:'0x004603C1',name:'FUN_004603c1',status:'partial',
    evidence:'docs/native-main/pseudocode/004603c1.c'
  },
  (
    window:unknown,message:number,wParam:unknown,lParam:number,
    host:NativeSmallMapWindowProcHost
  ):number=>{
    if(message<0x11){
      if(message===0x10||message===2){
        host.showWindow(window,false);
        return 0;
      }
    }else if(message<0x201){
      if(message===0x200){
        if(((Number(wParam)>>>0)&1)!==0&&host.canHandleSmallMapInput()){
          host.mouseMove(window,lParam);
        }
      }else if(message===0x111){
        if((Number(wParam)>>>0)===0x9cbd)host.showWindow(window,false);
        return host.defWindowProc(window,message,wParam,lParam);
      }
    }else if(message===0x201){
      if(host.canAcceptBattleMapInput()&&host.canHandleSmallMapInput()){
        host.leftButtonDown(window,lParam);
      }
    }else if(message===0x202){
      host.leftButtonUp(window);
    }else if(message===0x311){
      host.refresh(window);
    }
    return host.dispatch(window,message,wParam,lParam);
  }
);

export interface NativeUnitSelectorWindowProcHost extends NativeWindowProcHost {
  session:unknown|undefined;
  capturedWindow():unknown;
  dragMove(session:unknown,x:number,y:number):void;
  hover(session:unknown,x:number,y:number):number;
  select(session:unknown,index:number):void;
  leftButtonDown(session:unknown|undefined,x:number,y:number):void;
  release(session:unknown,x:number,y:number):void;
  cancel(session:unknown):void;
  currentSelection(session:unknown):number;
  commit(session:unknown,index:number):void;
  hoverLost(session:unknown):void;
  leftButtonUp(session:unknown):void;
}

function packPoint(lParam:number):[number,number]{
  return [lParam&0xffff,Math.trunc(lParam/0x10000)&0xffff];
}

/** Original 0x45F201 ButaiSlct window procedure. */
export const nativeButaiSlctWindowProc=defineNativeFunction(
  {
    address:'0x0045F201',name:'FUN_0045f201',status:'partial',
    evidence:'docs/native-main/pseudocode/0045f201.c'
  },
  (
    window:unknown,message:number,wParam:unknown,lParam:number,
    host:NativeUnitSelectorWindowProcHost
  ):number=>{
    if(message<0x201){
      if(message===0x200){
        const session=host.session;
        if(session!==undefined){
          const [x,y]=packPoint(lParam);
          if(host.capturedWindow()===window){
            host.dragMove(session,x,y);
          }else{
            const index=host.hover(session,x,y)&255;
            host.select(session,index);
          }
        }
      }else if(message===0x111){
        host.defWindowProc(window,message,wParam,lParam);
        return 0;
      }
    }else if(message===0x201){
      const [x,y]=packPoint(lParam);
      host.leftButtonDown(host.session,x,y);
    }else if(message===0x202){
      const session=host.session;
      if(session!==undefined){
        const [x,y]=packPoint(lParam);
        if(host.capturedWindow()===window){
          host.release(session,x,y);
        }else{
          host.cancel(session);
          const index=host.currentSelection(session)&255;
          if(index!==0xff)host.commit(session,index);
        }
      }
    }else if(message===0x205){
      if(host.session!==undefined)host.hoverLost(host.session);
    }else if(message===0x215){
      host.release(host.session!,0xffff,0xffff);
    }
    return host.dispatch(window,message,wParam,lParam);
  }
);

/** Original 0x45F427 GoButaiSlct window procedure. */
export const nativeGoButaiSlctWindowProc=defineNativeFunction(
  {
    address:'0x0045F427',name:'FUN_0045f427',status:'partial',
    evidence:'docs/native-main/pseudocode/0045f427.c'
  },
  (
    window:unknown,message:number,wParam:unknown,lParam:number,
    host:NativeUnitSelectorWindowProcHost
  ):number=>{
    if(message===0x111){
      host.defWindowProc(window,message,wParam,lParam);
      return 0;
    }
    if(message===0x200){
      const session=host.session;
      if(session!==undefined){
        const [x,y]=packPoint(lParam);
        const index=host.hover(session,x,y)&255;
        host.select(session,index);
      }
    }else if(message===0x202){
      const session=host.session;
      if(session!==undefined){
        host.cancel(session);
        const index=host.currentSelection(session)&255;
        if(index!==0xff)host.commit(session,index);
      }
    }else if(message===0x205){
      if(host.session!==undefined)host.hoverLost(host.session);
    }
    return host.dispatch(window,message,wParam,lParam);
  }
);
