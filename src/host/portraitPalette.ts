export interface PortraitPaletteChoice {
  file:string;
  index:number;
}

/**
 * Host mapping for the palette selected by native battle path 0x44D092:
 * SPALET entry `mapId`, with PMPALET entry 0 only as a resource fallback.
 */
export function selectPortraitPalette<T extends PortraitPaletteChoice>(
  palettes:readonly T[],mapId:number
):T|undefined{
  return palettes.find(row=>row.file==='Spalet.e5'&&row.index===mapId)
    ??palettes.find(row=>row.file==='Pmpalet.e5'&&row.index===0);
}

/** Native palette components are B,R,G nibble sources expanded as high nibble. */
export function nativePortraitRgb(
  colors:Uint8Array,paletteIndex:number
):[number,number,number]{
  const offset=paletteIndex*3;
  return [
    (colors[offset+1]??0)&0xf0,
    (colors[offset+2]??0)&0xf0,
    (colors[offset]??0)&0xf0
  ];
}
