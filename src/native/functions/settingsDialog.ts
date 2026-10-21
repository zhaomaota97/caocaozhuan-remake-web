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
