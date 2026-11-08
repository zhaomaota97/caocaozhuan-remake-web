import {expect,it} from 'vitest';
import {
  nativeDestroyActorTable43e4be,nativeDestroyArrayRecords,
  nativeDestroyCharacterTable42b0f0,nativeDestroyClassGrowthTable42b1f5,
  nativeDestroyDescriptorTable42b2a1,nativeDestroyEffectTable42b19f,
  nativeDestroyEquipmentTable42b24b,nativeDestroyItemTable42b149,
  nativeDestroyTable4267be,nativeDestroyTable426856
  ,nativeClearResourceDword42b47f,nativeCloseResource42b422,
  nativeFreeHeapAllocation481020,
  nativeCloseResource42b461,nativeCloseResource42b4a0,
  nativeInitializeResource42b401,nativeInitializeResource42b440,
  nativeInitializeArrayRecords,nativeInitializeTable42678f,
  nativeInitializeTable464994,nativeInitializeTable46a693,
  nativeInitializeTable426824,nativeInitializeCharacterTable42b0be,
  nativeInitializeItemTable42b11a,nativeInitializeEffectTable42b170,
  nativeInitializeClassGrowthTable42b1c6,
  nativeInitializeEquipmentTable42b21c,
  nativeInitializeDescriptorTable42b272,nativeInitializeActorTable43e48f,
  nativeInitializeCharacterElement,nativeRebuildActorTable43e480,
  nativeWrapper42b070,nativeWrapper42b0af,nativeWrapper42b10b,
  nativeWrapper42b161,nativeWrapper42b1b7,nativeWrapper42b20d,
  nativeWrapper42b263,nativeWrapper42b2b9,nativeWrapper42b3f2,
  nativeWrapper42b431,nativeWrapper42b470,nativeTableWrapper426780,
  nativeTableWrapper4267d6,nativeTableWrapper426815
} from '../../src/native/functions/arrayLifecycle';

function host(){
  const calls:string[]=[];
  return{
    calls,
    host:{
      destroyRecord:(address:number,callback:number)=>
        calls.push(`${address.toString(16)}:${callback.toString(16)}`),
      finishDestruction:()=>calls.push('finish')
    }
  };
}

it('preserves the 0x4814E0 reverse destruction order',()=>{
  const fixture=host();
  nativeDestroyArrayRecords(0x1000,4,3,0x2000,fixture.host);
  expect(fixture.calls).toEqual([
    '1008:2000','1004:2000','1000:2000','finish'
  ]);
});

it('preserves the 0x481440 forward construction order',()=>{
  const calls:string[]=[];
  nativeInitializeArrayRecords(0x1000,4,3,0x2000,{
    initializeRecord:(address,callback)=>
      calls.push(`${address.toString(16)}:${callback.toString(16)}`),
    finishConstruction:()=>calls.push('finish')
  });
  expect(calls).toEqual([
    '1000:2000','1004:2000','1008:2000','finish'
  ]);
});

it('forwards nonnull 0x481020 heap releases and skips null',()=>{
  const released:unknown[]=[];
  nativeFreeHeapAllocation481020(0,{free:pointer=>released.push(pointer)});
  nativeFreeHeapAllocation481020(0x1234,{
    free:pointer=>released.push(pointer)
  });
  expect(released).toEqual([0x1234]);
});

it('initializes the 0x42B4B0 character element fields',()=>{
  const record={bytes:new Uint8Array(9).fill(0xff)};
  nativeInitializeCharacterElement(record);
  expect([...record.bytes.slice(0,3)]).toEqual([0xff,0xff,0xff]);
  expect(record.bytes[8]).toBe(0);
});

it('uses all fixed construction table parameters',()=>{
  const cases:Array<[(host:any)=>void,number,string]>=[
    [nativeInitializeTable42678f,8,'42a970'],
    [nativeInitializeTable464994,4,'40acbc'],
    [nativeInitializeTable46a693,2,'40acbc'],
    [nativeInitializeTable426824,0x81,'42aaf0'],
    [nativeInitializeCharacterTable42b0be,0x200,'42b4b0'],
    [nativeInitializeItemTable42b11a,0x68,'42b4f0'],
    [nativeInitializeEffectTable42b170,0x44,'42b4f0'],
    [nativeInitializeClassGrowthTable42b1c6,0x35,'45f710'],
    [nativeInitializeEquipmentTable42b21c,0x1b,'45f710'],
    [nativeInitializeDescriptorTable42b272,0x3a,'45f710'],
    [nativeInitializeActorTable43e48f,0x73,'4430b0']
  ];
  for(const [run,count,callback] of cases){
    const calls:string[]=[];
    run({
      initializeRecord:(address:number,actual:number)=>
        calls.push(`${address.toString(16)}:${actual.toString(16)}`),
      finishConstruction:()=>calls.push('finish')
    });
    expect(calls).toHaveLength(count+1);
    expect(calls[0]).toMatch(new RegExp(`:${callback}$`));
    expect(calls.at(-1)).toBe('finish');
  }
});

it('preserves the 0x43E480 construct then cleanup order',()=>{
  const calls:string[]=[];
  nativeRebuildActorTable43e480({
    initializeRecord:(address,callback)=>
      calls.push(`${address.toString(16)}:${callback.toString(16)}`),
    finishConstruction:()=>calls.push('finish')
  },address=>{calls.push(`invoke:${address}`);return 0;});
  expect(calls[0]).toBe('4b2c50:4430b0');
  expect(calls.at(-3)).toBe('4b3c58:4430b0');
  expect(calls.slice(-2)).toEqual(['finish','invoke:43e4ac']);
});

it('uses the captured table bases, strides, counts and callbacks',()=>{
  const cases:Array<[(host:any)=>void,number,string]>=[
    [nativeDestroyCharacterTable42b0f0,0x200,'42b4d0'],
    [nativeDestroyItemTable42b149,0x68,'42b510'],
    [nativeDestroyEffectTable42b19f,0x44,'42b510'],
    [nativeDestroyClassGrowthTable42b1f5,0x35,'42b510'],
    [nativeDestroyEquipmentTable42b24b,0x1b,'42b510'],
    [nativeDestroyDescriptorTable42b2a1,0x3a,'42b510'],
    [nativeDestroyActorTable43e4be,0x73,'42b510'],
    [nativeDestroyTable4267be,8,'42b510'],
    [nativeDestroyTable426856,0x81,'42b510']
  ];
  for(const [run,count,callback] of cases){
    const fixture=host();
    run(fixture.host);
    expect(fixture.calls).toHaveLength(count+1);
    expect(fixture.calls[0]).toMatch(new RegExp(`:${callback}$`));
    expect(fixture.calls.at(-1)).toBe('finish');
  }
});

it('preserves the shared resource record initialization and close wrappers',()=>{
  const records=new Map<number,{handle:number;bytes:Uint8Array}>([
    [0x004ac538,{handle:0x11,bytes:new Uint8Array(4)}],
    [0x004ac640,{handle:0x22,bytes:new Uint8Array(4)}],
    [0x004ae4bc,{handle:0x33,bytes:Uint8Array.of(1,2,3,4)}]
  ]);
  const closed:number[]=[];
  const host={
    resourceRecord:(address:number)=>records.get(address)!,
    closeHandle:(handle:number)=>{closed.push(handle);return true;}
  };
  nativeInitializeResource42b401(host);
  expect(records.get(0x004ac538)!.handle).toBe(0);
  records.get(0x004ac538)!.handle=0x11;
  nativeCloseResource42b422(host);
  nativeInitializeResource42b440(host);
  expect(records.get(0x004ac640)!.handle).toBe(0);
  records.get(0x004ac640)!.handle=0x22;
  nativeCloseResource42b461(host);
  nativeClearResourceDword42b47f(host);
  expect([...records.get(0x004ae4bc)!.bytes]).toEqual([0,0,0,0]);
  nativeCloseResource42b4a0(host);
  expect(closed).toEqual([0x11,0x22,0x33]);
});

it('preserves the 0x42B construction-plus-thunk wrapper order',()=>{
  const cases:Array<[((host:any)=>void),string]>=[
    [nativeWrapper42b0af,'42b0f0'],
    [nativeWrapper42b10b,'42b149'],
    [nativeWrapper42b161,'42b19f'],
    [nativeWrapper42b1b7,'42b1f5'],
    [nativeWrapper42b20d,'42b24b'],
    [nativeWrapper42b263,'42b2a1']
  ];
  for(const [run,target] of cases){
    const events:string[]=[];
    run({
      initializeRecord:()=>events.push('initialize'),
      finishConstruction:()=>events.push('finish'),
      call:(address:string)=>events.push(`call:${address}`),
      appendCallback:(callback:number)=>events.push(
        `callback:${callback.toString(16)}`
      )
    });
    expect(events[0]).toBe('initialize');
    expect(events).toContain('finish');
    expect(events.at(-1)).toBe(`callback:${target}`);
  }
});

it('preserves the no-op 0x42B070/2B9 wrapper ordering',()=>{
  const events:string[]=[];
  const host={
    call:(address:string)=>events.push(address),
    appendCallback:(callback:number)=>{
      events.push(callback.toString(16));return true;
    }
  };
  nativeWrapper42b070(host);
  nativeWrapper42b2b9(host);
  expect(events).toEqual(['42b0a0','42b2e9']);
});

it('preserves the 0x42B3F2/431/470 resource wrappers',()=>{
  const records=new Map<number,{handle:number;bytes:Uint8Array}>([
    [0x004ac538,{handle:2,bytes:new Uint8Array(4)}],
    [0x004ac640,{handle:3,bytes:new Uint8Array(4)}],
    [0x004ae4bc,{handle:4,bytes:Uint8Array.of(1,2,3,4)}]
  ]);
  const events:string[]=[];
  const host={
    resourceRecord:(address:number)=>records.get(address)!,
    closeHandle:()=>{events.push('close');return true;},
    call:()=>0,
    appendCallback:(callback:number)=>{
      events.push(`callback:${callback.toString(16)}`);return true;
    }
  };
  nativeWrapper42b3f2(host);
  nativeWrapper42b431(host);
  nativeWrapper42b470(host);
  expect(events).toEqual([
    'callback:42b422','callback:42b461','callback:42b4a0'
  ]);
  expect([...records.get(0x004ae4bc)!.bytes]).toEqual([0,0,0,0]);
});

it('preserves the 0x426780/7D6/815 table wrapper order',()=>{
  const constructionEvents:string[]=[];
  nativeTableWrapper426780({
    initializeRecord:()=>constructionEvents.push('initialize'),
    finishConstruction:()=>constructionEvents.push('finish'),
    call:()=>0,
    appendCallback:(callback:number)=>{
      constructionEvents.push(`callback:${callback.toString(16)}`);
      return true;
    }
  });
  expect(constructionEvents[0]).toBe('initialize');
  expect(constructionEvents.at(-1)).toBe('callback:4267be');
  const thunkEvents:string[]=[];
  nativeTableWrapper4267d6({
    call:(address:string)=>thunkEvents.push(address),
    appendCallback:(callback:number)=>{
      thunkEvents.push(callback.toString(16));return true;
    }
  });
  expect(thunkEvents).toEqual(['42aa80','426806']);
  constructionEvents.length=0;
  nativeTableWrapper426815({
    initializeRecord:()=>constructionEvents.push('initialize'),
    finishConstruction:()=>constructionEvents.push('finish'),
    call:()=>0,
    appendCallback:(callback:number)=>{
      constructionEvents.push(`callback:${callback.toString(16)}`);
      return true;
    }
  });
  expect(constructionEvents.at(-1)).toBe('callback:426856');
});
