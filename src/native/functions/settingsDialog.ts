import {defineNativeFunction} from '../registry';
import {nativeRefreshBattleHud} from './battleHud';
import {
  nativeSetLogoMode,type NativeLogoModeHost,type NativeLogoModeState
} from './dataInitialization';
import {
  nativeClearCommonFlagBits,nativeSetCommonFlagBits,
  type NativeCommonRecord
} from './items';
import {
  nativeDrawSystemBackground,nativeDrawSystemFrame,
  nativeDrawSystemFrameExtra,nativeDrawSystemPanel,
  nativeRefreshTemporarySurface,type NativeSystemDrawingHost,
  type NativeTemporarySurfaceHost,type NativeTemporarySurfaceState
} from './uiDrawingWrappers';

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

export interface NativeEnvironmentSettingsState {
  sound:boolean;
  music:boolean;
  autoMaximize:boolean;
  autoMinimap:boolean;
  keepDialogueOpen:boolean;
  movementSpeed:number;
  messageSpeed:number;
  dialoguePattern:number;
}

/** Control/property pairs from 0x48B4D0 in original 0x41BDB1 order. */
export const NATIVE_ENVIRONMENT_CHECKBOXES=[
  {id:1036,property:'music'},
  {id:1037,property:'sound'},
  {id:1038,property:'autoMaximize'},
  {id:1005,property:'autoMinimap'},
  {id:1006,property:'keepDialogueOpen'}
] as const;

/**
 * Control arrays from 0x48B4F8 and 0x48B508. Native speed values are
 * `0=fast`, `1=normal`, `2=slow`.
 */
export const NATIVE_MESSAGE_SPEED_CONTROLS=[1035,1043,1033] as const;
export const NATIVE_MOVEMENT_SPEED_CONTROLS=[1034,1044,1040] as const;

export interface NativeEnvironmentInitHost {
  setCheck(controlId:number,checked:boolean):void;
  setRadio(controlId:number,checked:boolean):void;
  clearCombo():void;
  addCombo(text:string):void;
  selectCombo(index:number):void;
}

/** Original 0x41BDB1 environment-settings initialization. */
export const nativeInitializeEnvironmentSettings=defineNativeFunction(
  {
    address:'0x0041BDB1',
    name:'FUN_0041bdb1',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0041bdb1.c'
  },
  (
    state:NativeEnvironmentSettingsState,
    host:NativeEnvironmentInitHost
  ):void=>{
    for(const checkbox of NATIVE_ENVIRONMENT_CHECKBOXES){
      host.setCheck(checkbox.id,state[checkbox.property]);
    }
    for(let index=0;index<NATIVE_MESSAGE_SPEED_CONTROLS.length;index++){
      host.setRadio(
        NATIVE_MESSAGE_SPEED_CONTROLS[index]!,
        state.messageSpeed===index
      );
    }
    for(let index=0;index<NATIVE_MOVEMENT_SPEED_CONTROLS.length;index++){
      host.setRadio(
        NATIVE_MOVEMENT_SPEED_CONTROLS[index]!,
        state.movementSpeed===index
      );
    }
    host.clearCombo();
    for(const label of NATIVE_DIALOGUE_PATTERN_LABELS)host.addCombo(label);
    host.selectCombo(state.dialoguePattern);
  }
);

export interface NativeEnvironmentCommitHost {
  isChecked(controlId:number):boolean;
  apply(state:NativeEnvironmentSettingsState):void;
}

/** Original 0x41B92D environment-settings commit. */
export const nativeCommitEnvironmentSettings=defineNativeFunction(
  {
    address:'0x0041B92D',
    name:'FUN_0041b92d',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0041b92d.c'
  },
  (
    state:NativeEnvironmentSettingsState,
    host:NativeEnvironmentCommitHost
  ):void=>{
    const next={...state};
    for(const checkbox of NATIVE_ENVIRONMENT_CHECKBOXES){
      next[checkbox.property]=host.isChecked(checkbox.id);
    }
    const messageIndex=NATIVE_MESSAGE_SPEED_CONTROLS.findIndex(
      id=>host.isChecked(id)
    );
    if(messageIndex>=0)next.messageSpeed=messageIndex;
    const movementIndex=NATIVE_MOVEMENT_SPEED_CONTROLS.findIndex(
      id=>host.isChecked(id)
    );
    if(movementIndex>=0)next.movementSpeed=movementIndex;
    host.apply(next);
  }
);

export interface NativeControlMessageHost {
  getControl(window:unknown,controlId:number):unknown;
  sendMessage(
    control:unknown,message:number,wParam:number,lParam:number
  ):number;
}

/** Original 0x41B8AF BM_GETCHECK predicate. */
export const nativeEnvironmentCheckboxChecked=defineNativeFunction(
  {
    address:'0x0041B8AF',
    name:'FUN_0041b8af',
    evidence:'docs/native-main/pseudocode/0041b8af.c'
  },
  (control:unknown,host:NativeControlMessageHost):boolean=>
    host.sendMessage(control,0x00f0,0,0)===1
);

/** Original 0x41B8CF BM_SETCHECK wrapper. */
export const nativeSetEnvironmentCheckbox=defineNativeFunction(
  {
    address:'0x0041B8CF',
    name:'FUN_0041b8cf',
    evidence:'docs/native-main/pseudocode/0041b8cf.c'
  },
  (control:unknown,checked:number,host:NativeControlMessageHost):void=>{
    host.sendMessage(control,0x00f1,checked!==0?1:0,0);
  }
);

/** Original 0x41B8EF checkbox-to-common-record flag update. */
export const nativeApplyEnvironmentCheckboxFlag=defineNativeFunction(
  {
    address:'0x0041B8EF',
    name:'FUN_0041b8ef',
    evidence:'docs/native-main/pseudocode/0041b8ef.c'
  },
  (
    record:NativeCommonRecord,window:unknown,controlId:number,mask:number,
    host:NativeControlMessageHost
  ):void=>{
    const control=host.getControl(window,controlId);
    if(nativeEnvironmentCheckboxChecked(control,host)){
      nativeSetCommonFlagBits(record,mask);
    }else{
      nativeClearCommonFlagBits(record,mask);
    }
  }
);

export interface NativeEnvironmentSettingsDialogHost
  extends NativeControlMessageHost,NativeEnvironmentInitHost,
    NativeEnvironmentCommitHost {
  readonly drawing:NativeSystemDrawingHost;
  readonly temporary:NativeTemporarySurfaceHost;
  comboSelection(window:unknown,controlId:number):number;
  endDialog(window:unknown,result:number):void;
  invalidate(window:unknown,rect:null,erase:boolean):void;
  update(window:unknown):void;
  mainWindow():unknown;
  mapNameWindow():unknown;
  turnNameWindow():unknown;
  smallMapWindow():unknown;
  temporarySurface():NativeTemporarySurfaceState;
}

/**
 * Original 0x41BADD KANKYOU dialog procedure.
 *
 * Control ownership, rendering and message pumping are host sinks. The native
 * message dispatch order, combo state restoration and logo-mode selection stay
 * in this function.
 */
export const nativeEnvironmentSettingsDialogProc=defineNativeFunction(
  {
    address:'0x0041BADD',
    name:'FUN_0041badd',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0041badd.c'
  },
  (
    state:NativeEnvironmentSettingsState,window:unknown,message:number,
    wParam:number,lParam:unknown,
    host:NativeEnvironmentSettingsDialogHost,
    logoMode:NativeLogoModeState,logoHost:NativeLogoModeHost
  ):number=>{
    const withComboLogo=(draw:()=>void)=>{
      const previous=nativeSetLogoMode(
        logoMode,host.comboSelection(window,0x05d0),0,logoHost
      );
      draw();
      nativeSetLogoMode(logoMode,previous,0,logoHost);
    };
    if(message<0x111){
      if(message===0x110){
        nativeInitializeEnvironmentSettings(state,host);
        return 1;
      }
      if(message!==0x2b)return 0;
      withComboLogo(()=>nativeDrawSystemPanel(lParam,1,null,host.drawing));
    }else if(message<0x136){
      if(message===0x135){
        withComboLogo(()=>nativeDrawSystemFrameExtra(
          wParam,lParam,1,null,null,host.drawing
        ));
      }else if(message===0x111){
        const control=wParam&0xffff;
        if(control===1){
          nativeCommitEnvironmentSettings(state,host);
          host.endDialog(window,1);
        }else if(control===2){
          host.endDialog(window,1);
        }else if(control===0x05d0&&(wParam>>>16)===9){
          host.invalidate(window,null,true);
          host.update(window);
        }
      }
    }else if(message<0x310){
      withComboLogo(()=>{
        if(message===0x30f){
          nativeRefreshTemporarySurface(
            host.temporarySurface(),window,host.temporary
          );
        }else if(message===0x136){
          nativeDrawSystemBackground(wParam,lParam,1,null,host.drawing);
        }else if(message===0x138){
          nativeDrawSystemFrame(wParam,lParam,1,null,host.drawing);
        }
      });
    }else if(message===0x311){
      nativeRefreshBattleHud({
        target:window,
        mainWindow:host.mainWindow(),
        mapName:host.mapNameWindow(),
        turnName:host.turnNameWindow(),
        smallMap:host.smallMapWindow(),
        dependencies:{
          invalidate:target=>host.invalidate(target,null,true),
          update:target=>host.update(target)
        }
      });
    }
    return 0;
  }
);

export interface NativeEnvironmentDialogLaunchHost {
  openEnvironmentSettingsDialog():void;
}

/** Original 0x41BF43 KANKYOU modal launcher. */
export const nativeLaunchEnvironmentSettings=defineNativeFunction(
  {
    address:'0x0041BF43',
    name:'FUN_0041bf43',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0041bf43.c'
  },
  (host:NativeEnvironmentDialogLaunchHost):void=>{
    host.openEnvironmentSettingsDialog();
  }
);
