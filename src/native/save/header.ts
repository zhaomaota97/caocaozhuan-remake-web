export interface NativeSaveHeaderSlot {
  slot:number;
  file:string;
  version:number;
  level:number;
  mode:number;
  mapId:number;
  title:string;
  battleName:string;
  turn:number;
  rawHex:string;
}

export interface NativeSaveHeaderManifest {
  source:string;
  headerRange:[number,number];
  textRanges:{
    title:[number,number];
    battleName:[number,number];
  };
  slots:NativeSaveHeaderSlot[];
}

export interface NativeSaveHeaderValues {
  version:number;
  level:number;
  mode:number;
  mapId:number;
  title:string;
  battleName:string;
  turn:number;
  rawHex:string;
}

/**
 * Decode the GBK title window in the native D partition.
 * Captured D saves store the title at bytes 5..0x34, terminated by NUL.
 */
export function nativeSaveHeaderTitle(
  partition:Uint8Array,range:readonly [number,number]=[5,0x35]
):string{
  const [start,end]=range;
  if(start<0||end<start||end>partition.length){
    throw new RangeError('Native save header partition is truncated');
  }
  let terminator=end;
  for(let index=start;index<end;index++){
    if(partition[index]===0){terminator=index;break;}
  }
  return new TextDecoder('gbk').decode(partition.subarray(start,terminator));
}

export function nativeSaveSlotTitle(
  slot:number,manifest:NativeSaveHeaderManifest
):string{
  return manifest.slots.find(row=>row.slot===(slot&255))?.title??'';
}

export function nativeSaveSlotHeader(
  slot:number,manifest:NativeSaveHeaderManifest
):NativeSaveHeaderSlot|undefined{
  return manifest.slots.find(row=>row.slot===(slot&255));
}

/** Decode the D/S fields read by native save-list initialization 0x41A518. */
export function nativeDecodeSaveHeader(
  data:Uint8Array,
  battle:Uint8Array,
  ranges:NativeSaveHeaderManifest['textRanges']
):NativeSaveHeaderValues{
  if(data.length<ranges.battleName[1]||battle.length<3){
    throw new RangeError('Native save-list partition is truncated');
  }
  return {
    version:data[0]!,
    level:data[1]!,
    mode:data[2]!,
    mapId:data[4]!,
    title:nativeSaveHeaderTitle(data,ranges.title),
    battleName:nativeSaveHeaderTitle(data,ranges.battleName),
    turn:battle[2]!,
    rawHex:Array.from(data.slice(0,ranges.battleName[1]),byte=>
      byte.toString(16).padStart(2,'0')
    ).join(' ')
  };
}
