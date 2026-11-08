import cursorManifest from '../../data/mappings/native-cursor-manifest.json';
import {
  nativeApplyCursorMode,
  nativeSetCursorMode,
  type NativeCursorModeState
} from '../native/functions/windowMessages';

export interface NativeCursorModeDefinition {
  mode:number;
  resourceId:number;
  resourceHex:string;
  asset?:string;
  systemCursor?:string;
  source:'application'|'system';
}

export const NATIVE_CURSOR_MODES=
  cursorManifest.modes as NativeCursorModeDefinition[];

export function nativeCursorCssValue(
  mode:number,
  origin='/assets/native-cursors/'
):string{
  const normalized=mode<0x18?mode|0:0x0c;
  if(normalized<0)return 'default';
  const definition=NATIVE_CURSOR_MODES.find(
    candidate=>candidate.mode===normalized
  );
  if(!definition||definition.mode>=0x18){
    return 'default';
  }
  if(definition.asset){
    return `url("${origin}${definition.asset}") 0 0, auto`;
  }
  switch(definition.systemCursor){
    case 'text':return 'text';
    case 'wait':return 'wait';
    case 'crosshair':return 'crosshair';
    case 'up-arrow':return 'n-resize';
    case 'nwse-resize':return 'nwse-resize';
    case 'nesw-resize':return 'nesw-resize';
    case 'ew-resize':return 'ew-resize';
    case 'ns-resize':return 'ns-resize';
    case 'move':return 'move';
    case 'not-allowed':return 'not-allowed';
    case 'progress':return 'progress';
    default:return 'default';
  }
}

/**
 * Browser sink for the native cursor table. `0x4262A2` owns the clamped mode
 * and target-window writes, while `0x4262E3` gates the visible cursor update
 * on `GetActiveWindow() == state.window`.
 */
export class NativeCursorHost {
  private readonly state:NativeCursorModeState={
    window:undefined,
    mode:0x0c
  };
  private readonly cursorImages:HTMLImageElement[]=[];

  constructor(
    private readonly root:HTMLElement,
    private readonly mainWindow:unknown
  ){
    for(const definition of NATIVE_CURSOR_MODES){
      if(!definition.asset)continue;
      const image=new Image();
      image.src=`/assets/native-cursors/${definition.asset}`;
      this.cursorImages.push(image);
    }
  }

  setMode(mode:number):void{
    nativeSetCursorMode(this.state,this.mainWindow,mode);
    this.apply();
  }

  apply():void{
    nativeApplyCursorMode(this.state,{
      activeWindow:()=>document.hasFocus()?this.mainWindow:null,
      setCursor:(index:number)=>{
        const value=nativeCursorCssValue(index);
        this.root.style.setProperty('--native-cursor',value);
        this.root.dataset.nativeCursor=index<0x0c?'custom':'system';
      }
    });
  }

  reset():void{
    this.setMode(0x0c);
  }

  snapshot():{window:unknown;mode:number}{
    return {...this.state};
  }
}
