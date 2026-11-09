import {describe,expect,it} from 'vitest';
import {
  nativeClearNamePutSurface,
  nativeDrawBattleTextHint42f433,
  nativeHideNameTooltip,nativeNameTooltipLayout,
  nativePaintNamePutText,
  nativeSelectHoveredTerrain,type NativeBattleTextHintHost,
  type NativeHoverSelectionState,
  type NativeNameTooltipLayoutHost,type NativeNameTooltipState
} from '../../src/native/functions/nameTooltip';
import {createNativeTextState}
  from '../../src/native/functions/textState';

function tooltipHost(calls:string[]=[]):NativeNameTooltipLayoutHost{
  return {
    selectSurface:index=>calls.push(`surface:${index}`),
    setRenderMode:mode=>calls.push(`mode:${mode}`),
    beginLayer:()=>calls.push('begin'),
    moveText:(x,y)=>calls.push(`move:${x},${y}`),
    setTextGreen:value=>calls.push(`green:${value}`),
    setTextBlue:value=>calls.push(`blue:${value}`),
    drawFormattedText:text=>calls.push(`text:${text}`),
    drawRectangle:(x,y,width,height,operation,color)=>
      calls.push(`rect:${x},${y},${width},${height},${operation},${color}`),
    endLayer:()=>calls.push('end'),
    showWindow:command=>calls.push(`show:${command}`),
    updateWindow:()=>calls.push('update'),
    moveWindow:(x,y,width,height)=>
      calls.push(`window:${x},${y},${width},${height}`),
    surface:()=>({x:0,y:0,width:48,height:20}),
    menuMouseState:()=>({bytes:new Uint8Array(0x40),window:'main'}),
    pumpOne:()=>{},
    activeWindow:()=> 'main',
    mainWindow:()=> 'main',
    cursorPosition:()=>({x:0,y:0}),
    screenToClient:(_window,point)=>point,
    clientRect:()=>({left:0,top:0,right:640,bottom:440})
  };
}

function hovered(
  units:Parameters<typeof nativeSelectHoveredTerrain>[0],
  x:number,y:number,enabled=true,lastIndex=units.length
):NativeHoverSelectionState{
  const state:NativeHoverSelectionState={
    enabled,lastIndex,slot:0xffff,name:'',renderIndex:0xffff
  };
  nativeSelectHoveredTerrain(units,x,y,state);
  return state;
}

describe('native NamePut unit-name tooltip',()=>{
  it('draws the 0x42F433 battle hint through the full native panel order',()=>{
    const calls:string[]=[];
    const glyphs:Array<{
      code:number;x:number;y:number;foreground:number;
      green:number;blue:number;
    }>=[];
    const text=createNativeTextState();
    new DataView(text.bytes.buffer).setUint32(0x10,0xff,true);
    new DataView(text.bytes.buffer).setUint32(0x18,0xff,true);
    const destination=new Uint8Array(200*200);
    const tile=new Uint8Array(0x900).fill(3);
    let now=0;
    const host:NativeBattleTextHintHost={
      keyQueue:{buffer:new Uint16Array(16),writeIndex:0,count:0},
      mouseFlags:{flags:0},
      cursorVisibility:{visible:0},
      showCursor:command=>calls.push(`show-cursor:${command}`),
      sendMessage:(_window,message)=>{
        calls.push(`message:${message}`);return 0;
      },
      runtimeMode:{bytes:Uint8Array.of(0)},
      viewRecord:{bytes:new Uint8Array(0x20)},
      configRecord:{bytes:new Uint8Array(0x28)},
      panelState:{
        x:new Array(7).fill(0),y:new Array(7).fill(0),
        width:new Array(7).fill(0),height:new Array(7).fill(0),
        area:new Array(7).fill(0),count:0
      },
      layerRecord:{bytes:new Uint8Array(0x7c)},
      frame:{depth:0},
      text,
      snapshotState:{
        currentSurface:0,strides:[200],drawModes:[7],
        drawValues:[0],dither:new Uint8Array(16),
        originX:[0],originY:[0],
        clipRects:[{x:0,y:0,right:199,bottom:199}],
        drawParametersA:[0],drawParametersB:[0]
      },
      drawing:{
        currentSurface:0,deferred:false,surfaceWidth:[200],
        surfaceHeight:[200],
        dirty:{x:[0],y:[0],width:[0],height:[0]},
        drawModes:[7],drawMasks:[0],drawValues:[0],
        drawParametersA:[0],drawParametersB:[0]
      },
      graphics:{
        count:1,current:0,handles:['surface'],width:[200],height:[200],
        flip:[-1],bases:[0],baseAddress:0
      },
      bounds:{left:[0],top:[0],right:[199],bottom:[199]},
      blit:{
        currentSurface:0,originX:[0],originY:[0],
        clipRects:[{x:0,y:0,right:199,bottom:199}],
        drawModes:[7],drawValues:[0],strides:[200]
      },
      cursorMode:{window:undefined as unknown,mode:-1},
      cursorX:10,cursorY:10,
      mouseState:{bytes:new Uint8Array(0x40),window:'other'},
      timer:{value:0},
      mouse:{
        pumpOne:()=>calls.push('mouse-pump'),
        activeWindow:()=>'other',
        mainWindow:()=>'main',
        cursorPosition:()=>({x:0,y:0}),
        screenToClient:(_window,point)=>point,
        clientRect:()=>({left:0,top:0,right:100,bottom:100})
      },
      mainWindow:'main',tooltipWindow:'tooltip',rosterWindow:'roster',
      activeWindow:()=>'other',
      pumpOne:()=>{calls.push('pump-one');now+=100;},
      pump:()=>{calls.push('pump');},
      peekMessage:()=>undefined,
      translateMessage:()=>{},
      dispatchMessage:()=>{},
      drainMouse:()=>calls.push('drain-mouse'),
      drainKeyboard:()=>calls.push('drain-keyboard'),
      gate:()=>0,
      cursorRecord:{bytes:new Uint8Array(0x20)},
      clientRect:()=>({left:0,top:0,right:200,bottom:200}),
      clientToScreen:(_window,point)=>point,
      windowRect:()=>({left:0,top:0,right:200,bottom:200}),
      isWindowVisible:()=>false,
      refreshCursor:(state:{cursorX:number;cursorY:number})=>{
        state.cursorX=host.cursorX;state.cursorY=host.cursorY;
      },
      applyCursor:()=>calls.push('apply-cursor'),
      nowMs:()=>now,
      begin:()=>calls.push('text-begin'),
      end:()=>calls.push('text-end'),
      nativePaceAnimatedFrameCount:value=>calls.push(`pace:${value}`),
      drawGlyph:input=>{
        glyphs.push({
          code:input.code,x:input.x,y:input.y,
          foreground:input.foreground,green:input.green,blue:input.blue
        });
        calls.push(`glyph:${input.code}:${input.x}:${input.y}`);
        return 0;
      },
      beginLayer:()=>calls.push('layer-begin'),
      endLayer:()=>calls.push('layer-end'),
      lockSurface:index=>{calls.push(`lock:${index}`);return 0;},
      resource:offset=>{
        calls.push(`resource:${offset}`);
        return tile;
      },
      surfaceRead:()=>({
        state:{
          currentSurface:0,originX:[0],originY:[0],
          clipRects:[{x:0,y:0,right:199,bottom:199}],
          drawModes:[7],strides:[200]
        },
        drawing:host.drawing,
        host:{
          surfaceBytes:()=>destination,
          surfaceOffset:(_index,x,y)=>y*200+x
        }
      }),
      captureBuffer:(offset,size)=>{
        calls.push(`capture:${offset}:${size}`);
        return new Uint8Array(size);
      },
      surfaceBytes:()=>destination,
      surfaceOffset:(_index,x,y)=>y*200+x,
      flush:(index,x,y,width,height)=>
        calls.push(`flush:${index}:${x}:${y}:${width}:${height}`),
      readByte:address=>destination[address]??0,
      writeByte:(address,value)=>{destination[address]=value&0xff;}
    };
    expect(nativeDrawBattleTextHint42f433(
      Uint8Array.of(65,66,67,0),host
    )).toBe(0);
    expect(calls).toContain('show-cursor:1');
    expect(calls).toContain('capture:0:7696');
    expect(calls.slice(0,5)).toEqual([
      'pump-one','pump-one','show-cursor:1','message:514','layer-begin'
    ]);
    expect(glyphs.map(glyph=>[
      glyph.code,glyph.x,glyph.y,glyph.foreground,glyph.green,glyph.blue
    ])).toEqual([
      [65,35,176,4,0xac,0],
      [66,36,176,4,0xac,0],
      [67,37,176,4,0xac,0]
    ]);
    expect(host.panelState.count).toBe(0);
  });

  it('clears and paints the NamePut surface in native call order',()=>{
    const calls:string[]=[];
    const host={
      selectSurface:(index:number)=>calls.push(`surface:${index}`),
      setRenderMode:(mode:number)=>calls.push(`mode:${mode}`),
      beginLayer:()=>calls.push('begin'),
      moveText:(x:number,y:number)=>calls.push(`move:${x},${y}`),
      setTextGreen:(value:number)=>calls.push(`green:${value}`),
      setTextBlue:(value:number)=>calls.push(`blue:${value}`),
      drawFormattedText:(text:string)=>calls.push(`text:${text}`),
      drawRectangle:(
        x:number,y:number,width:number,height:number,
        operation:number,color:number
      )=>calls.push(`rect:${x},${y},${width},${height},${operation},${color}`),
      endLayer:()=>calls.push('end')
    };
    const surface={x:10,y:20,width:48,height:20};
    nativeClearNamePutSurface(surface,host);
    expect(nativePaintNamePutText('forest',4,surface,host)).toBe(48);
    expect(calls).toEqual([
      'surface:9',
      'rect:10,20,48,20,0,18',
      'surface:0',
      'surface:9',
      'mode:7',
      'begin',
      'move:1,2',
      'green:31',
      'blue:18',
      'text:forest',
      'rect:10,20,48,20,1,58',
      'end',
      'surface:0'
    ]);
  });

  it('selects the last rendered active unit inside the 48x64 native box',()=>{
    const selection=hovered([
      {
        slot:0,anchorX:100,anchorY:100,status:0x8001,type:0x1000,
        renderIndex:0,name:'plain'
      },
      {
        slot:1,anchorX:108,anchorY:104,status:0x8001,type:0x1001,
        renderIndex:1,name:'grass'
      }
    ],120,120);
    expect(selection).toEqual({
      enabled:true,lastIndex:2,slot:1,name:'grass',renderIndex:1
    });
  });

  it('resolves duplicate identities through the first active 0x42896A index',()=>{
    const selection=hovered([
      {
        slot:40,anchorX:0,anchorY:0,status:0x8001,type:0x1006,
        renderIndex:4,name:'first'
      },
      {
        slot:99,anchorX:40,anchorY:56,status:0x0001,type:0x1006,
        renderIndex:2,name:'inactive'
      },
      {
        slot:41,anchorX:40,anchorY:56,status:0x8001,type:0x1006,
        renderIndex:5,name:'second'
      }
    ],50,60);
    expect(selection).toEqual({
      enabled:true,lastIndex:3,slot:40,name:'first',renderIndex:4
    });
  });

  it('resolves the minimum active table index regardless of view order',()=>{
    const rows=[
      {
        slot:80,anchorX:40,anchorY:56,status:0x8001,type:0x1006,
        renderIndex:8,name:'high-index'
      },
      {
        slot:30,anchorX:40,anchorY:56,status:0x8001,type:0x1006,
        renderIndex:3,name:'low-index'
      }
    ];
    for(const units of [rows,[...rows].reverse()]){
      expect(hovered(units,50,60)).toEqual({
        enabled:true,lastIndex:2,slot:30,name:'low-index',renderIndex:3
      });
    }
  });

  it('keeps the inclusive lower and right edges and skips type 0x3000',()=>{
    expect(hovered([
      {
        slot:4,anchorX:40,anchorY:56,status:0x8001,type:0x1000,
        renderIndex:2,name:'forest'
      }
    ],88,120)).toMatchObject({
      slot:4,renderIndex:2,name:'forest'
    });
    expect(hovered([
      {
        slot:5,anchorX:40,anchorY:56,status:0x8001,type:0x3000,
        renderIndex:2,name:'forest'
      }
    ],50,60)).toMatchObject({slot:0xffff,renderIndex:0xffff,name:''});
  });

  it('preserves 0x429D71 signed coordinates and its paired sentinel',()=>{
    expect(hovered([
      {
        slot:6,anchorX:0xffff,anchorY:0,status:0x8001,type:0x1000,
        renderIndex:3,name:'signed-x'
      }
    ],0,10)).toMatchObject({
      slot:6,renderIndex:3,name:'signed-x'
    });
    expect(hovered([
      {
        slot:7,anchorX:0xffff,anchorY:0xffff,status:0x8001,type:0x1000,
        renderIndex:4,name:'invalid'
      }
    ],0,10)).toMatchObject({
      slot:0xffff,renderIndex:0xffff,name:''
    });
  });

  it('clears outputs before gated and missing-render-index returns',()=>{
    const unit={
      slot:3,anchorX:40,anchorY:56,status:0x8001,type:0x1000,
      renderIndex:0xffff,name:'forest'
    };
    expect(hovered([unit],50,60,false)).toMatchObject({
      slot:0xffff,name:'',renderIndex:0xffff
    });
    expect(hovered([unit],50,60,true,0)).toMatchObject({
      slot:0xffff,name:'',renderIndex:0xffff
    });
    expect(hovered([unit],50,60)).toMatchObject({
      slot:0xffff,name:'',renderIndex:0xffff
    });
  });

  it('uses the native byte-length width and window offsets',()=>{
    const state:NativeNameTooltipState={
      visible:false,text:'',anchorX:0,anchorY:0
    };
    expect(nativeNameTooltipLayout(
      state,true,'forest',4,100,100,200,200,tooltipHost()
    )).toEqual({visible:true,x:132,y:68,width:48,height:20});
    expect(nativeNameTooltipLayout(
      state,true,'forest',4,140,100,200,200,tooltipHost()
    )).toEqual({visible:true,x:84,y:68,width:48,height:20});
  });

  it('applies the native top clamp and hide conditions',()=>{
    const state:NativeNameTooltipState={
      visible:false,text:'',anchorX:0,anchorY:0
    };
    expect(nativeNameTooltipLayout(
      state,true,'plain',4,20,50,200,200,tooltipHost()
    )).toEqual({visible:true,x:52,y:40,width:48,height:20});
    expect(nativeNameTooltipLayout(
      state,false,'plain',4,20,50,200,200,tooltipHost()
    )).toEqual({visible:false,x:0,y:0,width:0,height:0});
    expect(state).toEqual({visible:false,text:'',anchorX:0,anchorY:0});
    nativeHideNameTooltip(state,tooltipHost());
    expect(state.text).toBe('');
  });

  it('clears and paints before the unchanged-position return',()=>{
    const state:NativeNameTooltipState={
      visible:false,text:'',anchorX:100,anchorY:100
    };
    const calls:string[]=[];
    const host=tooltipHost(calls);
    nativeNameTooltipLayout(state,true,'forest',4,100,100,200,200,host);
    calls.length=0;
    nativeNameTooltipLayout(state,true,'forest',4,100,100,200,200,host);
    expect(calls.slice(0,4)).toEqual([
      'surface:9','rect:0,0,48,20,0,18','surface:0','surface:9'
    ]);
    expect(calls).toContain('text:forest');
    expect(calls.some(call=>call.startsWith('window:'))).toBe(false);
    expect(state.text).toBe('forest');
  });

  it('uses 0x425C0D mouse state to suppress NamePut after painting',()=>{
    const state:NativeNameTooltipState={
      visible:true,text:'old',anchorX:100,anchorY:100
    };
    const calls:string[]=[];
    const host=tooltipHost(calls);
    const mouse=host.menuMouseState();
    new DataView(mouse.bytes.buffer).setUint32(0x28,1,true);
    host.menuMouseState=()=>mouse;
    expect(nativeNameTooltipLayout(
      state,true,'forest',4,100,100,200,200,host
    )).toEqual({visible:false,x:0,y:0,width:0,height:0});
    expect(calls.slice(0,4)).toEqual([
      'surface:9','rect:0,0,48,20,0,18','surface:0','surface:9'
    ]);
    expect(calls).toContain('text:forest');
    expect(calls).toContain('show:0');
    expect(state.visible).toBe(false);
  });
});
