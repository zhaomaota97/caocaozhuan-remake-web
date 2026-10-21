export interface NativeSaveHeaderSlot {
  slot:number;
  file:string;
  title:string;
  rawHex:string;
}

export interface NativeSaveHeaderManifest {
  source:string;
  textRange:[number,number];
  slots:NativeSaveHeaderSlot[];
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
