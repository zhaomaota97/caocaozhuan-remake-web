import {describe,expect,it} from 'vitest';
import manifest from '../../data/mappings/native-minimaps.json';
import palettes from '../../data/mappings/map-palettes.json';

describe('native minimap resources',()=>{
  it('exports one Smlmap entry for every scenario map',()=>{
    expect(manifest.maps).toHaveLength(58);
    expect(manifest.maps[0]).toMatchObject({
      mapId:0,width:120,height:120,cellSize:6
    });
    expect(manifest.maps[31]).toMatchObject({
      mapId:31,width:120,height:192,cellSize:6
    });
    expect(manifest.maps[45]).toMatchObject({mapId:45,width:240,height:144});
    expect(manifest.maps[56]).toMatchObject({mapId:56,width:240,height:240});
    expect(Object.keys(palettes.maps)).toHaveLength(58);
    expect(palettes.maps[0]).toHaveLength(1024);
  });
});
