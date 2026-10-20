export type NativeAddress=`0x${string}`;

export function nativeAddress(value:string):NativeAddress{
  const normalized=value.toLowerCase().replace(/^0x/,'').padStart(8,'0');
  if(!/^[0-9a-f]{8}$/.test(normalized))throw new Error(`Invalid native address: ${value}`);
  return `0x${normalized}`;
}

