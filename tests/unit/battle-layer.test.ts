import {describe,expect,it} from 'vitest';
import {
  nativeBuildBattleLayer456de6
} from '../../src/native/functions/battleLayer';

describe('native battle layer reconstruction',()=>{
  it('writes low object types and composes the clipped 3x3 gate surface',()=>{
    const objects=new Uint8Array(0xfa*5).fill(0xff);
    const writeObject=(
      index:number,x:number,y:number,terrain:number,type:number
    ):void=>{
      const offset=index*5;
      objects[offset]=x;
      objects[offset+1]=y;
      objects[offset+2]=terrain;
      objects[offset+3]=index;
      objects[offset+4]=type;
    };
    writeObject(0,1,2,0x70,1);
    writeObject(1,1,1,0x80,4);

    const layer=new Uint8Array(8000+0x640+12);
    const resource=new Uint8Array(0x5100);
    for(let index=0;index<9;index++)resource[index*0x900]=index;
    const gateE5=new Uint8Array(0x120+resource.length);
    const gateHeader=new DataView(gateE5.buffer);
    gateHeader.setUint32(0x110,resource.length,false);
    gateHeader.setUint32(0x114,resource.length,false);
    gateHeader.setUint32(0x118,0x120,false);
    gateE5.set(resource,0x120);
    const gate=new Uint8Array(resource.length);
    const tiles=Array.from(
      {length:12},(_,index)=>new Uint8Array(0x900).fill(index)
    );
    const calls:string[]=[];
    const loads:string[]=[];
    nativeBuildBattleLayer456de6({
      objects,mapWidth:4,mapHeight:3
    },{
      view:(buffer,offset,length)=>buffer.subarray(offset,offset+length),
      load:(name:string)=>{
        loads.push(name);
        return name==='GATE.E5'?gateE5:undefined;
      },
      closeHandle:()=>true,
      call:(address:string,...args:unknown[])=>{
        calls.push(`${address}:${args.map(String).join(',')}`);
        if(address==='47fa40'){
          if(args[0]==='4aeb38')return layer;
          if(args[0]==='4ae4c8')return gate;
          if(args[0]==='4ae4a8'){
            return tiles[Math.trunc(Number(args[1])/0x900)];
          }
        }
        return 0;
      }
    });

    expect(layer[8000+1+2*4]).toBe(1);
    expect(layer[0x640+1+2*4]).toBe(0x70);
    expect(layer[8000+1+1*4]).toBe(0);
    expect(layer[0x640+1+1*4]).toBe(0x80);
    expect(Array.from({length:9},(_,index)=>gate[index*0x900]))
      .toEqual([0,1,2,3,4,5,6,7,8]);
    expect([0,1,2,4,5,6,8,9,10].map(
      index=>tiles[index]![0]
    )).toEqual([0,1,2,3,4,5,6,7,8]);
    expect(loads).toEqual(['GATE.E5']);
    expect(calls.at(-1)).toBe('47fa40:4aeb38,0,0,4');
  });

  it('skips the native 0xFF object and enforces the object table size',()=>{
    const layer=new Uint8Array(8000+0x640+12);
    let calls=0;
    nativeBuildBattleLayer456de6({
      objects:new Uint8Array(0xfa*5).fill(0xff),
      mapWidth:4,mapHeight:3
    },{
      load:()=>undefined,
      closeHandle:()=>true,
      call:()=>{
        calls++;
        return layer;
      }
    });
    expect(calls).toBe(0);
    expect(()=>nativeBuildBattleLayer456de6({
      objects:new Uint8Array(3),mapWidth:1,mapHeight:1
    },{load:()=>undefined,closeHandle:()=>true,call:()=>0})).toThrow(
      'Native battle-layer object table is truncated'
    );
  });
});
