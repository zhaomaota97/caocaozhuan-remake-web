import {readFileSync} from 'node:fs';
import {describe,expect,it,vi} from 'vitest';
import itemCategories from '../../data/rules/item-categories.json';
import terrainMovement from '../../data/rules/terrain-movement.json';
import classMovement from '../../data/rules/class-movement.json';
import save from '../../data/saves/slot-08.json';
import {nativeMovementCosts,type CostActor} from '../../src/native/functions/costs';
import {nativeMovementPath} from '../../src/native/functions/path';
import {nativeCameraSteps} from '../../src/native/functions/camera';
import {
  nativeAdvanceMapPosition,nativeMovementCameraStep
} from '../../src/native/functions/movement';
import {
  nativeMapOccupancyAt,nativeMapTerrainAt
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
  it('reads occupancy and terrain through native map bounds',()=>{
    const occupancy=Uint8Array.from({length:12},(_,index)=>index===5?0x80:index);
    const terrain=Uint8Array.from({length:12},(_,index)=>index+0x20);
    expect(nativeMapOccupancyAt(2,1,4,3,occupancy)).toBe(6);
    expect(nativeMapOccupancyAt(1,1,4,3,occupancy)).toBe(0xff);
    expect(nativeMapOccupancyAt(4,1,4,3,occupancy)).toBe(0xff);
    expect(nativeMapTerrainAt(2,1,4,3,terrain)).toBe(0x26);
    expect(nativeMapTerrainAt(0,3,4,3,terrain)).toBe(0xff);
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

  it('matches all 933 captured path direction sequences',()=>{
    const fixture=JSON.parse(readFileSync('tests/fixtures/native-movement-paths.json','utf8'));
    expect(fixture.rows).toHaveLength(933);
    for(const row of fixture.rows){
      const actor=actorAt(row.slot);
      expect(nativeMovementPath(save.width,save.height,actor.nativeMovementCosts,actors,actor,
        row.target[0],row.target[1],itemCategories),JSON.stringify(row)).toEqual(row.directions);
    }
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

