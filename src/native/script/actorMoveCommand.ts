import {defineNativeFunction} from '../registry';
import {
  nativeFindLivingActorByUnitId,type NativeBattleActorRecord
} from '../functions/battleActorUtility';
import {nativeRecordByte0c} from '../functions/accessors';
import {nativeConfigByte04,type NativeRecord} from '../functions/recordFields';
import {nativeReadFirstDwordActor} from '../functions/miscNativeFunctions';
import {
  nativeQueryObjectClass,type NativeCharacterRecordHost
} from '../functions/wrapperFunctions';
import {
  nativeBattleCellToClient,nativeClientCellToBattleCell
} from '../functions/camera';
import {
  nativeBeginPresentationFrame,nativeEndPresentationFrame,
  type NativeFrameNestingState
} from '../functions/frameResource';

export interface NativeActorMoveCommand {
  unitId:number;
  x:number;
  y:number;
  direction:number;
}

export interface NativeActorMoveContext {
  battleStateIsThree:boolean;
  actorIdAtSlot(slot:number):number|undefined;
  statusClassAtSlot(slot:number):number|undefined;
}

export interface NativeActorMoveResult {
  status:0|1|5;
  command?:NativeActorMoveCommand;
}

/**
 * Original 0x41591C scripted actor movement target resolution.
 *
 * The EEX parameter reader preserves missing parameters as 0x8000/0x80000000,
 * so those values must reach this function instead of being defaulted.
 */
export const nativeEexActorMoveCommand=defineNativeFunction(
  {
    address:'0x0041591C',
    name:'FUN_0041591c',
    evidence:'docs/native-main/pseudocode/0041591c.c'
  },
  (modeValue:number,actorValue:number,actorIndexValue:number,
    x:number,y:number,direction:number,context:NativeActorMoveContext):
    NativeActorMoveResult=>{
    if((modeValue&0xffff)===0x8000
      ||(actorValue&0xffff)===0x8000
      ||(x>>>0)===0x80000000
      ||(y>>>0)===0x80000000
      ||(direction>>>0)===0x80000000
      ||(actorIndexValue&0xffff)===0x8000){
      return {status:5};
    }

    const mode=(modeValue&0xffff)===0xffff?0:modeValue&0xffff;
    const targetDirection=(direction&0xffff)===0xffff?2:direction&255;
    if(!context.battleStateIsThree)return {status:1};

    let unitId=0xffff;
    if(mode===1&&(actorIndexValue>>>0)<15){
      if(context.statusClassAtSlot(actorIndexValue)===3){
        unitId=context.actorIdAtSlot(actorIndexValue)??0xffff;
      }
    }else if(mode===0){
      unitId=actorValue&0xffff;
    }

    if(unitId===0xffff)return {status:1};
    return {
      status:1,
      command:{unitId,x:x&255,y:y&255,direction:targetDirection}
    };
  }
);

export interface NativeScriptedMovePresentationHost
  extends NativeCharacterRecordHost {
  configRecords:readonly NativeRecord[];
  battleRecords:readonly NativeBattleActorRecord[];
  view:NativeRecord;
  frame:NativeFrameNestingState;
  beginPresentation():void;
  endPresentation():void;
  waitTicks?(ticks:number):void|Promise<void>;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x4573C1 presentation-transition eligibility. Actor types
 * 0xA2..0xA9 always transition; other types transition only for character
 * class bytes 0x31/0x32.
 */
export const nativeActorTransitionEligibility4573c1=defineNativeFunction(
  {
    address:'0x004573C1',name:'FUN_004573c1',
    evidence:'docs/native-main/pseudocode/004573c1.c'
  },
  (
    actor:{bytes:Uint8Array},host:NativeCharacterRecordHost
  ):0|1=>{
    const type=nativeReadFirstDwordActor(actor)>>>0;
    const characterClass=nativeQueryObjectClass(actor,host)&0xff;
    if(0xa2<=type&&type<=0xa9)return 1;
    return characterClass===0x31||characterClass===0x32?1:0;
  }
);

function dword(record:NativeRecord,offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError(`Native scripted-move dword +0x${offset.toString(16)} is missing`);
  }
  return (
    record.bytes[offset]|(record.bytes[offset+1]<<8)
    |(record.bytes[offset+2]<<16)|(record.bytes[offset+3]<<24)
  )>>>0;
}

/**
 * Original 0x4570EE scripted-move presentation. Status class 1 searches the
 * native 0x492F90 configuration table, applies the target pair through
 * 0x442B03, then chooses the direct refresh or the twelve-slice transition.
 */
export const nativePresentScriptedActorMove=defineNativeFunction(
  {
    address:'0x004570EE',
    name:'FUN_004570ee',
    evidence:
      'docs/native-main/pseudocode/004570ee.c; indexed resources, audio, ' +
      'clock and final surface rendering remain host sinks'
  },
  async (
    unitId:number,
    host:NativeScriptedMovePresentationHost
  ):Promise<number>=>{
    const actor=nativeFindLivingActorByUnitId(unitId,host.battleRecords);
    if(!actor||nativeRecordByte0c(actor)!==1)return 0xffffffff;

    let config:NativeRecord|undefined;
    for(let slot=0;slot<0x73;slot++){
      const candidate=host.configRecords[slot];
      if(candidate&&dword(candidate,0)===(unitId>>>0)){
        config=candidate;
        break;
      }
    }
    if(!config)return 0xffffffff;

    let pair=dword(config,4)&0xffff;
    const presentationFlag=dword(config,8)&8;
    const transition=nativeActorTransitionEligibility4573c1(actor,host);
    if(transition===0){
      host.call(
        '442b03',actor,pair&0xff,(pair>>>8)&0xff,presentationFlag,0
      );
      pair=actor.bytes[6]!|(actor.bytes[7]!<<8);
      host.call('45503f',0x004b4250,pair&0xff,(pair>>>8)&0xff);
      host.call('47467a',0x004b69b0,0x0f,1);
      host.call('45503f',0x004b4250,pair&0xff,(pair>>>8)&0xff);
      host.call('43fcc9',actor);
    }else{
      host.call('45503f',0x004b4250,pair&0xff,(pair>>>8)&0xff);
      nativeBeginPresentationFrame(host.frame,{
        beginLayer:()=>host.beginPresentation(),
        endLayer:()=>host.endPresentation()
      });
      host.call(
        '442b03',actor,pair&0xff,(pair>>>8)&0xff,presentationFlag,0
      );
      pair=actor.bytes[6]!|(actor.bytes[7]!<<8);
      const client=nativeBattleCellToClient(host.view,pair);
      const cell=nativeClientCellToBattleCell(host.view,pair);
      const actorSlot=nativeConfigByte04(actor);
      const art=host.call('43e572',actorSlot);
      host.call('47467a',0x004b69b0,0x2a,1);
      for(let slice=4;slice<0x31;slice+=4){
        const scratch=host.call('40e090',0x004ae4c8);
        host.call('47fd13',scratch,0x900,0);
        const source=host.call(
          '47fa40',0x004ae4c8,(0x30-slice)*0x30,0,4
        );
        host.call('47fcfd',art,source,slice*0x30);
        nativeBeginPresentationFrame(host.frame,{
          beginLayer:()=>host.beginPresentation(),
          endLayer:()=>host.endPresentation()
        });
        host.call('4036f9',cell.x,cell.y);
        const surface=host.call('47fa40',0x004ae4c8,0,0,4);
        host.call(
          '45137c',client.x,client.y,0x30,0x30,actorSlot,surface
        );
        nativeEndPresentationFrame(host.frame,{
          beginLayer:()=>host.beginPresentation(),
          endLayer:()=>host.endPresentation()
        });
        if(slice===4){
          nativeEndPresentationFrame(host.frame,{
            beginLayer:()=>host.beginPresentation(),
            endLayer:()=>host.endPresentation()
          });
        }
        host.call('403340',0x004b1b18,1);
        await host.waitTicks?.(1);
        host.call('42c4e0');
      }
    }
    host.call('44a88a',0x004b3d08);
    host.call('403340',0x004b1b18,4);
    await host.waitTicks?.(4);
    host.call('42c4e0');
    return 1;
  }
);
