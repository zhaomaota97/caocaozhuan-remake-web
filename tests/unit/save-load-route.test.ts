import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {
  nativeSaveLoadRoute,nativeSavedStoryBranch
} from '../../src/native/save/loadRoute';
import {
  nativeReadScenarioObject
} from '../../src/native/save/scenarioObject';

const read=(name:string)=>new Uint8Array(readFileSync(
  `public/assets/native-extracted/runtime-game/${name}`
));

describe('native save load dispatch',()=>{
  it('uses D+0x2DA mode to select the battle branch and 0x417ED2 script',()=>{
    expect(nativeSaveLoadRoute(read('Sv02d.e5s'))).toEqual({
      battle:false,mode:2,mapId:53,eventSelector:72,
      eventScriptName:'R_36.EEX'
    });
    expect(nativeSaveLoadRoute(read('Sv03d.e5s'))).toMatchObject({
      battle:false,mode:4,mapId:45,eventSelector:90,
      eventScriptName:'R_45.EEX'
    });
    expect(nativeSaveLoadRoute(read('Sv08d.e5s'))).toMatchObject({
      battle:true,mode:3,mapId:0,eventSelector:63,
      eventScriptName:'S_31.EEX'
    });
    expect(nativeSaveLoadRoute(read('Sv09d.e5s'))).toMatchObject({
      battle:false,mode:2,mapId:21,eventSelector:4,
      eventScriptName:'R_02.EEX'
    });
    const mode4Scripts=new Map([
      ['Sv03d.e5s','R_45.EEX'],['Sv04d.e5s','R_43.EEX'],
      ['Sv05d.e5s','R_36.EEX'],['Sv06d.e5s','R_01.EEX'],
      ['Sv07d.e5s','R_45.EEX']
    ]);
    for(const [file,eventScriptName] of mode4Scripts){
      expect(nativeSaveLoadRoute(read(file)),file).toMatchObject({
        battle:false,mode:4,eventScriptName
      });
    }
  });

  it('resumes the saved mode-2 branch and starts mode-4 at branch zero',()=>{
    const slot2Object={bytes:new Uint8Array(0x3e91)};
    nativeReadScenarioObject(slot2Object,read('Sv02e.e5s'));
    const slot2=nativeSavedStoryBranch(slot2Object,read('R_36.EEX'));
    expect(slot2).toMatchObject({
      cursor:5699,
      branch:{segment:1,branch:7,payloadOffset:5687,size:69},
      program:{bodyOffset:5710,bodySize:46}
    });

    const slot3Object={bytes:new Uint8Array(0x3e91)};
    nativeReadScenarioObject(slot3Object,read('Sv03e.e5s'));
    const slot3=nativeSavedStoryBranch(slot3Object,read('R_45.EEX'));
    expect(slot3?.cursor).toBe(18);
    expect(slot3?.branch).toMatchObject({segment:0,branch:0});

    const slot9Object={bytes:new Uint8Array(0x3e91)};
    nativeReadScenarioObject(slot9Object,read('Sv09e.e5s'));
    const slot9=nativeSavedStoryBranch(slot9Object,read('R_02.EEX'));
    expect(slot9).toMatchObject({
      cursor:6185,
      branch:{segment:3,branch:6,payloadOffset:6173,size:223},
      program:{bodyOffset:6196,bodySize:200}
    });
    const mode4Cursors=new Map([[3,18],[4,22],[5,18],[6,42],[7,18]]);
    for(const slot of [3,4,5,6,7]){
      const id=String(slot).padStart(2,'0');
      const route=nativeSaveLoadRoute(read(`Sv${id}d.e5s`));
      const object={bytes:new Uint8Array(0x3e91)};
      nativeReadScenarioObject(object,read(`Sv${id}e.e5s`));
      const saved=nativeSavedStoryBranch(
        object,read(route.eventScriptName)
      );
      expect(saved,`slot ${slot}`).toMatchObject({
        cursor:mode4Cursors.get(slot),branch:{segment:0,branch:0}
      });
    }
  });
});
