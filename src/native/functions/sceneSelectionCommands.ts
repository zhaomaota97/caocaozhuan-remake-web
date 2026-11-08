import {defineNativeFunction} from '../registry';
import {
  nativeCopyObjectSlot,type NativeObjectSlotHost
} from './battleActorUtility';
import {
  nativePointerWord00
} from './miscNativeFunctions';
import {
  nativeUnitSetFirstWord,type NativeRecord
} from './recordFields';
import {
  nativeFormatUnitName,type NativeLeafRecord
} from './recordLeaves';
import {
  nativeAdvanceScriptQueue4180c1,
  type NativeScriptQueueHost,type NativeScriptQueueResetHost,
  type NativeScriptQueueState
} from './scriptQueueAdvance';

export interface NativeSceneSelectionHost
  extends NativeObjectSlotHost {
  queue:NativeScriptQueueState;
  queueHost:NativeScriptQueueHost;
  resetHost:NativeScriptQueueResetHost;
}

/**
 * Original 0x4181DD parameterized scene selection. The common flag word gains
 * bit 0x20, the four-byte selector is copied to object slot one, the script
 * queue advances, and the original common word is restored.
 */
export const nativeSelectSceneWithParameter4181dd=defineNativeFunction(
  {
    address:'0x004181DD',
    name:'FUN_004181dd',
    evidence:
      'docs/native-main/pseudocode/004181dd.c; exact common-word, 0x410077 ' +
      'slot and 0x4180C1 queue order'
  },
  (
    common:NativeRecord,scene:NativeRecord,parameter:number,
    host:NativeSceneSelectionHost
  ):0=>{
    const saved=nativePointerWord00(common);
    nativeUnitSetFirstWord(common,saved|0x20);
    const values=new Uint8Array(4);
    new DataView(values.buffer).setInt32(0,parameter|0,true);
    nativeCopyObjectSlot(scene,1,values,host,4);
    nativeAdvanceScriptQueue4180c1(
      host.queue,host.queueHost,host.resetHost
    );
    nativeUnitSetFirstWord(common,saved);
    return 0;
  }
);

/**
 * Original 0x418238 masked scene selection. The supplied mask is asserted in
 * the common word around one queue advance and then cleared from the current
 * word, preserving the native read-modify-read sequence.
 */
export const nativeSelectSceneWithMask418238=defineNativeFunction(
  {
    address:'0x00418238',
    name:'FUN_00418238',
    evidence:
      'docs/native-main/pseudocode/00418238.c; exact assert, queue, reread and ' +
      'mask-clear order'
  },
  (
    common:NativeRecord,mask:number,host:NativeSceneSelectionHost
  ):0=>{
    const saved=nativePointerWord00(common);
    nativeUnitSetFirstWord(common,saved|(mask&0xffff));
    nativeAdvanceScriptQueue4180c1(
      host.queue,host.queueHost,host.resetHost
    );
    const current=nativePointerWord00(common);
    nativeUnitSetFirstWord(common,current&~(mask&0xffff));
    return 0;
  }
);

export interface NativeUnitNameLookupHost {
  record(pointer:number):NativeLeafRecord;
}

/**
 * Original 0x406760 bounded 0x200-entry scenario-unit name lookup. Valid
 * indices use the native 0x48-byte record stride and return the formatted name
 * pointer at record +0x37; out-of-range indices return zero.
 */
export const nativeLookupUnitName406760=defineNativeFunction(
  {
    address:'0x00406760',
    name:'FUN_00406760',
    evidence:'docs/native-main/pseudocode/00406760.c'
  },
  (indexValue:number,host:NativeUnitNameLookupHost):number=>{
    const index=indexValue>>>0;
    if(index>=0x200)return 0;
    const pointer=(0x004a1b68+index*0x48)>>>0;
    nativeFormatUnitName(host.record(pointer));
    return (pointer+0x37)>>>0;
  }
);
