import {describe,expect,it} from 'vitest';
import {nativeEexChoiceOptions,runEexProgram} from '../../src/native/script/runner';
import {nativeEexCondition3} from '../../src/native/script/handlers';
import {
  nativeSkippedChoiceResult,nativeSkippedChoiceSequenceResult
} from '../../src/host/dialogue';
import {nullEexHost} from '../helpers/nullEexHost';

describe('native EEX choices',()=>{
  it('preserves opcode-3 condition status 6',()=>{
    expect(nativeEexCondition3()).toBe(6);
  });

  it('normalizes native choice lines and default index',()=>{
    expect(nativeEexChoiceOptions('继续\n撤退',0xffff)).toEqual({
      status:1,
      options:['继续','撤退'],
      labels:['1.继续','2.撤退'],
      defaultChoice:undefined
    });
    expect(nativeEexChoiceOptions('一\n二\n三\n四\n&说明',2)).toEqual({
      status:1,
      options:['一','二','三'],
      labels:['1.一','2.二','3.三'],
      defaultChoice:2
    });
    expect(nativeEexChoiceOptions(0,0)).toEqual({
      status:5,options:[],labels:[]
    });
  });

  it('stores the selected option for opcode-19 conditional bodies',async()=>{
    const host=nullEexHost();
    const flags:number[]=[];
    let selected=0;
    let receivedDefault=0xffff;
    host.choose=async(_text,defaultChoice)=>{
      receivedDefault=defaultChoice;
      return selected=2;
    };
    host.evaluate=condition=>condition.opcode===19
      ?selected===(Number(condition.parameters[0]?.value)&0xff):true;
    host.setScriptFlag=(index)=>flags.push(index);
    const result=await runEexProgram([
      {offset:0,opcode:18,parameters:[
        {tag:5,value:new TextEncoder().encode('继续\n撤退')},{tag:2,value:0xffff}
      ]},
      {offset:10,opcode:1,parameters:[],
        condition:{offset:12,opcode:19,parameters:[{tag:4,value:2}]},
        body:[{offset:16,opcode:11,parameters:[{tag:4,value:7},{tag:4,value:1}]},
          {offset:24,opcode:0,parameters:[]}]},
      {offset:26,opcode:0,parameters:[]}
    ],host);
    expect(result).toEqual({unsupported:[],completed:true});
    expect(flags).toEqual([7]);
    // 0x411DB9 turns the absent tag-2 sentinel into zero before 0x42DE12.
    expect(receivedDefault).toBe(0);
  });

  it('treats opcode 3 as the else branch of the preceding conditional',async()=>{
    const run=async(firstMatches:boolean)=>{
      const host=nullEexHost();
      const flags:number[]=[];
      host.evaluate=condition=>condition.opcode===5?firstMatches:true;
      host.setScriptFlag=index=>flags.push(index);
      const setFlag=(offset:number,index:number)=>({
        offset,opcode:11,parameters:[
          {tag:4,value:index},{tag:4,value:1}
        ]
      });
      await runEexProgram([
        {offset:0,opcode:1,parameters:[],
          condition:{offset:2,opcode:5,parameters:[]},
          body:[setFlag(4,1),{offset:12,opcode:0,parameters:[]}]},
        {offset:14,opcode:1,parameters:[],
          condition:{offset:16,opcode:3,parameters:[]},
          body:[setFlag(18,2),{offset:26,opcode:0,parameters:[]}]},
        {offset:28,opcode:0,parameters:[]}
      ],host);
      return flags;
    };
    expect(await run(true)).toEqual([1]);
    expect(await run(false)).toEqual([2]);
  });

  it('normalizes skipped choice defaults to the native one-based result domain',()=>{
    expect(nativeSkippedChoiceResult(0)).toBe(1);
    expect(nativeSkippedChoiceResult(2)).toBe(2);
    expect(nativeSkippedChoiceResult(4)).toBe(1);
    expect(nativeSkippedChoiceResult(0xffff)).toBe(1);
    expect(nativeSkippedChoiceResult(2,1)).toBe(1);
    expect(nativeSkippedChoiceResult(2,2)).toBe(2);
    expect(nativeSkippedChoiceResult(2,3,2)).toBe(2);
  });

  it('uses ordered skipped-choice overrides by native choice call index',()=>{
    const sequence=[1,2,1];
    expect(nativeSkippedChoiceSequenceResult(3,sequence,0,3)).toBe(1);
    expect(nativeSkippedChoiceSequenceResult(3,sequence,1,3)).toBe(2);
    expect(nativeSkippedChoiceSequenceResult(3,sequence,2,3)).toBe(1);
    expect(nativeSkippedChoiceSequenceResult(2,sequence,3,3)).toBe(2);
    expect(nativeSkippedChoiceSequenceResult(2,[2],1,3)).toBe(2);
    expect(nativeSkippedChoiceSequenceResult(2,[3],0,2)).toBe(2);
  });
});
