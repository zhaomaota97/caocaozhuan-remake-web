import {describe,expect,it} from 'vitest';
import {
  nativeCameraCommand416cbb,nativeCameraRectangle,
  nativeEexCameraCommand
} from '../../src/native/script/cameraCommands';

describe('native camera rectangle commands',()=>{
  it('clips S07/S09 rectangles and preserves native center rounding',()=>{
    expect(nativeEexCameraCommand([31,12,31,16,0xffff],20,20)).toEqual({
      left:19,top:12,right:19,bottom:16,mode:0,centerX:19,centerY:14
    });
    expect(nativeEexCameraCommand([16,0,19,0,0xffff],20,20)).toEqual({
      left:16,top:0,right:19,bottom:0,mode:0,centerX:18,centerY:0
    });
    expect(nativeEexCameraCommand([5,5,4,8,0],20,20)).toBeUndefined();
  });

  it('runs 0x416CBB status, global rectangle and 0x45A0CE dispatch',()=>{
    const view={bytes:new Uint8Array(0x1400)};
    const rectangle=new Uint8Array(4);
    const signal={value:0};
    const host={
      view,mapWidth:20,mapHeight:20,
      runtimeModeIsThree:true,rectangle,signal,
      drawRange:()=>{},
      waitTicks:()=>{}
    };
    expect(nativeCameraCommand416cbb(
      [16,0,19,16,0xffff],host
    )).toMatchObject({status:1,rectangle:{
      left:16,top:0,right:19,bottom:16,mode:0
    }});
    expect([...rectangle]).toEqual([16,0,19,16]);
    expect(signal.value).toBe(1);
    expect(nativeCameraCommand416cbb(
      [0x8000,0,0,0,0],host
    )).toEqual({status:5});
  });

  it('runs the complete 0x45A0CE six-pass camera flash',()=>{
    const view={bytes:new Uint8Array(0x1400)};
    const viewData=new DataView(view.bytes.buffer);
    viewData.setUint32(0x14,0x280,true);
    viewData.setUint32(0x18,0x1b8,true);
    const draws:string[]=[];
    const waits:number[]=[];
    expect(nativeCameraRectangle(16,0,19,16,0,1,{
      view,mapWidth:20,mapHeight:20,
      drawRange:(x,y,width,height)=>{
        draws.push(`${x}:${y}:${width}:${height}`);
      },
      waitTicks:ticks=>waits.push(ticks)
    })).toEqual({
      left:16,top:0,right:19,bottom:16,mode:0,
      centerX:18,centerY:8
    });
    expect(draws).toHaveLength(6);
    expect(new Set(draws).size).toBe(1);
    expect(waits).toEqual([10,10,10,10,10,10]);
    expect(view.bytes[0x6c]).toBe(0xff);
    expect(view.bytes[0x6f]).toBe(0x28);
  });
});
