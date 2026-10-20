import handlerSemantics from '../../../data/native/eex-handler-semantics.json';
import {defineNativeFunction} from '../registry';

export interface EexBranch {segment:number;branch:number;offset:number;payloadOffset:number;size:number;}
export interface EexCommandParameter {tag:number;value:number|Uint8Array;}
export interface EexCommand {offset:number;opcode:number;parameters:EexCommandParameter[];}
export interface EexBranchProgram {predicates:EexCommand[];body:EexCommand[];bodyOffset:number;bodySize:number;}

type HandlerRow={opcode:number;parameter_tags:string};
const handlers=handlerSemantics as HandlerRow[];
const parameterTags=new Map(handlers.map(row=>[
  Number(row.opcode),
  String(row.parameter_tags??'').trim().split(/\s+/).filter(Boolean).map(Number)
]));

/** Original 0x40FCB1. */
export function nativeReadEexByte(data:Uint8Array,cursor:{pos:number;end:number}):number{
  if(cursor.pos>=cursor.end)throw new RangeError('Truncated EEX byte');
  return data[cursor.pos++];
}

/** Original 0x40FCE2. */
export function nativeReadEexWord(data:Uint8Array,cursor:{pos:number;end:number}):number{
  const low=nativeReadEexByte(data,cursor),high=nativeReadEexByte(data,cursor);
  return low|(high<<8);
}

/** Original 0x40FD1A. */
export function nativeReadEexDword(data:Uint8Array,cursor:{pos:number;end:number}):number{
  const low=nativeReadEexWord(data,cursor),high=nativeReadEexWord(data,cursor);
  return (low|(high<<16))>>>0;
}

/** Original 0x4183F7. */
export const nativeReadEexParameter=defineNativeFunction(
  {address:'0x004183F7',name:'FUN_004183F7',evidence:'docs/native-main/pseudocode/004183f7.c'},
  (data:Uint8Array,cursor:{pos:number;end:number},expected:number):number|Uint8Array=>{
    const selector=nativeReadEexWord(data,cursor);
    if(expected===1)return selector;
    if(selector!==expected)return expected===4||expected===5?0x80000000:0x8000;
    if(selector===4)return nativeReadEexDword(data,cursor);
    if(selector===5){
      const start=cursor.pos;
      while(cursor.pos<cursor.end&&data[cursor.pos]!==0)cursor.pos++;
      if(cursor.pos>=cursor.end)throw new RangeError('Unterminated EEX string');
      const value=data.slice(start,cursor.pos);
      cursor.pos++;
      return value;
    }
    return nativeReadEexWord(data,cursor);
  }
);

/** Container/table translation of the first stage of 0x410273. */
export function parseEexBranches(data:Uint8Array):EexBranch[]{
  if(data.length<10||data[0]!==0x45||data[1]!==0x45||data[2]!==0x58||data[3]!==0)throw new Error('Invalid EEX magic');
  let extension=6;
  while(true){
    if(extension+4>data.length)throw new RangeError('EEX extension table is truncated');
    const kind=data[extension]|(data[extension+1]<<8);
    const length=data[extension+2]|(data[extension+3]<<8);
    extension+=4+length;
    if(kind===0)break;
  }
  if(extension+4>data.length)throw new RangeError('EEX segment table is missing');
  const view=new DataView(data.buffer,data.byteOffset,data.byteLength);
  const first=view.getUint32(extension,true);
  if(first<=extension||(first-extension)%4!==0)throw new RangeError('Invalid EEX segment table');
  const offsets:number[]=[];
  for(let pos=extension;pos<first;pos+=4)offsets.push(view.getUint32(pos,true));
  const branches:EexBranch[]=[];
  offsets.forEach((offset,segment)=>{
    const end=offsets[segment+1]??data.length;
    if(offset+2>end)throw new RangeError('EEX segment is truncated');
    const count=view.getUint16(offset,true);
    let pos=offset+2;
    for(let branch=0;branch<count;branch++){
      if(pos+2>end)throw new RangeError('EEX branch table is truncated');
      const size=view.getUint16(pos,true);
      pos+=2;
      if(pos+size>end)throw new RangeError('EEX branch payload exceeds its segment');
      branches.push({segment,branch,offset:pos-2,payloadOffset:pos,size});
      pos+=size;
    }
    if(pos!==end&&data.subarray(pos,end).some(value=>value!==0))throw new RangeError(`Unparsed EEX segment bytes: ${segment}`);
  });
  return branches;
}

/** Interpreter command reader used by 0x4109EF and each handler. */
export function parseEexCommands(data:Uint8Array,start:number,end:number=start+65535,limit=10000):EexCommand[]{
  const cursor={pos:start,end:Math.min(end,data.length)};
  const view=new DataView(data.buffer,data.byteOffset,data.byteLength);
  const commands:EexCommand[]=[];
  while(cursor.pos+2<=cursor.end){
    const offset=cursor.pos;
    const opcode=view.getUint16(cursor.pos,true);
    cursor.pos+=2;
    if(opcode===0){commands.push({offset,opcode,parameters:[]});break;}
    if(opcode===1)throw new Error(`Conditional opcode 1 at 0x${offset.toString(16)} requires branch evaluator`);
    const parameters:EexCommandParameter[]=[];
    for(const tag of parameterTags.get(opcode)??[]){
      parameters.push({tag,value:nativeReadEexParameter(data,cursor,tag)});
    }
    commands.push({offset,opcode,parameters});
    if(commands.length>limit)throw new Error('EEX command limit exceeded');
  }
  return commands;
}

/** Original 0x4100A1: the last satisfied predicate branch wins. */
export const nativeSelectEexBranch=defineNativeFunction(
  {address:'0x004100A1',name:'FUN_004100A1',status:'partial',evidence:'native-eex-branch-selection-validation.json'},
  (predicates:number[][],choice:number)=>{
    const flags=predicates.map(values=>values.every(value=>value===choice));
    let selected=-1;
    for(let index=0;index<flags.length;index++)if(flags[index])selected=index;
    return {selected:selected<0?undefined:selected,flags};
  }
);

/** Layout consumed by 0x4100A1: predicates, zero terminator, body length, body. */
export function parseEexBranchProgram(data:Uint8Array,branch:EexBranch,limit=10000):EexBranchProgram{
  const end=branch.payloadOffset+branch.size;
  const predicates=parseEexCommands(data,branch.payloadOffset,end,limit);
  const terminator=predicates.at(-1);
  if(!terminator||terminator.opcode!==0)throw new Error('EEX branch predicate list is not terminated');
  const lengthOffset=terminator.offset+2;
  if(lengthOffset+2>end)throw new RangeError('EEX branch body length is truncated');
  const bodySize=data[lengthOffset]|(data[lengthOffset+1]<<8);
  const bodyOffset=lengthOffset+2;
  if(bodyOffset+bodySize>end)throw new RangeError('EEX branch body exceeds its payload');
  return {predicates,body:parseEexCommands(data,bodyOffset,bodyOffset+bodySize,limit),bodyOffset,bodySize};
}

export function decodeEexText(value:number|Uint8Array):string{
  if(typeof value==='number')return '';
  return new TextDecoder('gbk').decode(value);
}

