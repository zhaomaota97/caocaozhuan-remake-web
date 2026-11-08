import {expect,it} from 'vitest';
import captions from '../../data/mappings/native-modal-captions.json';

it('registers every framed dialog with active and inactive caption assets',()=>{
  const assets=Object.values(captions.assets);
  expect(assets).toHaveLength(18);
  for(const asset of assets){
    expect(asset.height).toBe(31);
    expect(Object.keys(asset.states).sort()).toEqual(['active','inactive']);
    expect(asset.states.active.url).toMatch(
      /^\/assets\/ui\/native-captions\/\d{2}-active\.png$/
    );
    expect(asset.states.inactive.url).toMatch(
      /^\/assets\/ui\/native-captions\/\d{2}-inactive\.png$/
    );
  }
});
