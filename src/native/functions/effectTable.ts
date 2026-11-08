import effectTable from '../../../data/rules/native-effect-table.json';
import effectRuntime from '../../../data/mappings/effects-runtime.json';
import {defineNativeFunction} from '../registry';
import {nativeBattleByte0f} from './recordFields';

export interface NativeEffectRecord {
  effectId:number;
  runtimeHex:string;
  relation:number;
  targetShape:number;
  effectShape:number;
  cost:number;
}

export interface NativeEffectBytesRecord {
  bytes:Uint8Array;
}

/**
 * Strings referenced by the native strategy-list effect column at table
 * 0x48BD40. The indexed byte is read by original 0x43E320 from definition
 * offset +0x0F.
 */
export const NATIVE_STRATEGY_EFFECT_LABELS=[
  '\u653b\u51fb(\u706b)','\u653b\u51fb(\u6c34)',
  '\u653b\u51fb(\u5730)','\u653b\u51fb(\u98ce)',
  '\u653b\u51fb','\u5438\u6536HP','\u5438\u6536MP',
  '\u80fd\u529b\u4e0b\u964d','\u9632\u5fa1\u4e0b\u964d',
  '\u654f\u6377\u4e0b\u964d','\u58eb\u6c14\u4e0b\u964d',
  '\u80fd\u529b\u4e0a\u5347','\u9632\u5fa1\u4e0a\u5347',
  '\u654f\u6377\u4e0a\u5347','\u58eb\u6c14\u4e0a\u5347',
  '\u6df7\u4e71','\u4e2d\u6bd2','\u9ebb\u75f9','\u7981\u5492',
  '\u6062\u590dHP','\u6062\u590dMP','\u6062\u590d\u72b6\u6001',
  '\u518d\u6b21\u884c\u52a8','\u6c14\u5019\u53d8\u5316',
  '\u8c1c','\u56db\u795e','\u5168\u90e8\u4e0a\u5347',
  '\u79fb\u52a8\u4e0a\u5347'
] as const;

/** Strategy SysListView columns installed by original 0x4654E1. */
export const NATIVE_STRATEGY_COLUMN_LABELS=[
  '\u7b56\u7565\u540d\u3000',
  '\u6548\u679c',
  'MP'
] as const;

/**
 * Resource-200 unit-information strategy ListView is initialized through
 * 0x4658C0 with the two-dword type array [0,2]. It therefore has only the
 * native 0x486B90 name column and 0x486BA0 MP column; the three-column
 * resource-282 battle popup types are not reused here.
 */
export const NATIVE_UNIT_INFO_STRATEGY_COLUMN_TYPES=[0,2] as const;
export const NATIVE_UNIT_INFO_STRATEGY_COLUMN_LABELS=[
  '\u7b56\u7565\u540d','MP'
] as const;

export interface NativeStrategyColumnWidthHost {
  measureText(text:string):number;
}

/**
 * Original 0x465453 strategy-list requested column width. Native column types
 * zero, one and two measure 0x486C28/0x486C38/0x486C44 and add 0x16/0x0C/0x0C
 * pixels respectively.
 */
export const nativeStrategyColumnWidth=defineNativeFunction(
  {
    address:'0x00465453',
    name:'FUN_00465453',
    evidence:'docs/native-main/pseudocode/00465453.c'
  },
  (type:number,host:NativeStrategyColumnWidthHost):number=>{
    if(type===0)return host.measureText(NATIVE_STRATEGY_COLUMN_LABELS[0])+0x16;
    if(type===1)return host.measureText('\u80fd\u529b\u4e0a\u5347')+0x0c;
    if(type===2)return host.measureText('99')+0x0c;
    return 0;
  }
);

export interface NativeStrategyListColumnHost {
  setColumn(index:number,label:string,flags:number):void;
  fitColumnWidths():void;
  selectFirstRow():void;
}

/**
 * Original 0x4654E1 strategy-list column installation. Column types zero
 * through two select the native strings and flags, followed by the shared
 * width-fitting pass and first-row activation.
 */
export const nativeInstallStrategyListColumns=defineNativeFunction(
  {
    address:'0x004654E1',
    name:'FUN_004654e1',
    evidence:'docs/native-main/pseudocode/004654e1.c'
  },
  (
    record:{bytes:Uint8Array},
    types:readonly number[],
    host:NativeStrategyListColumnHost
  ):void=>{
    if(record.bytes.length<0x15){
      throw new RangeError('Native strategy-list controller is truncated');
    }
    const count=record.bytes[0x14]!;
    for(let index=0;index<count;index++){
      const type=types[index]??-1;
      if(type===0)host.setColumn(index,'\u7b56\u7565\u540d',0);
      else if(type===1)host.setColumn(index,'\u80fd\u529b\u4e0a\u5347',2);
      else if(type===2)host.setColumn(index,'99',1);
      else throw new RangeError(`Unsupported native strategy column type ${type}`);
    }
    host.fitColumnWidths();
    host.selectFirstRow();
  }
);

/**
 * Original 0x4659F9 strategy-slot affordability predicate. The negative-slot
 * branch returns false; otherwise the native strategy cost is compared with
 * the current actor MP value.
 */
export const nativeStrategyCostAvailable=defineNativeFunction(
  {
    address:'0x004659F9',
    name:'FUN_004659f9',
    evidence:'docs/native-main/pseudocode/004659f9.c'
  },
  (slot:number,cost:number,currentMp:number):boolean=>{
    if(slot<0)return false;
    return (cost&0xffffffff)<=(currentMp&0xffffffff);
  }
);

export interface NativeStrategyRowPaintInput {
  rowRect:{left:number;top:number;right:number;bottom:number};
  columnTypes:readonly number[];
  columnWidths:readonly number[];
  columnStates:readonly number[];
  iconIndex:number;
  name:string;
  effectText:string;
  cost:number;
  costEnabled:boolean;
}

export interface NativeStrategyRowPaintHost {
  prepareRow():void;
  cellState(column:number):number;
  drawImage(imageIndex:number,x:number,y:number,style:number):void;
  drawText(
    column:number,text:string,
    rect:{left:number;top:number;right:number;bottom:number},
    style:number,color:number|undefined
  ):void;
}

export function nativeListTextStyle(state:number):number{
  const style=state&3;
  return style===1?0x8026:style===2?0x8025:0x8024;
}

/**
 * Original 0x4655E5 strategy-row painter. Each column first publishes state
 * zero with mask one, then uses its native text style. Type zero consumes a
 * 17-pixel small-image cell, type one writes the effect label, and type two
 * writes cost with color 0x80 when unavailable.
 */
export const nativePaintStrategyListRow=defineNativeFunction(
  {
    address:'0x004655E5',
    name:'FUN_004655e5',
    evidence:
      'docs/native-main/pseudocode/004655e5.c; ListView image and text sinks ' +
      'are supplied by the host'
  },
  (
    input:NativeStrategyRowPaintInput,
    host:NativeStrategyRowPaintHost
  ):void=>{
    host.prepareRow();
    let left=input.rowRect.left;
    const top=input.rowRect.top,bottom=input.rowRect.bottom;
    for(let column=0;column<input.columnTypes.length;column++){
      const state=host.cellState(column);
      const style=nativeListTextStyle(state);
      const right=left-5+(input.columnWidths[column]??0);
      const rect={left,top,right,bottom};
      const type=input.columnTypes[column];
      if(type===0){
        host.drawImage(input.iconIndex,left+1,Math.trunc((top-16+bottom)/2),1);
        left+=0x11;
        rect.left=left;
        host.drawText(column,input.name,rect,style,undefined);
      }else if(type===1){
        host.drawText(column,input.effectText,rect,style,undefined);
      }else if(type===2){
        host.drawText(
          column,String(input.cost&255),rect,style,
          input.costEnabled?undefined:0x80
        );
      }
      left=right+5;
    }
  }
);

export interface NativeStrategyPopupLayoutInput {
  view:{
    originX:number;originY:number;
    cameraX:number;cameraY:number;
    width:number;height:number;
  };
  actor:{x:number;y:number};
  rowCount:number;
  itemHeight:number;
  itemTop:number;
  list:{width:number;height:number};
  window:{width:number;height:number};
  cancel:{x:number;y:number;width:number;height:number};
}

export type NativeStrategyPopupGeometryInput=
  Omit<NativeStrategyPopupLayoutInput,'rowCount'>;

export interface NativeStrategyPopupLayout {
  rows:number;
  scroll:boolean;
  window:{x:number;y:number;width:number;height:number};
  list:{width:number;height:number};
  cancel:{x:number;y:number;width:number;height:number};
}

/**
 * Original 0x465FF9 strategy-popup resize and actor-relative placement.
 * At most 25 rows are requested, fewer than five still reserves five, and a
 * vertical scrollbar reduces the item width by 0x10. The final popup appears
 * 0x40 pixels to the right of the actor or width+0x10 to the left.
 */
export const nativeLayoutStrategyPopup=defineNativeFunction(
  {
    address:'0x00465FF9',
    name:'FUN_00465ff9',
    evidence:
      'docs/native-main/pseudocode/00465ff9.c; Win32 list/window measurements ' +
      'and placement are supplied by the host'
  },
  (input:NativeStrategyPopupLayoutInput):NativeStrategyPopupLayout=>{
    const maximumRows=Math.trunc(400/input.itemHeight);
    let rows=input.rowCount;
    let scroll=false;
    if(maximumRows<rows){rows=maximumRows;scroll=true;}
    if(rows<5)rows=5;
    const clientWidth=Math.max(0,input.list.width-2);
    const clientHeight=Math.max(0,input.list.height-2);
    const itemWidth=clientWidth-(scroll?0x10:0);
    const deltaX=itemWidth-clientWidth;
    const deltaY=rows*input.itemHeight+input.itemTop-clientHeight;
    const windowWidth=input.window.width+deltaX;
    const windowHeight=input.window.height+deltaY;
    let x=input.view.originX
      +(input.actor.x-Math.trunc(input.view.cameraX/0x30))*0x30;
    let y=input.view.originY
      +(input.actor.y-Math.trunc(input.view.cameraY/0x30))*0x30;
    if(x<input.view.width/2)x+=0x40;
    else x-=(windowWidth+0x10);
    y-=Math.trunc((windowHeight-0x30)/2);
    if(y+windowHeight>input.view.height)y=input.view.height-windowHeight;
    if(y<0)y=0;
    return{
      rows,scroll,
      window:{x,y,width:windowWidth,height:windowHeight},
      list:{width:input.list.width+deltaX,height:input.list.height+deltaY},
      cancel:{
        x:input.cancel.x+deltaX,y:input.cancel.y+deltaY,
        width:input.cancel.width,height:input.cancel.height
      }
    };
  }
);

/** Original 0x43E320 strategy-definition effect byte. */
export const nativeStrategyEffectType=nativeBattleByte0f;

/** Original 0x48BD40 effect-label lookup used by strategy-list column 1. */
export function nativeStrategyEffectLabel(effectType:number):string{
  return NATIVE_STRATEGY_EFFECT_LABELS[effectType&255]??'';
}

/** Original 0x40DDAF 70-byte DATA effect record loader. */
export const nativeReadEffectRecord=defineNativeFunction(
  {
    address:'0x0040DDAF',
    name:'FUN_0040ddaf',
    evidence:'docs/native-main/pseudocode/0040ddaf.c'
  },
  (record:NativeEffectBytesRecord,input:Uint8Array):number=>{
    if(record.bytes.length<70)throw new RangeError('Native effect record is truncated');
    if(input.length<70)throw new RangeError('Native effect input is truncated');
    record.bytes.set(input.subarray(0,10),0);
    record.bytes[10]=0;
    record.bytes[0x0f]=input[11];
    record.bytes[0x0b]=input[12];
    record.bytes[0x0c]=input[13];
    record.bytes[0x0d]=input[14];
    record.bytes[0x0e]=input[15];
    record.bytes[0x10]=input[16];
    record.bytes.set(input.subarray(17,17+53),0x11);
    return 70;
  }
);

export interface NativeEffectLearningLoadHost {
  loadDataEntry(entry:number):Uint8Array|undefined;
  effectRecord(index:number):NativeEffectBytesRecord;
}

/** Original 0x41B84F DATA.E5 effect-learning table loader. */
export const nativeLoadEffectLearningTable=defineNativeFunction(
  {
    address:'0x0041B84F',
    name:'FUN_0041b84f',
    evidence:'docs/native-main/pseudocode/0041b84f.c'
  },
  (host:NativeEffectLearningLoadHost):void=>{
    const input=host.loadDataEntry(5);
    if(!input)return;
    if(input.length<68*70)throw new RangeError('Native DATA effect payload is truncated');
    for(let index=0;index<68;index++){
      nativeReadEffectRecord(
        host.effectRecord(index),
        input.subarray(index*70,index*70+70)
      );
    }
  }
);

interface NativeClassEffectEntry {
  classId:number;
  effectId:number;
  requiredLevel:number;
}

const effects=new Map<number,NativeEffectRecord>(
  (effectTable.effects as NativeEffectRecord[]).map(row=>[row.effectId,row])
);
const classEffects=new Map<number,NativeClassEffectEntry[]>();
for(const row of effectTable.classEffects as NativeClassEffectEntry[]){
  const entries=classEffects.get(row.classId)??[];
  entries.push(row);
  classEffects.set(row.classId,entries);
}

export function nativeEffectRecord(effectId:number):NativeEffectRecord|undefined{
  return effects.get(effectId&255);
}

/** Restore the native 70-byte effect definition from DATA.E5 entry 5. */
export function nativeEffectDefinition(effectId:number):NativeEffectBytesRecord|undefined{
  const effect=nativeEffectRecord(effectId);
  if(!effect)return undefined;
  const bytes=new Uint8Array(70);
  for(let index=0;index<bytes.length;index++){
    bytes[index]=Number.parseInt(effect.runtimeHex.slice(index*2,index*2+2),16);
  }
  return {bytes};
}

export function loadNativeEffectRecords(inputs:readonly Uint8Array[]):NativeEffectBytesRecord[]{
  return inputs.map(input=>{
    const record={bytes:new Uint8Array(70)};
    nativeReadEffectRecord(record,input);
    return record;
  });
}

/**
 * DATA effect learning records retain their native effect-id order. This
 * resolves the class/level table only; the active battle effect-source list
 * remains a separate controller input.
 */
export function nativeLearnedEffects(classId:number,level:number):NativeEffectRecord[]{
  const entries=classEffects.get(classId&255)??[];
  const result:NativeEffectRecord[]=[];
  for(const entry of entries){
    if(entry.requiredLevel>level)continue;
    const effect=effects.get(entry.effectId);
    if(effect)result.push(effect);
  }
  return result;
}

export type NativeLearnedStrategy=NativeEffectRecord&{
  name:string;
  definition:NativeEffectBytesRecord;
};

/** Resolve a class/level strategy list against the native 70-byte definitions. */
export function nativeLearnedStrategies(
  classId:number,level:number
):NativeLearnedStrategy[]{
  return nativeLearnedEffects(classId,level).flatMap(effect=>{
    const definition=nativeEffectDefinition(effect.effectId);
    if(!definition)return [];
    const runtime=effectRuntime.find(row=>row.effectId===effect.effectId);
    return [{
      ...effect,
      name:runtime?.name??`策略 ${effect.effectId}`,
      definition
    }];
  });
}

/** Complete DATA effect table in native effect-id order for test fixtures. */
export function nativeAllStrategies():NativeLearnedStrategy[]{
  return [...effects.values()]
    .sort((first,second)=>first.effectId-second.effectId)
    .flatMap(effect=>{
      const definition=nativeEffectDefinition(effect.effectId);
      if(!definition)return [];
      const runtime=effectRuntime.find(row=>row.effectId===effect.effectId);
      return [{
        ...effect,
        name:runtime?.name??`策略 ${effect.effectId}`,
        definition
      }];
    });
}
