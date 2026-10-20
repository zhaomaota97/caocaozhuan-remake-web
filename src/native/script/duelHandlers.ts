import {defineNativeFunction} from '../registry';
import {nativeCopyEexText} from './eex';

export type NativeDuelCommand =
  | {kind:'begin';first:number;second:number}
  | {kind:'line';pane:number;text:Uint8Array;mode:number}
  | {kind:'flush'}
  | {kind:'select';pane:number}
  | {kind:'step';pane:number;mode:number}
  | {kind:'pose';pane:number;value:number;mode:number}
  | {kind:'control';pane:number;value:number;mode:number}
  | {kind:'end'};

export interface NativeDuelResult {
  status:0|1|5;
  command?:NativeDuelCommand;
}

/** Original 0x417535 duel actor pair setup. */
export const nativeDuelBegin=defineNativeFunction(
  {address:'0x00417535',name:'FUN_00417535',evidence:'docs/native-main/pseudocode/00417535.c'},
  (firstValue:number,secondValue:number):NativeDuelResult=>{
    if((firstValue&0xffff)===0x8000||(secondValue&0xffff)===0x8000)return {status:5};
    const first=firstValue&0xffff,second=secondValue&0xffff;
    return first<0x200&&second<0x200&&first!==second
      ?{status:1,command:{kind:'begin',first,second}}
      :{status:0};
  }
);

/** Original 0x4175FC duel text queue. */
export const nativeDuelLine=defineNativeFunction(
  {address:'0x004175FC',name:'FUN_004175fc',evidence:'docs/native-main/pseudocode/004175fc.c'},
  (paneValue:number,text:number|Uint8Array,modeValue:number):NativeDuelResult=>{
    if((paneValue&0xffff)===0x8000||typeof text==='number'||(modeValue&0xffff)===0x8000){
      return {status:5};
    }
    return {
      status:1,
      command:{kind:'line',pane:paneValue&0xffff,text:nativeCopyEexText(text),mode:modeValue&255}
    };
  }
);

/** Original 0x4176A8 duel text flush. */
export const nativeDuelFlush=defineNativeFunction(
  {address:'0x004176A8',name:'FUN_004176a8',evidence:'docs/native-main/pseudocode/004176a8.c'},
  ():NativeDuelResult=>({status:1,command:{kind:'flush'}})
);

/** Original 0x4176BC duel actor display selection. */
export const nativeDuelSelect=defineNativeFunction(
  {address:'0x004176BC',name:'FUN_004176bc',evidence:'docs/native-main/pseudocode/004176bc.c'},
  (paneValue:number):NativeDuelResult=>
    (paneValue&0xffff)===0x8000
      ?{status:5}
      :{status:1,command:{kind:'select',pane:paneValue&0xffff}}
);

/** Original 0x417701 duel text display. */
export const nativeDuelText=defineNativeFunction(
  {address:'0x00417701',name:'FUN_00417701',evidence:'docs/native-main/pseudocode/00417701.c'},
  (paneValue:number,text:number|Uint8Array,modeValue:number):NativeDuelResult=>{
    if((paneValue&0xffff)===0x8000||typeof text==='number'||(modeValue&0xffff)===0x8000){
      return {status:5};
    }
    return {
      status:1,
      command:{kind:'line',pane:paneValue&0xffff,text:nativeCopyEexText(text),mode:modeValue&0xffff}
    };
  }
);

/** Original 0x4177B6 duel step update. */
export const nativeDuelStep=defineNativeFunction(
  {address:'0x004177B6',name:'FUN_004177b6',evidence:'docs/native-main/pseudocode/004177b6.c'},
  (paneValue:number,modeValue:number):NativeDuelResult=>{
    if((paneValue&0xffff)===0x8000||(modeValue&0xffff)===0x8000)return {status:5};
    return {status:1,command:{kind:'step',pane:paneValue&0xffff,mode:modeValue&255}};
  }
);

/** Original 0x417826 duel portrait pose update. */
export const nativeDuelPose=defineNativeFunction(
  {address:'0x00417826',name:'FUN_00417826',evidence:'docs/native-main/pseudocode/00417826.c'},
  (paneValue:number,value:number,modeValue:number):NativeDuelResult=>{
    if((paneValue&0xffff)===0x8000
      ||(value&0xffff)===0x8000
      ||(modeValue&0xffff)===0x8000){
      return {status:5};
    }
    return {
      status:1,
      command:{kind:'pose',pane:paneValue&0xffff,value:value&255,mode:modeValue&0xffff}
    };
  }
);

/** Original 0x4178C6 duel control update. */
export const nativeDuelControl=defineNativeFunction(
  {address:'0x004178C6',name:'FUN_004178c6',evidence:'docs/native-main/pseudocode/004178c6.c'},
  (paneValue:number,value:number,modeValue:number):NativeDuelResult=>{
    if((paneValue&0xffff)===0x8000
      ||(value&0xffff)===0x8000
      ||(modeValue&0xffff)===0x8000){
      return {status:5};
    }
    return {
      status:1,
      command:{kind:'control',pane:paneValue&0xffff,value:value&255,mode:modeValue&0xffff}
    };
  }
);

/** Original 0x4175E8 duel presentation teardown. */
export const nativeDuelEnd=defineNativeFunction(
  {address:'0x004175E8',name:'FUN_004175e8',evidence:'docs/native-main/pseudocode/004175e8.c'},
  ():NativeDuelResult=>({status:1,command:{kind:'end'}})
);
