import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';

describe('package script integrity',()=>{
  it('does not silently overwrite duplicate script keys',()=>{
    const source=readFileSync('package.json','utf8');
    const scripts=source.match(
      /"scripts"\s*:\s*\{([\s\S]*?)\n\s*\},\r?\n\s*"devDependencies"/
    )?.[1];
    expect(scripts).toBeDefined();
    const names=[...scripts!.matchAll(/^ {4}"([^"]+)"\s*:/gm)]
      .map(match=>match[1]!);
    const duplicates=names.filter((name,index)=>names.indexOf(name)!==index);
    expect([...new Set(duplicates)]).toEqual([]);
  });
});
