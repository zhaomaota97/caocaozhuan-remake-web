import {defineNativeFunction} from '../registry';
import {nativeCopyBytes} from './frameResource';
import {nativeFillMemory} from './recordLeaves';
import type {NativeRecord} from './recordFields';

export interface NativeHexzMapState {
  index:Uint8Array;
  width:number;
  height:number;
}

export interface NativeHexzMapHost {
  beginResource():void;
  openResource(name:string):void;
  readResource(index:number,output:unknown):void;
  closeResource():void;
  endResource():void;
  call(address:string,...args:unknown[]):unknown;
}

/**
 * Original 0x44C1CB HEXZMAP resource load and map-dimension setup.
 *
 * The native bytes at source offsets zero and one are divided by three to
 * produce the map width and height. Their product is copied from resource
 * offset two into the 0x640-byte battle work buffer.
 */
export const nativeLoadHexzMap44c1cb=defineNativeFunction(
  {
    address:'0x0044C1CB',name:'FUN_0044c1cb',
    evidence:
      'docs/native-main/pseudocode/0044c1cb.c; HEXZMAP decoding and resource ' +
      'buffers remain host adapters'
  },
  (
    state:NativeHexzMapState,host:NativeHexzMapHost
  ):void=>{
    host.beginResource();
    host.openResource('HEXZMAP.E5');
    host.readResource(
      state.index[0]??0,host.call('40e090','4ae4c8')
    );
    host.closeResource();
    const widthSource=host.call('47fa40','4ae4c8',0,0,4);
    const heightSource=host.call('47fa40','4ae4c8',1,0,4);
    if(
      !(widthSource instanceof Uint8Array)
      ||!(heightSource instanceof Uint8Array)
    ){
      throw new RangeError('Native HEXZMAP dimension buffer is missing');
    }
    state.width=Math.trunc((widthSource[0]??0)/3);
    state.height=Math.trunc((heightSource[0]??0)/3);
    const count=(Math.imul(state.width,state.height)>>>0);
    const destination=host.call('47fa40','4aeb38',0x640,0,4);
    const source=host.call('47fa40','4ae4c8',2,0,4);
    if(!(destination instanceof Uint8Array)||!(source instanceof Uint8Array)){
      throw new RangeError('Native HEXZMAP work buffer is missing');
    }
    nativeCopyBytes(source,destination,count);
    host.endResource();
  }
);

/**
 * Original 0x44C188 map load followed by the 0x640-byte layer clear.
 */
export const nativeLoadHexzMap44c188=defineNativeFunction(
  {
    address:'0x0044C188',name:'FUN_0044c188',
    evidence:
      'docs/native-main/pseudocode/0044c188.c; map resources and 0x456DE6 ' +
      'layer reconstruction remain host adapters'
  },
  (
    state:NativeHexzMapState,host:NativeHexzMapHost
  ):void=>{
    nativeLoadHexzMap44c1cb(state,host);
    const layer=host.call('47fa40','4aeb38',8000,0,4);
    if(!(layer instanceof Uint8Array)){
      throw new RangeError('Native battle layer buffer is missing');
    }
    nativeFillMemory(layer,0x640,0xff);
    host.call('456de6');
  }
);

export interface NativeSceneNumberState {
  bytes:Uint8Array;
  display:Uint8Array;
  sceneIndex:number;
}

export interface NativeSceneNumberHost {
  call(address:string,...args:unknown[]):unknown;
}

/**
 * Original 0x44C2E3 scenario-number display update.
 */
export const nativeSetSceneNumber44c2e3=defineNativeFunction(
  {
    address:'0x0044C2E3',name:'FUN_0044c2e3',
    evidence:
      'docs/native-main/pseudocode/0044c2e3.c; 0x47C5B4 surface presentation ' +
      'remains a host adapter'
  },
  (
    state:NativeSceneNumberState,value:number,
    host:NativeSceneNumberHost
  ):void=>{
    if(state.bytes.length===0||state.display.length<4){
      throw new RangeError('Native scene-number state is truncated');
    }
    const numbered=value&0xff;
    state.bytes[0]=numbered;
    state.display[2]=Math.trunc(numbered/10)+0x30;
    state.display[3]=numbered%10+0x30;
    const surface=host.call('40e090','4ae4a8');
    host.call('47c5b4','4b7558','48e1f0',surface);
    state.sceneIndex=numbered;
  }
);

export interface NativeCoordinateFallbackHost {
  actor(slot:number):NativeRecord|undefined;
  readWord(address:number):number;
  call(address:string,...args:unknown[]):number;
}

function scanCoordinateFallback(
  start:number,end:number,host:NativeCoordinateFallbackHost
):{packed:number;found:boolean}{
  for(let slot=start;slot<end;slot++){
    const actor=host.actor(slot);
    if(!actor){
      throw new RangeError(`Native actor slot ${slot} is missing`);
    }
    if((host.call('418c90',actor)|0)===2){
      const address=host.call('403360',actor);
      return{packed:host.readWord(address)>>>0,found:true};
    }
  }
  return{packed:0,found:false};
}

/**
 * Original 0x44C38B active-coordinate fallback scan.
 *
 * Class-2 actors are searched in 0..14 first. A nonzero mode then searches
 * friendly slots 15..34 before enemy slots 35..114; mode zero uses the reverse
 * grouping when no early actor is available.
 */
export const nativeFindBattleCoordinates44c38b=defineNativeFunction(
  {
    address:'0x0044C38B',name:'FUN_0044c38b',
    evidence:
      'docs/native-main/pseudocode/0044c38b.c; actor table and packed ' +
      'coordinate access remain host adapters'
  },
  (
    output:Uint8Array,mode:number,host:NativeCoordinateFallbackHost
  ):Uint8Array=>{
    if(output.length<2){
      throw new RangeError('Native coordinate output is truncated');
    }
    let result=scanCoordinateFallback(0,0x0f,host);
    if(mode===0||result.found){
      if(!result.found){
        result=scanCoordinateFallback(0x23,0x73,host);
        if(!result.found)result=scanCoordinateFallback(0x0f,0x23,host);
      }
    }else{
      result=scanCoordinateFallback(0x0f,0x23,host);
      if(!result.found)result=scanCoordinateFallback(0x23,0x73,host);
    }
    output[0]=result.packed&0xff;
    output[1]=(result.packed>>>8)&0xff;
    return output;
  }
);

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
    call(host,'45bba0',0x004b5e98,host.activeIndex&0xff,(host.activeIndex>>>8)&0xff);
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
