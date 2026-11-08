import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {decodeNativeIndexedPng} from '../../src/host/indexedPng';

describe('native indexed PNG surfaces',()=>{
  it('decodes battle-00 indices and palette exactly',async()=>{
    const source=readFileSync('public/assets/maps/battle-00.png');
    const decoded=await decodeNativeIndexedPng(source);
    const hash=(bytes:Uint8Array)=>createHash('sha256').update(bytes).digest('hex');
    expect({width:decoded.width,height:decoded.height}).toEqual({
      width:960,height:960
    });
    expect(decoded.indices).toHaveLength(960*960);
    expect(hash(decoded.indices)).toBe(
      '8532ad181ddbb17e3f99be80a45e5708fa8a7c66caee23f0ec15ebc24186501a'
    );
    expect(hash(decoded.palette)).toBe(
      'aa55ae0dad0d2012871be368d4bfcc6d3115eacbf106ed0d6f012b06772a71d1'
    );
  });
});
