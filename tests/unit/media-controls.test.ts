import {expect,it} from 'vitest';
import {
  nativeCloseMediaOverlay41f0cb,nativeMediaNotification41f480,
  nativeCloseMediaOverlayAndPalette41f80d,
  nativePlayMediaOverlay41f4bd,
  nativeInitializeMediaDevice41f13b,
  nativeMediaStatusAvailable41f707,nativeMediaStatusIs21141f6b3,
  nativeMouseHook41efbe,nativePositionMediaWindow41f2da,
  nativeRestartMediaWindow41f3e4,type NativeMciWindowState,
  type NativeMediaClosePaletteHost
} from '../../src/native/functions/mediaControls';
import type {NativePaletteRefreshHost}
  from '../../src/native/functions/palette';

function state():NativeMciWindowState{
  return {
    deviceId:5,hookHandle:7,parentWindow:0x12345678,
    videoWindow:0x2234,overlayMode:0,stopRequested:0,
    active:1,mode:1,
    rect:{left:0,top:0,right:0,bottom:0}
  };
}

function host(events:string[],status=0){
  return {
    sendCommand:(device:number,message:number,flags:number,parameter=0)=>{
      events.push(`mci:${device}:${message}:${flags}:${parameter}`);
      return 0;
    },
    callNextHook:(hook:number,code:number,wParam:number)=>
      events.push(`next:${hook}:${code}:${wParam}`),
    unhook:(hook:number)=>events.push(`unhook:${hook}`),
    invalidateRect:(_window:unknown,repaint:number)=>
      events.push(`invalidate:${repaint}`),
    updateWindow:()=>events.push('update'),
    clientRect:()=>({left:0,top:0,right:640,bottom:400}),
    getVideoSize:(device:number)=>{
      events.push(`size:${device}`);return {width:320,height:200};
    },
    clientToScreen:(_window:unknown,x:number,y:number)=>{
      events.push(`screen:${x}:${y}`);return {x:x+10,y:y+20};
    },
    setWindowPosition:(
      window:number,x:number,y:number,width:number,height:number,flags:number
    )=>events.push(`position:${window}:${x}:${y}:${width}:${height}:${flags}`),
    queryStatus:(device:number)=>{
      events.push(`status:${device}`);return status;
    },
    openDevice:()=>{
      events.push('open');return {success:true,deviceId:0x10005};
    },
    showDeviceError:()=>events.push('error'),
    queryWindow:(device:number)=>{
      events.push(`window:${device}`);return 0x2234;
    },
    setActiveWindow:(window:unknown)=>
      events.push(`active:${String(window)}`),
    windowThreadId:(window:number)=>{
      events.push(`thread:${window}`);return 42;
    },
    installMouseHook:(type:number,thread:number)=>{
      events.push(`hook:${type}:${thread}`);return 7;
    }
  };
}

it('handles 0x41EFBE left click and always calls the next hook',()=>{
  const events:string[]=[];
  const value=state();
  nativeMouseHook41efbe(1,2,[3,0x201],value,host(events));
  expect(events).toEqual([
    'mci:5:2054:1:22136','next:7:1:2'
  ]);
  events.length=0;value.overlayMode=1;
  nativeMouseHook41efbe(0,0,[value.videoWindow,0x201],value,host(events));
  expect(value.stopRequested).toBe(1);
  expect(events).toEqual(['next:7:0:0']);
});

it('tears down 0x41F0CB media overlay state in order',()=>{
  const events:string[]=[];
  const value=state();
  expect(nativeCloseMediaOverlay41f0cb(
    value,'window',host(events)
  )).toBe(1);
  expect(events).toEqual([
    'unhook:7','mci:5:2052:0:0','invalidate:1','update'
  ]);
  expect(value.active).toBe(0);
  expect(value.mode).toBe(0);
});

it('closes the 0x41F80D overlay before refreshing the full palette',()=>{
  const events:string[]=[];
  const base=host(events);
  const palette:NativePaletteRefreshHost={
    deleteObject:()=>events.push('delete'),
    acquireScreenDC:()=>{
      events.push('screen');return 'screen';
    },
    deviceCaps:()=>0,
    getSystemPaletteEntries:()=>events.push('system'),
    releaseScreenDC:()=>events.push('release-screen'),
    createPalette:()=>{
      events.push('create');return 'new';
    },
    getPaletteEntries:(
      _palette:unknown,_start:number,_count:number,destination:Uint8Array
    )=>destination.fill(0),
    setDibColorTable47f402:()=>events.push('dib'),
    getDC:()=>{
      events.push('getDC');return 'dc';
    },
    selectPalette:()=>events.push('select'),
    realizePalette:()=>{
      events.push('realize');return 0;
    },
    invalidateRect:(window:unknown,rect:unknown,erase:number)=>
      events.push(`invalidate:${String(window)}:${String(rect)}:${erase}`),
    updateWindow:()=>events.push('palette-update'),
    releaseDC:()=>events.push('releaseDC'),
    call:()=>{
      events.push('black');return 0;
    }
  };
  const combined:NativeMediaClosePaletteHost={
    ...base,...palette,
    invalidateRect:base.invalidateRect,
    updateWindow:base.updateWindow
  };
  const value=state();
  const paletteState={
    paletteHandle:'old',paletteBytes:new Uint8Array(1024),
    paletteEntries:new Uint8Array(1024),currentWindow:'window',
    surfaceContexts:[] as unknown[],windowsPaletteEnabled:false,
    start:-1,end:-1
  };
  expect(nativeCloseMediaOverlayAndPalette41f80d(
    value,'window',paletteState,combined
  )).toBe(1);
  expect(events).toEqual([
    'unhook:7','mci:5:2052:0:0','invalidate:1','update',
    'delete','black','screen','system','release-screen','create',
    'getDC','select','realize','releaseDC'
  ]);
  expect(paletteState).toMatchObject({
    paletteHandle:'new',start:0,end:0x100
  });
});

it('runs the 0x41F4BD immediate-stop and no-device paths',()=>{
  const events:string[]=[];
  const base=host(events);
  const value=state();
  value.active=0;
  const loop={waitFlag:1,timerValue:9};
  const calls:unknown[][]=[];
  const runHost={
    ...base,
    cursorState:{id:'cursor'},
    ownerWindow:{id:'owner'},
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);
      if(address==='418f06')return 0x9000;
      if(address==='474c11')return 1;
      return 0;
    }
  };
  expect(nativePlayMediaOverlay41f4bd(
    value,'window',0,0,5,0,0,0,loop,runHost
  )).toBe(1);
  expect(calls.map(([address])=>address)).toEqual([
    '475e67','4759bc','42c557','418f06','47c754','41f13b',
    '41f3e4','41f0cb','47c754'
  ]);
  expect(calls[3]).toEqual(['418f06',0x0048b6d8]);
  expect(calls.at(-1)).toEqual(['47c754',0,0x100]);

  calls.length=0;
  value.hookHandle=0;
  const noDevice={
    ...runHost,
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);
      if(address==='418f06')return 0x9000;
      return 0;
    }
  };
  expect(nativePlayMediaOverlay41f4bd(
    value,'window',1,0,0,0,0,0,loop,noDevice
  )).toBe(0);
  expect(calls.at(-1)).toEqual(['47c754',0,0x100]);
});

it('runs the 0x41F4BD normal input-stop and palette restore path',()=>{
  const events:string[]=[];
  const value=state();
  const loop={waitFlag:0,timerValue:9};
  const calls:string[]=[];
  const result=nativePlayMediaOverlay41f4bd(
    value,'window',0,1,5,0,0,0,loop,{
      ...host(events),
      cursorState:{id:'cursor'},
      ownerWindow:{id:'owner'},
      call:(address:string)=>{
        calls.push(address);
        if(address==='418f06')return 0x9000;
        if(address==='474c11')return 1;
        if(address==='4263c5')return 1;
        if(address==='41f0cb')return 1;
        return 0;
      }
    }
  );
  expect(result).toBe(0);
  expect(calls).toEqual([
    '475e67','4759bc','42c557','418f06','47c754','41f13b',
    '41f3e4','47eac4','4263c5','41f0cb','47c754'
  ]);
});

it('centers 0x41F2DA video and offsets the final Y by 16',()=>{
  const events:string[]=[];
  const value=state();
  nativePositionMediaWindow41f2da(value,'window',host(events));
  expect(events).toEqual([
    'size:5','screen:160:100','position:8756:170:136:320:200:0'
  ]);
  expect(value.rect).toEqual({left:170,top:120,right:480,bottom:300});
});

it('preserves 0x41F3E4 restart and 0x41F480 notification state',()=>{
  const events:string[]=[];
  const value=state();
  nativeRestartMediaWindow41f3e4(value,0x3344,host(events));
  expect(events).toEqual([
    'mci:5:2055:256:0','mci:5:2054:1:13124'
  ]);
  expect(nativeMediaNotification41f480(value,1,5)).toBe(1);
  expect(value.mode).toBe(0);
  expect(nativeMediaNotification41f480(value,1,6)).toBe(0);
});

it('maps 0x41F6B3/707 status results exactly',()=>{
  const add=state();const remove=state();
  expect(nativeMediaStatusIs21141f6b3(
    add,host([],0x211)
  )).toBe(1);
  expect(nativeMediaStatusIs21141f6b3(
    add,host([],0x20e)
  )).toBe(0);
  expect(nativeMediaStatusAvailable41f707(
    remove,host([],0x20e)
  )).toBe(0);
  expect(nativeMediaStatusAvailable41f707(
    remove,host([],0x211)
  )).toBe(0);
  expect(nativeMediaStatusAvailable41f707(
    remove,host([],0)
  )).toBe(1);
  add.deviceId=0xffffffff;
  expect(nativeMediaStatusIs21141f6b3(add,host([]))).toBe(0);
  expect(nativeMediaStatusAvailable41f707(add,host([]))).toBe(1);
});

it('initializes 0x41F13B after failures and wires the video hook',()=>{
  const events:string[]=[];
  const base=host(events);
  let attempts=0;
  const value=state();
  value.active=0;
  expect(nativeInitializeMediaDevice41f13b(
    value,'parent','source',{
      ...base,
      openDevice:()=>{
        events.push('open');
        attempts++;
        return attempts<3
          ?{success:false,deviceId:0}
          :{success:true,deviceId:0x10005};
      }
    }
  )).toBe(true);
  expect(attempts).toBe(3);
  expect(value.deviceId).toBe(5);
  expect(value.active).toBe(1);
  expect(value.videoWindow).toBe(0x2234);
  expect(value.hookHandle).toBe(7);
  expect(events).toContain('mci:5:2113:262144:0,0,5,0');
  expect(events).toContain('hook:3:42');
});

it('tries five 0x41F13B opens before showing the device error',()=>{
  const events:string[]=[];
  const value=state();
  value.active=0;
  expect(nativeInitializeMediaDevice41f13b(
    value,'parent','source',{
      ...host(events),
      openDevice:()=>{
        events.push('open');return {success:false,deviceId:0};
      }
    }
  )).toBe(false);
  expect(events.filter(value=>value==='open')).toHaveLength(5);
  expect(events.at(-1)).toBe('error');
  expect(value.active).toBe(0);
});
