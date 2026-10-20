import {describe,expect,it} from 'vitest';
import {nativeEexChoiceOptions,runEexProgram} from '../../src/native/script/runner';
import {nullEexHost} from '../helpers/nullEexHost';

describe('native EEX choices',()=>{
  it('normalizes native choice lines and default index',()=>{
    expect(nativeEexChoiceOptions('继续\n撤退',0xffff)).toEqual({
      options:['继续','撤退'],defaultChoice:undefined
    });
    expect(nativeEexChoiceOptions('一\n二',2)).toEqual({
      options:['一','二'],defaultChoice:2
    });
  });

  it('stores the selected option for opcode-19 conditional bodies',async()=>{
    const host=nullEexHost();
    const flags:number[]=[];
    let selected=0;
    host.choose=async()=>selected=2;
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
  });
});
