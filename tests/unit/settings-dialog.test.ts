import {expect,it} from 'vitest';
import {
  NATIVE_DIALOGUE_PATTERN_LABELS,nativeCommitEnvironmentSettings,
  nativeDialoguePatternLabel,nativeInitializeEnvironmentSettings
} from '../../src/native/functions/settingsDialog';

it('uses the five native dialogue-pattern strings',()=>{
  expect(NATIVE_DIALOGUE_PATTERN_LABELS).toEqual([
    '\u82b1\u8272\uff11','\u82b1\u8272\uff12','\u82b1\u8272\uff13',
    '\u82b1\u8272\uff14','\u65e0'
  ]);
  expect(nativeDialoguePatternLabel(0)).toBe('\u82b1\u8272\uff11');
  expect(nativeDialoguePatternLabel(3)).toBe('\u82b1\u8272\uff14');
  expect(nativeDialoguePatternLabel(4)).toBe('\u65e0');
  expect(nativeDialoguePatternLabel(99)).toBe('\u65e0');
});

it('preserves native environment checkbox and speed-group ordering',()=>{
  const calls:string[]=[];
  const state={
    sound:false,music:true,autoMaximize:true,autoMinimap:false,
    keepDialogueOpen:true,movementSpeed:0,messageSpeed:2,dialoguePattern:3
  };
  nativeInitializeEnvironmentSettings(state,{
    setCheck:(id,checked)=>calls.push(`check:${id}:${checked}`),
    setRadio:(id,checked)=>calls.push(`radio:${id}:${checked}`),
    clearCombo:()=>calls.push('combo:clear'),
    addCombo:text=>calls.push(`combo:add:${text}`),
    selectCombo:index=>calls.push(`combo:select:${index}`)
  });
  expect(calls.slice(0,5)).toEqual([
    'check:1036:true','check:1037:false','check:1038:true',
    'check:1005:false','check:1006:true'
  ]);
  expect(calls).toContain('radio:1035:false');
  expect(calls).toContain('radio:1033:true');
  expect(calls).toContain('radio:1034:true');
  expect(calls).toContain('radio:1040:false');
  expect(calls.slice(-7)).toEqual([
    'combo:clear','combo:add:花色１','combo:add:花色２',
    'combo:add:花色３','combo:add:花色４','combo:add:无',
    'combo:select:3'
  ]);
});

it('commits the grouped controls back to native speed values',()=>{
  const checks=new Set([1036,1035,1040]);
  const seen:any[]=[];
  nativeCommitEnvironmentSettings({
    sound:true,music:true,autoMaximize:false,autoMinimap:false,
    keepDialogueOpen:false,movementSpeed:1,messageSpeed:1,dialoguePattern:0
  },{
    isChecked:id=>checks.has(id),
    apply:state=>seen.push(state)
  });
  expect(seen[0]).toMatchObject({
    sound:false,music:true,autoMaximize:false,autoMinimap:false,
    keepDialogueOpen:false,messageSpeed:0,movementSpeed:2
  });
});
