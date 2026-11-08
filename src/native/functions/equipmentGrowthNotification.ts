import {defineNativeFunction} from '../registry';
import {
  nativeEquipmentAttribute,
  nativeEquipmentClassAttribute,
  type NativeEquipmentClassRecord,
  type NativeItemAttribute
} from './attributes';
import {
  nativeRuntimeModeIsThree
} from './accessors';
import {
  nativeTripleByte2e,nativeTripleByte2f,
  type NativeIndexedRecord
} from './miscNativeFunctions';
import {
  nativeDialogDword14,nativeDialogDword18,
  nativePresentationSetDword34,type NativeRecord
} from './recordFields';
import {
  nativeFormatUnitName,
  nativeStringLength
} from './recordLeaves';
import {nativeCopyColumnLabel} from './modalDialog';
import {
  nativeTextSetGreen,nativeTextSetRed,type NativeTextState
} from './textState';
import {
  NATIVE_ARMOR_LEVEL_UP_FORMAT,NATIVE_WEAPON_LEVEL_UP_FORMAT
} from './nativeMessages';

const ATTACK_LABEL=Uint8Array.of(
  0xb9,0xa5,0xbb,0xf7,0xc1,0xa6,0
);
const SPIRIT_LABEL=Uint8Array.of(
  0xbe,0xab,0xc9,0xf1,0xc1,0xa6,0
);
const DEFENSE_LABEL=Uint8Array.of(
  0xb7,0xc0,0xd3,0xf9,0xc1,0xa6,0
);

export type NativeEquipmentGrowthCallArgument=
  unknown;

export interface NativeEquipmentGrowthNotificationHost {
  unitRecord(unitIndex:number):NativeIndexedRecord|undefined;
  equipmentRecords:readonly NativeEquipmentClassRecord[];
  runtimeMode:NativeRecord;
  dialog:NativeRecord;
  text:NativeTextState;
  call(address:string,...args:NativeEquipmentGrowthCallArgument[]):number;
  drawText(
    text:Uint8Array,x:number,y:number,color:number
  ):void;
  drawNumber(
    value:number,x:number,y:number,color:number
  ):void;
}

function requiredByte(record:NativeIndexedRecord,offset:number):number{
  const value=record.bytes[offset];
  if(value===undefined){
    throw new RangeError(`Missing native equipment byte +0x${offset.toString(16)}`);
  }
  return value;
}

function nulTerminatedBytes(record:NativeIndexedRecord):Uint8Array{
  const end=record.bytes.indexOf(0);
  return end<0?record.bytes:record.bytes.subarray(0,end);
}

function buildItemAttribute(
  itemId:number,item:NativeIndexedRecord
):NativeItemAttribute{
  return{
    id:itemId,
    categoryByte:requiredByte(item,0x11),
    baseValue:requiredByte(item,0x15),
    growthValue:requiredByte(item,0x17),
    equipmentEffectCategory:requiredByte(item,0x14),
    secondaryValue:requiredByte(item,0x16)
  };
}

/**
 * Original cdecl 0x4083EF equipment-growth notification.
 *
 * Ghidra misidentifies the caller convention as fastcall. The native caller
 * at 0x40839A pushes slot then unit index, calls this function and pops eight
 * bytes, so the browser port preserves the corrected two-argument cdecl ABI.
 */
export const nativePresentEquipmentGrowth4083ef=defineNativeFunction(
  {
    address:'0x004083EF',name:'FUN_004083ef',
    evidence:
      'docs/native-main/pseudocode/004083ef.c; Ekd5.exe:0x4083EF; ' +
      'docs/reverse-engineering/equipment-experience.md; resource, surface, ' +
      'text rasterization and message pump sinks are host adapters'
  },
  (
    unitIndexValue:number,slotValue:number,
    host:NativeEquipmentGrowthNotificationHost
  ):void=>{
    const unitIndex=unitIndexValue>>>0;
    const slot=slotValue&0xff;
    if(unitIndex>=0x200||slot>=2)return;

    const unit=host.unitRecord(unitIndex);
    if(!unit){
      throw new RangeError(`Missing native unit record ${unitIndex}`);
    }
    const itemId=nativeTripleByte2e(unit,slot);
    const itemLevel=nativeTripleByte2f(unit,slot);
    const item=host.equipmentRecords[itemId];
    if(!item){
      throw new RangeError(`Missing native equipment record ${itemId}`);
    }

    if(nativeRuntimeModeIsThree(host.runtimeMode)){
      host.call('45778f',unitIndex,0x0c,0,0);
      if(slot===0){
        host.call('45778f',unitIndex,7,0,0);
        host.call('45778f',unitIndex,1,0,0);
      }else{
        host.call('45778f',unitIndex,2,0,1);
        host.call('45778f',unitIndex,0,0,0);
        host.call('403340','4b1b18',2);
        host.call('42c4e0');
        host.call('45778f',unitIndex,2,0,1);
        host.call('45778f',unitIndex,0,0,1);
        host.call('45778f',unitIndex,1,0,0);
      }
      host.call('47467a','4b69b0',0x0d,1);
      host.call(
        '42f699',
        slot===0?NATIVE_WEAPON_LEVEL_UP_FORMAT:NATIVE_ARMOR_LEVEL_UP_FORMAT,
        2
      );
    }

    const archive={};
    host.call('4032b0',archive);
    const panelX=Math.trunc(
      nativeDialogDword14(host.dialog)/2
    )-0x78;
    const panelY=Math.trunc(
      nativeDialogDword18(host.dialog)/2
    )-0x30;
    host.call('41fb35',archive,'ITEM.E5');
    host.call(
      '41fc89',archive,itemId,host.call('47fa40','4ae4c8',0,0,4)
    );
    host.call('4192c5',archive);
    host.call('41e5db');
    host.call('4735bb',panelX,panelY,0xf0,0x60,0);
    host.call('47d1f1',4,0x1f,0);
    host.call(
      '47e09b',panelX+0x10,panelY+0x10,0x20,0x20,
      host.call('47fa40','4ae4c8',0,0,4)
    );

    nativeTextSetRed(host.text,4);
    nativePresentationSetDword34(host.text,0);
    nativeTextSetGreen(host.text,0x1f);

    const textX=(panelX>>>0)>>>3;
    const itemName=nulTerminatedBytes(item as NativeIndexedRecord);
    host.drawText(itemName,textX+9,panelY+0x0c,0x1f);
    host.drawText(
      itemName,textX+0x0b+nativeStringLength(itemName),
      panelY+0x0c,0x1f
    );

    nativeTextSetGreen(host.text,0x3a);
    const unitName=nativeFormatUnitName(unit);
    host.drawText(unitName,textX+9,panelY+0x24,0x3a);
    host.drawText(
      unitName,textX+0x0a+nativeStringLength(unitName),
      panelY+0x24,0x1f
    );

    let label:Uint8Array|undefined;
    if(slot===1)label=DEFENSE_LABEL;
    else{
      const category=nativeEquipmentClassAttribute(
        host.equipmentRecords,itemId
      );
      if(category===0)label=ATTACK_LABEL;
      else if(category===2)label=SPIRIT_LABEL;
    }
    if(label){
      const copied=nativeCopyColumnLabel(new Uint8Array(16),label);
      host.drawText(
        copied.subarray(0,nativeStringLength(copied)),
        textX+6,panelY+0x44,0x1f
      );
    }

    const attribute=buildItemAttribute(itemId,item as NativeIndexedRecord);
    host.drawNumber(
      nativeEquipmentAttribute(attribute,(itemLevel&0xff)-1),
      textX+0x0e,panelY+0x44,0x1f
    );
    nativeTextSetGreen(host.text,0x2a);
    host.drawNumber(
      nativeEquipmentAttribute(attribute,itemLevel),
      textX+0x15,panelY+0x44,0x2a
    );

    host.call('41e5f6');
    host.call('403340','4b1b18',10);
    host.call('42c4e0');
    host.call('42c646',0x28);
    host.call('473623','4b6930');
    host.call('4032d0',archive);
  }
);
