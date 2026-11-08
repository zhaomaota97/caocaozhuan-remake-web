import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import itemCategories from '../../data/rules/item-categories.json';
import {
  nativeStopsExpansion,type CostActor
} from '../../src/native/functions/costs';

interface Capture {
  mapWidth:number;
  mapHeight:number;
  actors:string[];
  characterRecords:Record<string,number[]>;
  occupancy:number[];
  movementStops:Array<{slot:number;unitId:number;blocked:number[]}>;
}

function capture(scenario:number):Capture{
  return JSON.parse(readFileSync(
    `analysis/native-movement-matrix/S_${String(scenario).padStart(2,'0')}.json`,
    'utf8'
  )) as Capture;
}

function hexBytes(hex:string):Uint8Array{
  return Uint8Array.from(
    hex.match(/../g)??[],value=>Number.parseInt(value,16)
  );
}

describe('native 0x437D59 per-cell movement expansion matrix',()=>{
  it.each(Array.from({length:57},(_,index)=>index+1))(
    'matches every actor/cell on S_%s',scenario=>{
      const native=capture(scenario);
      const records=native.actors.map(hexBytes);
      const actors:CostActor[]=records.flatMap((record,slot)=>{
        const unitId=new DataView(
          record.buffer,record.byteOffset,record.byteLength
        ).getUint32(0,true);
        const character=native.characterRecords[String(unitId)];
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
      const actorBySlot=new Map(actors.map(actor=>[actor.slot,actor]));
      const context={
        occupancyAt:(x:number,y:number)=>
          native.occupancy[y*native.mapWidth+x],
        actorBySlot:(slot:number)=>actorBySlot.get(slot)
      };
      let differingCells=0;
      for(const row of native.movementStops){
        const actor=actorBySlot.get(row.slot);
        if(!actor)throw new Error(`Missing S_${scenario} actor ${row.slot}`);
        const blocked=new Set(row.blocked);
        for(let index=0;index<native.mapWidth*native.mapHeight;index++){
          const web=nativeStopsExpansion(
            native.mapWidth,native.mapHeight,actors,actor,index,
            itemCategories as any,context
          );
          if(web!==blocked.has(index))differingCells++;
        }
      }
      expect(differingCells).toBe(0);
    }
  );
});
