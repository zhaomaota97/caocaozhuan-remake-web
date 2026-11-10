import {describe,expect,it} from 'vitest';
import itemAnimationFixture from
  '../../docs/reverse-engineering/native-item-animation.json';
import {
  nativePresentItemActionAnimation,
  nativePresentAttackEffect,
  nativePresentUnitActionAnimation,
  nativeRunItemUseController,
  nativePlaceLivingActor,
  nativeRefreshUnitActionText,
  nativeRefreshUnitActionTextById,
  nativePreviewActionTargets,
  nativeUpdateBattleActorPresentation
} from '../../src/native/functions/battleActionPresentation';
import {
  NATIVE_ITEM_OBTAINED_FORMAT,NATIVE_STRATEGY_NAME_FORMAT,
  type NativeFormattedMessageTail
} from '../../src/native/functions/nativeMessages';

function actor(unitId:number,slot:number,x:number,y:number):{bytes:Uint8Array}{
  const bytes=new Uint8Array(0x24);
  new DataView(bytes.buffer).setUint32(0,unitId,true);
  bytes[4]=slot;
  bytes[6]=x;
  bytes[7]=y;
  bytes[0x0c]=2;
  return {bytes};
}

describe('native battle action presentation',()=>{
  it('compares source and target facing, then applies the transition mode',async()=>{
    const records:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    records[0]=actor(10,0,2,3);
    records[1]=actor(20,1,3,3);
    records[1].bytes[0x0f]=1;
    const events:string[]=[];
    const layers:string[]=[];
    const host={
      battleRecords:records,
      call:(address:string,..._args:unknown[])=>{
        events.push(address);
        return 0;
      },
      actorBySlot:(_slot:number)=>undefined,
      actorRecord:(slot:number)=>records[slot]!,
      setActorDirection:(_slot:number,_direction:number)=>{},
      renderClassLayer:(
        _actor:{bytes:Uint8Array},offset:number,width:number,height:number
      )=>layers.push(`${offset}:${width}:${height}`),
      waitTicks:(ticks:number)=>{events.push(`wait:${ticks}`);}
    };

    await nativeUpdateBattleActorPresentation(10,20,2,1,1,1,host);

    expect(records[0].bytes[0x0f]).toBe(2);
    expect(records[0].bytes[0x0d]!&8).toBe(8);
    expect(events).toEqual([
      '45503f','403340','42c4e0','wait:8','47467a','43fcc9',
      '403340','42c4e0','wait:8'
    ]);
    expect(layers).toEqual(['9216:48:96','18432:48:48']);
  });

  it('leaves an unchanged source mode untouched',async()=>{
    const records:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    records[0]=actor(10,0,2,3);
    const events:string[]=[];
    const host={
      battleRecords:records,
      call:(address:string,..._args:unknown[])=>{
        events.push(address);
        return 0;
      },
      actorBySlot:(_slot:number)=>undefined,
      actorRecord:(slot:number)=>records[slot]!,
      setActorDirection:(_slot:number,_direction:number)=>{},
      renderClassLayer:()=>{},
      waitTicks:(ticks:number)=>{events.push(`wait:${ticks}`);}
    };

    await nativeUpdateBattleActorPresentation(10,0xffff,0,1,1,1,host);
    expect(events).toEqual([]);
    expect(records[0].bytes[0x0f]).toBe(0);
  });

  it('does not convert a missing target into the direction-only path',async()=>{
    const records:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    records[0]=actor(10,0,2,3);
    records[0].bytes[0x0f]=3;
    let calls=0;
    await nativeUpdateBattleActorPresentation(10,99,0xff,1,1,1,{
      battleRecords:records,
      call:()=>{calls++;return 0;},
      actorBySlot:()=>undefined,
      actorRecord:(slot:number)=>records[slot]!,
      setActorDirection:()=>{},
      renderClassLayer:()=>{},
      waitTicks:()=>{}
    });
    expect(records[0].bytes[0x0f]).toBe(3);
    expect(calls).toBe(0);
  });

  it('runs the short action-text branch at 0x45965D',async()=>{
    const records:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    records[0]=actor(10,0,4,7);
    const events:Array<[string,...Array<number|string>]>=[];
    const host={
      battleRecords:records,
      call:(address:string,...args:Array<number|{bytes:Uint8Array}>)=>{
        events.push([
          address,
          ...args.map(value=>typeof value==='number'?value:'record')
        ]);
        return 0;
      }
    };

    await nativeRefreshUnitActionText(0x0048ce3c,10,host);

    expect(events).toEqual([
      ['45503f',0x004b4250,4,7],
      ['42c557'],
      ['42d5f1',0x0048ce3c,10,0]
    ]);
  });

  it('clears and restores action flag six around the advanced text branch',async()=>{
    const records:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    records[0]=actor(10,0,4,7);
    records[0].bytes[0x0d]=0x46;
    const events:string[]=[];
    const host={
      battleRecords:records,
      call:(address:string,..._args:unknown[])=>{
        events.push(address);
        return 0;
      }
    };

    await nativeRefreshUnitActionText(0x0048ce58,10,host);

    expect(events).toEqual([
      '45503f','453b13','42c557','42d5f1','43fcc9'
    ]);
    expect(records[0].bytes[0x0d]).toBe(0x46);
  });

  it('stops before all presentation calls for an unknown unit',async()=>{
    const records:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    const events:string[]=[];
    const host={
      battleRecords:records,
      call:(address:string,..._args:unknown[])=>{
        events.push(address);
        return 0;
      }
    };

    await nativeRefreshUnitActionText(0x0048ce58,10,host);
    expect(events).toEqual([]);
  });

  it('formats and refreshes 0x44197B ids below 0x1A only',async()=>{
    const records:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    records[0]=actor(10,0,4,7);
    const calls:unknown[][]=[];
    const buffer=new Uint8Array(0x100);
    const host={
      battleRecords:records,
      actionTextBuffer:buffer,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return 0;
      }
    };
    await nativeRefreshUnitActionTextById(10,host);
    expect(calls[0]).toEqual(['40c00d',buffer,10]);
    expect(calls).toContainEqual(['42d5f1',buffer,10,0]);

    calls.length=0;
    await nativeRefreshUnitActionTextById(0x1a,host);
    expect(calls).toEqual([]);
  });

  it('places a living actor and restores its action state in native order',()=>{
    const records:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    records[0]=actor(10,0,2,3);
    records[0].bytes[9]=2;
    records[0].bytes[10]=3;
    records[0].bytes[0x0e]=2;
    records[0].bytes[0x0d]=0x81;
    const events:string[]=[];
    const host={
      battleRecords:records,
      width:20,
      height:20,
      occupancy:new Uint8Array(400).fill(0xff),
      terrain:new Uint8Array(400),
      movementTable:new Uint8Array(0x1b*0x3c),
      validateMove:()=>true,
      battlefieldWidth:()=>20,
      battlefieldHeight:()=>20,
      characterRecord:()=>({bytes:new Uint8Array(0x48)}),
      call:(address:string,..._args:unknown[])=>{
        events.push(address);
        return 0;
      },
      actorBySlot:(_slot:number)=>undefined,
      actorRecord:(slot:number)=>records[slot]!,
      setActorDirection:(_slot:number,_direction:number)=>{},
      renderClassLayer:()=>{},
      waitTicks:()=>{}
    };

    expect(nativePlaceLivingActor(10,5,6,2,host)).toBe(1);
    expect(records[0].bytes[9]).toBe(5);
    expect(records[0].bytes[10]).toBe(6);
    expect(records[0].bytes[0x0e]).toBe(2);
    expect(records[0].bytes[0x0d]).toBe(0x81);
    expect(records[0].bytes[0x0f]).toBe(2);
    expect(events).toEqual([
      '442669','43ad1c','442669','45b6d0','43fcc9'
    ]);
  });

  it('resolves an occupied destination through 0x43F040',()=>{
    const records:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    records[0]=actor(10,0,4,4);
    const occupancy=new Uint8Array(400).fill(0xff);
    occupancy[4*20+4]=0;
    const character={bytes:new Uint8Array(0x48)};
    character.bytes[0x2b]=12;
    const host={
      battleRecords:records,
      width:20,
      height:20,
      occupancy,
      terrain:new Uint8Array(400),
      movementTable:new Uint8Array(0x1b*0x3c),
      validateMove:()=>true,
      battlefieldWidth:()=>20,
      battlefieldHeight:()=>20,
      characterRecord:()=>character,
      call:(_address:string,..._args:unknown[])=>0,
      actorBySlot:(_slot:number)=>undefined,
      actorRecord:(slot:number)=>records[slot]!,
      setActorDirection:(_slot:number,_direction:number)=>{},
      renderClassLayer:()=>{},
      waitTicks:()=>{}
    };

    expect(nativePlaceLivingActor(10,4,4,0xffff,host)).toBe(1);
    expect(records[0].bytes[9]).toBe(4);
    expect(records[0].bytes[10]).toBe(3);
  });

  it('uses the status-class-three coordinate-only branch',()=>{
    const records:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    records[0]=actor(10,0,2,3);
    records[0].bytes[0x0c]=3;
    const events:string[]=[];
    const host={
      battleRecords:records,
      width:20,
      height:20,
      occupancy:new Uint8Array(400).fill(0xff),
      terrain:new Uint8Array(400),
      movementTable:new Uint8Array(0x1b*0x3c),
      validateMove:()=>true,
      battlefieldWidth:()=>20,
      battlefieldHeight:()=>20,
      characterRecord:()=>({bytes:new Uint8Array(0x48)}),
      call:(address:string,..._args:unknown[])=>{
        events.push(address);
        return 0;
      },
      actorBySlot:(_slot:number)=>undefined,
      actorRecord:(slot:number)=>records[slot]!,
      setActorDirection:(_slot:number,_direction:number)=>{},
      renderClassLayer:()=>{},
      waitTicks:()=>{}
    };

    expect(nativePlaceLivingActor(10,5,6,0xffff,host)).toBe(0xffffffff);
    expect(records[0].bytes[9]).toBe(5);
    expect(records[0].bytes[10]).toBe(6);
    expect(events).toEqual(['442b03']);
  });

  it('preserves the 0x4218D6 attack-effect presentation order',()=>{
    const actorTable:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    actorTable[2]=actor(10,2,2,3);
    actorTable[5]=actor(20,5,4,5);
    const action={bytes:new Uint8Array(0x2d0)};
    action.bytes[0]=0x43;
    action.bytes[1]=2;
    action.bytes[0x0d]=5;
    const view={bytes:new Uint8Array(0x20)};
    const calls:Array<[string,...unknown[]]>=[];
    let timeReads=0;
    const host={
      actorTable,
      view,
      messageText:(pointer:number)=>{
        expect(pointer).toBe(0x004af4c0+0x43*0x46);
        return new TextEncoder().encode('strategy');
      },
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='43fc48')return 12;
        if(address==='45f710')return Number(args[0]??0)>>>0;
        if(address==='47eb97')return timeReads++===0?100:105;
        return address==='47fa40'?0x2000:0;
      }
    };

    nativePresentAttackEffect(action,host);

    expect(action.bytes[0x2cb]).toBe(4);
    expect(action.bytes[0x2cc]).toBe(5);
    expect(calls.slice(0,7).map(([address])=>address)).toEqual([
      '4032b0','41fb35','47fa40','43fc48','41fc89','4192c5','403340'
    ]);
    expect(calls.some(([address,arg1,arg2])=>
      address==='45503f'&&arg1===0x004b4250&&arg2===4
    )).toBe(true);
    expect(calls.some(([address,...args])=>
      address==='47fa40'&&args[1]===0x5000
    )).toBe(true);
    expect(calls.some(([address])=>address==='435829')).toBe(false);
    expect(calls.some(([address])=>address==='406670')).toBe(true);
    expect(calls.some(([address,...args])=>
      address==='403340'&&args[1]===15
    )).toBe(true);
    const message=calls.find(([address])=>address==='42f699');
    const tail=message?.[1] as NativeFormattedMessageTail;
    expect(tail.format).toEqual(NATIVE_STRATEGY_NAME_FORMAT);
    expect(new TextDecoder().decode(tail.args[0] as Uint8Array))
      .toBe('strategy');
    expect(message?.at(-1)).toBe(2);
    expect(calls.at(-1)?.[0]).toBe('4032d0');
  });

  it('preserves the 0x41C762 sixteen-frame item animation chain',()=>{
    const actorTable:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    actorTable[2]=actor(10,2,2,3);
    actorTable[5]=actor(20,5,4,5);
    const action={bytes:new Uint8Array(0x20)};
    action.bytes[0]=7;
    action.bytes[2]=3;
    new DataView(action.bytes.buffer).setUint32(4,2,true);
    new DataView(action.bytes.buffer).setUint32(8,5,true);
    const calls:Array<[string,...unknown[]]>=[];
    const host={
      actorTable,
      view:{bytes:new Uint8Array(0x20)},
      scratchRecord:()=>({bytes:new Uint8Array(0x20)}),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='47fa40')return Number(args[1]??0)>>>0;
        if(address==='43fc48')return 12;
        if(address==='401e3c')return 1;
        return 0;
      }
    };

    nativePresentItemActionAnimation(action,0x22,host);

    expect(new DataView(action.bytes.buffer).getUint32(0x1c,true)).toBe(1);
    const nativeSinks=itemAnimationFixture.capture.calls.sinks;
    const nativePrepare=nativeSinks.filter(row=>row.kind==='prepare').length;
    const nativeDraw=nativeSinks.filter(row=>row.kind==='draw').length;
    const nativeBlend=nativeSinks.filter(row=>row.kind==='blend').length;
    expect(calls.filter(([address])=>address==='42fd5a'))
      .toHaveLength(nativeBlend);
    expect(calls.filter(([address])=>address==='47e251'))
      .toHaveLength(nativeBlend);
    expect(calls.filter(([address])=>address==='45137c'))
      .toHaveLength(nativePrepare);
    expect(calls.filter(([address])=>address==='451913'))
      .toHaveLength(nativeDraw);
    expect(calls.filter(([address])=>address==='4036f9'))
      .toHaveLength(nativePrepare);
    expect(calls.filter(([address])=>address==='41e5db')).toHaveLength(19);
    expect(calls.filter(([address])=>address==='41e5f6')).toHaveLength(19);
    expect(calls.filter(([address])=>address==='47fcfd')).toHaveLength(2);
    expect(calls.filter(([address])=>address==='41fb35')).toHaveLength(2);
    expect(calls.filter(([address])=>address==='47467a'))
      .toHaveLength(itemAnimationFixture.capture.calls.sounds.length);
    expect(calls.filter(([address,...args])=>
      address==='403340'&&args[1]!==undefined
    )).toHaveLength(itemAnimationFixture.capture.calls.waits.length);
    const tracked=new Set([
      '41e5db','4036f9','45137c','451913','41e5f6','403340','42c4e0',
      '47467a','43fcc9','47e251','42fd5a'
    ]);
    expect(calls.map(([address])=>address).filter(address=>tracked.has(address)))
      .toEqual([
        '41e5db','4036f9','45137c','451913','41e5f6',
        '403340','42c4e0','47467a',
        '41e5db','4036f9','45137c','451913','41e5f6',
        '403340','42c4e0',
        '41e5db','4036f9','45137c','41e5f6',
        ...Array.from({length:16},()=>[
          '41e5db','43fcc9','47e251','42fd5a','451913','41e5f6',
          '403340','42c4e0'
        ]).flat()
      ]);
    const itemDraws=calls.filter(([address])=>address==='451913');
    expect(Number(itemDraws[0]![2])-Number(itemDraws[1]![2])).toBe(16);
    expect(calls.filter(([address])=>address==='4014f8')).toHaveLength(1);
    expect(calls.some(([address,...args])=>
      address==='403340'&&args[1]===5
    )).toBe(true);
    const firstDelay=calls.findIndex(([address,...args])=>
      address==='403340'&&args[1]===5
    );
    const itemSound=calls.findIndex(([address,...args])=>
      address==='47467a'&&args[0]===0x004b69b0&&args[1]===0x29
    );
    const secondActionDraw=calls.findIndex(([address,...args])=>
      address==='45137c'&&args[5]===0
    );
    expect(firstDelay).toBeGreaterThan(0);
    expect(itemSound).toBeGreaterThan(firstDelay);
    expect(secondActionDraw).toBeGreaterThan(itemSound);
    expect(calls.some(([address,...args])=>
      address==='403340'&&args[1]===10
    )).toBe(true);
    expect(calls.some(([address,...args])=>
      address==='4014f8'&&args[1]==='MEFF.E5'
    )).toBe(true);
    expect(calls.filter(([address])=>address==='401e5c')).toHaveLength(1);
    expect(calls.at(-1)?.[0]).toBe('4032d0');
  });

  it('maps every 0x45778F action byte to its native frame loop',()=>{
    const actorTable:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    actorTable[2]=actor(10,2,2,3);
    actorTable[2].bytes[6]=2;
    actorTable[2].bytes[7]=3;
    actorTable[2].bytes[0x0f]=0;

    const drawCounts=new Map<number,number>([
      [1,1],[2,1],[3,1],[4,1],[5,1],
      [6,4],[7,8],[8,16],[9,6],[11,10],[12,5]
    ]);
    for(let action=0;action<=12;action++){
      const calls:Array<[string,...unknown[]]>=[];
      let allocation=0x1000;
      const host={
        actorTable,
        scratchRecord:()=>({bytes:new Uint8Array(0x18)}),
        call:(address:string,...args:unknown[])=>{
          calls.push([address,...args]);
          if(address==='451a93'||address==='451aa4')return 0;
          if(address==='43fc48')return 12;
          if(address==='47fa40')return allocation++;
          if(address==='47fa9e')return Math.max(0,Number(args[0])-1);
          return 0;
        }
      };
      nativePresentUnitActionAnimation(10,action,1,1,host);
      if(action===0){
        expect(calls.filter(([address])=>address==='45218f')).toHaveLength(1);
      }else if(action===10){
        expect(calls.filter(([address])=>address==='43eb1f')).toHaveLength(2);
      }else if(drawCounts.has(action)){
        expect(calls.filter(([address])=>address==='45137c'))
          .toHaveLength(drawCounts.get(action)!);
      }
      expect(calls[0]?.[0]).toBe('45f710');
      expect(calls.at(-1)?.[0]).toBe('4032d0');
    }
  });

  it('keeps 48x48 action frames on the native battlefield top',()=>{
    const actorTable:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    actorTable[2]=actor(10,2,2,3);
    actorTable[2].bytes[6]=2;
    actorTable[2].bytes[7]=3;
    actorTable[2].bytes[0x0f]=0;
    for(const action of [1,2,3,4,8,9,11,12]){
      const calls:Array<[string,...unknown[]]>=[];let allocation=0x1000;
      const host={
        actorTable,
        scratchRecord:()=>({bytes:new Uint8Array(0x18)}),
        call:(address:string,...args:unknown[])=>{
          calls.push([address,...args]);
          if(address==='451a93'||address==='451aa4')return 0;
          if(address==='43fc48')return 12;
          if(address==='47fa40')return allocation++;
          if(address==='47fa9e')return Math.max(0,Number(args[0])-1);
          return 0;
        }
      };
      nativePresentUnitActionAnimation(10,action,0,0,host);
      const frames=calls.filter(([address])=>address==='45137c');
      expect(frames.length).toBeGreaterThan(0);
      expect(frames.every(([, , y])=>y===0x90+0x38)).toBe(true);
    }
  });

  it('refreshes the native 3x3 cells around action 10 at the right edge',()=>{
    const actorTable:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    actorTable[6]=actor(101,6,19,6);
    const calls:Array<[string,...unknown[]]>=[];let allocation=0x1000;
    const host={
      actorTable,
      scratchRecord:()=>({bytes:new Uint8Array(0x18)}),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='451a93'||address==='451aa4')return 0;
        if(address==='43fc48')return 101;
        if(address==='47fa40')return allocation++;
        if(address==='47fa9e'){
          return Math.max(0,Number(args[0])-Number(args[1]));
        }
        return 0;
      }
    };
    nativePresentUnitActionAnimation(101,10,1,1,host);
    expect(calls.filter(([address])=>address==='45218f'))
      .toEqual([['45218f',0x004b4250,18,5,3,3]]);
    expect(calls.filter(([address])=>address==='43eb1f')
      .map(([, , y])=>y)).toEqual([0x120+0x38,0x120+0x38]);
    expect(calls.filter(([address])=>address==='45137c')
      .map(([, , y])=>y)).toEqual([0x120+0x34]);
  });

  it('uses byte offsets after the native action-6 pointer arithmetic',()=>{
    const actorTable:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    actorTable[2]=actor(10,2,2,3);
    actorTable[2].bytes[0x0f]=0;
    const calls:Array<[string,...unknown[]]>=[]; 
    const host={
      actorTable,
      scratchRecord:()=>({bytes:new Uint8Array(0x18)}),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='451a93'||address==='451aa4')return 0;
        if(address==='43fc48')return 12;
        if(address==='47fa40')return Number(args[1]??0)>>>0;
        if(address==='47fa9e')return 0;
        return 0;
      }
    };
    nativePresentUnitActionAnimation(10,6,0,0,host);
    expect(calls.filter(([address])=>address==='45137c')
      .map(([, , , , , , surface])=>Number(surface)))
      .toEqual([0,0x1000,0x2000,0x3000]);
  });

  it('preserves the 0x45991B item-use targeted and direct branches',()=>{
    const actorTable:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    actorTable[2]=actor(10,2,2,3);
    new DataView(actorTable[2].bytes.buffer).setUint32(0x10,100,true);
    const calls:unknown[][]=[];
    let allocation=0x7000;
    const host={
      owner:{},
      actorTable,
      view:{bytes:new Uint8Array(0x20)},
      scratchRecord:()=>({bytes:new Uint8Array(0x18)}),
      actorSlot:()=>2,
      messageText:()=>new TextEncoder().encode('item'),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='47fa40')return allocation++;
        if(address==='451a93'||address==='451aa4')return 0;
        if(address==='40c6ea')return 3;
        return 0;
      }
    };
    nativeRunItemUseController(7,10,1,10,1,host);
    expect(calls.filter(([address])=>address==='451913')).toHaveLength(16);
    expect(calls.filter(([address])=>address==='47e251')).toHaveLength(1);
    expect(calls.some(([address,...args])=>
      address==='47467a'&&args[1]===0x0e
    )).toBe(true);
    expect(calls.some(([address])=>address==='40beb8')).toBe(true);
    expect(calls.some(([address])=>address==='40da45')).toBe(true);
    const itemMessage=calls.find(([address])=>address==='42f699');
    const itemTail=itemMessage?.[1] as NativeFormattedMessageTail;
    expect(itemTail.format).toEqual(NATIVE_ITEM_OBTAINED_FORMAT);
    expect(new TextDecoder().decode(itemTail.args[0] as Uint8Array))
      .toBe('item');
    expect(itemMessage?.at(-1)).toBe(2);
    expect(calls.at(-1)?.[0]).toBe('4032d0');

    calls.length=0;
    const directHost={
      ...host,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='40c76e')return 1;
        if(address==='40c6ea')return 0;
        return 0;
      }
    };
    nativeRunItemUseController(9,10,0,0,0,directHost);
    expect(calls.find(([address])=>address==='40d79c'))
      .toEqual(['40d79c',0x004b0770,9,9,0xff]);
  });

  it('preserves the 0x441488 two-pass action target preview',async()=>{
    const actorTable:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    const actor={bytes:new Uint8Array(0x24)};
    actor.bytes[4]=1;
    actor.bytes[6]=4;
    actor.bytes[7]=5;
    actor.bytes[0x0d]=4;
    const calls:unknown[][]=[];
    let gates=0;
    const host={
      actorTable,
      attackRange:()=>5,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='42c56b')return gates++===0?0:1;
        return 0;
      }
    };
    await nativePreviewActionTargets(actor,1,3,0,host);
    expect(calls.filter(([address])=>address==='4539dc')).toHaveLength(2);
    expect(calls.filter(([address])=>address==='454f10')).toHaveLength(1);
    expect(calls.filter(([address])=>address==='453a40')).toHaveLength(1);
    expect(calls.filter(([address])=>address==='4404bd')).toHaveLength(1);
    expect(calls.filter(([address])=>address==='42c646')).toHaveLength(1);
    expect(calls.at(-1)?.[0]).toBe('453b13');
  });

  it('runs mode zero through both passes for a non-first source actor',async()=>{
    const actorTable:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    const actor={bytes:new Uint8Array(0x24)};
    actor.bytes[4]=3;
    actor.bytes[5]=0;
    actor.bytes[6]=8;
    actor.bytes[7]=4;
    actor.bytes[0x0e]=7;
    const calls:unknown[][]=[];
    let gates=0;
    const host={
      actorTable,
      attackRange:()=>5,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='42c56b')return gates++===0?0:1;
        return 0;
      }
    };
    await nativePreviewActionTargets(actor,0,0xff,0xff,host);
    expect(calls.filter(([address])=>address==='44049e')).toHaveLength(1);
    expect(calls.filter(([address])=>address==='4350f0')).toHaveLength(2);
    expect(calls.filter(([address])=>address==='4539dc')).toHaveLength(2);
    expect(calls.filter(([address])=>address==='42c646')).toHaveLength(1);
    expect(calls.at(-1)).toEqual(['453b13',0x004b4250]);
  });

  it('commits the captured non-first target on the mode-one second pass',async()=>{
    const actorTable:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    const actor={bytes:new Uint8Array(0x24)};
    actor.bytes[4]=3;
    actor.bytes[6]=8;
    actor.bytes[7]=4;
    actorTable[35]!.bytes[4]=35;
    actorTable[35]!.bytes[6]=7;
    actorTable[35]!.bytes[7]=22;
    const calls:unknown[][]=[];
    let gates=0;
    const host={
      actorTable,
      attackRange:()=>5,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='42c56b')return gates++===0?0:1;
        return 0;
      }
    };
    await nativePreviewActionTargets(actor,1,35,0,host);
    expect(calls.filter(([address])=>address==='4539dc')).toHaveLength(2);
    expect(calls.filter(([address])=>address==='454f10')).toEqual([
      ['454f10',0x004b4250,35,0]
    ]);
    expect(calls.filter(([address])=>address==='453a40')).toEqual([
      ['453a40',0x004b4250,35]
    ]);
    expect(calls.filter(([address])=>address==='4404bd')).toHaveLength(1);
    expect(calls.at(-1)).toEqual(['453b13',0x004b4250]);
  });
});
