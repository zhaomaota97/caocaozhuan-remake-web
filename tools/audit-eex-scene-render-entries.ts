import {
  existsSync,readdirSync,readFileSync,statSync,writeFileSync
} from 'node:fs';
import {resolve} from 'node:path';
import {
  parseEexBranches,parseEexBranchProgram,type EexCommand
} from '../src/native/script/eex';

const root=resolve('.');
const runtimeGame=resolve(root,'public/assets/native-extracted/runtime-game');
const mmapDirectory=resolve(root,'public/assets/native-extracted/Mmap');
const paletteDirectory=resolve(root,'public/assets/native-extracted/Pmpalet');
const pmapDirectory=resolve(root,'public/assets/native-extracted/Pmap');
const output=resolve(root,'analysis/eex-scene-render-entry-audit.json');
const fileSize=(path:string):number=>existsSync(path)?statSync(path).size:-1;
const nativePmapSize=20016;

interface SceneEntry{
  file:string;
  segment:number;
  branch:number;
  offset:number;
  mode:number;
  value:number;
  resourceIndex:number;
  layout:'linear'|'tiled'|'battle'|'unsupported';
  mmapSize:number;
  paletteSize:number;
  pmapSize:number;
  mmapExists:boolean;
  paletteExists:boolean;
  pmapExists:boolean;
}

const numeric=(command:EexCommand,index:number):number=>{
  const value=command.parameters[index]?.value;
  return typeof value==='number'?value>>>0:Number(value??0)>>>0;
};

const selection=(mode:number,rawValue:number)=>{
  const value=(rawValue&0xffff)===0xffff?0:rawValue&0xffff;
  if(mode===0)return {value,resourceIndex:value&0xff,layout:'linear' as const};
  if(mode===1)return {value,resourceIndex:(value+0x72)&0xff,layout:'linear' as const};
  if(mode===2)return {value,resourceIndex:(value+0x28)&0xff,layout:'tiled' as const};
  if(mode===3)return {value,resourceIndex:value&0xff,layout:'battle' as const};
  return {value,resourceIndex:value&0xff,layout:'unsupported' as const};
};

const visit=(
  command:EexCommand,file:string,segment:number,branch:number,rows:SceneEntry[]
):void=>{
  if(command.opcode===39){
    const mode=numeric(command,0)&0xffff;
    const rawValue=mode===0?numeric(command,1)
      :mode===1?numeric(command,2)
      :mode===2?numeric(command,3)
      :numeric(command,4);
    const selected=selection(mode,rawValue);
    if(mode<=2){
      const name=String(selected.resourceIndex).padStart(4,'0');
      const mmapPath=resolve(mmapDirectory,`resource_${name}.bin`);
      const palettePath=resolve(paletteDirectory,`resource_${name}.bin`);
      const pmapPath=resolve(
        pmapDirectory,
        `resource_${String(selected.value).padStart(4,'0')}.bin`
      );
      const mmapSize=fileSize(mmapPath);
      const paletteSize=fileSize(palettePath);
      const pmapSize=mode===2?fileSize(pmapPath):-1;
      rows.push({
        file,segment,branch,offset:command.offset,mode,...selected,
        mmapSize,paletteSize,pmapSize,
        mmapExists:mmapSize===640*400,
        paletteExists:paletteSize>0&&paletteSize<=768,
        pmapExists:mode!==2||pmapSize===nativePmapSize
      });
    }
  }
  if(command.condition){
    visit(command.condition,file,segment,branch,rows);
  }
  for(const nested of command.body??[]){
    visit(nested,file,segment,branch,rows);
  }
};

const rows:SceneEntry[]=[];
for(const file of readdirSync(runtimeGame)
  .filter(name=>/^[RS]_\d+\.eex$/i.test(name)).sort()){
  const bytes=readFileSync(resolve(runtimeGame,file));
  for(const branch of parseEexBranches(bytes)){
    for(const command of parseEexBranchProgram(bytes,branch).body){
      visit(command,file,branch.segment,branch.branch,rows);
    }
  }
}

const missing=rows.filter(
  row=>!row.mmapExists||!row.paletteExists||!row.pmapExists
);
const resources=[...new Set(rows.map(row=>row.resourceIndex))].sort((a,b)=>a-b);
const pmapResources=[...new Set(
  rows.filter(row=>row.mode===2).map(row=>row.value)
)].sort((a,b)=>a-b);
const result={
  scope:'all shipped EEX opcode-39 story render entries',
  files:readdirSync(runtimeGame).filter(name=>/^[RS]_\d+\.eex$/i.test(name)).length,
  entries:rows.length,
  modes:Object.fromEntries([0,1,2].map(mode=>[
    String(mode),rows.filter(row=>row.mode===mode).length
  ])),
  resources,
  pmapResources,
  missing,
  passed:rows.length>0&&missing.length===0,
  rows
};
writeFileSync(output,JSON.stringify(result,null,2)+'\n',{encoding:'utf8'});
console.log(
  `EEX scene render entries: ${rows.length}; resources: ${resources.length}; `+
  `PMAP resources: ${pmapResources.length}; missing: ${missing.length}`
);
if(!result.passed)process.exitCode=1;
