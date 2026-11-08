import {readFileSync} from 'node:fs';

const values=new Map();
const args=process.argv.slice(2);
for(let index=0;index<args.length;index++){
  const key=args[index];
  if(!key?.startsWith('--'))continue;
  values.set(key.slice(2),args[++index]??'');
}

const webPath=values.get('web')??'analysis/r01-s01-web-state-loaded.json';
const nativePath=values.get('native')??(
  'analysis/live-startup-20261101-080733/events.jsonl'
);
const seconds=Number(values.get('seconds')??455);
const readyBoundary=values.has('ready');
const web=JSON.parse(readFileSync(webPath,'utf8'));
let native;
for(const line of readFileSync(nativePath,'utf8').split(/\r?\n/)){
  if(!line)continue;
  const event=JSON.parse(line);
  if(readyBoundary&&event.event==='campaign-player-ready'
    &&typeof event.actorTable==='string'){
    const source=Uint8Array.from(
      event.actorTable.match(/../g)??[],
      value=>Number.parseInt(value,16)
    );
    native={seconds:0,actors:Array.from({length:0x73},(_,slot)=>{
      const offset=slot*0x24;
      const u32=at=>(source[offset+at]|(source[offset+at+1]<<8)
        |(source[offset+at+2]<<16)|(source[offset+at+3]<<24))>>>0;
      return{
        slot,
        unitId:source[offset]|(source[offset+1]<<8),
        status:source[offset+0x0c],flags:source[offset+0x0d],
        actionMode:source[offset+0x0e],direction:source[offset+0x0f],
        x:source[offset+6],y:source[offset+7],
        hp:u32(0x10),mp:u32(0x14),statusFlags:source[offset+0x1e]
      };
    }).filter(actor=>actor.status!==0)};
    break;
  }
  if(
    Array.isArray(event.actors)
    &&event.seconds>=seconds
    &&event.actors.length>=30
  ){
    native=event;
    break;
  }
}
if(!native)throw new Error(
  `No active native actor snapshot at or after second ${seconds}`
);

const bytes=Uint8Array.from(web.actors);
const fieldOffsets={
  unitId:0,status:0x0c,flags:0x0d,actionMode:0x0e,direction:0x0f,
  x:6,y:7,hp:0x10,mp:0x14,statusFlags:0x1e
};
const u32=(source,offset)=>
  (source[offset]|(source[offset+1]<<8)
    |(source[offset+2]<<16)|(source[offset+3]<<24))>>>0;
const decode=(source,slot)=>{
  const offset=slot*0x24;
  return {
    slot,
    unitId:source[offset]|(source[offset+1]<<8),
    status:source[offset+fieldOffsets.status],
    flags:source[offset+fieldOffsets.flags],
    actionMode:source[offset+fieldOffsets.actionMode],
    direction:source[offset+fieldOffsets.direction],
    x:source[offset+fieldOffsets.x],
    y:source[offset+fieldOffsets.y],
    hp:u32(source,offset+fieldOffsets.hp),
    mp:u32(source,offset+fieldOffsets.mp),
    statusFlags:source[offset+fieldOffsets.statusFlags]
  };
};

const nativeBySlot=new Map(native.actors.map(actor=>[actor.slot,actor]));
const comparedFields=[
  'unitId','x','y','hp','mp','status','flags','actionMode',
  'direction','statusFlags'
];
const differences=[];
for(let slot=0;slot<0x73;slot++){
  const actual=decode(bytes,slot);
  if(actual.status===0)continue;
  const expected=nativeBySlot.get(slot);
  if(!expected)continue;
  const fields={};
  for(const field of comparedFields){
    if(actual[field]!==expected[field]){
      fields[field]=[actual[field],expected[field]];
    }
  }
  if(Object.keys(fields).length)differences.push({slot,fields});
}

console.log(JSON.stringify({
  web:webPath,
  native:nativePath,
  seconds:native.seconds,
  activeWebActors:bytes.reduce((count,_value,index)=>
    index%0x24===0x0c&&bytes[index]!==0?count+1:count,0),
  activeNativeActors:native.actors.length,
  differences
},null,2));
