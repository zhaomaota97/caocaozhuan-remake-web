import {defineNativeFunction} from '../registry';

/** Native scene origin installed by 0x4297CA and consumed by 0x4272C5. */
export const NATIVE_EFFECT_MAP_ORIGIN_X=0x3c;
export const NATIVE_EFFECT_MAP_ORIGIN_Y=0x19;
import {
  nativeReadRuntimeEffectRecord,nativeResolveEffectIndex
} from './effectDispatch';
import {
  nativeValidateEffectPosition42830a,
  type NativeEffectSpawnHost
} from './effectSpawn';
import {
  nativeResourceViewPointer,
  type NativeResourceView,type NativeResourceViewDependencies
} from './frameResource';
import {
  nativeFillBytes,nativeFillWords
} from './recordLeaves';
import {
  nativeBuildProjectionTable427b5c
} from './mapProjection';
import {
  nativeHideNameTooltip,nativeNameTooltipLayout,
  type NativeNameTooltipLayoutHost,type NativeNameTooltipState,
  type NativeNameTooltipVisibilityHost
} from './nameTooltip';
import {
  nativeQueryCommonWord02,nativeRosterRecordPointer
} from './miscNativeFunctions';
import {nativeMessageTail} from './nativeMessages';
import {
  nativeCharacterWord28,nativeCharacterWord30,
  nativeCharacterByte07,
  nativeUiSetWord2e,nativeUiSetWord30,nativeUiSetWord3c,
  nativeUiWord04,nativeUiWord06,nativeUiWord08,nativeUiWord0a,
  nativeUiWord0c,nativeUiWord0e,nativeUiWord2c,nativeUiWord2e,
  nativeUiWord3a,nativeUiWord3c,
  type NativeRecord
} from './recordFields';
import {
  nativeSceneByte01
} from './recordFields';
import {
  nativeClassifyDirection42855f
} from './rosterScan';
import {
  nativeFillMapIndices4276f3
} from './rosterScan';
import {
  nativeReleaseFlagBit42852f
} from './bitmapIndexOps';
import {
  nativeRebuildMapOverlay,type NativeMapOverlayWordHost
} from './bitmapIndexOps';
import {
  nativeAdvanceInputClass427f2e,nativeMapInputClass427f04
} from './bitmapIndexOps';
import {
  nativeScenePmapArchiveIndex48b8d0,
  nativeScenePmapSelector48b8d0
} from './scenePmapSelection';

export interface NativeEffectSelectionHost {
  call(address:string,...args:unknown[]):number;
}

export interface NativeEffectSelectionGlobals {
  /** DAT_0049EFA8. */
  suppressionFlag:number;
  /** DAT_004ABF9C. */
  mode:number;
}

/**
 * Original 0x429733 scene-record selection gates. A zero suppression flag and
 * mode other than two allow selector zero or one to dispatch its native
 * entry point; every other case returns zero without side effects.
 */
export const nativeSelectSceneRecord429733=defineNativeFunction(
  {
    address:'0x00429733',
    name:'FUN_00429733',
    evidence:
      'docs/native-main/pseudocode/00429733.c; 0x4182A4/4181DD remain ' +
      'explicit host calls'
  },
  (
    selector:number,globals:NativeEffectSelectionGlobals,
    sceneRecord:NativeRecord,host:NativeEffectSelectionHost,
    identity=0
  ):0=>{
    if(globals.suppressionFlag===0&&globals.mode!==2){
      if((selector&0xffff)===0){
        host.call('4182a4',sceneRecord);
      }else if((selector&0xffff)===1){
        host.call('4181dd',sceneRecord,identity&0xffff);
      }
    }
    return 0;
  }
);

/**
 * Original 0x4290FB effect-class predicate. Keys outside the live 128-entry
 * effect table return 0xFFFF; class word +0x30 equal to four returns zero and
 * every other class returns one.
 */
export const nativeTestEffectClass4290fb=defineNativeFunction(
  {
    address:'0x004290FB',
    name:'FUN_004290fb',
    evidence:'docs/native-main/pseudocode/004290fb.c'
  },
  (table:readonly NativeRecord[],key:number):0|1|0xffff=>{
    const index=nativeResolveEffectIndex(table,key);
    if(index>=0x80)return 0xffff;
    const record=table[index];
    if(!record)throw new RangeError(`Missing native effect-table entry ${index}`);
    return nativeCharacterWord30(record)===4?0:1;
  }
);

export interface NativeEffectMapState {
  /** DAT_0049F1C0, an 8000-byte effect-record work area. */
  effectRecords:Uint8Array;
  /** DAT_00498050 and DAT_00498054. */
  field50:number;
  field54:number;
  /** DAT_0049CEF0. */
  fieldCef0:number;
  /** DAT_0049CEB0. */
  fieldCeb0:number;
  /** DAT_0049CEB2. */
  fieldCeb2:number;
  /** DAT_0049CEB8. */
  fieldCeb8:number;
  /** DAT_0049CEB6. */
  fieldCeb6:number;
  /** DAT_0049CEB4. */
  fieldCeb4:number;
  /** DAT_0049CEA0. */
  basePointer:number;
  /** DAT_0049CEA4. */
  endPointer:number;
  /** DAT_0049CEA8 and DAT_0049CEAC. */
  cursorPointer:number;
  secondaryCursorPointer:number;
  /** DAT_0049CEBA. */
  fieldCeba:number;
  /** The 20000-word map beginning at DAT_0049CEA0. */
  mapWords:Uint16Array;
}

export interface NativeEffectMapHost
  extends NativeResourceViewDependencies {
  memoryAt(pointer:number,size:number):Uint8Array;
}

/**
 * Original 0x4297CA effect-map initialization. It clears the 8000-byte
 * effect work area and a 20000-word map, resets three counters, and installs
 * the native pointer and dimension constants.
 */
export const nativeInitializeEffectMap4297ca=defineNativeFunction(
  {
    address:'0x004297CA',
    name:'FUN_004297ca',
    evidence:'docs/native-main/pseudocode/004297ca.c'
  },
  (
    state:NativeEffectMapState,view:NativeResourceView,
    host:NativeEffectMapHost
  ):void=>{
    nativeFillBytes(state.effectRecords,8000,0);
    state.field54=0;
    state.field50=0;
    state.fieldCef0=0;
    const pointer=nativeResourceViewPointer(view,0x9c50,0,4);
    const memory=host.memoryAt(pointer,0x9c50);
    const words=new Uint16Array(
      memory.buffer,memory.byteOffset,Math.floor(memory.byteLength/2)
    );
    if(words.length<20000){
      throw new RangeError('Native 0x4297CA map allocation is truncated');
    }
    nativeFillWords(words,20000,0);
    state.fieldCeb0=200;
    state.fieldCeb2=0x78;
    state.fieldCeb8=0x32;
    state.fieldCeb6=NATIVE_EFFECT_MAP_ORIGIN_Y;
    state.fieldCeb4=NATIVE_EFFECT_MAP_ORIGIN_X;
    state.basePointer=pointer;
    state.endPointer=(pointer+0x13c4*2)>>>0;
    state.fieldCeba=1;
    state.cursorPointer=state.endPointer;
    state.secondaryCursorPointer=state.endPointer;
    state.mapWords=words;
  }
);

/**
 * Original 0x429D44 remove one live effect-map record by releasing its
 * native flag bit and resetting the +0x3C owner field to 0xFFFF.
 */
export const nativeReleaseEffectMapRecord429d44=defineNativeFunction(
  {
    address:'0x00429D44',
    name:'FUN_00429d44',
    evidence:'docs/native-main/pseudocode/00429d44.c'
  },
  (record:NativeRecord,flags:{value:number}):void=>{
    nativeUiSetWord30(record,4);
    const bit=nativeUiWord3c(record);
    nativeReleaseFlagBit42852f(flags,bit);
    nativeUiSetWord3c(record,0xffff);
  }
);

/**
 * Original 0x429AF7 same-cell check. Equal effect coordinates return the
 * first record's current direction; otherwise the native four-coordinate
 * direction classifier result is returned in AX. Disassembly confirms that
 * callers consume this undeclared return value.
 */
export const nativeCompareEffectCells429af7=defineNativeFunction(
  {
    address:'0x00429AF7',
    name:'FUN_00429af7',
    evidence:'docs/native-main/pseudocode/00429af7.c'
  },
  (first:NativeRecord,second:NativeRecord):number=>{
    const firstX=nativeUiWord04(first);
    const firstY=nativeUiWord06(first);
    const secondX=nativeUiWord04(second);
    const secondY=nativeUiWord06(second);
    if(firstX===secondX&&firstY===secondY){
      return nativeUiWord2e(first);
    }
    return nativeClassifyDirection42855f(
      firstX,firstY,secondX,secondY
    )&0xffff;
  }
);

function readU16(record:NativeRecord,offset:number):number{
  if(offset+2>record.bytes.length){
    throw new RangeError('Native effect record is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint16(offset,true);
}

function writeU16(
  record:NativeRecord,offset:number,value:number
):void{
  if(offset+2>record.bytes.length){
    throw new RangeError('Native effect record is truncated');
  }
  new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).setUint16(offset,value&0xffff,true);
}

/**
 * Original 0x42A4F5 directional effect-step lookup. The byte table pointer at
 * record +0x34 starts with its entry count; indices are one-based. A
 * successful 0x42830A validation commits the adjusted coordinates and the
 * selected direction to +0x2E.
 */
export const nativeStepEffectRecord42a4f5=defineNativeFunction(
  {
    address:'0x0042A4F5',
    name:'FUN_0042a4f5',
    evidence:
      'docs/native-main/pseudocode/0042a4f5.c; 0x42830A map queries remain ' +
      'explicit host adapters'
  },
  (
    record:NativeRecord,direction:number,
    host:{memoryAt(pointer:number,size:number):Uint8Array}&NativeEffectSpawnHost
  ):boolean=>{
    let index=(readU16(record,0x1a)+1)&0xffff;
    const pointer=new DataView(
      record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
    ).getUint32(0x34,true);
    // Native dereferences the complete 9-byte resource definition after the
    // leading count byte. A two-byte host window made every table[index>=2]
    // lookup read zero even though the index itself advanced correctly.
    const table=host.memoryAt(pointer,0x100);
    if((table[0]??0)<=index)index=0;
    writeU16(record,0x1a,index);
    writeU16(record,0x2a,table[1+index]??0);

    const position={
      x:readU16(record,4),
      y:readU16(record,6)
    };
    const deltaX=(readU16(record,0x0a)<<16)>>16;
    const deltaY=(readU16(record,0x0c)<<16)>>16;
    const selected=direction&0xffff;
    const result=nativeValidateEffectPosition42830a(
      position,deltaX,deltaY,selected,host
    );
    const success=(result&0xffff)!==0xffff;
    if(success){
      writeU16(record,4,position.x);
      writeU16(record,6,position.y);
      nativeUiSetWord2e(record,selected);
    }
    return success;
  }
);

export interface NativeEffectSequenceHost
  extends NativeEffectMapHost,NativeEffectSpawnHost {}

/**
 * Original 0x42A361 effect-frame sequence decoder.
 *
 * The current frame at +0x02 advances until it reaches the total at +0x00.
 * At the end of a sequence, +0x02 resets and the byte stream selected by the
 * resource offset at +0x3E is consumed. Command nibble zero performs the
 * 0x42A4F5 directional step; command nibble one writes direction to +0x2E.
 * The terminator byte 0xEF returns 0xFFFF. A second non-terminator byte ends
 * the call with zero, matching the original `bVar1` branch.
 */
export const nativeAdvanceEffectSequence42a361=defineNativeFunction(
  {
    address:'0x0042A361',
    name:'FUN_0042a361',
    evidence:
      'docs/native-main/pseudocode/0042a361.c; indexed resource storage and ' +
      'map occupancy remain explicit host adapters'
  },
  (
    record:NativeRecord,view:NativeResourceView,
    host:NativeEffectSequenceHost
  ):number=>{
    const current=readU16(record,2);
    const total=readU16(record,0);
    if(current<total){
      writeU16(record,2,current+1);
      return 0;
    }
    writeU16(record,2,0);
    if(readU16(record,0x3c)===0xffff)return 0xffff;

    const baseOffset=readU16(record,0x3e);
    const pointer=nativeResourceViewPointer(
      view,baseOffset,0,4
    );
    const remaining=Math.max(
      0,((view.limit>>>0)-(baseOffset>>>0))>>>0
    );
    let input=host.memoryAt(pointer,remaining);
    let consumedOne=false;
    while(true){
      const output={value:0};
      const value=nativeMapInputClass427f04(input,output);
      if((value&0xff)===0xef)return 0xffff;
      if(consumedOne)return 0;
      consumedOne=true;
      const command=value&0xf;
      if((value&0xf0)===0){
        nativeStepEffectRecord42a4f5(record,command,host);
      }else if((value&0xf0)===0x10){
        nativeUiSetWord2e(record,command);
      }
      input=nativeAdvanceInputClass427f2e(input);
      writeU16(
        record,0x3e,(readU16(record,0x3e)+output.value)&0xffff
      );
    }
  }
);

/**
 * Original 0x429C95 remove expired effect-map records. Only live records
 * (`word +0x28` bit 0x8000) participate. Class-two records remain until
 * 0x42A361 returns 0xFFFF; every other live class is removed immediately.
 */
export const nativePruneEffectMap429c95=defineNativeFunction(
  {
    address:'0x00429C95',
    name:'FUN_00429c95',
    evidence:
      'docs/native-main/pseudocode/00429c95.c; called record/map adapters ' +
      'remain explicit at their native boundaries'
  },
  (
    table:readonly NativeRecord[],view:NativeResourceView,
    flags:{value:number},host:NativeEffectSequenceHost
  ):void=>{
    for(let index=0;index<0x80;index++){
      const record=table[index];
      if(!record)throw new RangeError(`Missing native effect-table entry ${index}`);
      if((nativeCharacterWord28(record)&0x8000)===0)continue;
      if(nativeCharacterWord30(record)===2){
        const result=nativeAdvanceEffectSequence42a361(
          record,view,host
        );
        if((result&0xffff)===0xffff){
          nativeReleaseEffectMapRecord429d44(record,flags);
        }
      }else{
        nativeReleaseEffectMapRecord429d44(record,flags);
      }
    }
  }
);

export interface NativeEffectTooltipSelectionHost
  extends NativeNameTooltipLayoutHost {
  beginPresentationFrame():void;
  endPresentationFrame():void;
  setCursorMode(mode:number):void;
  tooltipText(selection:number):string;
  tooltipTextBytes(selection:number):number;
  tooltipAnchor(selection:number):{x:number;y:number};
  viewport():{width:number;height:number};
}

/**
 * Original 0x429F30 live effect selection and NamePut refresh. The disabled
 * selection hides the tooltip and returns the cursor to mode zero. A live
 * selection opens presentation, repositions or hides the hovered NamePut,
 * and derives the cursor mode from whether the selected slot changed.
 */
export const nativeRefreshEffectSelection429f30=defineNativeFunction(
  {
    address:'0x00429F30',
    name:'FUN_00429f30',
    evidence:
      'docs/native-main/pseudocode/00429f30.c; marker storage and NamePut ' +
      'layout inputs remain explicit host adapters'
  },
  (
    state:NativeEffectTooltipSelectionState,
    host:NativeEffectTooltipSelectionHost
  ):void=>{
    if(state.selectedIndex===0xffff){
      nativeHideNameTooltip(state.tooltip,host);
      host.setCursorMode(0);
      return;
    }
    host.beginPresentationFrame();
    if(state.markerPointer===0){
      nativeHideNameTooltip(state.tooltip,host);
    }else{
      const selection=state.selectedIndex&0x7fff;
      const anchor=host.tooltipAnchor(selection);
      const viewport=host.viewport();
      nativeNameTooltipLayout(
        state.tooltip,nativeQueryCommonWord02(state.commonRecord)!==0,
        host.tooltipText(selection),host.tooltipTextBytes(selection),
        anchor.x,anchor.y,viewport.width,viewport.height,host
      );
    }
    let mode=0;
    if(
      state.selectedIndex!==state.previousIndex
      &&nativeQueryCommonWord02(state.commonRecord)!==0
    )mode=1;
    host.setCursorMode(mode);
    host.endPresentationFrame();
  }
);

export interface NativeEffectTooltipSelectionState {
  /** DAT_00498078. */
  selectedIndex:number;
  /** DAT_0049CEE4. */
  previousIndex:number;
  /** DAT_004A1108. */
  markerPointer:number;
  /** DAT_004B6028 common record, read through 0x42C88D. */
  commonRecord:NativeRecord;
  tooltip:NativeNameTooltipState;
}

export interface NativeEffectSelectionResetHost {
  loadCursor(instance:unknown,resource:number):unknown;
  setCursor(cursor:unknown):unknown;
  call(address:string,...args:unknown[]):number;
}

export interface NativeEffectSelectionResetState
  extends NativeEffectTooltipSelectionState {
  /** DAT_00498070. */
  flags:{value:number};
  /** DAT_0049CEE0. */
  errorState:number;
  effectMap:NativeEffectMapState;
  effectMapView:NativeResourceView;
  effectMapHost:NativeEffectMapHost;
  projectionTable:Int16Array;
  presentationGlobals:{first:number;second:number;third:number};
}

/**
 * Original 0x429FF6 effect-selection reset transaction. The system arrow
 * cursor is captured first and restored after 0x42857 and 0x42A054 finish.
 * The reset fields, effect map, projection table and presentation globals are
 * updated in the original native order.
 */
export const nativeResetEffectSelection429ff6=defineNativeFunction(
  {
    address:'0x00429FF6',
    name:'FUN_00429ff6',
    evidence:
      'docs/native-main/pseudocode/00429ff6.c; 0x42857/42A054 remain ' +
      'explicit host calls until their resource/object batches are wired'
  },
  (
    state:NativeEffectSelectionResetState,
    host:NativeEffectSelectionResetHost
  ):void=>{
    const systemCursor=host.loadCursor(null,0x7f02);
    const previousCursor=host.setCursor(systemCursor);
    state.flags.value=0;
    state.previousIndex=0xffff;
    state.errorState=0xff;
    nativeInitializeEffectMap4297ca(
      state.effectMap,state.effectMapView,state.effectMapHost
    );
    nativeBuildProjectionTable427b5c(state.projectionTable);
    host.call('428857');
    state.presentationGlobals.first=0;
    state.presentationGlobals.second=0;
    state.presentationGlobals.third=0;
    host.call('42a054');
    host.setCursor(previousCursor);
  }
);

export interface NativeEffectSelectionWrapperHost {
  runtimeMode():number;
  mode():number;
  resetEffectSelection():void;
  runEffectSelection():number;
  hideEffectWindow():number;
}

/**
 * Original 0x4298B6 effect-selection wrapper. Runtime mode two performs the
 * reset and selection loop, hiding the effect window when result bit 8 is
 * set. Other runtime modes return DAT_004ABF9C unchanged.
 */
export const nativeRunEffectSelection4298b6=defineNativeFunction(
  {
    address:'0x004298B6',
    name:'FUN_004298b6',
    evidence:
      'docs/native-main/pseudocode/004298b6.c; reset/loop state remains an ' +
      'explicit host adapter'
  },
  (host:NativeEffectSelectionWrapperHost):number=>{
    if((host.runtimeMode()&0xff)!==2)return host.mode()|0;
    host.resetEffectSelection();
    const result=host.runEffectSelection()|0;
    if((result&8)!==0)host.hideEffectWindow();
    return result;
  }
);

export interface NativeEffectMenuSelectionHost {
  synchronizeMenu(mode:number):void;
  record(index:number):NativeRecord|undefined;
  selectRoster(identity:number):void;
}

export interface NativeEffectMenuSelectionState {
  /** DAT_004AF4BC. */
  action:number;
  /** DAT_00498078. */
  selectedIndex:number;
  /** DAT_0049CEE4. */
  previousIndex:number;
  /** DAT_0049CEE0. */
  errorState:number;
  /** DAT_004B6028 common record queried through 0x42C88D. */
  commonRecord:NativeRecord;
}

/**
 * Original 0x429B81 effect-menu selection. Action one commits a changed live
 * selection and returns two after synchronizing the menu. Action two resolves
 * the low 15-bit roster identity, strips its type bits with 0x406783, and
 * activates it only when the result is below 0xFF. The original function's
 * high-word mask makes every other surviving path return zero.
 */
export const nativeApplyEffectMenuSelection429b81=defineNativeFunction(
  {
    address:'0x00429B81',
    name:'FUN_00429b81',
    evidence:
      'docs/native-main/pseudocode/00429b81.c; menu synchronization and ' +
      'the registered 0x4799B0 roster activation path'
  },
  (
    state:NativeEffectMenuSelectionState,
    host:NativeEffectMenuSelectionHost
  ):0|1|2=>{
    if(nativeQueryCommonWord02(state.commonRecord)===0)return 0;
    if(state.action===1){
      const selectedIndex=state.selectedIndex&0x7fff;
      if(selectedIndex===1)return 1;
      if(
        state.selectedIndex!==0xffff
        &&state.selectedIndex!==state.previousIndex
      ){
        state.errorState=0;
        host.synchronizeMenu(0);
        return 2;
      }
      return 0;
    }
    if(state.action===2){
      const index=state.selectedIndex&0x7fff;
      if(index<0x80){
        const record=host.record(index);
        if(record){
          const identity=nativeUiWord3a(record)&0xffff0fff;
          if(identity<0xff)host.selectRoster(identity);
        }
      }
    }
    return 0;
  }
);

export interface NativePmapInitializationState {
  /** DAT_004AC63C scene record; byte +1 selects the PMAP index. */
  sceneRecord:NativeRecord;
  /** DAT_004AEB38 indexed resource view. */
  resourceView:NativeResourceView;
  /** The 20000-word effect-map allocation from 0x4297CA. */
  mapWords:Uint16Array;
}

export interface NativePmapInitializationHost
  extends NativeResourceViewDependencies {
  beginResource():void;
  openResource(name:string):void;
  readResource(index:number,output:unknown):void;
  closeResource():void;
  endResource():void;
  memoryWord(pointer:number):number;
  writeWord(pointer:number,value:number):void;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x428857 PMAP initialization. The scene byte selects the native
 * PMAP archive entry; 0xFF falls back to entry 0x28. The function initializes
 * and closes the Ls12 reader in its original transaction order, writes the
 * selected ushort to the map prefix, then fills the 50x80 map-index grid.
 */
export const nativeInitializePmap428857=defineNativeFunction(
  {
    address:'0x00428857',
    name:'FUN_00428857',
    evidence:
      'docs/native-main/pseudocode/00428857.c; archive extraction and map ' +
      'resource sinks remain explicit host adapters'
  },
  (
    state:NativePmapInitializationState,
    host:NativePmapInitializationHost
  ):void=>{
    host.beginResource();
    const sceneByte=nativeSceneByte01(state.sceneRecord);
    let selected=nativeScenePmapSelector48b8d0(sceneByte);
    if(selected===0xff)selected=0x28;
    host.openResource('PMAP.E5');
    const pointer=nativeResourceViewPointer(
      state.resourceView,0,0,4
    );
    host.readResource(nativeScenePmapArchiveIndex48b8d0(sceneByte),pointer);
    host.closeResource();
    const storedPointer=nativeResourceViewPointer(
      state.resourceView,0,0,4
    );
    host.writeWord(storedPointer,selected&0xffff);
    host.call('40bc37');
    nativeFillMapIndices4276f3(new Int16Array(
      state.mapWords.buffer,state.mapWords.byteOffset+0x13c4*2,10000
    ));
    host.endResource();
  }
);

export interface NativeEffectObjectRebuildState {
  /** DAT_004AAB94. */
  rebuildObjects:number;
  /** DAT_0049EFA8. */
  suppressionFlag:number;
  effectTable:NativeRecord[];
  /** DAT_004AF490 indexed resource view. */
  resourceView:NativeResourceView;
  /** DAT_004A1128 first object-lifecycle target. */
  objectA:NativeRecord;
  /** DAT_004B0770 common configuration record. */
  configRecord:NativeRecord;
  /** DAT_004B0758 second object-lifecycle target. */
  objectB:NativeRecord;
  /** DAT_00496F38 renderer state. */
  renderer:NativeRecord;
}

export interface NativeEffectObjectRebuildHost
  extends NativeResourceViewDependencies {
  memoryAt(pointer:number,size:number):Uint8Array;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x42A054 effect-object rebuild transaction.
 *
 * The serialized 128-record table is copied from its fixed resource offset,
 * each live class-0x1000 record dispatches 0x428EB0 with the native field
 * order, and the object/renderer lifecycle calls retain their exact order.
 */
export const nativeRebuildEffectObjects42a054=defineNativeFunction(
  {
    address:'0x0042A054',
    name:'FUN_0042a054',
    evidence:
      'docs/native-main/pseudocode/0042a054.c; resource, object and renderer ' +
      'operations remain explicit host adapters'
  },
  (
    state:NativeEffectObjectRebuildState,
    host:NativeEffectObjectRebuildHost
  ):void=>{
    state.suppressionFlag=0;
    if(state.rebuildObjects!==1){
      host.call('42739b',0);
      host.call('4281b3');
      return;
    }

    const firstConfig=nativeCharacterByte07(state.configRecord);
    const secondConfig=nativeCharacterByte07(state.configRecord);
    const tableOffset=(
      0x2dc+Math.trunc(firstConfig/20)*10
      +Math.trunc((secondConfig%20)/2)
    )>>>0;
    host.call('47fa40',0x004af490,tableOffset,0,4);
    const inputPointer=nativeResourceViewPointer(
      state.resourceView,tableOffset,0,4
    );
    const input=host.memoryAt(inputPointer,0x1200);
    if(state.effectTable.length<0x80){
      throw new RangeError('Native effect table is truncated');
    }
    let cursor=0;
    for(let index=0;index<0x80;index++){
      const record=state.effectTable[index];
      if(!record)throw new RangeError(`Missing native effect-table entry ${index}`);
      cursor=nativeReadRuntimeEffectRecord(record,input,cursor);
    }
    host.call('47fa40',0x004af490,tableOffset,0,4);
    for(let index=0;index<0x80;index++){
      const record=state.effectTable[index]!;
      const active=nativeCharacterWord28(record);
      host.call('42abf0',record);
      if((active&0x8000)===0)continue;
      const identity=nativeUiWord3a(record);
      if((identity&0xf000)!==0x1000)continue;
      nativeUiWord00Call(record);
      host.call(
        '428eb0',identity,
        nativeUiWord04(record),nativeUiWord06(record),
        nativeUiWord08(record),nativeUiWord0a(record),
        nativeUiWord0c(record),nativeUiWord0e(record),
        nativeUiWord2e(record),nativeUiWord2c(record)
      );
    }
    host.call('42739b',1);
    state.rebuildObjects=0;
    host.call('4281b3');
    host.call('41e405');
    host.call('47650f',state.objectA);
    host.call('476612',state.objectB);
    host.call('42f699',nativeMessageTail(state.objectB.bytes),2);
    host.call('419d22',state.renderer,0);
  }
);

function nativeUiWord00Call(record:NativeRecord):number{
  const value=record.bytes[0]!|(record.bytes[1]!<<8);
  return value&0xffff;
}

export interface NativeEffectCommitState
  extends NativeEffectMenuSelectionState {
  /** DAT_004AF4BC pointer to the current mouse action dword. */
  mouseAction:number;
  /** DAT_004ABF98 previous mouse action. */
  previousMouseAction:number;
  effectTable:NativeRecord[];
  tooltip:NativeNameTooltipState;
  mapOverlay:NativeMapOverlayWordHost;
  sceneGlobals:NativeEffectSelectionGlobals;
  sceneRecord:NativeRecord;
}

export interface NativeEffectCommitHost
  extends NativeEffectMenuSelectionHost,
    NativeEffectSelectionHost,NativeNameTooltipVisibilityHost {
  record(index:number):NativeRecord|undefined;
}

/**
 * Original 0x4299BD effect-selection commit.
 *
 * The function first routes a changed mouse action through 0x429B81. A live
 * selected record then compares its destination with the previous record,
 * saves and applies the direction, rebuilds the map, hides NamePut, commits
 * scene selection, restores the prior direction, rebuilds again, synchronizes
 * the menu, and marks the selection consumed with -1.
 */
export const nativeCommitEffectSelection4299bd=defineNativeFunction(
  {
    address:'0x004299BD',
    name:'FUN_004299bd',
    evidence:
      'docs/native-main/pseudocode/004299bd.c; menu, scene and overlay ' +
      'operations retain their explicit native host boundaries'
  },
  (
    state:NativeEffectCommitState,
    host:NativeEffectCommitHost
  ):void=>{
    nativeRosterRecordPointer(0x80);
    if(nativeQueryCommonWord02(state.commonRecord)===0)return;
    if(state.mouseAction!==state.previousMouseAction){
      state.previousMouseAction=state.mouseAction;
      const selected=nativeApplyEffectMenuSelection429b81(
        state,host
      );
      if((selected&0xffff)===1)host.call('426ba3');
    }
    if(state.errorState!==0||state.selectedIndex>=0x80)return;
    const record=host.record(state.selectedIndex);
    if(!record){
      throw new RangeError('Selected native effect record is missing');
    }
    const previousIndex=state.previousIndex===0xffff
      ?0:state.previousIndex;
    const previous=host.record(previousIndex);
    if(!previous){
      throw new RangeError('Previous native effect record is missing');
    }
    const nextDirection=nativeCompareEffectCells429af7(record,previous);
    const savedDirection=nativeUiWord2e(record);
    nativeUiSetWord2e(record,nextDirection);
    nativeRebuildMapOverlay(state.mapOverlay);
    nativeHideNameTooltip(state.tooltip,host);
    const identity=nativeUiWord3a(record)&0x0fff;
    nativeSelectSceneRecord429733(
      1,state.sceneGlobals,state.sceneRecord,host,identity
    );
    nativeUiSetWord2e(record,savedDirection);
    nativeRebuildMapOverlay(state.mapOverlay);
    host.call('426ba3');
    state.errorState=-1;
  }
);
