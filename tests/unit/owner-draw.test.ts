import {expect,it} from 'vitest';
import {
  nativeDrawEquipmentListItem,nativeDrawTiledBackground40ad27,
  nativeInitializeTileObject40ac82,nativeResetTileObject40b830,
  nativeCleanupTile409caa,nativePrepareTile40a83b,
  nativeInitializeTileSurface40979d,nativeTileSourceHeight409c11,
  nativeApplyTileColor40aa39,nativeTilePaletteMismatch,
  nativeTilePaletteSize409eec,nativeDrawTileCell40a1c2,
  nativeTileBitmapByteSize409c47,nativeTilePixels40a4a2,
  nativeCreateTileBitmap409b6d,nativeCreateTileDibBitmap409b08,
  nativeDetachTileBitmap4096f2,nativeLoadTileResource40971d,
  nativeResizeTileRows40995f,nativeCreateTilePalette409d6e,
  nativeApplyTilePalette409f80,nativeStretchTile40a154,
  nativeDrawTileCellEx40a28b,nativeCleanupTile40b890,
  nativeDestroyTile40acbc,type NativeTileObject
} from '../../src/native/functions/ownerDraw';

function gbkText(bytes:number[]):Uint8Array{
  return Uint8Array.from(bytes);
}

it('initializes native tile objects at 0x40B830 and 0x40AC82',()=>{
  const tile={bytes:new Uint8Array(0x38).fill(0xff)};
  nativeResetTileObject40b830(tile);
  expect(tile.bytes.slice(0,28).every(value=>value===0)).toBe(true);
  expect(tile.bytes[28]).toBe(0xff);
  nativeInitializeTileObject40ac82(tile,2,5);
  const data=new DataView(tile.bytes.buffer);
  expect([
    data.getUint32(0x20,true),data.getUint32(0x24,true),
    data.getUint32(0x28,true)
  ]).toEqual([0,96,240]);
});

it('preserves 0x40AD27 modulo and tiled blit order',()=>{
  const tile={bytes:new Uint8Array(0x38)};
  nativeInitializeTileObject40ac82(tile,2,5);
  const mode={bytes:new Uint8Array(4)};
  new DataView(mode.bytes.buffer).setUint32(0,1,true);
  const calls:string[]=[];
  expect(nativeDrawTiledBackground40ad27(
    tile,'dest',3,{left:-1,top:-2,right:100,bottom:50},
    {x:4,y:7},0,mode,{
      createCompatibleContext:()=> 'source',
      prepareTile:()=>true,
      blitTile:(
        _context,_x,_y,width,height,sourceX,sourceY
      )=>calls.push(`${width}:${height}:${sourceX}:${sourceY}`)
    }
  )).toBe(1);
  expect(calls[0]).toBe('93:52:3:5');
  expect(calls[1]).toBe('8:52:0:5');
});

it('checks 0x40A79D tile palette bytes against indexed source rows',()=>{
  const source=new Uint8Array((0xae+0x48)*4+4);
  const tile={bytes:new Uint8Array(0x34+0x48*3)};
  for(let index=0;index<0x48;index++){
    const sourceOffset=(0xae+index)*4;
    source[sourceOffset-2]=index&255;
    source[sourceOffset]=index+1;
    source[sourceOffset-1]=index+2;
    const tileOffset=0x34+index*3;
    tile.bytes[tileOffset]=index;
    tile.bytes[tileOffset+1]=index+1;
    tile.bytes[tileOffset+2]=index+2;
  }
  const expansion={
    drawMode:7,shift:0,source,sourceBase:0
  };
  expect(nativeTilePaletteMismatch(tile,expansion)).toBe(0);
  tile.bytes[0x34+5*3+1]^=1;
  expect(nativeTilePaletteMismatch(tile,expansion)).toBe(1);
});

it('cleans 0x409CAA tile pointers, aux storage and GDI objects',()=>{
  const tile={bytes:new Uint8Array(0x38)};
  const data=new DataView(tile.bytes.buffer);
  data.setUint32(0,11,true);data.setUint32(4,12,true);
  data.setUint32(8,19,true);
  data.setUint32(0x18,1,true);data.setUint32(0x0c,13,true);
  data.setUint32(0x10,14,true);data.setUint32(0x14,15,true);
  const calls:string[]=[];
  nativeCleanupTile409caa(tile,{
    releasePointer:(pointer)=>calls.push(`ptr:${pointer}`),
    deleteObject:(object)=>calls.push(`delete:${object}`)
  });
  expect(calls).toEqual([
    'ptr:12','ptr:11','ptr:19','delete:13','delete:14','delete:15'
  ]);
  expect([...tile.bytes.slice(0,8)]).toEqual(Array(8).fill(0));
});

it('reads signed 0x409C11 DIB height as an absolute value',()=>{
  const header={bytes:new Uint8Array(0x10)};
  new DataView(header.bytes.buffer).setInt32(8,-48,true);
  expect(nativeTileSourceHeight409c11({header})).toBe(48);
  expect(nativeTileSourceHeight409c11({})).toBe(0);
});

it('derives 0x409EEC palette size from bit depth or explicit count',()=>{
  const info=new Uint8Array(0x28);
  const tile={bytes:new Uint8Array(1),info,pixels:new Uint8Array(1)};
  new DataView(info.buffer).setUint16(0x0e,8,true);
  expect(nativeTilePaletteSize409eec(tile)).toBe(256);
  new DataView(info.buffer).setUint32(0x20,17,true);
  expect(nativeTilePaletteSize409eec(tile)).toBe(17);
  expect(nativeTilePaletteSize409eec({bytes:new Uint8Array(1)})).toBe(0);
});

it('remaps low-depth 0x40AA39 tile colors through 0x4306AA',()=>{
  const tile={bytes:new Uint8Array(0x38),pixels:new Uint8Array(48*48)};
  new DataView(tile.bytes.buffer).setUint32(0x18,1,true);
  const indexed={drawMode:7,shift:0,
    source:new Uint8Array((0x13)*4+4),sourceBase:0};
  indexed.source[(0x12)*4-2]=0x20;
  const calls:string[]=[];
  expect(nativeApplyTileColor40aa39(tile,0x123456,2,indexed,{
    paletteBytes:()=>new Uint8Array(0x300),
    depthHost:()=>({
      createDisplayDC:()=> 'dc',
      deviceCaps:()=>8,
      deleteDC:()=>{}
    }),
    remapPixels:(_tile,width,height,c0,c1,c2,transparent,mode)=>{
      calls.push(`${width}:${height}:${c0}:${c1}:${c2}:${transparent}:${mode}`);
    }
  })).toBe(1);
  expect(calls).toEqual(['48:48:86:52:18:22:2']);
});

it('scales high-depth 0x40AA39 DIB palette entries in place',()=>{
  const tile={bytes:new Uint8Array(0x38),info:new Uint8Array(0x428),
    pixels:new Uint8Array(1)};
  new DataView(tile.bytes.buffer).setUint32(0x18,1,true);
  const header=new DataView(tile.info.buffer);
  header.setUint16(0x0e,8,true);
  tile.info.set([16,32,48],0x80);
  tile.info.set([16,32,48],0x28);
  const indexed={drawMode:7,shift:0,
    source:new Uint8Array((0x13)*4+4),sourceBase:0};
  indexed.source[(0x12)*4-2]=0;
  expect(nativeApplyTileColor40aa39(tile,0x123456,0,indexed,{
    paletteBytes:()=>new Uint8Array(0x300),
    depthHost:()=>({
      createDisplayDC:()=> 'dc',deviceCaps:()=>16,deleteDC:()=>{}
    }),
    remapPixels:()=>{throw new Error('must not remap');}
  })).toBe(1);
  expect([...tile.info.slice(0x28,0x2c)]).toEqual([0x12,0x34,0x56,0]);
});

it('preserves 0x40AA39 palette-flag channel order and the 0x0E threshold',()=>{
  const tile={bytes:new Uint8Array(0x38),pixels:new Uint8Array(48*48)};
  new DataView(tile.bytes.buffer).setUint32(0x18,1,true);
  const indexed={
    drawMode:7,shift:0,
    source:new Uint8Array(0x13*4+4),sourceBase:0
  };
  const thresholdOffset=0x12*4-2;
  const calls:string[]=[];
  const host={
    paletteBytes:()=>Uint8Array.from([1,2,3]),
    depthHost:()=>({
      createDisplayDC:()=> 'dc',deviceCaps:()=>8,deleteDC:()=>{}
    }),
    remapPixels:(
      _tile:NativeTileObject,width:number,height:number,
      channel0:number,channel1:number,channel2:number,
      transparent:number,mode:number
    )=>calls.push(
      `${width}:${height}:${channel0}:${channel1}:${channel2}:${transparent}:${mode}`
    )
  };
  indexed.source[thresholdOffset]=0x0e;
  expect(nativeApplyTileColor40aa39(
    tile,0x01000000,5,indexed,host
  )).toBe(0);
  expect(calls).toEqual([]);
  indexed.source[thresholdOffset]=0x0f;
  expect(nativeApplyTileColor40aa39(
    tile,0x01000000,5,indexed,host
  )).toBe(1);
  expect(calls).toEqual(['48:48:32:48:16:22:5']);
});

it('truncates 0x40AA39 palette-flag channels to the native char width',()=>{
  const info=new Uint8Array(0x88);
  info.set([6,0,0],0x80);
  info.set([1,2,3],0x28);
  new DataView(info.buffer).setUint32(0x20,1,true);
  const tile={bytes:new Uint8Array(0x38),info,pixels:new Uint8Array(1)};
  new DataView(tile.bytes.buffer).setUint32(0x18,1,true);
  const indexed={drawMode:7,shift:0,
    source:new Uint8Array(0x13*4+4),sourceBase:0};
  indexed.source[0x12*4-2]=0x0f;
  const palette=Uint8Array.from([0x1f,0x20,0x2a]);
  const calls:string[]=[];
  expect(nativeApplyTileColor40aa39(tile,0x01000000,3,indexed,{
    paletteBytes:()=>palette,
    depthHost:()=>({
      createDisplayDC:()=> 'dc',deviceCaps:()=>8,deleteDC:()=>{}
    }),
    remapPixels:(
      _tile,_width,_height,channel0,channel1,channel2,_transparent,_mode
    )=>calls.push(`${channel0}:${channel1}:${channel2}`)
  })).toBe(1);
  expect(calls).toEqual(['0:160:240']);
  expect(nativeApplyTileColor40aa39(tile,0x01000000,3,indexed,{
    paletteBytes:()=>palette,
    depthHost:()=>({
      createDisplayDC:()=> 'dc',deviceCaps:()=>9,deleteDC:()=>{}
    }),
    remapPixels:()=>{throw new Error('must not remap');}
  })).toBe(1);
  expect([...info.slice(0x28,0x2c)]).toEqual([240,160,0,0]);
});

it('uses 0x40AA39 low-depth fallback for an invalid tile or zero palette total',()=>{
  const indexed={drawMode:7,shift:0,
    source:new Uint8Array(0x12*4+4),sourceBase:0};
  indexed.source[0x12*4-2]=0x0f;
  const calls:string[]=[];
  const remapHost={
    paletteBytes:()=>new Uint8Array(0x300),
    depthHost:()=>({
      createDisplayDC:()=> 'dc',deviceCaps:()=>16,deleteDC:()=>{}
    }),
    remapPixels:(
      _tile:NativeTileObject,width:number,height:number,
      channel0:number,channel1:number,channel2:number
    )=>calls.push(`${width}:${height}:${channel0}:${channel1}:${channel2}`)
  };
  const invalidTile={
    bytes:new Uint8Array(0x38),pixels:new Uint8Array(1)
  };
  expect(nativeApplyTileColor40aa39(
    invalidTile,0x123456,2,indexed,remapHost
  )).toBe(1);
  expect(calls).toEqual(['48:48:86:52:18']);

  const zeroTotal={bytes:new Uint8Array(0x38),info:new Uint8Array(0x428),
    pixels:new Uint8Array(1)};
  new DataView(zeroTotal.bytes.buffer).setUint32(0x18,1,true);
  new DataView(zeroTotal.info.buffer).setUint16(0x0e,8,true);
  expect(nativeApplyTileColor40aa39(
    zeroTotal,0x123456,2,indexed,remapHost
  )).toBe(0);
  expect(calls).toHaveLength(1);
});

it('caps 0x40AA39 DIB channels and loops over only the low-word count',()=>{
  const count=0x10002;
  const info=new Uint8Array(0x28+count*4);
  const header=new DataView(info.buffer);
  header.setUint16(0x0e,8,true);
  header.setUint32(0x20,count,true);
  info.set([10,20,30],0x80);
  info.set([60,60,60],0x28);
  info.set([0xff,0xff,0xff],0x2c);
  info.set([1,2,3],0x30);
  const tile={
    bytes:new Uint8Array(0x38),info,pixels:new Uint8Array(1)
  };
  new DataView(tile.bytes.buffer).setUint32(0x18,1,true);
  const indexed={drawMode:7,shift:0,
    source:new Uint8Array(0x13*4+4),sourceBase:0};
  expect(nativeApplyTileColor40aa39(tile,0x102030,0,indexed,{
    paletteBytes:()=>new Uint8Array(0x300),
    depthHost:()=>({
      createDisplayDC:()=> 'dc',deviceCaps:()=>9,deleteDC:()=>{}
    }),
    remapPixels:()=>{throw new Error('must not remap');}
  })).toBe(1);
  expect([...info.slice(0x28,0x34)]).toEqual([
    48,96,144,0,204,255,255,0,1,2,3,0
  ]);
});

it('computes 0x409C47 and mirrors positive-height rows for 0x40A4A2',()=>{
  const info=new Uint8Array(0x428);
  const header=new DataView(info.buffer);
  header.setInt32(4,6,true);header.setInt32(8,3,true);
  header.setUint16(0x0c,1,true);header.setUint16(0x0e,8,true);
  header.setUint32(0x14,18,true);
  const pixels=Uint8Array.from({length:18},(_,index)=>index+1);
  const tile={bytes:new Uint8Array(0x38),info,pixels};
  const data=new DataView(tile.bytes.buffer);
  data.setUint32(0,0x1000,true);data.setUint32(4,0x2000,true);
  expect(nativeTileBitmapByteSize409c47(tile)).toBe(18);
  const calls:string[]=[];
  const host={
    allocate:(size:number)=>{
      calls.push(`allocate:${size}`);
      return {handle:0x900,bytes:new Uint8Array(size)};
    },
    free:(handle:unknown)=>calls.push(`free:${String(handle)}`),
    showError:()=>calls.push('error')
  };
  expect(nativeTilePixels40a4a2(tile,0,host)).toBe(pixels);
  expect(calls).toEqual([]);
  expect([...nativeTilePixels40a4a2(tile,1,host)!]).toEqual([
    13,14,15,16,17,18,7,8,9,10,11,12,1,2,3,4,5,6
  ]);
  expect(calls).toEqual(['free:0','allocate:18']);
  expect(data.getUint32(8,true)).toBe(0x900);
  header.setInt32(8,-3,true);
  expect(nativeTilePixels40a4a2(tile,1,host)).toBe(pixels);
});

it('builds 0x409B6D CreateBitmap input from native rows',()=>{
  const info=new Uint8Array(0x428);
  const header=new DataView(info.buffer);
  header.setInt32(4,6,true);header.setInt32(8,3,true);
  header.setUint16(0x0c,1,true);header.setUint16(0x0e,8,true);
  header.setUint32(0x14,18,true);
  const pixels=Uint8Array.from({length:18},(_,index)=>index+1);
  const tile={bytes:new Uint8Array(0x38),info,pixels};
  const data=new DataView(tile.bytes.buffer);
  data.setUint32(0,0x1000,true);data.setUint32(4,0x2000,true);
  data.setUint32(0x10,0x111,true);
  const calls:string[]=[];
  expect(nativeCreateTileBitmap409b6d(tile,{
    allocate:(size:number)=>{
      calls.push(`allocate:${size}`);
      return {handle:0x900,bytes:new Uint8Array(size)};
    },
    free:(handle:unknown)=>calls.push(`free:${String(handle)}`),
    showError:()=>calls.push('error'),
    deleteObject:(object:unknown)=>calls.push(`delete:${String(object)}`),
    createBitmap:(w,h,planes,bits,source)=>{
      calls.push(`bitmap:${w}:${h}:${planes}:${bits}:${source[0]}`);
      return 0x700;
    }
  })).toBe(0x700);
  expect(calls).toEqual([
    'delete:273','free:0','allocate:18','bitmap:6:3:1:8:13','free:2304'
  ]);
  expect(data.getUint32(0x10,true)).toBe(0x700);
});

it('builds 0x409B08 CreateDIBitmap input with the source DIB',()=>{
  const info=new Uint8Array(0x428);
  const pixels=Uint8Array.from([1,2,3]);
  const tile={bytes:new Uint8Array(0x38),info,pixels};
  const data=new DataView(tile.bytes.buffer);
  data.setUint32(0,0x1000,true);data.setUint32(4,0x2000,true);
  data.setUint32(0x10,0x111,true);
  const calls:string[]=[];
  expect(nativeCreateTileDibBitmap409b08(tile,'dc',{
    deleteObject:(object:unknown)=>calls.push(`delete:${String(object)}`),
    createDibBitmap:(dc,header,source)=>{
      calls.push(
        `dib:${String(dc)}:${String(header===info)}:${source[0]}`
      );
      return 0x708;
    }
  })).toBe(0x708);
  expect(calls).toEqual(['delete:273','dib:dc:true:1']);
  expect(data.getUint32(0x10,true)).toBe(0x708);
});

it('detaches 0x4096F2 bitmap ownership before native cleanup',()=>{
  const tile={bytes:new Uint8Array(0x38)};
  const data=new DataView(tile.bytes.buffer);
  data.setUint32(0x0c,0x601,true);
  data.setUint32(0x10,0x602,true);
  data.setUint32(0x14,0x603,true);
  const calls:string[]=[];
  expect(nativeDetachTileBitmap4096f2(tile,{
    releasePointer:(pointer)=>calls.push(`free:${String(pointer)}`),
    deleteObject:(object)=>calls.push(`delete:${String(object)}`)
  })).toBe(0x602);
  expect(calls).toEqual(['free:0','delete:1537','delete:1539']);
  expect(data.getUint32(0x10,true)).toBe(0);
});

it('destroys 0x40ACBC GDI state before 0x40B890 tile cleanup',()=>{
  const tile:NativeTileObject={bytes:new Uint8Array(0x38)};
  const data=new DataView(tile.bytes.buffer);
  data.setUint32(0x0c,0x601,true);
  data.setUint32(0x10,0x602,true);
  data.setUint32(0x14,0x603,true);
  data.setUint32(0x20,0x604,true);
  const calls:string[]=[];
  nativeDestroyTile40acbc(tile,'display',{
    deleteDC:(dc)=>calls.push(`dc:${String(dc)}`),
    releasePointer:(pointer)=>calls.push(`free:${String(pointer)}`),
    deleteObject:(object)=>calls.push(`delete:${String(object)}`)
  });
  expect(calls).toEqual([
    'dc:display','delete:1540','free:0',
    'delete:1537','delete:1538','delete:1539'
  ]);
  expect(data.getUint32(0x20,true)).toBe(0x604);
  expect([
    data.getUint32(0,true),data.getUint32(4,true),
    data.getUint32(0x0c,true),data.getUint32(0x10,true),
    data.getUint32(0x14,true),data.getUint32(0x18,true)
  ]).toEqual([0,0,0,0,0,0]);
});

it('keeps 0x40B890 as the native cleanup wrapper',()=>{
  const tile:NativeTileObject={bytes:new Uint8Array(0x38)};
  new DataView(tile.bytes.buffer).setUint32(0x14,0x603,true);
  const calls:string[]=[];
  nativeCleanupTile40b890(tile,{
    releasePointer:(pointer)=>calls.push(`free:${String(pointer)}`),
    deleteObject:(object)=>calls.push(`delete:${String(object)}`)
  });
  expect(calls).toEqual(['free:0','delete:1539']);
});

it('loads 0x40971D bitmap resource headers and palette-relative pixels',()=>{
  const data=new Uint8Array(0x430);
  const view=new DataView(data.buffer);
  view.setUint32(4,3,true);view.setInt32(8,-2,true);
  view.setUint16(0x0e,8,true);view.setUint32(0x14,8,true);
  view.setUint32(0x20,0x100,true);
  data.fill(0x5a,0x428-0x10);
  const tile:NativeTileObject={bytes:new Uint8Array(0x38)};
  let loaded=0;
  expect(nativeLoadTileResource40971d(tile,'module',0x91ab,{
    releasePointer:()=>{},
    deleteObject:()=>{},
    loadBitmapResource:(module,id)=>{
      loaded++;
      expect(module).toBe('module');expect(id).toBe(0x91ab);
      return {data,infoHandle:0x991, pixelHandle:0x992};
    }
  })).toBe(true);
  expect(loaded).toBe(1);
  expect(tile.info).toBe(data);
  expect(tile.pixels?.byteOffset).toBe(data.byteOffset+0x28+0x100*4);
  const raw=new DataView(tile.bytes.buffer);
  expect([raw.getUint32(0,true),raw.getUint32(4,true)]).toEqual([
    0x991,0x992
  ]);
});

it('resizes 0x40995F DIB rows with four-byte source alignment',()=>{
  const info=new Uint8Array(0x428);
  const header=new DataView(info.buffer);
  header.setUint16(0x0e,8,true);header.setUint32(0x14,8,true);
  const tile:NativeTileObject={bytes:new Uint8Array(0x38),info};
  new DataView(tile.bytes.buffer).setUint32(0x18,1,true);
  expect(nativeResizeTileRows40995f(
    tile,Uint8Array.from([1,2,3,4,5,6,7,8]),4,2,
    {
      allocate:(size)=>({handle:0x900,bytes:new Uint8Array(size)}),
      free:()=>{}
    }
  )).toBe(1);
  expect([...tile.pixels!]).toEqual([1,2,3,4,5,6,7,8]);
  expect([
    header.getInt32(4,true),header.getInt32(8,true),
    header.getUint32(0x14,true)
  ]).toEqual([4,-2,8]);
});

it('builds 0x409D6E LOGPALETTE entries in native RGB order',()=>{
  const info=new Uint8Array(0x428);
  new DataView(info.buffer).setUint32(0x20,2,true);
  info.set([0x30,0x20,0x10,0,0x60,0x50,0x40,0],0x28);
  const tile={bytes:new Uint8Array(0x38),info,pixels:new Uint8Array(1)};
  let entries:Uint8Array|undefined;
  const calls:string[]=[];
  expect(nativeCreateTilePalette409d6e(tile,'dc',{
    allocate:(size)=>({handle:0x700,bytes:new Uint8Array(size)}),
    free:(handle)=>calls.push(`free:${String(handle)}`),
    createHalftonePalette:()=>0,
    createPalette:(bytes)=>{
      entries=bytes.slice();calls.push('palette');return 0x500;
    },
    selectPalette:()=>0,
    realizePalette:()=>0
  })).toBe(1);
  expect(calls).toEqual(['palette','free:1792']);
  expect([...entries!]).toEqual([
    0,3,2,0,0x10,0x20,0x30,0,0x40,0x50,0x60,0
  ]);
  expect(new DataView(tile.bytes.buffer).getUint32(0x0c,true)).toBe(0x500);
});

it('selects and realizes native tile palettes through 0x409F80',()=>{
  const info=new Uint8Array(0x428);
  const tile={bytes:new Uint8Array(0x38),info,pixels:new Uint8Array(1)};
  new DataView(tile.bytes.buffer).setUint32(0x0c,0x500,true);
  const calls:string[]=[];
  expect(nativeApplyTilePalette409f80(tile,'dc',{
    createDisplayDC:()=> 'display',deviceCaps:()=>8,
    deleteDC:()=>calls.push('delete-display'),
    allocate:()=>({handle:0,bytes:new Uint8Array(0)}),
    free:()=>{},
    createHalftonePalette:()=>0,
    createPalette:()=>0,
    selectPalette:(dc,palette,background)=>
      calls.push(`select:${String(dc)}:${String(palette)}:${background}`),
    realizePalette:(dc)=>{calls.push(`realize:${String(dc)}`);return 7;}
  })).toBe(7);
  expect(calls).toEqual(['select:dc:1280:0','realize:dc']);
});

it('dispatches native tile stretches by display depth',()=>{
  const info=new Uint8Array(0x428);
  const header=new DataView(info.buffer);
  header.setInt32(4,4,true);header.setInt32(8,-2,true);
  header.setUint16(0x0c,1,true);header.setUint16(0x0e,8,true);
  header.setUint32(0x14,8,true);
  const tile={
    bytes:new Uint8Array(0x38),info,pixels:Uint8Array.from([1,2,3,4,5,6,7,8])
  };
  const data=new DataView(tile.bytes.buffer);
  data.setUint32(0,0x1000,true);data.setUint32(4,0x2000,true);
  const calls:string[]=[];
  const host={
    createDisplayDC:()=> 'display',
    deviceCaps:()=>8,
    deleteDC:(dc:unknown)=>calls.push(`delete-dc:${String(dc)}`),
    allocate:(size:number)=>({handle:0x900,bytes:new Uint8Array(size)}),
    free:()=>{},
    showError:()=>{},
    createBitmap:()=>0x700,
    deleteObject:()=>{},
    createCompatibleDC:()=> 'source',
    selectObject:()=>{},
    setStretchBltMode:(_dc:unknown,mode:number)=>calls.push(`mode:${mode}`),
    stretchDibBits:(
      _dc:unknown,_x:number,_y:number,w:number,h:number,
      _sx:number,_sy:number,sw:number,sh:number,source:Uint8Array
    )=>calls.push(`dib:${w}:${h}:${sw}:${sh}:${source[0]}`),
    stretchBlt:(
      _dc:unknown,_x:number,_y:number,w:number,h:number,
      _source:unknown,_sx:number,_sy:number,sw:number,sh:number
    )=>calls.push(`bitmap:${w}:${h}:${sw}:${sh}`),
    createHalftonePalette:()=>0,
    createPalette:()=>0,
    selectPalette:()=>0,
    realizePalette:()=>0
  };
  expect(nativeStretchTile40a154(
    tile,'dest',10,20,-1,-1,host
  )).toBe(1);
  expect(data.getUint32(0x10,true)).toBe(0x700);
  expect(calls).toEqual([
    'mode:3','bitmap:4:2:4:2','delete-dc:source'
  ]);
  calls.length=0;
  header.setUint16(0x0e,4,true);
  expect(nativeStretchTile40a154(
    tile,'dest',10,20,-1,-1,host
  )).toBe(1);
  expect(calls).toEqual(['mode:3','dib:4:2:4:2:1']);
});

it('draws 0x40A28B ImageList DrawEx with native color argument order',()=>{
  const info=new Uint8Array(0x428);
  const header=new DataView(info.buffer);
  header.setInt32(4,5,true);header.setInt32(8,-3,true);
  const tile={bytes:new Uint8Array(0x38),info};
  const data=new DataView(tile.bytes.buffer);
  data.setUint32(0x10,0x801,true);data.setUint32(0x14,0x803,true);
  const calls:string[]=[];
  expect(nativeDrawTileCellEx40a28b(
    tile,'dc',7,8,0x10203,0x40506,0x20,3,{
      createImageList:(w,h,flags,initial,grow)=>{
        calls.push(`create:${w}:${h}:${flags}:${initial}:${grow}`);
        return 'list';
      },
      addToImageList:(list,color,mask)=>
        calls.push(`add:${String(list)}:${String(color)}:${String(mask)}`),
      drawImageListEx:(list,index,dc,x,y,w,h,background,foreground,flags)=>
        calls.push(
          `draw-ex:${String(list)}:${index}:${String(dc)}:${x}:${y}:`
          +`${w}:${h}:${background}:${foreground}:${flags}`
        ),
      destroyImageList:(list)=>calls.push(`destroy:${String(list)}`),
      showError:()=>calls.push('error'),
      colorBitmapHost:()=>{throw new Error('unexpected color bitmap');},
      maskHost:()=>{throw new Error('unexpected mask');}
    }
  )).toBe(1);
  expect(calls).toEqual([
    'create:5:3:255:1:1','add:list:2049:2051',
    'draw-ex:list:0:dc:7:8:0:0:263430:66051:32','destroy:list'
  ]);
});

it('generates the 0x40A58A mask and draws through 0x40A1C2',()=>{
  const info=new Uint8Array(0x428);
  const header=new DataView(info.buffer);
  header.setInt32(4,5,true);header.setInt32(8,-3,true);
  header.setUint16(0x0c,1,true);header.setUint16(0x0e,8,true);
  header.setUint32(0x14,24,true);
  const pixels=Uint8Array.from([
    0,1,2,3,4,0,0,0,
    5,6,7,8,9,0,0,0,
    10,11,12,13,14,0,0,0
  ]);
  const tile={bytes:new Uint8Array(0x38),info,pixels};
  const data=new DataView(tile.bytes.buffer);
  data.setUint32(0,0x800,true);data.setUint32(4,0x801,true);
  const calls:string[]=[];
  expect(nativeDrawTileCell40a1c2(tile,'dc',7,8,3,1,{
    createImageList:(w,h,flags,initial,grow)=>{
      calls.push(`create:${w}:${h}:${flags}:${initial}:${grow}`);
      return 'image-list';
    },
    addToImageList:()=>calls.push('add'),
    drawImageList:()=>calls.push('draw'),
    destroyImageList:()=>calls.push('destroy'),
    showError:()=>calls.push('error'),
    colorBitmapHost:()=>({
      createDisplayDC:()=> 'display',
      deviceCaps:()=>8,
      deleteDC:()=>calls.push('delete-display'),
      allocate:(size:number)=>({
        handle:0x900,bytes:new Uint8Array(size)
      }),
      free:()=>{},
      showError:()=>calls.push('color-error'),
      deleteObject:()=>{},
      createBitmap:(w:number,h:number,planes:number,bits:number,source:Uint8Array)=>{
        calls.push(`color-bitmap:${w}:${h}:${planes}:${bits}:${source[0]}`);
        return 0x700;
      },
      createDibBitmap:()=>0x700
    }),
    maskHost:()=>({
      allocate:(size:number)=>({
        handle:0x800,bytes:new Uint8Array(size)
      }),
      free:()=>{},
      showError:()=>calls.push('mask-error'),
      createMonoBitmap:(w:number,h:number,bits:Uint8Array)=>{
        calls.push(`mask:${w}:${h}:${bits[0]}`);
        return 0x701;
      }
    })
  })).toBe(1);
  expect(calls).toEqual([
    'create:5:3:255:1:1','color-bitmap:5:3:1:8:0','delete-display',
    'mask:5:3:16','add','draw','destroy'
  ]);
  expect(new DataView(tile.bytes.buffer).getUint32(0x10,true)).toBe(0x700);
  expect(new DataView(tile.bytes.buffer).getUint32(0x14,true)).toBe(0x701);
});

it('builds the 0x40979D DIB header, palette and row padding',()=>{
  const tile={bytes:new Uint8Array(0x38)};
  const allocations:Array<{handle:number;bytes:Uint8Array}>=[];
  const calls:string[]=[];
  const source=Uint8Array.from({length:15},(_,index)=>index);
  const host={
    allocate:(size:number)=>{
      const allocation={handle:0x500+size,bytes:new Uint8Array(size)};
      allocations.push(allocation);return allocation;
    },
    free:(handle:unknown)=>calls.push(`free:${String(handle)}`),
    releasePointer:(pointer:unknown)=>calls.push(`ptr:${String(pointer)}`),
    deleteObject:(object:unknown)=>calls.push(`delete:${String(object)}`),
    paletteBytes:()=>Uint8Array.from(
      {length:0x300},(_,index)=>index&0xff
    ),
    showError:()=>calls.push('error')
  };
  expect(nativeInitializeTileSurface40979d(tile,0x1234,5,3,{
    ...host,readSource:(pointer)=>{
      expect(pointer).toBe(0x1234);return source;
    }
  })).toBe(1);
  const info=allocations[0]!.bytes;
  const header=new DataView(info.buffer);
  expect(header.getInt32(4,true)).toBe(5);
  expect(header.getInt32(8,true)).toBe(-3);
  expect(header.getUint16(0x0e,true)).toBe(8);
  expect(header.getUint32(0x14,true)).toBe(24);
  expect([...info.slice(0x28,0x2c)]).toEqual([0,32,16,0]);
  expect([...allocations[1]!.bytes]).toEqual([
    0,1,2,3,4,0,0,0,
    5,6,7,8,9,0,0,0,
    10,11,12,13,14,0,0,0
  ]);
  expect(new DataView(tile.bytes.buffer).getUint32(0x18,true)).toBe(1);
});

it('prepares 0x40A83B tiles with native loop and cleanup order',()=>{
  const tile={bytes:new Uint8Array(0x34+0x48*3)};
  const data=new DataView(tile.bytes.buffer);
  data.setUint32(0x24,96,true);data.setUint32(0x28,96,true);
  data.setUint32(0x2c,0,true);data.setUint32(0x30,0,true);
  const mode={bytes:new Uint8Array(4)};
  new DataView(mode.bytes.buffer).setUint32(0,1,true);
  const expansion={drawMode:7,shift:0,
    source:new Uint8Array((0xae+0x48)*4+4),sourceBase:0};
  const calls:string[]=[];
  expect(nativePrepareTile40a83b(tile,'dc',3,1,mode,expansion,{
    resourcePointer:(selector)=>{
      calls.push(`resource:${selector.toString(16)}`);return 0x1234;
    },
    readSource:(pointer)=>{
      calls.push(`source:${pointer}`);return new Uint8Array(48*48);
    },
    tileColorHost:()=>({
      paletteBytes:()=>new Uint8Array(0x300).fill(1),
      depthHost:()=>({
        createDisplayDC:()=> 'dc',deviceCaps:()=>16,deleteDC:()=>{}
      }),
      remapPixels:()=>{}
    }),
    createCompatibleBitmap:(_dc,w,h)=>{
      calls.push(`bitmap:${w}:${h}`);return 0x777;
    },
    selectObject:()=>calls.push('select'),
    fillRect:()=>{
      calls.push('fill');return 'brush';
    },
    deleteObject:(object)=>calls.push(`delete:${String(object)}`),
    tileImageHost:()=>({
      createImageList:()=> 'image-list',
      addToImageList:()=>calls.push('add-cell'),
      drawImageList:(_list,_index,_dc,x,y)=>{
        calls.push(`draw-cell:${x}:${y}`);
      },
      destroyImageList:()=>calls.push('destroy-cell'),
      showError:()=>calls.push('error-cell'),
      colorBitmapHost:()=>({
        createDisplayDC:()=> 'display',
        deviceCaps:()=>8,
        deleteDC:()=>{},
        allocate:(size:number)=>({
          handle:0x804,bytes:new Uint8Array(size)
        }),
        free:()=>{},
        showError:()=>calls.push('color-error'),
        deleteObject:()=>{},
        createBitmap:()=>0x801,
        createDibBitmap:()=>0x801
      }),
      maskHost:()=>({
        allocate:(size:number)=>({
          handle:0x802,bytes:new Uint8Array(size)
        }),
        free:()=>{},
        showError:()=>calls.push('mask-error'),
        createMonoBitmap:()=>0x803
      })
    }),
    allocate:(size)=>{
      calls.push(`allocate:${size}`);
      return {handle:0x500+size,bytes:new Uint8Array(size)};
    },
    free:(handle)=>calls.push(`free:${String(handle)}`),
    releasePointer:(pointer)=>calls.push(`ptr:${String(pointer)}`),
    paletteBytes:()=>new Uint8Array(0x300).fill(1),
    showError:()=>calls.push('error')
  })).toBe(1);
  expect(calls.filter(value=>value.startsWith('draw-cell:')).length).toBe(4);
  expect(calls.slice(0,8)).toEqual([
    'resource:1abc0','ptr:0','allocate:1064','source:4660',
    'allocate:2304','bitmap:96:96','select','fill'
  ]);
  expect(calls).toContain('draw-cell:48:48');
  expect(calls.slice(-5)).toEqual([
    'ptr:3584','ptr:2344','ptr:0','delete:2049','delete:2051'
  ]);
});

it('draws 0x46A1A3 selected-row tile, texts and separator in order',()=>{
  const characterBytes=new Uint8Array(0x60);
  characterBytes.set(gbkText([0xb2,0xdc,0xb2,0xd9]),0x08);
  characterBytes[0x2b]=1;
  characterBytes[0x2c]=30;
  const character={bytes:characterBytes};
  const drawBytes=new Uint8Array(0x30);
  const drawData=new DataView(drawBytes.buffer);
  drawData.setUint32(8,3,true);
  drawData.setUint32(0x14,0x44a,true);
  drawData.setInt32(0x1c,0,true);
  drawData.setInt32(0x20,10,true);
  drawData.setInt32(0x24,100,true);
  drawData.setInt32(0x28,30,true);
  const mode={bytes:new Uint8Array(4)};
  new DataView(mode.bytes.buffer).setUint32(0,1,true);
  const tiles=[
    {bytes:new Uint8Array(0x38)},
    {bytes:new Uint8Array(0x38)}
  ] as const;
  nativeInitializeTileObject40ac82(tiles[0],2,5);
  nativeInitializeTileObject40ac82(tiles[1],2,5);
  const state={
    equipment:{
      dialog:0x1111,bytes:new Uint8Array(0xcc)
    },
    initialized:true,tiles,modeRecord:mode,
    palette:{bytes:new Uint8Array(4)},
    drawItem:()=>({bytes:drawBytes,context:0x500001})
  };
  const calls:string[]=[];
  const currentColor={value:1};
  const host={
    dialogItem:()=>0x44a,
    sendMessage:(_window:unknown,message:number,_w:number,lParam:unknown)=>{
      if(message===0x152){
        Object.assign(lParam as object,{
          left:10,top:15,right:110,bottom:35
        });
        return 1;
      }
      calls.push(`send:${message}`);
      if(message===0x157)return 1;
      if(message===0x15b)return 2;
      if(message===0x154)return 16;
      if(message===0x148)return 0x004a1b68;
      return 0;
    },
    recordAt:()=>character,
    cursorPosition:()=>({x:20,y:55}),
    isWindowEnabled:()=>true,
    pointInRect:(rect:{left:number;top:number;right:number;bottom:number},
      point:{x:number;y:number})=>
      point.x>=rect.left&&point.x<rect.right
      &&point.y>=rect.top&&point.y<rect.bottom,
    textExtent:(_context:unknown,text:string)=>({
      width:text=== '\u6700\u591a\u6b66\u5c06\u6570'?30:20,height:12
    }),
    createRectRegion:()=>({region:1}),
    selectClipRegion:()=>{},
    fillRect:()=>calls.push('fill'),
    createPen:(color:number)=>{
      calls.push(`pen:${color.toString(16)}`);return color;
    },
    selectObject:(_context:unknown,object:unknown)=>object,
    moveTo:(_context:unknown,x:number,y:number)=>calls.push(`move:${x}:${y}`),
    lineTo:(_context:unknown,x:number,y:number)=>calls.push(`line:${x}:${y}`),
    deleteObject:(object:unknown)=>calls.push(`delete:${String(object)}`),
    className:(index:number)=>`class-${index}`,
    textLength:(text:string)=>new TextEncoder().encode(text).length,
    setBackgroundMode:()=>{},
    textColor:()=>currentColor.value,
    setTextColor:(color:number)=>{
      currentColor.value=color;calls.push(`color:${color.toString(16)}`);
    },
    drawText:(
      _context:unknown,text:string,_length:number,
      _rect:unknown,_flags:number
    )=>calls.push(`text:${text}`),
    colorDepth:()=>16,
    paletteBytes:()=>new Uint8Array(0x300),
    createPalette:()=>0x900,
    selectPalette:()=>calls.push('palette'),
    realizePalette:()=>calls.push('realize'),
    destroyPalette:()=>{},
    initializeRecord:()=>{},
    finishConstruction:()=>{},
    appendCallback:()=>true,
    createCompatibleContext:()=> 'source',
    prepareTile:()=>true,
    blitTile:()=>calls.push('blit')
  };
  expect(nativeDrawEquipmentListItem(state,state.drawItem(),host)).toBe(0);
  expect(calls.slice(0,8)).toEqual([
    'send:343','palette','realize','send:347','send:340',
    'blit','blit','send:328'
  ]);
  expect(calls).toContain('text:\u66f9\u64cd');
  expect(calls).toContain('pen:c0c0c0');
  expect(calls).toContain('pen:ffffff');
  expect(calls.at(-3)).toBe('text:class-1');
  expect(calls.at(-1)).toBe('delete:[object Object]');

  let enabled=false;
  calls.length=0;
  host.isWindowEnabled=()=>enabled;
  expect(nativeDrawEquipmentListItem(state,state.drawItem(),host)).toBe(0);
  expect(calls).toContain('send:343');
  expect(calls).toContain('send:347');
  expect(calls).toContain('color:1000018');
});
