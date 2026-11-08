import {defineNativeFunction} from '../registry';

export interface NativeHeapRetryState {
  callback:((size:number)=>number)|undefined;
}

export interface NativeZeroedHeapState extends NativeHeapRetryState {
  smallThreshold:number;
  retryEnabled:boolean;
}

export interface NativeZeroedHeapHost {
  allocateSmall(sizeUnits:number):Uint8Array|undefined;
  allocateLarge(size:number):Uint8Array|undefined;
}

/**
 * Original 0x484E30 zero-filled CRT allocation.
 *
 * This is the allocator used by 0x484990. The native function rounds nonzero
 * sizes up to a 16-byte boundary, treats zero as one allocation unit, searches
 * the small heap at or below DAT_0049158C, then falls back to
 * HeapAlloc(HEAP_ZERO_MEMORY). A failed allocation enters 0x481000 only when
 * DAT_004BD00C is enabled.
 */
export const nativeAllocateZeroedHeap484e30=defineNativeFunction(
  {
    address:'0x00484E30',name:'FUN_00484e30',
    evidence:
      'docs/native-main/pseudocode/00484e30.c; browser host supplies only ' +
      'the concrete small-heap and HeapAlloc storage'
  },
  (
    elementSize:number,countValue:number,state:NativeZeroedHeapState,
    host:NativeZeroedHeapHost
  ):Uint8Array|undefined=>{
    let requested=Math.imul(elementSize|0,countValue|0)>>>0;
    if(requested<0xffffffe1){
      requested=requested===0?0x10:(requested+0xf)&0xfffffff0;
    }
    while(true){
      let pointer:Uint8Array|undefined;
      if(requested<0xffffffe1){
        if((state.smallThreshold>>>0)<requested){
          pointer=host.allocateLarge(requested);
        }else{
          pointer=host.allocateSmall(requested>>>4);
          if(!pointer)pointer=host.allocateLarge(requested);
        }
        if(pointer){
          pointer.fill(0,0,requested);
        }
      }
      if(pointer)return pointer;
      if(!state.retryEnabled)return undefined;
      if(nativeHeapRetryCallback481000(requested,state)===0)return undefined;
    }
  }
);

/** Original 0x481000 native low-memory retry callback gate. */
export const nativeHeapRetryCallback481000=defineNativeFunction(
  {
    address:'0x00481000',name:'FUN_00481000',
    evidence:'docs/native-main/pseudocode/00481000.c'
  },
  (size:number,state:NativeHeapRetryState):0|1=>{
    if(!state.callback)return 0;
    return state.callback(size>>>0)!==0?1:0;
  }
);

export interface NativeHeapAllocationHost {
  /** Native `DAT_0049158C` small-heap byte threshold. */
  smallThreshold:number;
  /**
   * Native 0x484200 small-block lookup. Page creation, page search, free-run
   * carving and chunk resize are implemented by this module; the host only
   * supplies the concrete page/block storage at the platform boundary.
   */
  allocateSmall(sizeUnits:number):unknown;
  allocateLarge(size:number):unknown;
}

/** Original 0x482900 small-page lookup with HeapAlloc fallback. */
export const nativeAllocateHeapBlock482900=defineNativeFunction(
  {
    address:'0x00482900',name:'FUN_00482900',
    evidence:'docs/native-main/pseudocode/00482900.c'
  },
  (size:number,host:NativeHeapAllocationHost):unknown=>{
    const requested=size>>>0;
    const rounded=(requested+0xf)&0xfffffff0;
    if(rounded<=(host.smallThreshold>>>0)){
      const small=host.allocateSmall((requested+0xf)>>>4);
      if(small!==0&&small!==undefined)return small;
    }
    return host.allocateLarge(rounded);
  }
);

/** Original 0x4828B0 zero-size normalization and low-memory retry loop. */
export const nativeAllocateWithRetry4828b0=defineNativeFunction(
  {
    address:'0x004828B0',name:'FUN_004828b0',
    evidence:'docs/native-main/pseudocode/004828b0.c'
  },
  (
    size:number,retry:number,state:NativeHeapRetryState,
    host:NativeHeapAllocationHost
  ):unknown=>{
    let requested=size>>>0;
    if(requested>=0xffffffe1)return 0;
    if(requested===0)requested=1;
    while(true){
      const pointer=requested<0xffffffe1
        ?nativeAllocateHeapBlock482900(requested,host):0;
      if(pointer!==0&&pointer!==undefined)return pointer;
      if(retry===0)return 0;
      if(nativeHeapRetryCallback481000(requested,state)===0)return 0;
    }
  }
);

/**
 * Original 0x482890 CRT `malloc`-style wrapper. The process retry flag is
 * loaded from the native global and passed unchanged to 0x4828B0.
 */
export const nativeAllocateHeap482890=defineNativeFunction(
  {
    address:'0x00482890',name:'FUN_00482890',
    evidence:'docs/native-main/pseudocode/00482890.c'
  },
  (
    size:number,retryFlag:number,state:NativeHeapRetryState,
    host:NativeHeapAllocationHost
  ):unknown=>nativeAllocateWithRetry4828b0(
    size,retryFlag,state,host
  )
);

export interface NativeHeapBlockLocation {
  page:unknown;
  pointer:unknown;
  block:unknown;
}

export interface NativeHeapFreeHost {
  locate(pointer:unknown):
    NativeHeapBlockLocation|undefined;
  freeSmall(location:NativeHeapBlockLocation):void;
  freeLarge(pointer:unknown):void;
}

/** Original 0x482940 small-block free with HeapFree fallback. */
export const nativeFreeHeapBlock482940=defineNativeFunction(
  {
    address:'0x00482940',name:'FUN_00482940',
    evidence:'docs/native-main/pseudocode/00482940.c'
  },
  (pointer:unknown,host:NativeHeapFreeHost):void=>{
    if(pointer===0||pointer===undefined)return;
    const location=host.locate(pointer);
    if(location)host.freeSmall(location);
    else host.freeLarge(pointer);
  }
);

export interface NativeSmallHeapBlock {
  size:number;
  limit:number;
  committed:boolean;
  firstFree?:number;
  nextFree?:number;
  chunks?:NativeSmallHeapChunk[];
}

export interface NativeSmallHeapChunk {
  data:Uint8Array;
  cursor:number;
  remaining:number;
  next:number;
}

export interface NativeSmallHeapPage {
  base:number;
  end:number;
  next:number;
  previous:number;
  firstFree:number;
  emptyHint:number;
  blocks:NativeSmallHeapBlock[];
}

export interface NativeSmallHeapPageList {
  pages:NativeSmallHeapPage[];
  head:number;
  active:number;
  sentinelFlag:number;
}

export interface NativeHeapBlockAddress {
  pageIndex:number;
  pageBase:number;
  blockIndex:number;
  blockPointer:number;
}

/**
 * Original 0x484140 page lookup and 16-byte block address calculation.
 * The pointer is rejected at or below the page base, at/above the page end,
 * when not 16-byte aligned, or when its low 12 bits are below 0x100.
 */
export const nativeFindHeapBlockAddress484140=defineNativeFunction(
  {
    address:'0x00484140',name:'FUN_00484140',
    evidence:'docs/native-main/pseudocode/00484140.c'
  },
  (
    pointerValue:number,state:NativeSmallHeapPageList
  ):NativeHeapBlockAddress|undefined=>{
    const pointer=pointerValue>>>0;
    let index=state.head;
    const seen=new Set<number>();
    while(true){
      if(index<0||index>=state.pages.length||seen.has(index))return undefined;
      seen.add(index);
      const page=state.pages[index]!;
      if(page.base<pointer&&pointer<page.end)break;
      index=page.next;
    }
    if((pointer&0xf)!==0)return undefined;
    if((pointer&0xfff)<0x100)return undefined;
    const pageBase=pointer&0xfffff000;
    return{
      pageIndex:index,pageBase,
      blockIndex:(pageBase-state.pages[index]!.base)>>>12,
      blockPointer:(
        ((pointer-0x100-pageBase)>>4)+8+pageBase
      )>>>0
    };
  }
);

export interface NativeHeapSizeHost {
  heapSize(pointer:number):number;
}

/**
 * Original 0x482BC0 `_msize`. A small-block address returns its native
 * 16-byte units from the block header; other pointers fall through to
 * HeapSize with the native process heap.
 */
export const nativeHeapSize482bc0=defineNativeFunction(
  {
    address:'0x00482BC0',name:'FUN_00482bc0',
    evidence:'docs/native-main/pseudocode/00482bc0.c'
  },
  (
    pointer:number,state:NativeSmallHeapPageList,host:NativeHeapSizeHost
  ):number=>{
    const location=nativeFindHeapBlockAddress484140(pointer,state);
    if(location){
      const block=state.pages[location.pageIndex]?.blocks[
        location.blockIndex
      ];
      const units=block?.chunks?.[0]?.data[8]??block?.size;
      if(units!==undefined)return (units<<4)>>>0;
    }
    return host.heapSize(pointer)>>>0;
  }
);

export interface NativeHeapChunkResizeState {
  block:NativeSmallHeapBlock;
  chunk:NativeSmallHeapChunk;
}

/**
 * Original 0x4845C0 in-place small-block resize. Increasing walks the
 * remaining zero region and updates the first-free cursor; decreasing marks
 * the block limit 0xF1 and returns the released units to the block size.
 */
export const nativeResizeHeapChunk4845c0=defineNativeFunction(
  {
    address:'0x004845C0',name:'FUN_004845c0',
    evidence:'docs/native-main/pseudocode/004845c0.c'
  },
  (
    state:NativeHeapChunkResizeState,newUnits:number
  ):0|1=>{
    const data=state.chunk.data;
    if(data.length<0x40)return 0;
    const oldUnits=data[8]!;
    const requested=newUnits&0xff;
    if(oldUnits>requested){
      data[8]=requested;
      state.block.limit=0xf1;
      state.block.size=(state.block.size+(oldUnits-requested))>>>0;
      return 1;
    }
    if(oldUnits===requested)return 0;
    const end=8+requested;
    if(end>0x3e)return 0;
    for(let index=8+oldUnits;index<end;index++){
      if(data[index]!==0)return 0;
    }
    data[8]=requested;
    const firstFree=state.block.firstFree??0;
    if(8<=firstFree&&firstFree<end){
      if(end<0x3e){
        state.block.firstFree=end;
        let count=0;
        while(end+count<data.length&&data[end+count]===0)count++;
        state.block.nextFree=count;
      }else{
        state.block.nextFree=0;
        state.block.firstFree=2;
      }
    }
    state.block.size=(state.block.size+(oldUnits-requested))>>>0;
    return 1;
  }
);

export interface NativeHeapReallocHost extends NativeHeapAllocationHost {
  smallThreshold:number;
  locate(pointer:unknown):NativeHeapBlockLocation|undefined;
  copy(destination:unknown,source:unknown,size:number):void;
  heapRealloc(pointer:unknown,size:number):unknown;
  freeSmall(location:NativeHeapBlockLocation|NativeHeapBlockAddress):void;
  freeLarge(pointer:unknown):void;
}

function heapChunkForLocation(
  state:NativeSmallHeapPageList,
  location:{pageIndex:number;blockIndex:number}
):{block:NativeSmallHeapBlock;chunk:NativeSmallHeapChunk}|undefined{
  const block=state.pages[location.pageIndex]?.blocks[
    location.blockIndex
  ];
  const chunk=block?.chunks?.[0];
  return block&&chunk?{block,chunk}:undefined;
}

/**
 * Original 0x482A20 CRT `realloc`. Null performs allocation, zero performs
 * free, small pointers first try in-place resize and then a rounded small
 * allocation, and remaining paths fall back to HeapReAlloc/HeapAlloc. The
 * retry callback controls the final repeat loop.
 */
export const nativeReallocateHeap482a20=defineNativeFunction(
  {
    address:'0x00482A20',name:'FUN_00482a20',
    evidence:'docs/native-main/pseudocode/00482a20.c'
  },
  (
    pointer:unknown,size:number,retryFlag:number,
    state:NativeSmallHeapPageList,retryState:NativeHeapRetryState,
    host:NativeHeapReallocHost
  ):unknown=>{
    if(pointer===0||pointer===undefined){
      return nativeAllocateHeap482890(
        size,retryFlag,retryState,host
      );
    }
    if((size>>>0)===0){
      nativeFreeHeapBlock482940(pointer,{
        locate:host.locate,
        freeSmall:host.freeSmall,
        freeLarge:host.freeLarge
      });
      return 0;
    }
    let requested=size>>>0;
    if(requested<0xffffffe1){
      requested=(requested+0xf)&0xfffffff0;
    }
    while(true){
      let result:unknown=0;
      if(requested<0xffffffe1){
        const location=nativeFindHeapBlockAddress484140(
          Number(pointer)>>>0,state
        );
        if(!location){
          result=host.heapRealloc(pointer,requested);
        }else if(requested<host.smallThreshold){
          const chunkState=heapChunkForLocation(state,location);
          if(!chunkState){
            throw new RangeError('Native small heap chunk is missing');
          }
          const oldUnits=chunkState.chunk.data[8]??0;
          if(nativeResizeHeapChunk4845c0(
            chunkState,requested>>>4
          )!==0){
            return pointer;
          }
          result=host.allocateSmall(requested>>>4);
          if(result!==0&&result!==undefined){
            host.copy(
              result,pointer,Math.min((oldUnits<<4)>>>0,requested)
            );
            host.freeSmall(location);
            return result;
          }
        }else{
          result=host.allocateLarge(requested);
          if(result!==0&&result!==undefined){
            const chunkState=heapChunkForLocation(state,location);
            const oldUnits=chunkState?.chunk.data[8]??0;
            host.copy(
              result,pointer,Math.min((oldUnits<<4)>>>0,requested)
            );
            host.freeSmall(location);
            return result;
          }
        }
        if(result!==0&&result!==undefined)return result;
      }
      if(retryFlag===0)return 0;
      if(nativeHeapRetryCallback481000(requested,retryState)===0)return 0;
    }
  }
);

export interface NativeHeapPageDestroyHost {
  virtualFree(base:number):void;
  freeDescriptor(pageIndex:number):void;
}

/** Original 0x484010 page release, active-page update and list unlink. */
export const nativeDestroyHeapPage484010=defineNativeFunction(
  {
    address:'0x00484010',name:'FUN_00484010',
    evidence:'docs/native-main/pseudocode/00484010.c'
  },
  (
    pageIndex:number,state:NativeSmallHeapPageList,
    host:NativeHeapPageDestroyHost
  ):void=>{
    const page=state.pages[pageIndex];
    if(!page)throw new RangeError('Native heap page is absent');
    host.virtualFree(page.base);
    if(state.active===pageIndex)state.active=page.next;
    if(state.head===pageIndex){
      state.sentinelFlag=-1;
      return;
    }
    const previous=state.pages[page.previous];
    const next=state.pages[page.next];
    if(previous)previous.next=page.next;
    if(next)next.previous=page.previous;
    host.freeDescriptor(pageIndex);
  }
);

export interface NativeHeapBlockFreeHost {
  releaseEmptyPages(count:number):void;
}

/**
 * Original 0x4841A0 block return. The block byte grows by the released size,
 * becomes a free 0xF1-byte region, and every 0x20 full pages triggers release.
 */
export const nativeReturnHeapBlock4841a0=defineNativeFunction(
  {
    address:'0x004841A0',name:'FUN_004841a0',
    evidence:'docs/native-main/pseudocode/004841a0.c'
  },
  (
    pageIndex:number,pageBase:number,block:NativeSmallHeapBlock&{byte:number},
    state:{emptyPageCount:number},host:NativeHeapBlockFreeHost
  ):void=>{
    block.size=(block.size+block.byte)>>>0;
    block.byte=0;
    block.limit=0xf1;
    if(block.size!==0xf0)return;
    state.emptyPageCount++;
    if(state.emptyPageCount===0x20)host.releaseEmptyPages(0x10);
    void pageIndex;void pageBase;
  }
);

export interface NativeHeapEmptyPageHost {
  virtualFree(base:number,size:number):void;
  destroyPage(pageIndex:number):void;
}

/**
 * Original 0x484070 empty-page reclaim. Committed 0xF0 blocks are visited
 * from the end of each page backwards; a page with no remaining committed
 * chunks is removed only when at least one block was released.
 */
export const nativeReleaseEmptyHeapPages484070=defineNativeFunction(
  {
    address:'0x00484070',name:'FUN_00484070',
    evidence:'docs/native-main/pseudocode/00484070.c'
  },
  (
    requestedValue:number,state:NativeSmallHeapPageList,
    emptyState:{emptyPageCount:number},host:NativeHeapEmptyPageHost
  ):void=>{
    let requested=requestedValue|0;
    let pageIndex=state.head;
    const seen=new Set<number>();
    while(requested>0){
      if(
        pageIndex<0||pageIndex>=state.pages.length||seen.has(pageIndex)
      )return;
      seen.add(pageIndex);
      const page=state.pages[pageIndex]!;
      let released=0;
      for(let blockIndex=page.blocks.length-1;blockIndex>=0;blockIndex--){
        const block=page.blocks[blockIndex]!;
        if(block.committed&&block.size===0xf0){
          host.virtualFree(page.base+blockIndex*0x1000,0x1000);
          block.committed=false;
          emptyState.emptyPageCount--;
          page.emptyHint=Math.min(page.emptyHint,blockIndex);
          released++;requested--;
          if(requested===0)break;
        }
      }
      const next=page.next;
      if(
        released!==0&&!page.blocks.some(
          block=>block.committed&&block.size!==0xffffffff
        )
      ){
        host.destroyPage(pageIndex);
      }
      if(next===state.head)return;
      pageIndex=next;
    }
  }
);

export interface NativeHeapPageCreateHost {
  allocatePage():{
    base:number;
    end:number;
  }|undefined;
}

function initializeHeapChunk(
  base:number,blockIndex:number
):NativeSmallHeapChunk{
  const data=new Uint8Array(0x100);
  data[0]=0xf0;
  return{
    data,cursor:8,remaining:0xf0,
    next:(base+blockIndex*0x1000+0x108)>>>0
  };
}

/**
 * Original 0x483EA0 small-heap page creation.
 *
 * The host allocates the virtual range and descriptor container. This function
 * initializes the 16 committed 0x1000 chunks, links the descriptor into the
 * sentinel list, and fills each chunk with its native free-run metadata.
 */
export const nativeCreateSmallHeapPage483ea0=defineNativeFunction(
  {
    address:'0x00483EA0',name:'FUN_00483ea0',
    evidence:'docs/native-main/pseudocode/00483ea0.c'
  },
  (
    state:NativeSmallHeapPageList,host:NativeHeapPageCreateHost
  ):number|undefined=>{
    const allocated=host.allocatePage();
    if(!allocated)return undefined;
    const pageIndex=state.pages.length;
    const sentinel=state.head;
    const previous=sentinel>=0&&state.pages[sentinel]
      ?state.pages[sentinel]!.previous:pageIndex;
    const page:NativeSmallHeapPage={
      base:allocated.base,end:allocated.end,
      next:sentinel,previous,
      firstFree:0,emptyHint:0,
      blocks:Array.from({length:16},(_,blockIndex)=>({
        size:0xf0,limit:0xf1,committed:true,
        chunks:[initializeHeapChunk(allocated.base,blockIndex)]
      }))
    };
    state.pages.push(page);
    if(sentinel>=0&&state.pages[sentinel]){
      const sentinelPage=state.pages[sentinel]!;
      const tail=sentinelPage.previous;
      page.previous=tail;
      page.next=sentinel;
      if(tail>=0&&state.pages[tail])state.pages[tail]!.next=pageIndex;
      sentinelPage.previous=pageIndex;
    }else{
      state.head=pageIndex;
      page.next=pageIndex;
      page.previous=pageIndex;
    }
    return pageIndex;
  }
);

export interface NativeHeapAllocationAddress {
  pageIndex:number;
  blockIndex:number;
  chunkIndex:number;
  offset:number;
}

/**
 * Original 0x484440 contiguous free-run carve. The block is searched from its
 * current cursor, then across the whole chunk; a successful allocation writes
 * the native size byte at the returned location.
 */
export const nativeAllocateFromHeapBlock484440=defineNativeFunction(
  {
    address:'0x00484440',name:'FUN_00484440',
    evidence:'docs/native-main/pseudocode/00484440.c'
  },
  (
    pageIndex:number,blockIndex:number,sizeValue:number,
    state:NativeSmallHeapPageList
  ):NativeHeapAllocationAddress|undefined=>{
    const page=state.pages[pageIndex];
    const block=page?.blocks[blockIndex];
    if(!page||!block||!block.committed)return undefined;
    const size=sizeValue&0xff;
    if(size===0)return undefined;
    const chunks=block.chunks??[];
    for(let chunkIndex=0;chunkIndex<chunks.length;chunkIndex++){
      const chunk=chunks[chunkIndex]!;
      let offset=-1;
      if(
        chunk.remaining>=size
        &&chunk.cursor+size<=chunk.data.length
      )offset=chunk.cursor;
      else if(size<=chunk.data.length){
        for(let candidate=0;candidate+size<=chunk.data.length;candidate++){
          if(Array.from(
            {length:size},(_,index)=>chunk.data[candidate+index]
          ).every(value=>value===0)){
            offset=candidate;break;
          }
        }
      }
      if(offset<0)continue;
      chunk.data[offset]=size;
      if(offset===chunk.cursor){
        chunk.cursor+=size;
        chunk.remaining-=size;
      }
      block.size=Math.max(0,block.size-size);
      return{pageIndex,blockIndex,chunkIndex,offset};
    }
    return undefined;
  }
);

export interface NativeSmallHeapAllocateHost
  extends NativeHeapPageCreateHost {}

/**
 * Original 0x484200 small-allocation page search. Linked pages are searched in
 * order; a missing usable page triggers 0x483EA0 page creation before retrying
 * the current page.
 */
export const nativeAllocateSmallHeap484200=defineNativeFunction(
  {
    address:'0x00484200',name:'FUN_00484200',
    evidence:'docs/native-main/pseudocode/00484200.c'
  },
  (
    size:number,state:NativeSmallHeapPageList,
    host:NativeSmallHeapAllocateHost
  ):NativeHeapAllocationAddress|undefined=>{
    const search=():NativeHeapAllocationAddress|undefined=>{
      let pageIndex=state.head;
      const seen=new Set<number>();
      while(pageIndex>=0&&pageIndex<state.pages.length){
        if(seen.has(pageIndex))break;
        seen.add(pageIndex);
        const page=state.pages[pageIndex]!;
        for(let blockIndex=0;blockIndex<page.blocks.length;blockIndex++){
          const allocation=nativeAllocateFromHeapBlock484440(
            pageIndex,blockIndex,size,state
          );
          if(allocation){
            state.active=pageIndex;
            return allocation;
          }
        }
        pageIndex=page.next;
      }
      return undefined;
    };
    const found=search();
    if(found)return found;
    const created=nativeCreateSmallHeapPage483ea0(state,host);
    if(created===undefined)return undefined;
    state.active=created;
    return search();
  }
);
