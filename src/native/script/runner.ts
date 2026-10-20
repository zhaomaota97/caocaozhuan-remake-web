import {dialogueParameter,type NativeDialogueSegment} from './dialogue';
import type {EexCommand} from './eex';

export interface EexEventHost {
  evaluate(condition:EexCommand):boolean;
  showActor(unitId:number):Promise<void>;
  dialogue(line:NativeDialogueSegment):Promise<void>;
  orient(actorId:number,targetId:number,direction:number):Promise<void>;
  moveActor(actorId:number,x:number,y:number,direction:number):Promise<void>;
  setScriptFlag(index:number,value:number):void;
  wait(ticks:number):Promise<void>;
}

export interface EexRunResult {unsupported:number[];completed:boolean;}

/** Control flow of 0x4109EF for the command subset recovered for S00. */
export async function runEexProgram(commands:EexCommand[],host:EexEventHost):Promise<EexRunResult>{
  const unsupported:number[]=[];
  for(const command of commands){
    switch(command.opcode){
      case 0:return {unsupported,completed:true};
      case 1:{
        if(!command.condition||!command.body)throw new Error('Malformed EEX conditional node');
        if(host.evaluate(command.condition)){
          const nested=await runEexProgram(command.body,host);
          unsupported.push(...nested.unsupported);
        }
        break;
      }
      case 2:break;
      case 11:{
        const flag=Number(command.parameters[0]?.value??0);
        const value=Number(command.parameters[1]?.value??0);
        host.setScriptFlag(flag,value===0?0:1);
        break;
      }
      case 20:
        for(const line of dialogueParameter(command.parameters))await host.dialogue(line);
        break;
      case 9:await host.wait(Number(command.parameters[0]?.value??0));break;
      case 50:{
        const mode=Number(command.parameters[0]?.value);
        const actorId=Number(command.parameters[1]?.value);
        const x=Number(command.parameters[3]?.value);
        const y=Number(command.parameters[4]?.value);
        const direction=Number(command.parameters[5]?.value);
        if(mode!==0)unsupported.push(command.opcode);
        else await host.moveActor(actorId,x,y,direction);
        break;
      }
      case 76:{
        const mode=Number(command.parameters[0]?.value);
        const actorId=Number(command.parameters[1]?.value);
        if(mode!==0)unsupported.push(command.opcode);
        else await host.showActor(actorId);
        break;
      }
      case 79:{
        const actorId=Number(command.parameters[0]?.value);
        const targetId=Number(command.parameters[1]?.value);
        const direction=Number(command.parameters[2]?.value);
        await host.orient(actorId,targetId,direction);
        break;
      }
      default:unsupported.push(command.opcode);
    }
  }
  return {unsupported,completed:false};
}

