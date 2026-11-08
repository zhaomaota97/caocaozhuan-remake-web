import {describe,expect,it} from 'vitest';
import {
  nativeBeginDuelPresentation44999f,
  nativeDrawDuelBackground4490da,
  nativeDrawDuelPanel443653,
  nativeDrawDuelPortrait443a0d,
  nativeInitializeDuel4495f8,
  nativeLayoutDuelActorName443773,
  nativePresentDuelBackdrop448ff5,
  nativeRemapDuelGrayscale43087a,
  nativeTeardownDuelPresentation4498e0,
  type NativeDuelFrameState,
  type NativeDuelInitState
} from '../../src/native/functions/duelPresentation';
import {createNativeTextState} from '../../src/native/functions/textState';

function createFixture(classEmpty:boolean){
  const events:string[]=[];
  const actor={bytes:Uint8Array.of(0,0,0,0,0,classEmpty?0:1)};
  const other={bytes:Uint8Array.of(1)};
  const state={
    bytes:new Uint8Array(0x90),
    dwords:Array.from(
      {length:0x24},(_,index)=>index
    ) as unknown[],
    view:{id:'view'},
    music:{id:'music'}
  };
  state.dwords[2]=other;
  state.dwords[0x0b]=7;
  state.dwords[0x0d]=actor;
  state.dwords[0x16]=8;
  state.dwords[0x0c]={bytes:Uint8Array.of(0,0,0,0)};
  state.dwords[0x21]=5;
  state.bytes[0x64]=9;
  state.bytes[0x3d]=3;
  state.bytes[0x11]=4;
  const host={
    call:(address:string,...args:unknown[])=>{
      events.push(`call:${address}:${args.map(String).join(',')}`);
      return address==='406650'?2:0;
    }
  };
  return{state,host,events};
}

describe('native duel presentation teardown',()=>{
  it('clears the root dword and preserves the full teardown order',()=>{
    const fixture=createFixture(true);
    nativeTeardownDuelPresentation4498e0(fixture.state,fixture.host);
    expect(fixture.state.dwords[0]).toBe(0);
    expect(fixture.events).toEqual([
      'call:43fd34:[object Object],7',
      'call:43fd34:[object Object],8',
      'call:42c646:30',
      'call:453b13:[object Object]',
      'call:4745fe:[object Object],9',
      'call:450984:3,4,0,0,5,0,0,1',
      'call:406650:[object Object]',
      'call:408950:[object Object],7,1'
    ]);
  });

  it('skips damage and growth when actor byte five is nonzero',()=>{
    const fixture=createFixture(false);
    nativeTeardownDuelPresentation4498e0(fixture.state,fixture.host);
    expect(fixture.events).toEqual([
      'call:43fd34:[object Object],7',
      'call:43fd34:[object Object],8',
      'call:42c646:30',
      'call:453b13:[object Object]',
      'call:4745fe:[object Object],9'
    ]);
  });
});

describe('native duel backdrop presentation',()=>{
  it('computes the native centered panel and border call order',()=>{
    const events:string[]=[];
    nativeDrawDuelPanel443653({
      left:0x80,top:0x40,right:0x380,bottom:0x240
    },{
      call:(address:string,...args:unknown[])=>{
        events.push(`call:${address}:${args.map(String).join(',')}`);
        return 0;
      }
    });
    expect(events).toEqual([
      'call:41e5db:',
      'call:41ecf8:392,272,632,368,96,3,31,48e0f4,0',
      'call:41ecf8:392,272,632,368,96,2,24,48e0f4,0',
      'call:41ecf8:392,272,632,368,96,1,21,48e0f4,0',
      'call:47d239:4,18,0',
      'call:41e9b4:392,48,96,48e0f4,0,1,0',
      'call:41e5f6:'
    ]);
  });

  it('redraws both layers around the panel in native order',()=>{
    const events:string[]=[];
    const first={id:'first'};
    const second={id:'second'};
    const destination=new Uint8Array(0x270*0x180);
    nativePresentDuelBackdrop448ff5({
      left:0x80,top:0x40,right:0x380,bottom:0x240,
      firstLayer:first,secondLayer:second,
      source:new Uint8Array(0x270*0x180),
      blit:{
        currentSurface:0,originX:[0],originY:[0],
        clipRects:[{x:0,y:0,right:0x26f,bottom:0x17f}],
        drawModes:[7],drawValues:[0],strides:[0x270]
      }
    },{
      beginResource:()=>events.push('call:4032b0:'),
      endResource:()=>events.push('call:4032d0:'),
      openResource:(name:string)=>events.push('call:41fb35:'+name),
      readResource:(index:number,output:unknown)=>events.push(
        'call:41fc89:'+index+','+String(output)
      ),
      closeResource:()=>events.push('call:4192c5:'),
      composeLayer:(layer:unknown,argument:number)=>events.push(
        'call:443aed:'+String(layer)+','+argument
      ),
      surfaceBytes:()=>destination,
      surfaceOffset:(_index,x,y)=>y*0x270+x,
      flush:()=>events.push('flush'),
      call:(address:string,...args:unknown[])=>{
        events.push(`call:${address}:${args.map(String).join(',')}`);
        return 0;
      }
    });
    expect(events).toEqual([
      'call:403340:4b1b18,20',
      'call:42c4e0:',
      'call:41e5db:',
      'call:47d1f1:4,31,0',
      'flush',
      'call:443aed:[object Object],1',
      'call:443aed:[object Object],0',
      'call:41e5f6:',
      'call:41e5db:',
      'call:41ecf8:392,272,632,368,96,3,31,48e0f4,0',
      'call:41ecf8:392,272,632,368,96,2,24,48e0f4,0',
      'call:41ecf8:392,272,632,368,96,1,21,48e0f4,0',
      'call:47d239:4,18,0',
      'call:41e9b4:392,48,96,48e0f4,0,1,0',
      'call:41e5f6:',
      'call:403340:4b1b18,20',
      'call:42c4e0:',
      'call:41e5db:',
      'call:443aed:[object Object],1',
      'call:443aed:[object Object],0',
      'call:41e5f6:',
      'call:403340:4b1b18,10',
      'call:42c4e0:'
    ]);
  });
});

describe('native duel initialization',()=>{
  it('lays out the native duel view and records both actor bindings',()=>{
    const actorA={bytes:Uint8Array.of(0,0,0,0,0,0,0,0,0,0,0,0,0,8)};
    const actorB={bytes:Uint8Array.of(0,0,0,0,0,0,0,0,0,0,0,0,0,0)};
    const unitA={bytes:Uint8Array.of(1)};
    const unitB={bytes:Uint8Array.of(2)};
    const state:NativeDuelInitState={bytes:new Uint8Array(0x88)};
    writeDwordForDuel(state.bytes,0x0c,3);
    writeDwordForDuel(state.bytes,0x38,4);
    const result=nativeInitializeDuel4495f8(state,{
      unitRecord:index=>index===3?unitA:index===4?unitB:undefined,
      unitActorSlot:unit=>unit===unitA?2:5,
      actorRecord:slot=>slot===2?actorA:actorB,
      viewWidth:()=>0x300,
      viewHeight:()=>0x240,
      actorMask8:actor=>actor===actorA
    });
    expect(result).toBe(1);
    expect(state.actorA).toBe(actorA);
    expect(state.actorB).toBe(actorB);
    expect(Array.from(state.bytes.subarray(0x10,0x12))).toEqual([0xff,2]);
    expect(Array.from(state.bytes.subarray(0x3c,0x3e))).toEqual([0xff,5]);
    expect(Array.from(state.bytes.subarray(0x5c,0x64))).toEqual([
      0x10,0x0c,0x79,0x1c,0x86,0x24,0x0d,8
    ]);
    expect(readDwordForDuel(state.bytes,0x68)).toBe(0x48);
    expect(readDwordForDuel(state.bytes,0x6c)).toBe(0x2b8);
    expect(readDwordForDuel(state.bytes,0x24)).toBe(0xf0);
    expect(readDwordForDuel(state.bytes,0x80)).toBe(0x128);
    expect(readDwordForDuel(state.bytes,0x2c)).toBe(1);
    expect(readDwordForDuel(state.bytes,0x58)).toBe(0);
    expect(readDwordForDuel(state.bytes,0x84)).toBe(0);
  });

  it('writes both invalid actor slots and returns zero',()=>{
    const state={bytes:new Uint8Array(0x88)};
    writeDwordForDuel(state.bytes,0x0c,1);
    writeDwordForDuel(state.bytes,0x38,2);
    expect(nativeInitializeDuel4495f8(state,{
      unitRecord:()=>({bytes:new Uint8Array(1)}),
      unitActorSlot:()=>0xff,
      actorRecord:()=>undefined,
      viewWidth:()=>0,
      viewHeight:()=>0,
      actorMask8:()=>false
    })).toBe(0);
    expect(state.bytes[0x10]).toBe(0xff);
    expect(state.bytes[0x3c]).toBe(0xff);
    expect(state.bytes[0x11]).toBe(0xff);
    expect(state.bytes[0x3d]).toBe(0xff);
  });
});

describe('native duel pair presentation',()=>{
  it('remaps nonzero grayscale pixels through all three palette channels',()=>{
    const pixels=Uint8Array.of(0,2,3);
    nativeRemapDuelGrayscale43087a(pixels,3,1,{
      channel:index=>index%3===0?10:index%3===1?20:30,
      mappedIndex:average=>average+1
    });
    expect(Array.from(pixels)).toEqual([0,21,21]);
  });

  it('swaps an available first unit and starts the completed duel frame',()=>{
    const actorA={bytes:new Uint8Array(0x40)};
    const actorB={bytes:new Uint8Array(0x40)};
    actorA.bytes[4]=1;
    actorB.bytes[4]=0x23;
    actorA.bytes[0x2a]=0;
    actorB.bytes[0x2a]=0;
    const unitA={bytes:new Uint8Array(0x40)};
    const unitB={bytes:new Uint8Array(0x40)};
    unitA.bytes[0x2a]=0;
    unitB.bytes[0x2a]=1;
    const state:NativeDuelInitState={bytes:new Uint8Array(0x700)};
    const events:string[]=[];
    nativeBeginDuelPresentation44999f(state,3,4,{
      unitRecord:index=>index===3?unitA:unitB,
      unitActorSlot:unit=>unit===unitA?1:2,
      actorRecord:slot=>slot===1?actorA:actorB,
      viewWidth:()=>0x300,
      viewHeight:()=>0x240,
      actorMask8:()=>false,
      text:createNativeTextState(),
      beginResource:()=>{},
      endResource:()=>{},
      openResource:()=>{},
      readResource:()=>{},
      closeResource:()=>{},
      composeLayer:()=>{},
      call:(address:string,...args:unknown[])=>{
        events.push(`call:${address}:${args.map(String).join(',')}`);
        if(address==='41c2b0')return 7;
        return 0;
      }
    });
    expect(readDwordForDuel(state.bytes,0x0c)).toBe(4);
    expect(readDwordForDuel(state.bytes,0x38)).toBe(3);
    expect(readDwordForDuel(state.bytes,0)).toBe(1);
    expect(state.bytes[0x12]).toBe(1);
    expect(state.bytes[0x3e]).toBe(3);
    expect(events).toContain('call:4745fe:4b69b8,10');
    expect(events).toContain('call:43fd34:[object Object],1');
    expect(events).toContain('call:43fd34:[object Object],0');
  });

  it('swaps the pair when both units are unavailable and the first actor is friendly',()=>{
    const actor={bytes:new Uint8Array(0x60)};
    actor.bytes[4]=1;
    const unit={bytes:new Uint8Array(0x60)};
    unit.bytes[0x2a]=1;
    const state:NativeDuelInitState={bytes:new Uint8Array(0x700)};
    nativeBeginDuelPresentation44999f(state,7,8,{
      unitRecord:()=>unit,
      unitActorSlot:()=>1,
      actorRecord:()=>actor,
      viewWidth:()=>0x300,
      viewHeight:()=>0x240,
      actorMask8:()=>false,
      text:createNativeTextState(),
      beginResource:()=>{},
      endResource:()=>{},
      openResource:()=>{},
      readResource:()=>{},
      closeResource:()=>{},
      composeLayer:()=>{},
      call:()=>0
    });
    expect(readDwordForDuel(state.bytes,0x0c)).toBe(8);
    expect(readDwordForDuel(state.bytes,0x38)).toBe(7);
  });
});

describe('native duel actor portrait and name',()=>{
  it('runs the portrait darkening pass in native order',()=>{
    const actor={bytes:new Uint8Array(0x40)};
    const state:NativeDuelFrameState={
      bytes:new Uint8Array(0x100),actorA:actor
    };
    writeDwordForDuel(state.bytes,0x14,10);
    writeDwordForDuel(state.bytes,0x18,20);
    const pixels=new Uint8Array(0x14000);
    pixels[0]=1;
    const events:string[]=[];
    nativeDrawDuelPortrait443a0d(state,0,1,{
      text:createNativeTextState(),
      beginResource:()=>{},
      endResource:()=>{},
      openResource:()=>{},
      readResource:()=>{},
      closeResource:()=>{},
      composeLayer:()=>{},
      call:(address:string,...args:unknown[])=>{
        events.push(`call:${address}`);
        if(address==='4075a7')return 2;
        if(address==='47fa40')return pixels;
        return 0;
      }
    },{
      channel:()=>30,mappedIndex:()=>0
    });
    expect(events).toEqual([
      'call:47d1f1','call:41e5db','call:4075a7','call:41e8e1',
      'call:47fa40','call:47e251','call:47fa40','call:47fa40',
      'call:47e09b','call:41e5f6'
    ]);
    expect(pixels[0]).toBe(0);
  });

  it('positions both sides of the duel name text state',()=>{
    const actor={bytes:new Uint8Array(0x60)};
    actor.bytes.set([65,66,0],8);
    const state:NativeDuelFrameState={
      bytes:new Uint8Array(0x100),actorA:actor,actorB:actor
    };
    writeDwordForDuel(state.bytes,0x18,40);
    writeDwordForDuel(state.bytes,0x44,50);
    const positions:string[]=[];
    const text=createNativeTextState();
    const textView=new DataView(text.bytes.buffer);
    textView.setInt32(0x0c,0,true);
    textView.setInt32(0x10,0xff,true);
    textView.setInt32(0x14,0,true);
    textView.setInt32(0x18,0xff,true);
    nativeLayoutDuelActorName443773(state,0,1,{
      text,
      beginResource:()=>{},
      endResource:()=>{},
      openResource:()=>{},
      readResource:()=>{},
      closeResource:()=>{},
      composeLayer:()=>{},
      call:(address:string,...args:unknown[])=>{
        if(address==='4403aa')positions.push(
          `left:${textView.getInt32(4,true)},${textView.getInt32(8,true)}`
        );
        return 0;
      }
    });
    nativeLayoutDuelActorName443773(state,1,1,{
      text,
      beginResource:()=>{},
      endResource:()=>{},
      openResource:()=>{},
      readResource:()=>{},
      closeResource:()=>{},
      composeLayer:()=>{},
      call:(address:string,...args:unknown[])=>{
        if(address==='4403aa')positions.push(
          `right:${textView.getInt32(4,true)},${textView.getInt32(8,true)}`
        );
        return 0;
      }
    });
    expect(positions).toEqual(['left:3,128','right:3,26']);
  });
});

describe('native duel background draw',()=>{
  function backgroundFixture(){
    const actorA={bytes:new Uint8Array(0x40)};
    const actorB={bytes:new Uint8Array(0x40)};
    actorB.bytes[5]=0;
    const state:NativeDuelFrameState={
      bytes:new Uint8Array(0x100),
      actorA,
      actorB
    };
    writeDwordForDuel(state.bytes,0x0c,2);
    writeDwordForDuel(state.bytes,0x24,0x60);
    writeDwordForDuel(state.bytes,0x28,0x60);
    writeDwordForDuel(state.bytes,0x50,0x60);
    writeDwordForDuel(state.bytes,0x54,0x60);
    writeDwordForDuel(state.bytes,0x68,10);
    writeDwordForDuel(state.bytes,0x70,20);
    writeDwordForDuel(state.bytes,0x80,30);
    const events:string[]=[];
    const describe=(argument:unknown):string=>argument instanceof Uint8Array
      ?`u8:${argument.length}`
      :String(argument);
    const host={
      text:createNativeTextState(),
      beginResource:()=>events.push('call:4032b0:'),
      endResource:()=>events.push('call:4032d0:'),
      openResource:(name:string)=>events.push('call:41fb35:'+name),
      readResource:(index:number,output:unknown)=>events.push(
        'call:41fc89:'+index+','+String(output)
      ),
      closeResource:()=>events.push('call:4192c5:'),
      composeLayer:(layer:unknown,argument:number)=>events.push(
        'call:443aed:'+String(layer)+','+argument
      ),
      call:(address:string,...args:unknown[])=>{
        events.push(`call:${address}:${args.map(describe).join(',')}`);
        if(address==='47fa40')return new Uint8Array(Number(args[1]??0x20000));
        if(address==='4065d0'){
          return args[0]===actorB?6:2;
        }
        if(address==='406630')return 2;
        if(address==='4075a7')return 1;
        return 0;
      },
      pointer:(
        _state:NativeDuelFrameState,offset:number,delta=0
      )=>`ptr:${offset}:${delta}`
    };
    return{state,host,events};
  }

  it('prepares the first-side grayscale surface and layer order',()=>{
    const test=backgroundFixture();
    nativeDrawDuelBackground4490da(test.state,0,test.host,{
      channel:()=>0,mappedIndex:()=>0
    });
    expect(test.events[0]).toBe('call:403340:4b1b18,20');
    expect(test.events).toContain('call:47fcfd:u8:114688,u8:98304,16384');
    expect(test.events).toContain('call:443aed:ptr:4:0,1');
    expect(test.events).toContain(
      'call:443c1d:[object Object],ptr:80:0,ptr:128:0,96,96,u8:98304,ptr:48:0'
    );
  });

  it('computes and doubles the second-side balance width',()=>{
    const test=backgroundFixture();
    nativeDrawDuelBackground4490da(test.state,1,test.host,{
      channel:()=>0,mappedIndex:()=>0
    });
    expect(readDwordForDuel(test.state.bytes,0x84)).toBe(32);
    expect(test.events).toContain('call:4065d0:[object Object]');
    expect(test.events).toContain('call:406630:492f90');
    expect(test.events.at(-2)).toBe('call:403340:4b1b18,20');
  });
});

function writeDwordForDuel(
  bytes:Uint8Array,offset:number,value:number
):void{
  new DataView(
    bytes.buffer,bytes.byteOffset+offset,4
  ).setInt32(0,value,true);
}

function readDwordForDuel(bytes:Uint8Array,offset:number):number{
  return new DataView(
    bytes.buffer,bytes.byteOffset+offset,4
  ).getInt32(0,true);
}
