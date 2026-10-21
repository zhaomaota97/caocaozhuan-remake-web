import {defineNativeFunction} from '../registry';

export const NATIVE_DIRECTIONS=[[0,-1],[1,0],[0,1],[-1,0]] as const;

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

/** Original 0x4077D0, reached through 0x43B470. */
export const nativeMovementType=defineNativeFunction(
  {address:'0x004077D0',name:'FUN_004077D0',evidence:'class animation type mapping'},
  (classId:number)=>classId<39?Math.floor(classId/3):classId<53?classId-26:27
);

/** Original 0x406906 class-byte to ordered movement type accessor. */
export const nativeClassMovementType=defineNativeFunction(
  {address:'0x00406906',name:'FUN_00406906',evidence:'docs/native-main/pseudocode/00406906.c'},
  (classId:number):number=>{
    const value=classId&255;
    return value<0x27?Math.floor(value/3):value<0x35?value-0x1a:0x1b;
  }
);

/** Original 0x43FF6E: selects the `[0x30,0x18,0x0c]` movement table. */
export const nativeMovementUsesLongFrames=defineNativeFunction(
  {address:'0x0043FF6E',name:'FUN_0043FF6E',evidence:'docs/native-main/pseudocode/0043ff6e.c'},
  (classId:number)=>[0,3,4,11,13,17,20].includes(nativeMovementType(classId))
);

export interface NativeMovementFrame {progress:number;frame:number;}

/**
 * Original 0x44201B frame loop. `setting` is byte 0x4B0770+8.
 * Each emitted frame is followed by one native 50ms timer wait.
 */
export const nativeMovementFrames=defineNativeFunction(
  {address:'0x0044201B',name:'FUN_0044201B',evidence:'tests/fixtures/native-movement-animation.json'},
  (classId:number,direction:number,setting=1):NativeMovementFrame[]=>{
    const step=(nativeMovementUsesLongFrames(classId)?[48,24,12]:[48,12,6])[setting];
    if(step===undefined)throw new RangeError(`Unsupported native movement setting: ${setting}`);
    const bank=[1,2,0,2][direction];
    if(bank===undefined)throw new RangeError(`Unsupported native direction: ${direction}`);
    return Array.from({length:48/step},(_,index)=>{
      const progress=(index+1)*step;
      return {progress,frame:bank*2+Math.floor((progress-1)/24)};
    });
  }
);

