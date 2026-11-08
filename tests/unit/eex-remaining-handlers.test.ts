import {describe,expect,it} from 'vitest';
import {
  nativeEexFlagPredicateHandler,nativeEexItemSlotHandler,
  nativeEexMapSceneHandler,nativeEexPartySetupHandler,nativeEexSceneSwitchHandler,
  nativeEexPreapply69Handler,nativeEexPreapply70Handler,
  nativeEexPreapply71Handler,nativeEexPreapply72Handler
} from '../../src/native/script/eexRemainingHandlers';
import {nativeEexMapObjectHandler} from '../../src/native/script/eexAdvancedHandlers';
import {runEexProgram} from '../../src/native/script/runner';
import {nullEexHost} from '../helpers/nullEexHost';

describe('remaining native EEX handlers',()=>{
  it('evaluates required and forbidden flags',()=>{
    const flags=[1,1,0];
    expect(nativeEexFlagPredicateHandler([0,1],[2],flags)).toBe(1);
    expect(nativeEexFlagPredicateHandler([0,2],[],flags)).toBe(0);
    expect(nativeEexFlagPredicateHandler([0],[1],flags)).toBe(0);
    expect(nativeEexFlagPredicateHandler([0x8000],[],flags)).toBe(5);
  });

  it('preserves party setup and scene switch commands',()=>{
    expect(nativeEexPartySetupHandler([
      0,3,5,6,0xffff,0xffff,0xffff,7,0xffff,0xffff,0xffff,0xffff
    ])).toEqual({
      status:1,
      command:{
        mode:0,limit:3,forced:[5,6,0xffff,0xffff,0xffff],
        excluded:[7,0xffff,0xffff,0xffff,0xffff]
      }
    });
    expect(nativeEexSceneSwitchHandler([1,9,10,0xffff,11])).toEqual({
      status:2,command:{mode:1,value:10}
    });
    expect(nativeEexSceneSwitchHandler([3,1,2,3,4])).toEqual({
      status:2,command:{mode:3,value:4}
    });
    expect(nativeEexSceneSwitchHandler([
      3,0xffff,0xffff,0xffff,0
    ])).toEqual({
      status:2,command:{mode:3,value:0}
    });
  });

  it('routes opcode 39 through the native scene-switch selector',async()=>{
    const applied:Array<{mode:number;value?:number}>=[];
    const result=await runEexProgram([
      {offset:0,opcode:39,parameters:[
        {tag:45,value:3},{tag:12,value:1},{tag:26,value:2},
        {tag:28,value:3},{tag:21,value:53}
      ]},
      {offset:12,opcode:0,parameters:[]}
    ],{
      ...nullEexHost(),
      applyScenarioCommand:command=>{
        applied.push(command);return true;
      }
    });
    expect(result).toEqual({unsupported:[],completed:true});
    expect(applied).toEqual([{mode:3,value:53}]);
  });

  it('awaits async scene resources before a following opcode 48',async()=>{
    const events:string[]=[];
    const result=await runEexProgram([
      {offset:0,opcode:39,parameters:[
        {tag:45,value:3},{tag:12,value:1},{tag:26,value:2},
        {tag:28,value:3},{tag:21,value:53}
      ]},
      {offset:8,opcode:48,parameters:[
        {tag:2,value:21},{tag:4,value:3},{tag:4,value:4},
        {tag:0x2b,value:0},{tag:0x0d,value:1}
      ]},
      {offset:16,opcode:0,parameters:[]}
    ],{
      ...nullEexHost(),
      applyScenarioCommand:async()=>{
        await Promise.resolve();
        events.push('scene-ready');
        return true;
      },
      spawnMapEffect:async()=>{
        events.push('opcode-48');
      }
    });
    expect(result).toEqual({unsupported:[],completed:true});
    expect(events).toEqual(['scene-ready','opcode-48']);
  });

  it('preserves map scene and item-slot reads',()=>{
    expect(nativeEexMapSceneHandler([2,10,11,3,4])).toEqual({
      status:1,command:{mode:2,x:10,y:11,first:3,second:4}
    });
    expect(nativeEexItemSlotHandler([
      17,5,1,6,2,7,0xffff
    ])).toEqual({
      status:1,
      command:{
        unitId:17,
        slots:[
          {slot:0,itemId:5,parameter:1},
          {slot:1,itemId:6,parameter:2},
          {slot:2,itemId:7,parameter:255}
        ]
      }
    });
    expect(nativeEexItemSlotHandler([0x200,0,0,0,0,0,0])).toEqual({status:0});
  });

  it('routes opcode 75 coordinates through the native map-object writer',async()=>{
    const applied:Array<{index:number;x:number;y:number;mode:number;flag:number}>= [];
    const values=[0,19,9,3,0];
    expect(nativeEexMapObjectHandler(values)).toEqual({
      status:1,command:{index:0,x:19,y:9,mode:3,flag:0}
    });
    const result=await runEexProgram([
      {offset:0,opcode:75,parameters:values.map(value=>({tag:4,value}))},
      {offset:10,opcode:0,parameters:[]}
    ],{
      ...nullEexHost(),
      applyMapObjectCommand:command=>{
        applied.push(command);return true;
      }
    });
    expect(result).toEqual({unsupported:[],completed:true});
    expect(applied).toEqual([{index:0,x:19,y:9,mode:3,flag:0}]);
  });

  it('writes the opcode-69 pre-battle configuration globals',()=>{
    const state={
      globals:{bytes:new Uint8Array(0x1a0)},
      preBattle:{bytes:new Uint8Array(2)},
      scenarioConfig:{bytes:new Uint8Array(0x3d0f)}
    };
    expect(nativeEexPreapply69Handler([
      1,0x105,0x102,0x31,0,0x1234,0,0x5678,0xffff,0xffff
    ],state)).toEqual({
      status:1,
      values:{
        enabled:true,partyFlag:5,configByte:2,levelByte:0x31,
        firstPresent:true,firstValue:0x1234,
        secondPresent:true,secondValue:0x5678,
        option21:0,option22:1
      }
    });
    expect(new DataView(state.preBattle.bytes.buffer).getUint16(0,true)).toBe(1);
    expect(state.globals.bytes[0x0f]).toBe(5);
    expect(state.scenarioConfig.bytes[0x3d0e]).toBe(2);
    expect(state.globals.bytes[0x193]).toBe(0x31);
    expect(new DataView(state.globals.bytes.buffer).getUint16(0x04,true)).toBe(1);
    expect(new DataView(state.globals.bytes.buffer).getUint16(0x06,true)).toBe(0x1234);
    expect(new DataView(state.globals.bytes.buffer).getUint16(0x08,true)).toBe(1);
    expect(new DataView(state.globals.bytes.buffer).getUint16(0x0a,true)).toBe(0x5678);
    expect([state.globals.bytes[0x191],state.globals.bytes[0x192]]).toEqual([0,1]);
    expect(nativeEexPreapply69Handler([0x8000],state)).toEqual({status:5});
  });

  it('writes all twenty opcode-70 source records',()=>{
    const records=Array.from({length:0x73},()=>({
      bytes:new Uint8Array(0x40)
    }));
    const rows=Array.from({length:20},()=>[0xffff,...Array(10).fill(0)]);
    rows[0]=[17,1,3,4,2,0x31,5,3,0x1234,7,8];
    const result=nativeEexPreapply70Handler(rows.flat(),{
      records,average:3,levelByte:2
    });
    expect(result).toEqual({status:1,rowsWritten:1});
    const record=records[15]!.bytes;
    const view=new DataView(record.buffer);
    expect(view.getUint32(0,true)).toBe(17);
    expect([record[4],record[5]]).toEqual([3,4]);
    expect(view.getUint32(8,true)).toBe(0x46);
    expect(record[0x11]).toBe(0x32);
    expect(record[0x10]).toBe(5);
    expect(record[0x0c]).toBe(3);
    expect(view.getUint16(0x0e,true)).toBe(0x1234);
    expect([record[0x20],record[0x21]]).toEqual([1,1]);

    const missing=rows.flat();
    missing[0]=0x8000;
    expect(nativeEexPreapply70Handler(missing,{
      records,average:3,levelByte:2
    })).toEqual({status:5,rowsWritten:0});
  });

  it('writes all eighty opcode-71 source records',()=>{
    const records=Array.from({length:0x73},()=>({
      bytes:new Uint8Array(0x40)
    }));
    const rows=Array.from({length:80},()=>[0xffff,...Array(11).fill(0)]);
    rows[0]=[17,1,0,3,4,2,0x31,5,3,0x1234,7,8];
    expect(nativeEexPreapply71Handler(rows.flat(),{
      records,average:3,levelByte:2
    })).toEqual({status:1,rowsWritten:1});
    const record=records[0x23]!.bytes;
    const view=new DataView(record.buffer);
    expect(view.getUint32(0,true)).toBe(17);
    expect([record[4],record[5]]).toEqual([3,4]);
    expect(view.getUint32(8,true)).toBe(0x43);
    expect(record[0x11]).toBe(0x32);
    expect(record[0x10]).toBe(5);
    expect(record[0x0c]).toBe(3);
    expect(view.getUint16(0x0e,true)).toBe(0x1234);
    expect([record[0x20],record[0x21]]).toEqual([1,1]);

    const missing=rows.flat();
    missing[0]=0x8000;
    expect(nativeEexPreapply71Handler(missing,{
      records,average:3,levelByte:2
    })).toEqual({status:5,rowsWritten:0});
  });

  it('routes opcode 69 through the pre-battle state adapter',async()=>{
    const preapply69State={
      globals:{bytes:new Uint8Array(0x1a0)},
      preBattle:{bytes:new Uint8Array(2)},
      scenarioConfig:{bytes:new Uint8Array(0x3d0f)}
    };
    const applied:number[]=[];
    const result=await runEexProgram([
      {offset:0,opcode:69,parameters:[
        {tag:38,value:1},{tag:38,value:0x105},{tag:4,value:0x102},
        {tag:62,value:0x31},{tag:50,value:0},{tag:2,value:0x1234},
        {tag:50,value:0},{tag:2,value:0x5678},
        {tag:71,value:0xffff},{tag:34,value:0xffff}
      ]},
      {offset:20,opcode:0,parameters:[]}
    ],{
      ...nullEexHost(),
      preapply69State:()=>preapply69State,
      acceptPreappliedScenarioSetup:(opcode)=>{
        applied.push(opcode);
        return true;
      }
    });
    expect(result).toEqual({unsupported:[],completed:true});
    expect(applied).toEqual([69]);
    expect(new DataView(preapply69State.preBattle.bytes.buffer)
      .getUint16(0,true)).toBe(1);
    expect(preapply69State.globals.bytes[0x193]).toBe(0x31);
  });

  it('writes the opcode-72 actor setup record at the native offsets',()=>{
    const records=Array.from({length:0x73},()=>({
      bytes:new Uint8Array(0x40)
    }));
    new DataView(records[15]!.bytes.buffer).setUint32(0,17,true);
    const values=[17,0x105,3,0x206,4,0x307];
    expect(nativeEexPreapply72Handler(values,records)).toEqual({
      status:1,
      command:{
        recordIndex:15,unitId:17,
        field14:5,field18:6,field1c:7,field20:3,field21:4
      }
    });
    const record=records[15]!.bytes;
    const view=new DataView(record.buffer);
    expect(view.getUint32(0x14,true)).toBe(5);
    expect(view.getUint32(0x18,true)).toBe(6);
    expect(view.getUint32(0x1c,true)).toBe(7);
    expect([record[0x20],record[0x21]]).toEqual([3,4]);

    expect(nativeEexPreapply72Handler(
      [17,0xffff,0xffff,0xffff,0xffff,0xffff],records
    )).toEqual({
      status:1,
      command:{
        recordIndex:15,unitId:17,
        field14:0,field18:0,field1c:0,field20:0,field21:0
      }
    });
    expect(nativeEexPreapply72Handler(
      [0xffff,0,0,0,0,0],records
    )).toEqual({status:0});
    expect(nativeEexPreapply72Handler(
      [17,0x8000,0,0,0,0],records
    )).toEqual({status:5});
  });

  it('routes opcode 72 through the scenario setup record table',async()=>{
    const records=Array.from({length:0x73},()=>({
      bytes:new Uint8Array(0x40)
    }));
    new DataView(records[22]!.bytes.buffer).setUint32(0,99,true);
    const applied:number[]=[];
    const result=await runEexProgram([
      {offset:0,opcode:72,parameters:[
        {tag:2,value:99},{tag:59,value:5},{tag:73,value:3},
        {tag:60,value:6},{tag:73,value:4},{tag:61,value:7}
      ]},
      {offset:10,opcode:0,parameters:[]}
    ],{
      ...nullEexHost(),
      actorSetupRecords:()=>records,
      acceptPreappliedScenarioSetup:(opcode)=>{
        applied.push(opcode);
        return true;
      }
    });
    expect(result).toEqual({unsupported:[],completed:true});
    expect(applied).toEqual([72]);
    expect(records[22]!.bytes[0x20]).toBe(3);
    expect(records[22]!.bytes[0x21]).toBe(4);
  });
});
