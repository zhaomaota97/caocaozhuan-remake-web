import {defineNativeFunction} from '../registry';

export const NATIVE_DIALOGUE_PATTERN_LABELS=[
  '\u82b1\u8272\uff11',
  '\u82b1\u8272\uff12',
  '\u82b1\u8272\uff13',
  '\u82b1\u8272\uff14',
  '\u65e0'
] as const;

/** Original 0x40AF14 dialogue-pattern ComboBox string lookup. */
export const nativeDialoguePatternLabel=defineNativeFunction(
  {
    address:'0x0040AF14',
    name:'FUN_0040af14',
    evidence:'docs/native-main/pseudocode/0040af14.c'
  },
  (index:number):string=>
    NATIVE_DIALOGUE_PATTERN_LABELS[index]??NATIVE_DIALOGUE_PATTERN_LABELS[4]
);
