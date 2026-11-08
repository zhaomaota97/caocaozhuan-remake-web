/**
 * UI palette values used by 0x463BAD/0x464599/0x4646AF. The native loader
 * copies the high nibble of each PMPALET component into DAT_00497770 and
 * 0x40AA39 expands that byte with `value << 4`. The final list surface then
 * passes through the 48x48 brush remap in 0x40AA39/0x40AD27, so these are the
 * solid palette-expansion fallbacks rather than final tiled pixels.
 */
export const NATIVE_UI_LIST_THEME={
  source:
    'PMPALET.E5; 0x463BAD/0x464599/0x4646AF; live resource-325 captures; ' +
    'live dialog HDC palette from GetCurrentObject(OBJ_PAL)',
  normalEvenBackground:0x1000013,
  normalOddBackground:0x1000015,
  normalEvenText:0x100001e,
  normalOddText:0,
  selectedBackground:0x10000aa,
  selectedUnavailableBackground:0x1000014,
  unavailableText:0x1000018,
  unaffordableCost:0x80,
  colors:{
    0x13:'#e0e0e0',
    0x15:'#c0c0c0',
    0x1e:'#202020',
    0x24:'#f09020',
    0x26:'#f06000',
    0x3d:'#0000a0',
    0x5b:'#009000',
    0x75:'#704080',
    0x18:'#909090',
    0x14:'#d0d0d0',
    0xaa:'#901060'
  },
  separators:{even:'#c0c0c0',odd:'#a4a0a0'}
} as const;

export const NATIVE_UI_LIST_SURFACE={
  sourceCapture:
    'docs/reverse-engineering/native-live-ui-states-20261025/native-dialog-1457-list-{normal,selected,selected-unavailable}.png',
  phaseSource:'native-system-face-pattern.json',
  normalEven:{
    20:[255,255,255],21:[244,244,244],22:[224,224,224]
  },
  normalOdd:{
    20:[226,226,226],21:[209,209,209],22:[192,192,192]
  },
  selected:{
    20:[18,113,170],21:[17,104,157],22:[16,96,144]
  },
  saveSelected:{
    20:[189,56,37],21:[174,52,34],22:[160,48,32]
  },
  unavailableSelected:{
    20:[245,245,245],21:[226,226,226],22:[208,208,208]
  }
} as const;

export function nativeUiListCssColor(value:number):string{
  if((value&0x1000000)!==0){
    const index=(value&0xff) as keyof typeof NATIVE_UI_LIST_THEME.colors;
    const color=NATIVE_UI_LIST_THEME.colors[index];
    if(color===undefined){
      throw new RangeError(
        `Unmapped native UI palette index 0x${(value&0xff).toString(16)}`
      );
    }
    return color;
  }
  const red=value&0xff;
  const green=(value>>>8)&0xff;
  const blue=(value>>>16)&0xff;
  return `rgb(${red},${green},${blue})`;
}
