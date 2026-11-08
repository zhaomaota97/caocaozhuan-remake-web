import {describe,expect,it} from 'vitest';
import {nativePresentDuelText4431af}
  from '../../src/native/functions/duelTextPanel';
import {createNativeTextState}
  from '../../src/native/functions/textState';

function host(text:Uint8Array){
  const state={bytes:new Uint8Array(0x100)};
  const data=new DataView(state.bytes.buffer);
  data.setInt32(0x1c,0x1000,true);
  data.setInt32(0x20,0x2000,true);
  data.setInt32(0x68,0,true);
  data.setInt32(0x70,0,true);
  const textState=createNativeTextState();
  const textData=new DataView(textState.bytes.buffer);
  textData.setInt32(0x0c,0,true);
  textData.setInt32(0x10,0x27f,true);
  textData.setInt32(0x18,0x1b7,true);
  const calls:string[]=[];
  let now=0;
  const cursorVisibility={visible:0};
  const mouseState={bytes:new Uint8Array(0x40),window:'main'};
  return {
    state,text:textState,calls,cursorVisibility,
    configRecord:{bytes:new Uint8Array(0x20)},
    textHost:{
      nativePaceAnimatedFrameCount:()=>{},
      drawGlyph:(glyph:{code:number;x:number;y:number})=>{
        calls.push(`glyph:${glyph.code}:${glyph.x}:${glyph.y}`);
        return 0;
      }
    },
    menu:{
      timer:{value:0},mouseState,
      mouse:{
        pumpOne:()=>calls.push('mouse-pump'),
        activeWindow:()=>'main',mainWindow:()=>'main',
        cursorPosition:()=>({x:0,y:0}),
        screenToClient:()=>({x:0,y:0}),
        clientRect:()=>({left:0,top:0,right:640,bottom:440})
      },
      nowMs:()=>now+=100,pump:()=>calls.push('pump'),
      text:textState,
      textHost:{
        nativePaceAnimatedFrameCount:()=>{},
        drawGlyph:(glyph:{code:number;x:number;y:number})=>{
          calls.push(`glyph:${glyph.code}:${glyph.x}:${glyph.y}`);
          return 0;
        }
      }
    },
    showCursor:(command:number)=>calls.push(`cursor:${command}`),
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
      mainWindow:'main',runtimeMode:{bytes:Uint8Array.of(2)},
      clientRect:()=>({left:0,top:0,right:640,bottom:440}),
      cursorMode:{window:'main',mode:0},
      applyCursor:()=>{},nowMs:()=>now
    },
    sendMessage:(_window:unknown,message:number)=>
      calls.push(`send:${message}`),
    resourcePointer:(offset:number)=>{
      calls.push(`resource:${offset}`);
      return 0x3000;
    },
    call:(address:string,..._args:unknown[])=>{
      calls.push(address);
      return 0;
    },
    input:text
  };
}

describe('native duel text panel',()=>{
  it('draws the pane assets, paced text, cursor and paragraph delay',()=>{
    const base=host(Uint8Array.of(0x41,0x42,0));
    nativePresentDuelText4431af(0,base.input,0,base);
    expect(base.calls.slice(0,9)).toEqual([
      '47d1f1','41e5db',`resource:${0x198c0}`,'47e09b',
      `resource:${0x19ac0}`,'47e09b',`resource:${0x19ec0}`,'47e09b',
      '47dbc3'
    ]);
    expect(base.calls.filter(call=>call.startsWith('glyph:')))
      .toHaveLength(2);
    expect(base.calls.filter(call=>call==='send:514')).toHaveLength(2);
    expect(base.calls.filter(call=>call==='cursor:1')).toHaveLength(1);
    expect(base.calls).not.toContain('gate');
  });

  it('paces only native speed codes 0, 1 and 2',()=>{
    for(const [speed,expectGate] of [[0,true],[1,true],[3,false]] as const){
      const base=host(Uint8Array.of(0x41,0));
      base.configRecord.bytes[0x10]=speed;
      nativePresentDuelText4431af(1,base.input,1,base);
      expect(base.calls.includes('gate'),`speed ${speed}`).toBe(expectGate);
    }
  });

  it('restores the base panel for empty text',()=>{
    const base=host(Uint8Array.of(0));
    nativePresentDuelText4431af(0,base.input,0,base);
    expect(base.calls).toEqual(['resource:0','47e09b']);
  });
});
