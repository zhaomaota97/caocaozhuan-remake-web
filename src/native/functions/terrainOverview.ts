import {defineNativeFunction} from '../registry';
import {nativeActorTableByte00,type NativeBattleActorRecord}
  from './battleActorUtility';
import {nativeListTextStyle} from './effectTable';
import {
  nativeTerrainGroupA,nativeTerrainGroupB
} from './miscNativeFunctions';
import {
  nativeActionKey7To10Or13,nativeCategory3To4,nativeConfigByte10
} from './recordFields';
import {nativeFormatLevelBadge} from './miscUiControllers';

export const NATIVE_TERRAIN_COLUMN_LABELS=[
  '\u5730\u5f62',
  '\u541b\u4e3b',
  '\u6b65\u5175',
  '\u5f13\u5175',
  '\u9a91\u5175',
  '\u5f13\u9a91',
  '\u70ae\u8f66',
  '\u6b66\u672f',
  '\u8d3c\u5175',
  '\u7b56\u58eb',
  '\u98ce\u6c34',
  '\u9053\u58eb',
  '\u9a91\u7b56',
  '\u821e\u5a18'
] as const;

export interface NativeTerrainRow {
  terrainId:number;
  name:string;
  /**
   * Captured display-view data retained for diagnostics. The native owner-draw
   * pass deliberately reads costs through 0x46CD90/0x46CD5E instead.
   */
  costs?:readonly number[];
}

export interface NativeTerrainRowRect {
  left:number;
  top:number;
  right:number;
  bottom:number;
}

export interface NativeTerrainFontSpec {
  pointSize:number;
  weight:number;
  charSet:number;
  face:string;
}

export interface NativeTerrainCellStyle {
  align:'left'|'center'|'right';
  stateMask:number;
  color?:number;
  font?:NativeTerrainFontSpec;
}

export interface NativeTerrainPaintHost {
  rowRect():NativeTerrainRowRect;
  beginRow():void;
  columnWidth(column:number):number;
  columnFormat(column:number):number;
  columnType(column:number):number;
  movementRecord(movementType:number):NativeBattleActorRecord;
  effectRecord(address:number):{bytes:Uint8Array};
  drawTerrainIcon(terrainId:number,rect:NativeTerrainRowRect):void;
  drawTerrainMarker(imageIndex:number,rect:NativeTerrainRowRect):void;
  drawCell(
    column:number,text:string,rect:NativeTerrainRowRect,
    style:NativeTerrainCellStyle
  ):void;
}

export const NATIVE_TERRAIN_MARKER_EFFECT_ADDRESSES=[
  0x004af4c0,0x004af61e,0x004af8da,0x004af77c
] as const;

/** Original 0x46C4B9 terrain ListView column width. */
export const nativeTerrainColumnWidth=defineNativeFunction(
  {
    address:'0x0046C4B9',
    name:'FUN_0046c4b9',
    evidence:
      'docs/native-main/pseudocode/0046c4b9.c; ListView text measurement is ' +
      'supplied by the host'
  },
  (type:number,measure:(text:string)=>number):number=>{
    if(type===0){
      return Math.max(measure('\u5b9d\u7269\u5e93')+5,0x33)+0x36;
    }
    return measure('\u541b\u4e3b')+10;
  }
);

/**
 * Original 0x46C7A0 terrain-list owner-draw pass.
 *
 * Column zero draws the MapAtr 48x48 image and terrain name. Columns 1..13
 * draw the native terrain-adaptation symbol through slot +0x58. HDC palette
 * colors and the ListView image-list implementation remain host sinks.
 */
export const nativePaintTerrainRow=defineNativeFunction(
  {
    address:'0x0046C7A0',
    name:'FUN_0046c7a0',
    evidence:
      'docs/native-main/pseudocode/0046c7a0.c; live vtable 0x487488 slots ' +
      '+0x54/+0x58 resolve to 0x46CC12/0x46CC75 in Ekd5.exe'
  },
  (row:NativeTerrainRow,host:NativeTerrainPaintHost):void=>{
    const rowRect={...host.rowRect()};
    const terrainId=row.terrainId&0xff;
    const markerPredicates=[
      nativeTerrainGroupA(terrainId),
      nativeActionKey7To10Or13(terrainId),
      nativeCategory3To4(terrainId),
      nativeTerrainGroupB(terrainId)
    ] as const;
    host.beginRow();
    for(let column=0;column<NATIVE_TERRAIN_COLUMN_LABELS.length;column++){
      const width=host.columnWidth(column);
      const cell={
        left:rowRect.left,top:rowRect.top,
        right:rowRect.left-5+width,bottom:rowRect.bottom
      };
      const format=host.columnFormat(column)&3;
      const align=format===1?'right':format===2?'center':'left';
      const stateMask=nativeListTextStyle(format);
      if(column===0){
        host.drawTerrainIcon(terrainId,{
          left:cell.left+1,
          top:cell.top,
          right:cell.left+1+48,
          bottom:cell.top+48
        });
        let markerLeft=cell.left+0x32;
        for(let marker=0;marker<markerPredicates.length;marker++){
          if(!markerPredicates[marker])continue;
          const imageIndex=nativeConfigByte10(
            host.effectRecord(NATIVE_TERRAIN_MARKER_EFFECT_ADDRESSES[marker])
          )&0xff;
          host.drawTerrainMarker(imageIndex,{
            left:markerLeft,
            top:cell.top+0x20,
            right:markerLeft+0x10,
            bottom:cell.top+0x30
          });
          if(marker!==3)markerLeft+=0x11;
        }
        host.drawCell(
          column,row.name,
          {...cell,left:cell.left+0x35},
          {align:'left',stateMask}
        );
      }else{
        cell.left+=5;
        const movementType=host.columnType(column)&0xff;
        const formatted=nativeFormatLevelBadge({
          invokeSlot54:(type,terrain)=>nativeActorTableByte00(
            type,terrain,{actorRecord:record=>host.movementRecord(record)}
          )
        },movementType,terrainId);
        host.drawCell(
          column,formatted.text,cell,{
            align,stateMask,color:formatted.color,
            font:{pointSize:9,weight:700,charSet:0x86,face:'\u5b8b\u4f53'}
          }
        );
      }
      rowRect.left=cell.right+5;
    }
  }
);

export interface NativeTerrainOverviewListState {
  listWindow:unknown;
  columnCount:number;
  imageList:unknown;
  imageListReferenceCount:number;
}

export interface NativeTerrainOverviewListHost {
  configureColumns(
    state:NativeTerrainOverviewListState,count:number,
    columns:readonly number[]
  ):void;
  columnLabel(index:number):Uint8Array;
  columnType(index:number):number;
  sendMessage(
    window:unknown,message:number,wParam:number,lParam:unknown
  ):number;
  createImageList(
    width:number,height:number,flags:number,initial:number,grow:number
  ):unknown;
  loadMapLibrary():unknown;
  createBitmap(library:unknown,resourceId:number):unknown;
  addImage(imageList:unknown,bitmap:unknown,mask:unknown):number;
  destroyBitmap(bitmap:unknown):void;
  freeLibrary(library:unknown):void;
  currentItemCount():number;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x46C53B terrain-overview columns, MapAtr image list and row scan.
 */
export const nativeInitializeTerrainOverview46c53b=defineNativeFunction(
  {
    address:'0x0046C53B',name:'FUN_0046c53b',
    evidence:
      'docs/native-main/pseudocode/0046c53b.c; ListView, ImageList and MapAtr ' +
      'library operations remain host adapters'
  },
  (
    state:NativeTerrainOverviewListState,
    host:NativeTerrainOverviewListHost
  ):void=>{
    host.configureColumns(
      state,0x0e,Array.from({length:0x0e},(_,index)=>index-1)
    );
    for(let index=0;index<state.columnCount;index++){
      host.sendMessage(state.listWindow,0x101b,index,{
        text:host.columnLabel(index),
        type:host.columnType(index),
        image:index===0?0:2
      });
    }
    if(state.imageList===undefined||state.imageList===null){
      state.imageList=host.createImageList(
        0x30,0x30,0xfe,0x1c,0
      );
      if(!state.imageList){
        host.call('474bd7',0x00486ef0);
      }else{
        const library=host.loadMapLibrary();
        for(let index=0;index<0x1c;index++){
          const bitmap=host.createBitmap(library,index+100);
          host.addImage(state.imageList,bitmap,0);
          host.destroyBitmap(bitmap);
        }
        host.freeLibrary(library);
      }
    }
    if(state.imageList){
      state.imageListReferenceCount++;
      host.sendMessage(
        state.listWindow,0x1003,1,state.imageList
      );
    }
    for(let index=0;index<0x1c;index++){
      host.call(
        '463d83',state,host.currentItemCount(),index
      );
    }
    host.call('4640cd',state);
  }
);
