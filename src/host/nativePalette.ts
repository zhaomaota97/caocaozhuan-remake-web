import {nativeLoadPaletteResource} from '../native/functions/palette';

export interface NativePersistentPaletteState {
  native:number[];
  lookup:Uint8Array;
}

/** Host adapter for the resource I/O around original 0x41E050. */
export function loadNativePersistentPalette(
  previousNative:readonly number[],resource:Uint8Array
):NativePersistentPaletteState{
  const state={
    drawMode:0,
    paletteBytes:Uint8Array.from(previousNative),
    lookupBytes:new Uint8Array(4096)
  };
  nativeLoadPaletteResource(state,0,0,{
    setPixelMode:()=>{},
    openPalette:()=>true,
    readPalette:()=>resource,
    closePalette:()=>{}
  });
  return{native:Array.from(state.paletteBytes),lookup:state.lookupBytes};
}
