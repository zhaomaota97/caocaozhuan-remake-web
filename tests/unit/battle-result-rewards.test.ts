import {describe,expect,it} from 'vitest';
import {
  NATIVE_BATTLE_END_TEXT,NATIVE_CAMPAIGN_END_TEXT,
  NATIVE_REWARD_AMOUNT_FORMAT,NATIVE_WAR_REWARDS_TEXT,
  nativePresentBattleResult44b5a8
} from '../../src/native/functions/battleResultRewards';
import type {NativeBattleViewState}
  from '../../src/native/functions/battleView';
import type {NativeSurfaceDrawState}
  from '../../src/native/functions/windowDrawingState';
import {createNativeTextState}
  from '../../src/native/functions/textState';
import {NativeMusicState} from '../../src/native/functions/sound';
import {nativeFormatTextVarargs}
  from '../../src/native/functions/textFormat';

function nativeText(bytes:Uint8Array):string{
  const end=bytes.indexOf(0);
  return new TextDecoder('gbk').decode(end<0?bytes:bytes.subarray(0,end));
}

function host(calls:string[]){
  const bytes=new Uint8Array(0x1b90);
  const data=new DataView(bytes.buffer);
  data.setUint32(0x14,20*0x30,true);
  data.setUint32(0x18,15*0x30,true);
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
  const text=createNativeTextState();
  const textData=new DataView(text.bytes.buffer);
  textData.setInt32(0x0c,0,true);
  textData.setInt32(0x10,0x27f,true);
  textData.setInt32(0x18,0x1b7,true);
  let now=0;
  const handle={handle:0};
  const audioSettings={bytes:Uint8Array.of(0,0x20,0,0,0,0,0,0)};
  const music=new NativeMusicState({
    available:()=>true,isPlaying:()=>false,
    playTrack:()=>true,stopMusic:()=>{}
  },audioSettings);
  return {
    view,rangeView:{bytes},drawing,text,handle,calls,bytes,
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
    music,
    closeHandle:()=>true,
    resource:(offset:number)=>{
      calls.push(`resource:${offset.toString(16)}`);
      return new Uint8Array(0x6900);
    },
    itemName:(itemId:number)=>({
      pointer:0x4a1140+itemId*0x19,
      bytes:Uint8Array.from([0x30+itemId,0])
    }),
    textHost:{
      nativePaceAnimatedFrameCount:()=>{},
      drawGlyph:(glyph:{code:number;x:number;y:number})=>{
        calls.push(`glyph:${glyph.code}:${glyph.x}:${glyph.y}`);
        return 0;
      }
    },
    drawBattlefield:(x:number,y:number,width:number,height:number)=>
      calls.push(`draw:${x}:${y}:${width}:${height}`),
    call:(address:string,...args:unknown[])=>{
      if(address==='41fb35')handle.handle=1;
      const text=args.find(value=>value instanceof Uint8Array);
      if(address.endsWith('41e9b4')&&text instanceof Uint8Array){
        calls.push(`${address}:${nativeText(text)}`);
      }else{
        calls.push(address);
      }
      return 0;
    }
  };
}

describe('native battle result and rewards',()=>{
  it('renders the ordinary result, amount and visible item cards',()=>{
    const calls:string[]=[];
    const base=host(calls);
    nativePresentBattleResult44b5a8(
      0x42,Uint8Array.of(5,0xff,7),0,base
    );
    expect([...NATIVE_BATTLE_END_TEXT]).toEqual([
      0xd7,0xf7,0xd5,0xbd,0xbd,0xe1,0xca,0xf8
    ]);
    expect([...NATIVE_CAMPAIGN_END_TEXT]).toEqual([
      0xc8,0xab,0xb3,0xcc,0xd7,0xf7,0xd5,0xbd,0xbd,0xe1,0xca,0xf8
    ]);
    expect([...NATIVE_WAR_REWARDS_TEXT]).toEqual([
      0xd5,0xbd,0xc0,0xfb,0xc6,0xb7
    ]);
    expect([...NATIVE_REWARD_AMOUNT_FORMAT]).toEqual([
      0xb3,0xea,0xbd,0xf0,0x20,0x20,0x20,0x25,0x35,0x75
    ]);
    expect(calls).toContain(`41e9b4:${nativeText(NATIVE_BATTLE_END_TEXT)}`);
    expect(calls).toContain(`41e9b4:${nativeText(
      nativeFormatTextVarargs(NATIVE_REWARD_AMOUNT_FORMAT,[0x42])
    )}`);
    expect(calls).toContain(`41e9b4:${nativeText(NATIVE_WAR_REWARDS_TEXT)}`);
    expect(calls.filter(call=>call==='41fb35')).toHaveLength(2);
    expect(calls.filter(call=>call==='41fc89')).toHaveLength(2);
    expect(calls.filter(call=>call==='451913')).toHaveLength(2);
    expect(calls.filter(call=>call==='47d4be')).toHaveLength(16);
    expect(calls.filter(call=>/^glyph:/.test(call))).toHaveLength(2);
    expect(calls.filter(call=>call==='pump').length)
      .toBeGreaterThanOrEqual(30);
    expect(calls.at(-1)).toBe('draw:0:0:20:15');
    expect(base.music.currentTrack).toBe(9);
    expect(base.bytes[0x6d]).toBe(0xff);
    expect(base.handle.handle).toBe(0);
  });

  it('skips reward cards for a full-campaign result',()=>{
    const calls:string[]=[];
    const base=host(calls);
    nativePresentBattleResult44b5a8(
      12,Uint8Array.of(1,2,3),1,base
    );
    expect(calls).toContain(`41e9b4:${
      nativeText(NATIVE_CAMPAIGN_END_TEXT)
    }`);
    expect(calls).not.toContain('41fb35');
    expect(calls).not.toContain('451913');
    expect(calls.at(-1)).toBe('draw:0:0:20:15');
    expect(base.bytes[0x6d]).toBe(0xff);
  });
});
