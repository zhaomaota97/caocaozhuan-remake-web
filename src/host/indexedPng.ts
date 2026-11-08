export interface NativeIndexedPng {
  width:number;
  height:number;
  indices:Uint8Array;
  palette:Uint8Array;
}

const PNG_SIGNATURE=Uint8Array.of(137,80,78,71,13,10,26,10);

function readU32(bytes:Uint8Array,offset:number):number{
  return new DataView(
    bytes.buffer,bytes.byteOffset,bytes.byteLength
  ).getUint32(offset,false);
}

function paeth(left:number,above:number,aboveLeft:number):number{
  const estimate=left+above-aboveLeft;
  const leftDistance=Math.abs(estimate-left);
  const aboveDistance=Math.abs(estimate-above);
  const cornerDistance=Math.abs(estimate-aboveLeft);
  if(leftDistance<=aboveDistance&&leftDistance<=cornerDistance)return left;
  return aboveDistance<=cornerDistance?above:aboveLeft;
}

/** Decode the shipped 8-bit, non-interlaced indexed PNG battle surfaces. */
export async function decodeNativeIndexedPng(
  bytes:Uint8Array
):Promise<NativeIndexedPng>{
  for(let index=0;index<PNG_SIGNATURE.length;index++){
    if(bytes[index]!==PNG_SIGNATURE[index])throw new Error('Invalid PNG signature');
  }
  let width=0,height=0,bitDepth=0,colorType=-1,interlace=0;
  let palette:Uint8Array|undefined;
  const compressed:Uint8Array[]=[];
  for(let offset=8;offset+12<=bytes.length;){
    const length=readU32(bytes,offset);
    const type=String.fromCharCode(
      bytes[offset+4]!,bytes[offset+5]!,bytes[offset+6]!,bytes[offset+7]!
    );
    const data=bytes.subarray(offset+8,offset+8+length);
    if(data.length!==length)throw new Error('Truncated PNG chunk');
    if(type==='IHDR'){
      const view=new DataView(data.buffer,data.byteOffset,data.byteLength);
      width=view.getUint32(0,false);height=view.getUint32(4,false);
      bitDepth=data[8]!;colorType=data[9]!;interlace=data[12]!;
    }else if(type==='PLTE'){
      palette=data.slice();
    }else if(type==='IDAT'){
      compressed.push(data);
    }else if(type==='IEND'){
      break;
    }
    offset+=12+length;
  }
  if(
    width<=0||height<=0||bitDepth!==8||colorType!==3||interlace!==0
    ||!palette||palette.length===0||compressed.length===0
  )throw new Error('Unsupported native indexed PNG');
  const compressedLength=compressed.reduce((sum,part)=>sum+part.length,0);
  const joined=new Uint8Array(compressedLength);
  let joinedOffset=0;
  for(const part of compressed){
    joined.set(part,joinedOffset);joinedOffset+=part.length;
  }
  const stream=new Blob([joined]).stream().pipeThrough(
    new DecompressionStream('deflate')
  );
  const raw=new Uint8Array(await new Response(stream).arrayBuffer());
  const stride=width;
  if(raw.length<height*(stride+1))throw new Error('Truncated PNG scanlines');
  const indices=new Uint8Array(width*height);
  let sourceOffset=0;
  for(let row=0;row<height;row++){
    const filter=raw[sourceOffset++]!;
    const rowOffset=row*stride;
    const previous=rowOffset-stride;
    for(let column=0;column<stride;column++){
      const value=raw[sourceOffset++]!;
      const left=column>0?indices[rowOffset+column-1]!:0;
      const above=row>0?indices[previous+column]!:0;
      const aboveLeft=row>0&&column>0?indices[previous+column-1]!:0;
      let predictor=0;
      if(filter===1)predictor=left;
      else if(filter===2)predictor=above;
      else if(filter===3)predictor=Math.trunc((left+above)/2);
      else if(filter===4)predictor=paeth(left,above,aboveLeft);
      else if(filter!==0)throw new Error(`Unsupported PNG filter ${filter}`);
      indices[rowOffset+column]=(value+predictor)&255;
    }
  }
  return {width,height,indices,palette};
}
