import {expect,it} from 'vitest';
import {
  nativeBranchSelected418174,nativeDestroyResourceObject418b40,
  nativeDestroyResourceObject418a10,
  nativeDrainWindowMessages419eed,nativeInitializeResourceObject418ae0,
  nativeInitializeBranchSlot418194,nativeDrainInputRanges419ec4,
  nativeSelectBranchSlot418545,nativeActorThresholdAverage41885a,
  nativeInitializeResourceThunks419570,nativeLoadResourceBitmap4196cc,
  nativeInitializeResourceContainer418a30,
  nativeInitializeFourDialogs419d22,nativeMoveFloatingWindow419f22,
  nativeOpenResourceFile4190bb,nativeReverseRows41ed5c,
  nativeSeekAndReadResourceFile419184,nativeCopyDwordSlotFive44f840,
  nativeCopyDwordSlotSix44f880,
  nativeRunStageThunks44f9e0
} from '../../src/native/functions/resourcePresentation';

it('constructs the 0x418A30 container and 0x73 stride elements',()=>{
  const state={
    nativeAddress:0x100000,
    bytes:new Uint8Array(0x2044+0x73*0x40)
  };
  nativeInitializeResourceContainer418a30(state);
  expect(new DataView(state.bytes.buffer).getUint32(0,true))
    .toBe(0x00486610);
});

it('initializes and presents the four 0x419D22 dialogs in order',()=>{
  const calls:unknown[][]=[];
  const state={
    windows:[0,0,0,0] as unknown[],
    flag14:0,flag18:0,flag1c:0,flag10:9
  };
  let next=0x100;
  nativeInitializeFourDialogs419d22(state,0,{
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);
      return 0;
    },
    createDialog:(resource,callback)=>{
      calls.push(['create',resource,callback]);
      return next++;
    },
    moveWindow:(window,x,y,width,height,repaint)=>
      calls.push(['move',window,x,y,width,height,repaint]),
    showWindow:(window,command)=>calls.push(['show',window,command]),
    redrawWindow:(window,flags)=>calls.push(['redraw',window,flags])
  });
  expect(state).toMatchObject({
    windows:[0x100,0x101,0x102,0x103],
    flag14:1,flag18:1,flag1c:1,flag10:0
  });
  expect(calls.slice(0,5)).toEqual([
    ['41a0c0',state],
    ['create',0x129,0x004195af],
    ['create',0x129,0x004199cb],
    ['create',0x129,0x00419ae8],
    ['create',0x129,0x00419c05]
  ]);
  expect(calls.filter(([name])=>name==='move')).toHaveLength(4);
  expect(calls.filter(([name])=>name==='show')).toEqual([
    ['show',0x100,5],['show',0x101,5],['show',0x102,5],['show',0x103,5]
  ]);
  expect(calls.filter(([name])=>name==='redraw')).toHaveLength(4);
  expect(calls.filter(([name])=>name==='403340')).toHaveLength(4);
  expect(calls.filter(([name])=>name==='42c4e0')).toHaveLength(4);
  expect(calls.at(-1)).toEqual(['4768c0']);
});

it('wraps 0x418174 native branch selection',()=>{
  expect(nativeBranchSelected418174([[1,2],[3,3]],3)).toBe(true);
  expect(nativeBranchSelected418174([[1,2]],3)).toBe(false);
});

it('writes the 0x418194 branch slot and clears bit five of word zero',()=>{
  const record={bytes:new Uint8Array(0x30)};
  new DataView(record.bytes.buffer).setUint16(0,0xffff,true);
  const copied:string[]=[];
  expect(nativeInitializeBranchSlot418194(record,{
    copyObjectSlot:(_object,index,bytes)=>{
      copied.push(`${index}:${[...bytes].join('.')}`);
    }
  })).toBe(0);
  expect(new DataView(record.bytes.buffer).getUint16(0,true)).toBe(0xffdf);
  expect(copied).toEqual(['1:255.255.255.255']);
});

it('writes branch slot zero before 0x418545 selection',()=>{
  const copied:number[][]=[];
  nativeSelectBranchSlot418545(
    {predicates:[[1,2]],choice:2},'object',0x12345678,{
      copyObjectSlot:(_object,index,bytes)=>{
        expect(index).toBe(0);copied.push([...bytes]);
      }
    }
  );
  expect(copied).toEqual([[0x78,0x56,0x34,0x12]]);
});

it('preserves the 0x41885A sorted middle-slice threshold averages',()=>{
  const item=(value:number)=>({
    bytes:new Uint8Array(0x48).fill(0,0,0x2c)
  });
  const makeHost=(values:number[])=>{
    const records=values.map(value=>{
      const record=item(value);record.bytes[0x2c]=value;return record;
    });
    return {
      itemIndices:()=>values.map((_,index)=>index),
      itemDefinition:(index:number)=>records[index]!
    };
  };
  expect(nativeActorThresholdAverage41885a(makeHost([5]))).toBe(5);
  expect(nativeActorThresholdAverage41885a(makeHost([4,8]))).toBe(6);
  expect(nativeActorThresholdAverage41885a(makeHost([8,4,2]))).toBe(4);
  expect(nativeActorThresholdAverage41885a(makeHost([8,4,2,1]))).toBe(3);
  expect(nativeActorThresholdAverage41885a(
    makeHost([9,9,9,9,9,9,9])
  )).toBe(9);
});

it('initializes the 0x418AE0 resource object and nested state',()=>{
  const state={bytes:new Uint8Array(0x30).fill(0x7f)};
  expect(nativeInitializeResourceObject418ae0(state)).toBe(state);
  const view=new DataView(state.bytes.buffer);
  expect(view.getUint32(0,true)).toBe(0x00486628);
  expect([
    view.getUint32(4,true),view.getUint32(8,true),
    view.getUint32(0x0c,true),view.getUint16(0x10,true),
    view.getUint32(0x14,true)
  ]).toEqual([0xffffffff,0xffffffff,0,0xffff,0xffffffff]);
  for(let offset=0x18;offset<=0x2c;offset+=4){
    expect(view.getUint32(offset,true)).toBe(0);
  }
});

it('destroys 0x418B40 entries, arrays and extra storage in order',()=>{
  const free:string[]=[];
  const state={
    vtable:0,count:2,
    entries:[{handle:1},{handle:2}],
    arrayHandle:3,extraHandle:4
  };
  nativeDestroyResourceObject418b40(state,{
    free:(handle)=>free.push(String(handle))
  });
  expect(state.vtable).toBe(0x00486628);
  expect(free).toEqual(['1','2','3','4']);
});

it('routes 0x418A10 through the resource destructor wrapper',()=>{
  const free:string[]=[];
  nativeDestroyResourceObject418a10({
    vtable:0,count:1,entries:[{handle:9}],
    arrayHandle:10,extraHandle:11
  },{free:(handle)=>free.push(String(handle))});
  expect(free).toEqual(['9','10','11']);
});

it('opens files and performs the 0x419184 seek/read sequence',()=>{
  const events:string[]=[];
  const state={handle:0};
  expect(nativeOpenResourceFile4190bb(
    state,Uint8Array.from([65,0]),{
      createFile:(path,access,share,creation,flags)=>{
        events.push(`open:${[...path].join('.')}:${access}:${share}:${creation}:${flags}`);
        return 9;
      }
    }
  )).toBe(1);
  nativeSeekAndReadResourceFile419184(
    state,4,new Uint8Array(3),3,{
      readFile:()=>{events.push('read');return {success:true,bytesRead:3};},
      writeFile:()=>({success:false,bytesWritten:0}),
      setFilePointer:(handle,distance,method)=>
        events.push(`seek:${handle}:${distance}:${method}`),
      getFileSize:()=>0,
      findFirstFile:()=>undefined,
      findClose:()=>{}
    }
  );
  expect(events).toEqual([
    'open:65.0:3221225472:1:4:128','seek:9:4:0','read'
  ]);
  expect(nativeOpenResourceFile4190bb(
    {handle:0},Uint8Array.of(0),{
      createFile:()=>0xffffffff
    }
  )).toBe(0);
});

it('runs the 0x419570 thunk order',()=>{
  const calls:string[]=[];
  nativeInitializeResourceThunks419570({
    call:(address,...args)=>{
      calls.push(`${address}:${args.length}`);return 0;
    },
    appendCallback:(callback:number)=>{
      calls.push(callback.toString(16));return true;
    }
  });
  expect(calls).toEqual(['41a130:1','4195a0']);
});

it('loads and detaches a resource bitmap through the native tile chain',()=>{
  const resource=new Uint8Array(0x440);
  const view=new DataView(resource.buffer);
  view.setInt32(4,5,true);view.setInt32(8,-3,true);
  view.setUint16(0x0c,1,true);view.setUint16(0x0e,8,true);
  view.setUint32(0x14,24,true);view.setUint32(0x20,1,true);
  const calls:string[]=[];
  expect(nativeLoadResourceBitmap4196cc(0x51,{
    module:()=> 'module',
    loadBitmapResource:(module,id)=>{
      calls.push(`load:${String(module)}:${id}`);
      return {data:resource,infoHandle:0x10,pixelHandle:0x11};
    },
    releasePointer:(pointer)=>calls.push(`release:${String(pointer)}`),
    deleteObject:(object)=>calls.push(`delete:${String(object)}`),
    deleteDC:(dc)=>calls.push(`dc:${String(dc)}`),
    createDisplayDC:()=> 'display',
    deviceCaps:()=>8,
    allocate:(size)=>({handle:0x20,bytes:new Uint8Array(size)}),
    free:(handle)=>calls.push(`free:${String(handle)}`),
    showError:()=>calls.push('error'),
    createBitmap:()=>0x700,
    createDibBitmap:()=>0x700
  })).toBe(0x700);
  expect(calls.slice(0,2)).toEqual(['release:0','load:module:81']);
  expect(calls).toContain('dc:display');
  expect(calls.filter(value=>value.startsWith('release:'))).toEqual([
    'release:0','release:0','release:0'
  ]);
});

it('drains messages and positions floating windows with native offsets',()=>{
  let reads=0;
  nativeDrainWindowMessages419eed('window',1,9,{
    peekMessage:()=>++reads<3
  });
  expect(reads).toBe(3);
  const moved:string[]=[];
  nativeMoveFloatingWindow419f22(
    ['a','b','c','d'],200,100,3,{
      moveWindow:(window,x,y,width,height,repaint)=>
        moved.push(`${String(window)}:${x}:${y}:${width}:${height}:${repaint}`)
    }
  );
  expect(moved).toEqual(['d:0:50:50:50:1']);
});

it('drains the two fixed 0x419EC4 message ranges',()=>{
  const ranges:string[]=[];
  nativeDrainInputRanges419ec4('window',{
    peekMessage:(_window,minimum,maximum,remove)=>{
      ranges.push(`${minimum}:${maximum}:${remove}`);return false;
    }
  });
  expect(ranges).toEqual(['512:521:1','256:264:1']);
});

it('reverses 0x41ED5C rows in place',()=>{
  const buffer=Uint8Array.from([
    1,2,3,
    4,5,6,
    7,8,9,
    10,11,12
  ]);
  nativeReverseRows41ed5c(buffer,3,4);
  expect([...buffer]).toEqual([
    10,11,12,7,8,9,4,5,6,1,2,3
  ]);
});

it('copies 0x44F840/880 dwords into object slots five and six',()=>{
  const written:string[]=[];
  const host={
    copyObjectSlot:(_object:unknown,index:number,bytes:Uint8Array)=>
      written.push(`${index}:${[...bytes].join('.')}`)
  };
  nativeCopyDwordSlotFive44f840('object',0x12345678,host);
  nativeCopyDwordSlotSix44f880('object',0x01020304,host);
  expect(written).toEqual([
    '5:120.86.52.18','6:4.3.2.1'
  ]);
});

it('runs the 0x44F9E0 thunk order',()=>{
  const calls:string[]=[];
  nativeRunStageThunks44f9e0({
    call:(address:string,..._args:number[])=>{
      calls.push(address);return 0;
    },
    appendCallback:(callback:number)=>{
      calls.push(callback.toString(16));return true;
    }
  });
  expect(calls).toEqual(['451a07','44fa10']);
});
