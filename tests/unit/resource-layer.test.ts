import {expect,it} from 'vitest';
import {
  nativeAllocateResourceLayer,nativeAppendResourceLayerPositions,
  nativeAppendVisibleResourceLayers,nativeAppendVisibleResourceLayerSlot,
  nativeLoadResourceLayer,
  nativeInitializeResourceLayer,
  nativeDrawResourceLayer,
  nativeDrawCompositeResourceLayer,
  nativeResetResourceLayerRecord,
  nativeStartAsyncResourceLoad,
  nativePumpAsyncResourceFrames,
  nativeInitializeResourceRecord403510,
  nativeDestroyResourceRecord403650,
  nativeJoinResourceThread,nativeResetResourceRecord403123,
  nativePlayResourceSound403147,nativeDestroyResourceObject4032f0,
  nativeReleaseResourcePointerArrays,
  nativeCompositeBlit430369,
  nativeReadResourceFrame,
  nativeCompositeResourceFrame,
  nativeRemoveResourceLayerPointer,nativeResetResourceLayer,
  nativeParseResourceLayerHeader,nativeResetResourceLayerPointers,
  nativeMarkVisibleResourceLayerOverlaps,nativeSortVisibleResourceLayers,
  nativeRunResourceLayerController,nativeUnwindResourceException40202d
} from '../../src/native/functions/resourceLayer';

it('returns from 0x401E5C before any controller side effect without a resource',()=>{
  const calls:string[]=[];
  const state={bytes:new Uint8Array(0x1000)};
  nativeRunResourceLayerController(state,{
    layer:()=>({bytes:new Uint8Array(0x14)}),
    call:(address:string)=>calls.push(address)
  });
  expect(calls).toEqual([]);
});

it('preserves the complete 0x401E5C controller order and branches',()=>{
  const state={bytes:new Uint8Array(0x1000)};
  const view=new DataView(state.bytes.buffer);
  view.setUint32(4,7,true);
  view.setUint32(8,10,true);
  view.setUint32(0xc,10,true);
  view.setUint32(0xa5c,0,true);
  view.setUint32(0xa60,1,true);
  view.setUint32(0xfd0,0x41414141,true);
  state.bytes[0]=2;
  state.bytes[0x2a4]=2;
  const calls:unknown[][]=[];
  const effects={bytes:new Uint8Array(0x14)};
  effects.bytes[0x10]=1;
  let draw=0;
  let input=0;
  nativeRunResourceLayerController(state,{
    effectParameter:'effect',
    layer:(index:number)=>({bytes:index===0?effects.bytes:new Uint8Array(0x14)}),
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);
      if(address==='40208b')return draw++===0?1:0;
      if(address==='42c56b')return input++===0?0:1;
      if(address==='4031e8')return args[1]===0?1:0;
      return 0;
    }
  });
  expect(calls.map(([address])=>address)).toEqual([
    'SendMessageA','41e5db','40208b','421f04','402221','40227f',
    '402221','40227f','42c56b','42c4e0','4031e8','40205e',
    '41e5f6','403340',
    '41e5db','40208b','402221','40227f','402221','40227f',
    '42c56b','4031e8','41e5f6','403340','40202d'
  ]);
  expect(calls.find(([address])=>address==='421f04')).toEqual([
    '421f04','effect',1,0x41414141
  ]);
  expect(calls.filter(([address])=>address==='40208b')).toEqual([
    ['40208b',state,0,1],['40208b',state,1,0]
  ]);
  expect(calls.filter(([address])=>address==='40227f')).toEqual([
    ['40227f',state,0,0],['40227f',state,0,1],
    ['40227f',state,1,0],['40227f',state,1,1]
  ]);
  expect(calls.filter(([address])=>address==='403340')).toEqual([
    ['403340',0x004b1b18,7],['403340',0x004b1b18,7]
  ]);
});

it('restores the 0x40202D exception frame and optional allocation',()=>{
  const calls:unknown[][]=[];
  const state={
    handlerDepth:4,finalizeFlag:1,allocation:'record',
    exceptionList:'current',previousExceptionList:'previous'
  };
  nativeUnwindResourceException40202d(state,{
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);
      return 0;
    }
  });
  expect(state).toMatchObject({
    handlerDepth:-1,exceptionList:'previous'
  });
  expect(calls).toEqual([
    ['42c4e0'],['40208b','record',0,0]
  ]);
  calls.length=0;
  state.finalizeFlag=0;
  state.exceptionList='again';
  nativeUnwindResourceException40202d(state,{
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);
      return 0;
    }
  });
  expect(calls).toEqual([]);
  expect(state.exceptionList).toBe('previous');
});

it('initializes the exact 0x401265 resource-layer ranges',()=>{
  const state={bytes:new Uint8Array(0x1000).fill(0x7f)};
  const data=new DataView(state.bytes.buffer);
  nativeInitializeResourceLayer(state);
  expect([...state.bytes.slice(0,4)]).toEqual([0,0,0,0]);
  expect(data.getUint32(4,true)).toBe(0x32);
  expect([state.bytes[0x10],data.getUint32(8,true),data.getUint32(0xc,true)])
    .toEqual([0,0,0]);
  for(const [offset,size] of [
    [0xb4,0xa0],[0x154,0xa0],[500,0xa0],[0x31c,0x3a0],
    [0x6bc,0x3a0],[0xa5c,0x1d0],[0xc2c,0x1d0],[0xdfc,0x1d4]
  ] as const){
    expect(state.bytes.slice(offset,offset+size).every(value=>value===0))
      .toBe(true);
  }
  expect([
    data.getUint32(0x294,true),data.getUint32(0x298,true),
    data.getUint32(0x29c,true),data.getUint32(0x2a0,true),
    state.bytes[0x2a4],state.bytes[0x319],data.getUint32(0xfd0,true)
  ]).toEqual([0,0,0,0,0,0,0]);
});

it('sorts the 0x4017AF visible-layer pairs in native insertion order',()=>{
  const state={bytes:new Uint8Array(0x1000)};
  const data=new DataView(state.bytes.buffer);
  state.bytes[0x2a4]=3;
  for(const [index,x,y] of [[0,9,9],[1,4,8],[2,2,1]]){
    data.setInt32(0x31c+index*8,x,true);
    data.setInt32(0x320+index*8,y,true);
  }
  nativeSortVisibleResourceLayers(state);
  expect([
    data.getInt32(0x31c,true),data.getInt32(0x320,true),
    data.getInt32(0x324,true),data.getInt32(0x328,true),
    data.getInt32(0x32c,true),data.getInt32(0x330,true)
  ]).toEqual([2,1,4,8,9,9]);
});

it('marks the 0x4018BD visible-layer rectangle overlaps',()=>{
  const state={bytes:new Uint8Array(0x1000)};
  const data=new DataView(state.bytes.buffer);
  data.setInt32(8,10,true);
  data.setInt32(0xc,10,true);
  state.bytes[0x2a4]=2;
  data.setInt32(0x31c,0,true);
  data.setInt32(0x320,0,true);
  data.setInt32(0x324,20,true);
  data.setInt32(0x328,20,true);
  nativeMarkVisibleResourceLayerOverlaps(state);
  expect(data.getUint32(0xa5c,true)).toBe(1);
  expect(data.getUint32(0xa60,true)).toBe(1);
  data.setInt32(0xc,0,true);
  nativeMarkVisibleResourceLayerOverlaps(state);
  expect(data.getUint32(0xa5c,true)).toBe(0);
  expect(data.getUint32(0xa60,true)).toBe(0);
});

it('preserves 0x40208B layer draw and offset propagation',()=>{
  const calls:unknown[][]=[];
  const host={
    width:16,
    height:24,
    layerCount:2,
    visible:Uint8Array.of(1,0),
    layerX:Int32Array.of(1,2),
    layerY:Int32Array.of(3,4),
    baseX:Int32Array.of(10,20),
    baseY:Int32Array.of(30,40),
    buffers:[{id:0},{id:1}],
    current:{visible:0,x:5,y:6},
    previous:{x:5,y:6},
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);
      return 0;
    }
  };
  expect(nativeDrawResourceLayer(1,0,host)).toBe(0);
  expect(calls.filter(([address])=>address==='47e09b')).toHaveLength(1);
  expect([...host.layerX]).toEqual([1,2]);

  calls.length=0;
  expect(nativeDrawResourceLayer(0,0,host)).toBe(1);
  expect(calls.filter(([address])=>address==='47e09b')).toHaveLength(2);
  expect([...host.layerX]).toEqual([15,25]);
  expect([...host.layerY]).toEqual([36,46]);
});

it('preserves all 0x40227F composite draw modes',()=>{
  const calls:unknown[][]=[];
  const host={
    width:16,
    height:24,
    current:{index:0,mode:0,secondaryIndex:0,flags:2,alternateIndex:0x28},
    layer:{x:5,y:6,buffer:'layer'},
    primaryBuffers:['primary'],
    secondaryBuffers:['secondary'],
    alternateBuffers:['alternate'],
    globalBuffer:'global',
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);
      return 0;
    }
  };
  nativeDrawCompositeResourceLayer(0,0,host);
  expect(calls.filter(([address])=>address==='47e09b')).toEqual([
    ['47e09b',5,6,16,24,'layer'],
    ['47e09b',5,6,16,24,'primary']
  ]);

  calls.length=0;
  host.current.mode=1;
  host.current.secondaryIndex=0;
  host.current.alternateIndex=0;
  nativeDrawCompositeResourceLayer(0,0,host);
  expect(calls[0]).toEqual([
    '430369',5,6,16,24,'primary','secondary','layer','global',
    4,'alternate',2
  ]);

  calls.length=0;
  host.current.mode=0;
  host.current.secondaryIndex=1;
  nativeDrawCompositeResourceLayer(0,0,host);
  expect(calls[0]?.[0]).toBe('43030e');
});

it('preserves the 0x4025AE resource-record reset order',()=>{
  const state={bytes:new Uint8Array(0x64).fill(0x7f)};
  const data=new DataView(state.bytes.buffer);
  data.setUint32(0xc,0x1234,true);
  const calls:unknown[][]=[];
  const host={
    stateAddress:0x2000,
    pointerAtC:0x1234,
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);
      return 0;
    }
  };
  nativeResetResourceLayerRecord(state,1,host);
  expect(calls.map(([address])=>address)).toEqual([
    '40284f','4036a0','4032f0','4192c5'
  ]);
  expect(data.getUint32(0xc,true)).toBe(0);
  expect(data.getUint32(0x5c,true)).toBe(0xfffffc18);
  expect(data.getUint32(0x60,true)).toBe(0xfffffc18);
  expect(state.bytes[0x58]).toBe(0);
});

it('preserves 0x402F7F async-load success and failure',()=>{
  const makeState=()=>({bytes:new Uint8Array(0x64)});
  const state=makeState();
  const calls:unknown[][]=[];
  const threads:{thread:unknown;priority:number}[]=[];
  const host={
    stateAddress:0x2000,
    pointerAtC:0,
    createThread:(startAddress:number,parameter:number)=>{
      calls.push(['thread',startAddress,parameter]);
      return {handle:1};
    },
    setThreadPriority:(thread:unknown,priority:number)=>{
      threads.push({thread,priority});
    },
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);
      return address==='418f5c'?1:0;
    }
  };
  expect(nativeStartAsyncResourceLoad(
    state,'UNIT.E5',7,9,host
  )).toBe(1);
  const data=new DataView(state.bytes.buffer);
  expect(data.getUint32(0x10,true)).toBe(7);
  expect(data.getUint32(0x14,true)).toBe(9);
  expect(calls.some(([address])=>address==='418f5c')).toBe(true);
  expect(calls.some(([address])=>address==='thread')).toBe(true);
  expect(threads[0]?.priority).toBe(2);

  const failed=makeState();
  expect(nativeStartAsyncResourceLoad(
    failed,'bad',0,0,{
      ...host,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return 0;
      }
    })
  ).toBe(0);
});

it('pumps indexed 0x403014 frames and resets non-state-2 records',()=>{
  const state={bytes:new Uint8Array(0x64)};
  const data=new DataView(state.bytes.buffer);
  data.setUint32(0,2,true);
  state.bytes[0x1c]=2;
  data.setUint32(0x20,4,true);
  data.setUint32(0x24,16,true);
  data.setUint32(0x28,24,true);
  data.setUint32(0x50,0x1234,true);
  data.setUint32(0x5c,5,true);
  data.setUint32(0x60,6,true);
  const calls:unknown[][]=[];
  let predicate=0;
  const host={
    stateAddress:0x2000,
    pointerAtC:0,
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);
      if(address==='403262')return predicate++===0?0:1;
      return 0;
    }
  };
  nativePumpAsyncResourceFrames(state,1,2,host);
  expect(calls.filter(([address])=>address==='402a2e')).toHaveLength(2);
  expect(calls.filter(([address])=>address==='403147')).toHaveLength(1);
  expect(calls.filter(([address])=>address==='47e09b')).toEqual([
    ['47e09b',5,6,16,24,0x1234]
  ]);
  expect(calls.at(-1)?.[0]).toBe('403123');

  data.setUint32(0,1,true);
  calls.length=0;
  nativePumpAsyncResourceFrames(state,1,2,host);
  expect(calls[0]?.[0]).toBe('40284f');
  expect(calls.some(([address])=>address==='4192c5')).toBe(true);
});

it('initializes and destroys the 0x403510/0x403650 record layout',()=>{
  const state={bytes:new Uint8Array(0x64).fill(0x7f)};
  const data=new DataView(state.bytes.buffer);
  nativeInitializeResourceRecord403510(state);
  expect([...state.bytes.slice(0,4)]).toEqual([0,0,0,0]);
  expect(data.getUint32(4,true)).toBe(0);
  expect(data.getUint32(0x20,true)).toBe(0x32);
  expect(data.getUint32(0x30,true)).toBe(0x1010ffff);
  expect(data.getUint32(0x5c,true)).toBe(0xfffffc18);
  expect(data.getUint32(0x60,true)).toBe(0xfffffc18);
  expect(state.bytes[0x58]).toBe(0);

  const calls:unknown[][]=[];
  nativeDestroyResourceRecord403650(state,{
    stateAddress:0x2000,
    pointerAtC:0,
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);
      return 0;
    }
  });
  expect(calls[0]?.[0]).toBe('40284f');
  expect(calls.at(-1)).toEqual(['418f49',0x2008]);
});

it('preserves resource thread join, sound and destructor helpers',()=>{
  const calls:unknown[][]=[];
  let codeReads=0;
  const threadHost={
    thread:{id:1} as unknown,
    sleep:(milliseconds:number)=>calls.push(['sleep',milliseconds]),
    exitCode:()=>codeReads++<2?0x103:7,
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);
      return 0;
    }
  };
  expect(nativeJoinResourceThread(threadHost)).toBe(7);
  expect(threadHost.thread).toBe(0);
  expect(calls.filter(([name])=>name==='47eac4')).toHaveLength(3);
  expect(calls.filter(([name])=>name==='sleep')).toHaveLength(3);

  const state={bytes:new Uint8Array(0x64)};
  state.bytes[0x2c]=4;
  calls.length=0;
  nativePlayResourceSound403147(state,threadHost);
  expect(calls).toEqual([['47467a',0x004b69b0,104,1]]);

  calls.length=0;
  const object={id:1};
  expect(nativeDestroyResourceObject4032f0(object,1,threadHost)).toBe(object);
  expect(calls).toEqual([['4034b0',object],['481020',object]]);
});

it('releases all 40 paired 0x4034B0 resource pointers',()=>{
  const calls:unknown[][]=[];
  const primary=Array.from({length:40},(_,index)=>`p${index}`);
  const secondary=Array.from({length:40},(_,index)=>`s${index}`);
  nativeReleaseResourcePointerArrays({
    primary,secondary,
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);
      return 0;
    }
  });
  expect(calls).toHaveLength(80);
  expect(calls[0]).toEqual(['481020','p0']);
  expect(calls[1]).toEqual(['481020','s0']);
  expect(calls.at(-1)).toEqual(['481020','s39']);
});

it('forwards both 0x430369/0x43030E composite blit modes',()=>{
  const calls:unknown[][]=[];
  const host={
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);
      return 0;
    }
  };
  nativeCompositeBlit430369(
    1,2,3,4,'p','s','layer','global',9,'alt',8,host
  );
  expect(calls[0]).toEqual([
    '4300c8',3,4,'p','s','layer','global','alt',8
  ]);
  expect(calls.at(-1)).toEqual(['47e09b',1,2,3,4,'global']);

});

it('reads the 0x402A2E primary, secondary and overlay frame buffers',()=>{
  const state={bytes:new Uint8Array(0x64)};
  state.bytes[0x1c]=2;
  state.bytes[0x1d]=1;
  state.bytes[0x1e]=1;
  state.bytes[0x31]=2;
  const reads:number[]=[];
  const seeks:number[]=[];
  const header=new Uint8Array(0x14);
  header[0]=1;
  header[1]=2;
  header[2]=1;
  header[3]=2;
  header[4]=1;
  const host={
    header,
    seek:(offset:number,_origin:number)=>seeks.push(offset),
    read:(_pointer:number,size:number)=>{reads.push(size);return size;},
    counter:(delta:number)=>delta*100,
    frameStride:()=>10,
    tableValue:()=>0,
    buffer:()=>new Uint8Array(0)
  };
  expect(nativeReadResourceFrame(state,3,host)).toBe(1);
  expect(state.bytes[0x58]).toBe(1);
  expect(reads).toEqual([0x14,10,10,0x300]);
  expect(seeks).toEqual([40,70,80,1606]);
});

it('preserves the 0x402CB5 centered frame composition',()=>{
  const state={bytes:new Uint8Array(0x64)};
  const data=new DataView(state.bytes.buffer);
  data.setInt32(0x24,10,true);
  data.setInt32(0x28,20,true);
  data.setInt32(0x44,0x100,true);
  data.setInt32(0x50,0x200,true);
  state.bytes[0x32]=0;
  state.bytes[0x33]=3;
  const calls:unknown[][]=[];
  const host={
    buffer:(pointer:number)=>`b${pointer}`,
    counter:(delta:number)=>delta+0x100,
    frameStride:()=>10,
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);
      return 0;
    }
  };
  nativeCompositeResourceFrame(state,50,60,1,host);
  expect(data.getInt32(0x5c,true)).toBe(45);
  expect(data.getInt32(0x60,true)).toBe(50);
  expect(data.getInt32(0x54,true)).toBe(0x100);
  expect(calls.filter(([address])=>address==='47e09b')).toEqual([
    ['47e09b',45,50,10,20,'b512'],
    ['47e09b',45,50,10,20,'b256']
  ]);
  expect(calls.at(-1)).toEqual(['47eba5',1]);

  calls.length=0;
  data.setInt32(0x34,1,true);
  data.setInt32(0x48,0x300,true);
  nativeCompositeResourceFrame(state,50,60,1,host);
  expect(calls.some(([address])=>address==='430369')).toBe(true);
});

it('preserves 0x4011F2/401425/4016AB resource-layer reset order',()=>{
  const state={bytes:new Uint8Array(0x1000).fill(0x7f)};
  const data=new DataView(state.bytes.buffer);
  data.setUint32(0x294,0x1234,true);
  state.bytes[0x319]=3;
  data.setUint32(0xdfc,0x11,true);
  data.setUint32(0xe00,0x22,true);
  data.setUint32(0xe04,0x33,true);
  const freed:number[]=[];
  expect(nativeResetResourceLayerPointers(state)).toBe(0x1234);
  expect(state.bytes.slice(0xb4,0x154).every(value=>value===0)).toBe(true);
  expect(nativeRemoveResourceLayerPointer(
    state,0x22,{free:(pointer)=>freed.push(Number(pointer))}
  )).toBe(1);
  expect(state.bytes[0x319]).toBe(2);
  expect(data.getUint32(0xdfc,true)).toBe(0x11);
  expect(data.getUint32(0xe00,true)).toBe(0x33);
  expect(data.getUint32(0xe04,true)).toBe(0);
  nativeResetResourceLayer(state,{
    free:(pointer)=>freed.push(Number(pointer))
  });
  expect(freed).toEqual([0x22,0x11]);
  expect(state.bytes[0x319]).toBe(0);
  expect(data.getUint32(0xfd0,true)).toBe(0);
});

it('preserves 0x401C88 and 0x401E3C visible-position filtering',()=>{
  const state={bytes:new Uint8Array(0x1000)};
  const data=new DataView(state.bytes.buffer);
  data.setUint32(8,2,true);
  data.setUint32(0x0c,2,true);
  data.setUint32(0x298,0x3000,true);
  data.setUint32(0x29c,0x100,true);
  const view={bytes:new Uint8Array(0x1c)};
  const viewData=new DataView(view.bytes.buffer);
  viewData.setUint32(0x14,640,true);
  viewData.setUint32(0x18,440,true);
  const records=[
    {bytes:new Uint8Array(0x24)},
    {bytes:new Uint8Array(0x24)},
    {bytes:new Uint8Array(0x24)}
  ];
  records[1]!.bytes[6]=4;
  records[1]!.bytes[7]=2;
  records[2]!.bytes[6]=30;
  records[2]!.bytes[7]=2;
  const host={
    allocate:()=>0x5000,
    swapHeapState:(value:unknown)=>value
  };
  expect(nativeAppendVisibleResourceLayers(
    state,3,Uint8Array.of(1,2,0xff),{view,battleRecords:records},host
  )).toBe(1);
  expect(data.getInt32(0x31c,true)).toBe(215);
  expect(data.getInt32(0x320,true)).toBe(175);
  expect(data.getUint32(0xc2c,true)).toBe(0x3000);
  expect(nativeAppendVisibleResourceLayerSlot(
    state,1,{view,battleRecords:records},host
  )).toBe(1);
  expect(state.bytes[0x2a4]).toBe(2);
});

it('preserves 0x4014F8 decode, parse and layer counters',()=>{
  const resource=new Uint8Array(0x40);
  const sourceData=new DataView(resource.buffer);
  sourceData.setInt32(4,100,true);
  sourceData.setInt32(8,1,true);
  sourceData.setInt32(0xc,1,true);
  resource[0]=0;
  resource[1]=0;
  resource[2]=0;
  resource[3]=0;
  const payload=0x11c;
  const containerBytes=new Uint8Array(payload+resource.length);
  const header=new DataView(containerBytes.buffer);
  header.setUint32(0x110,resource.length,false);
  header.setUint32(0x114,resource.length,false);
  header.setUint32(0x118,payload,false);
  containerBytes.set(resource,payload);
  const state={bytes:new Uint8Array(0x1000)};
  const destination=new Uint8Array(0x80);
  const container={bytes:new Uint8Array(0),dictionary:new Uint8Array(0)};
  const calls:string[]=[];
  expect(nativeLoadResourceLayer(
    state,'UNIT.E5',0,destination,container,{
      load:()=>containerBytes,
      addressOf:()=>0x2000,
      closeContainer:()=>calls.push('close'),
      reportLoadFailure:()=>calls.push('failure')
    }
  )).toBe(0x41);
  const data=new DataView(state.bytes.buffer);
  expect(data.getUint32(0x298,true)).toBe(0x2000);
  expect(data.getUint32(0x29c,true)).toBe(0x80);
  expect(data.getUint32(4,true)).toBe(2);
  expect(data.getUint32(0xfd0,true)).toBe(0x2040);
  expect(data.getUint32(0x2a0,true)).toBe(0x41);
  expect(calls).toEqual(['close']);
});

it('preserves 0x401386 allocation and 0x4019A4 position writes',()=>{
  const state={bytes:new Uint8Array(0x1000)};
  const data=new DataView(state.bytes.buffer);
  data.setUint32(8,2,true);
  data.setUint32(0x0c,3,true);
  data.setUint32(0x298,0x1000,true);
  data.setUint32(0x29c,0x10,true);
  const calls:string[]=[];
  let next=0x4000;
  const host={
    allocate:(size:number)=>{
      calls.push(`alloc:${size}`);return next++;
    },
    swapHeapState:(value:unknown)=>{
      calls.push(`swap:${String(value)}`);return value===0?0x77:value;
    },
    free:()=>{}
  };
  const positions=Int32Array.of(10,20,30,40,50,60);
  expect(nativeAppendResourceLayerPositions(
    state,3,positions,host
  )).toBe(3);
  expect(data.getInt32(0x31c,true)).toBe(9);
  expect(data.getInt32(0x320,true)).toBe(19);
  expect(data.getUint32(0xc2c,true)).toBe(0x1000);
  expect(data.getUint32(0x2a0,true)).toBe(0x0c);
  expect(data.getUint32(0x31c+8,true)).toBe(29);
  expect(data.getUint32(0xc30,true)).toBe(0x1006);
  expect(data.getUint32(0x31c+16,true)).toBe(49);
  expect(data.getUint32(0xc34,true)).toBe(0x4000);
  expect(state.bytes[0x2a4]).toBe(3);
  expect(state.bytes[0x319]).toBe(1);
  expect(nativeAllocateResourceLayer(state,6,host)).toBe(0x4001);
  expect(data.getUint32(0xdfc+4,true)).toBe(0x4001);
  expect(calls).toEqual([
    'swap:0','alloc:6','swap:119'
    ,'swap:0','alloc:6','swap:119'
  ]);
});

it('preserves 0x401000 header and pointer layout',()=>{
  const state={bytes:new Uint8Array(0x1000)};
  const source=new Uint8Array(0x100);
  source[0]=2;
  source[1]=2;
  source[2]=1;
  source[3]=2;
  new DataView(source.buffer).setInt32(8,2,true);
  new DataView(source.buffer).setInt32(0xc,3,true);
  expect(nativeParseResourceLayerHeader(state,source,0x100000)).toBe(
    0x14+2*0x14+2*6+1*6+2*0x300
  );
  const data=new DataView(state.bytes.buffer);
  expect(data.getUint32(0x14,true)).toBe(0x100014);
  expect(data.getUint32(0x18,true)).toBe(0x100028);
  expect(data.getUint32(0xb4,true)).toBe(0x10003c);
  expect(data.getUint32(0xb8,true)).toBe(0x100042);
  expect(data.getUint32(0x154,true)).toBe(0x100048);
  expect(data.getUint32(500,true)).toBe(0x10004e);
  expect(data.getUint32(504,true)).toBe(0x10034e);
  expect(data.getUint32(0x294,true)).toBe(0x64e);
});
