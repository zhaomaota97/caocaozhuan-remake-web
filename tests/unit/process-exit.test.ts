import {expect,it} from 'vitest';
import {
  NATIVE_MEMORY_EXHAUSTED_FORMAT,nativeFatalExit42b540,
  type NativeFatalExitHost,type NativeFatalExitState
} from '../../src/native/functions/processExit';
import {NATIVE_ERROR_MESSAGE_FLAGS,NATIVE_ERROR_MESSAGE_TITLE}
  from '../../src/native/functions/nativeMessages';
import {nativeFormatTextVarargs}
  from '../../src/native/functions/textFormat';

it('preserves the 0x42B540 fatal-exit call order and 0x48C778 text',()=>{
  const events:string[]=[];
  const drawing={
    currentSurface:0,deferred:false,
    surfaceWidth:[100],surfaceHeight:[50],
    dirty:{x:[0],y:[0],width:[0],height:[0]},
    drawModes:[7],drawMasks:[0],drawValues:[0],
    drawParametersA:[0],drawParametersB:[0]
  };
  const surface={
    count:1,current:0,handles:[1],width:[100],height:[50],
    flip:[0],bases:[0],baseAddress:0x2000
  };
  const cleanup={surfaces:[1],palette:{} as unknown};
  const process={
    shutdownFlag:9,exiting:0,exitCode:99,mainWindow:'main'
  };
  const state:NativeFatalExitState={
    surface,drawing,
    crtExit:{
      heapState:'heap',processFlagByte1:0,
      graphics:surface,drawing,cleanup,process
    },
    cleanup,process
  };
  const host:NativeFatalExitHost={
    mainWindow:()=>'main',
    showMessageBox:(window,text,title,flags)=>{
      events.push(`message:${text.includes('boom')}:${title}:${flags}`);
      expect(window).toBe('main');
      return 1;
    },
    lockSurface:index=>{
      events.push(`lock:${index}`);
      return 0;
    },
    initializeSurface:(
      width:number,height:number,address:number,mode:number
    )=>events.push(`initialize:${width}:${height}:${address}:${mode}`),
    flush:(
      index:number,x:number,y:number,width:number,height:number
    )=>events.push(`flush:${index}:${x}:${y}:${width}:${height}`),
    bitmapStorage:address=>{
      events.push(`bitmap:${address.toString(16)}`);
      return {kind:1,handle:address};
    },
    unlock:handle=>events.push(`unlock:${(handle as number).toString(16)}`),
    free:handle=>events.push(`free:${(handle as number).toString(16)}`),
    releaseKindTwo:()=>events.push('release-kind-two'),
    swapHeapState:value=>{
      events.push(`swap:${String(value)}`);
      return 0;
    },
    allocate:()=>0,
    releaseSurface:index=>events.push(`release:${index}`),
    clearSurface:index=>events.push(`clear:${index}`),
    restoreMapMode:()=>events.push('map-mode'),
    restoreObject:kind=>events.push(`restore:${kind}`),
    deleteObject:kind=>events.push(`delete:${kind}`),
    deleteDeviceContext:()=>events.push('delete:dc'),
    destroyWindow:window=>events.push(`destroy:${String(window)}`),
    exitProcess:code=>events.push(`exit:${code}`)
  };

  expect(new TextDecoder('gbk').decode(nativeFormatTextVarargs(
    NATIVE_MEMORY_EXHAUSTED_FORMAT,[Uint8Array.from([0x62,0x6f,0x6f,0x6d])]
  ))).toContain('boom');
  nativeFatalExit42b540(
    Uint8Array.from([0x62,0x6f,0x6f,0x6d]),state,host
  );

  expect(events.slice(0,5)).toEqual([
    `message:true:${NATIVE_ERROR_MESSAGE_TITLE}:${NATIVE_ERROR_MESSAGE_FLAGS}`,
    'lock:0','initialize:100:66:0:0','flush:0:0:0:100:50',
    'bitmap:4af478'
  ]);
  expect(events.filter(event=>event.startsWith('bitmap:'))).toEqual([
    'bitmap:4af478','bitmap:4a1110','bitmap:4aab68','bitmap:4af4a8',
    'bitmap:4ae4c8','bitmap:4af490','bitmap:4aeb50','bitmap:4ae4a8',
    'bitmap:4aab80','bitmap:4aeb38'
  ]);
  expect(events.indexOf('swap:heap')).toBeGreaterThan(
    events.lastIndexOf('free:4aeb38')
  );
  expect(events.slice(events.indexOf('swap:heap'))).toEqual([
    'swap:heap','destroy:main','exit:0',
    'release:0','clear:0','map-mode','restore:a','restore:b',
    'delete:surface','delete:dc','delete:backing','delete:palette'
  ]);
  expect(process).toMatchObject({
    shutdownFlag:0,exiting:1,exitCode:0
  });
});
