import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import itemCategories from '../data/rules/item-categories.json';
import {
  nativeStopsExpansion,type CostActor
} from '../src/native/functions/costs';

interface Capture {
  mapId:number;
  mapWidth:number;
  mapHeight:number;
  actors:string[];
  characterRecords:Record<string,number[]>;
  occupancy:number[];
  terrain:number[];
  movementStops:Array<{slot:number;unitId:number;blocked:number[]}>;
}

const scenarios=process.argv.slice(2).map(Number);
const rows:Array<{
  scenario:number;mapId:number;actors:number;
  differingActors:number;differingCells:number;
  firstDifferences:Array<Record<string,number>>;
}>= [];
for(const scenario of scenarios.length
  ?scenarios:Array.from({length:57},(_,index)=>index+1)){
  const name=`S_${String(scenario).padStart(2,'0')}`;
  const capture=JSON.parse(readFileSync(
    `analysis/native-movement-matrix/${name}.json`,'utf8'
  )) as Capture;
  const bytes=(hex:string)=>Uint8Array.from(
    hex.match(/../g)??[],value=>Number.parseInt(value,16)
  );
  const actorRecords=capture.actors.map(bytes);
  const actors:CostActor[]=actorRecords.flatMap((record,slot)=>{
    const unitId=new DataView(
      record.buffer,record.byteOffset,record.byteLength
    ).getUint32(0,true);
    const character=capture.characterRecords[String(unitId)];
    if(unitId===0xffff||unitId>=512||!character)return [];
    return[{
      slot,x:record[6]!,y:record[7]!,classId:character[0x2b]!,
      statusFlags:record[0x1e]!,movementTier:record[0x1d]!,
      affiliationByte04:record[4]!,
      equipmentSlots:[0,1,2].map(index=>({
        slot:index,itemId:character[0x2e+index*3]!,
        byte1:character[0x2f+index*3]!,
        byte2:character[0x30+index*3]!
      }))
    }];
  });
  let differingActors=0,differingCells=0;
  const firstDifferences:Array<Record<string,number>>=[];
  const occupied=new Map<number,CostActor>();
  for(const actor of actors)occupied.set(actor.slot,actor);
  const context={
    occupancyAt:(x:number,y:number)=>
      capture.occupancy[y*capture.mapWidth+x],
    actorBySlot:(slot:number)=>occupied.get(slot)
  };
  for(const native of capture.movementStops){
    const actor=actors.find(row=>row.slot===native.slot);
    if(!actor)throw new Error(`${name} slot ${native.slot} has no cost actor`);
    const nativeBlocked=new Set(native.blocked);
    const stride=capture.mapWidth*capture.mapHeight;
    let actorDifferences=0;
    for(let index=0;index<stride;index++){
      const web=nativeStopsExpansion(
        capture.mapWidth,capture.mapHeight,actors,actor,index,
        itemCategories as any,context
      )?1:0;
      const expected=nativeBlocked.has(index)?1:0;
      if(web!==expected){
        actorDifferences++;
        if(firstDifferences.length<32)firstDifferences.push({
          slot:native.slot,index,native:expected,web
        });
      }
    }
    if(actorDifferences){differingActors++;differingCells+=actorDifferences;}
  }
  const row={
    scenario,mapId:capture.mapId,actors:capture.movementStops.length,
    differingActors,differingCells,firstDifferences
  };
  rows.push(row);
  console.log(JSON.stringify(row));
}

mkdirSync('analysis',{recursive:true});
writeFileSync(
  'analysis/native-movement-matrix-validation.json',
  `${JSON.stringify({
    scenarios:rows.length,
    passed:rows.every(row=>row.differingActors===0&&row.differingCells===0),
    rows
  },null,2)}\n`,
  'utf8'
);
if(rows.some(row=>row.differingActors!==0||row.differingCells!==0)){
  throw new Error('Native movement matrix differs from the recovered rules');
}
