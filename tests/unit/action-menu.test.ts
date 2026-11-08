import {describe,expect,it} from 'vitest';
import {
  nativeCancelActionMenu,nativeCloseActionMenu,nativeDispatchActionMenuCommand,
  nativePaintActionMenuControl,
  nativePositionActionMenu,nativeRefreshActionMenuControls,
  nativeResetActionMenu,nativeSetActionMenuCellPosition,
  nativeUpdateActionMenuControls,nativeOpenActionMenuDialog,
  nativeRunActionMenuDialog,nativeRefreshStrategyCommands,
  type NativeActionMenuFrame
} from '../../src/native/functions/actionMenu';
import {
  nativeDialogSetByte04,nativeDialogSetByte18,nativeDialogSetByte19,
  nativeDialogSetByte1a,nativeDialogSetByte1b,nativeDialogSetByte1c,
  nativeDialogSetByte1d
} from '../../src/native/functions/recordFields';
import equipmentAttributes from '../../data/rules/native-equipment-attributes.json';

function frame():NativeActionMenuFrame{
  return {bytes:new Uint8Array(0x60)};
}

function writeDword(bytes:Uint8Array,offset:number,value:number){
  for(let index=0;index<4;index++)bytes[offset+index]=value>>>(index*8);
}

function readDword(bytes:Uint8Array,offset:number):number{
  return (
    bytes[offset]|(bytes[offset+1]<<8)|(bytes[offset+2]<<16)|(bytes[offset+3]<<24)
  )>>>0;
}

function record(size:number):{bytes:Uint8Array}{
  return {bytes:new Uint8Array(size)};
}

describe('native action-menu state and command mapping',()=>{
  it('runs 0x45E69A through the resource-0x117 dialog and config lookup',()=>{
    const state={bytes:new Uint8Array(0x20)};
    const config={bytes:Uint8Array.from([0,0,0,0,0x5a])};
    const calls:string[]=[];
    const host={
      openDialog:(controller:{bytes:Uint8Array},resource:number,parent:unknown)=>{
        calls.push(
          `open:${controller===state}:${resource.toString(16)}:${String(parent)}`
        );
        return 17;
      },
      configRecord:()=>config
    };
    expect(nativeOpenActionMenuDialog(state,'main',host)).toBe(17);
    expect(nativeRunActionMenuDialog(state,'main',host)).toBe(17);
    expect(calls).toEqual(['open:true:117:main','open:true:117:main']);
  });

  it('resets flags, dialog state and result before applying native position',()=>{
    const state=frame();
    state.bytes.fill(0xaa);
    const view={bytes:new Uint8Array(0x44)};
    nativeResetActionMenu(state,0xff,4,view);
    expect([0x34,0x38,0x3c,0x40].map(offset=>readDword(state.bytes,offset)))
      .toEqual([0,0,0,0]);
    expect(readDword(state.bytes,0x24)).toBe(0);
    expect(state.bytes[0x28]).toBe(0xff);
    expect([readDword(state.bytes,0x2c),readDword(state.bytes,0x30)])
      .toEqual([0x30,0x30]);
  });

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

  it('preserves 0x45B930 grid positioning and the 0xFF sentinel',()=>{
    const menu={bytes:new Uint8Array(0x20)};
    const view={bytes:new Uint8Array(0x44)};
    writeDword(view.bytes,0x04,7);
    writeDword(view.bytes,0x08,9);
    writeDword(view.bytes,0x3c,0x100);
    writeDword(view.bytes,0x40,0x200);
    nativeSetActionMenuCellPosition(menu,4,6,view);
    expect([readDword(menu.bytes,8),readDword(menu.bytes,0x0c)])
      .toEqual([0x100+4*0x30-7,0x200+6*0x30-9]);
    nativeSetActionMenuCellPosition(menu,0xff,6,view);
    expect([readDword(menu.bytes,8),readDword(menu.bytes,0x0c)]).toEqual([0x30,0x30]);
  });

  it('preserves both 0x45B9BB placement branches and viewport clamp',()=>{
    const menu={bytes:new Uint8Array(0x20)};
    const view={bytes:new Uint8Array(0x44)};
    writeDword(view.bytes,0x14,400);
    writeDword(view.bytes,0x18,300);
    writeDword(menu.bytes,0x08,100);
    writeDword(menu.bytes,0x0c,100);
    const calls:string[]=[];
    nativePositionActionMenu(menu,view,{
      windowRect:()=>({left:0,top:0,right:80,bottom:60}),
      parentClientToScreen:(x,y)=>{calls.push(`client:${x}:${y}`);return {x:x+1,y:y+2};},
      setWindowPosition:(x,y)=>calls.push(`set:${x}:${y}`)
    });
    expect(calls).toEqual(['client:164:94','set:165:96']);

    writeDword(menu.bytes,0x08,300);
    writeDword(menu.bytes,0x0c,290);
    calls.length=0;
    nativePositionActionMenu(menu,view,{
      windowRect:()=>({left:0,top:0,right:80,bottom:60}),
      parentClientToScreen:(x,y)=>{calls.push(`client:${x}:${y}`);return {x,y};},
      setWindowPosition:(x,y)=>calls.push(`set:${x}:${y}`)
    });
    expect(calls).toEqual(['client:204:240','set:204:240']);
  });

  it('preserves 0x45BD05 owner-draw control indexing',()=>{
    const resource={bytes:new Uint8Array(4)};
    writeDword(resource.bytes,0,0x492e1c);
    for(const [id,index] of [[0x507,0],[0x508,1],[0x509,2],[0x50b,3]] as const){
      const calls:string[]=[];
      nativePaintActionMenuControl(resource,'dc','window',{
        controlId:()=>id,
        nativeDrawWindowFrame471981:(_context,_window,value,parameters)=>
          calls.push(parameters
            ?`button:${value}:${parameters.resource.toString(16)}:${parameters.controlIndex}`
            :'default')
      });
      expect(calls).toEqual([`button:1:492e1c:${index}`]);
    }
    const calls:string[]=[];
    nativePaintActionMenuControl(resource,'dc','window',{
      controlId:()=>2,
      nativeDrawWindowFrame471981:(_context,_window,value,parameters)=>
        calls.push(`default:${value}:${parameters===undefined}`),
    });
    expect(calls).toEqual(['default:1:true']);
    expect(()=>nativePaintActionMenuControl(resource,'dc','window',{
      controlId:()=>0x506,
      nativeDrawWindowFrame471981:()=>{}
    })).toThrow('Unsupported native action-menu control 1286');
  });

  it('builds the 0x465A40 strategy command list in native table order',()=>{
    const actor=record(0x24);
    const character=record(0x48);
    character.bytes[0x2b]=0;
    character.bytes[0x2c]=20;
    character.bytes[0x2e]=0xff;
    character.bytes[0x31]=0xff;
    character.bytes[0x34]=0xff;
    actor.bytes[0x14]=20;
    const detail=record(12);
    const selection={selected:0};
    const toolbarCalls:Int32Array[]=[];
    const calls:string[]=[];
    let layoutRows:number|undefined;
    const result=nativeRefreshStrategyCommands({
      dialogMode:0,
      detailRecord:detail,
      selection,
      toolbar:{send:(_message,_wParam,state)=>{
        toolbarCalls.push(state);return 0;
      }},
      columnTypes:[0,1,2],
      popup:{
        view:{originX:0,originY:0,cameraX:0,cameraY:0,width:320,height:240},
        actor:{x:2,y:2},itemHeight:16,itemTop:2,
        list:{width:100,height:200},window:{width:120,height:220},
        cancel:{x:1,y:1,width:10,height:10}
      }
    },{
      actor,character,battleRecords:Array.from({length:0x73},()=>record(0x24)),
      occupancy:new Uint8Array(25).fill(0xff),width:5,height:5,
      items:equipmentAttributes,
      characterRecord:()=>character,
      nativeInstallStrategyListColumns4654e1:types=>
        calls.push(`columns:${types.join(',')}`),
      resetCommands:()=>calls.push('reset'),
      selectFirstCommand:()=>calls.push('select'),
      setName:name=>calls.push(`name:${name}`),
      updateDetails:values=>calls.push(`details:${values.join(',')}`),
      layoutPopup:layout=>{
        calls.push('layout');
        return {
          rows:5,scroll:false,
          window:{x:0,y:0,...layout.window},
          list:layout.list,cancel:layout.cancel
        };
      },
      positionControls:layout=>{
        layoutRows=layout.rows;
        calls.push('position');
      }
    });
    expect(result.commands).toEqual([10,39,63]);
    expect(result.available[10]).toBe(true);
    expect(result.available[0]).toBe(false);
    expect(toolbarCalls.map(state=>state[7])).toEqual([10,39,63]);
    expect(selection.selected).toBe(-1);
    expect(calls).toContain('columns:0,1,2');
    expect(calls).toContain('select');
    expect(calls).toContain('position');
    expect(layoutRows).toBe(5);
  });
});
