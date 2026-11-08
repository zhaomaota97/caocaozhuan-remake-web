import {describe,expect,it} from 'vitest';
import {
  nativeDispatchDuelFrame448524,
  nativeDuelFrame443d8d,
  nativeDuelFrame444496,
  nativeDuelFrame4446d1,
  nativeDuelFrame444eea,
  nativeDuelFrame445943,
  nativeFadeDuelTerrainFrame449480,
  type NativeDuelFrameAnimationHost,
  type NativeDuelFrameAnimationState
} from '../../src/native/functions/duelFrameAnimation';
import type {NativeDuelTextPanelHost} from '../../src/native/functions/duelTextPanel';

function writeI32(bytes:Uint8Array,offset:number,value:number):void{
  new DataView(
    bytes.buffer,bytes.byteOffset+offset,4
  ).setInt32(0,value,true);
}

function readI32(bytes:Uint8Array,offset:number):number{
  return new DataView(
    bytes.buffer,bytes.byteOffset+offset,4
  ).getInt32(0,true);
}

function fixture(mode=3){
  const bytes=new Uint8Array(0x88);
  bytes[0x11]=2;
  bytes[0x12]=mode;
  bytes[0x3d]=0x12;
  bytes[0x3e]=mode===1?3:1;
  writeI32(bytes,0x24,0x40);
  writeI32(bytes,0x50,0xc0);
  writeI32(bytes,0x80,0x100);
  const events:string[]=[];
  let waitTicks=0;
  const host:NativeDuelFrameAnimationHost={
    beginResource:()=>events.push('call:4032b0:'),
    endResource:()=>events.push('call:4032d0:'),
    openResource:(name:string)=>events.push(`call:41fb35:${name}`),
    readResource:(index:number,output:unknown)=>events.push(
      `call:41fc89:${index},${String(output)}`
    ),
    closeResource:()=>events.push('call:4192c5:'),
    frame:(buffer,offset)=>offset===0?buffer:
      `${String(buffer)}+0x${offset.toString(16)}`,
    call:(address:string,...args:unknown[])=>{
      events.push(
        `call:${address}:${
          args.map(value=>value instanceof Uint8Array
            ?`u8:${value.length}`
            :String(value)).join(',')
        }`
      );
      if(address==='43fc48')return 7;
      if(address==='43b470')return 3;
      if(address==='47fa40'){
        const offset=Number(args[1]??0)>>>0;
        if(offset===0&&args[0]==='4ae4c8')return new Uint8Array(0x4000);
        return `m:${String(args[0])}:0x${offset.toString(16)}`;
      }
      if(address==='403340')waitTicks+=Number(args[2]??0);
      return 0;
    }
  };
  return{
    state:{
      bytes,
      actorA:{bytes:new Uint8Array(0x40)},
      actorB:{bytes:new Uint8Array(0x40)}
    } satisfies NativeDuelFrameAnimationState,
    host,
    events,
    get waitTicks(){return waitTicks;}
  };
}

describe('native duel frame dispatcher 0x448524',()=>{
  it('selects controller +0x30 for side one and passes the opposite record',()=>{
    const test=fixture();
    nativeDispatchDuelFrame448524(test.state,1,0,test.host);
    expect(test.events).toContain(
      `call:47fa40:4aab80,${0x12*0x6300+0x4800},0,4`
    );
    expect(test.events.some(event=>
      event.startsWith('call:443c1d:[object Object],192,256,96,96,')
    )).toBe(true);
  });

  it('returns without host calls for the native switch default',()=>{
    const test=fixture();
    nativeDispatchDuelFrame448524(test.state,0,0x10,test.host);
    nativeDispatchDuelFrame448524(test.state,0,0xff,test.host);
    expect(test.events).toEqual([]);
  });

  it('routes all sixteen branches through a complete frame',()=>{
    for(let branch=0;branch<=0xf;branch++){
      const test=fixture();
      nativeDispatchDuelFrame448524(test.state,0,branch,test.host);
      expect(test.events,`branch ${branch}`).toContain('call:41e5db:');
      expect(test.events.at(-1),`branch ${branch}`).not.toBe('');
    }
  });
});

describe('native duel frame branch state',()=>{
  it('toggles facing and emits sound six before branch one paint',()=>{
    const test=fixture(1);
    nativeDispatchDuelFrame448524(test.state,0,1,test.host);
    expect(test.state.bytes[0x12]).toBe(3);
    expect(test.events[0]).toBe('call:43fd34:[object Object],0');
    expect(test.events).toContain('call:47467a:4b69b0,6,1');
  });

  it('moves the selected side by the native branch-three step',()=>{
    const test=fixture(1);
    nativeDispatchDuelFrame448524(test.state,0,3,test.host);
    expect(readI32(test.state.bytes,0x24)).toBe(0x60);
    expect(test.events.filter(event=>
      event.startsWith('call:443c1d:')
    )).toHaveLength(4);
  });

  it('queries actor state once for branch two and per frame for branch three',()=>{
    const branchTwo=fixture(1);
    nativeDispatchDuelFrame448524(branchTwo.state,0,2,branchTwo.host);
    expect(branchTwo.events.filter(event=>
      event.startsWith('call:43b470:')
    )).toHaveLength(4);
    expect(branchTwo.events.filter(event=>
      event.startsWith('call:43f4d3:')
    )).toHaveLength(4);
    expect(readI32(branchTwo.state.bytes,0x24)).toBe(0xa0);

    const branchThree=fixture(1);
    nativeDispatchDuelFrame448524(
      branchThree.state,0,3,branchThree.host
    );
    expect(branchThree.events.filter(event=>
      event.startsWith('call:43b470:')
    )).toHaveLength(1);
    expect(branchThree.events.filter(event=>
      event.startsWith('call:43f4d3:')
    )).toHaveLength(1);
  });
});

describe('native duel frame branch timing and allocation',()=>{
  it('clears the full transparent frame before submission',()=>{
    const test=fixture();
    const pixels=new Uint8Array(0x4000).fill(0xaa);
    const host={
      beginResource:()=>test.events.push('call:4032b0:'),
      endResource:()=>test.events.push('call:4032d0:'),
      openResource:(name:string)=>test.events.push(`call:41fb35:${name}`),
      readResource:(index:number,output:unknown)=>test.events.push(
        `call:41fc89:${index},${String(output)}`
      ),
      closeResource:()=>test.events.push('call:4192c5:'),
      call:(address:string,...args:unknown[])=>{
        test.events.push(`call:${address}:${args.map(String).join(',')}`);
        if(address==='47fa40')return pixels;
        return 0;
      }
    };
    nativeDuelFrame443d8d(test.state,0,1,host);
    expect(pixels.every(value=>value===0)).toBe(true);
    expect(test.events.at(0)).toBe('call:47fa40:4ae4c8,0,0,4');
    expect(test.events).toContain('call:41e5db:');
  });

  it('runs four doubled attack frames with one tick after each',()=>{
    const test=fixture();
    nativeDuelFrame444496(test.state,0,1,test.host);
    expect(test.events.filter(event=>
      event.startsWith('call:443c1d:')
    )).toHaveLength(4);
    expect(test.events.filter(event=>
      event==='call:403340:4b1b18,1'
    )).toHaveLength(4);
    expect(test.events.at(-1)).toBe('call:4032d0:');
  });

  it('runs two four-frame passes with a sound before each pass',()=>{
    const test=fixture();
    nativeDuelFrame4446d1(test.state,0,1,test.host);
    expect(test.events.filter(event=>
      event==='call:47467a:4b69b0,7,1'
    )).toHaveLength(2);
    expect(test.events.filter(event=>
      event.startsWith('call:403340:4b1b18,2'
    ))).toHaveLength(8);
  });
});

describe('native long duel frame timelines',()=>{
  it('preserves all eighty-nine draws and movement endpoints for 0x444EEA',()=>{
    const test=fixture();
    nativeDuelFrame444eea(test.state,0,1,test.host);
    expect(test.events.filter(event=>
      event.startsWith('call:443c1d:')
    )).toHaveLength(89);
    expect(test.events.filter(event=>
      event.startsWith('call:403340:')
    )).toHaveLength(95);
    expect(readI32(test.state.bytes,0x24)).toBe(
      0x40-9*8+9*8+8*0x10-4*8-0x14*4+0x12*4
    );
    expect(test.events).toContain('call:4745fe:4b69b8,21');
    expect(test.events.at(-1)).toBe('call:4032d0:');
  });

  it('preserves thirty-six draws and alternating timing in 0x445943',()=>{
    const test=fixture();
    nativeDuelFrame445943(test.state,0,1,test.host);
    expect(test.events.filter(event=>
      event.startsWith('call:443c1d:')
    )).toHaveLength(36);
    expect(test.events.filter(event=>
      event.startsWith('call:403340:')
    )).toHaveLength(43);
    expect(test.events).toContain('call:4745fe:4b69b8,20');
    expect(test.events.filter(event=>
      event==='call:403340:4b1b18,10'
    )).toHaveLength(6);
  });
});

describe('native terrain fade duel frame 0x449480',()=>{
  function terrainFixture(){
    const state=fixture().state;
    writeI32(state.bytes,0,1);
    const events:string[]=[];
    const source=new Uint8Array(0x30*0x30).fill(2);
    const expanded=new Uint8Array(0x60*0x60);
    const frame=new Uint8Array(0x4000);
    const textHost={
      state,
      resourcePointer:(offset:number)=>{
        events.push(`resource:${offset}`);
        return 0x3000;
      },
      call:(address:string,...args:unknown[])=>{
        events.push(`text:${address}:${args.map(String).join(',')}`);
        return 0;
      }
    } as unknown as NativeDuelTextPanelHost;
    const host={
      beginResource:()=>events.push('call:4032b0:'),
      endResource:()=>events.push('call:4032d0:'),
      openResource:(name:string)=>events.push(`call:41fb35:${name}`),
      readResource:(index:number,output:unknown)=>events.push(
        `call:41fc89:${index},${String(output)}`
      ),
      closeResource:()=>events.push('call:4192c5:'),
      terrainTables:{
        palette:Uint8Array.of(0,0,0,1,1,1,2,2,2,3,3,3),
        colorIndices:new Uint8Array(0x1000).fill(3)
      },
      flashPalette:Uint8Array.of(0,0,0,1,1,1,2,2,2),
      flashLookup:new Uint8Array(0x1000).fill(4),
      textHost,
      frame:(buffer:unknown,offset:number)=>{
        if(offset===0)return buffer;
        return (buffer as Uint8Array).subarray(offset);
      },
      call:(address:string,...args:unknown[])=>{
        events.push(`call:${address}:${args.map(String).join(',')}`);
        if(address==='47fa40'){
          const offset=Number(args[1]??0);
          if(args[0]==='4aab80')return source;
          if(offset===0x37800)return expanded;
          if(offset===0)return frame;
        }
        return 0;
      }
    };
    return{state,host,events};
  }

  it('does nothing when the controller root dword is zero',()=>{
    const test=terrainFixture();
    writeI32(test.state.bytes,0,0);
    nativeFadeDuelTerrainFrame449480(
      test.state,0,Uint8Array.of(0),0,test.host
    );
    expect(test.events).toEqual([]);
  });

  it('runs sixteen fade frames then dispatches text and follow-up branch',()=>{
    const test=terrainFixture();
    nativeFadeDuelTerrainFrame449480(
      test.state,1,Uint8Array.of(0),1,test.host
    );
    expect(test.state.bytes[0x3c]).toBe(1);
    expect(test.events.filter(event=>
      event.startsWith('call:443c1d:')
    )).toHaveLength(17);
    expect(test.events.filter(event=>
      event.startsWith('call:403340:')
    )).toHaveLength(17);
    expect(test.events).toContain('call:47467a:4b69b0,6,1');
    expect(test.events.some(event=>event.startsWith('text:47e09b:'))).toBe(true);
  });
});
