import {defineNativeFunction} from '../registry';
import {
  nativeFindLivingActorByUnitId,
  type NativeBattleActorRecord
} from './battleActorUtility';
import {nativeRecordByte0c} from './accessors';
import {
  nativeConfigRecordPointer2044,nativeReadFirstDwordActor
} from './miscNativeFunctions';
import {nativeDirectionBit} from './recordLeaves';
import {
  nativeConfigByte04,type NativeRecord
} from './recordFields';
import {
  nativeBattleCellToClient,nativeCenterCameraOnTile,
  nativeClientCellToBattleCell
} from './camera';
import {
  nativeDrawBattlefieldTile,nativeRefreshUnitCell,
  type NativeBattleViewState
} from './battleView';
import {
  nativeScheduleWait,nativeWaitForTimer,type NativeTimer
} from './clock';
import {
  nativePlaySoundWrapper,NativeSoundState
} from './sound';

export interface NativeActorPlacementHost {
  battleRecords:readonly NativeBattleActorRecord[];
  configRecord(pointer:number):NativeRecord;
  view:NativeBattleViewState;
  mapWidth:number;
  mapHeight:number;
  sound:NativeSoundState;
  resource(offset:number):Uint8Array;
  timer:NativeTimer;
  nowMs():number;
  pump():void;
  beginDrawing():void;
  endDrawing():void;
  tileAt(resourceOffset:number):unknown;
  drawTile(
    source:unknown,x:number,y:number,width:number,height:number
  ):void;
  drawCells(x:number,y:number,width:number,height:number):void;
  showCameraStep?(
    step:{x:number;y:number}
  ):void|Promise<void>;
  removeFromRoster(unitId:number):void;
  call(address:string,...args:unknown[]):number;
}

function configDword(record:NativeRecord):number{
  if(record.bytes.length<0xc){
    throw new RangeError('Native actor config record is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(8,true);
}

function writeConfigDword(record:NativeRecord,value:number):void{
  if(record.bytes.length<0xc){
    throw new RangeError('Native actor config record is truncated');
  }
  new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).setUint32(8,value>>>0,true);
}

/**
 * Original 0x4591A1 place a named unit into its constructed battle slot.
 *
 * Status class 3 selects the first of 0x73 config records with the requested
 * unit id, rebuilds the direction/flag dword and initializes the battle actor.
 * Transition-capable units run twelve four-pixel presentation slices; other
 * units use the direct camera/cell refresh path. Both successful paths refresh
 * the small map and remove the source unit from the live roster.
 */
export const nativePlaceBattleUnit4591a1=defineNativeFunction(
  {
    address:'0x004591A1',
    name:'FUN_004591a1',
    evidence:
      'docs/native-main/pseudocode/004591a1.c; Ekd5.exe:0x4591A1; ' +
      'actor construction, indexed presentation and roster update are host sinks'
  },
  async(
    unitId:number,xValue:number,yValue:number,direction:number,
    host:NativeActorPlacementHost
  ):Promise<1|-1>=>{
    if((unitId>>>0)>=0x200)return -1;
    const actor=nativeFindLivingActorByUnitId(unitId,host.battleRecords);
    if(!actor)return -1;

    let finished=false;
    if(nativeRecordByte0c(actor)===3){
      let config:NativeRecord|undefined;
      for(let slot=0;slot<0x73;slot++){
        const pointer=nativeConfigRecordPointer2044(0x00492f90,slot);
        const candidate=host.configRecord(pointer);
        if((nativeReadFirstDwordActor(candidate)>>>0)===(unitId>>>0)){
          config=candidate;
          break;
        }
      }
      if(!config)return -1;

      const flags=(
        configDword(config)&0xffffff83
      )|nativeDirectionBit(direction);
      writeConfigDword(config,flags);
      const x=xValue&0xff,y=yValue&0xff;
      const transition=host.call('4573c1',actor)!==0;
      if(!transition){
        host.call('44274c',actor,unitId,flags,x,y);
        nativePlaySoundWrapper(host.sound,0x0f,1);
        const cameraSteps=nativeCenterCameraOnTile({
          record:host.view,x,y,
          mapWidth:host.mapWidth,mapHeight:host.mapHeight
        });
        for(const step of cameraSteps)await host.showCameraStep?.(step);
        nativeRefreshUnitCell(actor,host.view,{
          drawCells:host.drawCells
        });
      }else{
        const cameraSteps=nativeCenterCameraOnTile({
          record:host.view,x,y,
          mapWidth:host.mapWidth,mapHeight:host.mapHeight
        });
        for(const step of cameraSteps)await host.showCameraStep?.(step);
        host.call('41e5db');
        host.call('44274c',actor,unitId,flags,x,y);
        const packed=actor.bytes[6]!|(actor.bytes[7]!<<8);
        const client=nativeBattleCellToClient(host.view,packed);
        const relative=nativeClientCellToBattleCell(host.view,packed);
        const classValue=nativeConfigByte04(actor);
        const imagePointer=host.call('43e572',classValue);
        nativePlaySoundWrapper(host.sound,0x2a,1);
        for(let slice=4;slice<0x31;slice+=4){
          const cleared=host.resource(0);
          host.call('47fd13',cleared,0x900,0);
          const source=host.resource((0x30-slice)*0x30);
          host.call('47fcfd',imagePointer,source,slice*0x30);
          host.call('41e5db');
          nativeDrawBattlefieldTile(
            host.view,relative.x,relative.y,host.mapWidth,{
              beginDrawing:host.beginDrawing,
              tileAt:host.tileAt,
              drawTile:host.drawTile,
              endDrawing:host.endDrawing
            }
          );
          const destination=host.resource(0);
          host.call(
            '45137c',client.x,client.y,0x30,0x30,
            classValue,destination
          );
          host.call('41e5f6');
          if(slice===4)host.call('41e5f6');
          nativeScheduleWait(host.timer,1,host.nowMs());
          nativeWaitForTimer(host.timer,host.nowMs,host.pump);
        }
      }
      host.call('44a88a',0x004b3d08);
      finished=true;
    }else{
      finished=true;
    }

    if(finished){
      host.removeFromRoster(nativeReadFirstDwordActor(actor));
      return 1;
    }
    return -1;
  }
);
