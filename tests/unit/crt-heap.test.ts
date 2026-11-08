import {expect,it} from 'vitest';
import {
  nativeAllocateHeapBlock482900,nativeAllocateWithRetry4828b0,
  nativeAllocateHeap482890,
  nativeAllocateZeroedHeap484e30,
  nativeAllocateFromHeapBlock484440,nativeAllocateSmallHeap484200,
  nativeCreateSmallHeapPage483ea0,
  nativeDestroyHeapPage484010,nativeFindHeapBlockAddress484140,
  nativeFreeHeapBlock482940,nativeHeapRetryCallback481000,
  nativeHeapSize482bc0,
  nativeResizeHeapChunk4845c0,
  nativeReallocateHeap482a20,
  nativeReleaseEmptyHeapPages484070,nativeReturnHeapBlock4841a0,
  type NativeSmallHeapPageList
} from '../../src/native/functions/crtHeap';

it('preserves 0x484E30 rounded zero-filled allocation order',()=>{
  const calls:string[]=[];
  const small=new Uint8Array(32);
  small.fill(0xff);
  const allocation=nativeAllocateZeroedHeap484e30(
    0,1,{smallThreshold:0x100,retryEnabled:false,callback:undefined},{
      allocateSmall:units=>{
        calls.push(`small:${units}`);
        return small;
      },
      allocateLarge:size=>{
        calls.push(`large:${size}`);
        return undefined;
      }
    }
  );
  expect(allocation).toBe(small);
  expect(calls).toEqual(['small:1']);
  expect(Array.from(small.subarray(0,0x10))).toEqual(
    Array.from({length:0x10},()=>0)
  );
  expect(small[0x10]).toBe(0xff);

  calls.length=0;
  expect(nativeAllocateZeroedHeap484e30(
    17,1,{smallThreshold:0x10,retryEnabled:false,callback:undefined},{
      allocateSmall:units=>{
        calls.push(`small:${units}`);return undefined;
      },
      allocateLarge:size=>{
        calls.push(`large:${size}`);return new Uint8Array(size);
      }
    }
  )).toHaveLength(32);
  expect(calls).toEqual(['large:32']);

  calls.length=0;
  expect(nativeAllocateZeroedHeap484e30(
    17,1,{smallThreshold:0x20,retryEnabled:false,callback:undefined},{
      allocateSmall:units=>{
        calls.push(`small:${units}`);return undefined;
      },
      allocateLarge:size=>{
        calls.push(`large:${size}`);return new Uint8Array(size);
      }
    }
  )).toHaveLength(32);
  expect(calls).toEqual(['small:2','large:32']);
});

it('retries 0x484E30 only through the native callback gate',()=>{
  const calls:string[]=[];
  let attempts=0;
  const state={smallThreshold:0x100,retryEnabled:true,callback:(size:number)=>{
    calls.push(`retry:${size}`);
    return 1;
  }};
  expect(nativeAllocateZeroedHeap484e30(32,1,state,{
    allocateSmall:units=>{
      calls.push(`small:${units}`);
      return ++attempts===2?new Uint8Array(units*0x10):undefined;
    },
    allocateLarge:size=>{
      calls.push(`large:${size}`);return undefined;
    }
  })).toHaveLength(32);
  expect(calls).toEqual(['small:2','large:32','retry:32','small:2']);

  calls.length=0;
  expect(nativeAllocateZeroedHeap484e30(
    0xffffffff,1,{
      smallThreshold:0x100,retryEnabled:true,
      callback:size=>{
        calls.push(`retry:${size}`);return 0;
      }
    },{
      allocateSmall:()=>{
        calls.push('small');return undefined;
      },
      allocateLarge:()=>{
        calls.push('large');return undefined;
      }
    }
  )).toBeUndefined();
  expect(calls).toEqual(['retry:4294967295']);
});

it('preserves the 0x481000 low-memory retry callback gate',()=>{
  expect(nativeHeapRetryCallback481000(7,{callback:undefined})).toBe(0);
  expect(nativeHeapRetryCallback481000(7,{
    callback:()=>0
  })).toBe(0);
  const sizes:number[]=[];
  expect(nativeHeapRetryCallback481000(0xffffffff,{
    callback:size=>{sizes.push(size);return 1;}
  })).toBe(1);
  expect(sizes).toEqual([0xffffffff]);
});

it('preserves the 0x482900 small lookup and HeapAlloc fallback',()=>{
  const calls:string[]=[];
  expect(nativeAllocateHeapBlock482900(17,{
    smallThreshold:0x100,
    allocateSmall:units=>{
      calls.push(`small:${units}`);
      return {id:'small'};
    },
    allocateLarge:size=>{
      calls.push(`large:${size}`);
      return {id:'large'};
    }
  })).toEqual({id:'small'});
  expect(calls).toEqual(['small:2']);
  calls.length=0;
  expect(nativeAllocateHeapBlock482900(17,{
    smallThreshold:0x100,
    allocateSmall:units=>{
      calls.push(`small:${units}`);
      return 0;
    },
    allocateLarge:size=>{
      calls.push(`large:${size}`);
      return {id:'large'};
    }
  })).toEqual({id:'large'});
  expect(calls).toEqual(['small:2','large:32']);
  calls.length=0;
  expect(nativeAllocateHeapBlock482900(0x101,{
    smallThreshold:0x100,
    allocateSmall:units=>{
      calls.push(`small:${units}`);
      return {id:'small'};
    },
    allocateLarge:size=>{
      calls.push(`large:${size}`);
      return {id:'large'};
    }
  })).toEqual({id:'large'});
  expect(calls).toEqual(['large:272']);
});

it('normalizes zero and retries 0x4828B0 allocation in native order',()=>{
  const calls:string[]=[];
  let smallAttempts=0;
  const result=nativeAllocateWithRetry4828b0(
    0,1,{
      callback:size=>{
        calls.push(`retry:${size}`);return 1;
      }
    },{
      smallThreshold:0x100,
      allocateSmall:units=>{
        calls.push(`small:${units}`);
        return ++smallAttempts===2?{id:'small'}:0;
      },
      allocateLarge:size=>{
        calls.push(`large:${size}`);return 0;
      }
    }
  );
  expect(result).toEqual({id:'small'});
  expect(calls).toEqual([
    'small:1','large:16','retry:1','small:1'
  ]);
  expect(nativeAllocateWithRetry4828b0(
    0xffffffe1,1,{callback:()=>1},{
      smallThreshold:0x100,
      allocateSmall:()=>{throw new Error('unreachable');},
      allocateLarge:()=>{throw new Error('unreachable');}
    }
  )).toBe(0);
});

it('routes 0x482890 through the native retry flag and allocator',()=>{
  const calls:string[]=[];
  expect(nativeAllocateHeap482890(17,1,{callback:()=>1},{
    smallThreshold:0x100,
    allocateSmall:units=>{
      calls.push(`small:${units}`);
      return 0;
    },
    allocateLarge:size=>{
      calls.push(`large:${size}`);
      return {id:'allocation'};
    }
  })).toEqual({id:'allocation'});
  expect(calls).toEqual(['small:2','large:32']);
});

it('routes 0x482940 small blocks and unfound pointers in native order',()=>{
  const calls:string[]=[];
  const location={page:'page',pointer:'normalized',block:'block'};
  nativeFreeHeapBlock482940('allocation',{
    locate:pointer=>{
      calls.push(`locate:${String(pointer)}`);
      return location;
    },
    freeSmall:value=>calls.push(`small:${String(value.block)}`),
    freeLarge:pointer=>calls.push(`large:${String(pointer)}`)
  });
  expect(calls).toEqual(['locate:allocation','small:block']);
  calls.length=0;
  nativeFreeHeapBlock482940('large',{
    locate:pointer=>{
      calls.push(`locate:${String(pointer)}`);return undefined;
    },
    freeSmall:()=>calls.push('small'),
    freeLarge:pointer=>calls.push(`large:${String(pointer)}`)
  });
  expect(calls).toEqual(['locate:large','large:large']);
  calls.length=0;
  nativeFreeHeapBlock482940(0,{
    locate:()=>{calls.push('locate');return undefined;},
    freeSmall:()=>calls.push('small'),
    freeLarge:()=>calls.push('large')
  });
  expect(calls).toEqual([]);
});

it('computes 0x484140 page and 16-byte block addresses',()=>{
  const list:NativeSmallHeapPageList={
    head:0,active:1,sentinelFlag:0,
    pages:[
      {base:0,end:0,next:1,previous:1,firstFree:0,emptyHint:0,blocks:[]},
      {
        base:0x100000,end:0x104000,next:0,previous:0,
        firstFree:0,emptyHint:0,blocks:Array.from({length:16},()=>({
          size:0xf0,limit:0xf1,committed:true
        }))
      }
    ]
  };
  const allocation=0x100100;
  expect(nativeFindHeapBlockAddress484140(0x100100,list)).toEqual({
    pageIndex:1,pageBase:0x100000,blockIndex:0,blockPointer:0x100008
  });
  expect(nativeFindHeapBlockAddress484140(0x100080,list)).toBeUndefined();
  expect(nativeFindHeapBlockAddress484140(0x100111,list)).toBeUndefined();
});

it('returns small-block and HeapSize values through 0x482BC0',()=>{
  const state:NativeSmallHeapPageList={
    head:0,active:0,sentinelFlag:0,
    pages:[{
      base:0x100000,end:0x104000,next:0,previous:0,
      firstFree:0,emptyHint:0,
      blocks:[{
        size:0xf0,limit:0xf1,committed:true,
        chunks:[{data:new Uint8Array(0x100),cursor:12,remaining:0xf0,next:0}]
      }]
    }]
  };
  state.pages[0]!.blocks[0]!.chunks![0]!.data[8]=5;
  const sizes:number[]=[];
  expect(nativeHeapSize482bc0(0x100100,state,{
    heapSize:pointer=>{
      sizes.push(pointer);
      return 123;
    }
  })).toBe(0x50);
  expect(sizes).toEqual([]);
  expect(nativeHeapSize482bc0(0x500000,state,{
    heapSize:pointer=>{
      sizes.push(pointer);
      return 123;
    }
  })).toBe(123);
  expect(sizes).toEqual([0x500000]);
});

it('resizes 0x4845C0 chunks in place and updates free metadata',()=>{
  const data=new Uint8Array(0x40);
  data[8]=8;
  data[21]=7;
  const block={size:0xf0,limit:0x10,committed:true,firstFree:10,nextFree:4};
  const chunk={data,cursor:8,remaining:0xf0,next:0};
  expect(nativeResizeHeapChunk4845c0({block,chunk},12)).toBe(1);
  expect(data[8]).toBe(12);
  expect(block).toMatchObject({firstFree:20,nextFree:1,size:0xec});

  expect(nativeResizeHeapChunk4845c0({block,chunk},4)).toBe(1);
  expect(data[8]).toBe(4);
  expect(block).toMatchObject({limit:0xf1,size:0xf4});

  data[8]=8;
  data[16]=1;
  expect(nativeResizeHeapChunk4845c0({block,chunk},12)).toBe(0);
  expect(data[8]).toBe(8);
});

it('routes 0x482A20 through inline, small and large reallocation',()=>{
  const page={
    base:0x100000,end:0x104000,next:0,previous:0,
    firstFree:0,emptyHint:0,
    blocks:[{
      size:0xf0,limit:0x10,committed:true,firstFree:10,nextFree:0,
      chunks:[{data:new Uint8Array(0x40),cursor:8,remaining:0xf0,next:0}]
    }]
  };
  const state={pages:[page],head:0,active:0,sentinelFlag:0};
  page.blocks[0]!.chunks![0]!.data[8]=1;
  const allocation=0x100100;
  const events:string[]=[];
  const host={
    smallThreshold:0x100,
    allocateSmall:(units:number)=>{
      events.push(`small:${units}`);return 'small-result';
    },
    allocateLarge:(size:number)=>{
      events.push(`large:${size}`);return 'large-result';
    },
    locate:(pointer:unknown)=>({
      page:{index:0},pointer,block:{index:0}
    }),
    copy:(_destination:unknown,_source:unknown,size:number)=>
      events.push(`copy:${size}`),
    heapRealloc:(_pointer:unknown,size:number)=>{
      events.push(`realloc:${size}`);return 'realloc-result';
    },
    freeSmall:()=>events.push('free-small'),
    freeLarge:()=>events.push('free-large')
  };
  expect(nativeReallocateHeap482a20(
    allocation,32,0,state,{callback:undefined},host
  )).toBe(allocation);
  expect(events).toEqual([]);
  expect(page.blocks[0]!.chunks![0]!.data[8]).toBe(2);

  page.blocks[0]!.chunks![0]!.data[8]=1;
  page.blocks[0]!.chunks![0]!.data[9]=1;
  expect(nativeReallocateHeap482a20(
    allocation,32,0,state,{callback:undefined},host
  )).toBe('small-result');
  expect(events).toEqual(['small:2','copy:16','free-small']);

  events.length=0;
  expect(nativeReallocateHeap482a20(
    allocation,0x200,0,state,{callback:undefined},host
  )).toBe('large-result');
  expect(events).toEqual(['large:512','copy:16','free-small']);
});

it('unlinks 0x484010 pages and preserves the sentinel branch',()=>{
  const list:NativeSmallHeapPageList={
    head:0,active:1,sentinelFlag:0,
    pages:[
      {base:0,end:0,next:1,previous:2,firstFree:0,emptyHint:0,blocks:[]},
      {
        base:0x200000,end:0x201000,next:2,previous:0,
        firstFree:0,emptyHint:0,blocks:[]
      },
      {
        base:0x300000,end:0x301000,next:0,previous:1,
        firstFree:0,emptyHint:0,blocks:[]
      }
    ]
  };
  const calls:string[]=[];
  nativeDestroyHeapPage484010(1,list,{
    virtualFree:base=>calls.push(`free:${base.toString(16)}`),
    freeDescriptor:index=>calls.push(`descriptor:${index}`)
  });
  expect(calls).toEqual(['free:200000','descriptor:1']);
  expect(list.pages[0]!.next).toBe(2);
  expect(list.pages[2]!.previous).toBe(0);
  expect(list.active).toBe(2);
  nativeDestroyHeapPage484010(0,list,{
    virtualFree:()=>calls.push('sentinel-free'),
    freeDescriptor:()=>calls.push('sentinel-descriptor')
  });
  expect(list.sentinelFlag).toBe(-1);
  expect(calls).toEqual([
    'free:200000','descriptor:1','sentinel-free'
  ]);
});

it('returns 0x4841A0 blocks and reclaims after 0x20 empty pages',()=>{
  const block={size:0xe0,limit:0x10,committed:true,byte:0x10};
  const state={emptyPageCount:0x1f};
  const calls:number[]=[];
  nativeReturnHeapBlock4841a0(0,0x100000,block,state,{
    releaseEmptyPages:count=>calls.push(count)
  });
  expect(block).toMatchObject({size:0xf0,limit:0xf1});
  expect(block.byte).toBe(0);
  expect(state.emptyPageCount).toBe(0x20);
  expect(calls).toEqual([0x10]);
});

it('reclaims 0x484070 committed pages from the end',()=>{
  const list:NativeSmallHeapPageList={
    head:0,active:0,sentinelFlag:0,
    pages:[{
      base:0x100000,end:0x104000,next:0,previous:0,
      firstFree:0,emptyHint:0x3ff,
      blocks:Array.from({length:2},()=>({
        size:0xf0,limit:0xf1,committed:true
      }))
    }]
  };
  const state={emptyPageCount:2};
  const calls:string[]=[];
  nativeReleaseEmptyHeapPages484070(2,list,state,{
    virtualFree:(base,size)=>calls.push(`free:${base.toString(16)}:${size}`),
    destroyPage:index=>calls.push(`destroy:${index}`)
  });
  expect(calls).toEqual([
    'free:101000:4096','free:100000:4096','destroy:0'
  ]);
  expect(state.emptyPageCount).toBe(0);
});

it('creates the 0x483EA0 small heap page and initializes 16 chunks',()=>{
  const state:NativeSmallHeapPageList={
    pages:[],head:-1,active:-1,sentinelFlag:-1
  };
  expect(nativeCreateSmallHeapPage483ea0(state,{
    allocatePage:()=>({base:0x100000,end:0x104000})
  })).toBe(0);
  expect(state.head).toBe(0);
  expect(state.pages[0]!.blocks).toHaveLength(16);
  expect(state.pages[0]!.blocks[0]!.chunks?.[0]).toMatchObject({
    cursor:8,remaining:0xf0
  });
  expect(state.pages[0]!.blocks[0]!.chunks?.[0]!.data[0]).toBe(0xf0);
});

it('carves a contiguous region with 0x484440',()=>{
  const state:NativeSmallHeapPageList={
    pages:Array.from({length:1},()=>({
      base:0x100000,end:0x104000,next:0,previous:0,
      firstFree:0,emptyHint:0,
      blocks:[{
        size:0xf0,limit:0xf1,committed:true,
        chunks:[{data:new Uint8Array(0x100),cursor:8,remaining:0xf0,next:0}]
      }]
    })),
    head:0,active:0,sentinelFlag:0
  };
  expect(nativeAllocateFromHeapBlock484440(0,0,4,state)).toEqual({
    pageIndex:0,blockIndex:0,chunkIndex:0,offset:8
  });
  expect(state.pages[0]!.blocks[0]!.chunks![0]!.data[8]).toBe(4);
  expect(state.pages[0]!.blocks[0]!.chunks![0]!.cursor).toBe(12);
});

it('searches and creates pages through 0x484200',()=>{
  const state:NativeSmallHeapPageList={
    pages:[],head:-1,active:-1,sentinelFlag:-1
  };
  const allocation=nativeAllocateSmallHeap484200(8,state,{
    allocatePage:()=>({base:0x200000,end:0x204000})
  });
  expect(allocation).toEqual({
    pageIndex:0,blockIndex:0,chunkIndex:0,offset:8
  });
  expect(state.active).toBe(0);
});
