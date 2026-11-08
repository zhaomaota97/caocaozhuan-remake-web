import {readFileSync} from 'node:fs';
import {describe,expect,it,vi} from 'vitest';
import itemCategories from '../../data/rules/item-categories.json';
import terrainMovement from '../../data/rules/terrain-movement.json';
import classMovement from '../../data/rules/class-movement.json';
import save from '../../data/saves/slot-08.json';
import {
  nativeMovementCosts,nativeMovementSearch438308,nativeStopsExpansion,
  type CostActor
} from '../../src/native/functions/costs';
import {nativeMovementBudget} from '../../src/native/functions/budget';
import {
  nativeExpandMovementBudget,nativeMovementPath
} from '../../src/native/functions/path';
import {nativeCameraSteps} from '../../src/native/functions/camera';
import {
  nativeAdvanceMapPosition,nativeMovementCameraStep
} from '../../src/native/functions/movement';
import {
  nativeMapOccupancyAt,nativeMapTerrainAt,nativeTerrainRelationClass
} from '../../src/native/functions/movement';

interface SavedCostActor extends CostActor {id:string;nativeMovementCosts:number[];}

const actors=save.actors.map(actor=>({
  ...actor,
  slot:Number(actor.id.match(/^unit-(\d+)$/)?.[1])
})) as unknown as SavedCostActor[];

function actorAt(slot:number):SavedCostActor{
  const actor=actors.find(row=>row.slot===slot);
  if(!actor)throw new Error(`Missing actor slot ${slot}`);
  return actor;
}

describe('native movement path and costs',()=>{
  it('keeps 0x438308 propagation when target equals origin',()=>{
    const actor:CostActor={
      slot:3,x:2,y:2,classId:0,statusFlags:0,movementTier:0,
      equipmentSlots:[],affiliationByte04:0
    };
    const mainMap=new Uint8Array(0x12c0+25);
    mainMap.fill(0xff,0xc80,0xc80+25);
    const result=nativeMovementSearch438308({
      width:5,height:5,terrain:new Array(25).fill(0),actors:[actor],actor,
      items:itemCategories as any,terrainTable:terrainMovement as any,
      classTable:classMovement as any,budget:4,flags:0,
      origin:{x:2,y:2},target:{x:2,y:2},restrictionMode:0,actorFlags:0,
      mainMap,scoreMap:new Uint8Array(0x640+25)
    });
    expect(result.costs[2+2*5]).toBe(0);
    expect(result.costs[2+1*5]).toBe(1);
    expect(result.costs[2+0*5]).toBe(2);
    expect(result.costs[2+3*5]).toBe(1);
  });

  it('resolves 0x437D59 neighbours through 0x435884 and actor byte +4',()=>{
    const actor:CostActor={
      slot:60,x:0,y:0,classId:0,statusFlags:0,movementTier:0,
      equipmentSlots:[],affiliationByte04:0
    };
    const occupant:CostActor={
      slot:50,x:1,y:0,classId:0,statusFlags:0,movementTier:0,
      equipmentSlots:[],affiliationByte04:0x23
    };
    const actors=[actor,occupant];
    expect(nativeStopsExpansion(
      3,1,actors,actor,0,itemCategories,{
        occupancyAt:()=>50,actorBySlot:slot=>actors.find(row=>row.slot===slot)
      }
    )).toBe(true);

    // Slot ranges are not affiliation: the occupied marker, not actor-array
    // order or actor coordinates, decides which actor 0x406710 receives.
    const friendly={...occupant,slot:51,affiliationByte04:0};
    expect(nativeStopsExpansion(
      3,1,[actor,occupant,friendly],actor,0,itemCategories,{
        occupancyAt:()=>51,
        actorBySlot:slot=>[actor,occupant,friendly].find(row=>row.slot===slot)
      }
    )).toBe(false);
    expect(nativeStopsExpansion(
      3,1,[actor,occupant,friendly],actor,0,itemCategories,{
        occupancyAt:()=>0xff,actorBySlot:()=>undefined
      }
    )).toBe(false);
  });

  it('reads occupancy and terrain through native map bounds',()=>{
    const occupancy=Uint8Array.from({length:12},(_,index)=>index===5?0x80:index);
    const terrain=Uint8Array.from({length:12},(_,index)=>index+0x20);
    expect(nativeMapOccupancyAt(2,1,4,3,occupancy)).toBe(6);
    expect(nativeMapOccupancyAt(1,1,4,3,occupancy)).toBe(0xff);
    expect(nativeMapOccupancyAt(4,1,4,3,occupancy)).toBe(0xff);
    expect(nativeMapTerrainAt(2,1,4,3,terrain)).toBe(0x26);
    expect(nativeMapTerrainAt(0,3,4,3,terrain)).toBe(0xff);
  });

  it('expands the 0x438178 movement budget in native direction order',()=>{
    const makeHost=()=>{
      const battleRecords:Array<{bytes:Uint8Array}>=
        Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
      new DataView(battleRecords[3].bytes.buffer).setUint32(0,10,true);
      battleRecords[3].bytes[6]=1;
      battleRecords[3].bytes[7]=1;
      const character={bytes:new Uint8Array(0x2c)};
      character.bytes[0x2b]=0;
      const movementTable=new Uint8Array(0x1b*0x3c);
      const actorTableRecord={bytes:new Uint8Array(0x3c)};
      actorTableRecord.bytes[0x1e]=0;
      return {
        width:5,
        height:5,
        terrain:new Uint8Array(25),
        occupancy:new Uint8Array(25).fill(0xff),
        movementTable,
        budgetMap:new Uint8Array(25),
        battleRecords,
        characterRecord:()=>character,
        actorTableRecord:()=>actorTableRecord
      };
    };

    const host=makeHost();
    nativeExpandMovementBudget({x:1,y:1},9,3,host);
    expect([...host.budgetMap]).toEqual([
      0,0,0,0,0,
      0,9,0,0,0,
      0,0,0,0,0,
      0,0,0,0,0,
      0,0,0,0,0
    ]);

    const expanded=makeHost();
    nativeExpandMovementBudget({x:1,y:1},10,3,expanded);
    expect(expanded.budgetMap[1]).toBe(9);
    expect(expanded.budgetMap[5]).toBe(9);
    expect(expanded.budgetMap[6]).toBe(10);
    expect(expanded.budgetMap[7]).toBe(9);
    expect(expanded.budgetMap[11]).toBe(9);

    const belowThreshold=makeHost();
    nativeExpandMovementBudget({x:1,y:1},8,3,belowThreshold);
    expect(belowThreshold.budgetMap.every(value=>value===0)).toBe(true);
  });

  it('charges the actor origin but skips a different occupied cell',()=>{
    const battleRecords:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    new DataView(battleRecords[3].bytes.buffer).setUint32(0,10,true);
    battleRecords[3].bytes[6]=1;
    battleRecords[3].bytes[7]=1;
    const host={
      width:5,
      height:5,
      terrain:new Uint8Array(25),
      occupancy:new Uint8Array(25).fill(0xff),
      movementTable:new Uint8Array(0x1b*0x3c),
      budgetMap:new Uint8Array(25),
      battleRecords,
      characterRecord:()=>({bytes:new Uint8Array(0x2c)}),
      actorTableRecord:()=>({bytes:new Uint8Array(0x3c)})
    };
    host.occupancy[6]=3;
    nativeExpandMovementBudget({x:1,y:1},9,3,host);
    expect(host.budgetMap[6]).toBe(9);

    host.budgetMap.fill(0);
    battleRecords[3].bytes[6]=2;
    battleRecords[3].bytes[7]=2;
    nativeExpandMovementBudget({x:1,y:1},9,3,host);
    expect(host.budgetMap[6]).toBe(0);
  });

  it('uses actor-cell adaptation when charging a propagated target cell',()=>{
    const battleRecords:Array<{bytes:Uint8Array}>=
      Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    new DataView(battleRecords[3].bytes.buffer).setUint32(0,10,true);
    battleRecords[3].bytes[6]=1;
    battleRecords[3].bytes[7]=1;
    const actorTableRecord={bytes:new Uint8Array(0x3c)};
    actorTableRecord.bytes[0]=10;
    actorTableRecord.bytes[1]=0xff;
    const host={
      width:3,height:2,
      terrain:Uint8Array.of(0,0,1,0,0,0),
      occupancy:new Uint8Array(6).fill(0xff),
      movementTable:new Uint8Array(0x1b*0x3c),
      budgetMap:new Uint8Array(6),
      battleRecords,
      characterRecord:()=>({bytes:new Uint8Array(0x2c)}),
      actorTableRecord:()=>actorTableRecord
    };
    nativeExpandMovementBudget({x:2,y:1},9,3,host);
    expect(host.budgetMap[2+1*3]).toBe(9);
  });

  it('resolves 0x4351C0 terrain through the 0x435182 relation predicate',()=>{
    const terrain=Uint8Array.from({length:9},(_,index)=>
      index===4?0x13:index
    );
    expect(nativeTerrainRelationClass({
      x:1,y:1,width:3,height:3,terrain
    })).toBe(1);
    expect(nativeTerrainRelationClass({
      x:3,y:1,width:3,height:3,terrain
    })).toBe(0);
  });

  it('reconstructs every saved actor movement cost map',()=>{
    for(const actor of actors){
      const costs=nativeMovementCosts({
        width:save.width,height:save.height,terrain:save.terrain,
        actors,actor,items:itemCategories,terrainTable:terrainMovement,classTable:classMovement
      });
      expect(costs,`slot ${actor.slot}`).toEqual(actor.nativeMovementCosts);
    }
  });

  it('reconstructs every saved map through the full 0x438308 search',()=>{
    for(const actor of actors){
      const cells=save.width*save.height;
      const mainMap=new Uint8Array(0x12c0+cells).fill(0xff);
      mainMap.set(save.terrain,0x640);
      for(const occupant of actors){
        mainMap[0xc80+occupant.y*save.width+occupant.x]=
          occupant.slot&0xff;
      }
      const result=nativeMovementSearch438308({
        width:save.width,height:save.height,terrain:save.terrain,
        actors,actor,items:itemCategories,terrainTable:terrainMovement,
        classTable:classMovement,
        budget:nativeMovementBudget(
          actor,itemCategories,classMovement
        ),
        flags:0,
        origin:{x:actor.x,y:actor.y},
        target:{x:0xff,y:0xff},
        restrictionMode:1,
        actorFlags:0,
        mainMap,scoreMap:new Uint8Array(0x640+cells)
      });
      expect(result.result,`slot ${actor.slot}`).toBe(0xff);
      expect([...result.costs],`slot ${actor.slot}`)
        .toEqual(actor.nativeMovementCosts);
    }
  });

  it('preserves 0x438308 target hit, status hit and score-call order',()=>{
    const actor:CostActor & {id:string}={
      id:'actor',slot:0,x:0,y:0,classId:0,statusFlags:0,
      movementTier:0,equipmentSlots:[]
    };
    const actors=[actor];
    const makeMaps=()=>{
      const cells=9;
      const mainMap=new Uint8Array(0x12c0+cells).fill(0xff);
      mainMap.fill(0,0x12c0,0x12c0+cells);
      mainMap.set(new Uint8Array(9),0x640);
      mainMap[0xc80]=0;
      return{mainMap,scoreMap:new Uint8Array(0x640+cells).fill(0xff)};
    };
    const base={
      width:3,height:3,terrain:[0,0,0,0,0,0,0,0,0],
      actors,actor,items:itemCategories,terrainTable:terrainMovement,
      classTable:classMovement,budget:4,flags:2,
      origin:{x:0,y:0},target:{x:2,y:0},restrictionMode:1,
      actorFlags:0
    };
    const reach=makeMaps();
    const reachResult=nativeMovementSearch438308({
      ...base,...reach,
      mainMap:Uint8Array.from(reach.mainMap)
    });
    expect(reachResult.result).toBe(1);

    const status=makeMaps();
    status.scoreMap[1]=5;
    // The +0x640 danger layer must not be mistaken for the flags-8 target map.
    status.scoreMap[0x640+1]=7;
    const statusResult=nativeMovementSearch438308({
      ...base,...status,target:{x:2,y:2},flags:8,
      actorStatus:slot=>slot===5?2:1
    });
    expect(statusResult.result).toBe(5);

    const scored=makeMaps();
    const calls:number[]=[];
    nativeMovementSearch438308({
      ...base,...scored,
      budget:2,flags:4,restrictionMode:0,
      actorFlags:0,
      scoreCell:(x,y)=>calls.push(y*3+x)
    });
    expect(calls).toEqual([0,1,3,2,4,6]);
  });

  it('normalizes occupancy markers above 0x72 to free cells',()=>{
    const actor:CostActor={
      slot:0,x:1,y:1,classId:0,statusFlags:0,movementTier:0,
      equipmentSlots:[],affiliationByte04:0
    };
    const cells=9;
    const mainMap=new Uint8Array(0x12c0+cells).fill(0xff);
    mainMap.set(new Uint8Array(cells),0x640);
    mainMap[0xc80+4]=0;
    mainMap[0xc80+5]=0x80;
    const result=nativeMovementSearch438308({
      width:3,height:3,terrain:Array(9).fill(0),actors:[actor],actor,
      items:itemCategories,terrainTable:terrainMovement,
      classTable:classMovement,budget:2,flags:0,
      origin:{x:1,y:1},target:{x:0xff,y:0xff},restrictionMode:0,
      actorFlags:0,mainMap,scoreMap:new Uint8Array(0x640+cells)
    });
    expect(result.costs[5]).toBe(1);
  });

  it('matches all 933 captured path direction sequences',()=>{
    const fixture=JSON.parse(readFileSync('tests/fixtures/native-movement-paths.json','utf8'));
    expect(fixture.rows).toHaveLength(933);
    for(const row of fixture.rows){
      const actor=actorAt(row.slot);
      expect(nativeMovementPath(save.width,save.height,actor.nativeMovementCosts,actors,actor,
        row.target[0],row.target[1],itemCategories),JSON.stringify(row)).toEqual(row.directions);
    }
  });

  it('runs 0x438178 fallback when 0x437E2E cannot reach its target',()=>{
    const actor:CostActor & {id:string}={
      id:'actor',slot:3,x:0,y:0,classId:0,statusFlags:0,
      movementTier:3,equipmentSlots:[]
    };
    const calls:Array<{point:{x:number;y:number};amount:number;slot:number}>=[];
    const path=nativeMovementPath(
      3,3,[255,255,255,255,0,255,255,255,255],[actor],actor,1,1,
      itemCategories,{
        fallback:true,occupancyAt:()=>0xff,
        expandBudget:(point,amount,slot)=>calls.push({point,amount,slot})
      }
    );
    expect(path).toEqual([]);
    expect(calls).toEqual([{point:{x:1,y:1},amount:10,slot:3}]);
  });
});

describe('native camera stepping',()=>{
  it('preserves 0x4359F5 eight-direction map advances and bounds',()=>{
    const state={initialized:false,x:0,y:0};
    const initialize=vi.fn();
    const input={x:4,y:5};
    expect(nativeAdvanceMapPosition(
      state,input,0,20,20,{initialize}
    )).toMatchObject({x:4,y:4});
    expect(initialize).toHaveBeenCalledOnce();
    expect(nativeAdvanceMapPosition(
      state,input,5,20,20,{initialize}
    )).toMatchObject({x:5,y:6});
    expect(nativeAdvanceMapPosition(
      state,{x:19,y:19},5,20,20,{initialize}
    )).toMatchObject({x:0xff,y:20});
    expect(initialize).toHaveBeenCalledOnce();
  });

  it('advances at most four tiles per axis per commit',()=>{
    expect(nativeCameraSteps({x:0,y:0},{x:10,y:9})).toEqual([
      {x:3,y:3},{x:5,y:5},{x:7,y:7},{x:8,y:8},{x:9,y:9},{x:10,y:9}
    ]);
  });

  it('scrolls movement only when a viewport edge is crossed',()=>{
    const base={
      cameraX:2*0x30,cameraY:2*0x30,viewportWidth:4*0x30,
      viewportHeight:4*0x30,mapWidth:20,mapHeight:32
    };
    expect(nativeMovementCameraStep({
      ...base,actorX:4,actorY:4,direction:1
    }).scroll).toBeUndefined();
    expect(nativeMovementCameraStep({
      ...base,actorX:5,actorY:3,direction:1
    }).scroll).toEqual({x:3,y:2,mode:0});
    expect(nativeMovementCameraStep({
      ...base,actorX:3,actorY:5,direction:2
    }).scroll).toEqual({x:2,y:3,mode:0});
    expect(nativeMovementCameraStep({
      ...base,actorX:2,actorY:3,direction:3
    }).scroll).toEqual({x:1,y:2,mode:0});
    expect(nativeMovementCameraStep({
      ...base,actorX:3,actorY:2,direction:0
    }).scroll).toEqual({x:2,y:1,mode:0});
  });
});

