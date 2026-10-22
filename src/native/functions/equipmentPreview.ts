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
  ,nativeTripleByte30
} from './miscNativeFunctions';
import {
  nativeSynchronizeDialogInteger,nativeSynchronizeDialogText,
  type NativeDialogIntegerHost,type NativeDialogTextHost
} from './mfcWindowState';
import {nativeActorByte2c,nativeWindowByte13} from './recordFields';
import {
  nativeSetRecordDwords00_04_08,
  type NativeLeafRecord
} from './recordLeaves';
import {
  nativeFormatSignedDecimal,type NativeFormatArgument
} from './textFormat';
import {
  nativeEquipmentAdditionalEffectText,nativeEquipmentEffectText,
  nativeUnitInfoBaseMove
} from './unitInfo';
import {
  nativeSetImageIndex,type NativeImageControlHost
} from './imageControl';
import {nativeIdentity45f710} from './miscNativeFunctions';
import {
  nativeSetFormattedDialogText
} from './menuDialog';
import {
  nativeChildClientRect,type NativeChildRectHost,
  type NativeRectValue
} from './toolbarControl';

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

export interface NativeEquipmentSlotSelectionHost
  extends NativeEquipmentPreviewHost {
  redrawWindow(window:unknown,flags:number):void;
}

const equipmentSelectionControls=[0x56f,0x572,0x575] as const;

/** Original 0x46BE3B equipment-slot selection redraw and preview reset. */
export const nativeSelectEquipmentPreviewSlot=defineNativeFunction(
  {
    address:'0x0046BE3B',name:'FUN_0046be3b',
    evidence:'docs/native-main/pseudocode/0046be3b.c'
  },
  (
    state:NativeEquipmentPreviewState,slot:number,
    host:NativeEquipmentSlotSelectionHost
  ):void=>{
    const current=slot&0xff;
    if(current===state.selectedSlot)return;
    if(state.selectedSlot<3){
      host.redrawWindow(host.dialogItem(
        state.dialog,equipmentSelectionControls[state.selectedSlot]!
      ),5);
    }
    state.selectedSlot=current;
    if(current<3){
      host.redrawWindow(host.dialogItem(
        state.dialog,equipmentSelectionControls[current]!
      ),5);
    }
    nativeRefreshEquipmentPreview(
      state,{bytes:Uint8Array.of(0xff,0,0,1,0,0,0,0)},host
    );
  }
);

export interface NativeEquipmentSlotState {
  bytes:Uint8Array;
  character:NativeLeafRecord;
  items:readonly NativeItemAttribute[];
  tables:NativeEquipmentTables;
  dialog:unknown;
}

export interface NativeEquipmentSlotHost {
  dialogItem(dialog:unknown,controlId:number):unknown;
  textAt(address:number):string;
  bytesAt(address:number):Uint8Array;
  formatText(
    formatAddress:number,args:readonly NativeFormatArgument[]
  ):Uint8Array;
  setWindowText(window:unknown,text:string):boolean;
  setWindowTextBytes(window:unknown,text:Uint8Array):boolean;
  showWindow(window:unknown,command:number):void;
  invalidateWindow(
    window:unknown,rect:NativeRectValue,erase:boolean
  ):void;
  iconSize(imageList:number):{
    width:number;height:number;success:boolean;
  };
  setWindowPosition(
    window:number,x:number,y:number,
    width:number,height:number,flags:number
  ):void;
  isWindowVisible(window:number):boolean;
  invalidateControl(window:number,erase:boolean):void;
  updateWindow(window:unknown):void;
  parent(window:number):number;
  clientToScreen(window:number,point:{x:number;y:number}):boolean;
  screenToClient(window:number,point:{x:number;y:number}):boolean;
  clientRect(window:number):NativeRectValue|undefined;
}

const equipmentLabelControls=[0x58a,0x58c] as const;
const equipmentMainControls=[0x570,0x573,0x588,0x589,0x58e,0x58f] as const;
const equipmentEffectControls=[0x58b,0x58d,0x56f,0x572,0x575] as const;
const equipmentFooterControls=[0x579,0x578,0x57a] as const;
const equipmentLabelFormats=[0x486cd0,0x486ce0,0x486cf0] as const;

/**
 * Original 0x46942A equipment-slot page refresh. Empty and equipped slots
 * follow distinct text, progress, image-index and redraw branches; image
 * controls remain the native +0x90/+0x14 records and progress remains the
 * native +0x30/+0x20 records.
 */
export const nativeRefreshEquipmentSlotPage=defineNativeFunction(
  {
    address:'0x0046942A',name:'FUN_0046942a',
    evidence:'docs/native-main/pseudocode/0046942a.c'
  },
  (
    state:NativeEquipmentSlotState,slot:number,host:NativeEquipmentSlotHost
  ):void=>{
    const index=slot&0xff;
    if(index>2||state.bytes.length<0xcc){
      throw new RangeError('Native equipment-slot state is truncated');
    }
    const itemId=nativeTripleByte2e(state.character,index);
    let showCommand=0;
    if(index<2){
      if(itemId===0xff){
        host.setWindowText(
          host.dialogItem(state.dialog,equipmentLabelControls[index]!),
          host.textAt(0x4b6914)
        );
        host.setWindowText(
          host.dialogItem(state.dialog,equipmentMainControls[index]!),
          host.textAt(0x4b6918)
        );
        host.setWindowText(
          host.dialogItem(state.dialog,equipmentEffectControls[index]!),
          host.textAt(0x4b691c)
        );
        host.setWindowText(
          host.dialogItem(state.dialog,equipmentMainControls[index+2]!),
          host.textAt(0x4b6920)
        );
      }else{
        const level=nativeTripleByte2f(state.character,index);
        const experience=nativeTripleByte30(state.character,index);
        host.setWindowText(
          host.dialogItem(state.dialog,equipmentLabelControls[index]!),
          'Lv'
        );
        nativeSetFormattedDialogText(
          host.dialogItem(state.dialog,equipmentMainControls[index]!),
          0x48e740,[level],{
            formatText:host.formatText,
            setWindowText:host.setWindowTextBytes
          }
        );
        host.setWindowText(
          host.dialogItem(state.dialog,equipmentEffectControls[index]!),
          'Exp'
        );
        nativeSetRecordDwords00_04_08({
          bytes:state.bytes.subarray(
            0x30+index*0x20,0x30+(index+1)*0x20
          )
        },experience,100,0);
        const region=host.dialogItem(
          state.dialog,equipmentMainControls[index+4]!
        );
        const childRect=nativeChildClientRect(
          region as number,host as NativeChildRectHost
        );
        host.invalidateWindow(state.dialog,childRect.rect,false);
        host.updateWindow(state.dialog);
        showCommand=5;
        const item=state.items.find(candidate=>candidate.id===itemId);
        host.setWindowText(
          host.dialogItem(state.dialog,equipmentMainControls[index+2]!),
          nativeEquipmentAdditionalEffectText(itemId,item)
        );
      }
      host.showWindow(
        host.dialogItem(
          state.dialog,equipmentMainControls[index+4]!
        ),showCommand
      );
    }
    const imageControl={
      bytes:state.bytes.subarray(
        0x90+index*0x14,0x90+(index+1)*0x14
      )
    };
    const imageHost:NativeImageControlHost={
      iconSize:host.iconSize,
      setWindowPosition:host.setWindowPosition,
      isWindowVisible:host.isWindowVisible,
      invalidateRect:host.invalidateControl,
      updateWindow:host.updateWindow
    };
    if(itemId===0xff){
      nativeSetImageIndex(imageControl,0x68,imageHost);
      nativeSetFormattedDialogText(
        host.dialogItem(
          state.dialog,equipmentEffectControls[index+2]!
        ),
        0x486cfc,[],{
          formatText:host.formatText,
          setWindowText:host.setWindowTextBytes
        }
      );
      host.setWindowText(
        host.dialogItem(
          state.dialog,equipmentFooterControls[index]!
        ),
        host.textAt(0x4b6924)
      );
      return;
    }
    const itemRecord=state.tables.itemRecord(itemId);
    const iconIndex=nativeWindowByte13(itemRecord);
    nativeSetImageIndex(imageControl,iconIndex,imageHost);
    const itemPointer=nativeIdentity45f710(
      0x004a1140+itemId*0x19
    );
    nativeSetFormattedDialogText(
      host.dialogItem(
        state.dialog,equipmentEffectControls[index+2]!
      ),
      equipmentLabelFormats[index]!,[host.bytesAt(itemPointer)],{
        formatText:host.formatText,
        setWindowText:host.setWindowTextBytes
      }
    );
    const level=nativeTripleByte2f(state.character,index);
    host.setWindowText(
      host.dialogItem(
        state.dialog,equipmentFooterControls[index]!
      ),
      nativeEquipmentEffectText(itemId,level,state.items)
    );
  }
);
