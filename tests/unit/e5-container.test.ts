import {existsSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {describe,expect,it} from 'vitest';
import {
  nativeOpenE5Container,nativeReadE5Bits,nativeReadE5Integer,
  nativeReadE5Resource,type NativeE5Container,type NativeE5ReadState
} from '../../src/native/functions/e5Container';

function emptyContainer():NativeE5Container{
  return{bytes:new Uint8Array(0),dictionary:new Uint8Array(0)};
}

function writeU32BE(bytes:Uint8Array,offset:number,value:number){
  bytes[offset]=value>>>24;
  bytes[offset+1]=value>>>16;
  bytes[offset+2]=value>>>8;
  bytes[offset+3]=value;
}

describe('native E5 container reader',()=>{
  it('reads the native bit codes and dictionary-backed resources',()=>{
    const compressed=new Uint8Array(0x11d);
    compressed[0x10]=0x41;
    writeU32BE(compressed,0x110,1);
    writeU32BE(compressed,0x114,3);
    writeU32BE(compressed,0x118,0x11c);
    compressed[0x11c]=0;
    const record=emptyContainer();
    expect(nativeOpenE5Container(
      record,'TEST.E5',{load:name=>name==='TEST.E5'?compressed:undefined}
    )).toBe(true);
    const result=nativeReadE5Resource(record,0);
    expect(result.outputSize).toBe(3);
    expect(new TextDecoder().decode(result.output)).toBe('AAA');
  });

  it('uses the same prefix reader for back-reference lengths',()=>{
    const bits:number[]=[];
    const pushInteger=(token:number)=>{
      for(let width=1;width<=16;width++){
        const prefix=(1<<width)-2;
        if(token>=prefix&&token-prefix<(1<<width)){
          for(let bit=width-1;bit>=0;bit--)bits.push((prefix>>>bit)&1);
          const suffix=token-prefix;
          for(let bit=width-1;bit>=0;bit--)bits.push((suffix>>>bit)&1);
          return;
        }
      }
      throw new Error('Unable to encode native E5 integer');
    };
    pushInteger(257);
    while(bits.length%8!==0)bits.push(0);
    const stream=Uint8Array.from(
      Array.from({length:bits.length/8},(_,byte)=>
        bits.slice(byte*8,byte*8+8).reduce((value,bit)=>value*2+bit,0)
      )
    );
    const state:NativeE5ReadState={
      source:stream,cursor:0,byte:0,bitsLeft:0
    };
    expect(nativeReadE5Integer(state)).toBe(257);
    expect(nativeReadE5Bits(state,1)).toBe(-1);
  });

  const nativeData=resolve('../sanguozhi/Data.e5');
  it.skipIf(!existsSync(nativeData))(
    'matches every extracted DATA.E5 resource byte-for-byte',
    ()=>{
      const source=readFileSync(nativeData);
      const record=emptyContainer();
      expect(nativeOpenE5Container(
        record,'DATA.E5',{load:()=>source}
      )).toBe(true);
      for(let index=0;index<10;index++){
        const decoded=nativeReadE5Resource(record,index).output!;
        const extracted=readFileSync(
          `public/assets/native-extracted/Data/resource_${String(index).padStart(4,'0')}.bin`
        );
        expect(Buffer.from(decoded),`DATA.E5[${index}]`).toEqual(extracted);
      }
    }
  );
});
