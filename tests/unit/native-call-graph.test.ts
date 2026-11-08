import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {describe,expect,it} from 'vitest';

describe('native pseudo-code call graph',()=>{
  it('registers every called function that has recovered pseudocode',()=>{
    const coverage=JSON.parse(readFileSync(
      'data/native/port-coverage.json','utf8'
    )) as {entries:{address:string}[]};
    const registered=new Set(coverage.entries.map(
      entry=>entry.address.replace(/^0x/i,'').toLowerCase()
    ));
    const directory='docs/native-main/pseudocode';
    const files=new Set(readdirSync(directory)
      .filter(name=>name.endsWith('.c'))
      .map(name=>name.slice(0,-2).toLowerCase()));
    const missing=new Set<string>();
    for(const file of files){
      const source=readFileSync(join(directory,`${file}.c`),'utf8');
      for(const match of source.matchAll(/FUN_([0-9a-f]{8})/gi)){
        const target=match[1]!.toLowerCase();
        if(target===file||!files.has(target)||registered.has(target))continue;
        missing.add(target);
      }
    }
    expect([...missing].sort()).toEqual([]);
  });
});
