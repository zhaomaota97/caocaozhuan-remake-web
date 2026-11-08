import selectors from
  '../../../data/mappings/native-scene-pmap-selectors.json';

const NATIVE_SCENE_PMAP_SELECTORS=selectors.selectors;

/**
 * Data read performed by 0x428857 from the 74-byte table at 0x48B8D0.
 * Values outside the table are not defined by the native image.
 */
export function nativeScenePmapSelector48b8d0(sceneByte:number):number{
  const index=sceneByte&0xff;
  return NATIVE_SCENE_PMAP_SELECTORS[index]??0xff;
}

/**
 * 0x428857 converts the selected absolute PMAP resource id to the zero-based
 * archive argument consumed by 0x41FC89. A 0xFF selector falls back to 0x28.
 */
export function nativeScenePmapArchiveIndex48b8d0(sceneByte:number):number{
  const selected=nativeScenePmapSelector48b8d0(sceneByte);
  const absolute=selected===0xff?0x28:selected;
  return (absolute-0x28)&0xff;
}
