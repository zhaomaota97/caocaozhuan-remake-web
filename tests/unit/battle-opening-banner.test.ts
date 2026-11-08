import {describe,expect,it} from 'vitest';
import {
  NATIVE_BATTLE_OPENING_TEXT,nativePresentBattleOpening44bac2
} from '../../src/native/functions/battleOpeningBanner';
import type {NativeBattleViewState}
  from '../../src/native/functions/battleView';
import type {NativeSurfaceDrawState}
  from '../../src/native/functions/windowDrawingState';

describe('native battlefield opening banner',()=>{
  it('preserves column split, text order, buffer text host and row restore',()=>{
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
    const calls:string[]=[];
    let now=0;
    nativePresentBattleOpening44bac2({
      view,rangeView:{bytes},drawing,
      clientRect:()=>({left:0,top:0,right:640,bottom:400}),
      frame:{depth:0},
      beginLayer:()=>calls.push('begin'),
      endLayer:()=>calls.push('end'),
      pump:()=>calls.push('pump'),
      timer:{value:0},
      nowMs:()=>now+=100,
      drawBattlefield:(x,y,width,height)=>
        calls.push(`draw:${x}:${y}:${width}:${height}`),
      call:(address,...args)=>{
        const rect=args[0] as {left?:number;top?:number;
          right?:number;bottom?:number}|undefined;
        calls.push(address==='41e9b4'&&rect?.left!==undefined
          ?`${address}:${rect.left}:${rect.top}:${rect.right}:${rect.bottom}`
          :`${address}:${args.join(':')}`);
        return 0;
      }
    });
    expect([...NATIVE_BATTLE_OPENING_TEXT]).toEqual([
      0xbf,0xaa,0xca,0xbc,0xd7,0xf7,0xd5,0xbd
    ]);
    expect(calls.slice(0,8)).toEqual([
      'pump','draw:0:0:1:15','pump','draw:19:0:1:15',
      'pump','draw:1:0:1:15','pump','draw:18:0:1:15'
    ]);
    expect(calls).toContain('draw:9:0:1:15');
    expect(calls).toContain('draw:10:0:1:15');
    expect(calls).toContain('begin');
    expect(calls.filter(call=>call.startsWith('41e9b4:'))).toHaveLength(3);
    expect(calls).toContain(
      '41e9b4:3:3:643:403'
    );
    expect(calls.filter(call=>/^draw:0:\d+:20:1$/.test(call)))
      .toHaveLength(15);
    expect(calls.at(-1)).toBe('draw:0:0:20:15');
    expect(bytes[0x6d]).toBe(0xff);
    expect(bytes[0x96f]).toBe(0x1f);
    expect(drawing.drawValues[0]).toBe(4);
    expect(drawing.drawParametersA[0]).toBe(0x12);
  });
});
