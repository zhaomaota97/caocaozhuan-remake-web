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

export interface NativeTurnControllerHost extends NativeTurnMarkerHost {
  activeIndex:number;
  playerUnitId:number;
  enemyUnitId:number;
  cameraUnitId:number;
  actorPosition(unitId:number):{x:number;y:number};
  waitTicks(ticks:number):void;
  call(address:string,...args:number[]):number;
}

function call(host:NativeTurnControllerHost,address:string,...args:number[]):number{
  return host.call(address,...args);
}

function decrementLowByte(value:number):number{
  return ((value&0xffffff00)|((value-1)&0xff))>>>0;
}

function incrementLowByte(value:number):number{
  return ((value&0xffffff00)|((value+1)&0xff))>>>0;
}

function decrementHighByte(value:number):number{
  return ((((value>>>8)-1)&0xff)<<8|(value&0xff)|(value&0xffff0000))>>>0;
}

/** Original 0x4337F4 player-turn refresh controller. */
export const nativePlayerTurnRefresh=defineNativeFunction(
  {
    address:'0x004337F4',
    name:'FUN_004337f4',
    evidence:'docs/native-main/pseudocode/004337f4.c'
  },
  (host:NativeTurnControllerHost):void=>{
    call(host,'45965d',0x0048ce3c,0x9d);
    nativeSetActiveTurnMarker(host.activeIndex,host);
    let position=host.actorPosition(host.cameraUnitId);
    call(host,'459487',0x9d,(position.x+1)&0xff,position.y,0xffff);
    call(host,'457428',0x9d,0xffff,3,0,1,1);
    call(host,'45965d',0x0048ce58,0x9d);
    host.waitTicks(4);
    nativeClearActiveTurnMarker(host.activeIndex,host);
    host.activeIndex=decrementLowByte(host.activeIndex);
    nativeSetActiveTurnMarker(host.activeIndex,host);
    call(host,'44049e',host.playerUnitId);
    call(host,'45965d',0x0048ce7c,0x9d);
    call(host,'457428',0x9d,0xffff,2,0,1,1);
    call(host,'45965d',0x0048cea8,0x9d);
    call(host,'45965d',0x0048cedc,0x9d);
    call(host,'45778f',0x9d,2,1,1);
    call(host,'45965d',0x0048cf24,0x9d);
    call(host,'45778f',0x9d,0,1,1);
    call(host,'45965d',0x0048cf58,0x9d);
    call(host,'45778f',0x9d,5,1,1);
    call(host,'45965d',0x0048cf78,0x9d);
    call(host,'457428',0x9d,0xffff,3,0,1,1);
    call(host,'45965d',0x0048cfc0,0x9d);
    call(host,'47467a',0x004b69b0,0,1);
    const budget=call(host,'43f74f',host.playerUnitId)&0xff;
    position=host.actorPosition(host.playerUnitId);
    const packed=position.x&0xff|((position.y&0xff)<<8);
    call(host,'438308',host.playerUnitId,packed,budget,0,0xff,0xff,1);
    call(host,'4350f0',0x004b4250,1);
    const range=call(host,'43f8be',host.playerUnitId)&0xff;
    call(host,'4539dc',0x004b4250,packed,range,0);
    call(host,'453e32',0x004b4250);
    call(host,'453b13',0x004b4250);
    call(host,'457428',0x9d,0xffff,2,0,1,1);
    call(host,'45965d',0x0048cff0,0x9d);
    call(host,'45778f',0x9d,6,1,1);
    call(host,'45965d',0x0048d030,0x9d);
    call(host,'45778f',0x9d,0,1,1);
    call(host,'45965d',0x0048d050,0x9d);
    call(host,'45965d',0x0048d09c,0x9d);
    call(host,'47467a',0x004b69b0,2,1);
    call(host,'4350f0',0x004b4250,0);
    call(host,'4539dc',0x004b4250,packed,0xff,0);
    call(host,'453b13',0x004b4250);
    call(host,'45778f',0x9d,1,1);
    call(host,'45965d',0x0048d0d0,0x9d);
    call(host,'45778f',0x9d,2,1,1);
    call(host,'45965d',0x0048d10c,0x9d);
    nativeClearActiveTurnMarker(host.activeIndex,host);
    call(host,'45778f',0x9d,0,1,1);
    call(host,'45965d',0x0048d158,0x9d);
  }
);

/** Original 0x433BC8 alternate turn refresh controller. */
export const nativeAlternateTurnRefresh=defineNativeFunction(
  {
    address:'0x00433BC8',
    name:'FUN_00433bc8',
    evidence:'docs/native-main/pseudocode/00433bc8.c'
  },
  (host:NativeTurnControllerHost):void=>{
    let position=host.actorPosition(host.cameraUnitId);
    call(host,'459487',0x9d,(position.x-1)&0xff,position.y,0xffff);
    call(host,'457428',0x9d,0xffff,2,0,1,1);
    call(host,'45965d',0x0048d17c,0x9d);
    nativeSetActiveTurnMarker(host.activeIndex,host);
    host.waitTicks(4);
    nativeClearActiveTurnMarker(host.activeIndex,host);
    host.activeIndex=incrementLowByte(host.activeIndex);
    nativeSetActiveTurnMarker(host.activeIndex,host);
    call(host,'457428',0x9d,0xffff,1,0,1,1);
    call(host,'45965d',0x0048d1cc,0x9d);
    call(host,'47467a',0x004b69b0,0,1);
    const budget=call(host,'43f74f',host.enemyUnitId)&0xff;
    position=host.actorPosition(host.enemyUnitId);
    let packed=position.x&0xff|((position.y&0xff)<<8);
    call(host,'438308',host.enemyUnitId,packed,budget,0,0xff,0xff,1);
    call(host,'451c03',0x004b4250,1);
    const range=call(host,'43f8be',host.enemyUnitId)&0xff;
    call(host,'4539dc',0x004b4250,packed,range,0);
    call(host,'453e32',0x004b4250);
    call(host,'453b13',0x004b4250);
    call(host,'45965d',0x0048d1f8,0x9d);
    call(host,'457428',0x9d,0xffff,2,0,1,1);
    call(host,'45965d',0x0048d210,0x9d);
    call(host,'45778f',0x9d,1,1,1);
    call(host,'45965d',0x0048d258,0x9d);
    call(host,'45778f',0x9d,0,1,1);
    call(host,'45965d',0x0048d298,0x9d);
    for(let iteration=0;iteration<6;iteration++){
      nativeClearActiveTurnMarker(host.activeIndex,host);
      host.activeIndex=decrementHighByte(host.activeIndex);
      nativeSetActiveTurnMarker(host.activeIndex,host);
      host.waitTicks(4);
    }
    call(host,'45965d',0x0048d2c0,0x9d);
    call(host,'451c03',0x004b4250,0);
    position=host.actorPosition(host.enemyUnitId);
    packed=position.x&0xff|((position.y&0xff)<<8);
    call(host,'4539dc',0x004b4250,packed,0xff,0);
    call(host,'453b13',0x004b4250);
    position=host.actorPosition(host.cameraUnitId);
    call(host,'459487',0,host.activeIndex&0xff,(host.activeIndex>>>8)&0xff,0xffff);
    call(host,'457428',0x9d,0xffff,1,0,1,1);
    call(host,'45965d',0x0048d2e4,0x9d);
    call(host,'47467a',0x004b69b0,1,1);
    call(host,'4350c0',host.enemyUnitId,position.x&0xff|((position.y&0xff)<<8),0,0);
    call(host,'453b13',0x004b4250);
    call(host,'44a88a',0x004b3d08);
    call(host,'457428',0x9d,0xffff,2,0,1,1);
    call(host,'45965d',0x0048d310,0x9d);
    nativeClearActiveTurnMarker(host.activeIndex,host);
    call(host,'45965d',0x0048d34c,0x9d);
    nativeSetActiveTurnMarker(host.activeIndex,host);
    call(host,'45965d',0x0048d374,0x9d);
    call(host,'47467a',0x004b69b0,0,1);
    const refreshedBudget=call(host,'43f74f',host.enemyUnitId)&0xff;
    call(host,'438308',host.enemyUnitId,packed,refreshedBudget,0,0xff,0xff,1);
    call(host,'451c03',0x004b4250,1);
    call(host,'43f8be',host.enemyUnitId);
    call(host,'4539dc',0x004b4250,packed,0xff,0);
    call(host,'453b13',0x004b4250);
    call(host,'45965d',0x0048d39c,0x9d);
    call(host,'45778f',0x9d,1,1,1);
    call(host,'45965d',0x0048d3d0,0x9d);
    call(host,'47467a',0x004b69b0,0,1);
    call(host,'451c03',0x004b4250,0);
    call(host,'4539dc',0x004b4250,packed,0xff,0);
    nativeClearActiveTurnMarker(host.activeIndex,host);
    call(host,'453b13',0x004b4250);
    call(host,'5bba0',0x004b5e98,host.activeIndex&0xff,(host.activeIndex>>>8)&0xff);
    call(host,'435110',0x004b5e98,1);
    call(host,'435130',0x004b5e98,1);
    call(host,'45e69a');
    nativeSetActiveTurnMarker(host.activeIndex,host);
    call(host,'45778f',0x9d,0,1,1);
    call(host,'45965d',0x0048d3f8,0x9d);
    call(host,'45778f',0x9d,2,1,1);
    call(host,'45965d',0x0048d414,0x9d);
    call(host,'45778f',0x9d,1,1,1);
    call(host,'45965d',0x0048d448,0x9d);
    nativeClearActiveTurnMarker(host.activeIndex,host);
    call(host,'45778f',0x9d,0,1,1);
    call(host,'45965d',0x0048d48c,0x9d);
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
