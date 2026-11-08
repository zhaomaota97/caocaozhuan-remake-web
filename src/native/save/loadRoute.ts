import {nativeRuntimeModeIsThree} from '../functions/accessors';
import {nativeReadCommonRecord} from '../functions/items';
import {
  nativeInstallScriptHeader410273,type NativeScriptHeaderState
} from '../functions/scriptQueueAdvance';
import {
  parseEexBranches,parseEexBranchProgram,
  type EexBranch,EexBranchProgram
} from '../script/eex';
import {nativeCurrentEexFileName} from '../functions/scriptQueueAdvance';

export interface NativeSaveLoadRoute {
  battle:boolean;
  mode:number;
  mapId:number;
  eventSelector:number;
  eventScriptName:string;
}

/**
 * Original 0x41AD06 dispatch. The D-partition mode byte at +0x2DA is copied
 * to DAT_004AC63C; 0x40B922 reads the S battle partition only when it is 3.
 * Common-record byte +7 (serialized D +0x3E) drives 0x417ED2.
 */
export function nativeSaveLoadRoute(data:Uint8Array):NativeSaveLoadRoute{
  if(data.length<0x2dc)throw new RangeError('Native D partition is truncated');
  const mode=data[0x2da]!;
  const battle=nativeRuntimeModeIsThree({bytes:data.subarray(0x2da,0x2db)});
  const mapId=battle?0:mode===4?data[3]!:data[4]!;
  const eventSelector=data[0x3e]!;
  const common={bytes:new Uint8Array(0x2a8)};
  nativeReadCommonRecord(common,data.subarray(0x32,0x32+654));
  return {
    battle,mode,mapId,eventSelector,
    eventScriptName:nativeCurrentEexFileName(common.bytes)
  };
}

export interface NativeSavedStoryBranch {
  cursor:number;
  branch:EexBranch;
  program:EexBranchProgram;
}

/**
 * Reinstalls the saved EEX header through 0x410273. A mode-2 save resumes the
 * branch containing the saved cursor; mode-4 saves store the zero queue state
 * and therefore begin at the script's first segment/branch.
 */
export function nativeSavedStoryBranch(
  scenarioObject:{bytes:Uint8Array},script:Uint8Array
):NativeSavedStoryBranch|undefined{
  const state:NativeScriptHeaderState={
    bytes:scenarioObject.bytes.slice(),bufferHandle:undefined
  };
  const installed=nativeInstallScriptHeader410273(
    state,script,{
      free:()=>{},ddeConnection:()=>undefined,
      ddeTransaction:()=>0,
      entryDword:(buffer,offset,index)=>new DataView(
        buffer.buffer,buffer.byteOffset,buffer.byteLength
      ).getUint32(offset+index*4,true)
    },script.buffer
  );
  if(installed===0)return undefined;
  const cursor=new DataView(
    state.bytes.buffer,state.bytes.byteOffset+0x0c,4
  ).getUint32(0,true);
  const branches=parseEexBranches(script);
  const branch=branches.find(row=>cursor>=row.payloadOffset
    &&cursor<row.payloadOffset+row.size)
    ??branches.find(row=>row.segment===0&&row.branch===0)
    ??branches[0];
  if(!branch)return undefined;
  return {cursor,branch,program:parseEexBranchProgram(script,branch)};
}
