import {describe,expect,it} from 'vitest';
import {
  nativeActivateSaveLoadRow,nativeSaveListSelection,
  type NativeSaveListNotification,type NativeSaveLoadActivationHost
} from '../../src/native/save/dialog';
import {NativeSoundState} from '../../src/native/functions/sound';

function selection(dialog:{bytes:Uint8Array}):number{
  return new DataView(dialog.bytes.buffer).getUint32(0x1c,true);
}

describe('native save-list dialog callback',()=>{
  it('sends 0x1030 before toggling and deselects an already selected row',()=>{
    const dialog={bytes:new Uint8Array(0x20)};
    const view=new DataView(dialog.bytes.buffer);
    view.setUint32(0x10,0x14121c,true);
    view.setUint32(0x1c,0xffffffff,true);
    const rows=Uint32Array.from({length:10},(_,index)=>index);
    const events:Array<{
      handle:number;message:number;payload:NativeSaveListNotification;
      lparam:number;selectedBefore:number;
    }>=[];
    nativeSaveListSelection(dialog,3,rows,(handle,message,payload,lparam)=>{
      events.push({handle,message,payload,lparam,selectedBefore:selection(dialog)});
    });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({
      handle:0x14121c,message:0x1030,lparam:0x0046cfc3,selectedBefore:0xffffffff
    });
    expect(events[0].payload.rowValue).toBe(3);
    expect(events[0].payload.deselect).toBe(false);
    expect(selection(dialog)).toBe(3);

    nativeSaveListSelection(dialog,3,rows,(handle,message,payload,lparam)=>{
      events.push({handle,message,payload,lparam,selectedBefore:selection(dialog)});
    });
    expect(events[1].payload.deselect).toBe(true);
    expect(events[1].selectedBefore).toBe(3);
    expect(selection(dialog)).toBe(0xffffffff);
  });

  it('activates load and save rows through the 0x41AC86 virtual gate',async()=>{
    const events:string[]=[];
    const sound=new NativeSoundState({
      stop:()=>events.push('stop'),
      play:(id,flags)=>{events.push(`sound:${id}:${flags}`);return true;},
      wait:()=>undefined
    },{bytes:Uint8Array.of(0,0x10)});
    const record={bytes:new Uint8Array(0x270)};
    const view=new DataView(record.bytes.buffer);
    view.setUint32(0xc,0x44,true);
    let virtualResult=1;
    const completed={load:true,save:false};
    const host:NativeSaveLoadActivationHost={
      invokeVirtual:(_record:unknown,offset:number,argument:number)=>{
        events.push(`virtual:${offset}:${argument}`);
        return virtualResult;
      },
      load:(slot:number)=>{events.push(`load:${slot}`);return completed.load;},
      save:(slot:number)=>{events.push(`save:${slot}`);return completed.save;},
      endDialog:(window:number,result:number)=>
        events.push(`end:${window}:${result}`)
    };
    await nativeActivateSaveLoadRow(record,3,sound,host);
    expect(events).toEqual([
      'virtual:32:3','sound:0:19','load:3','end:68:3'
    ]);

    events.length=0;view.setUint32(0x26c,1,true);
    await nativeActivateSaveLoadRow(record,4,sound,host);
    expect(events).toEqual(['virtual:32:4','sound:0:19','save:4']);

    events.length=0;virtualResult=0;
    await nativeActivateSaveLoadRow(record,5,sound,host);
    expect(events).toEqual(['virtual:32:5']);

    events.length=0;virtualResult=1;view.setUint32(0x26c,0,true);
    let finishLoad:(completed:boolean)=>void=()=>{};
    host.load=()=>new Promise<boolean>(resolve=>{finishLoad=resolve;});
    const pending=nativeActivateSaveLoadRow(record,6,sound,host);
    await Promise.resolve();
    expect(events).toEqual(['virtual:32:6','sound:0:19']);
    finishLoad(true);
    await pending;
    expect(events).toEqual([
      'virtual:32:6','sound:0:19','end:68:6'
    ]);
  });
});
