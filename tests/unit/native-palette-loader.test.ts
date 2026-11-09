import {describe,expect,it} from 'vitest';
import scenePalettes from '../../data/mappings/scene-palettes.json';
import paletteLengths from
  '../../data/mappings/native-palette-resource-lengths.json';
import {loadNativePersistentPalette} from '../../src/host/nativePalette';
import {nativeBuildPaletteLookup} from
  '../../src/native/functions/palette';

const rows=Object.entries(scenePalettes.scenes).map(([scene,values])=>{
  const id=Number(scene);
  const length=paletteLengths.spalet[id]??values.length;
  return{
    id,
    resource:Uint8Array.from(values.slice(0,length),value=>(value??0)<<4)
  };
});

describe('native persistent palette loader',()=>{
  it('matches every shipped scene after every captured preceding scene',()=>{
    const previousStates=rows.map(row=>loadNativePersistentPalette(
      Array(768).fill(0),row.resource
    ).native);
    for(const previous of previousStates){
      for(const row of rows){
        const actual=loadNativePersistentPalette(previous,row.resource).native;
        const expected=Array.from(
          previous,value=>(value??0)>>4
        );
        for(let index=0;index<row.resource.length;index++){
          expected[index]=row.resource[index]!>>4;
        }
        expect(actual,`scene ${row.id}`).toEqual(expected);
      }
    }
  });

  it('rebuilds the native 4096-entry lookup for every scene',()=>{
    for(const row of rows){
      const actual=loadNativePersistentPalette(
        Array(768).fill(0),row.resource
      );
      expect(actual.lookup).toEqual(nativeBuildPaletteLookup(actual.native));
    }
  });
});
