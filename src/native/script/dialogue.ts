import type {EexCommandParameter} from './eex';
import {defineNativeFunction} from '../registry';

export interface NativeDialogueSegment {speakerToken?:string;speakerId?:number;text:string;}

/** Original opcode 20 handler 0x413661 after its string parameter is read. */
export function parseNativeDialogueSegments(raw:Uint8Array|string):NativeDialogueSegment[]{
  const input=typeof raw==='string'?raw:new TextDecoder('gbk').decode(raw);
  const segments:NativeDialogueSegment[]=[];
  for(const chunk of input.split(/\n(?=&)/g)){
    if(chunk.startsWith('&')){
      const match=/^&([^\n\r]*)(?:\r?\n)?([\s\S]*)$/.exec(chunk);
      if(!match)continue;
      const token=match[1].trim();
      segments.push(/^\d+$/.test(token)?{speakerId:Number(token),text:match[2]}:{speakerToken:token,text:match[2]});
    }else if(chunk.length)segments.push({text:chunk});
  }
  return segments;
}

export interface NativeDialogueResult {
  status:1|5;
  segments:NativeDialogueSegment[];
}

/** Original 0x413661 opcode 20 dialogue parser and speaker resolution. */
export const nativeEexDialogueHandler=defineNativeFunction(
  {address:'0x00413661',name:'FUN_00413661',evidence:'docs/native-main/pseudocode/00413661.c'},
  (raw:number|Uint8Array):NativeDialogueResult=>
    typeof raw==='number'
      ?{status:5,segments:[]}
      :{status:1,segments:parseNativeDialogueSegments(raw)}
);

export function dialogueParameter(parameters:EexCommandParameter[]):NativeDialogueSegment[]{
  const parameter=parameters.find(row=>row.tag===5);
  return parameter?nativeEexDialogueHandler(parameter.value).segments:[];
}

