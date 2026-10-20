import {nativeAddress,type NativeAddress} from './address';

export type NativePortStatus='ported'|'partial'|'unsupported';

export interface NativeFunctionMetadata {
  address:string;
  name:string;
  evidence:string;
  status?:NativePortStatus;
}

export interface NativeFunctionRecord extends NativeFunctionMetadata {
  address:NativeAddress;
  status:NativePortStatus;
}

const functions=new Map<NativeAddress,NativeFunctionRecord>();

export function defineNativeFunction<T extends (...args:any[])=>any>(metadata:NativeFunctionMetadata,implementation:T):T{
  const address=nativeAddress(metadata.address);
  if(functions.has(address))throw new Error(`Duplicate native function: ${address}`);
  functions.set(address,{...metadata,address,status:metadata.status??'ported'});
  return implementation;
}

export function nativeFunctions():readonly NativeFunctionRecord[]{
  return [...functions.values()].sort((a,b)=>a.address.localeCompare(b.address));
}

export function nativeFunction(address:string):NativeFunctionRecord|undefined{
  return functions.get(nativeAddress(address));
}

