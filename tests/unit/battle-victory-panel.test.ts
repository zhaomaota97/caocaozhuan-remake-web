import {describe,expect,it} from 'vitest';
import {
  NATIVE_TURN_LIMIT_FORMAT,NATIVE_VICTORY_CONDITIONS_TEXT,
  nativePresentBattleVictoryPanel44bd27
} from '../../src/native/functions/battleVictoryPanel';
import type {NativeBattleViewState}
  from '../../src/native/functions/battleView';
import type {NativeSurfaceDrawState}
  from '../../src/native/functions/windowDrawingState';

describe('native battle victory panel',()=>{
  it('splits lines, appends the turn limit and restores the viewport',()=>{
    const bytes=new Uint8Array(0x1b90);
    const viewData=new DataView(bytes.buffer);
    viewData.setUint32(0x14,20*0x30,true);
    viewData.setUint32(0x18,15*0x30,true);
    const view:NativeBattleViewState={
      bytes,x:0,y:0,width:20,height:15,
      cellWidth:20*0x30,cellHeight:15*0x30
    };
    const drawing:NativeSurfaceDrawState={
      currentSurface:0,deferred:false,
      surfaceWidth:[640],surfaceHeight:[400],
      dirty:{x:[0],y:[0],width:[0],height:[0]},
      drawModes:[7],drawMasks:[0],drawValues:[0],
      drawParametersA:[0],drawParametersB:[0]
    };
    const calls:string[]=[];
    const renderedTexts:string[]=[];
    let now=0;
    nativePresentBattleVictoryPanel44bd27(
      {bytes:Uint8Array.of(0,0,0,7)},
      Uint8Array.of(0x41,0x42,0x0a,0x43,0),{
        view,rangeView:{bytes},drawing,
        clientRect:()=>({left:0,top:0,right:640,bottom:400}),
        frame:{depth:0},
        beginLayer:()=>calls.push('begin'),
        endLayer:()=>calls.push('end'),
        pump:()=>calls.push('pump'),
        timer:{value:0},
        nowMs:()=>now+=100,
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
          clientRect:()=>({left:0,top:0,right:640,bottom:400}),
          cursorMode:{window:'window',mode:0},
          applyCursor:()=>{},
          nowMs:()=>now
        },
        drawBattlefield:(x,y,width,height)=>
          calls.push(`draw:${x}:${y}:${width}:${height}`),
        call:(address,...args)=>{
          if(address.endsWith('41e9b4')){
            const text=args[3];
            if(text instanceof Uint8Array){
              const end=text.indexOf(0);
              renderedTexts.push(new TextDecoder('gbk').decode(
                end<0?text:text.subarray(0,end)
              ));
            }
          }
          calls.push(address);
          return 0;
        }
      }
    );
    expect([...NATIVE_VICTORY_CONDITIONS_TEXT]).toEqual([
      0xca,0xa4,0xc0,0xfb,0xcc,0xf5,0xbc,0xfe
    ]);
    expect([...NATIVE_TURN_LIMIT_FORMAT]).toEqual([
      0xcf,0xde,0xd6,0xc6,0xbb,0xd8,0xba,0xcf,0xca,0xfd,
      0x25,0x33,0x75
    ]);
    expect(renderedTexts).toHaveLength(12);
    expect(renderedTexts.slice(0,3).every(text=>text==='胜利条件')).toBe(true);
    expect(renderedTexts.slice(3,6).every(text=>text==='  AB')).toBe(true);
    expect(renderedTexts.slice(6,9).every(text=>text==='  C')).toBe(true);
    expect(renderedTexts.slice(9)).toEqual([
      '限制回合数  7','限制回合数  7','限制回合数  7'
    ]);
    expect(calls.filter(call=>call==='begin')).toHaveLength(4);
    expect(calls.filter(call=>call==='end')).toHaveLength(4);
    expect(calls.filter(call=>call==='pump').length)
      .toBeGreaterThanOrEqual(30);
    expect(calls.at(-1)).toBe('draw:0:0:20:15');
    expect(bytes[0x6d]).toBe(0xff);
  });
});
