import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';

interface ArityRow {
  delta:number;
  callingConvention:string;
  adapterContract:string|null;
}

interface ArityReport {
  overrides:number;
  adapterContracts:number;
  mismatches:number;
  unclassifiedMismatches:number;
  byCallingConvention:Record<string,number>;
  byAdapterContract:Record<string,number>;
  rows:ArityRow[];
}

describe('native call arity audit',()=>{
  const report=JSON.parse(readFileSync(
    'data/native/native-call-arity-audit.json','utf8'
  )) as ArityReport;

  it('accounts for every call without implicit adapter gaps',()=>{
    expect(report.rows).toHaveLength(21);
    expect(report.rows.every(row=>row.delta===1)).toBe(true);
    expect(report.byCallingConvention.cdecl??0).toBe(21);
    expect(report.mismatches).toBe(report.rows.length);
    expect(report.unclassifiedMismatches).toBe(0);
    expect(report.rows.every(row=>row.adapterContract!==null)).toBe(true);
    expect(Object.values(report.byAdapterContract).reduce(
      (sum,count)=>sum+count,0
    )).toBe(report.mismatches);
  });

  it('keeps every pseudocode-signature override explicit',()=>{
    expect(report.overrides).toBe(1);
  });

  it('keeps the historical receiver and register contracts explicit',()=>{
    expect(report.adapterContracts).toBe(4);
    expect(report.byAdapterContract).toEqual({
      'cdecl-format-tail-argument':21
    });
    expect(report.rows.every(
      row=>row.adapterContract==='cdecl-format-tail-argument'
    )).toBe(true);
  });
});
