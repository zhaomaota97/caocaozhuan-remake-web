import {expect,it} from 'vitest';
import {readdirSync,readFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {
  parseEexBranches,parseEexBranchProgram,type EexCommand
} from '../../src/native/script/eex';
import {nativeEexConfigModePredicateHandler} from
  '../../src/native/script/eexAdvancedHandlers';

interface Site {
  file:string;segment:number;branch:number;path:string;offset:number;
  parameters:number[];
}

function visit(
  file:string,segment:number,branch:number,path:string,
  commands:readonly EexCommand[],sites:Site[]
):void{
  for(const command of commands){
    if(command.opcode===45){
      sites.push({
        file,segment,branch,path,offset:command.offset,
        parameters:command.parameters.map(parameter=>
          typeof parameter.value==='number'?parameter.value:0
        )
      });
    }
    if(command.condition){
      visit(file,segment,branch,`${path}/condition@${command.offset}`,
        [command.condition],sites);
    }
    if(command.body){
      visit(file,segment,branch,`${path}/body@${command.offset}`,
        command.body,sites);
    }
  }
}

it('pins every shipped R/S opcode-45 predicate site',()=>{
  const root=resolve('public/assets/native-extracted/runtime-game');
  const files=readdirSync(root)
    .filter(file=>/^[RS]_\d{2}\.eex$/i.test(file))
    .sort((first,second)=>first.localeCompare(second));
  const sites:Site[]=[];
  for(const file of files){
    const data=new Uint8Array(readFileSync(join(root,file)));
    for(const branch of parseEexBranches(data)){
      const program=parseEexBranchProgram(data,branch);
      visit(
        file,branch.segment,branch.branch,
        `${branch.segment}/${branch.branch}/predicates`,
        program.predicates,sites
      );
      visit(
        file,branch.segment,branch.branch,
        `${branch.segment}/${branch.branch}`,
        program.body,sites
      );
    }
  }
  expect(files).toHaveLength(117);
  expect(sites).toHaveLength(314);
  expect(sites.every(site=>site.file.startsWith('R_'))).toBe(true);
  expect(sites.every(site=>site.path.endsWith('/predicates'))).toBe(true);
  expect(sites.every(site=>site.parameters.length===1)).toBe(true);
  expect(sites.every(site=>(site.parameters[0]!&0xffff)!==0x8000)).toBe(true);
  const counts=new Map<number,number>();
  for(const site of sites){
    const value=site.parameters[0]!;
    counts.set(value,(counts.get(value)??0)+1);
  }
  expect(Object.fromEntries([...counts].sort((first,second)=>first[0]-second[0])))
    .toEqual({
      1:50,2:6,3:11,4:2,5:4,6:8,7:7,8:3,9:3,10:6,
      11:6,12:5,13:3,14:2,15:35,16:7,17:11,18:2,19:22,
      20:47,21:24,22:21,23:16,24:11,32:1,193:1
    });

  for(const site of sites){
    const value=site.parameters[0]!&0xffff;
    expect(
      nativeEexConfigModePredicateHandler(value,false,0xffff0000|value),
      `${site.file} ${site.path} gate`
    ).toBe(0);
    expect(
      nativeEexConfigModePredicateHandler(value,true,0xffff0000|value),
      `${site.file} ${site.path} match`
    ).toBe(1);
    expect(
      nativeEexConfigModePredicateHandler(value,true,value^0x8000),
      `${site.file} ${site.path} mismatch`
    ).toBe(0);
  }
});
