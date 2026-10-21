import {defineNativeFunction} from '../registry';

/** Original 0x4117A1 opcode 5 required/forbidden flag predicate. */
export const nativeEexFlagPredicateHandler=defineNativeFunction(
  {address:'0x004117A1',name:'FUN_004117a1',evidence:'docs/native-main/pseudocode/004117a1.c'},
  (required:readonly number[],forbidden:readonly number[],flags:readonly number[]):0|1|5=>{
    for(const flag of [...required,...forbidden]){
      if((flag&0xffff)===0x8000)return 5;
    }
    return required.every(flag=>(flags[flag&0xffff]??0)!==0)
      &&forbidden.every(flag=>(flags[flag&0xffff]??0)===0)?1:0;
  }
);

export interface NativePartySetupCommand {
  mode:number;
  limit:number;
  forced:number[];
  excluded:number[];
}

/** Original 0x415B45 opcode 6 party setup command. */
export const nativeEexPartySetupHandler=defineNativeFunction(
  {address:'0x00415B45',name:'FUN_00415b45',evidence:'docs/native-main/pseudocode/00415b45.c'},
  (values:readonly number[]):{status:1|5;command?:NativePartySetupCommand}=>{
    if((values[0]&0xffff)===0x8000||(values[1]>>>0)===0x80000000)return {status:5};
    return {
      status:1,
      command:{
        mode:values[0]&0xffff,
        limit:(values[1]>>>0)===0?1:values[1]&255,
        forced:values.slice(2,7),
        excluded:values.slice(7,12)
      }
    };
  }
);

export interface NativeSceneSwitchCommand {mode:number;value?:number;}

/** Original 0x413D13 opcode 39 scene switch. */
export const nativeEexSceneSwitchHandler=defineNativeFunction(
  {address:'0x00413D13',name:'FUN_00413d13',evidence:'docs/native-main/pseudocode/00413d13.c'},
  (values:readonly number[]):{status:2|5;command?:NativeSceneSwitchCommand}=>{
    for(const value of values){
      if((value&0xffff)===0x8000)return {status:5};
    }
    const mode=values[0]&0xffff;
    const raw=mode===0?values[1]:mode===1?values[2]:mode===2?values[3]:mode===3?values[4]:undefined;
    return {
      status:2,
      command:{
        mode,
        value:raw===undefined?undefined:(raw&0xffff)===0xffff?0:raw&0xffff
      }
    };
  }
);

export interface NativeMapSceneCommand {
  mode:number;
  x:number;
  y:number;
  first:number;
  second:number;
}

/** Original 0x413010 opcode 48 map-object placement command. */
export const nativeEexMapSceneHandler=defineNativeFunction(
  {address:'0x00413010',name:'FUN_00413010',evidence:'docs/native-main/pseudocode/00413010.c'},
  (values:readonly number[]):{status:1|5;command?:NativeMapSceneCommand}=>{
    if((values[0]&0xffff)===0x8000||(values[1]>>>0)===0x80000000
      ||(values[2]>>>0)===0x80000000||(values[3]&0xffff)===0x8000
      ||(values[4]&0xffff)===0x8000)return {status:5};
    return {
      status:1,
      command:{
        mode:values[0]&0xffff,x:values[1]&0xffff,y:values[2]&0xffff,
        first:values[3]&0xffff,second:values[4]&0xffff
      }
    };
  }
);

export interface NativeItemSlotCommand {
  unitId:number;
  slots:Array<{slot:number;itemId:number;parameter:number}>;
}

/** Original 0x416319 opcode 62 character equipment/item attribute command. */
export const nativeEexItemSlotHandler=defineNativeFunction(
  {address:'0x00416319',name:'FUN_00416319',evidence:'docs/native-main/pseudocode/00416319.c'},
  (values:readonly number[]):{status:0|1|5;command?:NativeItemSlotCommand}=>{
    for(const value of values){
      if((value&0xffff)===0x8000)return {status:5};
    }
    const unitId=values[0]&0xffff;
    if(unitId===0xffff||unitId>0x1ff)return {status:0};
    const one=(value:number)=>value===0xffff?0:value&0xffff;
    return {
      status:1,
      command:{
        unitId,
        slots:[
          {slot:0,itemId:one(values[1]),parameter:one(values[2])},
          {slot:1,itemId:one(values[3]),parameter:one(values[4])},
          {slot:2,itemId:one(values[5]),parameter:255}
        ]
      }
    };
  }
);

export interface NativePreappliedCommand {
  opcode:number;
  rows:number[][];
}

function validatePreapplied(values:readonly number[],width:number):0|5{
  const rowCount=values.length/width;
  for(let index=0;index<values.length;index++){
    if((values[index]>>>0)===0x80000000||(values[index]&0xffff)===0x8000)return 5;
    if(index>=rowCount*width)return 5;
  }
  return 0;
}

function preappliedRows(values:readonly number[],width:number):number[][]{
  return Array.from({length:Math.floor(values.length/width)},(_,row)=>
    values.slice(row*width,(row+1)*width)
  );
}

/** Original 0x4122F1 opcode 69 pre-battle setup frame. */
export const nativeEexPreapply69Handler=defineNativeFunction(
  {address:'0x004122F1',name:'FUN_004122f1',status:'partial',evidence:'docs/native-main/pseudocode/004122f1.c'},
  (values:readonly number[]):{status:1|5;command?:NativePreappliedCommand}=>
    validatePreapplied(values,10)===5
      ?{status:5}
      :{status:1,command:{opcode:69,rows:preappliedRows(values,10)}}
);

/** Original 0x4125C5 opcode 70 pre-battle actor setup frame. */
export const nativeEexPreapply70Handler=defineNativeFunction(
  {address:'0x004125C5',name:'FUN_004125c5',status:'partial',evidence:'docs/native-main/pseudocode/004125c5.c'},
  (values:readonly number[]):{status:1|5;command?:NativePreappliedCommand}=>
    validatePreapplied(values,11)===5
      ?{status:5}
      :{status:1,command:{opcode:70,rows:preappliedRows(values,11)}}
);

/** Original 0x4129A4 opcode 71 pre-battle actor setup frame. */
export const nativeEexPreapply71Handler=defineNativeFunction(
  {address:'0x004129A4',name:'FUN_004129a4',status:'partial',evidence:'docs/native-main/pseudocode/004129a4.c'},
  (values:readonly number[]):{status:1|5;command?:NativePreappliedCommand}=>
    validatePreapplied(values,11)===5
      ?{status:5}
      :{status:1,command:{opcode:71,rows:preappliedRows(values,11)}}
);

/** Original 0x412DD6 opcode 72 pre-battle actor setup frame. */
export const nativeEexPreapply72Handler=defineNativeFunction(
  {address:'0x00412DD6',name:'FUN_00412dd6',status:'partial',evidence:'docs/native-main/pseudocode/00412dd6.c'},
  (values:readonly number[]):{status:1|5;command?:NativePreappliedCommand}=>
    validatePreapplied(values,6)===5
      ?{status:5}
      :{status:1,command:{opcode:72,rows:preappliedRows(values,6)}}
);
