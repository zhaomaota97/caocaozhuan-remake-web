import {defineNativeFunction} from '../registry';

export interface NativeTerrainBlendTables {
  /** Native DAT_00497770, three channel bytes per terrain index. */
  palette:Uint8Array;
  /** Native DAT_004B1B28, indexed by R*0x100 + G*0x10 + B. */
  colorIndices:Uint8Array;
}

function paletteChannels(
  tables:NativeTerrainBlendTables,index:number
):[number,number,number]{
  const offset=index*3;
  if(offset+2>=tables.palette.length){
    throw new RangeError(`Native terrain palette index ${index} is missing`);
  }
  return[
    tables.palette[offset]!,
    tables.palette[offset+1]!,
    tables.palette[offset+2]!
  ];
}

function blendedIndex(
  tables:NativeTerrainBlendTables,first:number,second:number
):number{
  const a=paletteChannels(tables,first);
  const b=paletteChannels(tables,second);
  const channels=[
    Math.min(0x0f,Math.trunc((a[0]+b[0])/2)),
    Math.min(0x0f,Math.trunc((a[1]+b[1])/2)),
    Math.min(0x0f,Math.trunc((a[2]+b[2])/2))
  ];
  const lookup=channels[0]!*0x100+channels[1]!*0x10+channels[2]!;
  const result=tables.colorIndices[lookup];
  if(result===undefined){
    throw new RangeError(`Native terrain color index ${lookup} is missing`);
  }
  return result;
}

function writeOutput(destination:Uint8Array,offset:number,value:number):void{
  if(offset>=destination.length){
    throw new RangeError('Native terrain blend output is truncated');
  }
  destination[offset]=value&0xff;
}

/**
 * Original 0x430A76 terrain-edge expansion.
 *
 * Each source terrain cell expands to four indexed pixels. Vertical and
 * horizontal neighbours are blended first; the four-way diagonal correction
 * then uses the already blended output indices, matching the native routine.
 */
export const nativeBlendTerrainEdges=defineNativeFunction(
  {
    address:'0x00430A76',name:'FUN_00430a76',
    evidence:'docs/native-main/pseudocode/00430a76.c'
  },
  (
    source:Uint8Array,destination:Uint8Array,width:number,height:number,
    tables:NativeTerrainBlendTables
  ):void=>{
    const w=width>>>0,h=height>>>0;
    if(source.length<w*h)throw new RangeError('Native terrain source is truncated');
    if(destination.length<w*h*4){
      throw new RangeError('Native terrain destination is truncated');
    }
    let cursor=0;
    for(let y=0;y<h;y++){
      for(let x=0;x<w;x++){
        const topLeft=y*w*4+x*2;
        const topRight=topLeft+1;
        const bottomLeft=y*w*4+w*2+x*2;
        const bottomRight=bottomLeft+1;
        const value=source[cursor]!;
        writeOutput(destination,bottomRight,value);
        writeOutput(destination,bottomLeft,destination[bottomRight]!);
        writeOutput(destination,topRight,destination[bottomLeft]!);
        writeOutput(destination,topLeft,destination[topRight]!);
        if(x!==w-1&&value!==0&&source[cursor+1]!==0){
          const blended=blendedIndex(tables,value,source[cursor+1]!);
          writeOutput(destination,bottomRight,blended);
          writeOutput(destination,topRight,blended);
        }
        if(y!==h-1&&value!==0&&source[cursor+w]!==0){
          writeOutput(
            destination,bottomLeft,
            blendedIndex(tables,value,source[cursor+w]!)
          );
        }
        if(
          destination[topLeft]!==destination[topRight]
          ||destination[topLeft]!==destination[bottomLeft]
        ){
          const blended=blendedIndex(
            tables,destination[topRight]!,destination[bottomLeft]!
          );
          writeOutput(destination,bottomRight,blended);
          if(
            y!==h-1&&x!==w-1&&source[cursor+w+1]!==0
          ){
            writeOutput(
              destination,bottomRight,
              blendedIndex(tables,source[cursor+w+1]!,blended)
            );
          }
        }
        cursor++;
      }
    }

    let sourceCursor=0;
    for(let y=0;y<h;y++){
      for(let x=0;x<w;x++){
        const topLeft=y*w*4+x*2;
        const bottomLeft=y*w*4+w*2+x*2;
        if(source[sourceCursor]===0){
          if(x!==0&&source[sourceCursor-1]!==0){
            if(y!==0&&source[sourceCursor-w]!==0){
              writeOutput(
                destination,topLeft,
                blendedIndex(
                  tables,source[sourceCursor-w]!,source[sourceCursor-1]!
                )
              );
            }
            if(y!==h-1&&source[sourceCursor+w]!==0){
              writeOutput(
                destination,bottomLeft,
                blendedIndex(
                  tables,source[sourceCursor+w]!,source[sourceCursor-1]!
                )
              );
            }
          }
          if(x!==w-1&&source[sourceCursor+1]!==0){
            if(y!==0&&source[sourceCursor-w]!==0){
              writeOutput(
                destination,topLeft+1,
                blendedIndex(
                  tables,source[sourceCursor-w]!,source[sourceCursor+1]!
                )
              );
            }
            if(y!==h-1&&source[sourceCursor+w]!==0){
              writeOutput(
                destination,bottomLeft+1,
                blendedIndex(
                  tables,source[sourceCursor+w]!,source[sourceCursor+1]!
                )
              );
            }
          }
        }
        sourceCursor++;
      }
    }
  }
);
