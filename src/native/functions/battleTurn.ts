import {defineNativeFunction} from '../registry';

export interface NativeTurnMarkerHost {
  occupancyWidth:number;
  resolveSceneCell(packedPosition:number):{x:number;y:number};
  setOccupancyCell(x:number,y:number,value:number):void;
  refreshSceneCell(x:number,y:number,width:number,height:number):void;
}

function writeTurnMarker(
  packedPosition:number,
  value:number,
  host:NativeTurnMarkerHost
):void{
  const cell=host.resolveSceneCell(packedPosition);
  const x=packedPosition&0xff;
  const y=(packedPosition>>>8)&0xff;
  host.setOccupancyCell(x,y,value);
  host.refreshSceneCell(cell.x,cell.y,1,1);
}

/** Original 0x433726: mark the active turn cell as occupied. */
export const nativeSetActiveTurnMarker=defineNativeFunction(
  {
    address:'0x00433726',
    name:'FUN_00433726',
    evidence:'docs/native-main/pseudocode/00433726.c'
  },
  (packedPosition:number,host:NativeTurnMarkerHost):void=>
    writeTurnMarker(packedPosition,3,host)
);

/** Original 0x43378D: clear the active turn cell marker. */
export const nativeClearActiveTurnMarker=defineNativeFunction(
  {
    address:'0x0043378D',
    name:'FUN_0043378d',
    evidence:'docs/native-main/pseudocode/0043378d.c'
  },
  (packedPosition:number,host:NativeTurnMarkerHost):void=>
    writeTurnMarker(packedPosition,0xff,host)
);

export interface NativeBattleTerminationActor {
  statusClass:number;
  unitId:number;
}

export interface NativeBattleTerminationHost {
  lookupVictoryTarget(unitId:number):boolean;
  lookupDefeatTarget(unitId:number):boolean;
  remainingFactionCount(group:number):number;
  clearVictoryTarget():void;
  clearDefeatTarget():void;
}

/** Original 0x44C658 enemy-side victory target check. */
export const nativeCheckEnemyVictory=defineNativeFunction(
  {
    address:'0x0044C658',
    name:'FUN_0044c658',
    evidence:'docs/native-main/pseudocode/0044c658.c'
  },
  (
    actors:readonly NativeBattleTerminationActor[],
    controllerFlag:number,
    host:NativeBattleTerminationHost
  ):0|1=>{
    if((controllerFlag&255)!==0)return 1;
    if(actors.length<0x74)throw new RangeError('Native termination actor table is truncated');
    for(let slot=0x23;slot<0x74;slot++){
      const status=actors[slot].statusClass;
      if(status===3||status===4){
        if(host.lookupVictoryTarget(actors[slot].unitId&0xffff)){
          host.clearVictoryTarget();
          return 1;
        }
      }
    }
    if(host.remainingFactionCount(5)===0){
      host.clearVictoryTarget();
      return 1;
    }
    return 0;
  }
);

/** Original 0x44C74D allied-side defeat target check. */
export const nativeCheckAllyDefeat=defineNativeFunction(
  {
    address:'0x0044C74D',
    name:'FUN_0044c74d',
    evidence:'docs/native-main/pseudocode/0044c74d.c'
  },
  (
    actors:readonly NativeBattleTerminationActor[],
    controllerFlag:number,
    host:NativeBattleTerminationHost
  ):0|1=>{
    if((controllerFlag&255)!==0)return 1;
    if(actors.length<0x74)throw new RangeError('Native termination actor table is truncated');
    for(let slot=0;slot<0x24;slot++){
      const status=actors[slot].statusClass;
      if(status===3||status===4){
        if(host.lookupDefeatTarget(actors[slot].unitId&0xffff)){
          host.clearDefeatTarget();
          return 1;
        }
      }
    }
    if((actors[0].unitId&0xffff)===0){
      let active=0;
      for(let slot=0;slot<0x10;slot++){
        const status=actors[slot].statusClass;
        if(status===1||status===2)active=(active+1)&0xff;
      }
      if(active===0){
        host.clearDefeatTarget();
        return 1;
      }
    }else if(host.remainingFactionCount(0)===0){
      host.clearDefeatTarget();
      return 1;
    }
    return 0;
  }
);
