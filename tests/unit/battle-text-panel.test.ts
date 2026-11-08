import {describe,expect,it} from 'vitest';
import {
  nativeDrawCombatAmount44faf1,
  nativePresentBattleText4327ef,
  type NativeBattleTextPanelHost
} from '../../src/native/functions/battleTextPanel';
import {createNativeTextState}
  from '../../src/native/functions/textState';
import type {NativeSurfaceBlitState}
  from '../../src/native/functions/surfaceBlit';
import type {NativeSurfaceDrawState}
  from '../../src/native/functions/windowDrawingState';

function host(calls:string[]):NativeBattleTextPanelHost{
  let now=0;
  const saved=new Uint8Array(0xc800);
  const work=new Uint8Array(0xc800);
  const surface=new Uint8Array(0x280*0x1b8);
  const surfaceState:NativeSurfaceBlitState={
    currentSurface:0,originX:[0],originY:[0],
    clipRects:[{x:0,y:0,right:0x27f,bottom:0x1b7}],
    drawModes:[7],drawValues:[0],strides:[0x280]
  };
  const drawing:NativeSurfaceDrawState={
    currentSurface:0,deferred:false,
    surfaceWidth:[0x280],surfaceHeight:[0x1b8],
    dirty:{x:[0],y:[0],width:[0],height:[0]},
    drawModes:[7],drawMasks:[0],drawValues:[0],
    drawParametersA:[0],drawParametersB:[0]
  };
  const text=createNativeTextState();
  const textView=new DataView(text.bytes.buffer);
  textView.setInt32(0x0c,0,true);
  textView.setInt32(0x10,0x27f,true);
  textView.setInt32(0x18,0x1b7,true);
  textView.setInt32(0x1c,8,true);
  text.bytes[0x24]=0x18;
  const mouseState={bytes:new Uint8Array(0x40),window:'window'};
  const lowPixelState={window:'window',cursorMode:{window:undefined,mode:0}};
  return {
    drawing,surfaceState,
    surfaceHost:{
      surfaceBytes:()=>surface,
      surfaceOffset:(_index,x,y)=>y*0x280+x,
      flush:(_index,x,y,width,height)=>
        calls.push(`flush:${x}:${y}:${width}:${height}`)
    },
    resource:offset=>{
      calls.push(`resource:${offset.toString(16)}`);
      return offset===0?saved:work;
    },
    palette:new Uint8Array(0x300),
    lookup:new Uint8Array(0x1000),
    text,
    textHost:{
      nativePaceAnimatedFrameCount:count=>calls.push(`pace:${count}`),
      drawGlyph:glyph=>{
        calls.push(`glyph:${glyph.code}:${glyph.x}:${glyph.y}`);
        return 0;
      }
    },
    menu:{
      timer:{value:0},
      mouseState,
      mouse:{
        pumpOne:()=>calls.push('mouse-pump'),
        activeWindow:()=>'window',
        mainWindow:()=>'window',
        cursorPosition:()=>({x:4,y:5}),
        screenToClient:()=>({x:2,y:3}),
        clientRect:()=>({left:0,top:0,right:100,bottom:100})
      },
      nowMs:()=>now+=100,
      pump:()=>calls.push('pump'),
      text,textHost:{
        nativePaceAnimatedFrameCount:count=>calls.push(`pace:${count}`),
        drawGlyph:glyph=>{
          calls.push(`glyph:${glyph.code}:${glyph.x}:${glyph.y}`);
          return 0;
        }
      }
    },
    cursorVisibility:{visible:0},
    showCursor:command=>calls.push(`cursor:${command}`),
    configRecord:{bytes:new Uint8Array(0x20)},
    lowPixelState,
    lowPixelHost:{
      clientRect:()=>({left:0,top:0,right:100,bottom:100}),
      call:(address,..._args)=>{
        calls.push(`low:${address}`);
        return address==='42c56b'?1:0;
      }
    },
    framePacingHost:{
      drainMouse:()=>calls.push('drain-mouse'),
      drainKeyboard:()=>calls.push('drain-keyboard'),
      timer:{value:0},
      gate:()=>{
        calls.push('gate');
        return 1;
      },
      pumpOne:()=>calls.push('frame-pump'),
      cursorRecord:{bytes:new Uint8Array(0x20)},
      mainWindow:'window',
      runtimeMode:{bytes:Uint8Array.of(2)},
      clientRect:()=>({left:0,top:0,right:100,bottom:100}),
      cursorMode:{window:'window',mode:0},
      applyCursor:()=>{},
      nowMs:()=>now
    }
  };
}

describe('native battle text panel',()=>{
  it('restores history, advances the native cursor and consumes text',()=>{
    const calls:string[]=[];
    const base=host(calls);
    const state={bytes:new Uint8Array(0x6c)};
    const view=new DataView(state.bytes.buffer);
    view.setInt32(0x60,0,true);
    view.setInt32(0x64,0x158,true);
    view.setInt32(0x68,1,true);
    nativePresentBattleText4327ef(
      state,Uint8Array.of(0x41,0x42,0),1,1,0,base
    );
    expect(view.getInt32(0x60,true)).toBe(10);
    expect(view.getInt32(0x64,true)).toBe(0x170);
    expect(view.getInt32(0x68,true)).toBe(0);
    expect(calls.filter(call=>call.startsWith('flush:'))).toHaveLength(5);
    expect(calls.filter(call=>call==='resource:20800')).toHaveLength(15);
    expect(calls.filter(call=>call==='resource:0')).toHaveLength(7);
    expect(calls.filter(call=>call.startsWith('glyph:65:8:')))
      .toHaveLength(1);
    expect(calls.filter(call=>call.startsWith('glyph:66:9:')))
      .toHaveLength(1);
    expect(calls.filter(call=>call==='cursor:1')).toHaveLength(1);
  });

  it('resets the panel and applies the native message-speed branch',()=>{
    const calls:string[]=[];
    const base=host(calls);
    const configView=new DataView(base.configRecord.bytes.buffer);
    configView.setUint16(0,0,true);
    base.configRecord.bytes[0x10]=2;
    const state={bytes:new Uint8Array(0x6c)};
    const view=new DataView(state.bytes.buffer);
    view.setInt32(0x64,7,true);
    nativePresentBattleText4327ef(
      state,Uint8Array.of(0x43,0),0,0,1,base
    );
    expect(view.getInt32(0x60,true)).toBe(9);
    expect(view.getInt32(0x64,true)).toBe(0x170);
    expect(calls).toContain('flush:0:360:640:80');
    expect(calls.filter(call=>call==='drain-mouse')).toHaveLength(1);
    expect(calls.filter(call=>call==='drain-keyboard')).toHaveLength(1);
    expect(calls.filter(call=>call==='gate')).toHaveLength(1);
    expect(calls.filter(call=>call==='cursor:1')).toHaveLength(1);
  });
});

describe('native floating combat amount',()=>{
  it('projects the actor cell and renders native full-width decimal text',()=>{
    const calls:string[]=[];
    const text=createNativeTextState();
    const view=new DataView(text.bytes.buffer);
    view.setInt32(0x0c,0,true);
    view.setInt32(0x10,0x27f,true);
    view.setInt32(0x18,0x1b7,true);
    const nativeView={bytes:new Uint8Array(0x48)};
    const viewData=new DataView(nativeView.bytes.buffer);
    viewData.setInt32(0x14,0x280,true);
    viewData.setInt32(0x18,0x1b8,true);
    viewData.setInt32(0x3c,0x60,true);
    viewData.setInt32(0x40,0x90,true);
    const frame={depth:0};
    nativeDrawCombatAmount44faf1(3,123,0x45,0x18,{
      actorAddress:slot=>{
        calls.push(`actor:${slot}`);
        return 0x5000;
      },
      readWord:address=>{
        calls.push(`word:${address.toString(16)}`);
        return 4|(5<<8);
      },
      view:nativeView,text,
      textHost:{
        nativePaceAnimatedFrameCount:count=>calls.push(`pace:${count}`),
        drawGlyph:glyph=>{
          calls.push(`glyph:${glyph.code}:${glyph.x}:${glyph.y}`);
          return 0;
        }
      },
      frame,
      beginLayer:()=>calls.push('begin'),
      endLayer:()=>calls.push('end')
    });
    expect(calls.slice(0,2)).toEqual(['actor:3','word:5006']);
    expect(calls.filter(call=>call==='begin')).toHaveLength(1);
    expect(calls.filter(call=>call==='end')).toHaveLength(1);
    expect(calls.filter(call=>call.startsWith('glyph:'))).toEqual([
      'glyph:41648:12:152','glyph:41649:14:152','glyph:41650:16:152'
    ]);
    expect([...text.bytes.slice(0,3)]).toEqual([4,0x45,0]);
    expect(new DataView(text.bytes.buffer).getUint32(0x20,true)).toBe(0x18);
  });

  it('does not draw a zero amount or an offscreen actor',()=>{
    const calls:string[]=[];
    const text=createNativeTextState();
    const nativeView={bytes:new Uint8Array(0x48)};
    const viewData=new DataView(nativeView.bytes.buffer);
    viewData.setInt32(0x14,0x280,true);
    viewData.setInt32(0x18,0x1b8,true);
    const host={
      actorAddress:()=>0x5000,readWord:()=>0xffff,
      view:nativeView,text,
      textHost:{
        nativePaceAnimatedFrameCount:()=>{},
        drawGlyph:()=>{
          calls.push('glyph');
          return 0;
        }
      },
      frame:{depth:0},
      beginLayer:()=>calls.push('begin'),
      endLayer:()=>calls.push('end')
    };
    nativeDrawCombatAmount44faf1(0,0,0,0,host);
    nativeDrawCombatAmount44faf1(0,1,0,0,host);
    expect(calls).toEqual([]);
  });
});
