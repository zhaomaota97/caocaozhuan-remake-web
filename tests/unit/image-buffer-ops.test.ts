import {expect,it} from 'vitest';
import {
  nativeCopyImageWorkArea426728,nativeFillImageRectangle4265e0,
  nativeFillImageWorkArea4265ae
} from '../../src/native/functions/imageBufferOps';

function host(buffer:Uint8Array,pointers:number[]=[]){
  return {
    allocate:()=>0,
    memoryAt:(pointer:number,size:number)=>{
      pointers.push(pointer);
      return buffer.subarray(0,size);
    }
  };
}

it('fills the 0x4265AE fixed 0x960-byte work area',()=>{
  const buffer=new Uint8Array(0x960);
  const pointers:number[]=[];
  nativeFillImageWorkArea4265ae(
    {limit:0x100000,basePointer:0x1000,mode:4},7,host(buffer,pointers)
  );
  expect(pointers).toEqual([0x1000+200000]);
  expect(buffer.every(value=>value===7)).toBe(true);
});

it('fills the 0x4265E0 0x50-stride rectangle',()=>{
  const buffer=new Uint8Array(0x200);
  const pointers:number[]=[];
  nativeFillImageRectangle4265e0(
    {limit:0x100000,basePointer:0x1000,mode:4},2,3,3,2,9,
    host(buffer,pointers)
  );
  expect(pointers).toEqual([0x1000+200000+3*0x50+2]);
  expect([...buffer.slice(0,4)]).toEqual([9,9,9,0]);
  expect([...buffer.slice(0x50,0x54)]).toEqual([9,9,9,0]);
});

it('copies 0x960 bytes into the 0x426728 image work area',()=>{
  const buffer=new Uint8Array(0x960);
  const source=new Uint8Array(0x960);
  source.fill(0x5a);
  const pointers:number[]=[];
  nativeCopyImageWorkArea426728(
    {limit:0x100000,basePointer:0x2000,mode:4},source,
    host(buffer,pointers)
  );
  expect(pointers).toEqual([0x2000+200000]);
  expect(buffer.every(value=>value===0x5a)).toBe(true);
});
