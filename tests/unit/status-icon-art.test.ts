import {createHash} from 'node:crypto';
import {describe,expect,it} from 'vitest';
import art from '../../data/mappings/status-icon-art.json';

describe('native MARK status-icon indices',()=>{
  it('preserves all three raw 16x16 source sprites',()=>{
    expect(art.rows.map(row=>row.offset)).toEqual([
      0x1a2c0,0x1a3c0,0x1a4c0
    ]);
    for(const row of art.rows){
      const indices=Buffer.from(row.indicesBase64,'base64');
      expect(indices).toHaveLength(row.width*row.height);
      expect(createHash('sha256').update(indices).digest('hex'))
        .toBe(row.sha256);
      expect([...new Set(indices)].filter(value=>value!==0).sort((a,b)=>a-b))
        .toEqual(row.usedIndexes);
    }
  });
});
