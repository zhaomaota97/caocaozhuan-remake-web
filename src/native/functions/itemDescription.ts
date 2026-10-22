import {defineNativeFunction} from '../registry';
import {
  nativeCopyMessageBlock,type NativeUnitInfoMessageHost
} from './unitInfo';
import type {NativeIndexedRecord} from './miscNativeFunctions';
import {nativeConfigByte26,nativeActorByte2c} from './recordFields';
import {NativeGameRng,nativeRandomBounded} from './rng';
import {nativePartyAvailable} from '../script/partySelectionCommand';

/**
 * Captured from Ekd5.exe virtual address 0x0048B230. The original scans all
 * 21 entries without breaking, so the last match is the retained category.
 */
export const ITEM_REFERENCE_IDS:readonly number[]=[
  0x00000000,0x00000001,0x00000002,0x00000003,0x00000006,
  0x00000007,0x00000009,0x0000000d,0x0000000f,0x00000010,
  0x00000011,0x00000021,0x00000022,0x00000024,0x00000039,
  0x00000054,0x0000005f,0x0000006c,0x0000006d,0x00000077,
  0x00000020
];

export interface NativeItemDescriptionHost extends NativeUnitInfoMessageHost {
  itemDefinition(index:number):NativeIndexedRecord;
}

/** Original 0x40C02F item description copy with `\\n` translation. */
export const nativeItemDescription40c02f=defineNativeFunction(
  {
    address:'0x0040C02F',name:'FUN_0040c02f',
    evidence:'docs/native-main/pseudocode/0040c02f.c'
  },
  (
    output:Uint8Array,itemIndex:number,rng:NativeGameRng,
    host:NativeItemDescriptionHost
  ):void=>{
    let messageId=0xffff;
    for(let index=0;index<ITEM_REFERENCE_IDS.length;index++){
      if(ITEM_REFERENCE_IDS[index]===itemIndex)messageId=index;
    }
    if(messageId===0xffff){
      const definition=host.itemDefinition(itemIndex);
      messageId=(
        nativeConfigByte26(definition)*3
        +nativeRandomBounded(rng,3)+0x15
      )>>>0;
    }
    const message=new Uint8Array(204);
    nativeCopyMessageBlock(message,messageId+700,host);
    let destination=0;
    for(let source=0;message[source]!==0;source++){
      if(destination>=output.length){
        throw new RangeError('Native item description output is truncated');
      }
      if(message[source]===0x5c&&message[source+1]===0x6e){
        output[destination++]=10;
        source++;
      }else{
        output[destination++]=message[source]!;
      }
    }
    if(destination>=output.length){
      throw new RangeError('Native item description output is truncated');
    }
    output[destination]=0;
  }
);

export interface NativeItemThresholdHost {
  itemDefinition(index:number):NativeIndexedRecord;
}

/**
 * Original 0x40C14F item-threshold average. The bubble-sort temporary keeps
 * its last swapped value and is intentionally not reset before summation.
 */
export const nativeItemThresholdAverage40c14f=defineNativeFunction(
  {
    address:'0x0040C14F',name:'FUN_0040c14f',
    evidence:'docs/native-main/pseudocode/0040c14f.c'
  },
  (host:NativeItemThresholdHost):number=>{
    const values:number[]=[];
    for(let index=0;index<0x1a;index++){
      const definition=host.itemDefinition(index);
      if(nativePartyAvailable({
        byte2a:definition.bytes[0x2a]??0
      }))values.push(nativeActorByte2c(definition));
    }
    let temporary=0;
    for(let pass=0;pass<values.length;pass++){
      for(let index=0;index<values.length-1;index++){
        if(values[index]!<values[index+1]!){
          temporary=values[index]!;
          values[index]=values[index+1]!;
          values[index+1]=temporary;
        }
      }
    }
    let total=temporary;
    let count=0;
    while(count<values.length&&count<0xf){
      total=(total+values[count]!)>>>0;
      count++;
    }
    if(count===0)return 1;
    const average=Math.floor(total/count);
    return average<2?1:average;
  }
);
