import {defineNativeFunction} from '../registry';
import {nativeEffectRelationClass} from './recordLeaves';
import {nativeReadFirstDwordActor} from './miscNativeFunctions';

export const NATIVE_DIRECTIONS=[[0,-1],[1,0],[0,1],[-1,0]] as const;
export const NATIVE_EIGHT_DIRECTIONS=[
  [0,-1],[1,0],[0,1],[-1,0],
  [1,-1],[1,1],[-1,1],[-1,-1]
] as const;

export interface NativeMapPositionState {
  initialized:boolean;
  x:number;
  y:number;
}

export interface NativeMapPositionHost {
  initialize():void;
}

/** Original 0x4359F5 eight-direction map position advance. */
export const nativeAdvanceMapPosition=defineNativeFunction(
  {
    address:'0x004359F5',
    name:'FUN_004359f5',
    evidence:'docs/native-main/pseudocode/004359f5.c'
  },
  (
    state:NativeMapPositionState,input:{x:number;y:number},
    direction:number,width:number,height:number,
    host:NativeMapPositionHost
  ):NativeMapPositionState=>{
    if(!state.initialized){
      state.initialized=true;
      host.initialize();
    }
    const delta=NATIVE_EIGHT_DIRECTIONS[direction&0xff];
    if(!delta)throw new RangeError(`Unsupported native direction ${direction}`);
    state.x=(input.x+delta[0])&0xff;
    state.y=(input.y+delta[1])&0xff;
    if((width>>>0)<=state.x||(height>>>0)<=state.y)state.x=0xff;
    return state;
  }
);

/** Original 0x435884 map actor/occupancy lookup. */
export const nativeMapOccupancyAt=defineNativeFunction(
  {
    address:'0x00435884',
    name:'FUN_00435884',
    evidence:'docs/native-main/pseudocode/00435884.c'
  },
  (x:number,y:number,width:number,height:number,occupancy:ArrayLike<number>):number=>{
    if((x&255)>=width||(y&255)>=height)return 0xff;
    const value=occupancy[(y&255)*width+(x&255)]??0xff;
    return value>0x72?0xff:value;
  }
);

/** Original 0x435991 terrain-layer lookup. */
export const nativeMapTerrainAt=defineNativeFunction(
  {
    address:'0x00435991',
    name:'FUN_00435991',
    evidence:'docs/native-main/pseudocode/00435991.c'
  },
  (x:number,y:number,width:number,height:number,terrain:ArrayLike<number>):number=>{
    if((x&255)>=width||(y&255)>=height)return 0xff;
    return terrain[(y&255)*width+(x&255)]??0xff;
  }
);

/**
 * Original 0x4351C0. The first two actor bytes are resolved through
 * 0x435991 and the resulting terrain is passed to the 0x435182 relation-class
 * predicate.
 */
export const nativeTerrainRelationClass=defineNativeFunction(
  {
    address:'0x004351C0',
    name:'FUN_004351c0',
    evidence:'docs/native-main/pseudocode/004351c0.c'
  },
  (input:{
    x:number;y:number;width:number;height:number;
    terrain:ArrayLike<number>;
  }):0|1=>nativeEffectRelationClass(nativeMapTerrainAt(
    input.x,input.y,input.width,input.height,input.terrain
  ))
);

export function movementTypeFromClassByte(classId:number):number{
  const value=classId&255;
  return value<39?Math.floor(value/3):value<53?value-26:27;
}

/** Original 0x4077D0, reached through 0x43B470 with a character record. */
export const nativeMovementType=defineNativeFunction(
  {address:'0x004077D0',name:'FUN_004077D0',evidence:'class animation type mapping'},
  (record:{bytes:Uint8Array}):number=>{
    const classId=record.bytes[0x2b];
    if(classId===undefined){
      throw new RangeError('Native character class byte +0x2B is missing');
    }
    return movementTypeFromClassByte(classId);
  }
);

/** Original 0x406906 class-byte to ordered movement type accessor. */
export const nativeClassMovementType=defineNativeFunction(
  {address:'0x00406906',name:'FUN_00406906',evidence:'docs/native-main/pseudocode/00406906.c'},
  (classId:number):number=>{
    const value=classId&255;
    return value<0x27?Math.floor(value/3):value<0x35?value-0x1a:0x1b;
  }
);

export interface NativeCharacterRecordHost {
  characterRecord(unitId:number):{bytes:Uint8Array};
}

/** Original 0x43FF6E: selects the `[0x30,0x18,0x0c]` movement table. */
export const nativeMovementUsesLongFrames=defineNativeFunction(
  {address:'0x0043FF6E',name:'FUN_0043FF6E',evidence:'docs/native-main/pseudocode/0043ff6e.c'},
  (
    actor:{bytes:Uint8Array},host:NativeCharacterRecordHost
  ):boolean=>[0,3,4,11,13,17,20].includes(
    nativeMovementType(host.characterRecord(nativeReadFirstDwordActor(actor)))
  )
);

export interface NativeMovementFrame {progress:number;frame:number;}

export interface NativeMovementCameraStep {
  cameraX:number;
  cameraY:number;
  scroll?:{x:number;y:number;mode:0};
}

/**
 * Camera branch of the registered 0x44201B movement function. It scrolls by
 * one tile only when the destination crosses the corresponding viewport edge.
 * Graphics, timer and audio sinks remain host concerns.
 */
export function nativeMovementCameraStep(input:{
  cameraX:number;
  cameraY:number;
  viewportWidth:number;
  viewportHeight:number;
  actorX:number;
  actorY:number;
  direction:number;
  mapWidth:number;
  mapHeight:number;
}):NativeMovementCameraStep{
  const cameraX=Math.trunc(input.cameraX/0x30)&255;
  const cameraY=Math.trunc(input.cameraY/0x30)&255;
  const width=Math.trunc(input.viewportWidth/0x30)&255;
  const height=Math.trunc(input.viewportHeight/0x30)&255;
  const actorX=input.actorX&255;
  const actorY=input.actorY&255;
  let scroll:{x:number;y:number;mode:0}|undefined;
  if(input.direction===0){
    if(cameraY!==0&&cameraY>=actorY-1)scroll={x:cameraX,y:(cameraY-1)&255,mode:0};
  }else if(input.direction===1){
    const right=(cameraX+width)&255;
    if(actorX+1>=right&&(input.mapWidth&255)>right){
      scroll={x:(cameraX+1)&255,y:cameraY,mode:0};
    }
  }else if(input.direction===2){
    const bottom=(cameraY+height)&255;
    if(actorY+1>=bottom&&(input.mapHeight&255)>bottom){
      scroll={x:cameraX,y:(cameraY+1)&255,mode:0};
    }
  }else if(input.direction===3){
    if(cameraX!==0&&cameraX>=actorX-1)scroll={x:(cameraX-1)&255,y:cameraY,mode:0};
  }
  return {
    cameraX:scroll?scroll.x*0x30:input.cameraX,
    cameraY:scroll?scroll.y*0x30:input.cameraY,
    ...(scroll?{scroll}:{})
  };
}

/**
 * Original 0x44201B frame loop. `setting` is byte 0x4B0770+8.
 * Each emitted frame is followed by one native 50ms timer wait.
 */
export const nativeMovementFrames=defineNativeFunction(
  {address:'0x0044201B',name:'FUN_0044201B',evidence:'tests/fixtures/native-movement-animation.json'},
  (classId:number,direction:number,setting=1):NativeMovementFrame[]=>{
    const step=([0,3,4,11,13,17,20].includes(nativeClassMovementType(classId))
      ?[48,24,12]:[48,12,6])[setting];
    if(step===undefined)throw new RangeError(`Unsupported native movement setting: ${setting}`);
    const bank=[1,2,0,2][direction];
    if(bank===undefined)throw new RangeError(`Unsupported native direction: ${direction}`);
    return Array.from({length:48/step},(_,index)=>{
      const progress=(index+1)*step;
      return {progress,frame:bank*2+Math.floor((progress-1)/24)};
    });
  }
);

