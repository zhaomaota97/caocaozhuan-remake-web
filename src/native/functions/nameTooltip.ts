import {defineNativeFunction} from '../registry';
import {
  nativeRuntimeModeIsThree,type NativeByteRecord
} from './accessors';
import {
  nativeBeginPresentationFrame,nativeEndPresentationFrame,
  type NativeFrameNestingState
} from './frameResource';
import {
  nativeWaitForMenuAction,type NativeMenuDrawPacingHost
} from './menuDialog';
import {
  nativeConfigByte10,nativeDialogDword14,nativeDialogDword18,
  nativePresentationSetDword34,type NativeRecord
} from './recordFields';
import {nativeStringLength} from './recordLeaves';
import {
  nativeCaptureAndDrawPanel,nativeDrawIndexedLayer,
  type NativeIndexedLayerHost,type NativeIndexedLayerRecord,
  type NativePanelSnapshotDrawHost,type NativePanelSnapshotState,
  type NativeSurfaceBlitState
} from './surfaceBlit';
import {
  nativeProcessTextStringNested,nativeTextMoveToXY,nativeTextSetBlue,
  nativeTextSetGreen,nativeTextSetRed,type NativeTextNestingHost,
  type NativeTextState,type NativeTextStateHost
} from './textState';
import {
  nativeDrainMouseMessages,nativePaceAnimatedFrames,
  nativeRefreshCursorMode42b81b,nativeRestoreCursorVisibility,
  type NativeAnimatedFrameWaitHost,type NativeCursorQueryHost,
  type NativeCursorVisibilityState,type NativeKeyQueue,
  type NativeMessagePumpMode2Host
} from './windowMessages';
import {
  nativeMouseActionState,type NativeMouseState,
  type NativeMouseTrackingHost
} from './battleWindowProcedures';

export interface NativeNameTooltipState {
  visible:boolean;
  text:string;
  anchorX:number;
  anchorY:number;
}

export interface NativeNameTooltipLayout {
  visible:boolean;
  x:number;
  y:number;
  width:number;
  height:number;
}

export interface NativeNamePutSurfaceRect {
  x:number;
  y:number;
  width:number;
  height:number;
}

export interface NativeNamePutSurfaceHost {
  selectSurface(index:number):void;
  setRenderMode(mode:number):void;
  beginLayer():void;
  moveText(x:number,y:number):void;
  setTextGreen(value:number):void;
  setTextBlue(value:number):void;
  drawFormattedText(text:string):void;
  drawRectangle(
    x:number,y:number,width:number,height:number,
    operation:number,color:number
  ):void;
  endLayer():void;
}

export interface NativeNameTooltipVisibilityHost {
  showWindow(command:number):void;
}

export interface NativeNameTooltipLayoutHost
  extends NativeNamePutSurfaceHost,NativeNameTooltipVisibilityHost,
    NativeMouseTrackingHost {
  updateWindow():void;
  moveWindow(x:number,y:number,width:number,height:number):void;
  surface():NativeNamePutSurfaceRect;
  menuMouseState():NativeMouseState;
}

export interface NativeHoverUnit {
  slot:number;
  name:string;
  anchorX:number;
  anchorY:number;
  /** Upstream 0x427E77 active-list word; 0x429D71 does not re-filter it. */
  status:number;
  type:number;
  renderIndex:number;
}

export interface NativeHoverSelectionState {
  enabled:boolean;
  lastIndex:number;
  slot:number;
  name:string;
  renderIndex:number;
}

/**
 * Original 0x429D71 hovered-unit name and render-index selection.
 *
 * The native render list is searched from its final entry backwards. The
 * previous unit-name and render-index outputs are cleared first. Membership in
 * the active list is owned by the preceding 0x427E77 pass; 0x429D71 itself only
 * rejects type 0x3000 and consumes the signed 16-bit screen rectangle at
 * +0x1E/+0x20. The only native coordinate sentinel is the pair 0xFFFF/0xFFFF.
 * After a rectangle hit, 0x42896A scans the complete active table from index
 * zero and the first matching identity owns DAT_00498078.
 */
export const nativeSelectHoveredTerrain=defineNativeFunction(
  {
    address:'0x00429D71',
    name:'FUN_00429d71',
    evidence:'docs/native-main/pseudocode/00429d71.c'
  },
  (
    units:readonly NativeHoverUnit[],pointerX:number,pointerY:number,
    output:NativeHoverSelectionState
  ):void=>{
    output.slot=0xffff;
    output.name='';
    output.renderIndex=0xffff;
    if(!output.enabled||output.lastIndex===0)return;
    const last=Math.min(output.lastIndex,units.length)-1;
    const pointerX16=(pointerX<<16)>>16;
    const pointerY16=(pointerY<<16)>>16;
    for(let index=last;index>=0;index--){
      const unit=units[index]!;
      if((unit.type&0xf000)===0x3000)continue;
      if(unit.anchorX===0xffff&&unit.anchorY===0xffff)continue;
      const anchorX=(unit.anchorX<<16)>>16;
      const anchorY=(unit.anchorY<<16)>>16;
      if(pointerX16<anchorX||((anchorX+0x30)<<16)>>16<pointerX16)continue;
      if(pointerY16<anchorY||anchorY+0x40<pointerY16)continue;
      const identity=unit.type&0xffff;
      const resolved=units.reduce<NativeHoverUnit|undefined>((match,row)=>{
        if((row.status&0x8000)===0||(row.type&0xffff)!==identity
          ||row.renderIndex===0xffff)return match;
        return match===undefined||row.renderIndex<match.renderIndex?row:match;
      },undefined);
      if(!resolved)return;
      output.slot=resolved.slot;
      output.name=resolved.name;
      output.renderIndex=resolved.renderIndex;
      return;
    }
  }
);

/**
 * Original 0x460B9E NamePut hide wrapper. The native controller stores an
 * inverted visibility flag at +8 and only hides the window when that flag is
 * zero.
 */
export const nativeHideNameTooltip=defineNativeFunction(
  {
    address:'0x00460B9E',
    name:'FUN_00460b9e',
    evidence:'docs/native-main/pseudocode/00460b9e.c'
  },
  (
    state:NativeNameTooltipState,
    host:NativeNameTooltipVisibilityHost
  ):void=>{
    if(!state.visible)return;
    host.showWindow(0);
    state.visible=false;
  }
);

/**
 * Original 0x460C6C clear the complete NamePut backing surface.
 *
 * The native globals `0x486870..0x48687C` are the surface origin and size.
 * They are passed explicitly here so the browser cannot substitute a
 * CSS-styled tooltip rectangle.
 */
export const nativeClearNamePutSurface=defineNativeFunction(
  {
    address:'0x00460C6C',
    name:'FUN_00460c6c',
    evidence:'docs/native-main/pseudocode/00460c6c.c'
  },
  (
    surface:NativeNamePutSurfaceRect,
    host:NativeNamePutSurfaceHost
  ):void=>{
    host.selectSurface(9);
    host.drawRectangle(
      surface.x,surface.y,surface.width,surface.height,0,0x12
    );
    host.selectSurface(0);
  }
);

/**
 * Original 0x460BCB format and paint the NamePut label.
 *
 * Surface selection, render mode 7, layer nesting, text-cell origin `(1,2)`,
 * green/blue writes, text formatting, width calculation and the final
 * operation-1 transfer are retained in native call order. GDI glyph output
 * and the surface transfer remain host sinks.
 */
export const nativePaintNamePutText=defineNativeFunction(
  {
    address:'0x00460BCB',
    name:'FUN_00460bcb',
    evidence:'docs/native-main/pseudocode/00460bcb.c'
  },
  (
    text:string,textBytes:number,
    surface:NativeNamePutSurfaceRect,
    host:NativeNamePutSurfaceHost
  ):number=>{
    host.selectSurface(9);
    host.setRenderMode(7);
    host.beginLayer();
    host.moveText(1,2);
    host.setTextGreen(0x1f);
    host.setTextBlue(0x12);
    host.drawFormattedText(text);
    const width=textBytes*8+0x10;
    host.drawRectangle(
      surface.x,surface.y,width,surface.height,1,0x3a
    );
    host.endLayer();
    host.selectSurface(0);
    return width;
  }
);

/**
 * Original 0x460936 NamePut positioning after 0x429D71 has selected the
 * hovered actor and its formatted name.
 *
 * `textBytes` is `lstrlenA`: each GBK double-byte character contributes two
 * bytes. The native window is always 0x14 high and `textBytes * 8 + 0x10`
 * wide. Placement checks the client rectangle, flips left when the right edge
 * would overlap the viewport, clamps the vertical anchor to 0x48, then moves
 * the child window to `(anchor + (0x20,-0x20))`.
 */
export const nativeNameTooltipLayout=defineNativeFunction(
  {
    address:'0x00460936',
    name:'FUN_00460936',
    evidence:'docs/native-main/pseudocode/00460936.c'
  },
  (
    state:NativeNameTooltipState,
    enabled:boolean,text:string,textBytes:number,
    anchorX:number,anchorY:number,
    viewportWidth:number,viewportHeight:number,
    host:NativeNameTooltipLayoutHost
  ):NativeNameTooltipLayout=>{
    if(
      textBytes===0
      ||!enabled
      ||anchorY<0x28
      ||anchorX<0
      ||viewportWidth<anchorX
      ||viewportHeight<anchorY
    ){
      nativeHideNameTooltip(state,host);
      state.text='';
      return{visible:false,x:0,y:0,width:0,height:0};
    }
    const surface=host.surface();
    nativeClearNamePutSurface(surface,host);
    const width=nativePaintNamePutText(text,textBytes,surface,host);
    if(nativeMouseActionState(host.menuMouseState(),host)===1){
      nativeHideNameTooltip(state,host);
      return{visible:false,x:0,y:0,width:0,height:0};
    }
    if(
      state.visible
      &&state.text===text
      &&Math.abs(state.anchorX-anchorX)<=8
      &&Math.abs(state.anchorY-anchorY)<=8
    ){
      const position=tooltipPosition(
        state.anchorX,state.anchorY,width,viewportWidth
      );
      return{
        visible:true,x:position.x+0x20,y:position.y-0x20,
        width,height:surface.height
      };
    }
    nativeHideNameTooltip(state,host);
    const position=tooltipPosition(anchorX,anchorY,width,viewportWidth);
    host.moveWindow(
      position.x+0x20,position.y-0x20,width,surface.height
    );
    host.showWindow(5);
    state.visible=true;
    state.text=text;
    host.updateWindow();
    return{
      visible:true,x:position.x+0x20,y:position.y-0x20,
      width,height:surface.height
    };
  }
);

function tooltipPosition(
  anchorX:number,anchorY:number,
  width:number,viewportWidth:number
):{x:number;y:number}{
    let x=anchorX;
    let y=anchorY;
    if(viewportWidth-width-0x20<=x)x-=width+0x28;
    if(y-0x20<0x28)y=0x48;
    return{x,y};
}

export interface NativeBattleTextHintHost
  extends Omit<NativeCursorQueryHost,'clientRect'>,NativeAnimatedFrameWaitHost,
    NativeMenuDrawPacingHost,NativePanelSnapshotDrawHost,
    NativeIndexedLayerHost,NativeTextStateHost,NativeTextNestingHost,
    NativeMessagePumpMode2Host {
  keyQueue:NativeKeyQueue;
  mouseFlags:{flags:number};
  cursorVisibility:NativeCursorVisibilityState;
  showCursor(command:number):void;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:number
  ):number;
  viewRecord:NativeRecord;
  configRecord:NativeRecord;
  text:NativeTextState;
  panelState:NativePanelSnapshotState;
  layerRecord:NativeIndexedLayerRecord;
  blit:NativeSurfaceBlitState;
  clientRect(window?:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
}

function panelStateRecord(
  panel:NativePanelSnapshotState,record:NativeIndexedLayerRecord
):void{
  if(record.bytes.length<0x7c)throw new RangeError(
    'Native panel layer record is truncated'
  );
  const view=new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  );
  record.bytes[0x78]=panel.count&0xff;
  for(let index=0;index<panel.count;index++){
    view.setInt32(index*4,panel.x[index]!|0,true);
    view.setInt32(0x18+index*4,panel.y[index]!|0,true);
    view.setInt32(0x30+index*4,panel.width[index]!>>>0,true);
    view.setInt32(0x48+index*4,panel.height[index]!|0,true);
    view.setInt32(0x60+index*4,panel.area[index]!>>>0,true);
  }
}

/**
 * Original 0x42F433 battle text-hint controller.
 *
 * The function derives the three-line panel width from native byte length,
 * selects the runtime-mode anchor, captures and paints the panel, renders the
 * text, waits for the configured animation delay, redraws the final layer and
 * waits for mouse action. All window, surface and glyph operations remain host
 * adapters; branch order and geometry remain native.
 */
export const nativeDrawBattleTextHint42f433=defineNativeFunction(
  {
    address:'0x0042F433',name:'FUN_0042f433',
    evidence:'docs/native-main/pseudocode/0042f433.c'
  },
  (textBytes:Uint8Array,host:NativeBattleTextHintHost):number=>{
    const byteLength=nativeStringLength(textBytes);
    let centerX=0x140;
    let bottomY=0xa0;
    if(nativeRuntimeModeIsThree(host.runtimeMode)){
      centerX=Math.trunc(nativeDialogDword14(host.viewRecord)/2);
      bottomY=Math.trunc(nativeDialogDword18(host.viewRecord)/2)-0x30;
    }
    const halfLength=(byteLength%2===0)
      ?byteLength>>1:(byteLength>>1)+1;
    const remainder=halfLength%3;
    let indent:number;
    let columns:number;
    if(remainder===0){
      indent=0x18;
      columns=Math.max(3,Math.trunc(halfLength/3)+1);
    }else if(remainder===1){
      indent=0x10;
      columns=Math.max(3,Math.trunc(halfLength/3)+1);
    }else{
      indent=0x20;
      columns=Math.max(3,Math.trunc(halfLength/3)+2);
    }
    const panelWidth=columns*0x30;
    const left=(centerX-(panelWidth>>1))>>>0;

    nativeRefreshCursorMode42b81b(0,host);
    nativeDrainMouseMessages(host.keyQueue,host.mouseFlags,host);
    nativeRestoreCursorVisibility(host.cursorVisibility,host);
    host.sendMessage(host.mainWindow,0x202,0,0);
    nativeBeginPresentationFrame(host.frame,host);
    nativeCaptureAndDrawPanel(
      host.panelState,left,bottomY,panelWidth,0x30,0,host
    );
    nativeTextSetRed(host.text,4);
    nativePresentationSetDword34(host.text,0);
    nativeTextSetGreen(host.text,0xac);
    nativeTextSetBlue(host.text,0);
    nativeTextMoveToXY(
      host.text,(left+indent)>>>3,bottomY+0x10
    );
    nativeProcessTextStringNested(host.text,textBytes,host,host);
    nativeEndPresentationFrame(host.frame,host);
    const delay=nativeConfigByte10(host.configRecord);
    nativePaceAnimatedFrames((delay+1)*10,host);
    panelStateRecord(host.panelState,host.layerRecord);
    nativeDrawIndexedLayer(
      host.layerRecord,host.graphics,host.drawing,
      host.blit,host.frame,host
    );
    host.panelState.count=host.layerRecord.bytes[0x78]??0;
    nativeWaitForMenuAction(host);
    return 0;
  }
);
