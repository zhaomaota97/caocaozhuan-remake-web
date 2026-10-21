import {defineNativeFunction} from '../registry';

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
  costs:readonly number[];
}

export interface NativeTerrainRowRect {
  left:number;
  top:number;
  right:number;
  bottom:number;
}

export interface NativeTerrainPaintHost {
  rowRect():NativeTerrainRowRect;
  beginRow():void;
  columnWidth(column:number):number;
  columnState(column:number):number;
  drawTerrainIcon(terrainId:number,rect:NativeTerrainRowRect):void;
  drawCell(
    column:number,text:string,rect:NativeTerrainRowRect,
    align:'left'|'center'|'right'
  ):void;
}

/** Original 0x46C4B9 terrain ListView column width. */
export const nativeTerrainColumnWidth=defineNativeFunction(
  {
    address:'0x0046C4B9',
    name:'FUN_0046c4b9',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046c4b9.c'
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
 * draw the native movement cost, with 0xff formatted as `--`. HDC palette
 * colors and the ListView image-list implementation remain host sinks.
 */
export const nativePaintTerrainRow=defineNativeFunction(
  {
    address:'0x0046C7A0',
    name:'FUN_0046c7a0',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046c7a0.c'
  },
  (row:NativeTerrainRow,host:NativeTerrainPaintHost):void=>{
    const rect={...host.rowRect()};
    host.beginRow();
    for(let column=0;column<NATIVE_TERRAIN_COLUMN_LABELS.length;column++){
      const width=host.columnWidth(column);
      const cell={
        left:rect.left+5,
        top:rect.top,
        right:rect.left-5+width,
        bottom:rect.bottom
      };
      const state=host.columnState(column)&3;
      const align=state===1?'right':state===2?'center':'left';
      if(column===0){
        host.drawTerrainIcon(row.terrainId,{
          left:cell.left,
          top:cell.top,
          right:Math.min(cell.left+48,cell.right),
          bottom:Math.min(cell.top+48,cell.bottom)
        });
        host.drawCell(
          column,row.name,
          {...cell,left:cell.left+53},
          'left'
        );
      }else{
        const cost=row.costs[column-1]??0xff;
        host.drawCell(
          column,cost===0xff?'--':String(cost),cell,align
        );
      }
      rect.left=cell.right+5;
    }
  }
);
