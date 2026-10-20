export const NATIVE_IMAGE_BASE=0x00400000;
export const NATIVE_IMAGE_SIZE=0x01000000;

function hexBytes(hex:string):Uint8Array{
  const clean=hex.trim();
  if(clean.length%2!==0||!/^[0-9a-f]*$/i.test(clean))throw new Error('Invalid native byte string');
  return Uint8Array.from(clean.match(/../g)??[],value=>parseInt(value,16));
}

/** Linear memory for the original 32-bit address space used by the port. */
export class NativeMemory {
  readonly bytes:Uint8Array;

  constructor(readonly base=NATIVE_IMAGE_BASE,readonly size=NATIVE_IMAGE_SIZE){
    this.bytes=new Uint8Array(size);
  }

  private offset(address:number,length:number):number{
    if(!Number.isInteger(address)||address<this.base||address+length>this.base+this.size){
      throw new RangeError(`Native memory access out of range: 0x${(address>>>0).toString(16)} + ${length}`);
    }
    return address-this.base;
  }

  readU8(address:number):number{return this.bytes[this.offset(address,1)];}
  writeU8(address:number,value:number){this.bytes[this.offset(address,1)]=value&0xff;}
  readU16(address:number):number{const o=this.offset(address,2);return this.bytes[o]|(this.bytes[o+1]<<8);}
  writeU16(address:number,value:number){const o=this.offset(address,2);this.bytes[o]=value&0xff;this.bytes[o+1]=(value>>>8)&0xff;}
  readU32(address:number):number{const o=this.offset(address,4);return (this.bytes[o]|(this.bytes[o+1]<<8)|(this.bytes[o+2]<<16)|(this.bytes[o+3]<<24))>>>0;}
  writeU32(address:number,value:number){const o=this.offset(address,4);this.bytes[o]=value&0xff;this.bytes[o+1]=(value>>>8)&0xff;this.bytes[o+2]=(value>>>16)&0xff;this.bytes[o+3]=(value>>>24)&0xff;}
  readI32(address:number):number{return this.readU32(address)|0;}
  writeI32(address:number,value:number){this.writeU32(address,value>>>0);}
  readBytes(address:number,length:number):Uint8Array{const o=this.offset(address,length);return this.bytes.slice(o,o+length);}
  writeBytes(address:number,input:Uint8Array){const o=this.offset(address,input.length);this.bytes.set(input,o);}
  writeHex(address:number,hex:string){this.writeBytes(address,hexBytes(hex));}
}

