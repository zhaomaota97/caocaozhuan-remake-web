import {readFileSync,readdirSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {describe,expect,it} from 'vitest';

function files(directory:string):string[]{
  return readdirSync(directory,{withFileTypes:true}).flatMap(entry=>{
    const path=join(directory,entry.name);
    return entry.isDirectory()
      ?files(path)
      :entry.name.endsWith('.ts')?[path]:[];
  });
}

describe('native call addresses',()=>{
  it('only dispatches registered native functions',()=>{
    const root=resolve(import.meta.dirname,'../..');
    const index=JSON.parse(readFileSync(
      join(root,'data/native/function-index.json'),'utf8'
    )) as {functions:{address:string}[]};
    const registered=new Set(
      index.functions.map(entry=>entry.address.toLowerCase().slice(-6))
    );
    const unresolved=new Set<string>();
    for(const file of files(join(root,'src/native'))){
      const text=readFileSync(file,'utf8');
      for(const match of text.matchAll(
        /\bcall\(\s*(?:host\s*,\s*)?['"]([0-9a-fA-F]+)['"]/g
      )){
        const address=match[1]!.toLowerCase();
        if(!registered.has(address))unresolved.add(address);
      }
    }
    expect([...unresolved]).toEqual([]);
  });
});
