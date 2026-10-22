import {defineNativeFunction} from '../registry';

export interface NativeArrayLifecycleHost {
  destroyRecord(address:number,callback:number):void;
  finishDestruction():void;
}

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
