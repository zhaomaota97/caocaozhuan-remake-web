import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';

const nativePath=resolve(
  process.argv[2]
  ??'analysis/live-startup-20261104-225011/load-slot5-snapshot-scenario-objects.bin'
);
const webPath=resolve(
  process.argv[3]??'analysis/campaign-slot5-runtime-mode-audit.json'
);
const native=readFileSync(nativePath);
const web=Buffer.from(
  JSON.parse(readFileSync(webPath,'utf8')).resumedRuntime.scenarioObjects,
  'base64'
);
if(native.length<0x2000||web.length<0x2000){
  throw new Error('Slot-5 object snapshots must contain 0x2000 bytes');
}
const word=(bytes,offset)=>bytes[offset]|(bytes[offset+1]<<8);
const active=(bytes)=>Array.from({length:0x80},(_,index)=>({
  index,
  flags:word(bytes,index*0x40+0x28),
  identity:word(bytes,index*0x40+0x3a)
})).filter(row=>(row.flags&0x8000)!==0);
const nativeActive=active(native);
const webActive=active(web);
const expectedIdentities=[0x1000,0x1001,0x100c,0x1014,0x100f,0x1017,0x1013];
if(JSON.stringify(nativeActive.map(row=>row.identity))!==JSON.stringify(expectedIdentities)){
  throw new Error('Native slot-5 active identity fixture changed');
}
if(JSON.stringify(webActive.map(row=>row.identity))!==JSON.stringify(expectedIdentities)){
  throw new Error(
    `Web slot-5 active identities differ: ${webActive.map(row=>`0x${row.identity.toString(16)}`).join(',')}`
  );
}

const violations=[];
let differingBytes=0;
for(let offset=0;offset<0x2000;offset++){
  if(native[offset]===web[offset])continue;
  differingBytes++;
  const slot=Math.floor(offset/0x40);
  const field=offset%0x40;
  const hostResourceBase=slot<7&&field>=0x10&&field<=0x13;
  const previousScreenCache=slot<7&&field>=0x22&&field<=0x25;
  const inactiveStaleSlot=slot>=7&&slot<=11;
  if(!hostResourceBase&&!previousScreenCache&&!inactiveStaleSlot){
    violations.push({slot,field,native:native[offset],web:web[offset]});
  }
}
const report={differingBytes,violations,webActive};
console.log(JSON.stringify(report,null,2));
if(violations.length)process.exitCode=1;
