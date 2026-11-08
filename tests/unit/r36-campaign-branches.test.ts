import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {
  parseEexBranchProgram,parseEexBranches
} from '../../src/native/script/eex';

describe('R_36 campaign continuation predicates',()=>{
  it('retains the native 1/1 through 1/7 branch parameter values',()=>{
    const data=new Uint8Array(readFileSync(
      'public/assets/native-extracted/runtime-game/R_36.eex'
    ));
    const branches=parseEexBranches(data);
    const rows=[1,2,3,4,5,6,7].map(branchNumber=>{
      const branch=branches.find(
        row=>row.segment===1&&row.branch===branchNumber
      );
      expect(branch,String(branchNumber)).toBeDefined();
      const program=parseEexBranchProgram(data,branch!);
      const predicates=program.predicates.map(predicate=>({
        opcode:predicate.opcode,
        values:predicate.parameters.map(parameter=>parameter.value)
      }));
      expect(predicates[0]).toEqual({
        opcode:2,
        values:[Uint8Array.from([
          205,230,188,210,199,208,187,187
        ])]
      });
      return {branch:branchNumber,predicates:predicates.slice(1)};
    });
    expect(rows).toEqual([
      {branch:1,predicates:[{opcode:45,values:[20]},{opcode:0,values:[]}]},
      {branch:2,predicates:[{opcode:45,values:[19]},{opcode:0,values:[]}]},
      {branch:3,predicates:[{opcode:45,values:[6]},{opcode:0,values:[]}]},
      {branch:4,predicates:[{opcode:45,values:[15]},{opcode:0,values:[]}]},
      {branch:5,predicates:[{opcode:45,values:[1]},{opcode:0,values:[]}]},
      {branch:6,predicates:[{opcode:45,values:[12]},{opcode:0,values:[]}]},
      {branch:7,predicates:[{opcode:45,values:[23]},{opcode:0,values:[]}]}
    ]);
  });
});
