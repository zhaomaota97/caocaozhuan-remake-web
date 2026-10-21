import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import '../../src/native/registerAll';
import {nativeFunctions} from '../../src/native/registry';

describe('native runtime registry',()=>{
  it('loads every function recorded by the port coverage report',()=>{
    const coverage=JSON.parse(
      readFileSync('data/native/port-coverage.json','utf8')
    ) as {portedCount:number;entries:{address:string}[]};
    const registered=nativeFunctions();
    expect(registered).toHaveLength(coverage.portedCount);
    expect(new Set(registered.map(entry=>entry.address)))
      .toEqual(new Set(coverage.entries.map(entry=>entry.address)));
    expect(registered.every(entry=>entry.status!=='unsupported')).toBe(true);
  });
});
