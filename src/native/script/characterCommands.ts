import {defineNativeFunction} from '../registry';
import {
  nativeReadTriplet,type NativeLeafRecord
} from '../functions/recordLeaves';

export interface NativeCharacterStateHost {
  characterRecord(unitId:number):NativeLeafRecord;
  call(address:string,...args:number[]):number;
}

/** Original 0x40C28C character class/equipment mutation controller. */
export const nativeEexCharacterStateCommand=defineNativeFunction(
  {
    address:'0x0040C28C',
    name:'FUN_0040c28c',
    evidence:'docs/native-main/pseudocode/0040c28c.c'
  },
  (unitId:number,field:number,value:number,host:NativeCharacterStateHost):void=>{
    const id=unitId&0xffff;
    if(id>=0x200)return;
    if(field===0xffff||field===0xff){
      if(host.call('41a190',id)!==0){
        const character=host.characterRecord(id);
        const output={bytes:new Uint8Array(3)};
        const saved=[0,1,2].map(slot=>{
          nativeReadTriplet(character,output,slot);
          return output.bytes[0]!
            |(output.bytes[1]!<<8)|(output.bytes[2]!<<16);
        });
        for(let slot=0;slot<3;slot++)host.call('407dc4',id,slot);
        for(const packed of saved)host.call('40d910',0x004b0770,packed);
      }
      host.call('40dfb0',id,0xff);
      return;
    }
    if(field!==0||host.call('41a190',id)!==0)return;
    let levels=host.call('40c14f')&255;
    levels=(value&0xffff)<0x33
      ?host.call('47fa89',levels,value&0xffff,0x32)&255
      :host.call('47fa9e',levels,(value&0xffff)-0x32)&255;
    if(levels===0)levels=1;
    host.call('41b51e',0x0048bb60,0,0);
    host.call('41b606',0,id,0);
    let classId=host.call('406610',id)&255;
    if(classId<0x27){
      classId=(classId+(levels<0x1e?(levels>0x0e?1:0):2))&255;
    }
    host.call('40e010',id,0);
    host.call('4073b8',id,levels,0);
    host.call('40dff0',id,classId);
    host.call('407fe7',id,0,1);
    host.call('407fe7',id,1,1);
    host.call('40dfb0',id,0);
  }
);
