import {describe,expect,it} from 'vitest';
import {
  nativeDispatchDuelAction448394,
  nativeDispatchDuelAction44847b
} from '../../src/native/functions/duelActionPresentation';

function side(mode=3){
  const bytes=new Uint8Array(0x40);
  bytes[0x0d]=1;
  bytes[0x0e]=mode;
  return{
    bytes,
    actor:{bytes:new Uint8Array(0x40)}
  };
}

function duelSurfaceHost(events:string[]){
  const source=new Uint8Array(0x5000);
  const frames=new Uint8Array(0x7000);
  const target=new Uint8Array(0x10000);
  return{
    beginResource:()=>events.push('call:4032b0:'),
    endResource:()=>events.push('call:4032d0:'),
    openResource:(name:string)=>events.push(`call:41fb35:${name}`),
    readResource:(index:number,output:unknown)=>events.push(
      `call:41fc89:${index},${String(output)}`
    ),
    closeResource:()=>events.push('call:4192c5:'),
    buffer:(address:string,offset:number)=>{
      if(address!=='4ae4c8')return undefined;
      if(offset===0)return target;
      if(offset===0x3f800)return source;
      if(offset>=0x43800)return frames.subarray(offset-0x43800);
      return undefined;
    },
    terrainTables:{
      palette:new Uint8Array(768),
      colorIndices:new Uint8Array(4096)
    }
  };
}

describe('native duel action presentation',()=>{
  it('prepares the attack atlas before running a six-frame thrust',()=>{
    const attacker=side();
    const defender=side();
    const events:string[]=[];
    let waits=0;
    nativeDispatchDuelAction448394(
      attacker,attacker,defender,0,0,0,{
        screenY:0x80,
        ...duelSurfaceHost(events),
        call:(address,...args)=>{
          events.push(`call:${address}:${args.map(String).join(',')}`);
          if(address==='4400a2')return 0;
          return 0;
        },
        waitTicks:ticks=>waits+=ticks
      }
    );
    expect(events[0]).toMatch(/^call:43fc48:/);
    expect(events).toContain('call:41fb35:UNIT_ATK.E5');
    expect(events).toContain('call:41fb35:UNIT_SPC.E5');
    expect(waits).toBe(9);
  });

  it('switches the second thrust variant and side ordering',()=>{
    const first=side(1);
    const second=side(1);
    const events:string[]=[];
    nativeDispatchDuelAction448394(
      first,first,second,1,1,0,{
        screenY:0x80,
        ...duelSurfaceHost(events),
        call:(address,...args)=>{
          events.push(`call:${address}:${args.map(String).join(',')}`);
          return address==='4400a2'?1:0;
        },
        waitTicks:()=>{}
      }
    );
    expect(events).toContain('call:41fb35:UNIT_SPC.E5');
    expect(events).toContain('call:47467a:4b69b0,31,1');
  });

  it('does not dispatch an unsupported action after preparation',()=>{
    const attacker=side();
    const defender=side();
    const events:string[]=[];
    nativeDispatchDuelAction448394(
      attacker,attacker,defender,0,9,0,{
        screenY:0x80,
        ...duelSurfaceHost(events),
        call:(address,...args)=>{
          events.push(`call:${address}:${args.map(String).join(',')}`);
          return 0;
        },
        waitTicks:()=>{}
      }
    );
    expect(events.some(event=>event.startsWith('call:41e5db'))).toBe(false);
    expect(events.at(-1)).toBe('call:4032d0:');
  });

  it('runs the three secondary duel actions with native frame counts',()=>{
    for(const action of [0,1,2]){
      const attacker=side(action===1?1:3);
      const defender=side(action===1?1:3);
      const events:string[]=[];
      let waits=0;
      nativeDispatchDuelAction44847b(
        attacker,attacker,defender,0,action,0,{
          screenY:0x80,
          ...duelSurfaceHost(events),
          call:(address,...args)=>{
            events.push(`call:${address}:${args.map(String).join(',')}`);
            return 0;
          },
          waitTicks:ticks=>waits+=ticks
        }
      );
      expect(events).toContain('call:41e5f6:');
      expect(waits).toBe(action===2?28:action===0?9:8);
    }
  });

  it('skips attack-atlas preparation for the collision action',()=>{
    const attacker=side();
    const defender=side();
    const events:string[]=[];
    nativeDispatchDuelAction44847b(
      attacker,attacker,defender,0,2,0,{
        screenY:0x80,
        ...duelSurfaceHost(events),
        call:(address,...args)=>{
          events.push(`call:${address}:${args.map(String).join(',')}`);
          return 0;
        },
        waitTicks:()=>{}
      }
    );
    expect(events.some(event=>
      event.startsWith('call:43fc48')
    )).toBe(false);
  });
});
