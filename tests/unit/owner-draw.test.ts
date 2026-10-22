import {expect,it} from 'vitest';
import {
  nativeDrawEquipmentListItem,nativeDrawTiledBackground40ad27,
  nativeInitializeTileObject40ac82,nativeResetTileObject40b830,
  nativeCleanupTile409caa,nativePrepareTile40a83b,
  nativeInitializeTileSurface40979d,nativeTileSourceHeight409c11,
  nativeApplyTileColor40aa39,nativeTilePaletteMismatch,
  nativeTilePaletteSize409eec,nativeDrawTileCell40a1c2,
  nativeTileBitmapByteSize409c47,nativeTilePixels40a4a2,
  nativeCreateTileBitmap409b6d,nativeCreateTileDibBitmap409b08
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
    expandPalette:(_tile,start,count)=>
      calls.push(`expand:${start}:${count}`),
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
  expect(calls.slice(0,9)).toEqual([
    'resource:1abc0','ptr:0','allocate:1064','source:4660',
    'allocate:2304','expand:174:72','bitmap:96:96','select','fill'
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
});
