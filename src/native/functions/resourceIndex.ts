import {defineNativeFunction} from '../registry';
import {
  nativeCurrentRosterRecord,nativeRecordPointer04
} from './miscNativeFunctions';
import {nativeCharacterWord28} from './recordFields';
import {
  nativeCharacterRecordPointer,nativeFormatUnitName,
  type NativeLeafRecord
} from './recordLeaves';
import {
  nativeThunk425b7f,nativeThunk425b8e,type NativeThunkDispatchHost
} from './thunks';

export interface NativeResourceIndexHost {
  characterRecord(pointer:number):NativeLeafRecord;
}

/** Original 0x426923 character identity versus generic resource dispatch. */
export const nativeDispatchResourceIndex426923=defineNativeFunction(
  {
    address:'0x00426923',name:'FUN_00426923',
    evidence:'docs/native-main/pseudocode/00426923.c'
  },
  (identity:number,host:NativeResourceIndexHost):number=>{
    if((identity&0xf000)===0x1000){
      const pointer=nativeCharacterRecordPointer(identity&0x0fff);
      nativeFormatUnitName(host.characterRecord(pointer));
      return (pointer+0x37)>>>0;
    }else{
      return nativeRecordPointer04(0x004a1100)>>>0;
    }
  }
);

/** Original 0x4269A5 unsigned-word round-up to a divisor. */
export const nativeRoundWordToMultiple4269a5=defineNativeFunction(
  {
    address:'0x004269A5',name:'FUN_004269a5',
    evidence:'docs/native-main/pseudocode/004269a5.c'
  },
  (divisor:number,value:number):number=>{
    const unit=divisor&0xffff;
    let result=value&0xffff;
    if(unit===0)throw new RangeError('Native 0x4269A5 divisor is zero');
    const remainder=result%unit;
    if(remainder!==0)result=(result-remainder+unit)&0xffff;
    return result;
  }
);

export interface NativeRosterFlagState {
  value:number;
}

export interface NativeRosterFlagHost {
  characterRecord(pointer:number):NativeLeafRecord;
}

/** Original 0x426AF3 current roster record high-bit predicate. */
export const nativeRosterRecordHighBit426af3=defineNativeFunction(
  {
    address:'0x00426AF3',name:'FUN_00426af3',
    evidence:'docs/native-main/pseudocode/00426af3.c'
  },
  (
    state:NativeRosterFlagState,host:NativeRosterFlagHost
  ):0|1=>{
    if((state.value&0xffff)===0xffff)return 0;
    const pointer=nativeCurrentRosterRecord(state);
    const value=nativeCharacterWord28(host.characterRecord(pointer));
    return (value&0x8000)!==0?1:0;
  }
);

/** Original 0x425B70 two-thunk initialization wrapper. */
export const nativeInitializeThunks425b70=defineNativeFunction(
  {
    address:'0x00425B70',name:'FUN_00425b70',
    evidence:'docs/native-main/pseudocode/00425b70.c'
  },
  (host:NativeThunkDispatchHost):void=>{
    nativeThunk425b7f(host);
    nativeThunk425b8e(host);
  }
);
