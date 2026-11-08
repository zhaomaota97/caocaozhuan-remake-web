import {describe,expect,it} from 'vitest';
import {
  nativeActivateUnitTab41973c
} from '../../src/native/functions/unitTabSelection';

function record(size:number){
  return {bytes:new Uint8Array(size)};
}

function setup(){
  const state={
    bytes:new Uint8Array(0x20),
    selection:{value:0},
    renderer:record(0x20),
    configRecord:record(0x20),
    commonRecord:record(0x20),
    rowFlags:[1,1,1,0] as [number,number,number,number],
    runtimeFlag:0
  };
  new DataView(state.commonRecord.bytes.buffer).setUint16(2,0x35,true);
  return state;
}

function host(events:string[]){
  const roster=record(0x40);
  new DataView(roster.bytes.buffer).setUint16(0x28,0x8000,true);
  new DataView(roster.bytes.buffer).setUint32(0x30,7,true);
  const row=record(0x40);
  new DataView(row.bytes.buffer).setUint32(4,0x12345678,true);
  new DataView(row.bytes.buffer).setUint16(0,0x4567,true);
  return {
    characterRecord:()=>roster,
    record:()=>row,
    lookupUnitName:(index:number)=>{
      events.push(`name:${index}`);
      return 0x1000;
    },
    setTabText:(role:string,text:string,value?:number)=>{
      events.push(`text:${role}:${text}:${String(value)}`);
    },
    openTab:(index:number)=>events.push(`tab:${index}`),
    partySelection:()=>0,
    hidePartyWindow:()=>events.push('hide'),
    resetCommonMode:()=>events.push('reset-common'),
    setEventFlag:()=>events.push('event-flag'),
    setRuntimeFlag:(value:number)=>events.push(`cursor:${value}`),
    call:(address:string,...args:unknown[])=>
      events.push(`${address}:${args.join(',')}`)
  } as never;
}

describe('native unit tab selection',()=>{
  it('rejects the wrong notification id and high word',()=>{
    const state=setup();
    const events:string[]=[];
    const tabHost=host(events);
    nativeActivateUnitTab41973c(state,0,0x56c,tabHost);
    nativeActivateUnitTab41973c(state,0,0x100056b,tabHost);
    expect(events).toEqual([]);
  });

  it('runs the three row-tab messages and opens their dialogs',()=>{
    const state=setup();
    state.configRecord.bytes[7]=4;
    const events:string[]=[];
    const tabHost=host(events);
    for(const tab of [0,1,2]){
      nativeActivateUnitTab41973c(state,tab,0x56b,tabHost);
    }
    expect(events.filter(event=>event.startsWith('name:'))).toHaveLength(3);
    expect(events).toContain(
      'text:message:%s\uff0c\u5356\u6389\u7269\u8d44\uff01:4096'
    );
    expect(events).toContain(
      'text:message:%s\uff0c\u4e70\u8fdb\u7269\u8d44\uff01:4096'
    );
    expect(events).toContain(
      'text:message:%s\uff0c\u6253\u5f00\u4ed3\u5e93\uff01:4096'
    );
    expect(events).toContain('text:value:\u662f\uff01:305419896');
    expect(events).toContain('text:value:\u662f\uff01:17767');
    expect(events).toContain('tab:0');
    expect(events).toContain('tab:1');
    expect(events).toContain('tab:2');
    expect(state.rowFlags.slice(0,3)).toEqual([0,0,0]);
  });

  it('commits tab three only when party selection succeeds',()=>{
    const state=setup();
    const events:string[]=[];
    const base=host(events) as {
      partySelection:()=>number;
      hidePartyWindow:()=>void;
      resetCommonMode:()=>void;
      setEventFlag:()=>void;
      setRuntimeFlag:(value:number)=>void;
    };
    nativeActivateUnitTab41973c(state,3,0x56b,base as never);
    expect(state.runtimeFlag).toBe(0);
    expect(events).toContain('4759bc:53');
    base.partySelection=()=>1;
    events.length=0;
    nativeActivateUnitTab41973c(state,3,0x56b,base as never);
    expect(state.runtimeFlag).toBe(1);
    const hide=events.indexOf('hide');
    expect(events.slice(hide,hide+3)).toEqual([
      'hide','reset-common','event-flag'
    ]);
  });
});
