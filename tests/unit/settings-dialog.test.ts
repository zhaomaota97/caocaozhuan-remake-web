import {expect,it} from 'vitest';
import {
  NATIVE_DIALOGUE_PATTERN_LABELS,nativeDialoguePatternLabel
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
