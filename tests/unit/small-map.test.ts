import {describe,expect,it} from 'vitest';
import {
  nativePaintSmallMapUnits,nativeUpdateSmallMapViewport,
  type NativeSmallMapViewportState
} from '../../src/native/functions/smallMap';

describe('native battle small map',()=>{
  it('uses native palette indexes and inclusive 5x5/3x3 rectangles',()=>{
    const calls:string[]=[];
    nativePaintSmallMapUnits([
      {x:1,y:2,affiliation:0,flags:6,active:true},
      {x:3,y:4,affiliation:1,flags:0,active:true},
      {x:5,y:6,affiliation:2,flags:0,active:true},
      {x:7,y:8,affiliation:0,flags:6,active:false}
    ],10,20,{
      setInk:(mode,color,secondary)=>
        calls.push(`ink:${mode}:${color}:${secondary}`),
      drawRectangle:(left,top,right,bottom,operation)=>
        calls.push(`rect:${left}:${top}:${right}:${bottom}:${operation}`)
    });
    expect(calls).toEqual([
      'ink:4:42:0','rect:16:32:20:36:0',
      'ink:4:46:0','rect:17:33:19:35:0',
      'ink:4:173:0','rect:28:44:32:48:0',
      'ink:4:172:0','rect:40:56:44:60:0',
      'ink:4:31:0'
    ]);
  });

  it('updates the viewport from camera and client dimensions',()=>{
    const bytes=new Uint8Array(0x1c);
    const data=new DataView(bytes.buffer);
    data.setUint32(0x04,96,true);
    data.setUint32(0x08,48,true);
    data.setUint32(0x14,960,true);
    data.setUint32(0x18,480,true);
    const state:NativeSmallMapViewportState={
      visible:false,left:0,top:0,right:0,bottom:0
    };
    const calls:string[]=[];
    const host={
      drawBorder:(left:number,top:number,right:number,bottom:number,operation:number)=>{
        calls.push(`border:${left}:${top}:${right}:${bottom}:${operation}`);
      }
    };
    nativeUpdateSmallMapViewport({bytes},3,3,state,host);
    expect(state).toEqual({
      visible:true,left:15,top:9,right:134,bottom:68
    });
    data.setUint32(0x04,0,true);
    data.setUint32(0x08,0,true);
    nativeUpdateSmallMapViewport({bytes},3,3,state,host);
    expect(calls).toEqual([
      'border:15:9:134:68:0',
      'border:15:9:134:68:1',
      'border:3:3:122:62:0'
    ]);
  });
});
