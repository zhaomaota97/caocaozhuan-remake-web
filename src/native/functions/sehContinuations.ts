import {defineNativeFunction} from '../registry';
import unwindTable from '../../../data/native/seh-unwind-arguments.json';

export type NativeUnwindArgumentSpec =
  | {kind:'frame-address';offset:number}
  | {kind:'frame-dword';offset:number;add:number};

export interface NativeUnwindEntry {
  address:string;
  target:string;
  args:readonly NativeUnwindArgumentSpec[];
  evidence:string;
}

export interface NativeUnwindHost {
  /** Absolute address of the captured EBP plus the signed frame offset. */
  frameAddress(offset:number):number;
  /** Dword loaded from the captured EBP plus the signed frame offset. */
  readFrameDword(offset:number):number;
  /** Dispatches the native cleanup target with its resolved arguments. */
  call(target:string,...args:number[]):void;
}

const table=unwindTable as {
  source:string;
  count:number;
  entries:readonly NativeUnwindEntry[];
};

if(table.entries.length!==table.count){
  throw new Error('Native unwind table count does not match its entries');
}

function resolveUnwindArguments(
  entry:NativeUnwindEntry,host:NativeUnwindHost
):number[]{
  return entry.args.map(argument=>argument.kind==='frame-address'
    ?host.frameAddress(argument.offset)
    :(host.readFrameDword(argument.offset)+argument.add)>>>0);
}

const continuations=new Map<
  string,(host:NativeUnwindHost)=>void
>();

for(const entry of table.entries){
  const address=entry.address.toLowerCase();
  const implementation=defineNativeFunction(
    {
      address,
      name:`Unwind@${address.slice(2)}`,
      evidence:entry.evidence
    },
    (host:NativeUnwindHost):void=>host.call(
      entry.target, ...resolveUnwindArguments(entry,host)
    )
  );
  continuations.set(address,implementation);
}

export const NATIVE_UNWIND_COUNT=table.entries.length;

export function nativeUnwindContinuation(
  address:string
):((host:NativeUnwindHost)=>void)|undefined{
  return continuations.get(address.toLowerCase());
}
