import {describe,expect,it} from 'vitest';
import {nativePresentBattleUnitDetail450036}
  from '../../src/native/functions/battleUnitDetailPanel';
import type {NativeBattleViewState}
  from '../../src/native/functions/battleView';
import {createNativeTextState} from '../../src/native/functions/textState';

function view():NativeBattleViewState{
  const bytes=new Uint8Array(0x1b90);
  const data=new DataView(bytes.buffer);
  data.setInt32(4,0,true);
  data.setInt32(8,0,true);
  data.setInt32(0x14,4*0x30,true);
  data.setInt32(0x18,3*0x30,true);
  data.setInt32(0x3c,0,true);
  data.setInt32(0x40,0,true);
  data.setInt32(0x50,1,true);
  return {
    bytes,x:0,y:0,width:4,height:3,
    cellWidth:4*0x30,cellHeight:3*0x30
  };
}

describe('native battle unit detail panel',()=>{
  it('draws static gauges, five value frames and four item frames',()=>{
    const bytes=new Uint8Array(0x24);
    new DataView(bytes.buffer).setUint32(0,10,true);
    new DataView(bytes.buffer).setUint32(0x10,80,true);
    new DataView(bytes.buffer).setUint32(0x14,30,true);
    bytes[6]=2;bytes[7]=2;
    const actor={bytes};
    const character={bytes:new Uint8Array(0x48)};
    character.bytes[0x2d]=10;
    character.bytes[0x2e]=4;
    character.bytes[0x30]=5;
    character.bytes[0x31]=6;
    character.bytes[0x33]=7;
    const calls:string[]=[];
    const layout:unknown[][]=[];
    const text=createNativeTextState();
    const textView=new DataView(text.bytes.buffer);
    textView.setInt32(0x0c,0,true);
    textView.setInt32(0x10,0x27,true);
    textView.setInt32(0x14,0,true);
    textView.setInt32(0x18,0xff,true);
    nativePresentBattleUnitDetail450036(
      0,0,4,3,2,1,1,0,{
        battleRecords:[actor],
        characterRecord:()=>({bytes:character.bytes}),
        objectRecord:()=>actor,
        className:classId=>`class-${classId}`,
        view:view(),
        refreshViewHost:{
          beginDrawing:()=>calls.push('refresh-begin'),
          clearBattlefield:(mode:number)=>calls.push(`clear:${mode}`),
          drawBattlefield:()=>calls.push('refresh-draw'),
          endDrawing:()=>calls.push('refresh-end')
        },
        resourcePointer:()=>0x1000,
        text,
        waitUntil:(ticks:number)=>calls.push(`wait:${ticks}`),
        call:(address:string,...args:unknown[])=>{
          calls.push(address);
          if(
            address==='47e251'||address==='451913'||address==='40faa0'
            ||address==='403340'
          ){
            layout.push([
              address,...args,
              textView.getInt32(4,true),textView.getInt32(8,true),
              text.bytes[1]
            ]);
          }
          if(address==='4430e0')return 0x1234;
          if(address==='41df70')return 4;
          if(address==='409680')return Number(args[1]??0)===0?5:6;
          return 0;
        }
      }
    );
    expect(calls.filter(call=>call==='41e5db')).toHaveLength(10);
    expect(calls.filter(call=>call==='41e5f6')).toHaveLength(10);
    expect(calls.filter(call=>call==='45119f')).toHaveLength(18);
    expect(calls.filter(call=>call==='47e09b')).toHaveLength(9);
    expect(calls.filter(call=>call==='47e251')).toHaveLength(1);
    expect(calls).not.toContain('40ecf4');
    expect(textView.getInt32(0x20,true)).toBe(0x1f);
    const icons=layout.filter(([address])=>address==='451913');
    expect(icons).toHaveLength(5);
    for(const icon of icons){
      expect(icon.slice(0,7)).toHaveLength(7);
      expect(icon.slice(5,7)).toEqual([0x1000,4]);
    }
    const panel=layout.find(([address])=>address==='47e251')!;
    const textName=layout.find(
      ([address,format])=>address==='40faa0'&&format==='48e274'
    )!;
    expect(textName[3]).toBe(5);
    expect(icons[0]![2]).toBe(panel[2]);
    expect(layout.filter(([address])=>address==='40faa0').slice(0,5))
      .toEqual(expect.arrayContaining([
        expect.arrayContaining(['40faa0','48e274',0x1234]),
        expect.arrayContaining(['40faa0','48e278',0]),
        expect.arrayContaining(['40faa0','48e280','class-4']),
        expect.arrayContaining(['40faa0','48e288',5]),
        expect.arrayContaining(['40faa0','48e290',6])
      ]));
    expect(calls.filter(call=>call.startsWith('wait:'))).toEqual([
      'wait:1','wait:1','wait:1','wait:1','wait:1','wait:4',
      'wait:1','wait:1','wait:1','wait:1','wait:4'
    ]);
    expect(calls).toContain('45461c');
    expect(calls.at(-1)).toBe('refresh-end');
  });
});
