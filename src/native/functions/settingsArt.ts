import {defineNativeFunction} from '../registry';
import type {NativeSettingsRect} from './settingsMouse';

export interface NativeSettingsArtRecord {
  bytes:Uint8Array;
}

function readU32(record:NativeSettingsArtRecord,offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native settings art record is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(offset,true);
}

export interface NativeSettingsArtHost {
  selectSurface(index:number):void;
  buffer(offset:number,size:number):unknown;
  characterPosition(character:number):{x:number;y:number};
  rowRect(row:number):NativeSettingsRect;
  iconPosition(index:number):{x:number;y:number};
  copy(
    x:number,y:number,width:number,height:number,destination:unknown
  ):void;
  blit(
    x:number,y:number,width:number,height:number,source:unknown
  ):void;
  tint(
    buffer:unknown,width:number,height:number,
    first:number,second:number,third:number,fourth:number
  ):void;
}

/** Original 0x45DAF5 settings portrait/row/icon surface composition. */
export const nativeRenderSettingsArt=defineNativeFunction(
  {
    address:'0x0045DAF5',
    name:'FUN_0045daf5',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045daf5.c'
  },
  (
    record:NativeSettingsArtRecord,host:NativeSettingsArtHost
  ):void=>{
    host.selectSurface(7);
    const count=readU32(record,4);
    for(let index=0;index<count;index++){
      const destination=host.buffer(0x4c+index*0xe00,0xe00);
      const character=record.bytes[index+10]!;
      const position=host.characterPosition(character);
      host.copy(position.x,position.y,0x38,0x40,destination);
    }
    const rowBuffer=host.buffer(0x74,0x580);
    for(let row=0;row<2;row++){
      const rect=host.rowRect(row);
      host.copy(rect.left+2,rect.top+4,0x58,0x10,rowBuffer);
      host.tint(rowBuffer,0x58,0x10,0,0x70,0xf0,0x3d);
      host.blit(rect.left+2,rect.top+4,0x58,0x10,rowBuffer);
    }
    host.copy(0x12c,0xf4,0x5a,0x2a,rowBuffer);
    host.selectSurface(8);
    for(let index=0;index<0xf;index++){
      const destination=host.buffer(0x60+index*0x900,0x900);
      const position=host.iconPosition(index);
      host.copy(position.x,position.y,0x30,0x30,destination);
    }
    host.selectSurface(0);
  }
);
