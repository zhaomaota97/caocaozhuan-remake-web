import {expect,it} from 'vitest';
import {
  nativeAcceptSettingsDialog,nativeCancelSettingsDialog,
  nativeClearCommandImages,nativeRefreshSettingsControls,
  nativeResetSettingsLayout
} from '../../src/native/functions/settingsLayout';

it('dispatches 0x45D275/299 OK and cancel commands',()=>{
  const calls:string[]=[];
  const host={
    actionWindow:()=> 'action',
    dialogWindow:()=> 'dialog',
    childWindow:()=>0,
    sendCommand:(window:unknown,message:number,wParam:number,lParam:number)=>{
      calls.push(`${String(window)}:${message}:${wParam}:${lParam}`);
      return 0;
    },
    invalidateRect:()=>{},
    updateWindow:()=>{}
  };
  const record={bytes:new Uint8Array(1)};
  nativeAcceptSettingsDialog(record,host);
  nativeCancelSettingsDialog(record,host);
  expect(calls).toEqual(['action:273:1:0','action:273:2:0']);
});

it('invalidates the eight 0x45D5A2 controls in native order',()=>{
  const calls:string[]=[];
  const controls=[0x560,0x564,0x565,0x566,0x567,0x568,0x569,0x56a];
  let index=0;
  nativeRefreshSettingsControls({bytes:new Uint8Array(1)},{
    dialogWindow:()=> 'dialog',
    actionWindow:()=> 'action',
    childWindow:(_record:unknown,control:number)=>{
      calls.push(`child:${control}`);return control;
    },
    sendCommand:()=>0,
    invalidateRect:(window:unknown,rect:unknown,erase:boolean)=>{
      const value=rect as {left:number};
      calls.push(`invalidate:${String(window)}:${value.left}:${erase}`);
    },
    updateWindow:(window:unknown)=>calls.push(`update:${String(window)}`),
    parent:()=>0x99,
    clientToScreen:()=>true,
    screenToClient:()=>true,
    clientRect:()=>{
      index++;return {left:index,top:0,right:index+10,bottom:10};
    }
  });
  expect(calls).toEqual(controls.flatMap((control,index)=>[
    `child:${control}`,`invalidate:dialog:${index+1}:false`
  ]).concat('update:dialog'));
});

it('clears command images and releases only with flag bit 1',()=>{
  const calls:string[]=[];
  const host={
    clearCommandImages:()=>calls.push('clear'),
    releaseManager:()=>calls.push('release')
  };
  const record={bytes:new Uint8Array(1)};
  expect(nativeClearCommandImages(record,0,host)).toBe(record);
  nativeClearCommandImages(record,1,host);
  expect(calls).toEqual(['clear','clear','release']);
});

it('resets 0x45F0E0 surfaces, parents and grid geometry in order',()=>{
  const calls:string[]=[];
  nativeResetSettingsLayout({
    hideWindow:kind=>calls.push(`hide:${kind}`),
    selectSurface:index=>calls.push(`surface:${index}`),
    resetSurface:()=>calls.push('reset'),
    setDrawingParameters:(value,first,second)=>
      calls.push(`params:${value}:${first}:${second}`),
    setParent:(kind,parent)=>calls.push(`parent:${kind}:${String(parent)}`),
    mainWindow:()=> 'main',
    gridSize:()=>({width:100,height:100}),
    resizeView:(x,y,width,height)=>calls.push(`resize:${x}:${y}:${width}:${height}`)
  });
  expect(calls).toEqual([
    'hide:top','surface:7','reset','params:0:31:0','surface:0','parent:top:main',
    'hide:side','surface:8','reset','params:0:31:0','surface:0','parent:side:main',
    'hide:bottom','surface:16','reset','params:0:31:0','surface:0','parent:bottom:main',
    'resize:0:40:144:136'
  ]);
});
