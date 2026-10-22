import {defineNativeFunction} from '../registry';
import {
  nativeEquipmentAttribute0Value,nativeEquipmentAttribute1Value,
  nativeEquipmentAttribute2Value,nativeEquipmentAttribute3Value,
  nativeEquipmentAttribute4Value,nativeEquipmentAttributeTotal,
  nativeEquipmentDisplayValue,
  type NativeEquipmentClassRecord,NativeItemAttribute,
  type NativeAttributeSlot
} from './attributes';
import {
  nativeEquipmentSlotEligibility,type NativeEquipmentTables
} from './equipment';
import {
  nativeCharacterMaxHp,nativeCharacterMaxMp
} from './growth';
import {
  nativeItemSlotClass,nativeTripleByte2e,nativeTripleByte2f
} from './miscNativeFunctions';
import {
  nativeSynchronizeDialogInteger,nativeSynchronizeDialogText,
  type NativeDialogIntegerHost,type NativeDialogTextHost
} from './mfcWindowState';
import {nativeActorByte2c} from './recordFields';
import type {NativeLeafRecord} from './recordLeaves';
import {nativeFormatSignedDecimal} from './textFormat';
import {nativeUnitInfoBaseMove} from './unitInfo';

export interface NativeEquipmentPreviewState {
  character:NativeLeafRecord;
  items:readonly NativeItemAttribute[];
  classes:readonly NativeEquipmentClassRecord[];
  tables:NativeEquipmentTables;
  classMove:number;
  selectedSlot:number;
  dialog:unknown;
}

export interface NativeEquipmentPreviewCandidate {
  bytes:Uint8Array;
}

export interface NativeEquipmentPreviewHost
  extends NativeDialogIntegerHost,NativeDialogTextHost {
  dialogItem(dialog:unknown,controlId:number):unknown;
}

function itemAttribute(
  state:NativeEquipmentPreviewState,itemId:number
):NativeItemAttribute {
  if(itemId===0xff){
    return {
      id:0xff,categoryByte:0,baseValue:0,growthValue:0,
      equipmentEffectCategory:0,secondaryValue:0
    };
  }
  const definition=state.tables.itemRecord(itemId).bytes;
  if(definition.length<0x18){
    throw new RangeError('Native item definition is truncated');
  }
  return {
    id:itemId&0xff,
    categoryByte:definition[0x11]!,
    baseValue:definition[0x15]!,
    growthValue:definition[0x17]!,
    equipmentEffectCategory:definition[0x14]!,
    secondaryValue:definition[0x16]!
  };
}

function attributeSlots(
  character:NativeLeafRecord
):NativeAttributeSlot[] {
  return Array.from({length:3},(_,slot)=>({
    slot,
    itemId:character.bytes[0x2e+slot*3]??0xff,
    byte1:character.bytes[0x2f+slot*3]??0
  }));
}

function readCharacterByte(
  character:NativeLeafRecord,offset:number
):number {
  const value=character.bytes[offset];
  if(value===undefined){
    throw new RangeError(
      `Native character byte +0x${offset.toString(16)} is missing`
    );
  }
  return value;
}

const previewIntegerControls=[
  [0x49b,0],[0x49d,2],[0x49c,1],[0x487,3],[0x49e,4]
] as const;

const previewTextControls=[
  [0x3f8,5],[0x3f9,6],[0x49a,0],[0x498,2],
  [0x499,1],[0x3fb,3],[0x3f7,4],[0x3fa,7]
] as const;

/**
 * Original 0x468EBE equipment-preview statistic refresh. The candidate item
 * is validated through 0x407907, compared against the equipped item in its
 * native slot class, and then applied to class, HP, MP, seven attributes and
 * movement in the original control order.
 */
export const nativeRefreshEquipmentPreview=defineNativeFunction(
  {
    address:'0x00468EBE',name:'FUN_00468ebe',
    evidence:'docs/native-main/pseudocode/00468ebe.c'
  },
  (
    state:NativeEquipmentPreviewState,
    candidate:NativeEquipmentPreviewCandidate,
    host:NativeEquipmentPreviewHost
  ):1=>{
    if(candidate.bytes.length<3){
      throw new RangeError('Native equipment-preview candidate is truncated');
    }
    let candidateId=candidate.bytes[0]!;
    const candidateLevel=candidate.bytes[2]!;
    let equippedId:number;
    let equippedLevel:number;
    if(candidateId===0xff){
      if(state.selectedSlot<3){
        equippedId=nativeTripleByte2e(
          state.character,state.selectedSlot
        );
        equippedLevel=nativeTripleByte2f(
          state.character,state.selectedSlot
        );
      }else{
        equippedId=0xff;
        equippedLevel=0;
      }
    }else{
      const eligibility=nativeEquipmentSlotEligibility(
        state.character,candidateId,state.tables.itemRecord(candidateId),
        state.tables
      );
      if(eligibility===0){
        candidateId=0xff;
        equippedId=0xff;
        equippedLevel=0;
      }else{
        const itemClass=nativeItemSlotClass(
          state.tables.itemRecord(candidateId)
        );
        equippedId=nativeTripleByte2e(state.character,itemClass);
        equippedLevel=nativeTripleByte2f(state.character,itemClass);
      }
    }
    const candidateAttribute=itemAttribute(state,candidateId);
    const equippedAttribute=itemAttribute(state,equippedId);
    const delta=(attribute:number):number=>
      nativeEquipmentDisplayValue(
        candidateAttribute,candidateLevel,attribute,state.classes
      )-nativeEquipmentDisplayValue(
        equippedAttribute,equippedLevel,attribute,state.classes
      );
    const delta5=delta(5);
    const delta6=delta(6);
    const delta0=delta(0);
    const delta2=delta(2);
    const delta1=delta(1);
    const delta3=delta(3);
    const delta4=delta(4);
    const delta7=delta(7);
    const slots=attributeSlots(state.character);
    const attributes=[
      nativeEquipmentAttribute0Value(
        state.character,slots,state.items
      ),
      nativeEquipmentAttribute1Value(
        state.character,slots,state.items
      ),
      nativeEquipmentAttribute2Value(
        state.character,slots,state.items
      ),
      nativeEquipmentAttribute3Value(
        state.character,slots,state.items
      ),
      nativeEquipmentAttribute4Value(
        state.character,slots,state.items
      )
    ];
    nativeSynchronizeDialogInteger(
      state.dialog,0x471,nativeActorByte2c(state.character),false,host
    );
    nativeSynchronizeDialogInteger(
      state.dialog,0x495,
      nativeCharacterMaxHp(
        readCharacterByte(state.character,0x1c),
        nativeEquipmentAttributeTotal(slots,state.items,5)
      )+delta5,
      false,host
    );
    nativeSynchronizeDialogInteger(
      state.dialog,0x496,
      nativeCharacterMaxMp(
        readCharacterByte(state.character,0x20),
        nativeEquipmentAttributeTotal(slots,state.items,6)
      )+delta6,
      false,host
    );
    for(const [controlId,attribute] of previewIntegerControls){
      nativeSynchronizeDialogInteger(
        state.dialog,controlId,
        attributes[attribute]??0,
        false,host
      );
    }
    nativeSynchronizeDialogInteger(
      state.dialog,0x49f,
      nativeUnitInfoBaseMove(
        state.character,state.items,state.classMove
      )+delta7,
      false,host
    );
    const byAttribute=new Map<number,number>([
      [5,delta5],[6,delta6],[0,delta0],[2,delta2],
      [1,delta1],[3,delta3],[4,delta4],[7,delta7]
    ]);
    for(const [controlId,attribute] of previewTextControls){
      const control=host.dialogItem(state.dialog,controlId);
      nativeSynchronizeDialogText(
        control,nativeFormatSignedDecimal(byAttribute.get(attribute)!),host
      );
    }
    return 1;
  }
);

const resetCandidate={bytes:Uint8Array.of(0xff,0,0,1,0,0,0,0)};

/** Original 0x4698AF preview reset through 0x468EBE. */
export const nativeResetEquipmentPreview=defineNativeFunction(
  {
    address:'0x004698AF',name:'FUN_004698af',
    evidence:'docs/native-main/pseudocode/004698af.c'
  },
  (
    state:NativeEquipmentPreviewState,
    host:NativeEquipmentPreviewHost
  ):void=>{
    nativeRefreshEquipmentPreview(state,resetCandidate,host);
  }
);
