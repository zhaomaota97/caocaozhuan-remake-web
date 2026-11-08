import {describe,expect,it} from 'vitest';
import {
  nativePaintActorName,nativePaintDualStatusBars,nativePaintStatusBar,
  nativeStatusBarRatio
} from '../../src/native/functions/statusBar';
import {createNativeTextState} from '../../src/native/functions/textState';

describe('native status bar ratio',()=>{
  it('preserves 0x45111C getter, sentinel and scaling branches',()=>{
    const calls:number[]=[];
    const host={maximum:(kind:0|1)=>{
      calls.push(kind);
      return kind===0?200:50;
    }};
    expect(nativeStatusBarRatio(0,100,host)).toBe(64);
    expect(nativeStatusBarRatio(1,25,host)).toBe(64);
    expect(nativeStatusBarRatio(2,0xff,host)).toBe(128);
    expect(nativeStatusBarRatio(2,50,host)).toBe(64);
    expect(nativeStatusBarRatio(3,50,host)).toBe(64);
    expect(calls).toEqual([0,1]);
  });

  it('preserves 0x45119F gauge, icon, ratio and text order',()=>{
    const calls:string[]=[];
    const host={
      maximum:(kind:0|1)=>kind===0?100:50,
      beginDrawing:()=>calls.push('begin'),
      clearGauge:(...args:number[])=>calls.push(`clear:${args.join(':')}`),
      drawIcon:(offset:number,x:number,y:number)=>
        calls.push(`icon:${offset}:${x}:${y}`),
      drawBar:(...args:number[])=>calls.push(`bar:${args.join(':')}`),
      endDrawing:()=>calls.push('end'),
      moveText:(x:number,y:number)=>calls.push(`move:${x}:${y}`),
      drawText:(text:Uint8Array)=>calls.push(`text:${[...text].join(',')}`)
    };
    const text=createNativeTextState();
    nativePaintStatusBar(0,32,16,'actor',50,text,host);
    expect(calls).toEqual([
      'begin','clear:32:24:128:8','icon:128:8:8',
      'bar:32:24:95:31','end','move:7:16',
      'text:32,32,53,48,32,47,32,49,48,48'
    ]);
    const view=new DataView(text.bytes.buffer);
    expect({
      red:text.bytes[0],green:text.bytes[1],blue:text.bytes[2],
      shadow:view.getUint32(0x20,true),shadowMode:view.getUint32(0x34,true)
    }).toEqual({red:4,green:0x12,blue:0,shadow:0x1f,shadowMode:1});
  });

  it('preserves 0x450ED5 variant swaps and dual icon order',()=>{
    const calls:string[]=[];
    const host={
      maximum:(_kind:0|1)=>100,
      beginDrawing:()=>calls.push('begin'),
      clearGauge:()=>calls.push('clear'),
      drawIcon:(offset:number)=>calls.push(`icon:${offset}`),
      drawBar:(left:number,_top:number,right:number)=>
        calls.push(`bar:${left}:${right}`),
      endDrawing:()=>calls.push('end'),
      moveText:()=>calls.push('move'),
      drawText:(text:Uint8Array)=>calls.push(`text:${[...text].join(',')}`)
    };
    const text=createNativeTextState();
    nativePaintDualStatusBars(0,32,16,'actor',25,75,3,text,host);
    expect(calls).toEqual([
      'begin','clear','icon:256','bar:32:127',
      'icon:128','bar:32:63','end','move',
      'text:32,32,50,53,32,47,32,49,48,48'
    ]);
    const view=new DataView(text.bytes.buffer);
    expect({
      red:text.bytes[0],green:text.bytes[1],blue:text.bytes[2],
      shadow:view.getUint32(0x20,true),shadowMode:view.getUint32(0x34,true)
    }).toEqual({red:4,green:0x12,blue:0,shadow:0x1f,shadowMode:1});
  });
});

describe('native actor name paint',()=>{
  function actorNameHost(events:string[]){
    const character={bytes:new Uint8Array(0x48)};
    character.bytes[8]=0x41;
    character.bytes[9]=0;
    return {
      characterRecord:(unitId:number)=>{
        events.push(`character:${unitId}`);
        return character;
      },
      drawText:(name:Uint8Array)=>events.push(`text:${[...name].join(',')}`)
    };
  }

  function snapshot(state:ReturnType<typeof createNativeTextState>){
    const view=new DataView(
      state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
    );
    return {
      red:state.bytes[0],
      green:state.bytes[1],
      primary:view.getInt32(0x20,true),
      state:view.getInt32(0x34,true)
    };
  }

  it('preserves 0x4403AA color branches, draw order and reset writes',()=>{
    for(const [kind,selected,flags,green,primary] of [
      [0,0,0,0x12,0x2a],
      [0,1,2,0x18,0x2a],
      [1,0,0,0x12,0xad],
      [2,0,0,0x12,0xac],
      [3,0,0,0x12,0xac],
      [4,0,0,0x12,0x2a]
    ]){
      const events:string[]=[];
      const actor={bytes:new Uint8Array(0x28)};
      actor.bytes.set([3,0,0,0]);
      actor.bytes[5]=kind;
      actor.bytes[0x0d]=flags;
      const text=createNativeTextState();
      nativePaintActorName(actor,selected,text,{
        ...actorNameHost(events),
        drawText:(name:Uint8Array)=>{
          events.push(`before:${JSON.stringify(snapshot(text))}`);
          events.push(`text:${[...name].join(',')}`);
        }
      });
      expect(events).toEqual([
        'character:3',
        `before:${JSON.stringify({red:4,green,primary,state:1})}`,
        'text:65'
      ]);
      expect(snapshot(text)).toEqual({
        red:4,green:0x12,primary:0,state:0
      });
    }
  });
});
