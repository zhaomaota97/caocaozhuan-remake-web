import {defineNativeFunction} from '../registry';
import {
  nativeCopyRecordWords1e20,type NativeLeafRecord
} from './recordLeaves';
import {
  nativeUiSetWord1e,nativeUiWord04,nativeUiWord06,nativeUiWord08
} from './recordFields';
import {nativeMapRecordOffset} from './miscNativeFunctions';
import {
  nativeClipProjectionMask42789d,nativeProjectMapPosition4272c5,
  type NativeIsometricPosition,type NativeMapProjectionHost,
  type NativeMapProjectionState
} from './mapProjection';
import {
  nativeSetSurfaceDrawParameters,
  type NativeSurfaceDrawState
} from './windowDrawingState';
import {
  nativeSelectGraphicsSurface,
  type NativeGraphicsSurfaceState
} from './windowSurfaceState';
import {
  nativeBlitSurface,type NativeSurfaceBlitHost,
  type NativeSurfaceBlitState
} from './surfaceBlit';
import type {NativeRosterSelectionState} from './rosterScan';

function short(value:number):number{
  return (value<<16)>>16;
}

export interface NativeBattleActorRecordHost {
  source(offset:number):Uint8Array;
}

/**
 * Original 0x42A2C4 render one projected actor record.
 *
 * The native function copies +0x1E/+0x20 to +0x22/+0x24, writes the current
 * screen position, resolves the 0x30-by-0x40 source through 0x42B010, blits it
 * with the active draw state and then marks the clipped footprint in the
 * 100-by-100 projection table. The 0xFFFF x-coordinate correction is a literal
 * native branch rather than a generic signed-coordinate conversion.
 */
export const nativeRenderBattleActorRecord42a2c4=defineNativeFunction(
  {
    address:'0x0042A2C4',
    name:'FUN_0042a2c4',
    evidence:
      'docs/native-main/pseudocode/0042a2c4.c; Ekd5.exe:0x42A2C4; ' +
      'indexed source and destination surfaces are supplied by the host'
  },
  (
    record:NativeLeafRecord,screenX:number,screenY:number,
    projection:Int16Array,blit:NativeSurfaceBlitState,
    host:NativeBattleActorRecordHost&NativeSurfaceBlitHost
  ):void=>{
    const x=screenX&0xffff;
    const y=(screenY-0x40)&0xffff;
    nativeCopyRecordWords1e20(record);
    nativeUiSetWord1e(record,x,y);
    const drawX=(x&0x8000)!==0?x-0xffff:x;
    const sourceOffset=nativeMapRecordOffset(record);
    nativeBlitSurface(
      blit,drawX,y,0x30,0x40,host.source(sourceOffset),host
    );
    nativeClipProjectionMask42789d(projection,x,y,0x30,0x40);
  }
);

export interface NativeBattleActorDrawHost
  extends NativeMapProjectionHost,NativeSurfaceBlitHost {
  lockSurface(index:number):number;
  record(pointer:number):NativeLeafRecord;
  source(offset:number):Uint8Array;
}

export interface NativeBattleActorDrawStates {
  graphics:NativeGraphicsSurfaceState;
  drawing:NativeSurfaceDrawState;
  blit:NativeSurfaceBlitState;
}

/**
 * Original 0x427A94 draw every record in the 0x49EFC0 order.
 *
 * The caller has already run 0x427E77 and 0x427C37, so this function only
 * preserves the populated order. It selects surface zero, writes draw value 4,
 * projects actor +0x04/+0x06/+0x08 with 0x4272C5, offsets y by 0x28 and renders
 * each 0x30-by-0x40 actor through 0x42A2C4. It restores draw value zero last.
 */
export const nativeDrawBattleActors427a94=defineNativeFunction(
  {
    address:'0x00427A94',
    name:'FUN_00427a94',
    evidence:
      'docs/native-main/pseudocode/00427a94.c; Ekd5.exe:0x427A94; ' +
      'indexed surfaces and resource words are supplied by the host'
  },
  (
    actors:NativeRosterSelectionState,
    states:NativeBattleActorDrawStates,
    projection:Int16Array,
    projectionState:NativeMapProjectionState,
    host:NativeBattleActorDrawHost
  ):void=>{
    nativeSelectGraphicsSurface(
      states.graphics,0,{lockSurface:index=>host.lockSurface(index)}
    );
    states.drawing.currentSurface=states.graphics.current;
    states.blit.currentSurface=states.graphics.current;
    nativeSetSurfaceDrawParameters(states.drawing,4,0,0);

    const count=actors.count&0xffff;
    if(count>actors.records.length){
      throw new RangeError('Native 0x49EFC0 actor pointer list is truncated');
    }
    for(let index=0;index<count;index++){
      const record=host.record(actors.records[index]!);
      const first:NativeIsometricPosition={
        x:nativeUiWord04(record),y:0
      };
      const second:NativeIsometricPosition={
        x:0,y:nativeUiWord06(record)
      };
      nativeProjectMapPosition4272c5(
        first,second,nativeUiWord08(record),
        projectionState,host
      );
      second.y=short(second.y+0x28);
      nativeRenderBattleActorRecord42a2c4(
        record,first.x,second.y,projection,states.blit,host
      );
    }

    nativeSetSurfaceDrawParameters(states.drawing,0,0,0);
  }
);
