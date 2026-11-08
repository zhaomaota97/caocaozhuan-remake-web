import {defineNativeFunction} from '../registry';
import {
  nativeCompressWordFlags427f8e,nativeRenderMapOverlay,
  type NativeMapTileRenderHost
} from './bitmapIndexOps';
import {
  nativeScheduleWait,nativeWaitForTimer,type NativeTimer
} from './clock';
import {
  nativeConfigByte08,type NativeRecord
} from './recordFields';
import {
  nativeRefreshBattleMousePosition,type NativeMouseState,
  type NativeMouseTrackingHost
} from './battleWindowProcedures';
import {
  nativeCommitEffectSelection4299bd,
  nativeRefreshEffectSelection429f30,nativePruneEffectMap429c95,
  nativeSelectSceneRecord429733,
  type NativeEffectCommitState,NativeEffectCommitHost,
  type NativeEffectMapState,type NativeEffectSelectionGlobals,
  type NativeEffectSelectionHost,type NativeEffectSequenceHost,
  type NativeEffectTooltipSelectionHost,
  type NativeEffectTooltipSelectionState
} from './effectSelection';
import {
  nativeSelectHoveredTerrain,type NativeHoverSelectionState,
  type NativeHoverUnit
} from './nameTooltip';

export interface NativeEffectSelectionLoopState {
  configRecord:NativeRecord;
  timer:NativeTimer;
  mouseState:NativeMouseState;
  mouseAction:number;
  tooltip:NativeEffectTooltipSelectionState;
  hoveredUnits:readonly NativeHoverUnit[];
  hoverSelection:NativeHoverSelectionState;
  sceneGlobals:NativeEffectSelectionGlobals;
  sceneRecord:NativeRecord;
  effectTable:NativeRecord[];
  effectMapView:{limit:number;basePointer:number;mode:number};
  effectFlags:{value:number};
  effectMap:NativeEffectMapState;
  mapWords:Uint16Array;
  tileIndices:Uint16Array;
  rowStride:number;
  startX:number;
  commit:NativeEffectCommitState;
}

export interface NativeEffectSelectionLoopHost
  extends NativeMouseTrackingHost,NativeEffectTooltipSelectionHost,
    NativeEffectSequenceHost,NativeMapTileRenderHost,
    NativeEffectSelectionHost,NativeEffectCommitHost {
  nowMs():number;
  mouseAction():number;
  /** Browser continuation hook; native hosts omit it and keep looping. */
  stopAfterCommit?():boolean;
}

/**
 * Original 0x429908 live effect-selection loop.
 *
 * Each iteration schedules the native wait from configuration byte +8,
 * clears the selection mode, refreshes cursor/mouse state, resolves the
 * hovered unit, refreshes NamePut, runs 0x4299BD, and leaves immediately when
 * one of bits 1/2/3/5/6 is set. The normal path prunes effects, rebuilds and
 * renders the map overlay, updates scene selection, and waits out the timer.
 */
export const nativeRunEffectSelection429908=defineNativeFunction(
  {
    address:'0x00429908',
    name:'FUN_00429908',
    evidence:
      'docs/native-main/pseudocode/00429908.c; 0x4299BD is called through ' +
      'its isolated host boundary until the selection-state batch is wired'
  },
  (
    state:NativeEffectSelectionLoopState,
    host:NativeEffectSelectionLoopHost
  ):number=>{
    host.call('426ba3');
    do{
      const ticks=nativeConfigByte08(state.configRecord);
      nativeScheduleWait(state.timer,ticks,host.nowMs());
      state.sceneGlobals.mode=0;
      nativeRefreshBattleMousePosition(state.mouseState,host);
      state.mouseAction=host.mouseAction()|0;

      state.tooltip.markerPointer=0;
      state.tooltip.selectedIndex=0xffff;
      // DAT_00498078 is one global consumed by both 0x429F30 and 0x4299BD.
      // Clearing it in the hover selector must clear the commit view too.
      state.commit.selectedIndex=0xffff;
      const cursor=host.cursorPosition();
      state.hoverSelection.enabled=true;
      state.hoverSelection.lastIndex=state.hoveredUnits.length;
      nativeSelectHoveredTerrain(
        state.hoveredUnits,cursor.x,cursor.y,state.hoverSelection
      );
      if(state.hoverSelection.renderIndex!==0xffff){
        const selectedIndex=state.hoverSelection.renderIndex&0xffff;
        state.tooltip.markerPointer=1;
        state.tooltip.selectedIndex=selectedIndex;
        state.commit.selectedIndex=selectedIndex;
      }
      nativeRefreshEffectSelection429f30(state.tooltip,host);

      nativeCommitEffectSelection4299bd(state.commit,host);
      if(
        (state.sceneGlobals.mode&0x6e)!==0
        ||host.stopAfterCommit?.()===true
      )break;

      nativePruneEffectMap429c95(
        state.effectTable,state.effectMapView,
        state.effectFlags,host
      );
      nativeCompressWordFlags427f8e(state.mapWords);
      host.beginPresentationFrame();
      nativeRenderMapOverlay(host);
      host.endPresentationFrame();
      nativeSelectSceneRecord429733(
        0,state.sceneGlobals,state.sceneRecord,host,0
      );
      nativeWaitForTimer(state.timer,host.nowMs,host.pumpOne);
    }while((state.sceneGlobals.mode&0x6e)===0);
    return state.sceneGlobals.mode|0;
  }
);
