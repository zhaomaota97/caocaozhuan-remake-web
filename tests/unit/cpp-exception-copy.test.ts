import {describe,expect,it} from 'vitest';
import '../../src/native/registerAll';
import {
  nativeCopyCppException482460,
  type NativeCppExceptionCopyHost
} from '../../src/native/functions/cppExceptionCopy';

class ExceptionMemory implements NativeCppExceptionCopyHost {
  readonly bytes=new Uint8Array(0x10000);
  readonly events:string[]=[];

  readByte(pointer:number):number{
    if(pointer<0||pointer>=this.bytes.length){
      throw new RangeError('invalid native byte read');
    }
    return this.bytes[pointer]!;
  }
  readI32(pointer:number):number{
    if(pointer<0||pointer+4>this.bytes.length){
      throw new RangeError('invalid native dword read');
    }
    return new DataView(this.bytes.buffer).getInt32(pointer,true);
  }
  writeI32(pointer:number,value:number):void{
    if(pointer<0||pointer+4>this.bytes.length){
      throw new RangeError('invalid native dword write');
    }
    new DataView(this.bytes.buffer).setInt32(pointer,value|0,true);
  }
  isBadReadPointer(pointer:number,size:number):boolean{
    return pointer<0||pointer+size>this.bytes.length;
  }
  isBadWritePointer(pointer:number,size:number):boolean{
    return pointer<0||pointer+size>this.bytes.length;
  }
  isBadCodePointer(pointer:number):boolean{
    return pointer<0||pointer>=this.bytes.length;
  }
  memmove(destination:number,source:number,size:number):void{
    this.events.push(`move:${destination}:${source}:${size}`);
    this.bytes.copyWithin(destination,source,source+size);
  }
  indirectCall(target:number,argument?:number):void{
    this.events.push(`jump:${target}:${argument}`);
  }
  restoreExceptionList():void{
    this.events.push('restore');
  }
  call(address:string,...args:unknown[]):number{
    this.events.push(`${address}:${args.length}`);
    return 0;
  }
  abort():never{
    this.events.push('abort');
    throw new Error('abort');
  }
}

function descriptor(
  host:ExceptionMemory,handler=0x100,target=0x300
):void{
  host.writeI32(handler+4,0x200);
  host.writeI32(handler+8,0x10);
  host.bytes[0x208]=1;
  host.writeI32(target+0x14,8);
  host.writeI32(target+0x18,0);
  host.writeI32(target+8,0x40);
  host.writeI32(target+0xc,-1);
}

describe('native C++ exception copy 0x482460',()=>{
  it('copies a relative throw object into the selected frame',()=>{
    const host=new ExceptionMemory();
    descriptor(host);
    host.bytes.set([1,2,3,4,5,6,7,8],0x1040);
    nativeCopyCppException482460(
      {informationPointer:0x1000},0x2000,0x100,0x300,host
    );
    expect([...host.bytes.subarray(0x201c,0x2024)])
      .toEqual([1,2,3,4,5,6,7,8]);
    expect(host.events).toEqual(['move:8220:4160:8']);
  });

  it('adjusts a four-byte stable exception pointer when target bit one is set',()=>{
    const host=new ExceptionMemory();
    descriptor(host);
    host.bytes[0x300]=1;
    host.writeI32(0x300+0x14,4);
    host.writeI32(0x1000,0x1200);
    nativeCopyCppException482460(
      {informationPointer:0x1000},0x2000,0x100,0x300,host
    );
    expect(host.readI32(0x201c)).toBe(0x1240);
    expect(host.events).toEqual(['move:8220:4096:4']);
  });

  it('transfers to the target cleanup address after copying',()=>{
    const host=new ExceptionMemory();
    descriptor(host);
    host.writeI32(0x318,0x400);
    host.bytes.set([9,8,7,6],0x1040);
    nativeCopyCppException482460(
      {informationPointer:0x1000},0x2000,0x100,0x300,host
    );
    expect(host.events).toEqual([
      'move:8220:4160:8','jump:1024:8220'
    ]);
  });

  it('does nothing for an unselected handler descriptor',()=>{
    const host=new ExceptionMemory();
    descriptor(host);
    host.writeI32(0x100+4,0);
    nativeCopyCppException482460(
      {informationPointer:0x1000},0x2000,0x100,0x300,host
    );
    expect(host.events).toEqual([]);
  });

  it('uses the native unexpected-exception path for an invalid source',()=>{
    const host=new ExceptionMemory();
    descriptor(host);
    expect(()=>nativeCopyCppException482460(
      {informationPointer:0x20000},0x2000,0x100,0x300,host
    )).toThrow('abort');
    expect(host.events).toEqual(['48286e:0','abort']);
  });
});
