import {describe,expect,it} from 'vitest';
import {
  nativeBitBlt,nativeCreateCompatibleDrawingContext,nativeCreateDibSection,
  nativeGetBitmapObjectDword,nativeReleaseBitmapStorage,
  nativeRepeatCallback,nativeResetGdiState,nativeSetDibColorTable,
  nativeSetGdiState
} from '../../src/native/functions/gdiWrappers';

describe('native GDI and DIB wrappers',()=>{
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
});
