import {defineNativeFunction} from '../registry';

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

export const nativeConstantFive=defineNativeFunction(
  {address:'0x0041C3B0',name:'FUN_0041c3b0',evidence:'docs/native-main/pseudocode/0041c3b0.c'},
  ():5=>5
);
export const nativeConstantOne284bc=defineNativeFunction(
  {address:'0x004284BC',name:'FUN_004284bc',evidence:'docs/native-main/pseudocode/004284bc.c'},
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
  if(value===undefined)throw new RangeError('Missing indexed native byte');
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
export const nativeDialogInitByte6c=defineNativeFunction(
  {address:'0x00451C2A',name:'FUN_00451c2a',evidence:'docs/native-main/pseudocode/00451c2a.c'},
  (record:NativeIndexedRecord,variant:number):number=>write8(record,0x6c,variant)
);

export const nativeReadFirstByte=defineNativeFunction(
  {address:'0x0040B8B0',name:'FUN_0040b8b0',evidence:'docs/native-main/pseudocode/0040b8b0.c'},
  (record:NativeIndexedRecord):number=>read8(record,0)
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
export const nativeItemTypeNotThree=defineNativeFunction(
  {address:'0x0040C72A',name:'FUN_0040c72a',evidence:'docs/native-main/pseudocode/0040c72a.c'},
  (type:number):boolean=>(type&255)!==3
);
export const nativeItemTypeLessTwo=defineNativeFunction(
  {address:'0x0040C74C',name:'FUN_0040c74c',evidence:'docs/native-main/pseudocode/0040c74c.c'},
  (type:number):boolean=>(type&255)<2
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
  (category:number):number=>{
    const value=category&255;
    return value<0x12?value>>1:value<0x3f?9:10;
  }
);
export const nativeItemDualFlag=defineNativeFunction(
  {address:'0x0040C76E',name:'FUN_0040c76e',evidence:'docs/native-main/pseudocode/0040c76e.c'},
  (type:number,category:number):boolean=>(type&255)<2&&((category&255)&1)===1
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

function nativeReadU32(record:NativeIndexedRecord,offset:number):number{
  if(offset+3>=record.bytes.length)throw new RangeError('Missing native dword');
  const bytes=record.bytes;
  return (bytes[offset]|(bytes[offset+1]<<8)|(bytes[offset+2]<<16)|(bytes[offset+3]<<24))>>>0;
}
