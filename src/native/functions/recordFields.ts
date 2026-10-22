import {defineNativeFunction} from '../registry';

export interface NativeRecord {
  bytes:Uint8Array;
}

function readU8(record:NativeRecord,offset:number):number{
  const value=record.bytes[offset];
  if(value===undefined)throw new RangeError(`Native record byte +0x${offset.toString(16)} is missing`);
  return value;
}

function writeU8(record:NativeRecord,offset:number,value:number):number{
  if(offset>=record.bytes.length)throw new RangeError(`Native record byte +0x${offset.toString(16)} is missing`);
  record.bytes[offset]=value&255;
  return value&255;
}

function readU16(record:NativeRecord,offset:number):number{
  return readU8(record,offset)|(readU8(record,offset+1)<<8);
}

function readU32(record:NativeRecord,offset:number):number{
  return (readU16(record,offset)|(readU16(record,offset+2)<<16))>>>0;
}

function writeU16(record:NativeRecord,offset:number,value:number):number{
  writeU8(record,offset,value);
  writeU8(record,offset+1,value>>>8);
  return value&0xffff;
}

function writeU32(record:NativeRecord,offset:number,value:number):number{
  writeU16(record,offset,value);
  writeU16(record,offset+2,value>>>16);
  return value>>>0;
}

function evidence(address:string):string{
  return `docs/native-main/pseudocode/${address.slice(2)}.c`;
}

function byteGetter(address:string,name:string,offset:number){
  return defineNativeFunction(
    {address, name, evidence:evidence(address)},
    (record:NativeRecord):number=>readU8(record,offset)
  );
}

function wordGetter(address:string,name:string,offset:number){
  return defineNativeFunction(
    {address, name, evidence:evidence(address)},
    (record:NativeRecord):number=>readU16(record,offset)
  );
}

function dwordGetter(address:string,name:string,offset:number){
  return defineNativeFunction(
    {address, name, evidence:evidence(address)},
    (record:NativeRecord):number=>readU32(record,offset)
  );
}

function byteSetter(address:string,name:string,offset:number){
  return defineNativeFunction(
    {address, name, evidence:evidence(address)},
    (record:NativeRecord,value:number):number=>writeU8(record,offset,value)
  );
}

function wordSetter(address:string,name:string,offset:number){
  return defineNativeFunction(
    {address, name, evidence:evidence(address)},
    (record:NativeRecord,value:number):number=>writeU16(record,offset,value)
  );
}

function dwordSetter(address:string,name:string,offset:number){
  return defineNativeFunction(
    {address, name, evidence:evidence(address)},
    (record:NativeRecord,value:number):number=>writeU32(record,offset,value)
  );
}

export const nativeActorByte2c=byteGetter('0x004065D0','FUN_004065d0',0x2c);
export const nativeActorByte2d=byteGetter('0x00406650','FUN_00406650',0x2d);
export const nativeCharacterByte14=byteGetter('0x00409520','FUN_00409520',0x14);
export const nativeCharacterByte11=byteGetter('0x00409540','FUN_00409540',0x11);
export const nativeCharacterByte06=byteGetter('0x00409560','FUN_00409560',0x06);
export const nativeConfigByte26=byteGetter('0x0040DFD0','FUN_0040dfd0',0x26);
export const nativeConfigByte12=byteGetter('0x00418C30','FUN_00418c30',0x12);
export const nativeCharacterByte2a=byteGetter('0x00418D80','FUN_00418d80',0x2a);
export const nativeCharacterByte07=byteGetter('0x00418E10','FUN_00418e10',0x07);
export const nativeConfigByte04=byteGetter('0x0041C2B0','FUN_0041c2b0',0x04);
export const nativeConfigByte05=byteGetter('0x0041C2D0','FUN_0041c2d0',0x05);
export const nativeConfigByte08=byteGetter('0x0041C310','FUN_0041c310',0x08);
export const nativeConfigByte10=byteGetter('0x0041C330','FUN_0041c330',0x10);
export const nativeMenuByte15=byteGetter('0x0041DD70','FUN_0041dd70',0x15);
export const nativeMenuByte16=byteGetter('0x0041DDB0','FUN_0041ddb0',0x16);
export const nativeMenuByte17=byteGetter('0x0041DDF0','FUN_0041ddf0',0x17);
export const nativeMenuByte18=byteGetter('0x0041DF90','FUN_0041df90',0x18);
export const nativeMenuByte19=byteGetter('0x0041DFB0','FUN_0041dfb0',0x19);
export const nativeMenuByte1a=byteGetter('0x0041DFD0','FUN_0041dfd0',0x1a);
export const nativeMenuByte1b=byteGetter('0x0041DFF0','FUN_0041dff0',0x1b);
export const nativeMenuByte1c=byteGetter('0x0041E010','FUN_0041e010',0x1c);
export const nativeMenuByte1e=byteGetter('0x0041E030','FUN_0041e030',0x1e);
export const nativeEffectByte1d=byteGetter('0x00425B30','FUN_00425b30',0x1d);
export const nativeUiRecordByte02=byteGetter('0x0042A950','FUN_0042a950',0x02);
export const nativeUnitByte27=byteGetter('0x004327A0','FUN_004327a0',0x27);
export const nativeUnitByte29=byteGetter('0x004327C0','FUN_004327c0',0x29);
export const nativeBattleByte0f=byteGetter('0x0043E320','FUN_0043e320',0x0f);
export const nativeSceneByte01=byteGetter('0x0044F9A0','FUN_0044f9a0',0x01);
export const nativeSceneByte28=byteGetter('0x0044F9C0','FUN_0044f9c0',0x28);
export const nativeUiRecordByte09=byteGetter('0x0045F7B0','FUN_0045f7b0',0x09);

export const nativeCharacterWord28=wordGetter('0x00418E50','FUN_00418e50',0x28);
export const nativeCharacterWord30=wordGetter('0x00418E70','FUN_00418e70',0x30);
export const nativeUiWord00=wordGetter('0x0042A990','FUN_0042a990',0x00);
export const nativeUiWord02=wordGetter('0x0042AA00','FUN_0042aa00',0x02);
export const nativeUiWord04=wordGetter('0x0042AA20','FUN_0042aa20',0x04);
export const nativeUiWord3a=wordGetter('0x0042AC90','FUN_0042ac90',0x3a);
export const nativeUiWord0a=wordGetter('0x0042ACF0','FUN_0042acf0',0x0a);
export const nativeUiWord0c=wordGetter('0x0042AD10','FUN_0042ad10',0x0c);
export const nativeUiWord26=wordGetter('0x0042AD70','FUN_0042ad70',0x26);
export const nativeUiWord06=wordGetter('0x0042ADD0','FUN_0042add0',0x06);
export const nativeUiWord08=wordGetter('0x0042ADF0','FUN_0042adf0',0x08);
export const nativeUiWord2e=wordGetter('0x0042AF70','FUN_0042af70',0x2e);
export const nativeUiWord3c=wordGetter('0x0042AFB0','FUN_0042afb0',0x3c);
export const nativeUiWord0e=wordGetter('0x0042AFD0','FUN_0042afd0',0x0e);
export const nativeUiWord2c=wordGetter('0x0042AFF0','FUN_0042aff0',0x2c);

export const nativeConfigDword0c= dwordGetter('0x0040FE0E','FUN_0040fe0e',0x0c);
export const nativeInterpreterDword28=dwordGetter('0x00410950','FUN_00410950',0x28);
export const nativeInterpreterDword2c=dwordGetter('0x00410970','FUN_00410970',0x2c);
export const nativeInterpreterDword24=dwordGetter('0x00410990','FUN_00410990',0x24);
export const nativeCharacterDword04=dwordGetter('0x0041A170','FUN_0041a170',0x04);
export const nativeEffectDword18=dwordGetter('0x00425C26','FUN_00425c26',0x18);
export const nativeEffectDword1c=dwordGetter('0x00425C37','FUN_00425c37',0x1c);
export const nativeEffectDword0c=dwordGetter('0x004262D2','FUN_004262d2',0x0c);
export const nativeSceneDword08=dwordGetter('0x0044F7B0','FUN_0044f7b0',0x08);
export const nativeDialogDword3c=dwordGetter('0x00451A4F','FUN_00451a4f',0x3c);
export const nativeDialogDword40=dwordGetter('0x00451A60','FUN_00451a60',0x40);
export const nativeDialogDword50=dwordGetter('0x00453E97','FUN_00453e97',0x50);
export const nativeDialogDword04=dwordGetter('0x00455DA8','FUN_00455da8',0x04);
export const nativeDialogDword08=dwordGetter('0x00455DCF','FUN_00455dcf',0x08);
export const nativeDialogDword0c=dwordGetter('0x00455DF6','FUN_00455df6',0x0c);
export const nativeDialogDword10=dwordGetter('0x00455E1D','FUN_00455e1d',0x10);
export const nativeDialogDword14=dwordGetter('0x00455E44','FUN_00455e44',0x14);
export const nativeDialogDword18=dwordGetter('0x00455E6B','FUN_00455e6b',0x18);
export const nativeDialogDword1c=dwordGetter('0x00455E92','FUN_00455e92',0x1c);
export const nativeDialogDword20=dwordGetter('0x00455EB9','FUN_00455eb9',0x20);
export const nativeDialogDword24=dwordGetter('0x00455EE0','FUN_00455ee0',0x24);
export const nativeDialogDword28=dwordGetter('0x00455F07','FUN_00455f07',0x28);
export const nativeDialogDword2c=dwordGetter('0x00455F2E','FUN_00455f2e',0x2c);
export const nativeDialogDword30=dwordGetter('0x00455F55','FUN_00455f55',0x30);
export const nativeDialogDword34=dwordGetter('0x00455F7C','FUN_00455f7c',0x34);
export const nativeDialogDword38=dwordGetter('0x00455FA3','FUN_00455fa3',0x38);

export const nativeUnitSetByte0f=byteSetter('0x00406670','FUN_00406670',0x0f);
/** Original 0x4065A0 two-byte record copy. */
export const nativeCopyRecordWord=defineNativeFunction(
  {address:'0x004065A0',name:'FUN_004065a0',evidence:evidence('0x004065A0')},
  (
    destination:NativeRecord,destinationOffset:number,
    source:NativeRecord,sourceOffset:number
  ):NativeRecord=>{
    writeU8(destination,destinationOffset,readU8(source,sourceOffset));
    writeU8(destination,destinationOffset+1,readU8(source,sourceOffset+1));
    return destination;
  }
);
/** Original 0x418CD0 two-byte record writer. */
export const nativeWriteRecordWord=defineNativeFunction(
  {address:'0x00418CD0',name:'FUN_00418cd0',evidence:evidence('0x00418CD0')},
  (record:NativeRecord,offset:number,first:number,second:number):NativeRecord=>{
    writeU8(record,offset,first);
    writeU8(record,offset+1,second);
    return record;
  }
);
/** Original 0x403320 dword clear. */
export const nativeClearRecordDword=defineNativeFunction(
  {address:'0x00403320',name:'FUN_00403320',evidence:evidence('0x00403320')},
  (record:NativeRecord,offset:number):NativeRecord=>{
    writeU32(record,offset,0);
    return record;
  }
);
export const nativeUnitSetFirstWord=wordSetter('0x0040E180','FUN_0040e180',0x00);
export const nativeConfigSetByte00=byteSetter('0x0040BE00','FUN_0040be00',0x00);
export const nativeConfigSetByte01=byteSetter('0x0040BE20','FUN_0040be20',0x01);
export const nativeConfigSetByte2a=byteSetter('0x0040DFB0','FUN_0040dfb0',0x2a);
export const nativeConfigSetByte2b=byteSetter('0x0040DFF0','FUN_0040dff0',0x2b);
export const nativeConfigSetByte2c=byteSetter('0x0040E010','FUN_0040e010',0x2c);

/** Original 0x406783: clears the selector bits outside 0x0000F000. */
export const nativeUnitClearSelectorBits=defineNativeFunction(
  {address:'0x00406783',name:'FUN_00406783',evidence:evidence('0x00406783')},
  (value:number):number=>(value&0xffff0fff)>>>0
);

/** Original 0x4268BC: roster identity mask. */
export const nativeRosterIdentityMask=defineNativeFunction(
  {address:'0x004268BC',name:'FUN_004268bc',evidence:evidence('0x004268BC')},
  (value:number):number=>value&0xfff
);

/** Original 0x4268AA: roster high selector mask. */
export const nativeRosterHighSelectorMask=defineNativeFunction(
  {address:'0x004268AA',name:'FUN_004268aa',evidence:evidence('0x004268AA')},
  (value:number):number=>value&0xf000
);

/** Original 0x420B98: item/status category 3 through 4 predicate. */
export const nativeCategory3To4=defineNativeFunction(
  {address:'0x00420B98',name:'FUN_00420b98',evidence:evidence('0x00420B98')},
  (value:number):boolean=>value>=3&&value<=4
);

/** Original 0x420B17: key/action codes 7-10 or 13. */
export const nativeActionKey7To10Or13=defineNativeFunction(
  {address:'0x00420B17',name:'FUN_00420b17',evidence:evidence('0x00420B17')},
  (value:number):boolean=>value>=7&&(value<=10||value===13)
);

/** Original 0x449C55: categories 0x27 through 0x2B. */
export const nativeCategory27To2b=defineNativeFunction(
  {address:'0x00449C55',name:'FUN_00449c55',evidence:evidence('0x00449C55')},
  (value:number):boolean=>value>=0x27&&value<=0x2b
);

/** Original 0x449C7A: categories 0x2C through 0x2D. */
export const nativeCategory2cTo2d=defineNativeFunction(
  {address:'0x00449C7A',name:'FUN_00449c7a',evidence:evidence('0x00449C7A')},
  (value:number):boolean=>value>=0x2c&&value<=0x2d
);

/** Original 0x44171E: battle category 3 for 0x27-0x39, else 2. */
export const nativeBattleCategory=defineNativeFunction(
  {address:'0x0044171E',name:'FUN_0044171e',evidence:evidence('0x0044171E')},
  (value:number):number=>value>=0x27&&value<=0x39?3:2
);

/** Original 0x42697E: round upward to a multiple of the first argument. */
export const nativeRoundUpMultiple=defineNativeFunction(
  {address:'0x0042697E',name:'FUN_0042697e',evidence:evidence('0x0042697E')},
  (multiple:number,value:number):number=>{
    if(multiple===0)throw new RangeError('Native multiple cannot be zero');
    const remainder=value%multiple;
    return remainder===0?value:value-remainder+multiple;
  }
);

/** Original 0x406730: increment actor direction/pose byte modulo 8. */
export const nativeIncrementActorByte05=defineNativeFunction(
  {address:'0x00406730',name:'FUN_00406730',evidence:evidence('0x00406730')},
  (record:NativeRecord):number=>writeU8(record,5,(readU8(record,5)+1)&7)
);

/** Original 0x406690: clear an actor flag mask at +0x0D. */
export const nativeClearActorFlag0d=defineNativeFunction(
  {address:'0x00406690',name:'FUN_00406690',evidence:evidence('0x00406690')},
  (record:NativeRecord,mask:number):number=>writeU8(record,0x0d,readU8(record,0x0d)&~mask)
);

/** Original 0x418DA0: clear a status mask at +0x1E. */
export const nativeClearStatusMask1e=defineNativeFunction(
  {address:'0x00418DA0',name:'FUN_00418da0',evidence:evidence('0x00418DA0')},
  (record:NativeRecord,mask:number):number=>writeU8(record,0x1e,readU8(record,0x1e)&~mask)
);

/** Original 0x41A07F: set bit `value & 31` in config byte +0x10. */
export const nativeSetConfigBit10=defineNativeFunction(
  {address:'0x0041A07F',name:'FUN_0041a07f',evidence:evidence('0x0041A07F')},
  (record:NativeRecord,value:number):number=>
    writeU8(record,0x10,readU8(record,0x10)|(1<<(value&31)))
);

/** Original 0x41A058: clear bit `value & 31` in config byte +0x10. */
export const nativeClearConfigBit10=defineNativeFunction(
  {address:'0x0041A058',name:'FUN_0041a058',evidence:evidence('0x0041A058')},
  (record:NativeRecord,value:number):number=>
    writeU8(record,0x10,readU8(record,0x10)&~(1<<(value&31)))
);

/** Original 0x41A0C0 four-bit configuration setter. */
export const nativeSetConfigBits0Through3=defineNativeFunction(
  {
    address:'0x0041A0C0',name:'FUN_0041a0c0',
    evidence:evidence('0x0041A0C0')
  },
  (record:NativeRecord):void=>{
    for(let bit=0;bit<4;bit++)nativeSetConfigBit10(record,bit);
  }
);

/** Original 0x41A0F3 four-bit configuration clear loop. */
export const nativeClearConfigBits0Through3=defineNativeFunction(
  {
    address:'0x0041A0F3',name:'FUN_0041a0f3',
    evidence:evidence('0x0041A0F3')
  },
  (record:NativeRecord):void=>{
    for(let bit=0;bit<4;bit++)nativeClearConfigBit10(record,bit);
  }
);

/** Original 0x42C430: clear UI state byte +0x78. */
export const nativeClearUiByte78=defineNativeFunction(
  {address:'0x0042C430',name:'FUN_0042c430',evidence:evidence('0x0042C430')},
  (record:NativeRecord):number=>writeU8(record,0x78,0)
);

/** Original 0x451CD8: initialize dialog byte +0x6C to FF. */
export const nativeInitDialogByte6c=defineNativeFunction(
  {address:'0x00451CD8',name:'FUN_00451cd8',evidence:evidence('0x00451CD8')},
  (record:NativeRecord):number=>writeU8(record,0x6c,0xff)
);

/** Original 0x451DAB: initialize dialog byte +0x6D to FF. */
export const nativeInitDialogByte6d=defineNativeFunction(
  {address:'0x00451DAB',name:'FUN_00451dab',evidence:evidence('0x00451DAB')},
  (record:NativeRecord):number=>writeU8(record,0x6d,0xff)
);

/** Original 0x42ABF0: clear UI word +0x28. */
export const nativeClearUiWord28=defineNativeFunction(
  {address:'0x0042ABF0',name:'FUN_0042abf0',evidence:evidence('0x0042ABF0')},
  (record:NativeRecord):number=>writeU16(record,0x28,0)
);

/** Original 0x44A421: clear dword +0x14. */
export const nativeClearDword14=defineNativeFunction(
  {address:'0x0044A421',name:'FUN_0044a421',evidence:evidence('0x0044A421')},
  (record:NativeRecord):number=>writeU32(record,0x14,0)
);

/** Original 0x455719: copy logical position fields +4/+8 to +0x48/+0x4C. */
export const nativeCopyDialogPosition=defineNativeFunction(
  {address:'0x00455719',name:'FUN_00455719',evidence:evidence('0x00455719')},
  (record:NativeRecord):void=>{
    writeU32(record,0x48,readU32(record,4));
    writeU32(record,0x4c,readU32(record,8));
  }
);

/** Original 0x46A75C: decrement non-positive-guarded dword +0x2C. */
export const nativeDecrementTimer2c=defineNativeFunction(
  {address:'0x0046A75C',name:'FUN_0046a75c',evidence:evidence('0x0046A75C')},
  (record:NativeRecord):number=>{
    const value=readU32(record,0x2c)|0;
    return value>0?writeU32(record,0x2c,value-1):value;
  }
);

/** Original 0x40FC3B: add a signed delta to dword fields +8 and +0x0C. */
export const nativeAddCursorDelta=defineNativeFunction(
  {address:'0x0040FC3B',name:'FUN_0040fc3b',evidence:evidence('0x0040FC3B')},
  (record:NativeRecord,delta:number):void=>{
    writeU32(record,8,(readU32(record,8)+delta)>>>0);
    writeU32(record,0x0c,(readU32(record,0x0c)+delta)>>>0);
  }
);

/** Original 0x43F6CD: write current HP as min(character maximum, requested HP). */
export const nativeClampActorHp=defineNativeFunction(
  {address:'0x0043F6CD',name:'FUN_0043f6cd',evidence:evidence('0x0043F6CD')},
  (record:NativeRecord,maxHp:number,requestedHp:number):number=>{
    const value=Math.min(maxHp>>>0,requestedHp>>>0)>>>0;
    writeU32(record,0x10,value);
    return value;
  }
);

/** Original 0x43F70E: write current MP as min(character maximum, requested MP). */
export const nativeClampActorMp=defineNativeFunction(
  {address:'0x0043F70E',name:'FUN_0043f70e',evidence:evidence('0x0043F70E')},
  (record:NativeRecord,maxMp:number,requestedMp:number):number=>{
    const value=Math.min(maxMp>>>0,requestedMp>>>0)>>>0;
    writeU32(record,0x14,value);
    return value;
  }
);

/** Original 0x40BE40: config dword +0x10C. */
export const nativeConfigDword10c=dwordGetter('0x0040BE40','FUN_0040be40',0x10c);

export const nativeCharacterByte18=byteGetter('0x00409600','FUN_00409600',0x18);
export const nativeCharacterWord3d06=wordGetter('0x00406630','FUN_00406630',0x3d06);
export const nativeConfigWord02=wordGetter('0x0040D261','FUN_0040d261',0x02);
export const nativeRuntimeDword0x2038=dwordGetter('0x00418504','FUN_00418504',0x2038);
export const nativeRuntimeDword0x203c=dwordGetter('0x00418531','FUN_00418531',0x203c);
export const nativeSceneByte3d0e=byteGetter('0x0044F900','FUN_0044f900',0x3d0e);
export const nativeSceneDword520=dwordGetter('0x0044F920','FUN_0044f920',0x520);
export const nativeDialogDword04b= dwordGetter('0x00451A93','FUN_00451a93',0x04);
export const nativeDialogDword08b= dwordGetter('0x00451AA4','FUN_00451aa4',0x08);
export const nativeDialogDword64=dwordGetter('0x00451C19','FUN_00451c19',0x64);
export const nativeDialogByte1b6f=byteGetter('0x00451EB9','FUN_00451eb9',0x1b6f);
export const nativeDialogDword04c=dwordGetter('0x004560F0','FUN_004560f0',0x04);

export const nativeWindowDword14=dwordGetter('0x00472840','FUN_00472840',0x14);
export const nativeWindowByte13=byteGetter('0x00472C70','FUN_00472c70',0x13);
export const nativeWindowDword10=dwordGetter('0x00472C90','FUN_00472c90',0x10);
export const nativeWindowDword20=dwordGetter('0x00472F30','FUN_00472f30',0x20);
export const nativeWindowDword18=dwordGetter('0x00473140','FUN_00473140',0x18);
export const nativeStreamDword18=dwordGetter('0x0047C534','FUN_0047c534',0x18);
export const nativeStreamDword1c=dwordGetter('0x0047C545','FUN_0047c545',0x1c);
export const nativeStreamDword20=dwordGetter('0x0047C556','FUN_0047c556',0x20);

export const nativeConfigSetWord02=wordSetter('0x0040D277','FUN_0040d277',0x02);
export const nativePresentationSetDword20=dwordSetter('0x0040ECF4','FUN_0040ecf4',0x20);
export const nativePresentationSetDword34=dwordSetter('0x0040ED0A','FUN_0040ed0a',0x34);
export const nativePresentationSetDword38=dwordSetter('0x0040ED20','FUN_0040ed20',0x38);
export const nativeRuntimeSetDword2038=dwordSetter('0x004184EB','FUN_004184eb',0x2038);
export const nativeRuntimeSetDword203c=dwordSetter('0x00418518','FUN_00418518',0x203c);
export const nativeConfigSetByte02=byteSetter('0x00418C50','FUN_00418c50',0x02);
export const nativeConfigSetByte04=byteSetter('0x00418D20','FUN_00418d20',0x04);
export const nativeConfigSetByte11=byteSetter('0x00418D40','FUN_00418d40',0x11);
export const nativeRuntimeSetByte3d0e=byteSetter('0x00418DF0','FUN_00418df0',0x3d0e);
export const nativeConfigSetByte07=byteSetter('0x00418D60','FUN_00418d60',0x07);
export const nativeConfigSetByte10b=byteSetter('0x0041C2F0','FUN_0041c2f0',0x10);
export const nativeMenuSetByte15=byteSetter('0x0041DD90','FUN_0041dd90',0x15);
export const nativeMenuSetByte16=byteSetter('0x0041DDD0','FUN_0041ddd0',0x16);
export const nativeMenuSetByte17=byteSetter('0x0041DE10','FUN_0041de10',0x17);
export const nativeMenuSetByte21=byteSetter('0x0041DE50','FUN_0041de50',0x21);
export const nativeMenuSetByte22=byteSetter('0x0041DE90','FUN_0041de90',0x22);
export const nativeMenuSetByte23=byteSetter('0x0041DED0','FUN_0041ded0',0x23);
export const nativeMenuSetByte25=byteSetter('0x0041DF10','FUN_0041df10',0x25);
export const nativeMenuSetByte24=byteSetter('0x0041DF50','FUN_0041df50',0x24);
export const nativePresentationSetDword38b=dwordSetter('0x00426759','FUN_00426759',0x38);
export const nativeUiSetWord08=wordSetter('0x0042AA40','FUN_0042aa40',0x08);
export const nativeUiSetWord0c=wordSetter('0x0042AA60','FUN_0042aa60',0x0c);
export const nativeUiSetWord16=wordSetter('0x0042AC10','FUN_0042ac10',0x16);
export const nativeUiSetWord18=wordSetter('0x0042AC30','FUN_0042ac30',0x18);
export const nativeUiSetWord02=wordSetter('0x0042AC50','FUN_0042ac50',0x02);
export const nativeUiSetWord3a=wordSetter('0x0042AC70','FUN_0042ac70',0x3a);
export const nativeUiSetWord1a=wordSetter('0x0042ACB0','FUN_0042acb0',0x1a);
export const nativeUiSetWord0a=wordSetter('0x0042ACD0','FUN_0042acd0',0x0a);
export const nativeUiSetWord0e=wordSetter('0x0042AD30','FUN_0042ad30',0x0e);
export const nativeUiSetWord26=wordSetter('0x0042AD50','FUN_0042ad50',0x26);
export const nativeUiSetWord04=wordSetter('0x0042AD90','FUN_0042ad90',0x04);
export const nativeUiSetWord06=wordSetter('0x0042ADB0','FUN_0042adb0',0x06);
export const nativeUiSetWord1e=defineNativeFunction(
  {
    address:'0x0042AE60',name:'FUN_0042ae60',
    evidence:evidence('0x0042AE60')
  },
  (record:NativeRecord,first:number,second:number):void=>{
    writeU16(record,0x1e,first);
    writeU16(record,0x20,second);
  }
);
export const nativeUiSetWord22=defineNativeFunction(
  {
    address:'0x0042AEC0',name:'FUN_0042aec0',
    evidence:evidence('0x0042AEC0')
  },
  (record:NativeRecord,first:number,second:number):void=>{
    writeU16(record,0x22,first);
    writeU16(record,0x24,second);
  }
);
export const nativeUiSetWord3c=wordSetter('0x0042AEF0','FUN_0042aef0',0x3c);
export const nativeUiSetWord3e=wordSetter('0x0042AF10','FUN_0042af10',0x3e);
export const nativeUiSetWord2c=wordSetter('0x0042AF30','FUN_0042af30',0x2c);
export const nativeUiSetWord2e=wordSetter('0x0042AF50','FUN_0042af50',0x2e);
export const nativeUiSetWord30=wordSetter('0x0042AF90','FUN_0042af90',0x30);

/** Original 0x42A4B0: point +0x34 at terrain record and copy its first class byte. */
export const nativeSetUiTerrainPointer=defineNativeFunction(
  {address:'0x0042A4B0',name:'FUN_0042a4b0',evidence:evidence('0x0042A4B0')},
  (record:NativeRecord,index:number,table:Uint8Array):void=>{
    const entry=index&0xffff;
    const pointer=0x0048b920+entry*9;
    writeU32(record,0x34,pointer);
    const value=table[entry*9+1];
    if(value===undefined)throw new RangeError('Missing native terrain class byte');
    writeU16(record,0x2a,value);
  }
);
export const nativeConfigSetByte05b=byteSetter('0x0042C410','FUN_0042c410',0x05);
export const nativeOuterSetDword68=dwordSetter('0x004350F0','FUN_004350f0',0x68);
export const nativeOuterSetDword38=dwordSetter('0x00435110','FUN_00435110',0x38);
export const nativeOuterSetDword40=dwordSetter('0x00435130','FUN_00435130',0x40);
export const nativeBattleSetDword34=dwordSetter('0x0043E440','FUN_0043e440',0x34);
export const nativeBattleSetDword3c=dwordSetter('0x0043E460','FUN_0043e460',0x3c);
export const nativeActorSetByte29=byteSetter('0x00443100','FUN_00443100',0x29);
export const nativeActorSetClass0c=byteSetter('0x00443120','FUN_00443120',0x0c);
export const nativeActorSetMirror08=byteSetter('0x00443140','FUN_00443140',0x08);
export const nativeActorSetByte27=byteSetter('0x00443160','FUN_00443160',0x27);
export const nativeActorSetByte28=byteSetter('0x00443180','FUN_00443180',0x28);
export const nativeSceneSetDword04=dwordSetter('0x0044F960','FUN_0044f960',0x04);
export const nativeDialogSetDword64=dwordSetter('0x00451C03','FUN_00451c03',0x64);
export const nativeDialogSetDword50=dwordSetter('0x00453E81','FUN_00453e81',0x50);
export const nativeDialogSetByte61=byteSetter('0x00455D54','FUN_00455d54',0x61);
export const nativeDialogSetDword1b78=dwordSetter('0x00455D6A','FUN_00455d6a',0x1b78);
export const nativeDialogSetDword04b=dwordSetter('0x00455DB9','FUN_00455db9',0x04);
export const nativeDialogSetDword08b=dwordSetter('0x00455DE0','FUN_00455de0',0x08);
export const nativeDialogSetDword0c=dwordSetter('0x00455E07','FUN_00455e07',0x0c);
export const nativeDialogSetDword10=dwordSetter('0x00455E2E','FUN_00455e2e',0x10);
export const nativeDialogSetDword14=dwordSetter('0x00455E55','FUN_00455e55',0x14);
export const nativeDialogSetDword18=dwordSetter('0x00455E7C','FUN_00455e7c',0x18);
export const nativeDialogSetDword1c=dwordSetter('0x00455EA3','FUN_00455ea3',0x1c);
export const nativeDialogSetDword20=dwordSetter('0x00455ECA','FUN_00455eca',0x20);
export const nativeDialogSetDword24=dwordSetter('0x00455EF1','FUN_00455ef1',0x24);
export const nativeDialogSetDword28=dwordSetter('0x00455F18','FUN_00455f18',0x28);
export const nativeDialogSetDword2c=dwordSetter('0x00455F3F','FUN_00455f3f',0x2c);
export const nativeDialogSetDword30=dwordSetter('0x00455F66','FUN_00455f66',0x30);
export const nativeDialogSetDword34=dwordSetter('0x00455F8D','FUN_00455f8d',0x34);
export const nativeDialogSetDword38=dwordSetter('0x00455FB4','FUN_00455fb4',0x38);
export const nativeDialogSetByte18=byteSetter('0x0045B850','FUN_0045b850',0x18);
export const nativeDialogSetByte19=byteSetter('0x0045B870','FUN_0045b870',0x19);
export const nativeDialogSetByte1a=byteSetter('0x0045B890','FUN_0045b890',0x1a);
export const nativeDialogSetByte1b=byteSetter('0x0045B8B0','FUN_0045b8b0',0x1b);
export const nativeDialogSetByte1c=byteSetter('0x0045B8D0','FUN_0045b8d0',0x1c);
export const nativeDialogSetByte1d=byteSetter('0x0045B8F0','FUN_0045b8f0',0x1d);
export const nativeDialogSetByte04=byteSetter('0x0045BA9E','FUN_0045ba9e',0x04);
export const nativePresentationSetDword0c=dwordSetter('0x0046367B','FUN_0046367b',0x0c);

/** Original 0x42C858: write config word 2 and refresh the mode-2 presentation leaf. */
export const nativeSetRuntimeWord02=defineNativeFunction(
  {address:'0x0042C858',name:'FUN_0042c858',evidence:evidence('0x0042C858')},
  (config:NativeRecord,value:number,runtimeMode:NativeRecord,refreshModeTwo:()=>void):0=>{
    nativeConfigSetWord02(config,value);
    if(readU8(runtimeMode,0)===2)refreshModeTwo();
    return 0;
  }
);

/** Original 0x442613 actor record slot reset. */
export const nativeResetActorRecord=defineNativeFunction(
  {address:'0x00442613',name:'FUN_00442613',evidence:'docs/native-main/pseudocode/00442613.c'},
  (record:NativeRecord,slot:number):number=>{
    writeU32(record,0,0xffff);
    writeU8(record,4,slot);
    writeU8(record,6,0xff);
    writeU8(record,7,0xff);
    writeU8(record,8,0xff);
    writeU8(record,0x0e,0);
    writeU8(record,0x0c,0);
    writeU8(record,0x0d,0);
    writeU32(record,0x20,1);
    return 1;
  }
);

/** Original 0x4624A4 generic three-dword record initializer. */
export const nativeInitDwordPairRecord=defineNativeFunction(
  {address:'0x004624A4',name:'FUN_004624a4',evidence:'docs/native-main/pseudocode/004624a4.c'},
  (record:NativeRecord,first:number,second:number):NativeRecord=>{
    writeU32(record,0,0);
    writeU32(record,4,first);
    writeU32(record,8,second);
    return record;
  }
);
