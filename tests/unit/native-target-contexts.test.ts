import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import fullTargetProbe from '../../data/mappings/native-target-candidates-full.json';
import contexts from '../../data/mappings/native-target-shape-contexts.json';
import targetShapes from '../../data/rules/target-shapes.json';
import {
  nativePreferredShapeTarget,nativeRangeTargetSlots,nativeShapeTargetSlots
}
  from '../../src/native/functions/ai';

function orderedOffsets(shape:number,diagonals:number[][]){
  const cross=[[0,-1],[1,0],[0,1],[-1,0]];
  const axes=(radius:number)=>
    [[-radius,0],[radius,0],[0,-radius],[0,radius]];
  const stripeValues=[-1,0,1];
  const stripes=(radius:number)=>[
    ...stripeValues.flatMap(value=>[
      [value,-radius],[value,radius]
    ]),
    ...stripeValues.flatMap(value=>[
      [radius,value],[-radius,value]
    ])
  ];
  const third=[...diagonals,...stripes(2),...axes(3)];
  const fourth=[
    ...diagonals,...stripes(2),...stripes(3),
    [-2,-2],[2,2],[2,-2],[-2,2],...axes(4)
  ];
  const ring=(radius:number)=>{
    const points:number[][]=[];
    for(let y=-radius;y<=radius;y++){
      for(let x=-radius;x<=radius;x++){
        if(Math.abs(x)+Math.abs(y)===radius)points.push([x,y]);
      }
    }
    return points;
  };
  return ({
    0:cross,1:[...cross,...diagonals],2:[...diagonals,...axes(2)],
    3:third,4:fourth,5:[...cross,...axes(2)],
    6:[...cross,...diagonals,...axes(2)],
    7:ring(4),8:[...ring(4),...ring(5)],9:axes(2),11:[],
    12:[...cross,...third],13:[...cross,...fourth],
    14:Array.from({length:3},(_,value)=>value-1).flatMap(value=>[
      [-3,value],[3,value],[value,-3],[value,3]
    ]),
    15:Array.from({length:5},(_,value)=>value-2).flatMap(value=>[
      [value,-3],[value,3],[-3,value],[3,value]
    ])
  } as Record<number,number[][]>)[shape]??[];
}

function sv08Actors(){
  const rows=readFileSync(
    'data/mappings/battle-save-actors.csv','utf8'
  ).split(/\r?\n/).slice(1).filter(Boolean).map(line=>line.split(','));
  return rows.filter(row=>
    row[0]==='Sv08s.e5s'&&Number(row[2])!==65535
    &&Number(row[4])<20&&Number(row[5])<32&&Number(row[6])>0
    &&Number(row[8])===2
  ).map(row=>({
    slot:Number(row[1]),x:Number(row[4]),y:Number(row[5]),hp:Number(row[6])
  }));
}

function modeTargetSlots(
  actors:ReturnType<typeof sv08Actors>,actorSlot:number,mode:number,
  relation:number,directionTarget?:{x:number;y:number}
){
  const actorsByCell=new Map(
    actors.map(actor=>[`${actor.x},${actor.y}`,actor])
  );
  const result:number[]=[];
  const append=(x:number,y:number)=>{
    const target=actorsByCell.get(`${x},${y}`);
    if(!target||target.hp<=0)return;
    const same=(target.slot<35)===(actorSlot<35);
    if(relation===0?same:relation===1?!same:false)return;
    result.push(target.slot);
  };
  const actor=actors.find(row=>row.slot===actorSlot)!;
  const offsets=[[0,-1],[1,0],[0,1],[-1,0],
    [1,-1],[1,1],[-1,1],[-1,-1]];
  if(mode===1||mode===2||mode===3){
    for(const [dx,dy] of offsets.slice(0,mode===1?4:8)){
      append(actor.x+dx,actor.y+dy);
    }
    if(mode===3){
      append(actor.x+2,actor.y);append(actor.x-2,actor.y);
      append(actor.x,actor.y+2);append(actor.x,actor.y-2);
    }
  }else if(mode===4||mode===5){
    const target=directionTarget??actor;
    const dx=target.x===actor.x?0:target.x<actor.x?1:-1;
    const dy=target.y===actor.y?0:target.y<actor.y?1:-1;
    for(let step=0;step<(mode===4?1:5);step++){
      append(actor.x+dx*(step+1),actor.y+dy*(step+1));
    }
  }else if(mode===6){
    for(const [dx,dy] of offsets)append(actor.x+dx,actor.y+dy);
    for(let offset=0;offset<3;offset++){
      append(actor.x-1+offset,actor.y-2);
      append(actor.x-1+offset,actor.y+2);
    }
    for(let offset=0;offset<3;offset++){
      append(actor.x-2,actor.y-1+offset);
      append(actor.x+2,actor.y-1+offset);
    }
    append(actor.x+3,actor.y);append(actor.x-3,actor.y);
    append(actor.x,actor.y+3);append(actor.x,actor.y-3);
  }
  return result;
}

describe('native target context evidence',()=>{
  it('accounts for every returned native probe row',()=>{
    expect(contexts.artifacts).toBe(51);
    expect(contexts.totalRows).toBe(2536);
    expect(contexts.matchedRows).toBe(contexts.totalRows);
    expect(contexts.actorContexts.every(row=>row.allMatch))
      .toBe(true);
    expect(contexts.actorContexts.reduce((sum,row)=>sum+row.rows,0))
      .toBe(contexts.totalRows);
    expect(contexts.actorContexts.reduce((sum,row)=>sum+row.matched,0))
      .toBe(contexts.matchedRows);
  });

  it('covers every target shape in actor offsets zero, two and eight',()=>{
    const allShapes=Array.from({length:16},(_,shape)=>shape);
    for(const offset of [0,2,8]){
      expect(contexts.actorContexts.find(row=>row.actorOffset===offset)?.shapes)
        .toEqual(allShapes);
    }
    expect(targetShapes.shapes.map(shape=>shape.id))
      .toEqual(allShapes);
  });

  it('matches every case in the full native mode-0 matrix',()=>{
    expect(fullTargetProbe.function).toBe('0x436586');
    expect(fullTargetProbe.mode).toBe(0);
    expect(fullTargetProbe.cases).toHaveLength(2048);
    expect(fullTargetProbe.rows).toHaveLength(5834);
    expect(fullTargetProbe.total).toBe(fullTargetProbe.rows.length);
    expect(fullTargetProbe.matched).toBe(fullTargetProbe.total);
    expect(fullTargetProbe.actors).toHaveLength(32);
    const occupancy=fullTargetProbe.occupancy;
    expect(occupancy).toHaveLength(640);
    const positions=new Map<number,{x:number;y:number}>();
    for(let index=0;index<occupancy.length;index++){
      const slot=occupancy[index];
      if(slot!==0xff)positions.set(slot,{x:index%20,y:Math.trunc(index/20)});
    }
    const health=new Map(fullTargetProbe.actors.map(actor=>[actor.slot,actor.hp]));
    const firstRowByCase=new Map<number,typeof fullTargetProbe.rows[number]>();
    for(const row of fullTargetProbe.rows){
      if(!firstRowByCase.has(row.caseIndex)){
        firstRowByCase.set(row.caseIndex,row);
      }
    }
    let matchedContexts=0,matchedReturns=0;
    for(const [caseIndex,context] of fullTargetProbe.cases.entries()){
      const occupants=[...positions].map(([slot,position])=>({
        slot,x:position.x,y:position.y,
        hp:context.healthMode==='alternate-zero'&&slot%2===0
          ?0:health.get(slot)??0,
        nativeHidden:false
      }));
      const actual=nativeShapeTargetSlots(
        context.slot,{x:context.origin[0],y:context.origin[1]},
        context.shape,context.flags,(context.flags&1)!==0,
        occupants,20,32
      );
      const firstRow=firstRowByCase.get(caseIndex);
      if(!firstRow)throw new Error(`Missing native probe rows for case ${caseIndex}`);
      expect(actual,JSON.stringify(context)).toEqual(firstRow.candidates);
      matchedContexts++;
    }
    for(const row of fullTargetProbe.rows){
      expect(
        nativePreferredShapeTarget(row.candidates,row.preferred),
        JSON.stringify({caseIndex:row.caseIndex,preferred:row.preferred})
      ).toBe(row.returned);
      matchedReturns++;
    }
    expect(matchedContexts).toBe(2048);
    expect(matchedReturns).toBe(5834);
  });

  it('retains the historical partial artifacts while covering their gaps',()=>{
    expect(contexts.fullModeZeroMatrix.matchedRows)
      .toBe(contexts.fullModeZeroMatrix.rows);
    expect(contexts.actorContexts.find(row=>row.actorOffset===4)?.shapes)
      .toEqual([0,1,2,3,4,5,6,7]);
    expect(contexts.actorContexts.find(row=>row.actorOffset===6)?.shapes)
      .toEqual([0]);
  });

  it('matches all Sv08 actor, shape, faction and HP contexts statically',()=>{
    const actors=sv08Actors();
    expect(actors).toHaveLength(32);
    const diagonals=([[1,-1],[1,1],[-1,1],[-1,-1]] as number[][]);
    let contextsChecked=0;
    for(const healthMode of ['saved','alternate-zero'] as const){
      const occupants=actors.map(actor=>({
        ...actor,hp:healthMode==='alternate-zero'&&actor.slot%2===0?0:actor.hp,
        nativeHidden:false
      }));
      for(const actor of actors)for(let shape=0;shape<16;shape++){
        for(const flags of [0,1]){
          const actorFriendly=actor.slot<35;
          const expected:number[]=[];
          for(const [dx,dy] of orderedOffsets(shape,diagonals)){
            const x=actor.x+dx,y=actor.y+dy;
            if(x<0||y<0||x>=20||y>=32)continue;
            const occupant=occupants.find(row=>row.x===x&&row.y===y);
            if(!occupant||occupant.hp<=0)continue;
            if(((occupant.slot<35)===actorFriendly)===(flags===1)){
              expected.push(occupant.slot);
            }
          }
          if(shape===10){
            expected.length=0;
            for(let y=0;y<32;y++)for(let x=0;x<20;x++){
              const occupant=occupants.find(row=>row.x===x&&row.y===y);
              if(!occupant||occupant.hp<=0)continue;
              if(((occupant.slot<35)===actorFriendly)===(flags===1)){
                expected.push(occupant.slot);
              }
            }
          }
          const originOccupant=occupants.find(row=>row.slot===actor.slot);
          if(flags===1&&(originOccupant?.hp??0)>0)expected.unshift(actor.slot);
          const actual=nativeShapeTargetSlots(
            actor.slot,{x:actor.x,y:actor.y},shape,flags,
            flags===1,occupants,20,32
          );
          expect(actual,JSON.stringify({
            healthMode,slot:actor.slot,shape,flags
          })).toEqual(expected);
          const preferredValues=Array.from(new Set([
            255,114,...(expected.length?[expected[0]!,expected.at(-1)!]:[])
          ]));
          for(const preferred of preferredValues){
            expect(nativePreferredShapeTarget(actual,preferred))
              .toBe(expected.includes(preferred)
                ?preferred:expected.length?expected.at(-1):255);
          }
          contextsChecked++;
        }
      }
    }
    expect(contextsChecked).toBe(2048);
  });

  it('matches modes 1-6 for all Sv08 actors and direction contexts',()=>{
    const actors=sv08Actors();
    let contextsChecked=0;
    for(const healthMode of ['saved','alternate-zero'] as const){
      const occupants=actors.map(actor=>({
        ...actor,hp:healthMode==='alternate-zero'&&actor.slot%2===0?0:actor.hp,
        nativeHidden:false
      }));
      for(const actor of actors)for(const mode of [1,2,3,4,5,6]){
        for(const relation of [0,1,2]){
          const directions=[
            undefined,{x:actor.x-3,y:actor.y},
            {x:actor.x+2,y:actor.y-2},{x:actor.x,y:actor.y+4}
          ];
          for(const directionTarget of directions){
            if(mode<4&&directionTarget!==undefined)continue;
            const actual=nativeRangeTargetSlots({
              actorSlot:actor.slot,origin:{x:actor.x,y:actor.y},mode,
              relation,occupants,width:20,height:32,directionTarget
            });
            expect(actual,JSON.stringify({
              healthMode,slot:actor.slot,mode,relation,directionTarget
            })).toEqual(modeTargetSlots(
              occupants,actor.slot,mode,relation,directionTarget
            ));
            contextsChecked++;
          }
        }
      }
    }
    expect(contextsChecked).toBe(2880);
  });
});
