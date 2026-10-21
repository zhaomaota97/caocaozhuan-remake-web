import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {dirname,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const IMAGE_SCN_CNT_CODE=0x00000020;
const IMAGE_SCN_MEM_EXECUTE=0x20000000;
const FILL_BYTES=new Set([0x00,0x90,0xcc]);

function hex(value,width=8){
  return `0x${value.toString(16).padStart(width,'0')}`;
}

function readU16(buffer,offset){
  if(offset<0||offset+2>buffer.length)throw new Error(`PE read outside file at ${hex(offset)}`);
  return buffer.readUInt16LE(offset);
}

function readU32(buffer,offset){
  if(offset<0||offset+4>buffer.length)throw new Error(`PE read outside file at ${hex(offset)}`);
  return buffer.readUInt32LE(offset);
}

function decodeSectionName(buffer,offset){
  const bytes=buffer.subarray(offset,offset+8);
  const end=bytes.indexOf(0);
  return bytes.subarray(0,end<0?bytes.length:end).toString('ascii');
}

export function parsePe(buffer){
  if(buffer.length<0x40||buffer[0]!==0x4d||buffer[1]!==0x5a){
    throw new Error('Target is not an MZ executable.');
  }
  const peOffset=readU32(buffer,0x3c);
  if(readU32(buffer,peOffset)!==0x00004550){
    throw new Error('Target has no PE signature.');
  }
  const machine=readU16(buffer,peOffset+4);
  const sectionCount=readU16(buffer,peOffset+6);
  const optionalSize=readU16(buffer,peOffset+20);
  const optionalOffset=peOffset+24;
  const optionalMagic=readU16(buffer,optionalOffset);
  const format=optionalMagic===0x10b?'PE32':optionalMagic===0x20b?'PE32+':null;
  if(format===null)throw new Error(`Unsupported PE optional-header magic ${hex(optionalMagic,4)}.`);
  const imageBase=format==='PE32'
    ?readU32(buffer,optionalOffset+28)
    :Number(buffer.readBigUInt64LE(optionalOffset+24));
  const sectionTable=optionalOffset+optionalSize;

  const sections=[];
  for(let index=0;index<sectionCount;index+=1){
    const offset=sectionTable+index*40;
    if(offset+40>buffer.length)throw new Error('PE section table extends beyond the file.');
    const virtualSize=readU32(buffer,offset+8);
    const virtualAddress=readU32(buffer,offset+12);
    const rawSize=readU32(buffer,offset+16);
    const rawOffset=readU32(buffer,offset+20);
    const characteristics=readU32(buffer,offset+36);
    const rawAvailable=Math.max(0,Math.min(rawSize,buffer.length-rawOffset));
    sections.push({
      index,
      name:decodeSectionName(buffer,offset),
      virtualAddress,
      virtualSize,
      rawSize,
      rawOffset,
      rawAvailable,
      characteristics,
      executable:(characteristics&(IMAGE_SCN_CNT_CODE|IMAGE_SCN_MEM_EXECUTE))!==0,
      vaStart:imageBase+virtualAddress,
      vaRawEnd:imageBase+virtualAddress+rawAvailable,
      vaVirtualEnd:imageBase+virtualAddress+virtualSize
    });
  }

  return {
    peOffset,
    machine,
    format,
    imageBase,
    sections
  };
}

function parseTsv(text){
  const rows=text.replace(/^\uFEFF/,'').trim().split(/\r?\n/).map(line=>line.split('\t'));
  const columns=rows.shift();
  return rows.map(values=>Object.fromEntries(columns.map((column,index)=>[column,values[index]??''])));
}

function loadFunctionTable(path){
  if(path.toLowerCase().endsWith('.json')){
    return JSON.parse(readFileSync(path,'utf8')).functions;
  }
  return parseTsv(readFileSync(path,'utf8'));
}

function functionIntervals(functionTable,executableSections){
  const intervals=[];
  const outside=[];
  for(const row of functionTable){
    const start=Number.parseInt(row.address,16);
    const size=Number(row.bytes);
    const end=start+size;
    const section=executableSections.find(current=>start>=current.vaStart&&start<current.vaRawEnd);
    if(size<=0||!section||end>section.vaRawEnd){
      outside.push({
        address:hex(start),
        bytes:size,
        name:row.name,
        reason:size<=0?'non-positive size':'outside file-backed executable bytes'
      });
      continue;
    }
    intervals.push({
      start,
      end,
      address:hex(start),
      bytes:size,
      name:row.name,
      section:section.name
    });
  }
  return {intervals,outside};
}

function findOverlaps(intervals){
  const overlaps=[];
  let previous=null;
  for(const interval of [...intervals].sort((a,b)=>a.start-b.start||a.end-b.end)){
    if(previous&&interval.start<previous.end){
      overlaps.push({
        first:previous.address,
        second:interval.address,
        overlapStart:hex(interval.start),
        overlapBytes:previous.end-interval.start
      });
    }
    if(!previous||interval.end>previous.end)previous=interval;
  }
  return overlaps;
}

function assignedRanges(section,intervals){
  const clipped=intervals
    .filter(interval=>interval.section===section.name)
    .map(interval=>({
      start:Math.max(interval.start,section.vaStart),
      end:Math.min(interval.end,section.vaRawEnd)
    }))
    .filter(interval=>interval.start<interval.end)
    .sort((a,b)=>a.start-b.start||a.end-b.end);
  const merged=[];
  for(const interval of clipped){
    const previous=merged.at(-1);
    if(previous&&interval.start<=previous.end){
      if(interval.end>previous.end)previous.end=interval.end;
    }else{
      merged.push({...interval});
    }
  }
  return merged;
}

function unassignedRanges(section,assigned){
  const gaps=[];
  let cursor=section.vaStart;
  for(const interval of assigned){
    if(cursor<interval.start)gaps.push({start:cursor,end:interval.start});
    cursor=Math.max(cursor,interval.end);
  }
  if(cursor<section.vaRawEnd)gaps.push({start:cursor,end:section.vaRawEnd});
  return gaps;
}

function bytesForRange(buffer,section,start,end){
  const fileOffset=section.rawOffset+(start-section.vaStart);
  return buffer.subarray(fileOffset,fileOffset+(end-start));
}

function allFill(bytes){
  return bytes.length>0&&[...bytes].every(byte=>FILL_BYTES.has(byte));
}

function prologueCandidates(bytes,start){
  const candidates=[];
  const patterns=[
    {bytes:[0x55,0x8b,0xec],reason:'push ebp; mov ebp, esp'},
    {bytes:[0x55,0x89,0xe5],reason:'push ebp; mov ebp, esp'},
    {bytes:[0x8b,0xff,0x55,0x8b,0xec],reason:'hotpatchable standard prologue'},
    {bytes:[0xe9],reason:'relative jump thunk'},
    {bytes:[0xff,0x25],reason:'absolute indirect jump thunk'}
  ];
  for(let offset=0;offset<bytes.length;offset+=1){
    for(const pattern of patterns){
      if(offset+pattern.bytes.length>bytes.length)continue;
      if(pattern.bytes.every((byte,index)=>bytes[offset+index]===byte)){
        candidates.push({
          address:hex(start+offset),
          offset,
          reason:pattern.reason
        });
      }
    }
  }
  return candidates;
}

function sectionForva(sections,address){
  return sections.find(section=>address>=section.vaStart&&address<section.vaRawEnd);
}

function fileOffsetToVa(buffer,sections,offset){
  const section=sections.find(current=>
    offset>=current.rawOffset&&offset<current.rawOffset+current.rawAvailable
  );
  return section?section.vaStart+(offset-section.rawOffset):null;
}

function alignedPointerTargets(buffer,executableSections,allSections){
  const executableByVa=executableSections
    .map(section=>({section,start:section.vaStart,end:section.vaRawEnd}))
    .sort((a,b)=>a.start-b.start);
  const pointerXrefs=new Map();
  for(let offset=0;offset+4<=buffer.length;offset+=4){
    const value=buffer.readUInt32LE(offset);
    const target=executableByVa.find(range=>value>=range.start&&value<range.end);
    if(!target)continue;
    const current=pointerXrefs.get(value)??[];
    current.push({
      fileOffset:offset,
      address:fileOffsetToVa(buffer,allSections,offset)
    });
    pointerXrefs.set(value,current);
  }
  return pointerXrefs;
}

function directControlFlowTargets(buffer,executableSections,intervals){
  const targets=new Map();
  const assigned=intervals
    .map(interval=>({start:interval.start,end:interval.end}))
    .sort((a,b)=>a.start-b.start);
  const isAssigned=address=>{
    let low=0;
    let high=assigned.length-1;
    while(low<=high){
      const middle=(low+high)>>1;
      const interval=assigned[middle];
      if(address<interval.start)high=middle-1;
      else if(address>=interval.end)low=middle+1;
      else return true;
    }
    return false;
  };
  const add=(source,target,kind)=>{
    if(!isAssigned(source))return;
    const current=targets.get(target)??[];
    current.push({address:hex(source),kind});
    targets.set(target,current);
  };
  for(const section of executableSections){
    const bytes=buffer.subarray(section.rawOffset,section.rawOffset+section.rawAvailable);
    for(let offset=0;offset<bytes.length;offset+=1){
      const source=section.vaStart+offset;
      const opcode=bytes[offset];
      if((opcode===0xe8||opcode===0xe9)&&offset+5<=bytes.length){
        const displacement=bytes.readInt32LE(offset+1);
        add(source,source+5+displacement,opcode===0xe8?'call':'jump');
      }else if(opcode===0xeb&&offset+2<=bytes.length){
        add(source,source+2+bytes.readInt8(offset+1),'short jump');
      }else if(opcode>=0x70&&opcode<=0x7f&&offset+2<=bytes.length){
        add(source,source+2+bytes.readInt8(offset+1),'short conditional jump');
      }else if(opcode===0x0f&&offset+6<=bytes.length&&bytes[offset+1]>=0x80&&bytes[offset+1]<=0x8f){
        const displacement=bytes.readInt32LE(offset+2);
        add(source,source+6+displacement,'conditional jump');
      }
    }
  }
  return targets;
}

function preview(bytes){
  return [...bytes.subarray(0,16)].map(byte=>byte.toString(16).padStart(2,'0')).join(' ');
}

function gapClassification(bytes,executableSections,prologues,pointerTargets,directTargets){
  if(allFill(bytes))return 'fill';
  let alignedPointers=0;
  const dwordCount=Math.floor(bytes.length/4);
  for(let offset=0;offset+4<=bytes.length;offset+=4){
    if(sectionForva(executableSections,bytes.readUInt32LE(offset)))alignedPointers+=1;
  }
  if(dwordCount>0&&alignedPointers/dwordCount>=0.75)return 'pointer-table';
  const printable=[...bytes].filter(byte=>byte===0||(byte>=0x20&&byte<=0x7e)).length;
  if(printable/bytes.length>=0.9)return 'text';
  if(prologues.length||pointerTargets.length||directTargets.length)return 'code-candidate';
  return 'unknown';
}

export function auditNativeCode({exePath,exeBytes,functionTable}){
  const pe=parsePe(exeBytes);
  const executableSections=pe.sections.filter(section=>section.executable&&section.rawAvailable>0);
  const {intervals,outside}=functionIntervals(functionTable,executableSections);
  const overlaps=findOverlaps(intervals);
  const pointerTargets=alignedPointerTargets(exeBytes,executableSections,pe.sections);
  const directTargets=directControlFlowTargets(exeBytes,executableSections,intervals);
  const sections=[];
  const gaps=[];

  for(const section of executableSections){
    const assigned=assignedRanges(section,intervals);
    const unassigned=unassignedRanges(section,assigned);
    const coveredBytes=assigned.reduce((total,range)=>total+(range.end-range.start),0);
    sections.push({
      name:section.name,
      virtualAddress:hex(section.vaStart),
      fileBackedBytes:section.vaRawEnd-section.vaStart,
      coveredBytes,
      unassignedBytes:section.vaRawEnd-section.vaStart-coveredBytes,
      coveragePercent:Number((coveredBytes*100/(section.vaRawEnd-section.vaStart)).toFixed(4)),
      assignedRanges:assigned.length,
      unassignedRanges:unassigned.length
    });

    for(const gap of unassigned){
      const bytes=bytesForRange(exeBytes,section,gap.start,gap.end);
      const prologues=prologueCandidates(bytes,gap.start);
      const pointerTargetsInGap=[];
      for(let address=gap.start;address<gap.end;address+=1){
        const xrefs=pointerTargets.get(address);
        if(xrefs)pointerTargetsInGap.push({
          address:hex(address),
          xrefs:xrefs.map(xref=>({
            address:xref.address===null?null:hex(xref.address),
            fileOffset:hex(xref.fileOffset)
          }))
        });
      }
      const directTargetsInGap=[];
      for(let address=gap.start;address<gap.end;address+=1){
        const xrefs=directTargets.get(address);
        if(xrefs)directTargetsInGap.push({address:hex(address),xrefs});
      }
      const previousFunction=intervals
        .filter(interval=>interval.end<=gap.start)
        .sort((a,b)=>b.end-a.end)[0];
      const nextFunction=intervals
        .filter(interval=>interval.start>=gap.end)
        .sort((a,b)=>a.start-b.start)[0];
      const classification=gapClassification(
        bytes,
        executableSections,
        prologues,
        pointerTargetsInGap,
        directTargetsInGap
      );
      gaps.push({
        section:section.name,
        address:hex(gap.start),
        endAddress:hex(gap.end),
        bytes:gap.end-gap.start,
        fill:allFill(bytes),
        classification,
        preview:preview(bytes),
        previousFunction:previousFunction
          ?{address:previousFunction.address,name:previousFunction.name,distance:gap.start-previousFunction.end}
          :null,
        nextFunction:nextFunction
          ?{address:nextFunction.address,name:nextFunction.name,distance:nextFunction.start-gap.end}
          :null,
        prologueCandidates:prologues,
        pointerTargets:pointerTargetsInGap,
        directTargets:directTargetsInGap
      });
    }
  }

  const fileBackedBytes=sections.reduce((total,section)=>total+section.fileBackedBytes,0);
  const coveredBytes=sections.reduce((total,section)=>total+section.coveredBytes,0);
  const candidateAddresses=new Set();
  for(const gap of gaps){
    if(gap.classification!=='code-candidate')continue;
    for(const candidate of gap.prologueCandidates)candidateAddresses.add(candidate.address);
    for(const target of gap.pointerTargets)candidateAddresses.add(target.address);
    for(const target of gap.directTargets)candidateAddresses.add(target.address);
  }
  const classifications=Object.fromEntries(
    [...new Set(gaps.map(gap=>gap.classification))]
      .sort()
      .map(classification=>[
        classification,
        gaps.filter(gap=>gap.classification===classification).length
      ])
  );

  return {
    target:{
      path:exePath,
      sha256:createHash('sha256').update(exeBytes).digest('hex'),
      bytes:exeBytes.length,
      format:pe.format,
      machine:hex(pe.machine,4),
      imageBase:hex(pe.imageBase)
    },
    scope:'Ghidra function ledger compared with file-backed executable PE sections; gaps are candidates, not proven functions',
    completionClaim:false,
    functionLedger:{
      count:functionTable.length,
      executableIntervals:intervals.length,
      outsideExecutable:outside.length,
      overlaps
    },
    codeCoverage:{
      fileBackedBytes,
      coveredBytes,
      unassignedBytes:fileBackedBytes-coveredBytes,
      coveragePercent:Number((coveredBytes*100/fileBackedBytes).toFixed(4)),
      gapCount:gaps.length,
      nonFillGapCount:gaps.filter(gap=>!gap.fill).length,
      classifications,
      candidateAddressCount:candidateAddresses.size
    },
    sections,
    gaps,
    outsideExecutable:outside
  };
}

function markdown(report){
  const lines=[
    '# Native executable code-region audit',
    '',
    'This report compares the Ghidra function ledger with file-backed bytes in',
    'executable PE sections. Unassigned ranges and entries are candidates only;',
    'they are not yet claimed as native functions.',
    '',
    `- Target SHA-256: \`${report.target.sha256}\``,
    `- Ghidra functions: ${report.functionLedger.count}`,
    `- File-backed executable bytes: ${report.codeCoverage.fileBackedBytes}`,
    `- Bytes assigned to Ghidra functions: ${report.codeCoverage.coveredBytes}`,
    `- Unassigned bytes: ${report.codeCoverage.unassignedBytes}`,
    `- Ledger coverage: ${report.codeCoverage.coveragePercent}%`,
    `- Unassigned ranges: ${report.codeCoverage.gapCount} (${report.codeCoverage.nonFillGapCount} contain non-fill bytes)`,
    `- Classifications: ${Object.entries(report.codeCoverage.classifications).map(([name,count])=>`${name}=${count}`).join(', ')}`,
    `- Distinct entry candidates in code-candidate gaps: ${report.codeCoverage.candidateAddressCount}`,
    '',
    '## Sections',
    '',
    '| Section | Start | File-backed bytes | Covered | Unassigned | Coverage |',
    '|---|---:|---:|---:|---:|---:|'
  ];
  for(const section of report.sections){
    lines.push(`| ${section.name} | ${section.virtualAddress} | ${section.fileBackedBytes} | ${section.coveredBytes} | ${section.unassignedBytes} | ${section.coveragePercent}% |`);
  }
  lines.push('', '## Code-candidate gaps', '', '| Address | Bytes | Preview | Prologues | Direct xrefs | Pointer xrefs | Previous function |', '|---|---:|---|---:|---:|---:|---|');
  for(const gap of report.gaps.filter(item=>item.classification==='code-candidate').slice(0,100)){
    const previous=gap.previousFunction?`${gap.previousFunction.name} +${gap.previousFunction.distance}`:'';
    lines.push(`| ${gap.address} | ${gap.bytes} | \`${gap.preview}\` | ${gap.prologueCandidates.length} | ${gap.directTargets.length} | ${gap.pointerTargets.length} | ${previous} |`);
  }
  lines.push('', '## Non-fill gaps by classification', '', '| Classification | Count |', '|---|---:|');
  for(const [classification,count] of Object.entries(report.codeCoverage.classifications))lines.push(`| ${classification} | ${count} |`);
  lines.push(
    '',
    'The ledger can still omit functions reached only through indirect control flow,',
    'misclassified data, runtime tables, or code that Ghidra assigned to an adjacent',
    'function body. Conversely, non-fill gaps may be alignment, embedded data, or',
    'unreachable code. Resolving each candidate requires disassembly and native probes.',
    ''
  );
  return lines.join('\n');
}

function argument(name,fallback){
  const index=process.argv.indexOf(name);
  return index<0?fallback:process.argv[index+1];
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const root=resolve(import.meta.dirname,'..');
  const exePath=argument('--exe',process.env.NATIVE_EXE);
  if(!exePath)throw new Error('Pass the original executable with --exe <path> or NATIVE_EXE.');
  const functionsPath=argument('--functions',resolve(root,'data/native/function-index.json'));
  const outputPath=argument('--output',resolve(root,'data/native/native-code-region-audit.json'));
  const markdownPath=argument('--markdown',resolve(root,'docs/reverse-engineering/native-code-region-audit.md'));
  const exeBytes=readFileSync(resolve(exePath));
  const functionTable=loadFunctionTable(resolve(functionsPath));
  const report=auditNativeCode({exePath:resolve(exePath),exeBytes,functionTable});
  mkdirSync(dirname(outputPath),{recursive:true});
  mkdirSync(dirname(markdownPath),{recursive:true});
  writeFileSync(outputPath,JSON.stringify(report,null,2)+'\n');
  writeFileSync(markdownPath,markdown(report));
  console.log(`Audited ${report.functionLedger.count} functions: ${report.codeCoverage.coveredBytes}/${report.codeCoverage.fileBackedBytes} executable bytes assigned; ${report.codeCoverage.gapCount} gaps, ${report.codeCoverage.candidateAddressCount} candidates.`);
}
