import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {
  nativeBlendIndexedAndDraw,nativeBlendIndexedPixels,nativeBuildPaletteLookup,
  nativeBuildDefaultPalette,
  nativeDarkenedColorPixel,
  nativeFlashColorPixel,nativePaletteColorIndex,nativeStatusColorPixel,
  nativeTintIndexedRectangle,
  nativeLoadPaletteResource,nativeUploadDisplayPalette,
  nativeCreateSystemPalette47f445,nativeRefreshSystemPalette47c754,
  nativeBlendMaskedIndexed4300c8
} from '../../src/native/functions/palette';
import blendFixture from '../../docs/reverse-engineering/native-item-blend-frames.json';
import itemAnimationFixture from '../../docs/reverse-engineering/native-item-animation.json';
import mcallFrameFixture from '../../docs/reverse-engineering/native-mcall-frame.json';
import mcallLayouts from '../../data/mappings/mcall-layouts.json';
import type {NativePaletteRefreshHost}
  from '../../src/native/functions/palette';

describe('native palette transforms',()=>{
  const palette=Array.from({length:768},(_,index)=>index%16);
  const lookup=nativeBuildPaletteLookup(palette);

  it('builds the 4096-entry native lookup',()=>{
    expect(lookup).toHaveLength(4096);
    expect(nativePaletteColorIndex([5,5,5],palette)).toBeGreaterThanOrEqual(10);
  });

  it('builds the 0x47CD4F fallback PALETTEENTRY array',()=>{
    const entries=nativeBuildDefaultPalette();
    expect(entries).toHaveLength(1024);
    expect([...entries.slice(0,8)]).toEqual([
      0,0,0,0,7,0,0,0
    ]);
    expect([...entries.slice(0x3a*4,0x40*4)]).toEqual([
      0,0,63,0, 63,0,63,0, 0,63,0,0,
      63,63,0,0, 0,63,63,0, 63,63,63,0
    ]);
  });

  it('builds 0x47F445 and refreshes 0x47C754 palettes in native order',()=>{
    const source=new Uint8Array(1024);
    source.set([0x11,0x22,0x33,0x44],20*4);
    let submitted:Uint8Array|undefined;
    const systemEntries=new Uint8Array(1024).fill(0xaa);
    const created=nativeCreateSystemPalette47f445(16,240,source,{
      acquireScreenDC:()=> 'screen',
      deviceCaps:()=>0x20,
      getSystemPaletteEntries:(_dc,start,count,destination)=>{
        expect([start,count]).toEqual([0,0x100]);
        destination.set(systemEntries);
      },
      releaseScreenDC:()=>{},
      createPalette:entries=>{
        submitted=entries.slice();
        return 'palette';
      }
    });
    expect(created).toBe('palette');
    expect([...submitted!.slice(20*4,20*4+4)])
      .toEqual([0x33,0x22,0x11,1]);
    expect(submitted![0*4+3]).toBe(0);
    expect(submitted![15*4+3]).toBe(0);
    expect(submitted![240*4+3]).toBe(0);

    const events:string[]=[];
    const state={
      paletteHandle:'old' as unknown,
      paletteBytes:new Uint8Array(1024).fill(0x55),
      paletteEntries:new Uint8Array(1024),
      currentWindow:'window',
      surfaceContexts:['dc0','dc1'],
      windowsPaletteEnabled:true,
      start:-1,
      end:-1
    };
    const host:NativePaletteRefreshHost={
      deleteObject:object=>events.push(`delete:${String(object)}`),
      acquireScreenDC:()=>{
        events.push('screen');return 'screen';
      },
      deviceCaps:()=>0,
      getSystemPaletteEntries:()=>events.push('systemEntries'),
      releaseScreenDC:()=>events.push('releaseScreen'),
      createPalette:()=>{
        events.push('create');return 'new';
      },
      getPaletteEntries:(_palette,start,count,destination)=>{
        expect([start,count]).toEqual([0,0x100]);
        destination.set([0x0a,0x0b,0x0c,0],0);
      },
      setDibColorTable47f402:(dc,start,count,entries)=>{
        events.push(`dib:${String(dc)}:${start}:${count}:${entries.length}`);
      },
      getDC:()=>{
        events.push('getDC');return 'window-dc';
      },
      selectPalette:()=>events.push('select'),
      realizePalette:()=>{
        events.push('realize');return 1;
      },
      invalidateRect:()=>events.push('invalidate'),
      updateWindow:()=>events.push('update'),
      releaseDC:()=>events.push('releaseDC'),
      call:address=>{
        events.push(address);return 0;
      }
    };
    nativeRefreshSystemPalette47c754(state,10,20,host);
    expect(events).toEqual([
      'delete:old','47f56c','screen','systemEntries','releaseScreen',
      'create','dib:dc0:0:256:1024','dib:dc1:0:256:1024',
      'getDC','select','realize','invalidate','update','releaseDC'
    ]);
    expect([...state.paletteBytes.slice(0,4)]).toEqual([0x0c,0x0a,0x0b,0x55]);
    expect(state.paletteHandle).toBe('new');
    expect([state.start,state.end]).toEqual([10,20]);
  });

  it('preserves 0x4300C8 masked indexed blend branches',()=>{
    const sourcePalette=new Uint8Array(7*3);
    sourcePalette.set([3,6,9],3);
    const fallback=new Uint8Array(9);
    fallback.set([2,4,6],6);
    const lookup=new Uint8Array(4096);
    lookup[873]=77;
    lookup[1164]=88;
    const output=new Uint8Array(3);
    nativeBlendMaskedIndexed4300c8(
      3,1,Uint8Array.of(0,1,1),Uint8Array.of(0,0xff,254),
      Uint8Array.of(2,2,2),output,sourcePalette,fallback,lookup,8
    );
    expect([...output]).toEqual([2,77,88]);
  });

  it('preserves 0x4306AA relative tint and reference transparency',()=>{
    const tintPalette=new Uint8Array(768);
    tintPalette.set([3,3,3],6);
    const tintLookup=new Uint8Array(4096);
    // MulDiv rounds 4.5/1.5 and 3 to 5/2/3; truncation would miss this entry.
    tintLookup[5*256+2*16+3]=77;
    const pixels=Uint8Array.of(2,0,2);
    nativeTintIndexedRectangle(
      pixels,3,1,1,2,3,0,0,tintPalette,tintLookup
    );
    expect([...pixels]).toEqual([77,0,77]);
    const excluded=Uint8Array.of(2,0,2);
    nativeTintIndexedRectangle(
      excluded,3,1,1,2,3,2,1,tintPalette,tintLookup
    );
    expect([...excluded]).toEqual([0,0,0]);
  });

  it('preserves the verified 0x47E867 channel and range order',()=>{
    const makeState=(mode:number)=>({
      currentSurface:0,drawModes:[mode],shifts:[4],
      platformMode:0,colorDepth:8,
      dibPalette:new Uint8Array(1024).fill(0xa5),
      logicalPalette:new Uint8Array(1024).fill(0xa5)
    });
    const source=new Uint8Array(768);
    for(let index=0;index<768;index+=3){
      source[index]=1;source[index+1]=2;source[index+2]=3;
    }
    const events:string[]=[];
    const host={
      selectPalette:()=>events.push('select'),
      uploadPalette:()=>events.push('upload'),
      animatePalette:(start:number,count:number,entries:Uint8Array)=>
        events.push(`animate:${start}:${count}:${entries.length}`),
      redraw:()=>events.push('redraw')
    };
    const state=makeState(7);
    nativeUploadDisplayPalette(state,0,256,source,host);
    expect([...state.dibPalette.slice(10*4,10*4+4)])
      .toEqual([0x20,0x10,0x30,0xa5]);
    expect([...state.logicalPalette.slice(10*4,10*4+4)])
      .toEqual([0x30,0x10,0x20,0xa5]);
    expect([...state.logicalPalette.slice(9*4,9*4+4)])
      .toEqual([0xa5,0xa5,0xa5,0xa5]);
    expect([...state.logicalPalette.slice(246*4,246*4+4)])
      .toEqual([0xa5,0xa5,0xa5,0xa5]);
    expect(events).toEqual(['select','animate:10:236:944']);
    const nonMode7=makeState(3);
    nativeUploadDisplayPalette(nonMode7,8,4,source,host);
    expect([...nonMode7.logicalPalette.slice(12*4,12*4+4)])
      .toEqual([0x20,0x30,0x10,0xa5]);
    expect([...nonMode7.logicalPalette.slice(11*4,11*4+4)])
      .toEqual([0xa5,0xa5,0xa5,0xa5]);
  });

  it('preserves 0x41E050 container, shift and short-tail order',()=>{
    const state={
      drawMode:0,
      paletteBytes:new Uint8Array(768).fill(0xa5),
      lookupBytes:new Uint8Array(4096).fill(0xa5)
    };
    const events:string[]=[];
    nativeLoadPaletteResource(state,3,1,{
      setPixelMode:mode=>events.push(`mode:${mode}`),
      openPalette:mode=>{events.push(`open:${mode}`);return true;},
      readPalette:index=>{
        events.push(`read:${index}`);
        return Uint8Array.from([0x12,0x34,0x56,0x78,0x9a,0xbc]);
      },
      closePalette:()=>events.push('close')
    });
    expect(events).toEqual(['mode:7','open:1','read:3','close']);
    expect(state.drawMode).toBe(7);
    expect([...state.paletteBytes.slice(0,8)]).toEqual([
      1,3,5,7,9,11,0x0a,0x0a
    ]);
    expect(state.lookupBytes.some(value=>value!==0xa5)).toBe(true);
    events.length=0;
    nativeLoadPaletteResource(state,9,3,{
      setPixelMode:mode=>events.push(`mode:${mode}`),
      openPalette:mode=>{events.push(`open:${mode}`);return false;},
      readPalette:()=>{throw new Error('must not read');},
      closePalette:()=>{throw new Error('must not close');}
    });
    expect(events).toEqual(['mode:7','open:3']);
  });

  it('preserves transparency and native status/darken channel order',()=>{
    expect(nativeStatusColorPixel(0,palette,lookup)).toBe(0);
    expect(nativeDarkenedColorPixel(0,4,palette,lookup)).toBe(0);
    expect(nativeFlashColorPixel(0,4,palette,lookup)).toBe(0);
    expect(nativeStatusColorPixel(50,palette,lookup)).not.toBe(50);
    expect(nativeDarkenedColorPixel(50,4,palette,lookup)).not.toBe(50);
    expect(nativeFlashColorPixel(50,4,palette,lookup)).not.toBe(50);
  });

  it('matches every entry of the live 0x430480 darkening table',()=>{
    const source='analysis/live-startup-20261103-020100';
    const nativePalette=Array.from(readFileSync(
      resolve(source,'native-darkening-palette.bin')
    ));
    const nativeLookup=nativeBuildPaletteLookup(nativePalette);
    const expected=readFileSync(
      resolve(source,'native-darkening-map.bin')
    );
    expect(Array.from({length:256},(_,index)=>
      nativeDarkenedColorPixel(index,4,nativePalette,nativeLookup)
    )).toEqual([...expected]);
  });

  it('preserves 0x42FD5A transparency and full-opacity destination branches',()=>{
    const source=Uint8Array.from([0,12,0,12]);
    const destination=Uint8Array.from([3,4,5,6]);
    const output=new Uint8Array(4);
    nativeBlendIndexedPixels({
      width:2,height:2,source,destination,output,opacity:16,invert:true,
      palette,lookup
    });
    expect([...output]).toEqual([3,4,5,6]);
    nativeBlendIndexedPixels({
      width:2,height:2,source,destination,output,opacity:0,invert:true,
      palette,lookup
    });
    expect(output[0]).toBe(destination[0]);
    expect(output[2]).toBe(destination[2]);
  });

  it('matches every captured 0x42FD5A item blend frame',()=>{
    const source=Uint8Array.from(blendFixture.source);
    const destination=Uint8Array.from(blendFixture.background);
    for(const row of blendFixture.rows){
      const output=new Uint8Array(256);
      nativeBlendIndexedPixels({
        width:256,height:1,source,destination,output,
        opacity:row.frame,invert:true,palette:blendFixture.palette,
        lookup:blendFixture.lookup
      });
      expect([...output]).toEqual(row.pixels);
    }
  });

  it('matches the full native 0x41C762 blend trace buffer roles and outputs',()=>{
    const source=Uint8Array.from(itemAnimationFixture.capture.inputs.item);
    const destination=Uint8Array.from(
      itemAnimationFixture.capture.inputs.target
    );
    const nativePalette=Uint8Array.from(
      itemAnimationFixture.capture.inputs.palette
    );
    const nativeLookup=nativeBuildPaletteLookup(nativePalette);
    const hash=(bytes:Uint8Array)=>{
      let value=2166136261;
      for(const byte of bytes)value=Math.imul(value^byte,16777619);
      return value>>>0;
    };
    const nativeBlends=itemAnimationFixture.capture.calls.sinks.filter(
      (row):row is typeof row&{kind:'blend'}=>row.kind==='blend'
    );
    expect(hash(source)).toBe(itemAnimationFixture.capture.buffers.item);
    expect(hash(destination)).toBe(
      itemAnimationFixture.capture.buffers.target
    );
    expect(hash(nativeLookup)).toBe(
      itemAnimationFixture.capture.buffers.lookup
    );
    expect(nativeBlends).toHaveLength(16);
    for(const row of nativeBlends){
      if(row.frame===undefined)throw new Error('native blend frame is missing');
      const output=new Uint8Array(0x400);
      nativeBlendIndexedPixels({
        width:32,height:32,source,destination,output,
        opacity:row.frame,invert:true,palette:nativePalette,
        lookup:nativeLookup
      });
      expect(hash(output)).toBe(row.outputHash);
    }
  });

  it('matches native MCall05 frame 20 constant blending with strength 16',()=>{
    const layout=mcallLayouts.find(row=>row.file==='Mcall05.e5');
    if(!layout)throw new Error('Mcall05 layout is missing');
    const event=layout.timeline[20];
    const nativePalette=Uint8Array.from(mcallFrameFixture.palette);
    const nativeLookup=nativeBuildPaletteLookup(nativePalette);
    const raw=Uint8Array.from(readFileSync(resolve(
      'public/assets/native-extracted/runtime-game/Mcall05.e5'
    )));
    const pixelCount=layout.width*layout.height;
    const imageOffset=layout.image_offsets[event.image];
    if(imageOffset===undefined)throw new Error('MCall image offset is missing');
    const source=raw.subarray(imageOffset,imageOffset+pixelCount);
    const destination=Uint8Array.from(
      {length:pixelCount},(_,index)=>(index*13+61)&255
    );
    const output=new Uint8Array(pixelCount);
    nativeBlendIndexedPixels({
      width:layout.width,height:layout.height,source,destination,output,
      opacity:event.mask_or_blend,invert:false,
      sampleOpacity:event.strength,palette:nativePalette,
      lookup:nativeLookup
    });
    let hash=2166136261;
    for(const byte of output)hash=Math.imul(hash^byte,16777619);
    expect(event).toMatchObject({
      image:20,mask_or_blend:16,strength:16,mask_mode:0
    });
    expect(hash>>>0).toBe(mcallFrameFixture.capture.outputHash);
    expect([...output]).not.toEqual([...destination]);
  });

  it('preserves the 0x43030E blend-then-draw call order',()=>{
    const source=Uint8Array.from([0,12]);
    const destination=Uint8Array.from([3,4]);
    const output=new Uint8Array(2);
    let drawn:Uint8Array|undefined;
    const result=nativeBlendIndexedAndDraw({
      width:2,height:1,source,destination,output,
      opacity:11,invert:false,palette,lookup,sampleOpacity:6
    },value=>{drawn=value;});
    expect(drawn).toBe(output);
    expect([...result]).toEqual([...output]);
  });
});
