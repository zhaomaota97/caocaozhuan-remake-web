import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import templates from '../../data/mappings/native-ui-templates.json';
import {
  nativeBattlePhaseTextMask
} from '../../src/native/functions/glyphAssets';

describe('native UI text renderer',()=>{
  it('keeps active native surfaces off Canvas text layout',()=>{
    const source=readFileSync(
      'src/host/battleCanvas.ts','utf8'
    );
    const legacy=new Set([
      'drawDebugCoordinates',
      'drawNativeUnitInfoLegacy',
      'drawNativeSaveDialogLegacy',
      'drawNativeSettingsLegacy',
      'drawNativePartySetupLegacy'
    ]);
    let method='';
    const offenders:string[]=[];
    for(const [index,line] of source.split(/\r?\n/).entries()){
      const declaration=line.match(
        /^  (?:private |public )?([A-Za-z0-9_]+)\(/
      );
      if(declaration)method=declaration[1]!;
      if(
        (
          line.includes('fillText(')
          ||line.includes('measureText(')
          ||line.includes('.font=')
        )
        &&!legacy.has(method)
      ){
        offenders.push(`${method}:${index+1}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('uses the one native -16px Song face across dialog resources',()=>{
    expect(templates.dialogs.map(dialog=>({
      face:dialog.font.face,
      pointSize:dialog.font.pointSize
    }))).toEqual(templates.dialogs.map(()=>({
      face:'宋体',pointSize:9
    })));
  });

  it('composes the captured 48/64-pixel phase-label masks',()=>{
    for(const size of [48,64]){
      const text=nativeBattlePhaseTextMask('敌军阶段',size);
      expect(text).toMatchObject({width:size*4,height:size});
      expect(text.mask).toHaveLength(Math.ceil(text.width/8)*size);
      expect(text.mask.reduce((sum,value)=>sum+value,0)).toBeGreaterThan(0);
    }
    const title=nativeBattlePhaseTextMask('\u988d\u5ddd\u4e4b\u6218',64);
    expect(title).toMatchObject({width:0x100,height:64});
    expect(title.mask.reduce((sum,value)=>sum+value,0))
      .toBeGreaterThan(1_000);
  });
});
