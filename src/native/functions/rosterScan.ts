import {defineNativeFunction} from '../registry';
import {
  nativeCharacterWord28,nativeClearUiWord28,nativeUiSetWord2e
} from './recordFields';
import {
  nativeSetRecordDword10,type NativeLeafRecord
} from './recordLeaves';
import {nativeFillBytes} from './recordLeaves';
import {nativePartyAvailable} from '../script/partySelectionCommand';

export interface NativeRosterRecordHost {
  record(pointer:number):NativeLeafRecord;
}

export interface NativeAvailableRosterHost {
  characterRecord(index:number):{bytes:Uint8Array};
}

/**
 * Original 0x4768C0 available-character ID list. The 0x800-byte output is
 * initialized to 0xFFFFFFFF before scanning character indexes 0..0xAD.
 */
export const nativeCollectAvailableCharacterIds=defineNativeFunction(
  {
    address:'0x004768C0',
    name:'FUN_004768c0',
    evidence:'docs/native-main/pseudocode/004768c0.c'
  },
  (output:Uint32Array,host:NativeAvailableRosterHost):number=>{
    if(output.length<0x200)throw new RangeError(
      'Native available-character output is truncated'
    );
    output.fill(0xffffffff);
    let count=0;
    for(let index=0;index<0xae;index++){
      const character=host.characterRecord(index);
      if(nativePartyAvailable({byte2a:character.bytes[0x2a]??0xff})){
        output[count++]=index;
      }
    }
    return count;
  }
);

/** Original 0x426BD5 initialize 128 roster records. */
export const nativeInitializeRosterRecords426bd5=defineNativeFunction(
  {
    address:'0x00426BD5',name:'FUN_00426bd5',
    evidence:'docs/native-main/pseudocode/00426bd5.c'
  },
  (host:NativeRosterRecordHost):void=>{
    for(let index=0;index<0x80;index++){
      const record=host.record(0x0049cf68+index*0x40);
      nativeClearUiWord28(record);
      nativeUiSetWord2e(record,0);
      nativeSetRecordDword10(record,0);
    }
  }
);

export interface NativeRosterSelectionState {
  count:number;
  records:number[];
}

/** Original 0x427E77 collect roster records with both 0x8000 and 0x0001. */
export const nativeCollectRosterRecords427e77=defineNativeFunction(
  {
    address:'0x00427E77',name:'FUN_00427e77',
    evidence:'docs/native-main/pseudocode/00427e77.c'
  },
  (
    state:NativeRosterSelectionState,host:NativeRosterRecordHost
  ):void=>{
    state.count=0;
    state.records=[];
    for(let index=0;index<0x80;index++){
      const pointer=0x0049cf68+index*0x40;
      const value=nativeCharacterWord28(host.record(pointer));
      if((value&0x8001)===0x8001){
        state.records[state.count++]=pointer;
      }
    }
  }
);

function short(value:number):number{
  return (value<<16)>>16;
}

/** Original 0x42855F four-coordinate direction classifier. */
export const nativeClassifyDirection42855f=defineNativeFunction(
  {
    address:'0x0042855F',name:'FUN_0042855f',
    evidence:'docs/native-main/pseudocode/0042855f.c'
  },
  (x:number,y:number,toX:number,toY:number):number=>{
    const left=short(x),top=short(y),right=short(toX),bottom=short(toY);
    let direction=0;
    let high=0;
    if(left<right){
      if(top<bottom){
        direction=((right-left)&0xffff)<((bottom-top)&0xffff)?2:1;
      }else{
        direction=((right-left)&0xffff)<((top-bottom)&0xffff)?0:1;
      }
    }else if(top<bottom){
      high=(top>>15)&0xffff;
      direction=((left-right)&0xffff)<((bottom-top)&0xffff)?2:3;
    }else{
      high=(bottom>>15)&0xffff;
      direction=((left-right)&0xffff)<((top-bottom)&0xffff)?0:3;
    }
    return ((high<<16)|direction)>>>0;
  }
);

export interface NativeClassTableState {
  classes:Uint8Array;
  ages:Uint8Array;
  rosterIndex:{value:number};
}

/** Original 0x426C32 class/age table and roster initialization. */
export const nativeInitializeClassTables426c32=defineNativeFunction(
  {
    address:'0x00426C32',name:'FUN_00426c32',
    evidence:'docs/native-main/pseudocode/00426c32.c'
  },
  (
    state:NativeClassTableState,host:NativeRosterRecordHost
  ):void=>{
    nativeFillBytes(state.classes,0xf,0xff);
    nativeFillBytes(state.ages,0xf,0);
    nativeInitializeRosterRecords426bd5(host);
    state.rosterIndex.value=0xffff;
  }
);

/** Original 0x426F52 update class ages around the selected index. */
export const nativeUpdateClassAges426f52=defineNativeFunction(
  {
    address:'0x00426F52',name:'FUN_00426f52',
    evidence:'docs/native-main/pseudocode/00426f52.c'
  },
  (state:NativeClassTableState,selected:number):void=>{
    for(let index=0;index<0xf;index++){
      if(index===selected){
        state.ages[index]=0;
      }else if(state.classes[index]!==0xff&&state.ages[index]!==0xff){
        state.ages[index]=(state.ages[index]!+1)&0xff;
      }
    }
  }
);

/** Original 0x427040 select the class with the greatest age. */
export const nativeSelectOldestClass427040=defineNativeFunction(
  {
    address:'0x00427040',name:'FUN_00427040',
    evidence:'docs/native-main/pseudocode/00427040.c'
  },
  (state:NativeClassTableState):number=>{
    let selected=0;
    let oldest=0;
    for(let index=0;index<0xf;index++){
      if(
        state.classes[index]!==0xff
        &&oldest<state.ages[index]!
      ){
        oldest=state.ages[index]!;
        selected=index;
      }
    }
    return selected;
  }
);

/** Original 0x4276F3 fill 50 rows of 80 indices at a 200-short stride. */
export const nativeFillMapIndices4276f3=defineNativeFunction(
  {
    address:'0x004276F3',name:'FUN_004276f3',
    evidence:'docs/native-main/pseudocode/004276f3.c'
  },
  (values:Int16Array):void=>{
    if(values.length<50*200){
      throw new RangeError('Native 0x4276F3 map index buffer is truncated');
    }
    let value=0;
    for(let row=0;row<0x32;row++){
      const base=row*200;
      for(let column=0;column<0x50;column++){
        values[base+column]=(value++<<16)>>16;
      }
    }
  }
);
