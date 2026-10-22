import {expect,it} from 'vitest';
import {
  NATIVE_DIALOGUE_PATTERN_LABELS,nativeCommitEnvironmentSettings,
  nativeDialoguePatternLabel,nativeInitializeEnvironmentSettings,
  nativeApplyEnvironmentCheckboxFlag,nativeEnvironmentCheckboxChecked,
  nativeEnvironmentSettingsDialogProc,nativeLaunchEnvironmentSettings,
  nativeSetEnvironmentCheckbox,type NativeEnvironmentSettingsDialogHost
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

it('preserves 0x41B8AF/CF checkbox messages and 0x41B8EF flag writes',()=>{
  const calls:number[]=[];
  const host={
    getControl:(_window:unknown,id:number)=>id,
    sendMessage:(_control:unknown,message:number,wParam:number)=>{
      calls.push(message,wParam);
      return message===0xf0?1:0;
    }
  };
  expect(nativeEnvironmentCheckboxChecked('control',host)).toBe(true);
  nativeSetEnvironmentCheckbox('control',2,host);
  expect(calls).toEqual([0xf0,0,0xf1,1]);

  const common={bytes:Uint8Array.of(0,0)};
  nativeApplyEnvironmentCheckboxFlag(common,'dialog',0x560,8,host);
  expect(new DataView(common.bytes.buffer).getUint16(0,true)).toBe(8);
  host.sendMessage=()=>0;
  nativeApplyEnvironmentCheckboxFlag(common,'dialog',0x560,8,host);
  expect(new DataView(common.bytes.buffer).getUint16(0,true)).toBe(0);
});

it('dispatches the 0x41BADD settings dialog messages and combo logo state',()=>{
  const calls:string[]=[];let combo=3;
  const initHost={
    setCheck:(id:number,value:boolean)=>calls.push(`check:${id}:${value}`),
    setRadio:(id:number,value:boolean)=>calls.push(`radio:${id}:${value}`),
    clearCombo:()=>calls.push('combo:clear'),
    addCombo:(text:string)=>calls.push(`combo:add:${text}`),
    selectCombo:(index:number)=>calls.push(`combo:select:${index}`)
  };
  const host:NativeEnvironmentSettingsDialogHost={
    getControl:()=>'control',
    sendMessage:()=>0,
    apply:()=>calls.push('apply'),
    comboSelection:()=>{calls.push('combo:current');return combo;},
    endDialog:(_window,result)=>calls.push(`end:${result}`),
    invalidate:(_window,_rect,erase)=>calls.push(`invalidate:${erase}`),
    update:()=>calls.push('update'),
    mainWindow:()=> 'main',
    mapNameWindow:()=> 'map',
    turnNameWindow:()=> 'turn',
    smallMapWindow:()=> 'small',
    temporarySurface:()=>({surface:'temporary',mainWindow:'main'}),
    drawing:{
      systemColor:index=>index,
      drawBackground:()=>calls.push('background'),
      drawFrame:()=>calls.push('frame'),
      drawFrameExtra:()=>calls.push('frame-extra'),
      drawPanel:()=>calls.push('panel')
    },
    temporary:{
      setParent:(window,parent)=>calls.push(`parent:${window}:${parent}`),
      selectSurface:index=>calls.push(`surface:${index}`),
      setMode:mode=>calls.push(`mode:${mode}`),
      drawPanel:(x,y)=>calls.push(`temporary-panel:${x}:${y}`)
    },
    ...initHost,
    isChecked:()=>true
  };
  const state={
    sound:true,music:true,autoMaximize:true,autoMinimap:false,
    keepDialogueOpen:true,movementSpeed:1,messageSpeed:1,dialoguePattern:3
  };
  const logoMode={value:0};
  const logoHost={
    logoBuffer:{bytes:new Uint8Array(128000)},
    load:()=>undefined,
    closeHandle:()=>true,
    loadSvcmn:()=>new Uint8Array(0x6c),
    writeSvcmn:()=>undefined
  };
  expect(nativeEnvironmentSettingsDialogProc(
    state,'dialog',0x110,0,0,host,logoMode,logoHost
  )).toBe(1);
  expect(calls).toContain('check:1036:true');
  expect(calls).toContain('combo:select:3');

  calls.length=0;
  nativeEnvironmentSettingsDialogProc(
    state,'dialog',0x111,1,0,host,logoMode,logoHost
  );
  expect(calls).toEqual(['apply','end:1']);

  calls.length=0;
  nativeEnvironmentSettingsDialogProc(
    state,'dialog',0x111,0x5d0|(9<<16),0,host,logoMode,logoHost
  );
  expect(calls).toEqual(['invalidate:true','update']);

  calls.length=0;
  nativeEnvironmentSettingsDialogProc(
    state,'dialog',0x2b,0,'draw',host,logoMode,logoHost
  );
  expect(calls).toEqual(['combo:current','panel']);
  expect(logoMode.value).toBe(0);

  calls.length=0;
  nativeLaunchEnvironmentSettings({
    openEnvironmentSettingsDialog:()=>calls.push('launch')
  });
  expect(calls).toEqual(['launch']);
});
