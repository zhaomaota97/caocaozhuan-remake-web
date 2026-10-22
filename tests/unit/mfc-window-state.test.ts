import {describe,expect,it} from 'vitest';
import {
  nativeCloseMfcDialog,
  nativeCloseMfcDialogResult2,
  nativeDetachMfcChild,
  nativeDispatchMfcEraseBackground,nativeDispatchMfcWindowMessage,
  nativeIncrementMfcCaptureCounter,
  nativeDrawMfcControlBackground,
  nativeHideAndDetachWindow,
  nativeInitializeMfcObject472d40,nativeInitializeMfcObject472d80,
  nativeInvokeMfcVirtual38,nativeSetMfcNestedDword,nativeSetMfcWindowVisibility,
  nativeInvalidateDialogRegions,nativeSetPaneBorders,nativeSynchronizeDialogInteger,
  nativeResetProgressText,nativeSynchronizeDialogText,nativeMeasureListControl,
  nativeHitTestCaptureControls,nativeDispatchCapturedMouseUp,
  nativeEnablePopupControls
} from '../../src/native/functions/mfcWindowState';
import type {
  NativeItemCompositeLifecycleHost
} from '../../src/native/functions/itemObjectState';

function dword(bytes:Uint8Array,offset:number):number{
  return new DataView(bytes.buffer).getUint32(offset,true);
}

describe('native MFC window state',()=>{
  it('writes 0x44A842 pane borders in native address order',()=>{
    const record={bytes:new Uint8Array(0x520)};
    nativeSetPaneBorders(record,{
      left:11,top:22,right:33,bottom:44
    });
    expect(dword(record.bytes,0x50c)).toBe(11);
    expect(dword(record.bytes,0x514)).toBe(33);
    expect(dword(record.bytes,0x510)).toBe(22);
    expect(dword(record.bytes,0x518)).toBe(44);
  });

  it('forwards 0x472A10 to the nested +0x50 setter',()=>{
    const record={bytes:new Uint8Array(0x80)};
    nativeSetMfcNestedDword(record,0x12345678);
    expect(dword(record.bytes,0x74)).toBe(0x12345678);
  });

  it('routes 0x462A0C through the stored window and background wrapper',()=>{
    const calls:string[]=[];
    nativeDrawMfcControlBackground(
      {window:'stored-window'},
      {class8Initialized:true,class1Initialized:true},
      'dc',{
        beginControlDrawing:()=>calls.push('begin'),
        rootWindow:window=>{calls.push(`root:${String(window)}`);return 'root';},
        clientPointInRoot:()=>{calls.push('point');return{x:0,y:0};},
        clientRect:()=>({left:0,top:0,right:1,bottom:1}),
        systemColor:()=>15,
        initializeClass8:()=>{},
        initializeClass1:()=>{},
        drawClass8:(_dc,_color,_rect,_point,flags)=>{
          calls.push(`draw:${flags}`);return 1;
        },
        drawClass1:()=>0,fillRect:()=>{}
      }
    );
    expect(calls).toEqual(['begin','root:stored-window','point','draw:1']);
  });

  it('detaches 0x462AF9 child before clearing its controller dword',()=>{
    const state={window:'child',field0c:'controller'};
    const calls:string[]=[];
    nativeDetachMfcChild(state,{
      showWindow:(window,command)=>{
        calls.push(`show:${String(window)}:${command}`);
        expect(state.field0c).toBe('controller');
      },
      setParent:(window,parent)=>{
        calls.push(`parent:${String(window)}:${String(parent)}`);
        expect(state.field0c).toBe('controller');
      }
    });
    expect(calls).toEqual(['show:child:0','parent:child:0']);
    expect(state.field0c).toBe(0);
  });

  it('maps 0x46305A nonzero visibility to SW_SHOW',()=>{
    const calls:string[]=[];
    nativeSetMfcWindowVisibility({window:'child'},0,{
      showWindow:(_window,command)=>calls.push(`hide:${command}`)
    });
    nativeSetMfcWindowVisibility({window:'child'},7,{
      showWindow:(_window,command)=>calls.push(`show:${command}`)
    });
    expect(calls).toEqual(['hide:0','show:5']);
  });

  it('dispatch 0x462F3D detaches on WM_DESTROY before slot +4',()=>{
    const calls:string[]=[];
    const result=nativeDispatchMfcWindowMessage(2,'w','l',{
      detachChild:()=>calls.push('detach'),
      invokeVirtual:(offset,wParam,lParam)=>{
        calls.push(`virtual:${offset}:${String(wParam)}:${String(lParam)}`);
        return 9;
      }
    });
    expect(result).toBe(9);
    expect(calls).toEqual(['detach','virtual:4:w:l']);
  });

  it('dispatch 0x462987 tries erase slot +8 before the base slot',()=>{
    const calls:number[]=[];
    let eraseResult=0;
    const host={
      detachChild:()=>{},
      invokeVirtual:(offset:number)=>{
        calls.push(offset);
        return offset===8?eraseResult:7;
      }
    };
    expect(nativeDispatchMfcEraseBackground(0x14,0,0,host)).toBe(7);
    expect(calls).toEqual([8,4]);
    calls.length=0;eraseResult=3;
    expect(nativeDispatchMfcEraseBackground(0x14,0,0,host)).toBe(3);
    expect(calls).toEqual([8]);
    calls.length=0;
    expect(nativeDispatchMfcEraseBackground(5,0,0,host)).toBe(7);
    expect(calls).toEqual([4]);
  });

  it('increments 0x46A72E counter before conditional capture release',()=>{
    const state={captureWindow:'captured',counter:4};
    const calls:string[]=[];
    const host={
      captureWindow:()=>{
        calls.push(`counter:${state.counter}`);
        return 'captured';
      },
      releaseCapture:()=>calls.push('release')
    };
    nativeIncrementMfcCaptureCounter(state,host);
    expect(calls).toEqual(['counter:5','release']);
    state.captureWindow='other';
    nativeIncrementMfcCaptureCounter(state,{
      captureWindow:()=> 'captured',releaseCapture:()=>calls.push('bad')
    });
    expect(state.counter).toBe(6);
    expect(calls).not.toContain('bad');
  });

  it('synchronizes 0x468E1A dialog integers only when needed',()=>{
    const calls:string[]=[];
    const host={
      getInteger:(_window:unknown,controlId:number,signed:boolean)=>{
        calls.push(`get:${controlId}:${signed}`);
        return{value:7,success:true};
      },
      setInteger:(
        _window:unknown,controlId:number,value:number,signed:boolean
      )=>{
        calls.push(`set:${controlId}:${value}:${signed}`);return false;
      }
    };
    expect(nativeSynchronizeDialogInteger('dialog',9,7,false,host)).toBe(true);
    expect(calls).toEqual(['get:9:false']);
    expect(nativeSynchronizeDialogInteger('dialog',9,8,true,host)).toBe(false);
    expect(calls).toEqual(['get:9:false','get:9:true','set:9:8:true']);
  });

  it('synchronizes 0x468E67 window text only when different',()=>{
    const calls:string[]=[];
    const host={
      windowText:(_window:unknown,maximum:number)=>{
        calls.push(`get:${maximum}`);return 'same';
      },
      textBytes:(text:string)=>text.length,
      setWindowText:(_window:unknown,text:string)=>{
        calls.push(`set:${text}`);return true;
      }
    };
    expect(nativeSynchronizeDialogText('window','same',host)).toBe(true);
    expect(nativeSynchronizeDialogText('window','next',host)).toBe(true);
    expect(calls).toEqual(['get:64','get:64','set:next']);
  });

  it('hides and detaches 0x469E77 before restoring the parent',()=>{
    const calls:string[]=[];
    nativeHideAndDetachWindow({window:'popup',parent:'main'},{
      showWindow:(window,command)=>
        calls.push(`show:${String(window)}:${command}`),
      refresh:(mode)=>calls.push(`refresh:${mode}`),
      drawSurfaceFrame:()=>calls.push('frame'),
      setInk:(value,primary,secondary)=>
        calls.push(`ink:${value}:${primary}:${secondary}`),
      setParent:(window,parent)=>
        calls.push(`parent:${String(window)}:${String(parent)}`)
    });
    expect(calls).toEqual([
      'show:popup:0','refresh:16','frame','ink:0:31:0',
      'refresh:0','parent:popup:main'
    ]);
  });

  it('invalidates 0x469A5E controls 0x58E then 0x58F',()=>{
    const calls:string[]=[];
    nativeInvalidateDialogRegions('dialog',{
      dialogItem:(_dialog,id)=>{
        calls.push(`item:${id}`);return id;
      },
      clientRectInParent:control=>{
        calls.push(`rect:${String(control)}`);
        return{left:1,top:2,right:3,bottom:4};
      },
      invalidate:(window,rect,erase)=>
        calls.push(`invalidate:${String(window)}:${rect.right}:${erase}`),
      updateWindow:window=>calls.push(`update:${String(window)}`)
    });
    expect(calls).toEqual([
      'item:1422','rect:1422','invalidate:dialog:3:false',
      'item:1423','rect:1423','invalidate:dialog:3:false',
      'update:dialog'
    ]);
  });

  it('closes 0x472E70 dialogs with result zero',()=>{
    const calls:unknown[][]=[];
    nativeCloseMfcDialog({dialog:'dialog'},{
      endDialog:(dialog,result)=>calls.push([dialog,result])
    });
    expect(calls).toEqual([['dialog',0]]);
  });

  it('closes 0x4758B0 dialogs with result two',()=>{
    const calls:unknown[][]=[];
    nativeCloseMfcDialogResult2({dialog:'dialog'},{
      endDialog:(dialog,result)=>calls.push([dialog,result])
    });
    expect(calls).toEqual([['dialog',2]]);
  });

  it('resets 0x472FF0 progress-text fields',()=>{
    const record={bytes:new Uint8Array(0x20).fill(0xff)};
    nativeResetProgressText(record);
    const data=new DataView(record.bytes.buffer);
    expect([
      data.getUint32(0,true),data.getUint32(4,true),
      data.getUint32(8,true),data.getUint32(0x0c,true)
    ]).toEqual([0,0,0,0x26]);
  });

  it('dispatches 0x472B60 through vtable slot +0x38',()=>{
    const record={bytes:new Uint8Array(4)};
    new DataView(record.bytes.buffer).setUint32(0,0x00488000,true);
    const calls:string[]=[];
    nativeInvokeMfcVirtual38(record,7,{
      invokeVirtual:(vtable,offset,object,value)=>
        calls.push(`${vtable.toString(16)}:${offset}:${object===record}:${value}`)
    });
    expect(calls).toEqual(['488000:56:true:7']);
  });

  it('measures the 0x46A118 list control width and row height',()=>{
    const state={bytes:new Uint8Array(8)};
    new DataView(state.bytes.buffer).setUint32(4,0x1234,true);
    const measurement={bytes:new Uint8Array(0x14).fill(0xff)};
    const calls:string[]=[];
    expect(nativeMeasureListControl(state,0x44a,measurement,{
      dialogItem:(parent,control)=>{
        calls.push(`item:${parent}:${control}`);return 'list';
      },
      clientRect:window=>{
        calls.push(`rect:${window}`);
        return {left:10,top:0,right:130,bottom:200};
      },
      getContext:window=>{
        calls.push(`dc:${window}`);return 'dc';
      },
      releaseContext:(window,context)=>
        calls.push(`release:${window}:${context}`),
      verticalResolution:()=>90,
      mulDiv:(value,numerator,denominator)=>
        Math.floor(value*numerator/denominator)
    })).toBe(true);
    expect(dword(measurement.bytes,0x0c)).toBe(120);
    expect(dword(measurement.bytes,0x10)).toBe(13);
    expect(calls).toEqual(['item:4660:1098','rect:list','dc:4660','release:4660:dc']);
    expect(nativeMeasureListControl(state,1,measurement,{} as any)).toBe(false);
  });

  it('preserves 0x469B7E ordered control hit testing',()=>{
    const state={bytes:new Uint8Array(8)};
    new DataView(state.bytes.buffer).setUint32(4,0x1234,true);
    const calls:string[]=[];
    const host={
      cursorPosition:()=>({x:30,y:40}),
      windowFromPoint:(x:number,y:number)=>{
        calls.push(`point:${x}:${y}`);return 'child';
      },
      windowStyle:(window:unknown)=>window==='child'?0x40000000:0x80000000,
      parentWindow:()=>0x1234,
      dialogItem:(parent:unknown,id:number)=>{
        calls.push(`item:${parent}:${id}`);return id;
      },
      isWindowEnabled:()=>true,
      windowRect:(window:number)=>({
        left:window===0x591?20:0,top:window===0x591?30:0,
        right:window===0x591?40:10,bottom:window===0x591?50:10
      }),
      pointInRect:(
        rect:{left:number;top:number;right:number;bottom:number},
        point:{x:number;y:number}
      )=>
        point.x>=rect.left&&point.x<rect.right
        &&point.y>=rect.top&&point.y<rect.bottom
    };
    expect(nativeHitTestCaptureControls(state,host)).toBe(1);
    expect(calls).toEqual([
      'point:30:40','item:4660:1424','item:4660:1424',
      'item:4660:1425'
    ]);
    (host as any).isWindowEnabled=()=>false;
    expect(nativeHitTestCaptureControls(state,host)).toBe(3);
  });

  it('preserves 0x46A852 capture and slot-four dispatch',()=>{
    const state={bytes:new Uint8Array(8)};
    new DataView(state.bytes.buffer).setUint32(4,0x1234,true);
    const calls:string[]=[];
    const makeHost=(hit:number)=>({
      captureWindow:()=>0x1234,
      cursorPosition:()=>({x:1,y:1}),
      windowFromPoint:()=>0x1234,
      windowStyle:()=>0x80000000,
      parentWindow:()=>0,
      dialogItem:(_parent:unknown,id:number)=>id,
      isWindowEnabled:()=>true,
      windowRect:(window:number)=>({
        left:window===[0x590,0x591,0x592][hit]?0:10,
        top:0,right:10,bottom:10
      }),
      pointInRect:(rect:{left:number})=>rect.left===0,
      invokeCaptureSlot4:(value:number)=>calls.push(`slot:${value}`),
      releaseCapture:()=>calls.push('release')
    });
    expect(nativeDispatchCapturedMouseUp(state,makeHost(1))).toBe(0);
    expect(calls).toEqual(['slot:1']);
    calls.length=0;
    expect(nativeDispatchCapturedMouseUp(state,makeHost(3))).toBe(0);
    expect(calls).toEqual(['slot:3','release']);
  });

  it('enables all 0x4698DD popup controls in native table order',()=>{
    const state={
      bytes:new Uint8Array(8),statusWindow:'status'
    };
    new DataView(state.bytes.buffer).setUint32(4,0x1234,true);
    const calls:string[]=[];
    const host={
      dialogItem:(_parent:unknown,id:number)=>id,
      enableWindow:(window:unknown,enabled:boolean)=>
        calls.push(`enable:${String(window)}:${enabled}`),
      showWindow:(window:unknown,command:number)=>
        calls.push(`show:${String(window)}:${command}`),
      sendMessage:(_window:unknown,message:number)=>
        message===0x147?2:5,
      clientRectInParent:(window:unknown)=>({
        left:Number(window),top:0,right:Number(window)+1,bottom:1
      }),
      invalidate:(_window:unknown,rect:{left:number})=>
        calls.push(`invalidate:${rect.left}`),
      updateWindow:(window:unknown)=>calls.push(`update:${String(window)}`)
    };
    nativeEnablePopupControls(state,1,host);
    expect(calls.slice(0,50)).toHaveLength(50);
    expect(calls.slice(0,3)).toEqual([
      'enable:1098:true','enable:1098:true','enable:1173:true'
    ]);
    expect(calls.slice(50)).toEqual([
      'show:status:5','invalidate:1422','invalidate:1423','update:4660',
      'enable:1027:true','enable:1028:true'
    ]);
    calls.length=0;
    nativeEnablePopupControls(state,0,host);
    expect(calls.slice(0,50)).toHaveLength(50);
    expect(calls.slice(50)).toEqual([
      'show:status:0','enable:1027:false','enable:1028:false'
    ]);
  });

  it('constructs both 0x472D40/0x472D80 object layouts',()=>{
    for(const [initialize,vtable] of [
      [nativeInitializeMfcObject472d40,0x00487140],
      [nativeInitializeMfcObject472d80,0x00487198]
    ] as const){
      const record={bytes:new Uint8Array(0x80)};
      const global={count:0};
      const host={
        setVtable:()=>{},releaseExtra:()=>{},destroyExtension:()=>{},
        remove:()=>{},setWindowProc:()=>0,releaseRegistry:()=>{},
        initializeControlExtension:()=>{}
      } satisfies NativeItemCompositeLifecycleHost;
      initialize(record,global,host);
      expect(dword(record.bytes,0)).toBe(vtable);
      expect(dword(record.bytes,0x2c)).toBe(0x1000015);
      expect(dword(record.bytes,0x34)).toBe(0);
      expect(global.count).toBe(2);
    }
  });
});
