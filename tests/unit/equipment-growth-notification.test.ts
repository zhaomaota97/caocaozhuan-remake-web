import {describe,expect,it} from 'vitest';
import {
  nativePresentEquipmentGrowth4083ef
} from '../../src/native/functions/equipmentGrowthNotification';
import {createNativeTextState} from '../../src/native/functions/textState';
import {
  NATIVE_ARMOR_LEVEL_UP_FORMAT,NATIVE_WEAPON_LEVEL_UP_FORMAT
} from '../../src/native/functions/nativeMessages';

const encoded=(bytes:Uint8Array)=>`bytes:${Array.from(bytes)
  .map(value=>value.toString(16).padStart(2,'0')).join('')}`;

function writeDword(bytes:Uint8Array,offset:number,value:number):void{
  bytes[offset]=value;
  bytes[offset+1]=value>>>8;
  bytes[offset+2]=value>>>16;
  bytes[offset+3]=value>>>24;
}

function createRecord(
  name:string,category=0,base=10,growth=10
):{bytes:Uint8Array}{
  const bytes=new Uint8Array(0x19);
  bytes.set(Uint8Array.from(name,character=>character.charCodeAt(0)));
  bytes[0x0b]=category;
  bytes[0x11]=category;
  bytes[0x15]=base;
  bytes[0x17]=growth;
  return{bytes};
}

function createHost(events:string[]){
  const gbk=new TextDecoder('gbk');
  const unit={bytes:new Uint8Array(0x60)};
  unit.bytes.set(
    Uint8Array.from('123CaoCao\0',character=>character.charCodeAt(0)),8
  );
  unit.bytes[0x2e]=1;
  unit.bytes[0x2f]=3;
  const equipment=Array.from(
    {length:256},()=>createRecord('Sword',0,10,10)
  );
  const dialog={bytes:new Uint8Array(0x1c)};
  const text=createNativeTextState();
  writeDword(dialog.bytes,0x14,0x2d0);
  writeDword(dialog.bytes,0x18,0x210);
  return{
    unit,
    equipment,
    text,
    host:{
      unitRecord:()=>unit,
      equipmentRecords:equipment,
      runtimeMode:{bytes:Uint8Array.of(3)},
      dialog,
      text,
      call:(address:string,...args:Array<number|string|Uint8Array|undefined>)=>{
        events.push(`call:${address}:${args.map(value=>
          value instanceof Uint8Array?encoded(value):String(value)
        ).join(',')}`);
        return 0;
      },
      drawText:(
        text:Uint8Array,x:number,y:number,color:number
      )=>events.push(
        `text:${gbk.decode(text)}:${x}:${y}:${color}`
      ),
      drawNumber:(
        value:number,x:number,y:number,color:number
      )=>events.push(`number:${value}:${x}:${y}:${color}`)
    }
  };
}

describe('native equipment growth notification',()=>{
  it('preserves the corrected cdecl guards and slot-zero call order',()=>{
    const events:string[]=[];
    const fixture=createHost(events);
    nativePresentEquipmentGrowth4083ef(0,0,fixture.host);
    expect(events.slice(0,15)).toEqual([
      'call:45778f:0,12,0,0',
      'call:45778f:0,7,0,0',
      'call:45778f:0,1,0,0',
      'call:47467a:4b69b0,13,1',
      `call:42f699:${encoded(NATIVE_WEAPON_LEVEL_UP_FORMAT)},2`,
      'call:4032b0:[object Object]',
      'call:41fb35:[object Object],ITEM.E5',
      'call:47fa40:4ae4c8,0,0,4',
      'call:41fc89:[object Object],1,0',
      'call:4192c5:[object Object]',
      'call:41e5db:',
      'call:4735bb:240,216,240,96,0',
      'call:47d1f1:4,31,0',
      'call:47fa40:4ae4c8,0,0,4',
      'call:47e09b:256,232,32,32,0'
    ]);
    expect(events.some(event=>/^call:40(?:ed0a|ec84|ecbc|ed36):/.test(event)))
      .toBe(false);
    expect(fixture.text.bytes[0]).toBe(4);
    expect(fixture.text.bytes[1]).toBe(0x2a);
    expect(new DataView(fixture.text.bytes.buffer).getInt32(0x34,true)).toBe(0);
    expect(events).toContain('text:Sword:39:228:31');
    expect(events).toContain('text:CaoCao:39:252:58');
    expect(events).toContain('text:CaoCao:46:252:31');
    expect(events).toContain('text:攻击力:36:284:31');
    expect(events).toContain('number:20:44:284:31');
    expect(events).toContain('number:30:51:284:42');
    expect(events.slice(-6)).toEqual([
      'call:41e5f6:',
      'call:403340:4b1b18,10',
      'call:42c4e0:',
      'call:42c646:40',
      'call:473623:4b6930',
      'call:4032d0:[object Object]'
    ]);
  });

  it('uses the defense sequence and skips animation outside mode three',()=>{
    const events:string[]=[];
    const fixture=createHost(events);
    fixture.unit.bytes[0x31]=1;
    nativePresentEquipmentGrowth4083ef(0,1,fixture.host);
    expect(events.slice(0,2)).toEqual([
      'call:45778f:0,12,0,0',
      'call:45778f:0,2,0,1'
    ]);
    expect(events).toContain('text:防御力:36:284:31');
    expect(events).toContain(
      `call:42f699:${encoded(NATIVE_ARMOR_LEVEL_UP_FORMAT)},2`
    );

    events.length=0;
    fixture.host.runtimeMode.bytes[0]=4;
    nativePresentEquipmentGrowth4083ef(0,1,fixture.host);
    expect(events[0]).toBe('call:4032b0:[object Object]');
    expect(events.some(event=>event.startsWith('call:45778f'))).toBe(false);
  });

  it('does not touch the host outside the native unit/slot guard',()=>{
    const events:string[]=[];
    const fixture=createHost(events);
    nativePresentEquipmentGrowth4083ef(0x200,0,fixture.host);
    nativePresentEquipmentGrowth4083ef(0,2,fixture.host);
    expect(events).toEqual([]);
  });

  it('omits the label draw for native equipment categories 1 and 3',()=>{
    const events:string[]=[];
    const fixture=createHost(events);
    fixture.host.equipmentRecords[1].bytes[0x11]=3;
    nativePresentEquipmentGrowth4083ef(0,0,fixture.host);
    expect(events).toContain('text:Sword:39:228:31');
    expect(events).not.toContain('text:鏀诲嚮鍔?36:284:31');
    expect(events).not.toContain('text:绮剧鍔?36:284:31');
  });
});
