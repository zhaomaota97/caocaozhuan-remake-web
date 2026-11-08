import {describe,expect,it} from 'vitest';
import inventory from '../../data/mappings/native-dll-exports.json';

describe('native DLL export semantics',()=>{
  it('classifies every shipped DLL export without inventing resource APIs',()=>{
    const dlls=new Map(inventory.dlls.map(dll=>[dll.name,dll]));
    expect(dlls.size).toBe(6);
    for(const name of [
      'Cmdicon.dll','Itemicon.dll','Mapatr.dll','Mgcicon.dll'
    ]){
      expect(dlls.get(name)?.exports).toEqual([]);
    }
    expect(dlls.get('Cmdicon.dll')?.resourceCount).toBe(4);
    expect(dlls.get('Itemicon.dll')?.resourceCount).toBe(210);
    expect(dlls.get('Mapatr.dll')?.resourceCount).toBe(28);
    expect(dlls.get('Mgcicon.dll')?.resourceCount).toBe(62);
  });

  it('preserves AutoDLL hook and dummy roles',()=>{
    const auto=inventory.dlls.find(dll=>dll.name==='AutoDLL.dll')!;
    expect(auto.exports).toMatchObject([
      {name:'ASave',ordinal:1,rva:0x12b0,kind:'host-trampoline'},
      {name:'dummy',ordinal:2,rva:0x12a0,kind:'compatibility-stub'}
    ]);
  });

  it('maps Koeicda controls and sixteen no-op compatibility stubs',()=>{
    const koeicda=inventory.dlls.find(dll=>dll.name==='Koeicda.dll')!;
    expect(koeicda.exports).toHaveLength(20);
    const controls=koeicda.exports.filter(entry=>
      entry.kind==='mp3serv-control'
    );
    expect(controls.map(entry=>({
      name:entry.name,message:'message' in entry?entry.message:undefined
    }))).toEqual([
      {name:'CDAudioPause',message:0x1982},
      {name:'CDAudioPlayTrack',message:0x1979},
      {name:'CDAudioResume',message:0x1983},
      {name:'CDAudioStop',message:0x1980}
    ]);
    expect(koeicda.exports.filter(entry=>
      entry.kind==='compatibility-stub'
      &&entry.rva===0x1180
      &&'returns' in entry
      &&entry.returns===1
    )).toHaveLength(16);
  });
});
