import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import '../../src/native/registerAll';
import {nativeFunctions} from '../../src/native/registry';
import {
  NATIVE_CRT_UNSUPPORTED_ADDRESSES
} from '../../src/native/functions/crtUnsupported';

describe('native runtime registry',()=>{
  it('loads every function recorded by the port coverage report',()=>{
    const coverage=JSON.parse(
      readFileSync('data/native/port-coverage.json','utf8')
    ) as {portedCount:number;entries:{address:string}[]};
    const registered=nativeFunctions();
    expect(registered).toHaveLength(coverage.portedCount);
    expect({
      ported:registered.filter(entry=>entry.status==='ported').length,
      partial:registered.filter(entry=>entry.status==='partial').length,
      unsupported:registered.filter(entry=>entry.status==='unsupported').length
    }).toEqual({ported:2749,partial:0,unsupported:0});
    expect(new Set(registered.map(entry=>entry.address)))
      .toEqual(new Set(coverage.entries.map(entry=>entry.address)));
    expect(new Set(registered
      .filter(entry=>entry.status==='unsupported')
      .map(entry=>entry.address)))
      .toEqual(new Set(NATIVE_CRT_UNSUPPORTED_ADDRESSES));
  });
});
