import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const fileArgs=process.argv.slice(2);
const compact=fileArgs.includes('--compact');
const files=fileArgs.filter(value=>!value.startsWith('--'));
if(!files.length)throw new Error('usage: node tools/inspect-eex-stream.mjs <script.eex> [script...]');

const handlerIndex=JSON.parse(readFileSync(resolve(root,'docs/reverse-engineering/eex-handler-semantics.json'),'utf8'));
const handlers=Array.isArray(handlerIndex)?handlerIndex:handlerIndex.rows??handlerIndex.handlers;
const tags=new Map(handlers.map(handler=>[
  Number(handler.opcode),
  String(handler.parameter_tags??'').trim()?String(handler.parameter_tags).trim().split(/\s+/).map(Number):[]
]));
const branchIndex=JSON.parse(readFileSync(resolve(root,'docs/reverse-engineering/eex-branches.json'),'utf8'));
const branchRoot=Array.isArray(branchIndex)?branchIndex:Object.values(branchIndex);

function readValue(data,pos,end,tag){
  if(pos+2>end)throw new RangeError(`truncated tag at 0x${pos.toString(16)}`);
  const selector=data.readUInt16LE(pos);pos+=2;
  if(tag===1)return {value:selector,pos};
  if(selector!==tag)return {value:selector===4||selector===5?0x80000000:0x8000,pos,mismatch:true};
  if(selector===1)return {value:selector,pos};
  if(selector===4){
    if(pos+4>end)throw new RangeError(`truncated dword at 0x${pos.toString(16)}`);
    return {value:data.readUInt32LE(pos),pos:pos+4};
  }
  if(selector===5){
    const zero=data.indexOf(0,pos);
    if(zero<0||zero>=end)throw new RangeError(`unterminated string at 0x${pos.toString(16)}`);
    return {value:data.subarray(pos,zero).toString('latin1'),pos:zero+1};
  }
  if(pos+2>end)throw new RangeError(`truncated value at 0x${pos.toString(16)}`);
  return {value:data.readUInt16LE(pos),pos:pos+2};
}

function commands(data,start,end){
  const programs=[];let pos=start;
  while(pos+2<=end){
    const rows=[];
    while(pos+2<=end){
      const at=pos,opcode=data.readUInt16LE(pos);pos+=2;
      if(opcode===0){rows.push({offset:at,opcode,parameters:[]});break;}
      if(opcode===1){
        rows.push({offset:at,opcode,parameters:[],note:'conditional structure'});
        programs.push(rows);
        return programs;
      }
      const parameters=[];
      for(const tag of tags.get(opcode)??[]){
        const result=readValue(data,pos,end,tag);pos=result.pos;
        parameters.push({tag,value:result.value,mismatch:Boolean(result.mismatch)});
      }
      rows.push({offset:at,opcode,parameters});
      if(rows.length>10000)throw new Error('command limit exceeded');
    }
    if(rows.length)programs.push(rows);
  }
  return programs;
}

for(const name of files){
  const data=readFileSync(resolve(root,name));
  const base=name.replaceAll('\\','/').split('/').pop();
  const branchFile=branchRoot.find(item=>item.file===base);
  if(!branchFile)throw new Error(`No branch index for ${base}`);
  console.log(`\n${base}`);
  for(const segment of branchFile.segments){
    for(const branch of segment.branches){
      const programs=commands(data,branch.payload_offset,branch.payload_offset+branch.size);
      if(compact){
        console.log(`${segment.index}:${branch.index} offset=${branch.payload_offset} programs=${programs.map(rows=>rows.map(row=>row.opcode).join(',')).join(' | ')}`);
      }else{
        console.log(JSON.stringify({segment:segment.index,branch:branch.index,offset:branch.payload_offset,
          programs:programs.map(rows=>({offset:rows[0]?.offset,count:rows.length,rows}))},null,2));
      }
    }
  }
}
