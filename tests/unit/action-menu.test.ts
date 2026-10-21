import {describe,expect,it} from 'vitest';
import {
  nativeCancelActionMenu,nativeCloseActionMenu,nativeDispatchActionMenuCommand,
  nativeRefreshActionMenuControls,
  nativeUpdateActionMenuControls,type NativeActionMenuFrame
} from '../../src/native/functions/actionMenu';
import {
  nativeDialogSetByte04,nativeDialogSetByte18,nativeDialogSetByte19,
  nativeDialogSetByte1a,nativeDialogSetByte1b,nativeDialogSetByte1c,
  nativeDialogSetByte1d
} from '../../src/native/functions/recordFields';

function frame():NativeActionMenuFrame{
  return {bytes:new Uint8Array(0x60)};
}

function writeDword(bytes:Uint8Array,offset:number,value:number){
  for(let index=0;index<4;index++)bytes[offset+index]=value>>>(index*8);
}

describe('native action-menu state and command mapping',()=>{
  it('writes every native result byte and preserves the menu choice before close',()=>{
    const record={bytes:new Uint8Array(0x20)};
    nativeDialogSetByte18(record,1);
    nativeDialogSetByte19(record,2);
    nativeDialogSetByte1a(record,3);
    nativeDialogSetByte1b(record,4);
    nativeDialogSetByte1c(record,5);
    nativeDialogSetByte1d(record,6);
    expect([...record.bytes.slice(0x18,0x1e)]).toEqual([1,2,3,4,5,6]);

    const menu={bytes:record.bytes.subarray(4)};
    writeDword(record.bytes,4,0x12345678);
    const calls:number[][]=[];
    nativeCloseActionMenu(menu,0xff,{endDialog:(dialog,result)=>calls.push([dialog,result])});
    expect(record.bytes[8]).toBe(0xff);
    expect(calls).toEqual([[0x12345678,0]]);
    expect(nativeDialogSetByte04(menu,7)).toBe(7);
  });

  it('applies native control flags in 507,508,509,50B order',()=>{
    const state=frame();
    state.bytes[0x34]=1;
    state.bytes[0x38]=0;
    state.bytes[0x3c]=1;
    const calls:string[]=[];
    nativeUpdateActionMenuControls(state,0x44,{
      initializeDialog:(_,parameter)=>calls.push(`init:${parameter}`),
      positionDialog:()=>calls.push('position'),
      setControlEnabled:(controlId,enabled)=>calls.push(`${controlId}:${enabled}`),
      endDialog:()=>{throw new Error('unexpected close');}
    });
    expect(calls).toEqual(['init:68','position','1287:true','1288:false','1289:true','1291:true']);
    expect(state.bytes[0x40]).toBe(1);
  });

  it('maps WM_COMMAND ids to native choices and always invokes the base handler',()=>{
    for(const [controlId,choice] of [[0x507,1],[0x508,2],[0x509,3],[0x50b,4]] as const){
      const state=frame();
      writeDword(state.bytes,0x24,0x11111111);
      const calls:string[]=[];
      nativeDispatchActionMenuCommand(state,0x111,controlId,9,{
        endDialog:(dialog,result)=>calls.push(`close:${dialog.toString(16)}:${result}`),
        invokeBase:(message,command,third)=>calls.push(`base:${message}:${command}:${third}`)
      });
      expect(state.bytes[0x28]).toBe(choice);
      expect(calls).toEqual([`close:11111111:0`,`base:273:${controlId}:9`]);
    }

    const state=frame();
    const calls:string[]=[];
    nativeDispatchActionMenuCommand(state,0x111,2,1,{
      endDialog:()=>calls.push('close'),
      invokeBase:(message,command,third)=>calls.push(`base:${message}:${command}:${third}`)
    });
    expect(calls).toEqual(['base:273:2:1']);
  });

  it('refreshes from frame +4 and cancels with 0xFF',()=>{
    const state=frame();
    writeDword(state.bytes,4,0x55aa);
    const parameters:number[]=[];
    nativeRefreshActionMenuControls(state,{
      initializeDialog:(_,parameter)=>parameters.push(parameter),
      positionDialog:()=>{},
      setControlEnabled:()=>{},
      endDialog:()=>{}
    });
    expect(parameters).toEqual([0x55aa]);

    writeDword(state.bytes,0x24,0x87654321);
    const closed:number[][]=[];
    nativeCancelActionMenu(state,{endDialog:(dialog,result)=>closed.push([dialog,result])});
    expect(state.bytes[0x28]).toBe(0xff);
    expect(closed).toEqual([[0x87654321,0]]);
  });
});
