import {defineNativeFunction} from '../registry';
import {nativeCharacterRecordPointer} from './recordLeaves';

function noOp(address:string,name:string,evidenceFile:string){
  return defineNativeFunction(
    {address,name,evidence:`docs/native-main/pseudocode/${evidenceFile}.c`},
    ():void=>{}
  );
}

export const nativeNoop42c45a=noOp('0x0042C45A','FUN_0042c45a','0042c45a');
export const nativeNoop4327ea=noOp('0x004327EA','FUN_004327ea','004327ea');
export const nativeNoop435aa8=noOp('0x00435AA8','FUN_00435aa8','00435aa8');
export const nativeNoop4431aa=noOp('0x004431AA','FUN_004431aa','004431aa');
export const nativeNoop453ffe=noOp('0x00453FFE','FUN_00453ffe','00453ffe');
export const nativeNoop45418a=noOp('0x0045418A','FUN_0045418a','0045418a');
export const nativeNoop4544ce=noOp('0x004544CE','FUN_004544ce','004544ce');
export const nativeNoop455fda=noOp('0x00455FDA','FUN_00455fda','00455fda');
export const nativeNoop41799a=noOp('0x0041799A','FUN_0041799a','0041799a');
export const nativeNoop42b510=noOp('0x0042B510','FUN_0042b510','0042b510');
export const nativeNoop451a44=noOp('0x00451A44','FUN_00451a44','00451a44');
export const nativeNoop46d42f=noOp('0x0046D42F','FUN_0046d42f','0046d42f');
export const nativeNoop40e240=noOp('0x0040E240','FUN_0040e240','0040e240');
export const nativeNoop47c29f=noOp('0x0047C29F','FUN_0047c29f','0047c29f');
export const nativeNoop47c5a9=noOp('0x0047C5A9','FUN_0047c5a9','0047c5a9');
export const nativeNoop47f96b=noOp('0x0047F96B','FUN_0047f96b','0047f96b');

// Each thunk only invokes a ported no-op or the identity function 0x45F710.
export const nativeThunk195a0=noOp('0x004195A0','FUN_004195a0','004195a0');
export const nativeThunk2b0a0=noOp('0x0042B0A0','FUN_0042b0a0','0042b0a0');
export const nativeThunk2b2e9=noOp('0x0042B2E9','FUN_0042b2e9','0042b2e9');
export const nativeThunk2b4d0=noOp('0x0042B4D0','FUN_0042b4d0','0042b4d0');
export const nativeThunk2c450=noOp('0x0042C450','FUN_0042c450','0042c450');
export const nativeThunk327e0=noOp('0x004327E0','FUN_004327e0','004327e0');
export const nativeThunk449ac0=noOp('0x00449AC0','FUN_00449ac0','00449ac0');
export const nativeThunk4fa10=noOp('0x0044FA10','FUN_0044fa10','0044fa10');
export const nativeThunk55fd0=noOp('0x00455FD0','FUN_00455fd0','00455fd0');
export const nativeThunk5f880=noOp('0x0045F880','FUN_0045f880','0045f880');
export const nativeThunk5f8bf=noOp('0x0045F8BF','FUN_0045f8bf','0045f8bf');
export const nativeThunk7c50e=noOp('0x0047C50E','FUN_0047c50e','0047c50e');
export const nativeThunk7c638=noOp('0x0047C638','FUN_0047c638','0047c638');
export const nativeThunk2b07f=noOp('0x0042B07F','FUN_0042b07f','0042b07f');
export const nativeThunk2b2c8=noOp('0x0042B2C8','FUN_0042b2c8','0042b2c8');
export const nativeThunk33340=noOp('0x00433340','FUN_00433340','00433340');
export const nativeThunk35150=noOp('0x00435150','FUN_00435150','00435150');
export const nativeThunk35169=noOp('0x00435169','FUN_00435169','00435169');
export const nativeThunk449acf=noOp('0x00449ACF','FUN_00449acf','00449acf');

export const nativeConstantFive=defineNativeFunction(
  {address:'0x0041C3B0',name:'FUN_0041c3b0',evidence:'docs/native-main/pseudocode/0041c3b0.c'},
  ():5=>5
);
export interface NativeAtomicLongState {value:number;}

/** Original 0x4036A0 InterlockedExchange wrapper. */
export const nativeAtomicExchangeLong=defineNativeFunction(
  {
    address:'0x004036A0',
    name:'FUN_004036a0',
    evidence:'docs/native-main/pseudocode/004036a0.c'
  },
  (state:NativeAtomicLongState,value:number):number=>{
    const previous=state.value|0;
    state.value=value|0;
    return previous;
  }
);

export const nativeConstantOne284bc=defineNativeFunction(
  {address:'0x004284BC',name:'FUN_004284bc',evidence:'docs/native-main/pseudocode/004284bc.c'},
  ():1=>1
);
export const nativeConstantOne41947e=defineNativeFunction(
  {
    address:'0x0041947E',
    name:'FUN_0041947e',
    evidence:'data/native/discovered-functions.json#0x0041947e'
  },
  ():1=>1
);
export const nativeConstantZero=defineNativeFunction(
  {address:'0x00418C20',name:'FUN_00418c20',evidence:'docs/native-main/pseudocode/00418c20.c'},
  ():0=>0
);
export const nativeConstantZero42a4e7=defineNativeFunction(
  {address:'0x0042A4E7',name:'FUN_0042a4e7',evidence:'docs/native-main/pseudocode/0042a4e7.c'},
  ():0=>0
);
export const nativeConstantOne40e3d0=defineNativeFunction(
  {address:'0x0040E3D0',name:'FUN_0040e3d0',evidence:'docs/native-main/pseudocode/0040e3d0.c'},
  ():1=>1
);
export const nativeConstantFive410598=defineNativeFunction(
  {address:'0x00410598',name:'FUN_00410598',evidence:'docs/native-main/pseudocode/00410598.c'},
  ():5=>5
);
export const nativeConstantOne4108fb=defineNativeFunction(
  {address:'0x004108FB',name:'FUN_004108fb',evidence:'docs/native-main/pseudocode/004108fb.c'},
  ():1=>1
);
export const nativeConstantOne4108e9=defineNativeFunction(
  {address:'0x004108E9',name:'FUN_004108e9',evidence:'docs/native-main/pseudocode/004108e9.c'},
  ():1=>1
);
export const nativeConstantZero4758a0=defineNativeFunction(
  {address:'0x004758A0',name:'FUN_004758a0',evidence:'docs/native-main/pseudocode/004758a0.c'},
  ():0=>0
);
export const nativeConstantZero47f96c=defineNativeFunction(
  {address:'0x0047F96C',name:'FUN_0047f96c',evidence:'docs/native-main/pseudocode/0047f96c.c'},
  ():0=>0
);
export const nativeIdentity45f710=defineNativeFunction(
  {address:'0x0045F710',name:'FUN_0045f710',evidence:'docs/native-main/pseudocode/0045f710.c'},
  <T>(value:T):T=>value
);

export const nativePointerIsNull=defineNativeFunction(
  {address:'0x0041A0A4',name:'FUN_0041a0a4',evidence:'docs/native-main/pseudocode/0041a0a4.c'},
  (value:number):boolean=>(value>>>0)===0
);
export const nativeState28EqualsOne=defineNativeFunction(
  {address:'0x00426317',name:'FUN_00426317',evidence:'docs/native-main/pseudocode/00426317.c'},
  (value:number):boolean=>(value|0)===1
);
export const nativeState28EqualsThree=defineNativeFunction(
  {address:'0x00426334',name:'FUN_00426334',evidence:'docs/native-main/pseudocode/00426334.c'},
  (value:number):boolean=>(value|0)===3
);
export const nativeState30EqualsTwo=defineNativeFunction(
  {address:'0x00426351',name:'FUN_00426351',evidence:'docs/native-main/pseudocode/00426351.c'},
  (value:number):boolean=>(value|0)===2
);
export const nativeState30EqualsFour=defineNativeFunction(
  {address:'0x0042636E',name:'FUN_0042636e',evidence:'docs/native-main/pseudocode/0042636e.c'},
  (value:number):boolean=>(value|0)===4
);
export const nativeState28EqualsFive=defineNativeFunction(
  {address:'0x0042638B',name:'FUN_0042638b',evidence:'docs/native-main/pseudocode/0042638b.c'},
  (value:number):boolean=>(value|0)===5
);
export const nativeState30EqualsSix=defineNativeFunction(
  {address:'0x004263A8',name:'FUN_004263a8',evidence:'docs/native-main/pseudocode/004263a8.c'},
  (value:number):boolean=>(value|0)===6
);
export const nativeEffectIdEquals22=defineNativeFunction(
  {address:'0x00449C36',name:'FUN_00449c36',evidence:'docs/native-main/pseudocode/00449c36.c'},
  (value:number):boolean=>(value&255)===0x16
);
export interface NativeIndexedPointerStateRecord {
  bytes:Uint8Array;
}

export interface NativeIndexedPointerStateHost {
  record(index:number):NativeIndexedPointerStateRecord;
}

/**
 * Original 0x4031E8 indexed item-state predicate. Index zero also requires
 * state +0x10 to differ from 2; every index returns true when that byte is 3.
 */
export const nativeIndexedPointerStateSelected=defineNativeFunction(
  {
    address:'0x004031E8',
    name:'FUN_004031e8',
    evidence:'docs/native-main/pseudocode/004031e8.c'
  },
  (
    state:NativeIndexedPointerStateRecord,index:number,
    host:NativeIndexedPointerStateHost
  ):0|1=>{
    const count=state.bytes[0]??0;
    if((index&255)>=count)return 0;
    const value=host.record(index&255).bytes[0x10]??0xff;
    return ((index&255)===0&&value!==2)||value===3?1:0;
  }
);

export const nativeDwordBitTest=defineNativeFunction(
  {address:'0x0040DB83',name:'FUN_0040db83',evidence:'docs/native-main/pseudocode/0040db83.c'},
  (value:number,mask:number):boolean=>(value&mask)!==0
);
export const nativePointerSecondDword=defineNativeFunction(
  {address:'0x00409BF2',name:'FUN_00409bf2',evidence:'docs/native-main/pseudocode/00409bf2.c'},
  (pointer:number,valueAtPointer:number|undefined):number=>(pointer>>>0)===0?0:valueAtPointer??0
);

export interface NativeIndexedRecord {bytes:Uint8Array;}
function read8(record:NativeIndexedRecord,offset:number):number{
  const value=record.bytes[offset];
  if(value===undefined)throw new RangeError(
    `Missing indexed native byte at +0x${(offset>>>0).toString(16)} of ${record.bytes.length}`
  );
  return value;
}
function write8(record:NativeIndexedRecord,offset:number,value:number):number{
  if(offset>=record.bytes.length)throw new RangeError('Missing indexed native byte');
  record.bytes[offset]=value&255;
  return value&255;
}

export const nativeSetStatusMask=defineNativeFunction(
  {address:'0x004066C0',name:'FUN_004066c0',evidence:'docs/native-main/pseudocode/004066c0.c'},
  (record:NativeIndexedRecord,mask:number):number=>write8(record,0x1e,read8(record,0x1e)|mask)
);
export const nativeIncrementByte07=defineNativeFunction(
  {address:'0x00418E30',name:'FUN_00418e30',evidence:'docs/native-main/pseudocode/00418e30.c'},
  (record:NativeIndexedRecord):number=>write8(record,7,read8(record,7)+1)
);
export const nativeSetDialogByte1b6f=defineNativeFunction(
  {address:'0x00451EA0',name:'FUN_00451ea0',evidence:'docs/native-main/pseudocode/00451ea0.c'},
  (record:NativeIndexedRecord,value:number):number=>write8(record,0x1b6f,value)
);
export const nativeSetIndexedByte28=defineNativeFunction(
  {address:'0x0045F790',name:'FUN_0045f790',evidence:'docs/native-main/pseudocode/0045f790.c'},
  (record:NativeIndexedRecord,index:number):number=>read8(record,(index&255)+0x28)
);
export const nativeTripleByte2e=defineNativeFunction(
  {address:'0x004065F0',name:'FUN_004065f0',evidence:'docs/native-main/pseudocode/004065f0.c'},
  (record:NativeIndexedRecord,index:number):number=>read8(record,(index&255)*3+0x2e)
);
export const nativeTripleByte2f=defineNativeFunction(
  {address:'0x004095E0',name:'FUN_004095e0',evidence:'docs/native-main/pseudocode/004095e0.c'},
  (record:NativeIndexedRecord,index:number):number=>read8(record,(index&255)*3+0x2f)
);
export const nativeTripleByte30=defineNativeFunction(
  {address:'0x00409680',name:'FUN_00409680',evidence:'docs/native-main/pseudocode/00409680.c'},
  (record:NativeIndexedRecord,index:number):number=>read8(record,(index&255)*3+0x30)
);

export const nativeListViewClassName=defineNativeFunction(
  {address:'0x0040E230',name:'FUN_0040e230',evidence:'docs/native-main/pseudocode/0040e230.c'},
  ():string=>'LIST_VIEW'
);
export const nativeTabControlClassName=defineNativeFunction(
  {address:'0x0040E2B0',name:'FUN_0040e2b0',evidence:'docs/native-main/pseudocode/0040e2b0.c'},
  ():string=>'TAB_CTRL'
);
export const nativeCancelDialogOwner=defineNativeFunction(
  {address:'0x0040E450',name:'FUN_0040e450',evidence:'docs/native-main/pseudocode/0040e450.c'},
  ():string=>'RCANCEL_DLG_OWNER'
);

export const nativeConfigDerivedByte07=defineNativeFunction(
  {address:'0x0040D28F',name:'FUN_0040d28f',evidence:'docs/native-main/pseudocode/0040d28f.c'},
  (record:NativeIndexedRecord):number=>read8(record,7)>>1
);
export const nativeIndexedDword38=defineNativeFunction(
  {address:'0x004184D1',name:'FUN_004184d1',evidence:'docs/native-main/pseudocode/004184d1.c'},
  (record:NativeIndexedRecord,index:number,value:number):number=>{
    const offset=(index|0)*4+0x38;
    if(offset+3>=record.bytes.length)throw new RangeError('Missing indexed native dword');
    const bytes=record.bytes;
    bytes[offset]=value&255;bytes[offset+1]=(value>>>8)&255;
    bytes[offset+2]=(value>>>16)&255;bytes[offset+3]=(value>>>24)&255;
    return value>>>0;
  }
);
export const nativeIndexedFlag38=defineNativeFunction(
  {address:'0x004184B2',name:'FUN_004184b2',evidence:'docs/native-main/pseudocode/004184b2.c'},
  (record:NativeIndexedRecord,index:number):boolean=>{
    const offset=(index|0)*4+0x38;
    if(offset+3>=record.bytes.length)throw new RangeError('Missing indexed native dword');
    const bytes=record.bytes;
    return ((bytes[offset]|(bytes[offset+1]<<8)|(bytes[offset+2]<<16)|(bytes[offset+3]<<24))>>>0)!==0;
  }
);
export const nativeUiOpenByte78=defineNativeFunction(
  {address:'0x0041C390',name:'FUN_0041c390',evidence:'docs/native-main/pseudocode/0041c390.c'},
  (record:NativeIndexedRecord):boolean=>read8(record,0x78)!==0
);
export const nativeActorFriendlyByte04=defineNativeFunction(
  {address:'0x00406710',name:'FUN_00406710',evidence:'docs/native-main/pseudocode/00406710.c'},
  (record:NativeIndexedRecord):boolean=>read8(record,4)<0x23
);
export const nativeRosterMaskF000=defineNativeFunction(
  {address:'0x0042A930',name:'FUN_0042a930',evidence:'docs/native-main/pseudocode/0042a930.c'},
  (value:number):number=>value&0xf000
);
export const nativeIndexedDword8c=defineNativeFunction(
  {address:'0x0045F7F0',name:'FUN_0045f7f0',evidence:'docs/native-main/pseudocode/0045f7f0.c'},
  (record:NativeIndexedRecord,index:number):number=>{
    const offset=(index|0)*4+0x8c;
    if(offset+3>=record.bytes.length)throw new RangeError('Missing indexed native dword');
    const bytes=record.bytes;
    return (bytes[offset]|(bytes[offset+1]<<8)|(bytes[offset+2]<<16)|(bytes[offset+3]<<24))>>>0;
  }
);
export const nativeSetIndexedDword8c=defineNativeFunction(
  {address:'0x0045F810',name:'FUN_0045f810',evidence:'docs/native-main/pseudocode/0045f810.c'},
  (record:NativeIndexedRecord,index:number,value:number):number=>{
    const offset=(index|0)*4+0x8c;
    if(offset+3>=record.bytes.length)throw new RangeError('Missing indexed native dword');
    const bytes=record.bytes;
    bytes[offset]=value&255;bytes[offset+1]=(value>>>8)&255;
    bytes[offset+2]=(value>>>16)&255;bytes[offset+3]=(value>>>24)&255;
    return value>>>0;
  }
);
export const nativeInitTwoWordsFfff=defineNativeFunction(
  {address:'0x00455FDF',name:'FUN_00455fdf',evidence:'docs/native-main/pseudocode/00455fdf.c'},
  (record:NativeIndexedRecord):void=>{
    for(let offset=0;offset<4;offset++)write8(record,offset,0xff);
  }
);
export const nativeSetBoundedByte24=defineNativeFunction(
  {address:'0x0040ED6D',name:'FUN_0040ed6d',evidence:'docs/native-main/pseudocode/0040ed6d.c'},
  (record:NativeIndexedRecord,value:number):void=>{
    if((value>>>0)<0x3c9)write8(record,0x24,value);
  }
);
export const nativeSetBoundedDword10=defineNativeFunction(
  {address:'0x0040ED8C',name:'FUN_0040ed8c',evidence:'docs/native-main/pseudocode/0040ed8c.c'},
  (record:NativeIndexedRecord,value:number):void=>{
    if((value>>>0)>=0xa0)return;
    for(let offset=0;offset<4;offset++)write8(record,0x10+offset,value>>>(offset*8));
  }
);
export const nativeResetRecord10=defineNativeFunction(
  {
    address:'0x0042B520',
    name:'FUN_0042b520',
    evidence:'docs/native-main/pseudocode/0042b520.c'
  },
  (record:NativeIndexedRecord):NativeIndexedRecord=>{
    write8(record,0x10,0);
    return record;
  }
);
export const nativeDialogInitByte6c=defineNativeFunction(
  {address:'0x00451C2A',name:'FUN_00451c2a',evidence:'docs/native-main/pseudocode/00451c2a.c'},
  (record:NativeIndexedRecord,variant:number):number=>{
    const ink=write8(record,0x6c,variant);
    if(record.bytes.length<0x96f+0x30*0x30){
      throw new RangeError('Native dialog mask surface is truncated');
    }
    for(let y=0;y<0x30;y++){
      for(let x=0;x<0x30;x++){
        record.bytes[0x6f+y*0x30+x]=((x+y)&1)===0?ink:0;
      }
    }
    return ink;
  }
);

export const nativeReadFirstByte=defineNativeFunction(
  {address:'0x0040B8B0',name:'FUN_0040b8b0',evidence:'docs/native-main/pseudocode/0040b8b0.c'},
  (record:NativeIndexedRecord):number=>read8(record,0)
);
/** Original 0x40B913 runtime-mode byte read. */
export const nativeReadRuntimeModeByte=defineNativeFunction(
  {
    address:'0x0040B913',name:'FUN_0040b913',
    evidence:'docs/native-main/pseudocode/0040b913.c'
  },
  (record:NativeIndexedRecord):number=>nativeReadFirstByte(record)&0xff
);
export const nativeReadFirstDword=defineNativeFunction(
  {address:'0x00419320',name:'FUN_00419320',evidence:'docs/native-main/pseudocode/00419320.c'},
  (record:NativeIndexedRecord):number=>nativeReadU32(record,0)
);
export const nativeReadFirstDwordAlt=defineNativeFunction(
  {address:'0x00455D83',name:'FUN_00455d83',evidence:'docs/native-main/pseudocode/00455d83.c'},
  (record:NativeIndexedRecord):number=>nativeReadU32(record,0)
);
export const nativeReadFirstDwordActor=defineNativeFunction(
  {address:'0x0045F670',name:'FUN_0045f670',evidence:'docs/native-main/pseudocode/0045f670.c'},
  (record:NativeIndexedRecord):number=>nativeReadU32(record,0)
);
export const nativeRecordPointer06=defineNativeFunction(
  {address:'0x00403360',name:'FUN_00403360',evidence:'docs/native-main/pseudocode/00403360.c'},
  (pointer:number):number=>(pointer+6)|0
);
export const nativeRecordPointer08=defineNativeFunction(
  {address:'0x0041EF20',name:'FUN_0041ef20',evidence:'docs/native-main/pseudocode/0041ef20.c'},
  (pointer:number):number=>(pointer+8)|0
);
export const nativeRecordPointer04=defineNativeFunction(
  {address:'0x0042AAD0',name:'FUN_0042aad0',evidence:'docs/native-main/pseudocode/0042aad0.c'},
  (pointer:number):number=>(pointer+4)|0
);
export const nativeRecordPointer44=defineNativeFunction(
  {address:'0x00451A71',name:'FUN_00451a71',evidence:'docs/native-main/pseudocode/00451a71.c'},
  (pointer:number):number=>(pointer+0x44)|0
);
export const nativeRecordPointer46=defineNativeFunction(
  {address:'0x00451A82',name:'FUN_00451a82',evidence:'docs/native-main/pseudocode/00451a82.c'},
  (pointer:number):number=>(pointer+0x46)|0
);
export const nativeWordAt09=defineNativeFunction(
  {address:'0x0043B490',name:'FUN_0043b490',evidence:'docs/native-main/pseudocode/0043b490.c'},
  (record:NativeIndexedRecord):number=>{
    if(record.bytes.length<11)throw new RangeError('Missing native word at +9');
    return record.bytes[9]|(record.bytes[10]<<8);
  }
);
export const nativePixelRowOffset=defineNativeFunction(
  {address:'0x0045D415',name:'FUN_0045d415',evidence:'docs/native-main/pseudocode/0045d415.c'},
  (index:number):number=>Math.floor((index>>>3))*0x40+1
);
export const nativeRecordPointerIndex=defineNativeFunction(
  {address:'0x0042689A',name:'FUN_0042689a',evidence:'docs/native-main/pseudocode/0042689a.c'},
  (pointer:number):number=>(pointer-0x0049cf68)>>6
);
export const nativePointerPositiveValue=defineNativeFunction(
  {address:'0x0040A778',name:'FUN_0040a778',evidence:'docs/native-main/pseudocode/0040a778.c'},
  (pointer:number,value:number):boolean=>(pointer>>>0)!==0&&value>0
);
export const nativeSetBoundedEffectState=defineNativeFunction(
  {address:'0x00442669',name:'FUN_00442669',evidence:'docs/native-main/pseudocode/00442669.c'},
  (record:NativeIndexedRecord,value:number):void=>{
    if((value&255)<8)write8(record,0x0e,value);
  }
);
export const nativeItemGridAttribute=defineNativeFunction(
  {address:'0x0044A1D4',name:'FUN_0044a1d4',evidence:'docs/native-main/pseudocode/0044a1d4.c'},
  (record:NativeIndexedRecord,table:Uint8Array):number=>{
    const index=read8(record,4)+read8(record,0x11)*6;
    const value=table[index];
    if(value===undefined)throw new RangeError('Missing native item attribute');
    return value;
  }
);
export const nativeItemSlotClass=defineNativeFunction(
  {address:'0x0040C6EA',name:'FUN_0040c6ea',evidence:'docs/native-main/pseudocode/0040c6ea.c'},
  (record:NativeIndexedRecord):number=>{
    const category=read8(record,0x11);
    return category<0x0e?0:category<0x12?1:category<0x3f?2:3;
  }
);
export const nativeItemTypeNotThree=defineNativeFunction(
  {address:'0x0040C72A',name:'FUN_0040c72a',evidence:'docs/native-main/pseudocode/0040c72a.c'},
  (record:NativeIndexedRecord):boolean=>nativeItemSlotClass(record)!==3
);
export const nativeItemTypeLessTwo=defineNativeFunction(
  {address:'0x0040C74C',name:'FUN_0040c74c',evidence:'docs/native-main/pseudocode/0040c74c.c'},
  (record:NativeIndexedRecord):boolean=>nativeItemSlotClass(record)<2
);

export const nativeIndexedResourceBase=defineNativeFunction(
  {address:'0x0040B0E8',name:'FUN_0040b0e8',evidence:'docs/native-main/pseudocode/0040b0e8.c'},
  (selector:number):number=>selector<4?0x1abc0:0xffffffff
);
export const nativeItemDefinitionPointer=defineNativeFunction(
  {address:'0x0040BE92',name:'FUN_0040be92',evidence:'docs/native-main/pseudocode/0040be92.c'},
  (index:number):number=>(index&255)<0x68?0x004a1140+(index&255)*0x19:0
);
export const nativeItemDefinitionIdentity=defineNativeFunction(
  {address:'0x0040BEB8',name:'FUN_0040beb8',evidence:'docs/native-main/pseudocode/0040beb8.c'},
  (index:number):number=>(index>>>0)<0x68?0x004a1140+(index>>>0)*0x19:0
);
export const nativeItemCategoryClass=defineNativeFunction(
  {address:'0x0040C63A',name:'FUN_0040c63a',evidence:'docs/native-main/pseudocode/0040c63a.c'},
  (record:NativeIndexedRecord):number=>{
    const value=read8(record,0x11);
    return value<0x12?value>>1:value<0x3f?9:10;
  }
);
export const nativeItemDualFlag=defineNativeFunction(
  {address:'0x0040C76E',name:'FUN_0040c76e',evidence:'docs/native-main/pseudocode/0040c76e.c'},
  (record:NativeIndexedRecord):boolean=>
    nativeItemTypeLessTwo(record)&&(read8(record,0x11)&1)===1
);
export const nativeItemEffectCategory=defineNativeFunction(
  {address:'0x0040C812',name:'FUN_0040c812',evidence:'docs/native-main/pseudocode/0040c812.c'},
  (record:NativeIndexedRecord):number=>
    (nativeItemDualFlag(record)?read8(record,0x14):read8(record,0x11))-0x12
);
export const nativeActorBoundedByte05=defineNativeFunction(
  {address:'0x0043FC1A',name:'FUN_0043fc1a',evidence:'docs/native-main/pseudocode/0043fc1a.c'},
  (record:NativeIndexedRecord):number=>{
    const value=read8(record,5);
    return value<4?value:0;
  }
);
export const nativeTwoBitCombination=defineNativeFunction(
  {address:'0x00449B7B',name:'FUN_00449b7b',evidence:'docs/native-main/pseudocode/00449b7b.c'},
  (value:number):number=>{
    const bits=value&3;
    return bits===0?0:bits===1?2:bits===2?1:3;
  }
);
export const nativeMapCellInBounds=defineNativeFunction(
  {address:'0x00435CD1',name:'FUN_00435cd1',evidence:'docs/native-main/pseudocode/00435cd1.c'},
  (x:number,y:number,width:number,height:number):boolean=>
    (x&255)<width&&(y&255)<height
);
export const nativeGridRowCoordinate=defineNativeFunction(
  {address:'0x0045D37A',name:'FUN_0045d37a',evidence:'docs/native-main/pseudocode/0045d37a.c'},
  (index:number):number=>Math.floor(index/7)*0x48+8
);
export const nativeGridColumnCoordinate=defineNativeFunction(
  {address:'0x0045D350',name:'FUN_0045d350',evidence:'docs/native-main/pseudocode/0045d350.c'},
  (index:number):number=>(index%7)*0x38+8
);
export const nativeGridRowCoordinateAlt=defineNativeFunction(
  {address:'0x0045D3CC',name:'FUN_0045d3cc',evidence:'docs/native-main/pseudocode/0045d3cc.c'},
  (index:number):number=>Math.floor(index/7)*0x48+8
);
export const nativeGridColumnCoordinateAlt=defineNativeFunction(
  {address:'0x0045D3A2',name:'FUN_0045d3a2',evidence:'docs/native-main/pseudocode/0045d3a2.c'},
  (index:number):number=>(index%7)*0x38+8
);
export const nativeAsciiDigit=defineNativeFunction(
  {address:'0x0040FAC0',name:'FUN_0040fac0',evidence:'docs/native-main/pseudocode/0040fac0.c'},
  (value:number):boolean=>(value&255)>=0x30&&(value&255)<=0x39
);
export const nativeTerrainGroupA=defineNativeFunction(
  {address:'0x00420AB6',name:'FUN_00420ab6',evidence:'docs/native-main/pseudocode/00420ab6.c'},
  (value:number):boolean=>[0,1,2,8,0x10,0x12,0x13,0x14,0x15,0x16,0x17,0x18]
    .includes(value&255)
);
export const nativeTerrainGroupB=defineNativeFunction(
  {address:'0x00420B42',name:'FUN_00420b42',evidence:'docs/native-main/pseudocode/00420b42.c'},
  (value:number):boolean=>[0,1,3,4,7,8,9,10,0x0d].includes(value&255)
);
export const nativeEffectFamilyMask=defineNativeFunction(
  {address:'0x00449BAC',name:'FUN_00449bac',evidence:'docs/native-main/pseudocode/00449bac.c'},
  (effectId:number):boolean=>{
    const id=effectId&255;
    return id<=0x15||[0x21,0x22,0x23,0x24,0x26,0x40,0x41].includes(id);
  }
);
export const nativeRecordPointer3d10=defineNativeFunction(
  {address:'0x0041C370',name:'FUN_0041c370',evidence:'docs/native-main/pseudocode/0041c370.c'},
  (pointer:number):number=>(pointer+0x3d10)|0
);
export const nativeInterpreterIndexedByte=defineNativeFunction(
  {address:'0x0040FD82',name:'FUN_0040fd82',evidence:'docs/native-main/pseudocode/0040fd82.c'},
  (record:NativeIndexedRecord,index:number):number=>{
    const address=nativeReadU32(record,0x0c);
    return read8(record,address-recordBase(record)+(index|0));
  }
);

export const nativeProduct2428=defineNativeFunction(
  {address:'0x004036C0',name:'FUN_004036c0',evidence:'docs/native-main/pseudocode/004036c0.c'},
  (record:NativeIndexedRecord):number=>Math.imul(nativeReadI32(record,0x24),nativeReadI32(record,0x28))
);
export const nativeActorIndexedByte11=defineNativeFunction(
  {address:'0x00409580',name:'FUN_00409580',evidence:'docs/native-main/pseudocode/00409580.c'},
  (record:NativeIndexedRecord,index:number):number=>read8(record,(index|0)+0x11)
);
export const nativeActorIndexedByte02=defineNativeFunction(
  {address:'0x004095A0',name:'FUN_004095a0',evidence:'docs/native-main/pseudocode/004095a0.c'},
  (record:NativeIndexedRecord,index:number):number=>read8(record,(index|0)+2)
);
export const nativeActorIndexedByte09=defineNativeFunction(
  {address:'0x004095C0',name:'FUN_004095c0',evidence:'docs/native-main/pseudocode/004095c0.c'},
  (record:NativeIndexedRecord,index:number):number=>read8(record,(index|0)+9)
);
export const nativePointerFirstDwordEqualsOne=defineNativeFunction(
  {address:'0x0040B0B8',name:'FUN_0040b0b8',evidence:'docs/native-main/pseudocode/0040b0b8.c'},
  (record:NativeIndexedRecord):boolean=>nativeReadU32(record,0)===1
);
export const nativeItemRecordIndex=defineNativeFunction(
  {address:'0x0040BE7D',name:'FUN_0040be7d',evidence:'docs/native-main/pseudocode/0040be7d.c'},
  (pointer:number):number=>Math.trunc((pointer-0x004a1b68)/0x48)
);
export const nativeActorPercentByte12=defineNativeFunction(
  {address:'0x0040E070',name:'FUN_0040e070',evidence:'docs/native-main/pseudocode/0040e070.c'},
  (record:NativeIndexedRecord):number=>read8(record,0x12)*100
);
export const nativeInterpreterArrayDword=defineNativeFunction(
  {address:'0x0040FB50',name:'FUN_0040fb50',evidence:'docs/native-main/pseudocode/0040fb50.c'},
  (record:NativeIndexedRecord):number=>{
    const address=(nativeReadI32(record,0x20)+nativeReadI32(record,0x30)+nativeReadI32(record,4)*4)>>>0;
    return nativeReadU32(record,address-recordBase(record));
  }
);
export const nativeInterpreterArrayLength=defineNativeFunction(
  {address:'0x0040FC87',name:'FUN_0040fc87',evidence:'docs/native-main/pseudocode/0040fc87.c'},
  (record:NativeIndexedRecord):number=>{
    const start=nativeReadI32(record,0x30);
    const endAddress=nativeReadI32(record,0x20)+start;
    const end=nativeReadI32(record,endAddress-recordBase(record));
    return ((end-start)>>>0)>>>2;
  }
);
export const nativeConfigRecordPointer2044=defineNativeFunction(
  {address:'0x00418DD0',name:'FUN_00418dd0',evidence:'docs/native-main/pseudocode/00418dd0.c'},
  (pointer:number,index:number):number=>(pointer+index*0x40+0x2044)|0
);
export const nativeConfigBit10Clear=defineNativeFunction(
  {address:'0x0041A028',name:'FUN_0041a028',evidence:'docs/native-main/pseudocode/0041a028.c'},
  (record:NativeIndexedRecord,index:number):boolean=>{
    const mask=1<<(index&0x1f);
    return (read8(record,0x10)&mask)===0;
  }
);
export const nativeTerrainRecordPointer=defineNativeFunction(
  {address:'0x00426871',name:'FUN_00426871',evidence:'docs/native-main/pseudocode/00426871.c'},
  (index:number):number=>0x0048b920+(index&0xffff)*9
);
export const nativeIndexEqualsZero=defineNativeFunction(
  {address:'0x00426886',name:'FUN_00426886',evidence:'docs/native-main/pseudocode/00426886.c'},
  (index:number):boolean=>index===0
);
export const nativeRosterRecordPointer=defineNativeFunction(
  {address:'0x00426AA8',name:'FUN_00426aa8',evidence:'docs/native-main/pseudocode/00426aa8.c'},
  (index:number):number=>0x0049cf68+(index&0xffff)*0x40
);

/** Original 0x42C88D common-record word-at-offset-2 query. */
export const nativeQueryCommonWord02=defineNativeFunction(
  {
    address:'0x0042C88D',
    name:'FUN_0042c88d',
    evidence:'docs/native-main/pseudocode/0042c88d.c'
  },
  (record:NativeIndexedRecord):number=>nativeReadU16(record,2)
);

/** Original 0x4268CC identity-to-character-record selector. */
export const nativeIdentityRecordPointer=defineNativeFunction(
  {
    address:'0x004268CC',
    name:'FUN_004268cc',
    evidence:'docs/native-main/pseudocode/004268cc.c'
  },
  (identity:number):number=>(identity&0xf000)===0x1000
    ?nativeCharacterRecordPointer(identity&0x0fff)
    :0x004a1100
);

/** Original 0x426ABD current roster index selection and pointer lookup. */
export const nativeCurrentRosterRecord=defineNativeFunction(
  {
    address:'0x00426ABD',
    name:'FUN_00426abd',
    evidence:'docs/native-main/pseudocode/00426abd.c'
  },
  (state:{value:number}):number=>nativeRosterRecordPointer(
    (state.value&0xffff)===0xffff?0x80:state.value&0xffff
  )
);
export const nativePackedWordShift3=defineNativeFunction(
  {address:'0x0042787C',name:'FUN_0042787c',evidence:'docs/native-main/pseudocode/0042787c.c'},
  (value:number):number=>(value&0xffff)>>3
);
export const nativePointerWord00=defineNativeFunction(
  {address:'0x0042A910',name:'FUN_0042a910',evidence:'docs/native-main/pseudocode/0042a910.c'},
  (record:NativeIndexedRecord):number=>nativeReadU16(record,0)
);
export const nativeMapRecordOffset=defineNativeFunction(
  {address:'0x0042B010',name:'FUN_0042b010',evidence:'docs/native-main/pseudocode/0042b010.c'},
  (record:NativeIndexedRecord):number=>(
    nativeReadI32(record,0x10)+
    (nativeReadU16(record,0x2e)*0x14+nativeReadU16(record,0x2a))*0xc00
  )|0
);
export const nativeActorIndexedByte1e=defineNativeFunction(
  {address:'0x00443070',name:'FUN_00443070',evidence:'docs/native-main/pseudocode/00443070.c'},
  (record:NativeIndexedRecord,index:number):number=>read8(record,(index|0)+0x1e)
);
export const nativeActorIndexedByte00=defineNativeFunction(
  {address:'0x00443090',name:'FUN_00443090',evidence:'docs/native-main/pseudocode/00443090.c'},
  (record:NativeIndexedRecord,index:number):number=>read8(record,index|0)
);
export const nativeSceneGlobalPointer=defineNativeFunction(
  {address:'0x0044F8F0',name:'FUN_0044f8f0',evidence:'docs/native-main/pseudocode/0044f8f0.c'},
  ():number=>0x004b0758
);
export const nativeBattleAtOrAboveTwoThirds=defineNativeFunction(
  {address:'0x0045C0EE',name:'FUN_0045c0ee',evidence:'docs/native-main/pseudocode/0045c0ee.c'},
  (record:NativeIndexedRecord):boolean=>{
    const threshold=Math.trunc(((nativeReadI32(record,0x10c)<<1)>>>0)/3);
    return nativeReadU32(record,0x108)>=threshold;
  }
);
export const nativeGridCellOffset=defineNativeFunction(
  {address:'0x0045D3F4',name:'FUN_0045d3f4',evidence:'docs/native-main/pseudocode/0045d3f4.c'},
  (index:number):number=>((index>>>0)%8)*0x32+1
);
export const nativePointerArrayDword=defineNativeFunction(
  {address:'0x0045F830',name:'FUN_0045f830',evidence:'docs/native-main/pseudocode/0045f830.c'},
  (record:NativeIndexedRecord&{candidates?:readonly number[]},index:number):number=>{
    if(record.candidates){
      const value=record.candidates[index|0];
      if(value===undefined)throw new RangeError('Missing native pointer-array entry');
      return value>>>0;
    }
    const base=nativeReadU32(record,0);
    return nativeReadU32(record,base-recordBase(record)+(index|0)*4);
  }
);
export const nativeWindowPointer508=defineNativeFunction(
  {address:'0x00461C70',name:'FUN_00461c70',evidence:'docs/native-main/pseudocode/00461c70.c'},
  (pointer:number):number=>(pointer+0x508)|0
);
export const nativeWindowPointer50c=defineNativeFunction(
  {address:'0x00461C90',name:'FUN_00461c90',evidence:'docs/native-main/pseudocode/00461c90.c'},
  (pointer:number):number=>(pointer+0x50c)|0
);
export const nativeSubclassWindowClassName=defineNativeFunction(
  {address:'0x00472860',name:'FUN_00472860',evidence:'docs/native-main/pseudocode/00472860.c'},
  ():string=>'SUBCLASS_WND'
);
export const nativeHeaderControlClassName=defineNativeFunction(
  {address:'0x00472870',name:'FUN_00472870',evidence:'docs/native-main/pseudocode/00472870.c'},
  ():string=>'HEADER_CTRL'
);
export const nativeWindowIndexedByte08=defineNativeFunction(
  {address:'0x00472C30',name:'FUN_00472c30',evidence:'docs/native-main/pseudocode/00472c30.c'},
  (record:NativeIndexedRecord,index:number):number=>read8(record,(index&0xff)+8)
);
export const nativeWindowIndexedByte18=defineNativeFunction(
  {address:'0x00472C50',name:'FUN_00472c50',evidence:'docs/native-main/pseudocode/00472c50.c'},
  (record:NativeIndexedRecord,index:number):number=>read8(record,(index&0xff)+0x18)
);
export const nativeSignedNonNegative=defineNativeFunction(
  {address:'0x00472DC0',name:'FUN_00472dc0',evidence:'docs/native-main/pseudocode/00472dc0.c'},
  (value:number):boolean=>(value|0)>-1
);
export const nativeActorByte16NonZero=defineNativeFunction(
  {address:'0x00474330',name:'FUN_00474330',evidence:'docs/native-main/pseudocode/00474330.c'},
  (record:NativeIndexedRecord):boolean=>read8(record,0x16)!==0
);

function nativeSignedDword(
  record:NativeIndexedRecord,offset:number
):number{
  if(offset<0||offset+4>record.bytes.length){
    throw new RangeError('Native geometry record is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getInt32(offset,true);
}

/** Original 0x474290 unsigned scrollbar thumb offset calculation. */
export const nativeScrollThumbOffset=defineNativeFunction(
  {
    address:'0x00474290',
    name:'FUN_00474290',
    evidence:'docs/native-main/pseudocode/00474290.c'
  },
  (record:NativeIndexedRecord):number=>{
    const product=BigInt(nativeSignedDword(record,8)-0x30)
      *BigInt(nativeSignedDword(record,0x14));
    const numerator=BigInt.asUintN(32,product);
    const denominator=BigInt.asUintN(
      32,BigInt(nativeSignedDword(record,0x10)-nativeSignedDword(record,0xc))
    );
    if(denominator===0n)throw new RangeError('Native scroll range is zero');
    return (Number(numerator/denominator)+0x10)|0;
  }
);

/** Original 0x4742C0 unsigned scrollbar coordinate clamp. */
export const nativeScrollCoordinate=defineNativeFunction(
  {
    address:'0x004742C0',
    name:'FUN_004742c0',
    evidence:'docs/native-main/pseudocode/004742c0.c'
  },
  (record:NativeIndexedRecord,coordinate:number):number=>{
    const range=nativeSignedDword(record,0x10)-nativeSignedDword(record,0xc);
    const offset=(coordinate-nativeSignedDword(record,4)-0x10)|0;
    const product=BigInt(offset)*BigInt(range);
    const numerator=BigInt.asUintN(32,product);
    const denominator=BigInt.asUintN(
      32,BigInt(nativeSignedDword(record,8)-0x30)
    );
    if(denominator===0n){
      throw new RangeError('Native scrollbar source range is zero');
    }
    let value=Number(numerator/denominator)>>>0;
    const signedRange=range|0;
    if(signedRange<=(value|0))value=signedRange>>>0;
    return value;
  }
);

/** Original 0x474237 scan for a non-zero actor-record byte at +0x16. */
export const nativeHasFlaggedRecord=defineNativeFunction(
  {
    address:'0x00474237',
    name:'FUN_00474237',
    evidence:'docs/native-main/pseudocode/00474237.c'
  },
  (record:NativeIndexedRecord):number=>{
    const count=read8(record,0);
    for(let index=0;index<count;index++){
      const offset=8+index*0x18;
      if(offset+0x18>record.bytes.length){
        throw new RangeError('Native flagged-record array is truncated');
      }
      if(nativeActorByte16NonZero({
        bytes:record.bytes.subarray(offset,offset+0x18)
      }))return 1;
    }
    return 0;
  }
);

export interface NativeGlobalLookupMemory {
  address:number;
  bytes:Uint8Array;
}

function nativeGlobalDword(
  memory:NativeGlobalLookupMemory,address:number
):number{
  const offset=(address-memory.address)|0;
  if(offset<0||offset+4>memory.bytes.length){
    throw new RangeError('Native global lookup memory is truncated');
  }
  return new DataView(
    memory.bytes.buffer,memory.bytes.byteOffset,memory.bytes.byteLength
  ).getUint32(offset,true);
}

/** Original 0x479694 lookup across the 512-dword global table. */
export const nativeLookupGlobalDword=defineNativeFunction(
  {
    address:'0x00479694',
    name:'FUN_00479694',
    evidence:'docs/native-main/pseudocode/00479694.c'
  },
  (value:number,memory:NativeGlobalLookupMemory):number=>{
    for(let index=0;index<=0x1ff;index++){
      if(nativeGlobalDword(memory,0x004b6cf0+index*4)===value)return index;
    }
    return 0xffff;
  }
);

/** Original 0x4796DC lookup across 0x73 unit records at 0x24-byte stride. */
export const nativeLookupUnitRecordIndex=defineNativeFunction(
  {
    address:'0x004796DC',
    name:'FUN_004796dc',
    evidence:'docs/native-main/pseudocode/004796dc.c'
  },
  (value:number,memory:NativeGlobalLookupMemory):number=>{
    for(let index=0;index<=0x72;index++){
      const offset=(0x004b2c50-memory.address)+index*0x24;
      if(offset<0||offset+0x24>memory.bytes.length){
        throw new RangeError('Native unit-record lookup memory is truncated');
      }
      if(nativeReadFirstDwordActor({
        bytes:memory.bytes.subarray(offset,offset+0x24)
      })===value)return index;
    }
    return 0xffff;
  }
);

/** Original 0x473179 reset of five six-dword fields and byte +0x78. */
export const nativeClearSixDwordGroups=defineNativeFunction(
  {
    address:'0x00473179',
    name:'FUN_00473179',
    evidence:'docs/native-main/pseudocode/00473179.c'
  },
  (record:NativeIndexedRecord):void=>{
    if(record.bytes.length<0x79){
      throw new RangeError('Native six-dword state is truncated');
    }
    const view=new DataView(
      record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
    );
    for(const base of [0,0x18,0x30,0x48,0x60]){
      for(let index=0;index<6;index++)view.setUint32(base+index*4,0,true);
    }
    record.bytes[0x78]=0;
  }
);

export interface NativeRectangleConstructorRecord {
  bytes:Uint8Array;
}

function writeRectangleConstructorDword(
  record:NativeRectangleConstructorRecord,offset:number,value:number
):void{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native rectangle constructor record is truncated');
  }
  new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).setInt32(offset,value|0,true);
}

function writeRectangleConstructorByte(
  record:NativeRectangleConstructorRecord,offset:number,value:number
):void{
  if(offset>=record.bytes.length){
    throw new RangeError('Native rectangle constructor record is truncated');
  }
  record.bytes[offset]=value&0xff;
}

/** Original 0x42FAB0 text rectangle constructor with shifted x/x2. */
export const nativeInitializeTextRectangle=defineNativeFunction(
  {
    address:'0x0042FAB0',
    name:'FUN_0042fab0',
    evidence:'docs/native-main/pseudocode/0042fab0.c'
  },
  (
    record:NativeRectangleConstructorRecord,
    x:number,y:number,x2:number,y2:number,value:number,
    byte14:number,byte15:number
  ):NativeRectangleConstructorRecord=>{
    writeRectangleConstructorDword(record,0,x<<3);
    writeRectangleConstructorDword(record,4,y);
    writeRectangleConstructorDword(record,8,x2<<3);
    writeRectangleConstructorDword(record,0xc,y2);
    writeRectangleConstructorDword(record,0x10,value);
    writeRectangleConstructorByte(record,0x14,byte14);
    writeRectangleConstructorByte(record,0x15,byte15);
    return record;
  }
);

/** Original 0x42FA70 self-returning 0x42FAB0 constructor wrapper. */
export const nativeInitializeTextRectangleFa70=defineNativeFunction(
  {
    address:'0x0042FA70',
    name:'FUN_0042fa70',
    evidence:'docs/native-main/pseudocode/0042fa70.c'
  },
  (
    record:NativeRectangleConstructorRecord,
    x:number,y:number,x2:number,y2:number,value:number,
    byte14:number,byte15:number
  ):NativeRectangleConstructorRecord=>nativeInitializeTextRectangle(
    record,x,y,x2,y2,value,byte14,byte15
  )
);

/** Original 0x42FA40 zero-initialization wrapper over 0x42FA70. */
export const nativeInitializeZeroTextRectangle=defineNativeFunction(
  {
    address:'0x0042FA40',
    name:'FUN_0042fa40',
    evidence:'docs/native-main/pseudocode/0042fa40.c'
  },
  (
    record:NativeRectangleConstructorRecord
  ):NativeRectangleConstructorRecord=>nativeInitializeTextRectangleFa70(
    record,0,0,0,0,0,0,0
  )
);

/** Original 0x42F840 text rectangle constructor with direct endpoint writes. */
export const nativeInitializeTextRectangle840=defineNativeFunction(
  {
    address:'0x0042F840',
    name:'FUN_0042f840',
    evidence:'docs/native-main/pseudocode/0042f840.c'
  },
  (
    record:NativeRectangleConstructorRecord,
    x:number,y:number,x2:number,y2:number,value:number
  ):NativeRectangleConstructorRecord=>{
    writeRectangleConstructorDword(record,0,x<<3);
    writeRectangleConstructorDword(record,4,y);
    writeRectangleConstructorDword(record,8,x2);
    writeRectangleConstructorDword(record,0xc,y2);
    writeRectangleConstructorDword(record,0x10,value);
    writeRectangleConstructorDword(record,0x14,0);
    return record;
  }
);

/** Original 0x42F810 self-returning 0x42F840 constructor wrapper. */
export const nativeInitializeTextRectangle810=defineNativeFunction(
  {
    address:'0x0042F810',
    name:'FUN_0042f810',
    evidence:'docs/native-main/pseudocode/0042f810.c'
  },
  (
    record:NativeRectangleConstructorRecord,
    x:number,y:number,x2:number,y2:number,value:number
  ):NativeRectangleConstructorRecord=>nativeInitializeTextRectangle840(
    record,x,y,x2,y2,value
  )
);

/** Original 0x4731EC reset-and-return wrapper over 0x473179. */
export const nativeResetSixDwordGroups=defineNativeFunction(
  {
    address:'0x004731EC',
    name:'FUN_004731ec',
    evidence:'docs/native-main/pseudocode/004731ec.c'
  },
  (record:NativeIndexedRecord):NativeIndexedRecord=>{
    nativeClearSixDwordGroups(record);
    return record;
  }
);

export const nativeGdrvControlClassName=defineNativeFunction(
  {address:'0x0047B340',name:'FUN_0047b340',evidence:'docs/native-main/pseudocode/0047b340.c'},
  ():string=>'GDRV_CTRL'
);
export const nativeToolbarClassName=defineNativeFunction(
  {address:'0x0047B400',name:'FUN_0047b400',evidence:'docs/native-main/pseudocode/0047b400.c'},
  ():string=>'TOOLBAR'
);

/** Original 0x406580 identity wrapper at record +0x425. */
export const nativeIdentityRecord425=defineNativeFunction(
  {
    address:'0x00406580',
    name:'FUN_00406580',
    evidence:'docs/native-main/pseudocode/00406580.c'
  },
  <T>(value:T):T=>value
);

/** Original 0x44F940 identity wrapper. */
export const nativeIdentityValue44f940=defineNativeFunction(
  {
    address:'0x0044F940',
    name:'FUN_0044f940',
    evidence:'docs/native-main/pseudocode/0044f940.c'
  },
  <T>(value:T):T=>value
);

/** Original 0x418AC0 identity wrapper at record +0x04. */
export const nativeIdentityRecord04=defineNativeFunction(
  {
    address:'0x00418AC0',
    name:'FUN_00418ac0',
    evidence:'docs/native-main/pseudocode/00418ac0.c'
  },
  <T>(value:T):T=>{
    if(typeof value==='number')nativeIdentity45f710(value+4);
    return value;
  }
);

/** Original 0x425A90 identity wrapper at record +0x2CB. */
export const nativeIdentityRecord2cb=defineNativeFunction(
  {
    address:'0x00425A90',
    name:'FUN_00425a90',
    evidence:'docs/native-main/pseudocode/00425a90.c'
  },
  <T>(value:T):T=>value
);

/** Original 0x449AD9 identity call on the map-dimension record. */
export const nativeMapDimensionIdentity=defineNativeFunction(
  {
    address:'0x00449AD9',
    name:'FUN_00449ad9',
    evidence:'docs/native-main/pseudocode/00449ad9.c'
  },
  ():void=>{}
);

/** Original 0x4430B0 two identity calls followed by first-dword 0xFFFF. */
export const nativeResetRecordWordPair=defineNativeFunction(
  {
    address:'0x004430B0',
    name:'FUN_004430b0',
    evidence:'docs/native-main/pseudocode/004430b0.c'
  },
  (record:NativeIndexedRecord):NativeIndexedRecord=>{
    record.bytes[0]=0xff;
    record.bytes[1]=0xff;
    return record;
  }
);

/** Original 0x45DCEE first-word comparator, first minus second. */
export const nativeCompareRecordFirstWords=defineNativeFunction(
  {
    address:'0x0045DCEE',
    name:'FUN_0045dcee',
    evidence:'docs/native-main/pseudocode/0045dcee.c'
  },
  (
    first:number,second:number,records:readonly NativeIndexedRecord[]
  ):number=>{
    const a=records[first&255],b=records[second&255];
    if(!a||!b)throw new RangeError('Native first-word comparison record is missing');
    return nativeReadU16(a,0)-nativeReadU16(b,0);
  }
);

/** Original 0x418AA0 identity-return wrapper. */
export const nativeIdentityValue418aa0=defineNativeFunction(
  {
    address:'0x00418AA0',
    name:'FUN_00418aa0',
    evidence:'docs/native-main/pseudocode/00418aa0.c'
  },
  <T>(value:T):T=>nativeIdentityRecord04(value)
);

/** Original 0x4805C9 constant true result. */
export const nativeConstantTrue4805c9=defineNativeFunction(
  {
    address:'0x004805C9',name:'FUN_004805c9',
    evidence:'docs/native-main/pseudocode/004805c9.c'
  },
  ():number=>1
);

/** Original 0x480612 constant zero result. */
export const nativeConstantZero480612=defineNativeFunction(
  {
    address:'0x00480612',name:'FUN_00480612',
    evidence:'docs/native-main/pseudocode/00480612.c'
  },
  ():number=>0
);

/** Original 0x480619 constant negative-one result. */
export const nativeConstantMinusOne480619=defineNativeFunction(
  {
    address:'0x00480619',name:'FUN_00480619',
    evidence:'docs/native-main/pseudocode/00480619.c'
  },
  ():number=>-1
);

/** Original 0x48061D constant zero result. */
export const nativeConstantZero48061d=defineNativeFunction(
  {
    address:'0x0048061D',name:'FUN_0048061d',
    evidence:'docs/native-main/pseudocode/0048061d.c'
  },
  ():number=>0
);

function nativeReadU32(record:NativeIndexedRecord,offset:number):number{
  if(offset+3>=record.bytes.length)throw new RangeError('Missing native dword');
  const bytes=record.bytes;
  return (bytes[offset]|(bytes[offset+1]<<8)|(bytes[offset+2]<<16)|(bytes[offset+3]<<24))>>>0;
}

function nativeReadU16(record:NativeIndexedRecord,offset:number):number{
  return read8(record,offset)|(read8(record,offset+1)<<8);
}

function nativeReadI32(record:NativeIndexedRecord,offset:number):number{
  return nativeReadU32(record,offset)|0;
}

function recordBase(record:NativeIndexedRecord):number{
  return (record as NativeIndexedRecord&{base?:number}).base??0x00400000;
}
