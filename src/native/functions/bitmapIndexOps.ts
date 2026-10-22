import {defineNativeFunction} from '../registry';
import {
  nativeFillImageWorkArea4265ae,type NativeImageBufferHost
} from './imageBufferOps';
import {
  nativeCopyBytes,nativeResourceViewPointer,
  type NativeResourceView
} from './frameResource';

/** Captured bytes at 0x49EFB0. */
export const NATIVE_CLASS_ID_TABLE_49EFB0=Uint8Array.from([
  65,0,100,0,100,0,105,0,116,0,105,0,111,0,110
]);

/** Captured 0x48B9D8 table reconstructed by its exact value ranges. */
export const NATIVE_INPUT_CLASS_TABLE_48B9D8=(()=>{
  const table=new Uint8Array(0x100);
  table.fill(0xff);
  table.fill(1,0,8);
  table.fill(1,16,24);
  table[0xf0]=2;
  table[0xfe]=1;
  return table;
})();

/** Original 0x4266ED copy work state to the image view and clear it. */
export const nativeCopyAndClearImageWorkArea4266ed=defineNativeFunction(
  {
    address:'0x004266ED',name:'FUN_004266ed',
    evidence:'docs/native-main/pseudocode/004266ed.c'
  },
  (
    view:NativeResourceView,source:Uint8Array,host:NativeImageBufferHost
  ):void=>{
    const pointer=nativeResourceViewPointerForImage(view,host);
    nativeCopyBytes(source,host.memoryAt(pointer,0x960),0x960);
    nativeFillImageWorkArea4265ae(view,0,host);
  }
);

function nativeResourceViewPointerForImage(
  view:NativeResourceView,host:NativeImageBufferHost
):number{
  return nativeResourceViewPointer(view,200000,0,4,host);
}

/** Original 0x426EFE first matching byte in the 15-entry class-id table. */
export const nativeLookupClassId426efe=defineNativeFunction(
  {
    address:'0x00426EFE',name:'FUN_00426efe',
    evidence:'docs/native-main/pseudocode/00426efe.c'
  },
  (value:number):number=>{
    let index=0;
    const byte=value&0xff;
    while(index<0xf&&NATIVE_CLASS_ID_TABLE_49EFB0[index]!==byte)index++;
    return index;
  }
);

/** Original 0x427F04 first-byte input class map write. */
export const nativeMapInputClass427f04=defineNativeFunction(
  {
    address:'0x00427F04',name:'FUN_00427f04',
    evidence:'docs/native-main/pseudocode/00427f04.c'
  },
  (input:Uint8Array,output:{value:number}):number=>{
    const value=input[0]??0;
    output.value=NATIVE_INPUT_CLASS_TABLE_48B9D8[value]!;
    return value;
  }
);

/** Original 0x427F2E advance an input pointer by the mapped class value. */
export const nativeAdvanceInputClass427f2e=defineNativeFunction(
  {
    address:'0x00427F2E',name:'FUN_00427f2e',
    evidence:'docs/native-main/pseudocode/00427f2e.c'
  },
  (input:Uint8Array):Uint8Array=>{
    const next={value:0};
    nativeMapInputClass427f04(input,next);
    return input.subarray(next.value&0xffff);
  }
);

/** Original 0x427F8E compress 4000 words from bit 1 to bit 0. */
export const nativeCompressWordFlags427f8e=defineNativeFunction(
  {
    address:'0x00427F8E',name:'FUN_00427f8e',
    evidence:'docs/native-main/pseudocode/00427f8e.c'
  },
  (values:Uint16Array):void=>{
    if(values.length<4000){
      throw new RangeError('Native 0x427F8E word table is truncated');
    }
    for(let index=0;index<4000;index++){
      values[index]=(values[index]!&2)>>1;
    }
  }
);

/** Original 0x4284C5 allocate the first clear bit in a dword. */
export const nativeAllocateFlagBit4284c5=defineNativeFunction(
  {
    address:'0x004284C5',name:'FUN_004284c5',
    evidence:'docs/native-main/pseudocode/004284c5.c'
  },
  (state:{value:number}):number=>{
    let bit=0;
    while(bit<0x20&&(state.value&(1<<bit))!==0)bit++;
    if(bit===0x20)return 0xffff;
    state.value=(state.value|(1<<bit))>>>0;
    return bit;
  }
);

/** Original 0x42852F clear a flag bit below 32. */
export const nativeReleaseFlagBit42852f=defineNativeFunction(
  {
    address:'0x0042852F',name:'FUN_0042852f',
    evidence:'docs/native-main/pseudocode/0042852f.c'
  },
  (state:{value:number},bit:number):void=>{
    if((bit&0xffff)<0x20){
      state.value=(state.value&~(1<<(bit&0x1f)))>>>0;
    }
  }
);
