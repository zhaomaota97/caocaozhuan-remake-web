import {defineNativeFunction} from '../registry';
import {
  nativeCharacterWord28,nativeClearUiWord28,nativeUiSetWord2e
} from './recordFields';
import {
  nativeSetRecordDword10,type NativeLeafRecord
} from './recordLeaves';

export interface NativeRosterRecordHost {
  record(pointer:number):NativeLeafRecord;
}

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
