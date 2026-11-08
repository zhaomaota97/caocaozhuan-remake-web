import {describe,expect,it,vi} from 'vitest';
import {
  nativeBeginPresentationFrame,nativeCopyBytes,
  nativeCloseResourceHandle,nativeCloseResourceHandleWrapper,
  nativeCloseResourceHandleWrapper4032,
  nativeEndPresentationFrame,nativeMirrorIndexedRows,
  nativeUpdateFrameOverlayLifetime,
  nativeResourceViewBase,nativeResourceViewPointer,
  nativeReverseIndexedRow
} from '../../src/native/functions/frameResource';

describe('native frame and resource helpers',()=>{
  it('preserves all 0x47FA40 view modes and the limit clamp',()=>{
    const allocate=vi.fn(()=>0x9000);
    expect(nativeResourceViewPointer(
      {limit:0x100,basePointer:0x4000,mode:1},0x180,4,0
    )).toBe(0x4100);
    expect(nativeResourceViewPointer(
      {limit:0x100,basePointer:0x4000,mode:4},0x20,4,0
    )).toBe(0x4020);
    expect(nativeResourceViewPointer(
      {limit:0x100,basePointer:0x4000,mode:2},0x4180,8,3
    )).toBe(0x100);
    expect(nativeResourceViewPointer(
      {limit:0x100000,basePointer:0x4000,mode:2},0x4180,8,3
    )).toBe(0x180);
    expect(allocate).not.toHaveBeenCalled();
    expect(nativeResourceViewPointer(
      {limit:0x100,basePointer:0x4000,mode:3},0x20,4,0
    )).toBe(0);
  });

  it('copies the exact native byte count including overlap-safe input',()=>{
    const source=Uint8Array.from([1,2,3,4]);
    const destination=Uint8Array.from([9,8,7,6]);
    nativeCopyBytes(source.subarray(0,3),destination,2);
    expect([...destination]).toEqual([1,2,7,6]);
    expect(()=>nativeCopyBytes(source,destination,5)).toThrow(RangeError);
  });

  it('preserves 0x41EDF7/41EE53 row reversal order',()=>{
    const source=Uint8Array.from([1,2,3,4,5,6]);
    const destination=new Uint8Array(6);
    nativeReverseIndexedRow(source,destination,0,0,3);
    expect([...destination]).toEqual([3,2,1,0,0,0]);
    nativeMirrorIndexedRows(source,destination,0,0,3,2);
    expect([...destination]).toEqual([3,2,1,6,5,4]);
  });

  it('preserves 0x40E090 base-view dependency',()=>{
    expect(nativeResourceViewBase(
      {limit:0x200,basePointer:0x5000,mode:2}
    )).toBe(0);
    expect(nativeResourceViewBase(
      {limit:0x200,basePointer:0x5000,mode:1}
    )).toBe(0x5000);
  });

  it('preserves byte-wrapped 0x41E5DB/0x41E5F6 nesting',()=>{
    const state={depth:255},beginLayer=vi.fn(),endLayer=vi.fn();
    nativeBeginPresentationFrame(state,{beginLayer,endLayer});
    expect(state.depth).toBe(0);
    expect(beginLayer).toHaveBeenCalledOnce();
    nativeEndPresentationFrame(state,{beginLayer,endLayer});
    expect(state.depth).toBe(0);
    expect(endLayer).not.toHaveBeenCalled();

    state.depth=2;
    nativeEndPresentationFrame(state,{beginLayer,endLayer});
    expect(state.depth).toBe(1);
    expect(endLayer).toHaveBeenCalledOnce();
  });

  it('preserves 0x47EBA5 overlay count and rectangle restore',()=>{
    const state={
      count:1,activeIndex:0,
      x:[5],y:[6],width:[7],height:[8],backupX:[1],backupY:[2]
    };
    const host={
      blitState:{
        enabled:false,paletteInitialized:true,palette:{},
        windows:[{}],contexts:[{}],widths:[7],heights:[8],
        paletteEntries:new Uint8Array(0x400)
      },
      blitHost:{} as any
    };
    expect(nativeUpdateFrameOverlayLifetime(state,1,host)).toBe(false);
    expect(state).toMatchObject({
      count:0,x:[1],y:[2],width:[0],height:[0]
    });
    expect(nativeUpdateFrameOverlayLifetime(state,0,host)).toBe(true);
    expect(state.count).toBe(1);
    state.count=2;
    expect(nativeUpdateFrameOverlayLifetime(state,1,host)).toBe(true);
    expect(state.count).toBe(1);
  });

  it('preserves 0x4192C5 close and handle-zero branches',()=>{
    const failed={handle:0x1234},failClose=vi.fn(()=>false);
    expect(nativeCloseResourceHandle(failed,{closeHandle:failClose})).toBe(0);
    expect(failed.handle).toBe(0x1234);

    const success={handle:0x5678},closeHandle=vi.fn(()=>true);
    expect(nativeCloseResourceHandle(success,{closeHandle})).toBe(1);
    expect(success.handle).toBe(0);
    expect(closeHandle).toHaveBeenCalledWith(0x5678);

    const empty={handle:0},unused=vi.fn(()=>true);
    expect(nativeCloseResourceHandle(empty,{closeHandle:unused})).toBe(1);
    expect(unused).not.toHaveBeenCalled();

    const wrapped={handle:9};
    nativeCloseResourceHandleWrapper(wrapped,{closeHandle:vi.fn(()=>true)});
    expect(wrapped.handle).toBe(0);
    const wrapped4032={handle:10};
    nativeCloseResourceHandleWrapper4032(wrapped4032,{closeHandle:vi.fn(()=>true)});
    expect(wrapped4032.handle).toBe(0);
  });
});
