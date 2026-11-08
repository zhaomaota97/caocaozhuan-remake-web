import classNames from '../../../data/mappings/native-class-names.json';
import {defineNativeFunction} from '../registry';
import {
  nativeRedrawUnitInfoValues,type NativeUnitInfoRedrawHost
} from './unitInfoInteraction';
import {nativeCharacterByte11,type NativeRecord} from './recordFields';
import {nativeFormatUnitName} from './recordLeaves';
import {nativePortraitIndex} from './portraits';
import {nativeCrtSprintf} from './crtMemory';
import {
  nativeActorSlotForUnit,type NativeBattleActorIdentity
} from '../script/additionalHandlers';
import {
  nativeEquipmentAttribute,nativeEquipmentAttributeTotal,
  nativeEquipmentClassAttribute,type NativeItemAttribute
} from './attributes';
import {
  nativeActorIndexedByte02,nativeActorIndexedByte09,nativeItemDualFlag,
  nativeItemTypeLessTwo,
  nativeItemEffectCategory,nativeReadFirstByte,nativeTripleByte2e,
  nativeTripleByte2f,nativeTripleByte30
} from './miscNativeFunctions';
import {
  nativeUnitFlagMask,nativeUnitStateMask
} from './accessors';
import {
  nativeMenuByte18,nativeMenuByte19,nativeMenuByte1a,nativeMenuByte1b,
  nativeMenuByte1c,nativeEffectByte1d
} from './recordFields';
import {
  nativePaletteSelector41de30,nativePaletteSelector41de70,
  nativePaletteSelector41deb0,nativePaletteSelector41def0,
  nativePaletteSelector41df30
} from './paletteFade';

const classLabels=new Map<number,string>(
  classNames.rows.map(row=>[
    row.classId,
    new TextDecoder('gbk').decode(Uint8Array.from(
      row.rawHex.match(/../g)?.map(value=>Number.parseInt(value,16))??[]
    ))
  ])
);

export const NATIVE_UNIT_INFO_TAB_LABELS=[
  '\u80fd\u529b',
  '\u88c5\u5907',
  '\u7b56\u7565',
  '\u6b66\u5c06\u5217\u4f20',
  '\u90e8\u961f\u7279\u6027'
] as const;

/** Child dialog resources installed by original 0x478F7B. */
export const NATIVE_UNIT_INFO_PAGE_RESOURCES=[178,179,200,205,284] as const;

export interface NativeUnitInfoPortraitHost {
  dialogItem(dialog:unknown,controlId:number):unknown;
  setParent(window:unknown,parent:unknown):void;
  clientRectInParent(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  setWindowPosition(
    window:unknown,x:number,y:number,
    width:number,height:number,flags:number
  ):void;
  moveWindow(
    window:unknown,x:number,y:number,width:number,height:number,
    repaint:boolean
  ):void;
  showWindow(window:unknown,command:number):void;
}

/**
 * Original 0x460863 unit-info portrait placement. The portrait window is
 * parented to control 0x434, the control is centered around the portrait with
 * a two-pixel margin, the portrait is moved to (0,0), and ShowWindow(5) runs.
 */
export const nativePositionUnitInfoPortrait=defineNativeFunction(
  {
    address:'0x00460863',name:'FUN_00460863',
    evidence:'docs/native-main/pseudocode/00460863.c'
  },
  (
    input:{
      dialog:unknown;
      portraitWindow:unknown;
      portraitWidth:number;
      portraitHeight:number;
    },
    host:NativeUnitInfoPortraitHost
  ):void=>{
    let target=host.dialogItem(input.dialog,0x434);
    host.setParent(input.portraitWindow,target);
    target=host.dialogItem(input.dialog,0x434);
    const rect=host.clientRectInParent(target);
    const windowWidth=(input.portraitWidth+2)|0;
    const windowHeight=(input.portraitHeight+2)|0;
    const x=Math.trunc((
      rect.left-2+rect.right-input.portraitWidth
    )/2);
    const y=Math.trunc((
      rect.top-2+rect.bottom-input.portraitHeight
    )/2);
    host.setWindowPosition(
      target,x,y,windowWidth,windowHeight,0xc
    );
    host.moveWindow(
      input.portraitWindow,0,0,
      input.portraitWidth,input.portraitHeight,false
    );
    host.showWindow(input.portraitWindow,5);
  }
);

export const NATIVE_EQUIPMENT_EFFECT_LABELS=[
  '\u6bcf\u56de\u5408\u6062\u590dHP',
  '\u6bcf\u56de\u5408\u6062\u590dMP',
  '\u6bcf\u56de\u5408\u6062\u590d\u72b6\u6001',
  '\u6bcf\u56de\u5408\u83b7\u5f97Exp',
  '\u6bcf\u56de\u5408\u83b7\u5f97\u6b66\u5668Exp',
  '\u6bcf\u56de\u5408\u83b7\u5f97\u62a4\u5177Exp',
  '\u8f85\u52a9\u653b\u51fb\u529b',
  '\u8f85\u52a9\u7cbe\u795e\u529b',
  '\u8f85\u52a9\u9632\u5fa1\u529b',
  '\u8f85\u52a9\u7206\u53d1\u529b',
  '\u8f85\u52a9\u58eb\u6c14',
  '\u8f85\u52a9HP',
  '\u8f85\u52a9MP',
  '\u8f85\u52a9\u83b7\u5f97Exp',
  '\u8f85\u52a9\u79fb\u52a8\u529b',
  '\u7a81\u51fb\u79fb\u52a8',
  '\u6076\u8def\u79fb\u52a8',
  '\u6df7\u4e71\u653b\u51fb',
  '\u4e2d\u6bd2\u653b\u51fb',
  '\u9ebb\u75f9\u653b\u51fb',
  '\u5c01\u6740\u7b56\u7565',
  '\u8f85\u52a9\u653b\u51fb\u547d\u4e2d',
  '\u9047\u53cd\u51fb\u540e\u53cd\u51fb',
  '\u81f4\u547d\u4e00\u51fb\u653b\u51fb',
  '\u8fdc\u8ddd\u653b\u51fb',
  '\u7a7f\u900f\u653b\u51fb',
  '\u65e0\u53cd\u51fb\u653b\u51fb',
  '\u9a91\u9a6c\u653b\u51fb',
  '\u5f15\u5bfc\u653b\u51fb',
  '\u8f85\u52a9\u706b\u7c7b\u7b56\u7565',
  '\u8f85\u52a9\u98ce\u7c7b\u7b56\u7565',
  '\u8282\u7ea6MP',
  '\u53ef\u4ee5\u7981\u5492',
  '\u7b56\u7565\u6a21\u4eff',
  '\u8f85\u52a9\u7b56\u7565\u547d\u4e2d',
  '\u8f85\u52a9\u653b\u51fb\u9632\u5fa1',
  '\u8f85\u52a9\u7b56\u7565\u9632\u5fa1',
  '\u8f85\u52a9\u5168\u9632\u5fa1',
  '\u9632\u5fa1\u8fdc\u8ddd\u653b\u51fb',
  '\u9632\u5fa1\u81f4\u547d\u4e00\u51fb',
  '\u9632\u5fa1\u4e24\u6b21\u653b\u51fb',
  '\u51cf\u8f7b\u7b56\u7565\u635f\u4f24',
  'MP\u8f85\u52a9\u9632\u5fa1',
  '\u51cf\u8f7b\u8fdc\u8ddd\u635f\u4f24',
  '\u81ea\u52a8\u4f7f\u7528\u8c46',
  '\u6062\u590dHP',
  '\u6062\u590dMP',
  '\u6cbb\u7597\u6df7\u4e71',
  '\u6cbb\u7597\u4e2d\u6bd2',
  '\u6cbb\u7597\u9ebb\u75f9',
  '\u6cbb\u7597\u7981\u5492',
  '\u6062\u590d\u72b6\u6001',
  '\u6b66\u529b\u4e0a\u5347',
  '\u667a\u529b\u4e0a\u5347',
  '\u7edf\u7387\u529b\u4e0a\u5347',
  '\u654f\u6377\u4e0a\u5347',
  '\u8fd0\u6c14\u4e0a\u5347',
  '\u7b49\u7ea7\u4e0a\u5347',
  '\u5175\u79cd\u4e0a\u5347'
] as const;

/** Native 0x48BC50 effect-category string table lookup. */
export function nativeEquipmentEffectLabel(labelIndex:number):string {
  const label=NATIVE_EQUIPMENT_EFFECT_LABELS[labelIndex&255];
  if(label===undefined){
    throw new RangeError(
      `Native equipment effect label 0x${(labelIndex&255).toString(16)} is unavailable`
    );
  }
  return label;
}

const NATIVE_EQUIPMENT_PRIMARY_LABELS=[
  '\u653b\u51fb\u529b','\u9632\u5fa1\u529b','\u7cbe\u795e\u529b'
] as const;

const NATIVE_CLASS_EQUIPMENT_LABELS=[
  '\u5251','\u67aa','\u5f13','\u68cd','\u70ae\u8f66',
  '\u6247','\u5b9d\u5251','\u94e0\u7532','\u8863\u670d',
  '\u8f85\u52a9','\u9053\u5177'
] as const;

const NATIVE_CLASS_ATTRIBUTE_LABELS=[
  '\u5730\u4e0b','C','B','A','S','\u541b\u4e3b','\u6b65\u5175',
  '\u5f13\u5175','\u9a91\u5175','\u5f13\u9a91\u5175','\u70ae\u8f66',
  '\u6b66\u672f\u5bb6','\u8d3c\u5175','\u7b56\u58eb','\u98ce\u6c34\u58eb',
  '\u9053\u58eb'
] as const;

function equipmentItemRecord(item:NativeItemAttribute):{bytes:Uint8Array}{
  const bytes=new Uint8Array(0x19);
  bytes[0x11]=item.categoryByte&255;
  bytes[0x14]=item.equipmentEffectCategory&255;
  bytes[0x15]=item.baseValue&255;
  bytes[0x16]=item.secondaryValue&255;
  bytes[0x17]=item.growthValue&255;
  return {bytes};
}

const NATIVE_EFFECT_ZERO_CATEGORIES=new Set([
  0,1,2,3,4,5,0x0d,0x0f,0x10,0x11,0x12,0x13,0x14,
  0x16,0x17,0x18,0x19,0x1a,0x1b,0x1c,0x1d,0x1e,0x1f,0x20,0x21,
  0x26,0x27,0x28,0x2a,0x2c,0x2f,0x30,0x31,0x32,0x33,0x39,0x3a
]);
const NATIVE_EFFECT_COMPACT_CATEGORIES=new Set([
  6,7,8,9,10,0x0b,0x0c,0x0e,0x2d,0x2e,0x34,0x35,0x36,0x37,0x38
]);
const NATIVE_EFFECT_POSITIVE_PERCENT_CATEGORIES=new Set([
  0x15,0x22,0x23,0x24,0x25
]);
const NATIVE_EFFECT_NEGATIVE_PERCENT_CATEGORIES=new Set([0x29,0x2b]);

export interface NativeEquipmentEffectValue {
  value:number;
  text:string;
}

/**
 * Original 0x4621BB effect-value and local-text formatter. The original
 * switch has no local-string write for synthetic category indexes above 0x3A;
 * those inputs are rejected instead of returning uninitialized stack bytes.
 */
export const nativeEquipmentEffectValueText=defineNativeFunction(
  {
    address:'0x004621BB',
    name:'FUN_004621bb',
    evidence:'docs/native-main/pseudocode/004621bb.c'
  },
  (item:NativeItemAttribute):NativeEquipmentEffectValue=>{
    const record=equipmentItemRecord(item);
    const value=nativeItemDualFlag(record)
      ?record.bytes[0x16]!
      :record.bytes[0x15]!;
    const category=(nativeItemEffectCategory(record)&255);
    if(NATIVE_EFFECT_ZERO_CATEGORIES.has(category)){
      return {value:0,text:'--'};
    }
    if(NATIVE_EFFECT_COMPACT_CATEGORIES.has(category)){
      if(value===0xff)return {value,text:'ALL'};
      if(value===0)return {value,text:'--'};
      return {value,text:value>0?`+${value}`:String(value)};
    }
    if(NATIVE_EFFECT_POSITIVE_PERCENT_CATEGORIES.has(category)){
      return {value,text:`+${value}%`};
    }
    if(NATIVE_EFFECT_NEGATIVE_PERCENT_CATEGORIES.has(category)){
      return {value,text:`-${value}%`};
    }
    throw new RangeError(
      `Native equipment effect category 0x${category.toString(16)} has no local-text branch`
    );
  }
);

/**
 * Original 0x461EF3 secondary-effect presentation. The 0x4B68FC fallback
 * buffer is zero-initialized in Ekd5.exe, so no-item and non-effect equipment
 * produce an empty string.
 */
export const nativeEquipmentSecondaryEffectText=defineNativeFunction(
  {
    address:'0x00461EF3',
    name:'FUN_00461ef3',
    evidence:'docs/native-main/pseudocode/00461ef3.c'
  },
  (itemIndex:number,item?:NativeItemAttribute):string=>{
    const index=itemIndex&255;
    if(index===0xff)return '';
    if(!item)throw new RangeError(`Missing native item ${index}`);
    const record=equipmentItemRecord(item);
    if(!nativeItemDualFlag(record)&&nativeCharacterByte11(record)<0x12)return '';
    const result=nativeEquipmentEffectValueText(item);
    const labelIndex=nativeItemEffectCategory(record)&255;
    const label=nativeEquipmentEffectLabel(labelIndex);
    if(result.value===0)return label;
    if(result.value===0xff)return `${label} (${result.text})`;
    return `${label} ${result.text}`;
  }
);

/**
 * Original 0x462005 equipment effect presentation used by the unit-info
 * dialog. Primary weapon, armor and spirit attributes use the native
 * equipment contribution recurrence; other items use 0x461EF3.
 */
export const nativeEquipmentEffectText=defineNativeFunction(
  {
    address:'0x00462005',
    name:'FUN_00462005',
    evidence:'docs/native-main/pseudocode/00462005.c'
  },
  (itemIndex:number,storedLevel:number,items:readonly NativeItemAttribute[]):string=>{
    const index=itemIndex&255;
    if(index===0xff)return '';
    const item=items.find(candidate=>candidate.id===index);
    if(!item)throw new RangeError(`Missing native item ${index}`);
    const group=nativeEquipmentClassAttribute(
      items.map(equipmentItemRecord),index
    )&0xff;
    if(group>=0&&group<=2){
      return `${NATIVE_EQUIPMENT_PRIMARY_LABELS[group]} +${
        nativeEquipmentAttribute(item,storedLevel)
      }`;
    }
    return nativeEquipmentSecondaryEffectText(index,item);
  }
);

/**
 * Original 0x4620FF compact equipment-value text. Empty item indexes use the
 * native `--`; non-slot attributes use 0x4621BB, while slot attributes use the
 * level-adjusted 0x40C674 value formatted as `+%d`.
 */
export const nativeEquipmentCompactValueText=defineNativeFunction(
  {
    address:'0x004620FF',name:'FUN_004620ff',
    evidence:'docs/native-main/pseudocode/004620ff.c'
  },
  (
    itemIndex:number,storedLevel:number,
    items:readonly NativeItemAttribute[]
  ):string=>{
    const index=itemIndex&255;
    if(index===0xff)return '--';
    const item=items.find(candidate=>candidate.id===index);
    if(!item)throw new RangeError(`Missing native item ${index}`);
    if(!nativeItemTypeLessTwo(equipmentItemRecord(item))){
      return nativeEquipmentEffectValueText(item).text;
    }
    return `+${nativeEquipmentAttribute(item,storedLevel)}`;
  }
);

/** Original 0x462174 additional-effect formatter for dual equipment items. */
export const nativeEquipmentAdditionalEffectText=defineNativeFunction(
  {
    address:'0x00462174',
    name:'FUN_00462174',
    evidence:'docs/native-main/pseudocode/00462174.c'
  },
  (itemIndex:number,item?:NativeItemAttribute):string=>{
    const index=itemIndex&255;
    if(index===0xff)return '';
    if(!item)throw new RangeError(`Missing native item ${index}`);
    if(!nativeItemDualFlag(equipmentItemRecord(item)))return '';
    return nativeEquipmentSecondaryEffectText(index,item);
  }
);

export interface NativeUnitInfoEquipmentEntry {
  slot:number;
  itemId:number;
  title:string;
  level?:number;
  experience?:number;
  effectText:string;
  iconIndex:number;
}

/**
 * Original 0x476EAB equipment child-dialog control values. Image-list
 * creation and GDI drawing remain host sinks; this port preserves slot reads,
 * empty labels, level/experience presentation and effect formatting.
 */
export const nativeUnitInfoEquipmentPage=defineNativeFunction(
  {
    address:'0x00476EAB',
    name:'FUN_00476eab',
    evidence:
      'docs/native-main/pseudocode/00476eab.c; dialog text, ImageList and ' +
      'redraw sinks are supplied by the host'
  },
  (
    character:NativeRecord,
    items:readonly NativeItemAttribute[],
    itemName:(itemIndex:number)=>string
  ):NativeUnitInfoEquipmentEntry[]=>{
    const labels=['\u6b66\u5668','\u62a4\u5177','\u8f85\u52a9'] as const;
    return Array.from({length:3},(_,slot)=>{
      const itemId=nativeTripleByte2e(character,slot);
      const level=nativeTripleByte2f(character,slot);
      const experience=nativeTripleByte30(character,slot);
      if(itemId===0xff){
        return {
          slot,itemId,title:`${labels[slot]}\u2236 \u65e0`,
          effectText:'',iconIndex:0x68
        };
      }
      const item=items.find(candidate=>candidate.id===itemId);
      if(!item)throw new RangeError(`Missing native item ${itemId}`);
      return {
        slot,itemId,title:`${labels[slot]}\u2236 ${itemName(itemId)}`,
        level,experience,
        effectText:nativeEquipmentEffectText(itemId,level,items),
        iconIndex:itemId
      };
    });
  }
);

/** Original 0x40727B base movement plus equipment movement contribution. */
export const nativeUnitInfoBaseMove=defineNativeFunction(
  {
    address:'0x0040727B',
    name:'FUN_0040727b',
    evidence:'docs/native-main/pseudocode/0040727b.c'
  },
  (
    character:NativeRecord,
    items:readonly NativeItemAttribute[],
    classMove:number
  ):number=>{
    const slots=Array.from({length:3},(_,slot)=>({
      slot,itemId:character.bytes[0x2e+slot*3]??0xff,
      byte1:character.bytes[0x2f+slot*3]??0
    }));
    return Math.min(
      255,(classMove&255)+nativeEquipmentAttributeTotal(slots,items,7)
    );
  }
);

/**
 * Original 0x476987 movement-value control. Status tier four or above adds
 * two movement points and formats the annotated native text. When page zero
 * is active, the native function then redraws controls 0x566 through 0x56A.
 */
export interface NativeUnitInfoMoveTextHost extends NativeUnitInfoRedrawHost {
  dialog:unknown;
  activePage:number;
}

export const nativeUnitInfoMoveText=defineNativeFunction(
  {
    address:'0x00476987',
    name:'FUN_00476987',
    evidence:
      'docs/native-main/pseudocode/00476987.c; conditional 0x476A79 redraw'
  },
  (
    character:NativeRecord,
    actor:NativeRecord|undefined,
    items:readonly NativeItemAttribute[],
    classMove:number,
    redrawHost?:NativeUnitInfoMoveTextHost
  ):string=>{
    const base=nativeUnitInfoBaseMove(character,items,classMove);
    const text=actor&&nativeEffectByte1d(actor)>=4
      ?new TextDecoder('gbk').decode(nativeCrtSprintf(
        new Uint8Array(12),
        new TextEncoder().encode('%u ( +%d )'),
        [Math.min(255,base+2),2]
      )).replace(/\0.*$/s,'')
      :String(base);
    if(redrawHost?.activePage===0){
      nativeRedrawUnitInfoValues(redrawHost.dialog,redrawHost);
    }
    return text;
  }
);

/**
 * Original 0x478A0F actor status text. Each present status and changed stat
 * appends its label plus one space in native order; the completed-action flag
 * then appends another space before its label.
 */
export const nativeUnitInfoStatusText=defineNativeFunction(
  {
    address:'0x00478A0F',
    name:'FUN_00478a0f',
    evidence:'docs/native-main/pseudocode/00478a0f.c'
  },
  (actor:NativeRecord|undefined):string=>{
    if(!actor)return '\u6b63\u5e38';
    let text='';
    const append=(value:string)=>{text+=`${value} `;};
    if(nativeUnitStateMask(actor,8))append('\u6df7\u4e71');
    if(nativeUnitStateMask(actor,2))append('\u9ebb\u75f9');
    if(nativeUnitStateMask(actor,0x10))append('\u4e2d\u6bd2');
    if(nativeUnitStateMask(actor,4))append('\u7981\u5492');
    const modifiers:[number,string][]=[
      [nativeMenuByte18(actor),'\u653b\u51fb\u529b'],
      [nativeMenuByte1a(actor),'\u7cbe\u795e\u529b'],
      [nativeMenuByte19(actor),'\u9632\u5fa1\u529b'],
      [nativeMenuByte1b(actor),'\u7206\u53d1\u529b'],
      [nativeMenuByte1c(actor),'\u58eb\u6c14']
    ];
    for(const [value,label] of modifiers){
      if(value<4){
        if(value<3)append(`${label}\u51cf\u5c11`);
      }else{
        append(`${label}\u589e\u52a0`);
      }
    }
    if(text==='')text='\u6b63\u5e38';
    if(nativeUnitFlagMask(actor,2))text+=' \u884c\u52a8\u5b8c\u6bd5';
    return text;
  }
);

export interface NativeUnitInfoPageState {
  activePage:number;
}

export interface NativeUnitInfoPageHost {
  window(page:number):unknown;
  isVisible(window:unknown):boolean;
  updatePageControls(window:unknown):void;
  showWindow(window:unknown,command:number):void;
}

/**
 * Original 0x4790DA page selection. The previously active page is hidden,
 * its visible controls are refreshed first, then page -1 maps to zero and the
 * active-page index is updated only after the new page is shown.
 */
export const nativeShowUnitInfoPage4790da=defineNativeFunction(
  {
    address:'0x004790DA',
    name:'FUN_004790da',
    evidence:'docs/native-main/pseudocode/004790da.c'
  },
  (
    state:NativeUnitInfoPageState,index:number,
    host:NativeUnitInfoPageHost
  ):void=>{
    if(state.activePage!==-1){
      const previous=host.window(state.activePage);
      if(index!==state.activePage&&host.isVisible(previous)){
        host.updatePageControls(previous);
      }
      host.showWindow(previous,0);
    }
    const page=index===-1?0:index;
    const selected=host.window(page);
    host.showWindow(selected,5);
    state.activePage=page;
  }
);

/** Child-dialog resource mapping installed by 0x478F7B, not 0x4790DA. */
export function nativeUnitInfoPageResource(index:number):number{
  const page=index===-1?0:index;
  const resource=NATIVE_UNIT_INFO_PAGE_RESOURCES[page];
  if(resource===undefined){
    throw new RangeError(`Native unit-information page ${index} is out of range`);
  }
  return resource;
}

export interface NativeUnitInfoMessageHost {
  messageBlock(index:number):Uint8Array|undefined;
}

/** Original 0x40BF56 fixed 200-byte message-block copy plus NUL tail. */
export const nativeCopyMessageBlock=defineNativeFunction(
  {
    address:'0x0040BF56',
    name:'FUN_0040bf56',
    evidence:
      'docs/native-main/pseudocode/0040bf56.c; IMSG file contents are ' +
      'supplied by the host'
  },
  (
    output:Uint8Array,index:number,host:NativeUnitInfoMessageHost
  ):void=>{
    if(output.length<201)throw new RangeError('Native message output needs 201 bytes');
    const block=host.messageBlock(index);
    if(!block)throw new RangeError(`Native message block ${index} is unavailable`);
    output.set(block.subarray(0,200),0);
    output[200]=0;
  }
);

/** Original 0x40BFE8 unit-info biography selection. */
export const nativeUnitInfoBiography=defineNativeFunction(
  {
    address:'0x0040BFE8',
    name:'FUN_0040bfe8',
    evidence:'docs/native-main/pseudocode/0040bfe8.c'
  },
  (
    output:Uint8Array,unitId:number,host:NativeUnitInfoMessageHost
  ):void=>{
    if((unitId&0xff)>=0xae)return;
    nativeCopyMessageBlock(output,(unitId&0xff)+0x1c2,host);
  }
);

/** Original 0x40BFC6 class-description selection. */
export const nativeUnitInfoClassDescription=defineNativeFunction(
  {
    address:'0x0040BFC6',
    name:'FUN_0040bfc6',
    evidence:'docs/native-main/pseudocode/0040bfc6.c'
  },
  (
    output:Uint8Array,classId:number,host:NativeUnitInfoMessageHost
  ):void=>{
    if((classId&0xff)>=0x35)return;
    nativeCopyMessageBlock(output,(classId&0xff)+0x15e,host);
  }
);

export function nativeUnitClassLabel(classId:number):string{
  return classLabels.get(classId&255)??'';
}

export interface NativeUnitInfoClassTraits {
  className:string;
  weaponType:string;
  armorType:string;
  attackRank:string;
  spiritRank:string;
  defenseRank:string;
  agilityRank:string;
  luckRank:string;
  move:number;
}

/**
 * Original 0x477B62 class-traits control values. Native GDI/ImageList work
 * remains in the Canvas; equipment-type and aptitude controls come directly
 * from the 0x1B-byte class-growth record.
 */
export const nativeUnitInfoClassTraits=defineNativeFunction(
  {
    address:'0x00477B62',
    name:'FUN_00477b62',
    evidence:
      'docs/native-main/pseudocode/00477b62.c; dialog text, ImageList and ' +
      'window sinks are supplied by the host'
  },
  (classId:number,record:NativeRecord):NativeUnitInfoClassTraits=>{
    const labelAt=(index:number,fallback:string):string=>
      NATIVE_CLASS_EQUIPMENT_LABELS[index]??fallback;
    let weaponType='--';
    for(let index=0;index<7;index++){
      if(nativeActorIndexedByte09(record,index<<1)!==0){
        weaponType=labelAt(index,'--');
        break;
      }
    }
    let armorType='--';
    for(let index=7;index<9;index++){
      if(nativeActorIndexedByte09(record,index<<1)!==0){
        armorType=labelAt(index,'--');
        break;
      }
    }
    const rank=(index:number):string=>
      NATIVE_CLASS_ATTRIBUTE_LABELS[
        nativeActorIndexedByte02(record,index)&255
      ]??'';
    return {
      className:nativeUnitClassLabel(classId),
      weaponType,armorType,
      attackRank:rank(0),spiritRank:rank(2),defenseRank:rank(1),
      agilityRank:rank(3),luckRank:rank(4),
      move:nativeReadFirstByte(record)
    };
  }
);

function read8(record:NativeRecord,offset:number):number{
  const value=record.bytes[offset];
  if(value===undefined)throw new RangeError('Native unit-info record is truncated');
  return value;
}

function read16(record:NativeRecord,offset:number):number{
  return read8(record,offset)|(read8(record,offset+1)<<8);
}

export interface NativeUnitInfoSnapshot {
  unitId:number;
  name:string;
  className:string;
  level:number;
  experience:number;
  portraitIndex:number;
  baseStats:[number,number,number,number,number];
  actorSlot:number;
  affiliation:number;
}

export function nativeUnitInfoSnapshot(
  character:NativeRecord,common:NativeRecord,
  actors:readonly NativeBattleActorIdentity[],runtimeModeIsThree:boolean
):NativeUnitInfoSnapshot{
  const actorSlot=nativeActorSlotForUnit(
    read16(character,0)&0xfff,actors,runtimeModeIsThree
  );
  const affiliation=actorSlot===0xff?0
    :actors.find(actor=>actor.slot===actorSlot)?.affiliation??0;
  return {
    unitId:read16(character,0)&0xfff,
    name:new TextDecoder('gbk').decode(nativeFormatUnitName(character)),
    className:nativeUnitClassLabel(read8(character,0x2b)),
    level:read8(character,0x2c),
    experience:read8(character,0x2d),
    portraitIndex:nativePortraitIndex(character,common),
    // 0x4783C1 control order: 武力, 智力, 统率, 敏捷, 运气.
    baseStats:[
      nativePaletteSelector41de30(character,1)&0xff,
      nativePaletteSelector41deb0(character,1)&0xff,
      nativePaletteSelector41de70(character,1)&0xff,
      nativePaletteSelector41df30(character,1)&0xff,
      nativePaletteSelector41def0(character,1)&0xff
    ],
    actorSlot,
    affiliation
  };
}
