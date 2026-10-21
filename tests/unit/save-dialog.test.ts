import {describe,expect,it} from 'vitest';
import {
  nativeSaveListSelection,type NativeSaveListNotification
} from '../../src/native/save/dialog';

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
});
