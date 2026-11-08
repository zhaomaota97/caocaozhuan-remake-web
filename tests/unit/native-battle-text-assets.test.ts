import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import manifest from
  '../../data/mappings/native-battle-text-assets.json';

const source=readFileSync(
  'public/assets/native-extracted/runtime-game/Mark.e5'
);

describe('native battle text MARK resources',()=>{
  it('pins the source and every 0x42CB6D drawing span',()=>{
    expect(createHash('sha256').update(source).digest('hex'))
      .toBe(manifest.sourceSha256);
    expect(manifest.assets.map(asset=>[
      asset.name,asset.offset,asset.width,asset.height
    ])).toEqual([
      ['panel','0x18DC0',48,48],
      ['selectedPanel','0x1ABC0',48,48],
      ['pointerHorizontal','0x196C0',16,16],
      ['pointerVertical','0x197C0',16,16],
      ['pointerHorizontalAlternate','0x198C0',16,16],
      ['pointerVerticalAlternate','0x199C0',16,16],
      ['leftCap','0x19AC0',16,64],
      ['rightCap','0x19EC0',16,64]
    ]);
  });

  it('maps every opaque source index without an invented fallback',()=>{
    const colors=new Set(Object.keys(manifest.indexColors));
    for(const asset of manifest.assets){
      const pixels=Buffer.from(asset.pixelsBase64,'base64');
      expect(pixels).toHaveLength(asset.width*asset.height);
      const missing=[...new Set(pixels)]
        .filter(index=>index!==manifest.transparentIndex)
        .filter(index=>!colors.has(String(index)));
      expect(missing,asset.name).toEqual([]);
    }
    expect(manifest.indexColors['18']).toEqual([240,240,240]);
    expect(manifest.indexColors['129']).toEqual([208,208,160]);
    expect(manifest.indexColors['130']).toEqual([176,176,128]);
    expect(manifest.indexColors['128']).toEqual([240,240,192]);
    expect(manifest.indexColors['131']).toEqual([144,144,96]);
    expect(manifest.indexColors['133']).toEqual([112,96,64]);
    expect(manifest.indexColors['135']).toEqual([80,64,32]);
    expect(manifest.indexColors['19']).toEqual([224,224,224]);
    expect(manifest.indexColors['20']).toEqual([208,208,208]);
    expect(manifest.indexColors['21']).toEqual([192,192,192]);
    expect(manifest.indexColors['22']).toEqual([176,176,176]);
    expect(manifest.indexColors['24']).toEqual([144,144,144]);
    expect(manifest.indexColors['26']).toEqual([112,112,112]);
    expect(manifest.indexColors['28']).toEqual([80,80,80]);
  });
});
