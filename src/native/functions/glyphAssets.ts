import glyphData from '../../../data/mappings/native-gdi-glyphs.json';
import dialogGlyphData from
  '../../../data/mappings/native-dialog-gdi-glyphs.json';
import tabGlyphData from '../../../data/mappings/native-tab-gdi-glyphs.json';
import terrainGlyphData from
  '../../../data/mappings/native-terrain-gdi-glyphs.json';
import liveTabGlyphData from
  '../../../data/mappings/native-live-tab-glyphs.json';
import actionMenuGlyphData from
  '../../../data/mappings/native-action-menu-glyphs.json';
import phaseGlyph48 from
  '../../../data/mappings/native-battle-phase-glyphs-48.json';
import phaseGlyph64 from
  '../../../data/mappings/native-battle-phase-glyphs-64.json';
import battleTitleGlyph64 from
  '../../../data/mappings/native-battle-title-gdi-glyphs.json';
import comboGlyphRows from
  '../../../data/mappings/native-combo-gdi-glyphs.json';

export function decodeNativeGlyphHex(hex:string):Uint8Array{
  if((hex.length&1)!==0)throw new RangeError('Native glyph hex is odd');
  const output=new Uint8Array(hex.length/2);
  const nibble=(value:number):number=>
    value<=0x39?value-0x30:value>=0x61?value-0x57:value-0x37;
  for(let index=0;index<output.length;index++){
    const high=hex.charCodeAt(index*2);
    const low=hex.charCodeAt(index*2+1);
    output[index]=(nibble(high)<<4)|nibble(low);
  }
  return output;
}

const decodeHex=decodeNativeGlyphHex;

const singleMasks=decodeHex(glyphData.singleMasksHex);
const doubleMasks=decodeHex(glyphData.doubleMasksHex);
const glyphMaskHeight=glyphData.verticalOffset+glyphData.textMetrics[0]!;
const singleMaskBytes=Math.ceil(glyphData.textMetrics[5]!/8)*glyphMaskHeight;
const doubleMaskBytes=Math.ceil(
  glyphData.textMetrics[5]!*2/8
)*glyphMaskHeight;
const dialogSingleMasks=decodeHex(dialogGlyphData.singleMasksHex);
const dialogDoubleMasks=decodeHex(dialogGlyphData.doubleMasksHex);
const dialogMaskHeight=dialogGlyphData.verticalOffset
  +dialogGlyphData.textMetrics[0]!;
const dialogSingleMaskBytes=Math.ceil(dialogGlyphData.textMetrics[5]!/8)
  *dialogMaskHeight;
const dialogDoubleMaskBytes=Math.ceil(
  dialogGlyphData.textMetrics[5]!*2/8
)*dialogMaskHeight;
const tabSingleMasks=decodeHex(tabGlyphData.singleMasksHex);
const tabDoubleMasks=decodeHex(tabGlyphData.doubleMasksHex);
const terrainSingleMasks=decodeHex(terrainGlyphData.singleMasksHex);
const terrainDoubleMasks=decodeHex(terrainGlyphData.doubleMasksHex);
const battlePhaseGlyphs=new Map<number,{
  height:number;cellWidth:number;singleCodes:number[];
  doubleCodes:number[];single:Uint8Array;double:Uint8Array;
}>();
for(const asset of [phaseGlyph48,phaseGlyph64]){
  battlePhaseGlyphs.set(asset.dib.height,{
    height:asset.dib.height,cellWidth:asset.glyphCellWidth,
    singleCodes:asset.singleCodes,doubleCodes:asset.doubleCodes,
    single:decodeHex(asset.singleMasksHex),
    double:decodeHex(asset.doubleMasksHex)
  });
}
const battleTitleGlyph={
  height:battleTitleGlyph64.dib.height,
  cellWidth:battleTitleGlyph64.glyphCellWidth,
  singleCodes:battleTitleGlyph64.singleCodes,
  doubleCodes:battleTitleGlyph64.doubleCodes,
  single:decodeHex(battleTitleGlyph64.singleMasksHex),
  double:decodeHex(battleTitleGlyph64.doubleMasksHex)
};
const battleTitleDoubleCodes=new Set(battleTitleGlyph64.doubleCodes);
const liveTabDoubleMasks=new Map<number,Uint8Array>();
for(const glyph of liveTabGlyphData.glyphs){
  liveTabDoubleMasks.set(glyph.code,decodeHex(glyph.maskHex));
}
const comboDoubleMasks=new Map<number,Uint8Array>();
for(const glyph of comboGlyphRows){
  comboDoubleMasks.set(glyph.code,decodeHex(glyph.maskHex));
}
const liveTabOccurrenceMasks=new Map<string,Uint8Array>();
for(const occurrence of liveTabGlyphData.occurrences){
  liveTabOccurrenceMasks.set(
    `${occurrence.resourceId}:${occurrence.state}:${occurrence.label}:${occurrence.index}`,
    decodeHex(occurrence.maskHex)
  );
}
const actionMenuOccurrenceMasks=new Map<string,Uint8Array>();
for(const occurrence of actionMenuGlyphData.occurrences){
  actionMenuOccurrenceMasks.set(
    `${occurrence.resourceId}:${occurrence.state}:${occurrence.label}:${occurrence.index}`,
    decodeHex(occurrence.maskHex)
  );
}
const actionMenuDisabledBackgroundMasks=new Map<string,Uint8Array>();
for(const background of actionMenuGlyphData.disabledBackgroundMasks){
  actionMenuDisabledBackgroundMasks.set(
    `${background.resourceId}:${background.state}:${background.label}`,
    decodeHex(background.maskHex)
  );
}
const doubleIndexes=new Map<number,number>();
for(let index=0;index<glyphData.doubleCodes.length;index++){
  doubleIndexes.set(glyphData.doubleCodes[index]!,index);
}
const unicodeIndexes=new Map<number,number>();
for(let index=0;index<glyphData.unicodeCodes.length;index+=2){
  unicodeIndexes.set(glyphData.unicodeCodes[index]!,glyphData.unicodeCodes[index+1]!);
}
const dialogDoubleIndexes=new Map<number,number>();
for(let index=0;index<dialogGlyphData.doubleCodes.length;index++){
  dialogDoubleIndexes.set(dialogGlyphData.doubleCodes[index]!,index);
}
const tabDoubleIndexes=new Map<number,number>();
for(let index=0;index<tabGlyphData.doubleCodes.length;index++){
  tabDoubleIndexes.set(tabGlyphData.doubleCodes[index]!,index);
}
const terrainDoubleIndexes=new Map<number,number>();
for(let index=0;index<terrainGlyphData.doubleCodes.length;index++){
  terrainDoubleIndexes.set(terrainGlyphData.doubleCodes[index]!,index);
}

export const NATIVE_GDI_GLYPH_SOURCE=glyphData.source;
export const NATIVE_GDI_GLYPH_SHA256=glyphData.executableSha256;
export const NATIVE_GDI_TEXT_METRICS=Object.freeze({
  height:glyphData.textMetrics[0]!,
  ascent:glyphData.textMetrics[1]!,
  descent:glyphData.textMetrics[2]!,
  internalLeading:glyphData.textMetrics[3]!,
  externalLeading:glyphData.textMetrics[4]!,
  maxCharWidth:glyphData.textMetrics[5]!,
  verticalOffset:glyphData.verticalOffset
});

export const NATIVE_DIALOG_GDI_TEXT_METRICS=Object.freeze({
  height:dialogGlyphData.textMetrics[0]!,
  ascent:dialogGlyphData.textMetrics[1]!,
  descent:dialogGlyphData.textMetrics[2]!,
  internalLeading:dialogGlyphData.textMetrics[3]!,
  externalLeading:dialogGlyphData.textMetrics[4]!,
  maxCharWidth:dialogGlyphData.textMetrics[5]!,
  verticalOffset:dialogGlyphData.verticalOffset
});

export const NATIVE_TAB_GDI_TEXT_METRICS=Object.freeze({
  // Resource 166's WM_GETFONT reports the 12px, 6px-advance dialog layout.
  // Its LOGFONT raster uses fixed width -12, so glyph masks come from that
  // font while the text engine retains the measured layout metrics above.
  height:12,
  ascent:10,
  descent:2,
  internalLeading:0,
  externalLeading:2,
  maxCharWidth:6,
  verticalOffset:tabGlyphData.verticalOffset
});

export const NATIVE_TERRAIN_GDI_TEXT_METRICS=Object.freeze({
  height:terrainGlyphData.textMetrics[0]!,
  ascent:terrainGlyphData.textMetrics[1]!,
  descent:terrainGlyphData.textMetrics[2]!,
  internalLeading:terrainGlyphData.textMetrics[3]!,
  externalLeading:terrainGlyphData.textMetrics[4]!,
  maxCharWidth:terrainGlyphData.textMetrics[5]!,
  verticalOffset:terrainGlyphData.verticalOffset
});

export const NATIVE_ACTION_MENU_TEXT_METRICS=Object.freeze({
  height:12,ascent:10,descent:2,internalLeading:0,externalLeading:2,
  maxCharWidth:6,verticalOffset:0
});

export const NATIVE_COMBO_GDI_TEXT_METRICS=Object.freeze({
  height:12,ascent:10,descent:2,internalLeading:0,externalLeading:2,
  maxCharWidth:6,verticalOffset:0
});

/** Exact resource-327 ComboBox WM_GETFONT glyph masks. */
export function nativeCapturedComboGDIGlyph(
  code:number,doubleByte:boolean
):Uint8Array{
  if(!doubleByte)return new Uint8Array(0x0c);
  return comboDoubleMasks.get(code&0xffff)??new Uint8Array(0x18);
}

/** Exact 0x47E79B/0x47E6B9 masks generated by the 0x47CB16 GDI font. */
export function nativeCapturedGDIGlyph(
  code:number,doubleByte:boolean
):Uint8Array{
  if(!doubleByte){
    const offset=(code&0xff)*singleMaskBytes;
    return singleMasks.slice(offset,offset+singleMaskBytes);
  }
  const index=doubleIndexes.get(code&0xffff);
  if(index===undefined)return new Uint8Array(doubleMaskBytes);
  const offset=index*doubleMaskBytes;
  return doubleMasks.slice(offset,offset+doubleMaskBytes);
}

/**
 * Original 0x41E9B4 phase-label raster. Its CreateFontA call uses
 * height -48/-64, width half that, weight 700 and charset 0x86. These masks
 * come from the same GDI font parameters and preserve the single/double-byte
 * advance without invoking a browser text layout engine.
 */
export function nativeBattlePhaseTextMask(
  text:string,height:number
):{mask:Uint8Array;width:number;height:number}{
  const raw=nativeEncodeGbkText(text);
  let titleText=height===64&&raw.length>0;
  for(let index=0;titleText&&index<raw.length;){
    const code=raw[index]!;
    if(code>=0x81){
      if(index+1>=raw.length
        ||!battleTitleDoubleCodes.has((code<<8)|raw[index+1]!)){
        titleText=false;
        break;
      }
      index+=2;
    }else index++;
  }
  const glyph=titleText?battleTitleGlyph:battlePhaseGlyphs.get(height);
  if(!glyph)throw new RangeError(`Unsupported native phase height ${height}`);
  const parts:Array<{mask:Uint8Array;width:number;rowBytes:number}>=[];
  let width=0;
  for(let index=0;index<raw.length;){
    const code=raw[index]!;
    const doubleByte=code>=0x81&&index+1<raw.length;
    const value=doubleByte?(code<<8)|raw[index+1]!:code;
    const codes=doubleByte?glyph.doubleCodes:glyph.singleCodes;
    const masks=doubleByte?glyph.double:glyph.single;
    const glyphIndex=codes.indexOf(value);
    const cellWidth=doubleByte?glyph.cellWidth*2:glyph.cellWidth;
    const rowBytes=Math.ceil(cellWidth/8);
    const offset=glyphIndex<0?0:glyphIndex*rowBytes*glyph.height;
    parts.push({
      mask:glyphIndex<0?new Uint8Array(rowBytes*glyph.height)
        :masks.slice(offset,offset+rowBytes*glyph.height),
      width:cellWidth,rowBytes
    });
    width+=cellWidth;
    index+=doubleByte?2:1;
  }
  const rowBytes=Math.ceil(width/8);
  const mask=new Uint8Array(rowBytes*glyph.height);
  let cursor=0;
  for(const part of parts){
    for(let y=0;y<glyph.height;y++){
      for(let x=0;x<part.width;x++){
        const source=part.mask[y*part.rowBytes+Math.trunc(x/8)]??0;
        if((source&(1<<(7-(x&7))))===0)continue;
        const targetX=cursor+x;
        const target=y*rowBytes+Math.trunc(targetX/8);
        mask[target]=(mask[target]??0)|(1<<(7-(targetX&7)));
      }
    }
    cursor+=part.width;
  }
  return {mask,width,height:glyph.height};
}

/** Exact 9pt DIALOGEX SimSun masks used by modal controls and owner draw. */
export function nativeCapturedDialogGDIGlyph(
  code:number,doubleByte:boolean
):Uint8Array{
  if(!doubleByte){
    const offset=(code&0xff)*dialogSingleMaskBytes;
    return dialogSingleMasks.slice(offset,offset+dialogSingleMaskBytes);
  }
  const index=dialogDoubleIndexes.get(code&0xffff);
  if(index===undefined)return new Uint8Array(dialogDoubleMaskBytes);
  const offset=index*dialogDoubleMaskBytes;
  return dialogDoubleMasks.slice(offset,offset+dialogDoubleMaskBytes);
}

export function nativeCapturedTabGDIGlyph(
  code:number,doubleByte:boolean,
  context?:NativeTabGlyphContext
):Uint8Array{
  if(!doubleByte){
    const offset=(code&0xff)*0x10;
    return tabSingleMasks.slice(offset,offset+0x10);
  }
  if(context){
    const occurrence=liveTabOccurrenceMasks.get(
      `${context.resourceId}:${context.state}:${context.label}:${context.characterIndex}`
    );
    if(occurrence)return occurrence.slice();
  }
  // Resource 166's five live labels expose the final composited 0x472000
  // glyph cells. Prefer them over the generic font raster; the latter remains
  // the declared fallback for characters absent from the captured labels.
  const live=liveTabDoubleMasks.get(code&0xffff);
  if(live)return live.slice();
  const index=tabDoubleIndexes.get(code&0xffff);
  if(index===undefined)return new Uint8Array(0x20);
  const offset=index*0x20;
  return tabDoubleMasks.slice(offset,offset+0x20);
}

/** Exact 0x46C7A0 -14px bold SimSun masks used by terrain comparison cells. */
export function nativeCapturedTerrainGDIGlyph(
  code:number,doubleByte:boolean
):Uint8Array{
  if(!doubleByte){
    const offset=(code&0xff)*0x10;
    return terrainSingleMasks.slice(offset,offset+0x10);
  }
  const index=terrainDoubleIndexes.get(code&0xffff);
  if(index===undefined)return new Uint8Array(0x20);
  const offset=index*0x20;
  return terrainDoubleMasks.slice(offset,offset+0x20);
}

export interface NativeTabGlyphContext {
  resourceId:166|325;
  state:'active'|'inactive';
  label:string;
  characterIndex:number;
}

export interface NativeActionMenuGlyphContext {
  resourceId:279;
  state:'enabled'|'disabled';
  label:string;
  characterIndex:number;
}

export function nativeCapturedActionMenuGlyph(
  context:NativeActionMenuGlyphContext
):Uint8Array|undefined{
  return actionMenuOccurrenceMasks.get(
    `${context.resourceId}:${context.state}:${context.label}:${context.characterIndex}`
  )?.slice();
}

export function nativeCapturedActionMenuLabelMask(
  state:'enabled'|'disabled',label:string
):{width:number;height:12;mask:Uint8Array}|undefined{
  const width=Array.from(label).length*12;
  const rowBytes=Math.ceil(width/8);
  const mask=new Uint8Array(rowBytes*12);
  for(let index=0;index<Array.from(label).length;index++){
    const glyph=actionMenuOccurrenceMasks.get(
      `279:${state}:${label}:${index}`
    );
    if(!glyph)return undefined;
    for(let row=0;row<12;row++){
      for(let column=0;column<12;column++){
        if(
          glyph[row*2+Math.trunc(column/8)]!
          &(1<<(7-column%8))
        ){
          const targetColumn=index*12+column;
          mask[row*rowBytes+Math.trunc(targetColumn/8)]|=
            1<<(7-targetColumn%8);
        }
      }
    }
  }
  return {width,height:12,mask};
}

export function nativeCapturedActionMenuLabelBackgroundMask(
  state:'disabled'|'disabled-pressed',label:string
):{width:number;height:number;mask:Uint8Array}|undefined{
  const background=actionMenuGlyphData.disabledBackgroundMasks.find(
    row=>row.state===state&&row.label===label
  );
  if(!background)return undefined;
  return {
    width:background.width,height:background.height,
    mask:decodeHex(background.maskHex)
  };
}

/** Native text is consumed as CP936 bytes, never as UTF-16 host characters. */
export function nativeEncodeGbkText(text:string):Uint8Array{
  const output:number[]=[];
  for(const character of text){
    const codePoint=character.codePointAt(0)!;
    if(codePoint<0x80){
      output.push(codePoint);
      continue;
    }
    const mapped=unicodeIndexes.get(codePoint);
    if(mapped===undefined){
      output.push(0x3f);
      continue;
    }
    output.push(mapped>>>8,mapped&0xff);
  }
  return Uint8Array.from(output);
}
