import {defineNativeFunction} from '../registry';
import {
  nativeCloseResourceHandleWrapper,
  nativeCloseResourceHandleWrapper4032,nativeInitializeResourceHandle,
  type NativeHandleDependencies,type NativeHandleRecord
} from './frameResource';
import {nativeClearRecordDword} from './recordFields';
import {
  nativeSetRecordWord00Ffff,type NativeLeafRecord
} from './recordLeaves';
import {
  nativeThunk2b2c8,nativeThunk2b07f
} from './miscNativeFunctions';
import {
  nativeThunk42b08e,nativeThunk42b0de,nativeThunk42b137,
  nativeThunk42b18d,nativeThunk42b1e3,nativeThunk42b239,
  nativeThunk42b28f,nativeThunk42b2d7,nativeThunk42b410,
  nativeThunk42b44f,nativeThunk42b48e,nativeThunk4267ac,
  nativeThunk4267e5,nativeThunk4267f4,nativeThunk426844,
  type NativeThunkHost
} from './thunks';

export interface NativeArrayLifecycleHost {
  destroyRecord(address:number,callback:number):void;
  finishDestruction():void;
}

/** Original 0x42B4B0 character-table element constructor. */
export const nativeInitializeCharacterElement=defineNativeFunction(
  {
    address:'0x0042B4B0',
    name:'FUN_0042b4b0',
    evidence:'docs/native-main/pseudocode/0042b4b0.c'
  },
  (record:NativeLeafRecord):NativeLeafRecord=>{
    nativeSetRecordWord00Ffff(record);
    if(record.bytes.length<9)throw new RangeError('Native character element is truncated');
    record.bytes[8]=0;
    return record;
  }
);

export interface NativeArrayConstructionHost {
  initializeRecord(address:number,callback:number):void;
  finishConstruction():void;
}

export interface NativeHeapFreeHost {
  free(pointer:unknown):void;
}

/** Original 0x481020 heap-object release forwarder. */
export const nativeFreeHeapAllocation481020=defineNativeFunction(
  {
    address:'0x00481020',name:'FUN_00481020',status:'partial',
    evidence:'docs/native-main/pseudocode/00481020.c'
  },
  (pointer:unknown,host:NativeHeapFreeHost):void=>{
    if(pointer!==0&&pointer!==undefined)host.free(pointer);
  }
);

/**
 * Original 0x481440 forward array-construction loop. Each fixed callback is
 * invoked from the first element to the last before the native tail.
 */
export const nativeInitializeArrayRecords=defineNativeFunction(
  {
    address:'0x00481440',
    name:'FUN_00481440',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00481440.c'
  },
  (
    base:number,recordSize:number,count:number,callback:number,
    host:NativeArrayConstructionHost
  ):void=>{
    for(let index=0;index<(count|0);index++){
      host.initializeRecord((base+index*recordSize)>>>0,callback);
    }
    host.finishConstruction();
  }
);

function initializeFixedTable(
  base:number,recordSize:number,count:number,callback:number,
  host:NativeArrayConstructionHost
):void{
  nativeInitializeArrayRecords(base,recordSize,count,callback,host);
}

/** Original 0x42678F eight-record table construction. */
export const nativeInitializeTable42678f=defineNativeFunction(
  {
    address:'0x0042678F',
    name:'FUN_0042678f',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0042678f.c'
  },
  (host:NativeArrayConstructionHost):void=>
    initializeFixedTable(0x0049cef8,0x0e,8,0x0042a970,host)
);

/** Original 0x464994 four-record table construction. */
export const nativeInitializeTable464994=defineNativeFunction(
  {
    address:'0x00464994',name:'FUN_00464994',status:'partial',
    evidence:'docs/native-main/pseudocode/00464994.c'
  },
  (host:NativeArrayConstructionHost):void=>
    initializeFixedTable(0x004b6168,0x10c,4,0x0040acbc,host)
);

/** Original 0x46A693 two-record table construction. */
export const nativeInitializeTable46a693=defineNativeFunction(
  {
    address:'0x0046A693',name:'FUN_0046a693',status:'partial',
    evidence:'docs/native-main/pseudocode/0046a693.c'
  },
  (host:NativeArrayConstructionHost):void=>
    initializeFixedTable(0x004b66a8,0x10c,2,0x0040acbc,host)
);

/** Original 0x426824 129-record table construction. */
export const nativeInitializeTable426824=defineNativeFunction(
  {
    address:'0x00426824',
    name:'FUN_00426824',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00426824.c'
  },
  (host:NativeArrayConstructionHost):void=>
    initializeFixedTable(0x0049cf68,0x40,0x81,0x0042aaf0,host)
);

/** Original 0x426780 eight-record construction plus cleanup thunk. */
export const nativeTableWrapper426780=defineNativeFunction(
  {
    address:'0x00426780',name:'FUN_00426780',
    evidence:'docs/native-main/pseudocode/00426780.c'
  },
  (
    host:NativeArrayConstructionHost&NativeThunkHost
  ):void=>{
    nativeInitializeTable42678f(host);
    nativeThunk4267ac(host);
  }
);

/** Original 0x4267D6 table thunk pair. */
export const nativeTableWrapper4267d6=defineNativeFunction(
  {
    address:'0x004267D6',name:'FUN_004267d6',
    evidence:'docs/native-main/pseudocode/004267d6.c'
  },
  (host:NativeThunkHost):void=>{
    nativeThunk4267e5(host);
    nativeThunk4267f4(host);
  }
);

/** Original 0x426815 129-record construction plus cleanup thunk. */
export const nativeTableWrapper426815=defineNativeFunction(
  {
    address:'0x00426815',name:'FUN_00426815',
    evidence:'docs/native-main/pseudocode/00426815.c'
  },
  (
    host:NativeArrayConstructionHost&NativeThunkHost
  ):void=>{
    nativeInitializeTable426824(host);
    nativeThunk426844(host);
  }
);

/** Original 0x42B0BE character-record table construction. */
export const nativeInitializeCharacterTable42b0be=defineNativeFunction(
  {
    address:'0x0042B0BE',
    name:'FUN_0042b0be',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0042b0be.c'
  },
  (host:NativeArrayConstructionHost):void=>
    initializeFixedTable(0x004a1b68,0x48,0x200,0x0042b4b0,host)
);

/** Original 0x42B11A item-record table construction. */
export const nativeInitializeItemTable42b11a=defineNativeFunction(
  {
    address:'0x0042B11A',
    name:'FUN_0042b11a',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0042b11a.c'
  },
  (host:NativeArrayConstructionHost):void=>
    initializeFixedTable(0x004a1140,0x19,0x68,0x0042b4f0,host)
);

/** Original 0x42B170 effect-record table construction. */
export const nativeInitializeEffectTable42b170=defineNativeFunction(
  {
    address:'0x0042B170',
    name:'FUN_0042b170',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0042b170.c'
  },
  (host:NativeArrayConstructionHost):void=>
    initializeFixedTable(0x004af4c0,0x46,0x44,0x0042b4f0,host)
);

/** Original 0x42B1C6 class-growth table construction. */
export const nativeInitializeClassGrowthTable42b1c6=defineNativeFunction(
  {
    address:'0x0042B1C6',
    name:'FUN_0042b1c6',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0042b1c6.c'
  },
  (host:NativeArrayConstructionHost):void=>
    initializeFixedTable(0x004abfa0,0x1b,0x35,0x0045f710,host)
);

/** Original 0x42B21C equipment-record table construction. */
export const nativeInitializeEquipmentTable42b21c=defineNativeFunction(
  {
    address:'0x0042B21C',
    name:'FUN_0042b21c',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0042b21c.c'
  },
  (host:NativeArrayConstructionHost):void=>
    initializeFixedTable(0x004ae4e0,0x3c,0x1b,0x0045f710,host)
);

/** Original 0x42B272 descriptor-table construction. */
export const nativeInitializeDescriptorTable42b272=defineNativeFunction(
  {
    address:'0x0042B272',
    name:'FUN_0042b272',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0042b272.c'
  },
  (host:NativeArrayConstructionHost):void=>
    initializeFixedTable(0x004aeb68,0x28,0x3a,0x0045f710,host)
);

/** Original 0x43E48F battle-actor table construction. */
export const nativeInitializeActorTable43e48f=defineNativeFunction(
  {
    address:'0x0043E48F',
    name:'FUN_0043e48f',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0043e48f.c'
  },
  (host:NativeArrayConstructionHost):void=>
    initializeFixedTable(0x004b2c50,0x24,0x73,0x004430b0,host)
);

/** Original 0x43E480 actor-table construction and cleanup sequence. */
export const nativeRebuildActorTable43e480=defineNativeFunction(
  {
    address:'0x0043E480',
    name:'FUN_0043e480',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0043e480.c'
  },
  (
    host:NativeArrayConstructionHost,
    invoke:(address:string)=>number
  ):void=>{
    nativeInitializeActorTable43e48f(host);
    invoke('43e4ac');
  }
);

/**
 * Original 0x4814E0 reverse array-destruction loop. The callback address is
 * forwarded explicitly because the browser represents native memory
 * addresses as integers.
 */
export const nativeDestroyArrayRecords=defineNativeFunction(
  {
    address:'0x004814E0',
    name:'FUN_004814e0',
    status:'partial',
    evidence:'docs/native-main/pseudocode/004814e0.c'
  },
  (
    base:number,recordSize:number,count:number,callback:number,
    host:NativeArrayLifecycleHost
  ):void=>{
    for(let index=(count|0)-1;index>=0;index--){
      host.destroyRecord((base+index*recordSize)>>>0,callback);
    }
    host.finishDestruction();
  }
);

export interface NativeTableDestructionHost extends NativeArrayLifecycleHost {}

export interface NativeSharedResourceRecord extends NativeHandleRecord {
  bytes:Uint8Array;
}

export interface NativeSharedResourceHost extends NativeHandleDependencies {
  resourceRecord(address:number):NativeSharedResourceRecord;
}

/** Original 0x42B401 resource 0x4AC538 initialization. */
export const nativeInitializeResource42b401=defineNativeFunction(
  {
    address:'0x0042B401',name:'FUN_0042b401',
    evidence:'docs/native-main/pseudocode/0042b401.c'
  },
  (host:NativeSharedResourceHost):void=>{
    nativeInitializeResourceHandle(host.resourceRecord(0x004ac538));
  }
);

/** Original 0x42B422 resource 0x4AC538 close. */
export const nativeCloseResource42b422=defineNativeFunction(
  {
    address:'0x0042B422',name:'FUN_0042b422',
    evidence:'docs/native-main/pseudocode/0042b422.c'
  },
  (host:NativeSharedResourceHost):void=>{
    nativeCloseResourceHandleWrapper4032(host.resourceRecord(0x004ac538),host);
  }
);

/** Original 0x42B440 resource 0x4AC640 initialization. */
export const nativeInitializeResource42b440=defineNativeFunction(
  {
    address:'0x0042B440',name:'FUN_0042b440',
    evidence:'docs/native-main/pseudocode/0042b440.c'
  },
  (host:NativeSharedResourceHost):void=>{
    nativeInitializeResourceHandle(host.resourceRecord(0x004ac640));
  }
);

/** Original 0x42B461 resource 0x4AC640 close. */
export const nativeCloseResource42b461=defineNativeFunction(
  {
    address:'0x0042B461',name:'FUN_0042b461',
    evidence:'docs/native-main/pseudocode/0042b461.c'
  },
  (host:NativeSharedResourceHost):void=>{
    nativeCloseResourceHandleWrapper4032(host.resourceRecord(0x004ac640),host);
  }
);

/** Original 0x42B47F dword clear at 0x4AE4BC. */
export const nativeClearResourceDword42b47f=defineNativeFunction(
  {
    address:'0x0042B47F',name:'FUN_0042b47f',
    evidence:'docs/native-main/pseudocode/0042b47f.c'
  },
  (host:NativeSharedResourceHost):void=>{
    nativeClearRecordDword(host.resourceRecord(0x004ae4bc),0);
  }
);

/** Original 0x42B070 no-op plus 0x42B08E thunk. */
export const nativeWrapper42b070=defineNativeFunction(
  {
    address:'0x0042B070',name:'FUN_0042b070',
    evidence:'docs/native-main/pseudocode/0042b070.c'
  },
  (host:NativeThunkHost):void=>{
    nativeThunk2b07f();
    nativeThunk42b08e(host);
  }
);

/** Original 0x42B0AF character-table construction plus thunk. */
export const nativeWrapper42b0af=defineNativeFunction(
  {
    address:'0x0042B0AF',name:'FUN_0042b0af',
    evidence:'docs/native-main/pseudocode/0042b0af.c'
  },
  (
    host:NativeArrayConstructionHost&NativeThunkHost
  ):void=>{
    nativeInitializeCharacterTable42b0be(host);
    nativeThunk42b0de(host);
  }
);

/** Original 0x42B10B item-table construction plus thunk. */
export const nativeWrapper42b10b=defineNativeFunction(
  {
    address:'0x0042B10B',name:'FUN_0042b10b',
    evidence:'docs/native-main/pseudocode/0042b10b.c'
  },
  (
    host:NativeArrayConstructionHost&NativeThunkHost
  ):void=>{
    nativeInitializeItemTable42b11a(host);
    nativeThunk42b137(host);
  }
);

/** Original 0x42B161 effect-table construction plus thunk. */
export const nativeWrapper42b161=defineNativeFunction(
  {
    address:'0x0042B161',name:'FUN_0042b161',
    evidence:'docs/native-main/pseudocode/0042b161.c'
  },
  (
    host:NativeArrayConstructionHost&NativeThunkHost
  ):void=>{
    nativeInitializeEffectTable42b170(host);
    nativeThunk42b18d(host);
  }
);

/** Original 0x42B1B7 class-growth construction plus thunk. */
export const nativeWrapper42b1b7=defineNativeFunction(
  {
    address:'0x0042B1B7',name:'FUN_0042b1b7',
    evidence:'docs/native-main/pseudocode/0042b1b7.c'
  },
  (
    host:NativeArrayConstructionHost&NativeThunkHost
  ):void=>{
    nativeInitializeClassGrowthTable42b1c6(host);
    nativeThunk42b1e3(host);
  }
);

/** Original 0x42B20D equipment construction plus thunk. */
export const nativeWrapper42b20d=defineNativeFunction(
  {
    address:'0x0042B20D',name:'FUN_0042b20d',
    evidence:'docs/native-main/pseudocode/0042b20d.c'
  },
  (
    host:NativeArrayConstructionHost&NativeThunkHost
  ):void=>{
    nativeInitializeEquipmentTable42b21c(host);
    nativeThunk42b239(host);
  }
);

/** Original 0x42B263 descriptor construction plus thunk. */
export const nativeWrapper42b263=defineNativeFunction(
  {
    address:'0x0042B263',name:'FUN_0042b263',
    evidence:'docs/native-main/pseudocode/0042b263.c'
  },
  (
    host:NativeArrayConstructionHost&NativeThunkHost
  ):void=>{
    nativeInitializeDescriptorTable42b272(host);
    nativeThunk42b28f(host);
  }
);

/** Original 0x42B2B9 no-op plus 0x42B2D7 thunk. */
export const nativeWrapper42b2b9=defineNativeFunction(
  {
    address:'0x0042B2B9',name:'FUN_0042b2b9',
    evidence:'docs/native-main/pseudocode/0042b2b9.c'
  },
  (host:NativeThunkHost):void=>{
    nativeThunk2b2c8();
    nativeThunk42b2d7(host);
  }
);

/** Original 0x42B3F2 resource initialization plus thunk. */
export const nativeWrapper42b3f2=defineNativeFunction(
  {
    address:'0x0042B3F2',name:'FUN_0042b3f2',
    evidence:'docs/native-main/pseudocode/0042b3f2.c'
  },
  (
    host:NativeSharedResourceHost&NativeThunkHost
  ):void=>{
    nativeInitializeResource42b401(host);
    nativeThunk42b410(host);
  }
);

/** Original 0x42B431 resource initialization plus thunk. */
export const nativeWrapper42b431=defineNativeFunction(
  {
    address:'0x0042B431',name:'FUN_0042b431',
    evidence:'docs/native-main/pseudocode/0042b431.c'
  },
  (
    host:NativeSharedResourceHost&NativeThunkHost
  ):void=>{
    nativeInitializeResource42b440(host);
    nativeThunk42b44f(host);
  }
);

/** Original 0x42B470 resource clear plus thunk. */
export const nativeWrapper42b470=defineNativeFunction(
  {
    address:'0x0042B470',name:'FUN_0042b470',
    evidence:'docs/native-main/pseudocode/0042b470.c'
  },
  (
    host:NativeSharedResourceHost&NativeThunkHost
  ):void=>{
    nativeClearResourceDword42b47f(host);
    nativeThunk42b48e(host);
  }
);

/** Original 0x42B4A0 resource 0x4AE4BC close. */
export const nativeCloseResource42b4a0=defineNativeFunction(
  {
    address:'0x0042B4A0',name:'FUN_0042b4a0',
    evidence:'docs/native-main/pseudocode/0042b4a0.c'
  },
  (host:NativeSharedResourceHost):void=>{
    nativeCloseResourceHandleWrapper(host.resourceRecord(0x004ae4bc),host);
  }
);

/** Original 0x42FA20 twelve-object viewport destruction. */
export const nativeDestroyViewportObjects=defineNativeFunction(
  {
    address:'0x0042FA20',
    name:'FUN_0042fa20',
    evidence:'docs/native-main/pseudocode/0042fa20.c'
  },
  (base:number,host:NativeArrayLifecycleHost):void=>{
    nativeDestroyArrayRecords(
      (base+8)>>>0,0x18,0x0c,0x0042b510,host
    );
  }
);

function destroyFixedTable(
  base:number,recordSize:number,count:number,callback:number,
  host:NativeTableDestructionHost
):void{
  nativeDestroyArrayRecords(base,recordSize,count,callback,host);
}

/** Original 0x42B0F0 character-record table destruction. */
export const nativeDestroyCharacterTable42b0f0=defineNativeFunction(
  {
    address:'0x0042B0F0',
    name:'FUN_0042b0f0',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0042b0f0.c'
  },
  (host:NativeTableDestructionHost):void=>
    destroyFixedTable(0x004a1b68,0x48,0x200,0x0042b4d0,host)
);

/** Original 0x42B149 item-record table destruction. */
export const nativeDestroyItemTable42b149=defineNativeFunction(
  {
    address:'0x0042B149',
    name:'FUN_0042b149',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0042b149.c'
  },
  (host:NativeTableDestructionHost):void=>
    destroyFixedTable(0x004a1140,0x19,0x68,0x0042b510,host)
);

/** Original 0x42B19F effect-record table destruction. */
export const nativeDestroyEffectTable42b19f=defineNativeFunction(
  {
    address:'0x0042B19F',
    name:'FUN_0042b19f',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0042b19f.c'
  },
  (host:NativeTableDestructionHost):void=>
    destroyFixedTable(0x004af4c0,0x46,0x44,0x0042b510,host)
);

/** Original 0x42B1F5 class-growth table destruction. */
export const nativeDestroyClassGrowthTable42b1f5=defineNativeFunction(
  {
    address:'0x0042B1F5',
    name:'FUN_0042b1f5',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0042b1f5.c'
  },
  (host:NativeTableDestructionHost):void=>
    destroyFixedTable(0x004abfa0,0x1b,0x35,0x0042b510,host)
);

/** Original 0x42B24B equipment-record table destruction. */
export const nativeDestroyEquipmentTable42b24b=defineNativeFunction(
  {
    address:'0x0042B24B',
    name:'FUN_0042b24b',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0042b24b.c'
  },
  (host:NativeTableDestructionHost):void=>
    destroyFixedTable(0x004ae4e0,0x3c,0x1b,0x0042b510,host)
);

/** Original 0x42B2A1 item-descriptor table destruction. */
export const nativeDestroyDescriptorTable42b2a1=defineNativeFunction(
  {
    address:'0x0042B2A1',
    name:'FUN_0042b2a1',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0042b2a1.c'
  },
  (host:NativeTableDestructionHost):void=>
    destroyFixedTable(0x004aeb68,0x28,0x3a,0x0042b510,host)
);

/** Original 0x43E4BE battle-actor table destruction. */
export const nativeDestroyActorTable43e4be=defineNativeFunction(
  {
    address:'0x0043E4BE',
    name:'FUN_0043e4be',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0043e4be.c'
  },
  (host:NativeTableDestructionHost):void=>
    destroyFixedTable(0x004b2c50,0x24,0x73,0x0042b510,host)
);

/** Original 0x4267BE eight-record table destruction. */
export const nativeDestroyTable4267be=defineNativeFunction(
  {
    address:'0x004267BE',
    name:'FUN_004267be',
    status:'partial',
    evidence:'docs/native-main/pseudocode/004267be.c'
  },
  (host:NativeTableDestructionHost):void=>
    destroyFixedTable(0x0049cef8,0x0e,8,0x0042b510,host)
);

/** Original 0x426856 129-record table destruction. */
export const nativeDestroyTable426856=defineNativeFunction(
  {
    address:'0x00426856',
    name:'FUN_00426856',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00426856.c'
  },
  (host:NativeTableDestructionHost):void=>
    destroyFixedTable(0x0049cf68,0x40,0x81,0x0042b510,host)
);
