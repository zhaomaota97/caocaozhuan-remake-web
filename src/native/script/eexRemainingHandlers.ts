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

export interface NativeActorSetupRecord {
  bytes:Uint8Array;
}

export interface NativeActorSetupCommand {
  recordIndex:number;
  unitId:number;
  field14:number;
  field18:number;
  field1c:number;
  field20:number;
  field21:number;
}

export interface NativePreapply69State {
  globals:{bytes:Uint8Array};
  preBattle:{bytes:Uint8Array};
  scenarioConfig:{bytes:Uint8Array};
}

export interface NativePreapply69Values {
  enabled:boolean;
  partyFlag:number;
  configByte:number;
  levelByte:number;
  firstPresent:boolean;
  firstValue:number;
  secondPresent:boolean;
  secondValue:number;
  option21:number;
  option22:number;
}

export interface NativePreapply70State {
  records:readonly NativeActorSetupRecord[];
  average:number;
  levelByte:number;
}

function writeSetupByte(record:{bytes:Uint8Array},offset:number,value:number):void{
  if(offset<0||offset>=record.bytes.length){
    throw new RangeError(`Native setup byte +0x${offset.toString(16)} is missing`);
  }
  record.bytes[offset]=value&0xff;
}

function writeSetupWord(
  record:{bytes:Uint8Array},offset:number,value:number
):void{
  if(offset<0||offset+2>record.bytes.length){
    throw new RangeError(`Native setup word +0x${offset.toString(16)} is missing`);
  }
  record.bytes[offset]=value&0xff;
  record.bytes[offset+1]=(value>>>8)&0xff;
}

function writeSetupDword(
  record:{bytes:Uint8Array},offset:number,value:number
):void{
  if(offset<0||offset+4>record.bytes.length){
    throw new RangeError(`Native setup dword +0x${offset.toString(16)} is missing`);
  }
  for(let index=0;index<4;index++){
    record.bytes[offset+index]=value>>>(index*8);
  }
}

function nativeSetupDirectionBits(direction:number):number{
  switch(direction&0xff){
    case 0:return 0x20;
    case 1:return 0x08;
    case 2:return 0x40;
    case 3:return 0x10;
    default:return 0x40;
  }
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

/**
 * Original 0x4122F1 opcode 69 pre-battle configuration.
 *
 * The ten parameters update 0x494FD0, 0x496C94..9F, 0x496E21..23 and the
 * 0x492F90 scenario record byte at +0x3D0E. `0xFFFF` defaults are distinct
 * from missing-parameter status 5.
 */
export const nativeEexPreapply69Handler=defineNativeFunction(
  {
    address:'0x004122F1',name:'FUN_004122f1',
    evidence:'docs/native-main/pseudocode/004122f1.c'
  },
  (
    values:readonly number[],
    state:NativePreapply69State
  ):{status:1|5;values?:NativePreapply69Values}=>{
    for(let index=0;index<10;index++){
      const value=values[index];
      if(value===undefined)return{status:5};
      if(index===2){
        if((value>>>0)===0x80000000)return{status:5};
      }else if((value&0xffff)===0x8000)return{status:5};
    }

    const enabled=(values[0]!&0xffff)!==0;
    const partyFlag=values[1]!&0xff;
    const configByte=values[2]!&0xff;
    const levelValue=values[3]!&0xffff;
    const levelByte=levelValue===0xffff?0:(
      levelValue<0x33
        ?levelValue&0xff
        :(-(
          ((levelValue&0xff)>0x7f?levelValue&0xff-0x100:levelValue&0xff)
          -0x32
        ))&0xff
    );
    const firstRaw=values[5]!&0xffff;
    const secondRaw=values[7]!&0xffff;
    const firstValue=firstRaw;
    const secondValue=secondRaw;
    const option21=(values[8]!&0xffff)===0xffff?0:values[8]!&0xff;
    const option22=(values[9]!&0xffff)===0xffff?1:values[9]!&0xff;
    const normalized:NativePreapply69Values={
      enabled,partyFlag,configByte,levelByte,
      firstPresent:firstRaw!==0xffff,firstValue,
      secondPresent:secondRaw!==0xffff,secondValue,
      option21,option22
    };

    writeSetupWord(state.preBattle,0,enabled?1:0);
    writeSetupByte(state.globals,0x0f,partyFlag);
    writeSetupByte(state.scenarioConfig,0x3d0e,configByte);
    writeSetupByte(state.globals,0x193,levelByte);
    writeSetupWord(state.globals,0x04,normalized.firstPresent?1:0);
    writeSetupWord(state.globals,0x06,firstValue);
    writeSetupWord(state.globals,0x08,normalized.secondPresent?1:0);
    writeSetupWord(state.globals,0x0a,secondValue);
    writeSetupByte(state.globals,0x191,option21);
    writeSetupByte(state.globals,0x192,option22);
    return{status:1,values:normalized};
  }
);

/**
 * Original 0x4125C5 opcode 70 source-record setup.
 *
 * Twenty 11-parameter rows target records 0x0F..0x22. The native tier base is
 * the signed-byte sum of 0x41885A and 0x496E23, clamped to at least one.
 */
export const nativeEexPreapply70Handler=defineNativeFunction(
  {
    address:'0x004125C5',name:'FUN_004125c5',
    evidence:'docs/native-main/pseudocode/004125c5.c'
  },
  (
    values:readonly number[],
    state:NativePreapply70State
  ):{status:1|5;rowsWritten:number}=>{
    const levelByte=((state.average&0xff)+(state.levelByte&0xff))&0xff;
    const baseLevel=levelByte<1||levelByte>=0x80?1:levelByte;
    let rowsWritten=0;
    for(let row=0;row<20;row++){
      const cursor=row*11;
      const raw:number[]=[];
      for(let field=0;field<11;field++){
        const value=values[cursor+field];
        if(value===undefined)return{status:5,rowsWritten};
        if(field===2||field===3){
          if((value>>>0)===0x80000000)return{status:5,rowsWritten};
        }else if((value&0xffff)===0x8000){
          return{status:5,rowsWritten};
        }
        raw.push(value);
      }
      const unitId=raw[0]!&0xffff;
      if(unitId===0xffff)continue;
      const record=state.records[0x0f+row];
      if(!record||record.bytes.length<0x22){
        throw new RangeError(`Native opcode-70 record ${0x0f+row} is truncated`);
      }
      const movementFlag=(raw[1]!&0xffff)===0xffff?0:raw[1]!&0xffff;
      let aiMode=(raw[7]!&0xffff)===0xffff?1:raw[7]!&0xffff;
      let tierValue=(raw[5]!&0xffff)===0xffff?0:raw[5]!&0xffff;
      const stateValue=(raw[6]!&0xffff)===0xffff?2:raw[6]!&0xff;
      const direction=raw[4]!&0xff;
      if(tierValue<0x33){
        const sum=baseLevel+(tierValue&0xff);
        tierValue=sum>=0x32?0x32:sum;
      }else{
        const subtract=(tierValue&0xff)-0x32;
        tierValue=subtract<baseLevel?baseLevel-subtract:0;
      }
      writeSetupDword(record,0,unitId);
      writeSetupByte(record,4,raw[2]!&0xff);
      writeSetupByte(record,5,raw[3]!&0xff);
      writeSetupDword(
        record,8,
        (movementFlag!==0?4:0)|2|nativeSetupDirectionBits(direction)
      );
      writeSetupByte(record,0x11,tierValue);
      writeSetupByte(record,0x10,stateValue);
      writeSetupByte(record,0x0c,aiMode&0xff);
      if(aiMode===3||aiMode===5){
        writeSetupWord(record,0x0e,raw[8]!&0xffff);
      }else if(aiMode===4||aiMode===6){
        writeSetupByte(record,0x0e,raw[9]!&0xff);
        writeSetupByte(record,0x0f,raw[10]!&0xff);
      }
      writeSetupDword(record,0x14,0);
      writeSetupDword(record,0x18,0);
      writeSetupDword(record,0x1c,0);
      writeSetupByte(record,0x20,1);
      writeSetupByte(record,0x21,1);
      rowsWritten++;
    }
    return{status:1,rowsWritten};
  }
);

/**
 * Original 0x4129A4 opcode 71 source-record setup.
 *
 * Eighty 12-parameter rows target records 0x23..0x72. This branch keeps the
 * two tag-0x26 presence bits, always sets flag bit 1, and writes the tier,
 * direction, AI and conditional target fields at the native offsets.
 */
export const nativeEexPreapply71Handler=defineNativeFunction(
  {
    address:'0x004129A4',name:'FUN_004129a4',
    evidence:'docs/native-main/pseudocode/004129a4.c'
  },
  (
    values:readonly number[],
    state:NativePreapply70State
  ):{status:1|5;rowsWritten:number}=>{
    const levelByte=((state.average&0xff)+(state.levelByte&0xff))&0xff;
    const baseLevel=levelByte<1||levelByte>=0x80?1:levelByte;
    let rowsWritten=0;
    for(let row=0;row<80;row++){
      const cursor=row*12;
      const raw:number[]=[];
      for(let field=0;field<12;field++){
        const value=values[cursor+field];
        if(value===undefined)return{status:5,rowsWritten};
        if(field===3||field===4||field===10||field===11){
          if((value>>>0)===0x80000000)return{status:5,rowsWritten};
        }else if((value&0xffff)===0x8000){
          return{status:5,rowsWritten};
        }
        raw.push(value);
      }
      const unitId=raw[0]!&0xffff;
      if(unitId===0xffff)continue;
      const record=state.records[0x23+row];
      if(!record||record.bytes.length<0x22){
        throw new RangeError(`Native opcode-71 record ${0x23+row} is truncated`);
      }
      const firstPresence=(raw[1]!&0xffff)===0xffff?0:raw[1]!&0xffff;
      const secondPresence=(raw[2]!&0xffff)===0xffff?0:raw[2]!&0xffff;
      let aiMode=(raw[8]!&0xffff)===0xffff?1:raw[8]!&0xffff;
      let tierValue=(raw[6]!&0xffff)===0xffff?0:raw[6]!&0xffff;
      const stateValue=(raw[7]!&0xffff)===0xffff?2:raw[7]!&0xff;
      const direction=raw[5]!&0xff;
      if(tierValue<0x33){
        const sum=baseLevel+(tierValue&0xff);
        tierValue=sum>=0x32?0x32:sum;
      }else{
        const subtract=(tierValue&0xff)-0x32;
        tierValue=subtract<baseLevel?baseLevel-subtract:0;
      }
      writeSetupDword(record,0,unitId);
      writeSetupByte(record,4,raw[3]!&0xff);
      writeSetupByte(record,5,raw[4]!&0xff);
      writeSetupDword(
        record,8,
        1|(firstPresence!==0?2:0)|(secondPresence!==0?4:0)
          |nativeSetupDirectionBits(direction)
      );
      writeSetupByte(record,0x11,tierValue);
      writeSetupByte(record,0x10,stateValue);
      writeSetupByte(record,0x0c,aiMode&0xff);
      if(aiMode===3||aiMode===5){
        writeSetupWord(record,0x0e,raw[9]!&0xffff);
      }else if(aiMode===4||aiMode===6){
        writeSetupByte(record,0x0e,raw[10]!&0xff);
        writeSetupByte(record,0x0f,raw[11]!&0xff);
      }
      writeSetupDword(record,0x14,0);
      writeSetupDword(record,0x18,0);
      writeSetupDword(record,0x1c,0);
      writeSetupByte(record,0x20,1);
      writeSetupByte(record,0x21,1);
      rowsWritten++;
    }
    return{status:1,rowsWritten};
  }
);

/**
 * Original 0x412DD6 opcode 72 actor setup write.
 *
 * The handler reads tags 2, 0x3B, 0x49, 0x3C, 0x49 and 0x3D in order, scans
 * the 0x73 records starting at source slot 0x0F for a matching first dword,
 * then writes bytes into offsets +0x14, +0x18, +0x1C, +0x20 and +0x21 of the
 * 0x40-byte record.
 */
export const nativeEexPreapply72Handler=defineNativeFunction(
  {
    address:'0x00412DD6',name:'FUN_00412dd6',
    evidence:'docs/native-main/pseudocode/00412dd6.c'
  },
  (
    values:readonly number[],
    records:readonly NativeActorSetupRecord[]
  ):{status:0|1|5;command?:NativeActorSetupCommand}=>{
    for(let index=0;index<6;index++){
      if((values[index]>>>0)===0x80000000
        ||(values[index]&0xffff)===0x8000)return{status:5};
    }
    const unitId=values[0]&0xffff;
    if(unitId===0xffff||unitId>0x1ff)return{status:0};
    const normalized=(value:number):number=>
      (value&0xffff)===0xffff?0:value&0xff;
    const command:NativeActorSetupCommand={
      recordIndex:0xff,
      unitId,
      field14:normalized(values[1]!),
      field18:normalized(values[3]!),
      field1c:normalized(values[5]!),
      field20:normalized(values[2]!),
      field21:normalized(values[4]!)
    };
    for(let index=0x0f;index<0x73;index++){
      const record=records[index];
      if(!record)continue;
      if(record.bytes.length<0x22){
        throw new RangeError(`Native actor setup record ${index} is truncated`);
      }
      const recordUnitId=(
        record.bytes[0]|(record.bytes[1]<<8)
        |(record.bytes[2]<<16)|(record.bytes[3]<<24)
      )>>>0;
      if(recordUnitId!==unitId)continue;
      new DataView(
        record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
      ).setUint32(0x14,command.field14,true);
      new DataView(
        record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
      ).setUint32(0x18,command.field18,true);
      new DataView(
        record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
      ).setUint32(0x1c,command.field1c,true);
      record.bytes[0x20]=command.field20;
      record.bytes[0x21]=command.field21;
      command.recordIndex=index;
      return{status:1,command};
    }
    return{status:0};
  }
);
