import handlerSemantics from '../../../data/native/eex-handler-semantics.json';
import {defineNativeFunction} from '../registry';
import {
  nativeReadInterpreterRows40fba9,
  nativeReadInterpreterWord40fce2
} from '../functions/textInterpreter';
import {nativeUpdateInterpreterRow} from '../functions/wrapperFunctions';
import type {NativeScriptQueueHost} from '../functions/scriptQueueAdvance';

export interface EexBranch {segment:number;branch:number;offset:number;payloadOffset:number;size:number;}
export interface EexCommandParameter {tag:number;value:number|Uint8Array;}
export interface EexCommand {
  offset:number;
  opcode:number;
  parameters:EexCommandParameter[];
  required?:number[];
  forbidden?:number[];
  condition?:EexCommand;
  body?:EexCommand[];
}
export interface EexBranchProgram {predicates:EexCommand[];body:EexCommand[];bodyOffset:number;bodySize:number;}

type HandlerRow={opcode:number;parameter_tags:string};
const handlers=handlerSemantics as HandlerRow[];
const parameterTags=new Map(handlers.map(row=>[
  Number(row.opcode),
  String(row.parameter_tags??'').trim().split(/\s+/).filter(Boolean).map(Number)
]));

const commandFormats:Record<number,number[]>={
  2:[5],3:[],4:[38],6:[46,4,...Array(5).fill(56),...Array(5).fill(57)],7:[],8:[46],9:[4],10:[],11:[4,39],12:[],13:[],
  14:[],15:[18],16:[],17:[55],18:[5,2],19:[4],20:[5],21:[2,2,5],
  22:[5],23:[5],24:[5],25:[5],26:[5],27:[2,39],28:[],29:[],30:[],
  31:[4,4],32:[74],33:[4,4,16,38,38],34:[27],35:[30,4],36:[9],
  37:[2,4,4],38:[2,4,4,4,4],39:[45,12,26,28,21],40:[54],41:[2,4,4],
  42:[2,4,4],43:[2],44:[5,38,38,38],45:[2],46:[2,2,38],47:[],
  48:[2,4,4,43,13],49:[44,2,4,4,4,4,3],50:[64,2,4,4,4,43],
  51:[2,13,43],52:[2,13],53:[2,19],54:[2,35,4,36],55:[40,4,36],56:[2,35,52,4],
  57:[2,4],58:[40,52,4],59:[2,14,62],60:[2,14,58],61:[23,73,38,2],62:[2,59,73,60,73,61],
  63:[4,36],64:[72],65:[3,4,36,63,4,4,4,4],66:[],67:[],68:[],69:[38,38,4,62,50,2,50,2,71,34],
  70:Array.from({length:20},()=>[2,38,4,4,43,62,69,7,2,4,4]).flat(),
  71:Array.from({length:80},()=>[2,38,38,4,4,43,62,69,7,2,4,4]).flat(),
  72:[2,59,73,60,73,61],73:[],74:[4,56,56,56,56,56,57,57,57,57,57],
  75:[4,4,4,43,38],76:[64,2,4],77:[65,2,4,4,4,4,4,3,47,24,48,4,4],
  78:[44,2,4,4,4,4,3,7,2,4,4],79:[2,2,43,38,38,38],80:[2,70,38,38],
  81:[],82:[2,3],83:[44,2,4,4,4,4,3,38],84:[],85:[64,2,4,4,4,43],
  86:[71],87:[34],88:[66,67,68,4,4,38,38],
  89:[4,23,73,23,73,23,73,38],90:[],91:[4,4,4,4,38],92:[2],93:[52,4],94:[2,2],95:[],
  96:[38,5,76],97:[],98:[38],99:[38,5,38],100:[38,76],101:[38,77,38],
  102:[38,78,38],103:[4,5],104:[2,2],105:[5],106:[],107:[4,4,75,38]
};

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

export function readEexInstruction(data:Uint8Array,cursor:{pos:number;end:number}):EexCommand{
  if(cursor.pos+2>cursor.end)throw new RangeError('Truncated EEX opcode');
  const offset=cursor.pos;
  const opcode=nativeReadEexWord(data,cursor);
  if(opcode===0)return {offset,opcode,parameters:[]};
  if(opcode===5){
    const requiredCount=Number(nativeReadEexParameter(data,cursor,53));
    const required:number[]=[];
    for(let index=0;index<requiredCount;index++)required.push(nativeReadEexWord(data,cursor));
    const forbiddenCount=Number(nativeReadEexParameter(data,cursor,53));
    const forbidden:number[]=[];
    for(let index=0;index<forbiddenCount;index++)forbidden.push(nativeReadEexWord(data,cursor));
    return {offset,opcode,parameters:[],required,forbidden};
  }
  const formats=commandFormats[opcode];
  if(!formats)throw new Error(`Unsupported EEX opcode ${opcode} at 0x${offset.toString(16)}`);
  const parameters=formats.map(tag=>({tag,value:nativeReadEexParameter(data,cursor,tag)}));
  return {offset,opcode,parameters};
}

/** Recursive block format consumed by 0x4105A8 and 0x41084E. */
export function parseEexBlock(data:Uint8Array,start:number,end:number,depth=0):EexCommand[]{
  if(depth>128)throw new Error('Unreasonable EEX block nesting');
  const cursor={pos:start,end};
  const nodes:EexCommand[]=[];
  while(cursor.pos<end){
    const offset=cursor.pos;
    const opcode=nativeReadEexWord(data,cursor);
    if(opcode===0){nodes.push({offset,opcode,parameters:[]});return nodes;}
    if(opcode===1){
      const condition=readEexInstruction(data,cursor);
      const size=nativeReadEexWord(data,cursor);
      const childStart=cursor.pos,childEnd=childStart+size;
      if(childEnd>end)throw new RangeError('EEX conditional body exceeds parent');
      const body=parseEexBlock(data,childStart,childEnd,depth+1);
      nodes.push({offset,opcode,parameters:[],condition,body});
      cursor.pos=childEnd;
      continue;
    }
    cursor.pos=offset;
    nodes.push(readEexInstruction(data,cursor));
  }
  return nodes;
}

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
  const commands=parseEexBlock(data,start,Math.min(end,data.length));
  if(commands.length>limit)throw new Error('EEX command limit exceeded');
  return commands;
}

function readEexStateI32(bytes:Uint8Array,offset:number):number{
  return new DataView(
    bytes.buffer,bytes.byteOffset+offset,4
  ).getInt32(0,true);
}

function writeEexStateU32(
  bytes:Uint8Array,offset:number,value:number
):void{
  new DataView(
    bytes.buffer,bytes.byteOffset+offset,4
  ).setUint32(0,value>>>0,true);
}

/**
 * Original 0x4100A1 interpreter predicate/layout selection.
 *
 * A pending +0x10 word is retried through vtable +0x0C. Otherwise the row
 * count at +0x18 is read, each row runs vtable +0x08 until result three, and
 * the first five state dwords are snapshotted only when every stop code is one
 * or three. Invalid snapshot coordinates reject the layout; otherwise the
 * snapshot is committed and 0x42B510 is called on both exits.
 */
export const nativeSelectEexBranch=defineNativeFunction(
  {
    address:'0x004100A1',name:'FUN_004100A1',
    evidence:
      'docs/native-main/pseudocode/004100a1.c; vtable 0x00486610 and ' +
      '0x00492F90 live state snapshot'
  },
  (
    state:{bytes:Uint8Array},host:NativeScriptQueueHost
  ):0|1=>{
    if((readEexStateI32(state.bytes,0x10)&0xffff)===0xffff){
      if(readEexStateI32(state.bytes,0x28)===0)return 0;
      if(readEexStateI32(state.bytes,0x2c)!==0)return 0;
      nativeUpdateInterpreterRow(state);
      const count=nativeReadInterpreterWord40fce2(state)&0xffff;
      writeEexStateU32(state.bytes,0x24,count);
      const snapshot=Uint32Array.of(
        0xffffffff,0xffffffff,0,0x0000ffff,0xffffffff
      );
      for(let index=0;index<count;index++){
        nativeReadInterpreterRows40fba9(state,index);
        if(readEexStateI32(state.bytes,0x34)!==0){
          nativeReadInterpreterWord40fce2(state);
        }
        nativeReadInterpreterWord40fce2(state);
        let select=true;
        let result:number;
        do{
          result=host.nextState()|0;
          if(result===0||result===1){
            select=select&&result===1;
          }
        }while(result!==3);
        if(select){
          for(let word=0;word<snapshot.length;word++){
            snapshot[word]=new DataView(
              state.bytes.buffer,
              state.bytes.byteOffset+4+word*4,
              4
            ).getUint32(0,true);
          }
        }
      }
      if(
        (snapshot[0]!|0)<0
        ||(snapshot[1]!|0)<0
      ){
        host.clearInterpreter();
        return 0;
      }
      for(let word=0;word<snapshot.length;word++){
        writeEexStateU32(
          state.bytes,4+word*4,snapshot[word]!
        );
      }
      host.clearInterpreter();
      return 1;
    }
    if(host.noAction()===0){
      const view=new DataView(
        state.bytes.buffer,state.bytes.byteOffset+0x10,4
      );
      view.setUint16(0,0xffff,true);
      return 1;
    }
    return 0;
  }
);

/** High-level predicate model used by already-decoded scenario branches. */
export function selectEexBranchModel(
  predicates:number[][],choice:number
):{selected:number|undefined;flags:boolean[]}{
  const flags=predicates.map(values=>values.every(value=>value===choice));
  let selected=-1;
  for(let index=0;index<flags.length;index++)if(flags[index])selected=index;
  return {selected:selected<0?undefined:selected,flags};
}

/** Layout consumed by 0x4100A1: predicates, zero terminator, body length, body. */
export function parseEexBranchProgram(data:Uint8Array,branch:EexBranch,limit=10000):EexBranchProgram{
  const end=branch.payloadOffset+branch.size;
  const cursor={pos:branch.payloadOffset,end};
  const predicates:EexCommand[]=[];
  while(cursor.pos<end){
    const node=readEexInstruction(data,cursor);
    predicates.push(node);
    if(node.opcode===0)break;
  }
  const terminator=predicates.at(-1);
  if(!terminator||terminator.opcode!==0)throw new Error('EEX branch predicate list is not terminated');
  const lengthOffset=cursor.pos;
  if(lengthOffset+2>end)throw new RangeError('EEX branch body length is truncated');
  const bodySize=data[lengthOffset]|(data[lengthOffset+1]<<8);
  const bodyOffset=lengthOffset+2;
  if(bodyOffset+bodySize>end)throw new RangeError('EEX branch body exceeds its payload');
  const body=parseEexBlock(data,bodyOffset,bodyOffset+bodySize);
  if(body.length>limit)throw new Error('EEX command limit exceeded');
  return {predicates,body,bodyOffset,bodySize};
}

/** Parses only the branch predicate list and stops before the event body. */
export function parseEexPredicates(data:Uint8Array,branch:EexBranch,limit=1000):EexCommand[]{
  const end=branch.payloadOffset+branch.size;
  const cursor={pos:branch.payloadOffset,end};
  const predicates:EexCommand[]=[];
  while(cursor.pos<end){
    const node=readEexInstruction(data,cursor);
    predicates.push(node);
    if(node.opcode===0)return predicates;
    if(predicates.length>limit)throw new Error('EEX predicate limit exceeded');
  }
  throw new Error('EEX predicate list is not terminated');
}

export function decodeEexText(value:number|Uint8Array):string{
  if(typeof value==='number')return '';
  return new TextDecoder('gbk').decode(nativeCopyEexText(value));
}

/**
 * Original 0x4179A5: copies a NUL-terminated native text run and stops at the
 * control boundary `\n&`. Character bytes are left untouched for the host's
 * GBK decoder.
 */
export const nativeCopyEexText=defineNativeFunction(
  {
    address:'0x004179A5',
    name:'FUN_004179a5',
    evidence:'docs/native-main/pseudocode/004179a5.c'
  },
  (value:Uint8Array):Uint8Array=>{
    const output:number[]=[];
    let cursor=0;
    while(cursor<value.length&&value[cursor]!==0){
      if(value[cursor]<0x20){
        if(value[cursor]===0x0a&&value[cursor+1]===0x26)break;
        output.push(value[cursor++]);
      }else{
        output.push(value[cursor]);
        if(cursor+1<value.length)output.push(value[cursor+1]);
        cursor+=2;
      }
    }
    return Uint8Array.from(output);
  }
);

