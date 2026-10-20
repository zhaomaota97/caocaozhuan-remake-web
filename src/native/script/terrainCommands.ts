import {defineNativeFunction} from '../registry';

export type NativeTerrainCommand =
  | {kind:'set';x:number;y:number;token:number;replacement:number}
  | {kind:'restore';x:number;y:number;token:number};

/** Original 0x456140 terrain-overlay creation. */
export const nativeTerrainOverlaySet=defineNativeFunction(
  {
    address:'0x00456140',
    name:'FUN_00456140',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00456140.c'
  },
  (x:number,y:number,variant:number,token:number):NativeTerrainCommand=>{
    const value=token&255;
    const replacement=value===0?0x1a:value<3?0x1b:variant&255;
    return {kind:'set',x:x&255,y:y&255,token:value,replacement};
  }
);

/** Original 0x4567C1 terrain-overlay restoration. */
export const nativeTerrainOverlayRestore=defineNativeFunction(
  {
    address:'0x004567C1',
    name:'FUN_004567c1',
    status:'partial',
    evidence:'docs/native-main/pseudocode/004567c1.c'
  },
  (x:number,y:number,token:number):NativeTerrainCommand=>({
    kind:'restore',x:x&255,y:y&255,token:token&255
  })
);

export function nativeEexTerrainCommand(values:readonly number[]):NativeTerrainCommand{
  const [token,action,variant,x,y]=values;
  return (action&255)===0
    ?nativeTerrainOverlaySet(x,y,variant,token)
    :nativeTerrainOverlayRestore(x,y,token);
}
