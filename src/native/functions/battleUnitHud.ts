import {defineNativeFunction} from '../registry';
import {
  nativeActorClassByte5Empty
} from './ai';
import {
  nativePaintBattleDetailText
} from './animation';
import {
  nativeProjectBattleViewportCoordinate
} from './battleView';
import type {CombatStats} from './combat';
import {nativeOrdinaryStrike} from './combat';
import type {NativeEffectMagnitudeInput} from './effects';
import {nativeEffectMagnitude} from './effects';
import type {ItemCategory} from './equipment';
import type {NativeLeafRecord} from './recordLeaves';
import {
  nativeActorFriendlyByte04,
  nativeEffectFamilyMask,nativeEffectIdEquals22,
  nativeReadFirstDwordActor
} from './miscNativeFunctions';
import {nativeMapTerrainAt} from './movement';
import {
  nativeActorByte2c,nativeActorByte2d,nativeCategory27To2b,
  nativeCategory2cTo2d,nativeCharacterByte11,nativeConfigByte04,
  nativeDialogDword3c,nativeDialogDword40,nativeDialogSetDword50,
  nativeMenuByte15,nativeWindowDword10,nativeWindowDword14,
  type NativeRecord
} from './recordFields';
import {nativeStringLength} from './recordLeaves';
import type {NativeGameRng} from './rng';
import {
  nativePaintActorName,nativePaintDualStatusBars,nativePaintStatusBar,
  type NativeActorNamePaintHost,type NativeStatusBarPaintHost
} from './statusBar';
import {
  nativeAttackChance,type NativeAttackChanceInput,
  type NativeEffectAccuracyInput,type NativeReverseEffectValueInput
} from './strategyScoring';
import {
  nativeEffectAccuracy,nativeReverseEffectValue
} from './strategyScoring';
import {
  nativeBlitBattleLayer,type NativeBattleLayerHost,
  type NativeBattleLayerState,type NativeDitherSurfaceLineState,
  type NativeDitherSurfaceLineHost,
  nativePaintBattlefieldFrame
} from './surfaceBlit';
import type {
  NativeGraphicsSurfaceState,NativeSurfacePixelBounds
} from './windowSurfaceState';
import {
  nativeSetSurfaceDrawParameters,type NativeSurfaceDrawState
} from './windowDrawingState';
import {
  nativeBeginPresentationFrame,nativeEndPresentationFrame,
  type NativeFrameNestingState
} from './frameResource';
import {
  nativeProcessTextString,nativeTextMoveToXY,nativeTextSetBlue,
  nativeTextSetGreen,nativeTextSetRed,
  type NativeTextState,type NativeTextStateHost
} from './textState';
import {
  nativeFormatTextVarargs,type NativeFormatArgument
} from './textFormat';
import {
  nativePresentationSetDword34
} from './recordFields';
import {
  nativeManualItemEligible,nativeItemRestoreAmount
} from './items';
import {
  nativeActorTerrainAdaptation,
  type NativeActorTerrainAdaptationHost
} from './battleActorUtility';
import {
  nativeQueryObjectClass,type NativeCharacterRecordHost
} from './wrapperFunctions';

const NATIVE_CLASS_FORMAT=Uint8Array.of(0x25,0x73);
const NATIVE_LEVEL_FORMAT=Uint8Array.of(0x20,0x4c,0x76,0x25,0x32,0x75);
const NATIVE_EXP_TEXT=Uint8Array.of(0x45,0x78,0x70);
const NATIVE_MAX_TEXT=Uint8Array.of(0x4d,0x41,0x58);
const NATIVE_DECIMAL_FORMAT=Uint8Array.of(0x25,0x33,0x75);
const NATIVE_FRIENDLY_TEXT=Uint8Array.of(0xd3,0xd1,0xbe,0xfc);
const NATIVE_ENEMY_TEXT=Uint8Array.of(0xb5,0xd0,0xbe,0xfc);
const NATIVE_PERCENT_FORMAT=Uint8Array.of(0x25,0x34,0x75,0x25,0x25);

export interface NativeBattleUnitPanelSurfaceState
  extends NativeDitherSurfaceLineState,NativeBattleLayerState {}

export interface NativeBattleUnitPanelSurface {
  state:NativeBattleUnitPanelSurfaceState;
  drawing:NativeSurfaceDrawState;
  graphics:NativeGraphicsSurfaceState;
  bounds:NativeSurfacePixelBounds;
  frame:NativeFrameNestingState;
}

export interface NativeBattleUnitPanelOrdinaryInput {
  attacker:CombatStats;
  defender:CombatStats;
  items:ItemCategory[];
  rng:NativeGameRng;
  accuracy:NativeAttackChanceInput;
}

export interface NativeBattleUnitPanelEffectInput {
  magnitude:NativeEffectMagnitudeInput;
  accuracy:NativeEffectAccuracyInput;
  rng?:NativeGameRng;
}

export interface NativeBattleUnitPanelReverseInput {
  value:NativeReverseEffectValueInput;
  accuracy:NativeEffectAccuracyInput;
}

export interface NativeBattleUnitPanelItemInput {
  restoreValue:number;
  maximumHp:number;
  maximumMp:number;
  eligibilityTarget:{
    statusFlags:number;
    classId:number;
    nativeLevel:number;
  };
}

export interface NativeBattleUnitPanelDependencies {
  map:{
    x:number;
    y:number;
    width:number;
    height:number;
    terrain:ArrayLike<number>;
  };
  ordinary?:NativeBattleUnitPanelOrdinaryInput;
  effect?:NativeBattleUnitPanelEffectInput;
  reverse?:NativeBattleUnitPanelReverseInput;
  item?:NativeBattleUnitPanelItemInput;
}

export interface NativeBattleUnitPanelHost
  extends NativeCharacterRecordHost,NativeActorNamePaintHost,
    NativeStatusBarPaintHost,NativeActorTerrainAdaptationHost,
    NativeDitherSurfaceLineHost,NativeBattleLayerHost,NativeTextStateHost {
  weatherRecord(index:number):NativeRecord;
  effectRecord(index:number):NativeRecord;
  effectName(type:number):Uint8Array;
  weatherName(type:number):Uint8Array;
  className(classId:number):Uint8Array;
  terrainName(terrain:number):Uint8Array;
  objectRecord(objectId:number):NativeRecord;
  resource(offset:number):Uint8Array;
  beginLayer():void;
  endLayer():void;
  palette:ArrayLike<number>;
  lookup:ArrayLike<number>;
}

function emitNativeText(
  text:NativeTextState,format:Uint8Array,
  args:readonly NativeFormatArgument[],host:NativeTextStateHost
):void{
  nativeProcessTextString(
    text,nativeFormatTextVarargs(format,args),host
  );
}

/**
 * Original 0x4404BD battle-unit information row.
 *
 * The function projects the four-by-two-cell battlefield frame, paints the
 * selected unit and class header, chooses the operation-specific HP/MP gauge
 * pair, blits the 24x24 command icons, and then paints either the native
 * terrain/adaptation footer or the 0x440E89 result text.
 */
export const nativePaintBattleUnitInformation=defineNativeFunction(
  {
    address:'0x004404BD',
    name:'FUN_004404bd',
    evidence:'docs/native-main/pseudocode/004404bd.c'
  },
  (
    actor:NativeRecord,mode:number,targetSlot:number,effectId:number,
    view:NativeRecord,text:NativeTextState,
    surface:NativeBattleUnitPanelSurface,
    dependencies:NativeBattleUnitPanelDependencies,
    host:NativeBattleUnitPanelHost
  ):void=>{
    const kind=mode&0xff;
    const slot=targetSlot&0xff;
    const target=effectId&0xff;
    const coordinate=nativeProjectBattleViewportCoordinate(
      actor.bytes[6]!|(actor.bytes[7]!<<8),
      4,2,slot,view,host
    );
    const projectedX=coordinate&0xff;
    const projectedY=(coordinate>>>8)&0xff;
    const character=host.characterRecord(nativeReadFirstDwordActor(actor));
    nativeBeginPresentationFrame(surface.frame,{
      beginLayer:host.beginLayer,endLayer:host.endLayer
    });
    nativePaintBattlefieldFrame(
      view,projectedX,projectedY,4,2,
      surface.state,surface.drawing,surface.graphics,
      surface.bounds,surface.frame,host
    );
    nativeSetSurfaceDrawParameters(surface.drawing,0,0x12,0x1f);
    const rawX=(nativeDialogDword3c(view)|0)+projectedX*0x30;
    const textColumn=(Math.trunc(rawX/8)+1)&0xffffffff;
    let y=(nativeDialogDword40(view)|0)+projectedY*0x30+4;
    const gaugeX=textColumn*8+0x28;
    nativeTextMoveToXY(text,textColumn,y);
    nativePaintActorName(actor,1,text,host);
    nativeTextSetRed(text,4);
    nativePresentationSetDword34(text,0);
    nativeTextSetGreen(text,0x12);
    nativeTextSetBlue(text,0);
    nativeTextMoveToXY(text,textColumn+9,y);
    const classId=nativeQueryObjectClass(actor,host);
    emitNativeText(text,NATIVE_CLASS_FORMAT,[host.className(classId)],host);
    emitNativeText(
      text,NATIVE_LEVEL_FORMAT,[nativeActorByte2c(character)>>>0],host
    );

    let hp=nativeWindowDword10(actor)>>>0;
    let mp=nativeWindowDword14(actor)>>>0;
    let amount=0,accuracy=0;
    if(kind===0){
      y+=0x14;
      nativePaintStatusBar(0,gaugeX,y,character,hp,text,host);
    }else if(kind===1){
      const data=dependencies.ordinary;
      if(!data)throw new RangeError('Native ordinary-attack panel input is missing');
      amount=nativeOrdinaryStrike(
        // 0x4404BD calls 0x43BC4B with param_2 = 0. That branch presents the
        // deterministic base amount and deliberately skips both the hit roll
        // and the seven-value damage roll.
        data.attacker,data.defender,data.items,data.rng,false,0
      );
      accuracy=nativeAttackChance(data.accuracy);
      y+=0x14;
      nativePaintDualStatusBars(
        0,gaugeX,y,character,hp,(hp-amount)>>>0,1,text,host
      );
    }else if(kind===2){
      if(nativeEffectFamilyMask(target)){
        const data=dependencies.effect;
        if(!data)throw new RangeError('Native effect panel input is missing');
        amount=nativeEffectMagnitude(
          {...data.magnitude,effectId:target}
        )>>>0;
        y+=0x14;
        nativePaintDualStatusBars(
          0,gaugeX,y,character,hp,(hp-amount)>>>0,2,text,host
        );
      }else{
        y+=0x14;
        nativePaintStatusBar(0,gaugeX,y,character,hp,text,host);
      }
      const data=dependencies.effect;
      if(!data)throw new RangeError('Native effect accuracy input is missing');
      accuracy=nativeEffectAccuracy(data.accuracy);
    }else if(kind===3){
      if(nativeCategory27To2b(target)){
        const data=dependencies.reverse;
        if(!data)throw new RangeError('Native reverse-effect input is missing');
        amount=nativeReverseEffectValue({
          ...data.value,effectId:target,targetSlot:slot
        })>>>0;
        y+=0x14;
        nativePaintDualStatusBars(
          0,gaugeX,y,character,hp,(hp+amount)>>>0,3,text,host
        );
      }else{
        y+=0x14;
        nativePaintStatusBar(0,gaugeX,y,character,hp,text,host);
      }
      const data=dependencies.reverse;
      if(!data)throw new RangeError('Native reverse-effect accuracy input is missing');
      accuracy=nativeEffectAccuracy(data.accuracy);
    }else if(kind===4){
      const data=dependencies.item;
      if(!data)throw new RangeError('Native item panel input is missing');
      const type=nativeCharacterByte11(host.weatherRecord(target));
      if(type===0x3f){
        amount=nativeItemRestoreAmount(
          type,data.restoreValue,hp,data.maximumHp
        );
        y+=0x14;
        nativePaintDualStatusBars(
          0,gaugeX,y,character,hp,(hp+amount)>>>0,4,text,host
        );
      }else{
        amount=nativeMenuByte15(host.weatherRecord(target));
        y+=0x14;
        nativePaintStatusBar(0,gaugeX,y,character,hp,text,host);
      }
      accuracy=nativeManualItemEligible(
        type,data.eligibilityTarget,true
      )?100:0;
    }

    nativeBlitBattleLayer(
      surface.state,textColumn*8+8,y,0x18,0x18,
      host.resource(0x180),4,host
    );
    if(kind===0||kind===1){
      y+=0x18;
      nativePaintStatusBar(1,gaugeX,y,character,mp,text,host);
    }else if(kind===2){
      if(nativeEffectIdEquals22(target)){
        const data=dependencies.effect;
        if(!data)throw new RangeError('Native effect panel input is missing');
        amount=nativeEffectMagnitude(
          {...data.magnitude,effectId:target}
        )>>>0;
        y+=0x18;
        nativePaintDualStatusBars(
          1,gaugeX,y,character,mp,(mp-amount)>>>0,2,text,host
        );
      }else{
        y+=0x18;
        nativePaintStatusBar(1,gaugeX,y,character,mp,text,host);
      }
    }else if(kind===3){
      if(nativeCategory2cTo2d(target)){
        const data=dependencies.reverse;
        if(!data)throw new RangeError('Native reverse-effect input is missing');
        amount=nativeReverseEffectValue({
          ...data.value,effectId:target,targetSlot:slot
        })>>>0;
        y+=0x18;
        nativePaintDualStatusBars(
          1,gaugeX,y,character,mp,(mp+amount)>>>0,3,text,host
        );
      }else{
        y+=0x18;
        nativePaintStatusBar(1,gaugeX,y,character,mp,text,host);
      }
    }else if(kind===4){
      const data=dependencies.item;
      if(!data)throw new RangeError('Native item panel input is missing');
      const type=nativeCharacterByte11(host.weatherRecord(target));
      if(type===0x40){
        amount=nativeItemRestoreAmount(
          type,data.restoreValue,mp,data.maximumMp
        );
        y+=0x18;
        nativePaintDualStatusBars(
          1,gaugeX,y,character,mp,(mp+amount)>>>0,4,text,host
        );
      }else{
        y+=0x18;
        nativePaintStatusBar(1,gaugeX,y,character,mp,text,host);
      }
    }

    nativeBlitBattleLayer(
      surface.state,textColumn*8+8,y,0x18,0x18,
      host.resource(0x3c0),4,host
    );
    nativePresentationSetDword34(text,0);
    y+=0x1b;
    nativeTextMoveToXY(text,textColumn,y);
    if(kind===0){
      const terrain=nativeMapTerrainAt(
        actor.bytes[6]!|0,actor.bytes[7]!|0,
        dependencies.map.width,dependencies.map.height,
        dependencies.map.terrain
      );
      nativeTextMoveToXY(text,textColumn+1,y);
      if(nativeActorClassByte5Empty(actor)){
        nativeTextSetGreen(text,0x12);
        emitNativeText(text,NATIVE_EXP_TEXT,[],host);
        nativeTextMoveToXY(text,textColumn+6,y);
        const experience=nativeActorByte2d(character);
        emitNativeText(
          text,experience===0xff?NATIVE_MAX_TEXT:NATIVE_DECIMAL_FORMAT,
          experience===0xff?[]:[experience>>>0],host
        );
      }else if(nativeActorFriendlyByte04(actor)){
        nativeTextSetGreen(text,0x24);
        emitNativeText(text,NATIVE_FRIENDLY_TEXT,[],host);
      }else{
        nativeTextSetGreen(text,0x35);
        emitNativeText(text,NATIVE_ENEMY_TEXT,[],host);
      }
      // 0x4404BD calls MoveToXY with the raw iVar5+0xC. textColumn is the
      // already-incremented uVar9=iVar5+1 value used by the header, so the
      // equivalent relative cell is 0xB, not 0xC.
      nativeTextMoveToXY(text,textColumn+0xb,y);
      nativeTextSetGreen(text,0x53);
      emitNativeText(text,NATIVE_CLASS_FORMAT,[host.terrainName(terrain)],host);
      nativeTextSetGreen(text,0x12);
      const adaptation=nativeActorTerrainAdaptation(
        actor,dependencies.map,host
      );
      emitNativeText(text,NATIVE_PERCENT_FORMAT,[(adaptation*10)>>>0],host);
    }else{
      nativePaintBattleDetailText(
        textColumn,y,amount,accuracy,kind,target,text,{
          effectRecord:(id)=>host.effectRecord(id),
          weatherRecord:(id)=>host.weatherRecord(id),
          effectName:(type)=>host.effectName(type),
          weatherName:(type)=>host.weatherName(type),
          // 0x440E89 already passed through 0x40FAA0. Re-entering the
          // formatter here consumes a trailing literal '%' on a second pass.
          drawText:(value,_args,state)=>nativeProcessTextString(state,value,host)
        }
      );
    }
    nativePresentationSetDword34(text,0);
    nativeDialogSetDword50(view,1);
    nativeEndPresentationFrame(surface.frame,{
      beginLayer:host.beginLayer,endLayer:host.endLayer
    });
  }
);

/** Original 0x44049E default/clear battle-unit information row wrapper. */
export const nativePaintDefaultBattleUnitInformation=defineNativeFunction(
  {
    address:'0x0044049E',name:'FUN_0044049e',
    evidence:'docs/native-main/pseudocode/0044049e.c'
  },
  (
    actor:NativeRecord,view:NativeRecord,text:NativeTextState,
    surface:NativeBattleUnitPanelSurface,
    dependencies:NativeBattleUnitPanelDependencies,
    host:NativeBattleUnitPanelHost
  ):void=>nativePaintBattleUnitInformation(
    actor,0,0xff,0xff,view,text,surface,dependencies,host
  )
);
