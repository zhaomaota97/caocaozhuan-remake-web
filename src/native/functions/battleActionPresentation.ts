import {defineNativeFunction} from '../registry';
import {
  nativeEffectShape,nativeRecordByte0c,nativeRecordByte0e,
  nativeUnitFlagMask
} from './accessors';
import {
  nativeFindLivingActorByUnitId,
  nativeUpdateActorMoveCoordinates
} from './battleActorUtility';
import {
  nativeFindBattleActorPlacement,
  nativeRefreshActorFacingPresentation,
  nativeRefreshBattleActorClassPresentation,
  type NativeActorFacingRefreshHost
} from './battleSetup';
import {
  nativeBattleCellToClient,nativeClientCellToBattleCell
} from './camera';
import {nativeFacingBetween,type FacingActor} from './facing';
import {nativeReadFirstDwordActor} from './miscNativeFunctions';
import {
  NATIVE_ITEM_OBTAINED_FORMAT,NATIVE_STRATEGY_NAME_FORMAT,
  nativeMessageTail,type NativeFormattedMessageTail
} from './nativeMessages';
import {nativeMapOccupancyAt,nativeMovementType} from './movement';
import {
  nativeBattleByte0f,nativeClearActorFlag0d,nativeConfigByte04,
  nativeUnitSetByte0f,type NativeRecord
} from './recordFields';
import {nativeSetRecordByte0dBits} from './recordLeaves';

export type NativeBattleActionCallArgument=
  number|NativeRecord|Uint8Array|NativeFormattedMessageTail;

export interface NativeBattleActionPresentationHost
  extends NativeActorFacingRefreshHost {
  battleRecords:readonly NativeRecord[];
  call(address:string,...args:NativeBattleActionCallArgument[]):number;
  waitTicks(ticks:number):void|Promise<void>;
}

function actorAtSlot(
  host:Pick<NativeBattleActionPresentationHost,'battleRecords'>,
  slot:number
):NativeRecord|undefined{
  return host.battleRecords[slot&0xff];
}

function recordDword(record:NativeRecord,offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError(`Native record dword +0x${offset.toString(16)} is missing`);
  }
  return (
    record.bytes[offset]|(record.bytes[offset+1]<<8)
    |(record.bytes[offset+2]<<16)|(record.bytes[offset+3]<<24)
  )>>>0;
}

function writeRecordDword(
  record:NativeRecord,offset:number,value:number
):void{
  if(offset+4>record.bytes.length){
    throw new RangeError(`Native record dword +0x${offset.toString(16)} is missing`);
  }
  for(let index=0;index<4;index++){
    record.bytes[offset+index]=value>>>(index*8);
  }
}

function firstActorByUnitId(
  records:readonly NativeRecord[],
  unitId:number
):NativeRecord|undefined{
  const requested=unitId>>>0;
  for(let slot=0;slot<=0x72;slot++){
    const actor=records[slot];
    if(actor&&nativeReadFirstDwordActor(actor)===requested)return actor;
  }
  return undefined;
}

function facingActor(actor:NativeRecord,slot:number):FacingActor{
  if(actor.bytes.length<0x10){
    throw new RangeError('Native battle actor presentation record is truncated');
  }
  return {
    slot:slot&0xff,
    x:actor.bytes[6]!,
    y:actor.bytes[7]!,
    direction:actor.bytes[0x0f]!
  };
}

function presentationHost(
  host:NativeBattleActionPresentationHost
):NativeActorFacingRefreshHost{
  return {
    actorBySlot:slot=>{
      const actor=actorAtSlot(host,slot);
      return actor?facingActor(actor,slot):undefined;
    },
    actorRecord:slot=>{
      const actor=actorAtSlot(host,slot);
      if(!actor)throw new RangeError(`Native battle actor slot ${slot} is missing`);
      return actor;
    },
    setActorDirection:(slot,direction)=>{
      nativeUnitSetByte0f(host.actorRecord(slot),direction);
    },
    renderClassLayer:host.renderClassLayer
  };
}

async function optionalPresentationSetup(
  host:NativeBattleActionPresentationHost,
  actor:NativeRecord,
  flag:number
):Promise<void>{
  if(flag===0)return;
  host.call('45503f',0x004b4250,actor.bytes[6]!,actor.bytes[7]!);
  host.call('403340',0x004b1b18,8);
  host.call('42c4e0');
  await host.waitTicks(8);
}

async function optionalPresentationWait(
  host:NativeBattleActionPresentationHost,
  flag:number
):Promise<void>{
  if(flag===0)return;
  host.call('403340',0x004b1b18,8);
  host.call('42c4e0');
  await host.waitTicks(8);
}

function refreshActorActionCell(
  host:NativeBattleActionPresentationHost,
  actor:NativeRecord
):void{
  if(!nativeUnitFlagMask(actor,2)||!nativeUnitFlagMask(actor,4)){
    host.call('43fcc9',actor);
    return;
  }
  nativeClearActorFlag0d(actor,6);
  host.call('43fcc9',actor);
  nativeSetRecordByte0dBits(actor,6);
}

/**
 * Original 0x457428. Unit ids resolve against the 115-entry native actor
 * table. Mode 0xFFFF updates the source actor; another id first compares the
 * source render mode with 0x4351DA's source-to-target facing result.
 */
export const nativeUpdateBattleActorPresentation=defineNativeFunction(
  {
    address:'0x00457428',
    name:'FUN_00457428',
    evidence:'docs/native-main/pseudocode/00457428.c'
  },
  async(
    unitId:number,
    targetUnitId:number,
    mode:number,
    refreshTransition:number,
    showSetup:number,
    showCompletion:number,
    host:NativeBattleActionPresentationHost
  ):Promise<void>=>{
    const actor=firstActorByUnitId(host.battleRecords,unitId);
    if(!actor||nativeRecordByte0c(actor)!==2)return;

    const directionOnly=(targetUnitId>>>0)===0xffff;
    const target=directionOnly
      ?undefined
      :firstActorByUnitId(host.battleRecords,targetUnitId);
    if(!directionOnly
      &&(!target||nativeRecordByte0c(target)!==2))return;

    const sourceSlot=nativeConfigByte04(actor);
    const sourceMode=actor.bytes[0x0f]!;
    const targetMode=mode&0xff;

    if(directionOnly){
      if(sourceMode===targetMode)return;
      await optionalPresentationSetup(host,actor,showSetup);
      host.call('47467a',0x004b69b0,6,1);
      nativeUnitSetByte0f(actor,targetMode);
      nativeRefreshActorFacingPresentation(
        sourceSlot,0xff,presentationHost(host)
      );
      refreshActorActionCell(host,actor);
      await optionalPresentationWait(host,showCompletion);
      return;
    }
    if(!target)return;

    const targetSlot=nativeConfigByte04(target);
    const facing=nativeFacingBetween(
      facingActor(actor,sourceSlot),
      facingActor(target,targetSlot),
      false,
      {renderMode:slot=>host.actorRecord(slot).bytes[0x0f]??0}
    )&0xff;
    if(facing===sourceMode)return;

    await optionalPresentationSetup(host,actor,showSetup);
    host.call('47467a',0x004b69b0,6,1);
    nativeRefreshActorFacingPresentation(
      sourceSlot,targetSlot,presentationHost(host)
    );

    if(refreshTransition!==0){
      switch(sourceMode){
        case 0:
          nativeUnitSetByte0f(actor,2);
          break;
        case 1:
          nativeUnitSetByte0f(actor,3);
          nativeRefreshBattleActorClassPresentation(actor,0,host);
          break;
        case 2:
          nativeUnitSetByte0f(actor,0);
          break;
        case 3:
          nativeUnitSetByte0f(actor,1);
          nativeRefreshBattleActorClassPresentation(actor,1,host);
      }
    }

    refreshActorActionCell(host,actor);
    await optionalPresentationWait(host,showCompletion);
  }
);

export interface NativeAttackEffectPresentationHost {
  actorTable:readonly NativeRecord[];
  view:NativeRecord;
  messageText?(pointer:number):Uint8Array;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x4218D6 attack-effect presentation. It selects the class attack
 * resource, updates the target-facing state, varies the render bank by the
 * native presentation mode, draws the projected 64x64 frame and restores the
 * temporary surface after at least twenty milliseconds.
 */
export const nativePresentAttackEffect=defineNativeFunction(
  {
    address:'0x004218D6',
    name:'FUN_004218d6',
    evidence:
      'docs/native-main/pseudocode/004218d6.c; ' +
      'resource allocation and GDI/surface sinks remain host boundaries'
  },
  (
    action:NativeRecord,
    host:NativeAttackEffectPresentationHost
  ):void=>{
    const slot=action.bytes[1]!&0xff;
    const actor=host.actorTable[slot];
    if(!actor)throw new RangeError(`Native attack actor slot ${slot} is missing`);
    const targetSlot=action.bytes[0x0d]!&0xff;
    const target=host.actorTable[targetSlot];
    if(!target)throw new RangeError(`Native attack target slot ${targetSlot} is missing`);

    host.call('4032b0',action);
    host.call('41fb35',action,0x0048bbc0);
    const attackResource=host.call('47fa40',0x004ae4c8,0x1000,0,4);
    const classId=host.call('43fc48',actor);
    host.call('41fc89',action,classId&0xff,attackResource);
    host.call('4192c5',action);
    host.call('403340',0x004b1b18,8);
    host.call('47467a',0x004b69b0,8,1);

    if((action.bytes[0x254]!&0xc0)!==0xc0){
      action.bytes[0x2cb]=target.bytes[6]!;
      action.bytes[0x2cc]=target.bytes[7]!;
      host.call(
        '45503f',0x004b4250,action.bytes[0x2cb]!,action.bytes[0x2cc]!
      );
    }

    host.call('41e5db');
    host.call('45461c',0x004b4250);
    if(action.bytes[0]===0x43||action.bytes[0]===0x42){
      host.call('406670',actor,2);
    }else{
      host.call('435829',slot,targetSlot);
    }
    host.call('43fcc9',actor);

    const mode=nativeBattleByte0f(actor)&0xff;
    let surfaceOffset=0x1000;
    if(mode===0){
      surfaceOffset=(surfaceOffset+0x4000)>>>0;
    }else if(mode===1){
      const primary=host.call('47fa40',0x004ae4c8,0x1000+0x9000,0,4);
      const secondary=host.call('47fa40',0x004ae4c8,0x1000+0x8000,0,4);
      host.call('41ee53',0x40,0x40,secondary,primary);
      surfaceOffset=(0x1000+0x9000)>>>0;
    }else if(mode===3){
      surfaceOffset=(surfaceOffset+0x8000)>>>0;
    }

    const packed=actor.bytes[6]!|(actor.bytes[7]!<<8);
    const cell=nativeClientCellToBattleCell(host.view,packed);
    const client=nativeBattleCellToClient(host.view,packed);
    const buffer=host.call('47fa40',0x004ae4c8,0,0,4);
    host.call('4519e6',client.x-8,client.y-8,0x40,0x40,buffer);
    host.call('4036f9',cell.x,cell.y);
    const surface=host.call(
      '47fa40',0x004ae4c8,surfaceOffset,0,4
    );
    host.call(
      '45137c',client.x-8,client.y-8,0x40,0x40,slot,surface
    );
    host.call('41e5f6');
    host.call('42c4e0');

    const started=host.call('47eb97');
    host.call('47467a',0x004b69b0,0x27,1);
    const effectNamePointer=host.call(
      '45f710',0x004af4c0+(action.bytes[0]!&0xff)*0x46
    );
    host.call('42f699',nativeMessageTail(
      NATIVE_STRATEGY_NAME_FORMAT,
      [host.messageText?.(effectNamePointer)??new Uint8Array()]
    ),2);
    const elapsed=host.call('47eb97')-started;
    const remaining=0x14-elapsed;
    if(remaining>0)host.call('403340',0x004b1b18,remaining);
    host.call('42c4e0');
    host.call('451913',client.x-8,client.y-8,0x40,0x40,buffer);
    host.call('4032d0',action);
  }
);

export interface NativeUnitActionAnimationHost {
  actorTable:readonly NativeRecord[];
  scratchRecord():NativeRecord;
  call(address:string,...args:unknown[]):number;
}

function allocateCopy(
  host:NativeUnitActionAnimationHost,
  destinationOffset:number,
  sourceOffset:number,
  size:number
):void{
  const destination=host.call(
    '47fa40',0x004ae4c8,destinationOffset,0,4
  );
  const source=host.call('47fa40',0x004ae4c8,sourceOffset,0,4);
  host.call('47fcfd',destination,source,size);
}

function loadActionBank(
  host:NativeUnitActionAnimationHost,
  context:NativeRecord,
  bank:string,
  classIndex:number
):void{
  host.call('41fb35',context,bank);
  const buffer=host.call('47fa40',0x004ae4c8,0x6900,0,4);
  host.call('41fc89',context,classIndex&0xff,buffer);
  host.call('4192c5',context);
}

/**
 * Original 0x45778F unit action animation controller. It resolves a living
 * actor, projects its logical cell to the current camera viewport, selects
 * UNIT_SPC/UNIT_MOV/UNIT_ATK by the native action byte, and preserves the
 * action-specific frame counts, resource slices and waits.
 */
export const nativePresentUnitActionAnimation=defineNativeFunction(
  {
    address:'0x0045778F',
    name:'FUN_0045778f',
    evidence:
      'docs/native-main/pseudocode/0045778f.c; ' +
      'resource parsing and indexed-surface sinks remain host boundaries'
  },
  (
    unitId:number,
    actionTypeValue:number,
    _presentationFlag:number,
    trailingWait:number,
    host:NativeUnitActionAnimationHost
  ):void=>{
    const coords=host.scratchRecord();
    host.call('45f710',coords);
    const context=host.scratchRecord();
    host.call('4032b0',context);

    if((unitId>>>0)>=0x200){
      host.call('4032d0',context);
      return;
    }

    let actor:NativeRecord|undefined;
    let actorSlot=0;
    for(let slot=0;slot<=0x72;slot++){
      const candidate=host.actorTable[slot];
      if(candidate&&nativeReadFirstDwordActor(candidate)===(unitId>>>0)){
        actor=candidate;
        actorSlot=slot;
        break;
      }
    }
    if(!actor||nativeRecordByte0c(actor)!==2){
      host.call('4032d0',context);
      return;
    }

    const cellX=actor.bytes[6]!;
    const cellY=actor.bytes[7]!;
    host.call('45503f',0x004b4250,cellX,cellY);
    const screenX=(
      cellX-Math.trunc(host.call('451a93',0x004b4250)/0x30)
    )>>>0;
    const screenY=(
      cellY-Math.trunc(host.call('451aa4',0x004b4250)/0x30)
    )>>>0;
    const pixelX=(screenX*0x30)>>>0;
    const pixelY=(screenY*0x30)>>>0;

    nativeConfigByte04(actor);
    const classIndex=host.call('43fc48',actor)&0xff;
    const mode=nativeBattleByte0f(actor)&0xff;
    const actionType=actionTypeValue&0xff;

    if(_presentationFlag!==0&&actionType!==0&&actionType!==0x0b){
      host.call('403340',0x004b1b18,8);
      host.call('42c4e0');
    }

    const sound=(id:number)=>{
      host.call('47467a',0x004b69b0,id,1);
    };
    const draw=(
      x:number,y:number,width:number,height:number,surface:number
    ):void=>{
      host.call('45137c',x,y,width,height,actorSlot,surface);
    };
    const frameDelay=(ticks:number):void=>{
      host.call('403340',0x004b1b18,ticks);
      host.call('42c4e0');
    };

    switch(actionType){
      case 0:{
        const y=(host.call('47fa9e',screenY,1)>>>0)&0xff;
        const x=(host.call('47fa9e',screenX,1)>>>0)&0xff;
        host.call('45218f',0x004b4250,x,y,3,3);
        break;
      }
      case 1:{
        loadActionBank(host,context,'UNIT_SPC.E5',classIndex);
        const base=host.call('47fa40',0x004ae4c8,0x4000,0,4);
        allocateCopy(host,0x8d00,0x4000,0x900);
        sound(8);
        host.call('41e5db');
        host.call('4036f9',screenX,screenY);
        draw(pixelX,pixelY+0x38,0x30,0x30,base);
        host.call('41e5f6');
        break;
      }
      case 2:{
        loadActionBank(host,context,'UNIT_SPC.E5',classIndex);
        const base=host.call('47fa40',0x004ae4c8,0x4000,0,4);
        if(mode===0)allocateCopy(host,0x7200,0x4000,0x900);
        else if(mode===1){
          const source=host.call('47fa40',0x004ae4c8,0x7b00,0,4);
          host.call('41ee53',0x30,0x30,source,base);
        }else if(mode===2)allocateCopy(host,0x6900,0x4000,0x900);
        else if(mode===3)allocateCopy(host,0x7b00,0x4000,0x900);
        sound(8);
        host.call('41e5db');
        host.call('4036f9',screenX,screenY);
        draw(pixelX,pixelY+0x38,0x30,0x30,base);
        host.call('41e5f6');
        break;
      }
      case 3:{
        loadActionBank(host,context,'UNIT_SPC.E5',classIndex);
        const base=host.call('47fa40',0x004ae4c8,0x4000,0,4);
        allocateCopy(host,0x8400,0x4000,0x900);
        sound(8);
        host.call('41e5db');
        host.call('4036f9',screenX,screenY);
        draw(pixelX,pixelY+0x38,0x30,0x30,base);
        host.call('41e5f6');
        break;
      }
      case 4:{
        loadActionBank(host,context,'UNIT_MOV.E5',classIndex);
        const base=host.call('47fa40',0x004ae4c8,0x4000,0,4);
        allocateCopy(host,0xba00,0x4000,0x900);
        sound(8);
        host.call('41e5db');
        host.call('4036f9',screenX,screenY);
        draw(pixelX,pixelY+0x38,0x30,0x30,base);
        host.call('41e5f6');
        break;
      }
      case 5:{
        loadActionBank(host,context,'UNIT_ATK.E5',classIndex);
        const base=host.call('47fa40',0x004ae4c8,0,0,4);
        if(mode===0)allocateCopy(host,0xa900,0,0x1000);
        else if(mode===1){
          const source=host.call('47fa40',0x004ae4c8,0xe900,0,4);
          host.call('41ee53',0x40,0x40,source,base);
        }else if(mode===2)allocateCopy(host,0x6900,0,0x1000);
        else if(mode===3)allocateCopy(host,0xe900,0,0x1000);
        sound(8);
        host.call('41e5db');
        host.call('4036f9',screenX,screenY);
        draw(pixelX-8,pixelY+0x30,0x40,0x40,base);
        host.call('41e5f6');
        break;
      }
      case 6:{
        loadActionBank(host,context,'UNIT_ATK.E5',classIndex);
        const base=host.call('47fa40',0x004ae4c8,0,0,4);
        if(mode===0)allocateCopy(host,0xa900,0,0x4000);
        else if(mode===1){
          const source=host.call('47fa40',0x004ae4c8,0xe900,0,4);
          host.call('41ee53',0x40,0x100,source,base);
        }else if(mode===2)allocateCopy(host,0x6900,0,0x4000);
        else if(mode===3)allocateCopy(host,0xe900,0,0x4000);
        sound(7);
        for(let frame=0;frame<4;frame++){
          host.call('41e5db');
          if(frame===0){
            host.call('4036f9',screenX,screenY);
            const saved=host.call('47fa40',0x004ae4c8,0x4900,0,4);
            host.call(
              '4519e6',pixelX-8,pixelY+0x30,0x40,0x40,saved
            );
          }
          const saved=host.call('47fa40',0x004ae4c8,0x4900,0,4);
          host.call(
            '451913',pixelX-8,pixelY+0x30,0x40,0x40,saved,0
          );
          draw(pixelX-8,pixelY+0x30,0x40,0x40,base+frame*0x1000);
          host.call('41e5f6');
          frameDelay(1);
        }
        break;
      }
      case 7:{
        loadActionBank(host,context,'UNIT_ATK.E5',classIndex);
        const base=host.call('47fa40',0x004ae4c8,0,0,4);
        if(mode===0)allocateCopy(host,0xa900,0,0x4000);
        else if(mode===1){
          const source=host.call('47fa40',0x004ae4c8,0xe900,0,4);
          host.call('41ee53',0x40,0x100,source,base);
        }else if(mode===2)allocateCopy(host,0x6900,0,0x4000);
        else if(mode===3)allocateCopy(host,0xe900,0,0x4000);
        for(let pass=0;pass<2;pass++){
          sound(7);
          for(let frame=0;frame<4;frame++){
            host.call('41e5db');
            if(pass===0&&frame===0){
              host.call('4036f9',screenX,screenY);
              const saved=host.call('47fa40',0x004ae4c8,0x4900,0,4);
              host.call(
                '4519e6',pixelX-8,pixelY+0x30,0x40,0x40,saved
              );
            }
            const saved=host.call('47fa40',0x004ae4c8,0x4900,0,4);
            host.call(
              '451913',pixelX-8,pixelY+0x30,0x40,0x40,saved,0
            );
            draw(pixelX-8,pixelY+0x30,0x40,0x40,base+frame*0x1000);
            host.call('41e5f6');
            frameDelay(2);
          }
        }
        host.call('41e5db');
        host.call(
          '451913',pixelX-8,pixelY+0x30,0x40,0x40,
          host.call('47fa40',0x004ae4c8,0x4900,0,4),0
        );
        host.call('43fcc9',actor);
        host.call('41e5f6');
        break;
      }
      case 8:{
        loadActionBank(host,context,'UNIT_MOV.E5',classIndex);
        const base=host.call('47fa40',0x004ae4c8,0,0,4);
        const source=host.call('47fa40',0x004ae4c8,0x8d00,0,4);
        host.call('41ee53',0x30,0x60,source,base);
        allocateCopy(host,0x8d00,0x480,0x1200);
        sound(6);
        for(let frame=0;frame<8;frame++){
          host.call('41e5db');
          host.call('4036f9',screenX,screenY);
          draw(
            pixelX,pixelY+0x38,0x30,0x30,
            base+(frame>>2!==0?0x1200:0)+(frame&1?0x900:0)
          );
          host.call('41e5f6');
          frameDelay(2);
        }
        allocateCopy(host,0x7b00,0,0x1200);
        allocateCopy(host,0x6900,0x480,0x1200);
        sound(6);
        for(let frame=0;frame<8;frame++){
          host.call('41e5db');
          host.call('4036f9',screenX,screenY);
          draw(
            pixelX,pixelY+0x38,0x30,0x30,
            base+(frame>>2!==0?0x1200:0)+(frame&1?0x900:0)
          );
          host.call('41e5f6');
          frameDelay(2);
        }
        break;
      }
      case 9:{
        loadActionBank(host,context,'UNIT_MOV.E5',classIndex);
        const base=host.call('47fa40',0x004ae4c8,0x4000,0,4);
        allocateCopy(host,0xba00,0x4000,0x1200);
        sound(8);
        for(let frame=0;frame<6;frame++){
          host.call('41e5db');
          host.call('4036f9',screenX,screenY);
          draw(pixelX,pixelY+0x38,0x30,0x30,base+(frame&1?0x900:0));
          host.call('41e5f6');
          frameDelay(8);
        }
        break;
      }
      case 10:{
        loadActionBank(host,context,'UNIT_SPC.E5',classIndex);
        const base=host.call('47fa40',0x004ae4c8,0x4000,0,4);
        allocateCopy(host,0x8400,0x4000,0x900);
        sound(8);
        host.call('41e5db');
        host.call('4036f9',screenX,screenY);
        host.call('43eb1f',pixelX,pixelY+0x38,actorSlot);
        host.call('41e5f6');
        frameDelay(2);
        host.call('41e5db');
        host.call('4036f9',screenX,screenY);
        host.call(
          '45137c',pixelX,pixelY+0x34,0x30,0x30,actorSlot,base
        );
        host.call('41e5f6');
        frameDelay(3);
        host.call('41e5db');
        const y=(host.call('47fa9e',screenY,1)>>>0)&0xff;
        const x=(host.call('47fa9e',screenX,1)>>>0)&0xff;
        host.call('45218f',0x004b4250,x,y,3,3);
        host.call('43eb1f',pixelX,pixelY+0x38,actorSlot);
        host.call('41e5f6');
        break;
      }
      case 11:{
        loadActionBank(host,context,'UNIT_MOV.E5',classIndex);
        allocateCopy(host,0x9f00,0,0x900);
        allocateCopy(host,0xb100,0x1000,0x900);
        allocateCopy(host,0xa800,0x2000,0x900);
        const composed=host.call('47fa40',0x004ae4c8,0x3000,0,4);
        const source=host.call('47fa40',0x004ae4c8,0xb100,0,4);
        host.call('41ee53',0x30,0x30,source,composed);
        loadActionBank(host,context,'UNIT_SPC.E5',classIndex);
        const base=host.call('47fa40',0x004ae4c8,0x4000,0,4);
        allocateCopy(host,0x8d00,0x4000,0x900);
        for(let frame=0;frame<9;frame++){
          host.call('41e5db');
          host.call('4036f9',screenX,screenY);
          const surface=host.call('47fa40',0x004ae4c8,0,0,4);
          draw(
            pixelX,pixelY+0x38,0x30,0x30,surface+(frame&3)*0x1000
          );
          host.call('41e5f6');
          frameDelay(2);
        }
        host.call('41e5db');
        host.call('4036f9',screenX,screenY);
        draw(
          pixelX,pixelY+0x38,0x30,0x30,
          host.call('47fa40',0x004ae4c8,0x4000,0,4)
        );
        host.call('41e5f6');
        break;
      }
      case 12:{
        loadActionBank(host,context,'UNIT_MOV.E5',classIndex);
        allocateCopy(host,0x9f00,0,0x900);
        allocateCopy(host,0xb100,0x1000,0x900);
        allocateCopy(host,0xa800,0x2000,0x900);
        const composed=host.call('47fa40',0x004ae4c8,0x3000,0,4);
        const source=host.call('47fa40',0x004ae4c8,0xb100,0,4);
        host.call('41ee53',0x30,0x30,source,composed);
        for(let frame=0;frame<5;frame++){
          host.call('41e5db');
          host.call('4036f9',screenX,screenY);
          const surface=host.call('47fa40',0x004ae4c8,0,0,4);
          draw(
            pixelX,pixelY+0x38,0x30,0x30,surface+(frame&3)*0x1000
          );
          host.call('41e5f6');
          frameDelay(2);
        }
      }
    }

    if(
      trailingWait!==0&&actionType!==0&&actionType!==0x0b
    ){
      host.call('403340',0x004b1b18,8);
      host.call('42c4e0');
    }
    host.call('4032d0',context);
  }
);

export interface NativeItemActionAnimationHost {
  actorTable:readonly NativeRecord[];
  view:NativeRecord;
  scratchRecord():NativeRecord;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x41C762 item/special-action animation. The native order loads
 * UNIT_SPC and ITEM banks, draws the selected 48x48 action art, reads back the
 * 32x32 overlay twice, then emits sixteen blended frames for the target actor
 * before the optional MEFF playback and result byte +0x1C write.
 */
export const nativePresentItemActionAnimation=defineNativeFunction(
  {
    address:'0x0041C762',
    name:'FUN_0041c762',
    evidence:
      'docs/native-main/pseudocode/0041c762.c; ' +
      'resource parsing and indexed-surface sinks remain host boundaries'
  },
  (
    action:NativeRecord,
    effectValue:number,
    host:NativeItemActionAnimationHost
  ):void=>{
    const sourceSlot=recordDword(action,4)&0xff;
    const targetSlot=recordDword(action,8)&0xff;
    const source=host.actorTable[sourceSlot];
    const target=host.actorTable[targetSlot];
    if(!source||!target){
      throw new RangeError('Native item-action actor record is missing');
    }

    const resourceContext=host.scratchRecord();
    host.call('4032b0',resourceContext);
    host.call('41fb35',resourceContext,'UNIT_SPC.E5');
    let buffer=host.call('47fa40',0x004ae4c8,0x6900,0,4);
    let specialIndex=host.call('43fc48',source);
    host.call('41fc89',resourceContext,specialIndex&0xff,buffer);
    host.call('4192c5',resourceContext);

    const cleared=host.call('47fa40',0x004ae4c8,0,0,4);
    const copied=host.call('47fa40',0x004ae4c8,0x8d00,0,4);
    host.call('47fcfd',copied,cleared,0x900);

    host.call('41fb35',resourceContext,'ITEM.E5');
    buffer=host.call('47fa40',0x004ae4c8,0x6900,0,4);
    host.call('41fc89',resourceContext,action.bytes[0]!,buffer);
    host.call('4192c5',resourceContext);

    const itemTemporary=host.call('47fa40',0x004ae4c8,0x900,0,4);
    const itemWork=host.call('47fa40',0x004ae4c8,0x6900,0,4);
    host.call('47fcfd',itemWork,itemTemporary,0x400);

    const sourcePacked=source.bytes[6]!|(source.bytes[7]!<<8);
    const sourceClient=nativeBattleCellToClient(host.view,sourcePacked);
    const sourceCell=nativeClientCellToBattleCell(host.view,sourcePacked);
    host.call('41e5db');
    host.call('4036f9',sourceCell.x,sourceCell.y);
    let surface=host.call(
      '47fa40',0x004aab80,
      (action.bytes[2]!&0xff)*0x6300+0x3600,0,4
    );
    host.call(
      '45137c',sourceClient.x,sourceClient.y,0x30,0x30,
      action.bytes[2]!,surface
    );
    buffer=host.call('47fa40',0x004ae4c8,0x900,0,4);
    host.call(
      '451913',sourceClient.x+8,sourceClient.y+0x10,0x20,0x20,buffer,4
    );
    host.call('41e5f6');
    host.call('403340',0x004b1b18,5);
    host.call('42c4e0');
    host.call('47467a',0x004b69b0,0x29,1);

    host.call('41e5db');
    host.call('4036f9',sourceCell.x,sourceCell.y);
    buffer=host.call('47fa40',0x004ae4c8,0,0,4);
    host.call(
      '45137c',sourceClient.x,sourceClient.y,0x30,0x30,
      action.bytes[2]!,buffer
    );
    buffer=host.call('47fa40',0x004ae4c8,0x900,0,4);
    host.call(
      '451913',sourceClient.x+8,sourceClient.y,0x20,0x20,buffer,4
    );
    host.call('41e5f6');
    host.call('403340',0x004b1b18,10);
    host.call('42c4e0');

    host.call('41e5db');
    host.call('4036f9',sourceCell.x,sourceCell.y);
    buffer=host.call('47fa40',0x004ae4c8,0,0,4);
    host.call(
      '45137c',sourceClient.x,sourceClient.y,0x30,0x30,
      action.bytes[2]!,buffer
    );
    host.call('41e5f6');

    const targetPacked=target.bytes[6]!|(target.bytes[7]!<<8);
    const targetClient=nativeBattleCellToClient(host.view,targetPacked);
    for(let frame=0;frame<0x10;frame++){
      host.call('41e5db');
      host.call('43fcc9',target);
      const readBack=host.call('47fa40',0x004ae4c8,0x7200,0,4);
      host.call(
        '47e251',targetClient.x+8,targetClient.y,0x20,0x20,readBack
      );
      const blend=host.call('47fa40',0x004ae4c8,0x900,0,4);
      const sourceFrame=host.call('47fa40',0x004ae4c8,0x7200,0,4);
      const baseFrame=host.call('47fa40',0x004ae4c8,0x6900,0,4);
      host.call(
        '42fd5a',0x20,0x20,blend,sourceFrame,baseFrame,
        frame,1,0,0
      );
      buffer=host.call('47fa40',0x004ae4c8,0x6900,0,4);
      host.call(
        '451913',targetClient.x+8,targetClient.y,0x20,0x20,buffer,4
      );
      host.call('41e5f6');
      host.call('403340',0x004b1b18,1);
      host.call('42c4e0');
    }

    if((effectValue&0xff)!==0xff){
      buffer=host.call('47fa40',0x004ae4c8,0,0,4);
      host.call(
        '4014f8',0x004917b0,'MEFF.E5',effectValue&0xff,buffer,0x44c00
      );
      const loaded=host.call('401e3c',0x004917b0);
      if(loaded!==0)host.call('401e5c',0x004917b0,0);
      host.call('4016ab',0x004917b0);
    }

    writeRecordDword(action,0x1c,1);
    host.call('4032d0',resourceContext);
  }
);

export interface NativeItemUseControllerHost {
  owner:unknown;
  actorTable:readonly NativeRecord[];
  view:NativeRecord;
  scratchRecord():NativeRecord;
  actorSlot(unitId:number):number;
  messageText?(pointer:number):Uint8Array;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x45991B item-use controller. It resolves the item target actor,
 * runs the native action-1 presentation, reads back the 48x48 cell and eight
 * 32x32 overlay strips, then applies the item's inventory-use branch and
 * refreshes the final target cell.
 */
export const nativeRunItemUseController=defineNativeFunction(
  {
    address:'0x0045991B',
    name:'FUN_0045991b',
    evidence:
      'docs/native-main/pseudocode/0045991b.c; ' +
      '0x477ADC and several item-state helpers remain host-mediated'
  },
  (
    itemId:number,
    itemValue:number,
    present:number,
    targetSelector:number,
    notify:number,
    host:NativeItemUseControllerHost
  ):void=>{
    const context=host.scratchRecord();
    host.call('4032b0',context);
    let unitId=0xffff;
    if(present!==0){
      if((targetSelector>>>0)<0x200){
        const actor=nativeFindLivingActorByUnitId(
          targetSelector,host.actorTable
        );
        if(
          actor&&nativeRecordByte0c(actor)===2
          &&recordDword(actor,0x10)!==0
        )unitId=nativeReadFirstDwordActor(actor);
      }else if(
        (targetSelector>>>0)>0x3ff&&(targetSelector>>>0)<0x404
      ){
        unitId=host.call(
          targetSelector===0x403?'4560f0':'45602b',host.owner
        )>>>0;
      }

      if(unitId!==0xffff){
        nativePresentUnitActionAnimation(unitId,1,0,0,host);
        const slot=host.actorSlot(unitId);
        if(slot===0xff)throw new RangeError('Native item-use actor slot is missing');
        const actor=host.actorTable[slot];
        if(!actor)throw new RangeError(`Native item-use actor slot ${slot} is missing`);
        const packed=actor.bytes[6]!|(actor.bytes[7]!<<8);
        const client=nativeBattleCellToClient(host.view,packed);
        const cellReadback=new Uint8Array(0x30*0x30);
        host.call(
          '47e251',client.x,client.y,0x30,0x30,cellReadback
        );
        host.call('41fb35',context,'ITEM.E5');
        const itemResource=host.call(
          '47fa40',0x004ae4c8,0x6900,0,4
        );
        host.call('41fc89',context,itemId>>>0,itemResource);
        host.call('4192c5',context);
        host.call('47467a',0x004b69b0,0x0e,1);
        for(let frame=0;frame<8;frame++){
          host.call('41e5db');
          host.call(
            '451913',client.x,client.y,0x30,0x30,cellReadback,4
          );
          const overlay=host.call(
            '47fa40',0x004ae4c8,0x6900,0,4
          );
          host.call(
            '451913',client.x+8,client.y+(7-frame),
            0x20,0x20,overlay,4
          );
          host.call('403340',0x004b1b18,1);
          host.call('42c4e0');
          host.call('41e5f6');
        }
        host.call('403340',0x004b1b18,5);
        host.call('42c4e0');
      }
    }

    if(notify!==0){
      const itemNamePointer=host.call('40beb8',itemId>>>0);
      host.call('42f699',nativeMessageTail(
        NATIVE_ITEM_OBTAINED_FORMAT,
        [host.messageText?.(itemNamePointer)??new Uint8Array()]
      ),2);
    }

    const itemRecord=0x004a1140+(itemId>>>0)*0x19;
    let type=host.call('40c6ea',itemRecord)&0xff;
    if(type===3){
      host.call('40da45',0x004b0770,itemId&0xff);
    }else{
      const secondary=host.call('40c76e',itemRecord);
      const max=(secondary!==0?6:0)+3;
      let value=itemValue&0xff;
      let exhausted=0;
      if(max<=value){
        exhausted=0xff;
        value=max;
      }
      type=host.call('40c6ea',itemRecord)&0xff;
      const remainingFlag=type===2?0xff:exhausted;
      type=host.call('40c6ea',itemRecord)&0xff;
      if(type===2)value=0xff;
      host.call(
        '40d79c',0x004b0770,itemId&0xff,value,remainingFlag
      );
    }

    if(present!==0&&unitId!==0xffff){
      const slot=host.actorSlot(unitId);
      const actor=host.actorTable[slot];
      if(actor)host.call('43fcc9',actor);
    }
    host.call('4032d0',context);
  }
);

export interface NativeActionTargetPreviewHost {
  actorTable:readonly NativeRecord[];
  attackRange(actor:NativeRecord):number;
  call(address:string,...args:unknown[]):number|Promise<number>;
}

/**
 * Original 0x441488 action target preview. Modes 0/1/2 run up to two refresh
 * iterations, progressively adding range cells, committing the selected
 * target, and stopping on the native mouse-action gate. The final block always
 * resets the map selection and cursor range.
 */
export const nativePreviewActionTargets=defineNativeFunction(
  {
    address:'0x00441488',
    name:'FUN_00441488',
    evidence:
      'docs/native-main/pseudocode/00441488.c; ' +
      'map/range drawing and window-message helpers remain host calls'
  },
  async (
    actor:NativeRecord,modeValue:number,targetSlotValue:number,
    targetValue:number,host:NativeActionTargetPreviewHost
  ):Promise<void>=>{
    const mode=modeValue&0xff,targetSlot=targetSlotValue&0xff;
    const target=targetValue&0xff;
    const actorPair=actor.bytes[6]!|(actor.bytes[7]!<<8);
    await host.call('45503f',0x004b4250,actor.bytes[6]!,actor.bytes[7]!);
    await host.call('4544d3',0x004b4250,actorPair);
    if(!nativeUnitFlagMask(actor,4)){
      await host.call('44049e',actor);
    }

    for(let iteration=0;iteration<2;iteration++){
      if(mode===0){
        if(iteration>0){
          await host.call('4350f0',0x004b4250,1);
          const range=host.attackRange(actor)&0xff;
          if(range!==0xff){
            await host.call('4539dc',0x004b4250,actorPair,range,0);
          }
        }
      }else if(mode===1){
        if(iteration<1){
          const range=host.attackRange(actor)&0xff;
          if(range!==0xff){
            await host.call('4539dc',0x004b4250,actorPair,range,0);
          }
        }else{
          const targetRecord=host.actorTable[targetSlot];
          if(!targetRecord){
            throw new RangeError(`Native action target slot ${targetSlot} is missing`);
          }
          await host.call('453e32',0x004b4250);
          await host.call('454f10',0x004b4250,targetSlot,0);
          await host.call('453a40',0x004b4250,targetSlot);
          await host.call(
            '4404bd',targetRecord,1,nativeConfigByte04(actor),0xff
          );
        }
      }else if(mode===2){
        if(iteration<1){
          const status=(await host.call(
            '418c90',0x004af4c0+target*0x46
          ))&0xff;
          if(status!==0xff){
            await host.call('4539dc',0x004b4250,actorPair,status,0);
          }
        }else{
          const targetRecord=host.actorTable[targetSlot];
          if(!targetRecord){
            throw new RangeError(`Native action target slot ${targetSlot} is missing`);
          }
          await host.call('453e32',0x004b4250);
          await host.call('454f10',0x004b4250,targetSlot,0);
          await host.call('453a40',0x004b4250,targetSlot);
          await host.call(
            '4404bd',targetRecord,
            (await host.call('44171e',target))&0xff,
            nativeConfigByte04(actor),target
          );
        }
      }
      await host.call('406730',0x004b3d08);
      await host.call('453b13',0x004b4250);
      if(((await host.call('42c56b'))&0xffffffff)!==0)break;
      await host.call('42c646',4);
    }
    await host.call('45461c',0x004b4250);
    await host.call('453e32',0x004b4250);
    await host.call('4350f0',0x004b4250,0);
    await host.call('4539dc',0x004b4250,actorPair,0xff,0);
    await host.call('453b13',0x004b4250);
  }
);

export interface NativeUnitActionTextHost {
  battleRecords:readonly NativeRecord[];
  call(
    address:string,...args:NativeBattleActionCallArgument[]
  ):number|Promise<number>;
}

/**
 * Original 0x45965D. The first actor-table record whose unit id matches is
 * selected without a status filter. Only status class 2 reaches placement,
 * flag gating and the disabled-flag transition around 0x453B13.
 */
export const nativeRefreshUnitActionText=defineNativeFunction(
  {
    address:'0x0045965D',
    name:'FUN_0045965d',
    evidence:
      'docs/native-main/pseudocode/0045965d.c; ' +
      '0x42D5F1 is registered by src/native/functions/legacyTextRenderer.ts'
  },
  async (
    text:number|Uint8Array,
    unitId:number,
    host:NativeUnitActionTextHost
  ):Promise<void>=>{
    const actor=firstActorByUnitId(host.battleRecords,unitId);
    if(!actor||nativeRecordByte0c(actor)!==2)return;

    host.call('45503f',0x004b4250,actor.bytes[6]!,actor.bytes[7]!);
    const hasFlags=nativeUnitFlagMask(actor,2)
      &&nativeUnitFlagMask(actor,4);
    if(hasFlags){
      nativeClearActorFlag0d(actor,6);
      host.call('453b13',0x004b4250);
    }

    host.call('42c557');
    await host.call('42d5f1',text,unitId,0);

    if(hasFlags){
      nativeSetRecordByte0dBits(actor,6);
      host.call('43fcc9',actor);
    }
  }
);

export interface NativeUnitActionTextIdHost extends NativeUnitActionTextHost {
  actionTextBuffer:Uint8Array;
}

/**
 * Original 0x44197B unit-id action text wrapper. Ids below 0x1A first format
 * the native action text buffer through 0x40C00D, then enter 0x45965D.
 */
export const nativeRefreshUnitActionTextById=defineNativeFunction(
  {
    address:'0x0044197B',
    name:'FUN_0044197b',
    evidence:
      'docs/native-main/pseudocode/0044197b.c; ' +
      '0x40C00D is registered by src/native/functions/wrapperFunctions.ts'
  },
  async (unitId:number,host:NativeUnitActionTextIdHost):Promise<void>=>{
    if((unitId>>>0)>=0x1a)return;
    host.call('40c00d',host.actionTextBuffer,unitId);
    await nativeRefreshUnitActionText(host.actionTextBuffer,unitId,host);
  }
);

export interface NativePlaceLivingActorHost
  extends NativeBattleActionPresentationHost {
  width:number;
  height:number;
  occupancy:ArrayLike<number>;
  terrain:ArrayLike<number>;
  movementTable:Uint8Array;
  validateMove(actor:NativeRecord,x:number,y:number):boolean;
  battlefieldWidth():number;
  battlefieldHeight():number;
  characterRecord(unitId:number):NativeRecord;
}

/**
 * Original 0x459487 unit placement transaction. Status class 3 takes the
 * coordinate-only branch. All other nonzero-status actors clear action flag
 * 6 and 0x80, resolve an occupied destination through 0x43F040, update the
 * logical coordinate pair, restore byte +0x0E, and finally apply mode 0..3.
 */
export const nativePlaceLivingActor=defineNativeFunction(
  {
    address:'0x00459487',
    name:'FUN_00459487',
    evidence:'docs/native-main/pseudocode/00459487.c'
  },
  (
    unitId:number,
    xValue:number,
    yValue:number,
    modeValue:number,
    host:NativePlaceLivingActorHost
  ):number=>{
    const actor=nativeFindLivingActorByUnitId(unitId,host.battleRecords);
    if(!actor)return 0xffffffff;

    let x=xValue&0xff,y=yValue&0xff;
    if(nativeRecordByte0c(actor)===3){
      nativeUpdateActorMoveCoordinates(actor,x,y,host);
      host.call('442b03',actor,x,y,0,0);
      return 0xffffffff;
    }
    if(x>=host.width||y>=host.height)return 0xffffffff;

    const previousState=nativeRecordByte0e(actor);
    const shape=nativeEffectShape(actor);
    const previousPosition=actor.bytes[9]!|(actor.bytes[10]!<<8);
    nativeClearActorFlag0d(actor,6);
    nativeSetRecordByte0dBits(actor,0x80);
    host.call('442669',actor,0);

    let packed=x|(y<<8);
    if(nativeMapOccupancyAt(
      x,y,host.width,host.height,host.occupancy
    )!==0xff){
      const character=host.characterRecord(nativeReadFirstDwordActor(actor));
      const movementType=nativeMovementType(character);
      const placement=nativeFindBattleActorPlacement(
        packed,movementType,host
      );
      x=placement.x;
      y=placement.y;
      packed=x|(y<<8);
    }

    nativeUpdateActorMoveCoordinates(actor,x,y,host);
    host.call('43ad1c',actor);
    host.call('442669',actor,previousState);
    nativeClearActorFlag0d(actor,0x80);
    nativeSetRecordByte0dBits(actor,shape&0xf7);
    host.call('45b6d0',actor,previousPosition);

    const mode=modeValue>>>0;
    if(mode!==0xffff&&mode<4){
      nativeUnitSetByte0f(actor,mode);
      nativeRefreshActorFacingPresentation(
        nativeConfigByte04(actor),0xff,presentationHost(host)
      );
      host.call('43fcc9',actor);
    }
    return 1;
  }
);
