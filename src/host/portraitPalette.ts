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
