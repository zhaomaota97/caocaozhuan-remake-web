import {defineNativeFunction} from '../registry';

export interface NativeCrtSupportBoundaryHost {
  /**
   * Executes a CRT/SEH operation only when the host has a real equivalent.
   * Implementations must provide the captured Windows frame or startup state;
   * returning a guessed value is forbidden.
   */
  executeNativeSupport(
    address:string,args:readonly unknown[]
  ):unknown;
}

const NATIVE_CRT_UNSUPPORTED:
  readonly {address:string;name:string;evidence:string}[]=[];

const unsupportedFunctions=new Map<
  string,(host:NativeCrtSupportBoundaryHost,...args:unknown[])=>unknown
>();

for(const metadata of NATIVE_CRT_UNSUPPORTED){
  const address=metadata.address.toLowerCase();
  const implementation=defineNativeFunction(
    {
      address,
      name:metadata.name,
      status:'unsupported',
      evidence:metadata.evidence
    },
    (
      host:NativeCrtSupportBoundaryHost,...args:unknown[]
    ):unknown=>host.executeNativeSupport(address,args)
  );
  unsupportedFunctions.set(address,implementation);
}

export const NATIVE_CRT_UNSUPPORTED_COUNT=NATIVE_CRT_UNSUPPORTED.length;
export const NATIVE_CRT_UNSUPPORTED_ADDRESSES=
  NATIVE_CRT_UNSUPPORTED.map(metadata=>metadata.address.toLowerCase());

export function nativeCrtUnsupportedFunction(address:string){
  return unsupportedFunctions.get(address.toLowerCase());
}
