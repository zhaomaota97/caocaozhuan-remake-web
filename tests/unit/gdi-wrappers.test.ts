import {describe,expect,it} from 'vitest';
import {
  nativeBitBlt,nativeCreateCompatibleDrawingContext,nativeCreateDibSection,
  nativeGetDisplayBitDepth4096a0,
  nativeAllocateDibStorage,nativeNormalizeDibAllocationSize,
  nativeRequestProcessExit,
  nativeGetBitmapObjectDword,nativeReleaseBitmapStorage,
  nativeClearAllCommandImages,
  nativeClearCommandBitmapSet,
  nativeClearGlobalBitmapStores42b57d,nativeRecolorImageBytes42e42b,
  nativeClearPresentationGlobals4297a8,
  nativeInitializeDibFormat,nativeInstallBlackPalette,
  nativeRepeatCallback,nativeResetGdiState,nativeSetDibColorTable,
  nativeSetGdiState
} from '../../src/native/functions/gdiWrappers';

describe('native GDI and DIB wrappers',()=>{
  it('clears 0x42B57D bitmap stores in the captured address order',()=>{
    const addresses=[
      0x004af478,0x004a1110,0x004aab68,0x004af4a8,
      0x004ae4c8,0x004af490,0x004aeb50,0x004ae4a8,
      0x004aab80,0x004aeb38
    ];
    const records=new Map(addresses.map(address=>
      [address,{kind:1,handle:address}]
    ));
    const freed:number[]=[];
    nativeClearGlobalBitmapStores42b57d({
      bitmapStorage:(address)=>records.get(address)!,
      unlock:(handle)=>freed.push(Number(handle)),
      free:(handle)=>freed.push(Number(handle)),
      releaseKindTwo:()=>{}
    });
    expect(freed).toEqual(addresses.flatMap(address=>[address,address]));
    expect([...records.values()].every(record=>record.kind===0)).toBe(true);
  });

  it('preserves both 0x42E42B recolor branches',()=>{
    const flagBytes=Uint8Array.from([0x12,0x28,0x1f]);
    nativeRecolorImageBytes42e42b(flagBytes,3,1,1);
    expect([...flagBytes]).toEqual([0x12,0x28,0x28]);
    const normalBytes=Uint8Array.from([0x1f,0x12,0]);
    nativeRecolorImageBytes42e42b(normalBytes,2,1,0);
    expect([...normalBytes]).toEqual([0x12,0x3a,0]);
  });

  it('clears the three 0x4297A8 presentation globals',()=>{
    const state={first:1,second:2,third:3};
    nativeClearPresentationGlobals4297a8(state);
    expect(state).toEqual({first:0,second:0,third:0});
  });

  it('preserves global state, palette and bitmap calls',()=>{
    const state={value:9};
    expect(nativeResetGdiState(state)).toBe(0);
    expect(state.value).toBe(0);
    nativeSetGdiState(state,7);
    expect(state.value).toBe(7);
    const calls:string[]=[];
    const bits={value:'old' as unknown};
    const host={
      setDibColorTable:(dc:unknown,start:number,count:number,colors:unknown)=>
        calls.push(`color:${String(dc)}:${start}:${count}:${String(colors)}`),
      createDibSection:(dc:unknown,info:unknown,output:{value:unknown})=>{
        calls.push(`dib:${String(dc)}:${String(info)}`);
        output.value='bits';
      },
      getObjectDword:(_handle:unknown,size:number,offset:number)=>{
        calls.push(`object:${size}:${offset}`);return 0x1234;
      },
      bitBlt:(
        destination:unknown,x:number,y:number,width:number,height:number,
        source:unknown,sourceX:number,sourceY:number,operation:number
      )=>
        calls.push(
          `blt:${String(destination)}:${x}:${y}:${width}:${height}:`
          +`${String(source)}:${sourceX}:${sourceY}:${operation}`
        ),
      acquireScreenDC:()=>{
        calls.push('screen');return 'screen-dc';
      },
      createCompatibleDC:(dc:unknown)=>{
        calls.push(`compatible:${String(dc)}`);return 'memory-dc';
      },
      setStretchBltMode:(dc:unknown,mode:number)=>
        calls.push(`mode:${String(dc)}:${mode}`),
      releaseScreenDC:(dc:unknown)=>calls.push(`release:${String(dc)}`)
    };
    nativeSetDibColorTable('dc',3,4,'colors',host);
    nativeCreateDibSection('dc','info',bits,host);
    expect(bits.value).toBe('bits');
    expect(nativeGetBitmapObjectDword('bitmap',host)).toBe(0x1234);
    nativeBitBlt('dest',1,2,3,4,'source',5,6,host);
    expect(nativeCreateCompatibleDrawingContext(host)).toBe('memory-dc');
    expect(calls).toEqual([
      'color:dc:3:4:colors','dib:dc:info','object:24:20',
      'blt:dest:1:2:3:4:source:5:6:13369376',
      'screen','compatible:screen-dc','mode:memory-dc:3',
      'release:screen-dc'
    ]);
  });

  it('repeats callbacks only for positive counts',()=>{
    const values:number[]=[];
    expect(nativeRepeatCallback(value=>values.push(value),3,0x1ff)).toBe(3);
    expect(nativeRepeatCallback(()=>{throw new Error('must not run');},-1,1))
      .toBe(-1);
    expect(values).toEqual([255,255,255]);
  });

  it('preserves bitmap-storage unlock/free and alternate release order',()=>{
    const calls:string[]=[];
    const host={
      unlock:(handle:unknown)=>calls.push(`unlock:${String(handle)}`),
      free:(handle:unknown)=>calls.push(`free:${String(handle)}`),
      releaseKindTwo:()=>calls.push('release2')
    };
    const first={kind:1,handle:'global'};
    nativeReleaseBitmapStorage(first,host);
    expect(first.kind).toBe(0);
    const second={kind:2,handle:'section'};
    nativeReleaseBitmapStorage(second,host);
    expect(second.kind).toBe(0);
    expect(calls).toEqual(['unlock:global','free:global','release2']);
  });

  it('clears all four 0x45C01B command image records in order',()=>{
    const record={bytes:new Uint8Array(0x88)};
    const view=new DataView(record.bytes.buffer);
    for(const [index,base] of [0x38,0x4c,0x60,0x74].entries()){
      record.bytes[base+0x10]=index===3?2:1;
      view.setUint32(base+8,0x100+index,true);
    }
    const calls:string[]=[];
    nativeClearAllCommandImages(record,{
      unlock:handle=>calls.push(`unlock:${String(handle)}`),
      free:handle=>calls.push(`free:${String(handle)}`),
      releaseKindTwo:()=>calls.push('release2')
    });
    expect(calls).toEqual([
      'unlock:256','free:256','unlock:257','free:257',
      'unlock:258','free:258','release2'
    ]);
    expect([0x48,0x5c,0x70,0x84]
      .map(offset=>record.bytes[offset])).toEqual([0,0,0,0]);
  });

  it('releases the three 0x42B5CD command bitmaps in order',()=>{
    const states=[
      {kind:1,handle:'a'},
      {kind:2,handle:'b'},
      {kind:1,handle:'c'}
    ] as const;
    const calls:string[]=[];
    nativeClearCommandBitmapSet(states,{
      unlock:handle=>calls.push(`unlock:${String(handle)}`),
      free:handle=>calls.push(`free:${String(handle)}`),
      releaseKindTwo:()=>calls.push('release2')
    });
    expect(calls).toEqual([
      'unlock:a','free:a','release2','unlock:c','free:c'
    ]);
    expect(states.map(state=>state.kind)).toEqual([0,0,0]);
  });

  it('installs the 0x47F56C black no-collapse palette in native order',()=>{
    const calls:string[]=[];
    nativeInstallBlackPalette({
      acquireScreenDC:()=>{
        calls.push('screen');return 'screen-dc';
      },
      createPalette:entries=>{
        calls.push(
          `create:${entries.length}:${entries[3]}:${entries[0x3ff]}`
        );
        return 'new';
      },
      selectPalette:(_dc,palette)=>{
        calls.push(`select:${String(palette)}`);return 'old';
      },
      realizePalette:()=>calls.push('realize'),
      restorePalette:(_dc,palette)=>{
        calls.push(`restore:${String(palette)}`);return 'new';
      },
      deleteObject:object=>calls.push(`delete:${String(object)}`),
      releaseScreenDC:dc=>calls.push(`release:${String(dc)}`),
      setDibColorTable:()=>{},createDibSection:()=>{},
      getObjectDword:()=>0,bitBlt:()=>{},createCompatibleDC:()=>0,
      setStretchBltMode:()=>{}
    });
    expect(calls).toEqual([
      'screen','create:1024:4:4','select:new','realize',
      'restore:old','delete:new','release:screen-dc'
    ]);
  });

  it('initializes the 0x47F36E DIB format fields',()=>{
    const record={bytes:new Uint8Array(0x2c).fill(0xff)};
    const calls:string[]=[];
    nativeInitializeDibFormat(record,{
      acquireScreenDC:()=>{
        calls.push('screen');return 'dc';
      },
      probeDeviceCaps:index=>calls.push(`caps:${index}`),
      releaseScreenDC:dc=>calls.push(`release:${String(dc)}`)
    });
    const data=new DataView(record.bytes.buffer);
    expect(calls).toEqual(['screen','caps:12','release:dc']);
    expect([
      data.getUint32(0,true),data.getUint32(4,true),
      data.getUint32(8,true),data.getUint16(0x0c,true),
      data.getUint16(0x0e,true)
    ]).toEqual([0x28,1,1,1,8]);
    expect([...record.bytes.slice(0x10,0x29)]).toEqual(
      new Array(0x19).fill(0)
    );
    expect([...record.bytes.slice(0x29,0x2c)]).toEqual([0,0,0]);
  });

  it('allocates 0x47F975 DIB storage only once',()=>{
    const state={size:0,handle:undefined as unknown,pointer:undefined as unknown,kind:0};
    expect(nativeAllocateDibStorage(state,0x1200,0,{
      allocateAndLock:()=>{throw new Error('flags zero must not allocate');}
    })).toBe(false);
    expect(nativeAllocateDibStorage(state,0x1200,7,{
      allocateAndLock:size=>({
        handle:`global:${size}`,pointer:`pointer:${size}`
      })
    })).toBe(true);
    expect(state).toEqual({
      size:0x1200,handle:'global:4608',pointer:'pointer:4608',kind:1
    });
    expect(nativeAllocateDibStorage(state,2,7,{
      allocateAndLock:()=>{throw new Error('existing storage must stay');}
    })).toBe(false);
  });

  it('normalizes 0x47F9E2 allocation blocks',()=>{
    expect(nativeNormalizeDibAllocationSize(0x8123,2,3)).toBe(0x123);
    expect(nativeNormalizeDibAllocationSize(0x4000,4,9)).toBe(0);
  });

  it('runs 0x47F304 process exit only once',()=>{
    const state={shutdownFlag:1,exiting:0,exitCode:0,mainWindow:'main'};
    const calls:unknown[][]=[];
    const host={
      destroyWindow:(window:unknown)=>calls.push(['destroy',window]),
      exitProcess:(code:number)=>calls.push(['exit',code])
    };
    nativeRequestProcessExit(state,7,host);
    nativeRequestProcessExit(state,9,host);
    expect(state).toEqual({
      shutdownFlag:0,exiting:1,exitCode:7,mainWindow:'main'
    });
    expect(calls).toEqual([['destroy','main'],['exit',7]]);
  });

  it('queries 0x4096A0 display depth with a temporary DC',()=>{
    const calls:string[]=[];
    expect(nativeGetDisplayBitDepth4096a0(undefined,{
      createDisplayDC:()=>{
        calls.push('create');return 'dc';
      },
      deviceCaps:(dc,index)=>{
        calls.push(`caps:${String(dc)}:${index}`);return 8;
      },
      deleteDC:(dc)=>calls.push(`delete:${String(dc)}`)
    })).toBe(8);
    expect(calls).toEqual(['create','caps:dc:12','delete:dc']);
    expect(nativeGetDisplayBitDepth4096a0('existing',{
      createDisplayDC:()=>{throw new Error('must not create');},
      deviceCaps:()=>16,
      deleteDC:()=>{throw new Error('must not delete');}
    })).toBe(16);
  });
});
