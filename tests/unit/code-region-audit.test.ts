import {describe,expect,it} from 'vitest';
// @ts-expect-error The audit is a Node-only plain-ESM tool without generated declarations.
import {auditNativeCode,parsePe} from '../../tools/audit-native-code-region.mjs';

function syntheticPe(code:number[]){
  const bytes=Buffer.alloc(0x400);
  bytes.write('MZ',0,'ascii');
  bytes.writeUInt32LE(0x80,0x3c);
  bytes.writeUInt32LE(0x00004550,0x80);
  bytes.writeUInt16LE(0x014c,0x84);
  bytes.writeUInt16LE(1,0x86);
  bytes.writeUInt16LE(0xe0,0x94);
  const optional=0x98;
  bytes.writeUInt16LE(0x10b,optional);
  bytes.writeUInt32LE(0x400000,optional+28);
  const section=optional+0xe0;
  bytes.write('.text',section,'ascii');
  bytes.writeUInt32LE(0x20,section+8);
  bytes.writeUInt32LE(0x1000,section+12);
  bytes.writeUInt32LE(0x20,section+16);
  bytes.writeUInt32LE(0x200,section+20);
  bytes.writeUInt32LE(0x60000020,section+36);
  Buffer.from(code).copy(bytes,0x200);
  return bytes;
}

describe('native executable code-region audit',()=>{
  it('maps a PE section to its virtual range',()=>{
    const pe=parsePe(syntheticPe([0x55,0x8b,0xec]));
    expect(pe.format).toBe('PE32');
    expect(pe.imageBase).toBe(0x400000);
    expect(pe.sections).toMatchObject([{
      name:'.text',
      vaStart:0x401000,
      vaRawEnd:0x401020,
      executable:true
    }]);
  });

  it('treats unassigned bytes as candidates without claiming functions',()=>{
    const exeBytes=syntheticPe([
      0x55,0x8b,0xec,0x5d,0xc3,0x90,0x90,0x90,
      0x55,0x8b,0xec,0x5d,0xc3
    ]);
    const report=auditNativeCode({
      exePath:'fixture.exe',
      exeBytes,
      functionTable:[{address:'00401000',name:'FUN_00401000',bytes:'8'}]
    });
    expect(report.completionClaim).toBe(false);
    expect(report.codeCoverage.coveredBytes).toBe(8);
    expect(report.gaps[0].classification).toBe('code-candidate');
    expect(report.gaps[0].prologueCandidates[0].address).toBe('0x00401008');
  });
});
