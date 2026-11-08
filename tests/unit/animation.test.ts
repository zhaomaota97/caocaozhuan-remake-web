import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {
  NATIVE_AUXILIARY_NEIGHBOR_OFFSETS,
  NATIVE_ATTACK_POSE_FRAMES,NATIVE_IDLE_WAIT_MS,NATIVE_IDLE_WAIT_TICKS,
  nativeActorIdleFrame,nativeActorInjured,nativeActorRenderOverlay,
  nativeAttackAtlasFrameOffset,nativeAttackBankSelection,nativeAttackHitVisual,
  nativeAttackPresentationTimeline,nativeAttackSoundEvent,
  nativeAuxiliaryPresentation,
  nativeDamageDisplayFrames,nativeHitSpriteMirrored,nativeUnitRetirementPlan,
  nativeBattleUnitDetailDisplayFrames450036,
  nativeUnitSpecialIndex,nativeUnitVanishTimeline,nativeExecuteUnitRetirement
} from '../../src/native/functions/animation';

describe('native actor animation selectors',()=>{
  function actor(
    direction=0,flags=0,status=0,hp=100
  ){
    const bytes=new Uint8Array(0x24);
    bytes[0x0d]=flags;
    bytes[0x0f]=direction;
    bytes[0x1e]=status;
    bytes.set([hp,0,0,0],0x10);
    return {bytes};
  }

  it('preserves the 0x44015A injured-pose gate',()=>{
    expect(nativeActorInjured(actor(0,0,0,20),100)).toBe(false);
    expect(nativeActorInjured(actor(0,0,0,19),100)).toBe(true);
    expect(nativeActorInjured(actor(0,0x20,0,100),100)).toBe(true);
  });

  it('selects the 0x43E572 idle and acted banks',()=>{
    expect(nativeActorIdleFrame(actor(0,0,0,100),0,100)).toBe(2);
    expect(nativeActorIdleFrame(actor(0,0,0,100),1,100)).toBe(3);
    expect(nativeActorIdleFrame(actor(0,0,2,100),4,100)).toBe(3);
    expect(nativeActorIdleFrame(actor(1,0,0,100),0,100)).toBe(4);
    expect(nativeActorIdleFrame(actor(0,2,0,100),0,100)).toBe(7);
    expect(nativeActorIdleFrame(actor(1,6,0,100),0,100)).toBe(8);
    expect(nativeActorIdleFrame(actor(3,0,0,19),7,100)).toBe(9);
  });

  it('uses the native 0x455CB2 eight-tick idle cadence',()=>{
    expect(NATIVE_IDLE_WAIT_TICKS).toBe(8);
    expect(NATIVE_IDLE_WAIT_MS).toBe(400);
  });

  it('uses the native movement-sheet attack pose bank',()=>{
    expect(NATIVE_ATTACK_POSE_FRAMES).toEqual([7,8,6,8]);
  });

  it('maps battle classes to their UNIT_SPC resource index',()=>{
    expect(nativeUnitSpecialIndex(5,0)).toBe(15);
    expect(nativeUnitSpecialIndex(5,1)).toBe(16);
    expect(nativeUnitSpecialIndex(5,3)).toBe(17);
    expect(nativeUnitSpecialIndex(40,0)).toBe(108);
  });

  it('preserves 0x403B8F attack bank and east mirroring',()=>{
    expect(nativeAttackBankSelection(108,0)).toEqual({
      resourceIndex:108,bank:1,mirrored:false
    });
    expect(nativeAttackBankSelection(108,1)).toEqual({
      resourceIndex:108,bank:2,mirrored:true
    });
    expect(nativeAttackBankSelection(108,2)).toEqual({
      resourceIndex:108,bank:0,mirrored:false
    });
    expect(nativeAttackBankSelection(108,3)).toEqual({
      resourceIndex:108,bank:2,mirrored:false
    });
  });

  it('uses bank-major UNIT_ATK frame offsets',()=>{
    expect([0,1,2,3].map(frame=>
      nativeAttackAtlasFrameOffset(0,frame)
    )).toEqual([0,0x1000,0x2000,0x3000]);
    expect([0,1,2,3].map(frame=>
      nativeAttackAtlasFrameOffset(1,frame)
    )).toEqual([0x4000,0x5000,0x6000,0x7000]);
    expect(nativeAttackAtlasFrameOffset(2,0)).toBe(0x8000);
    expect(nativeAttackAtlasFrameOffset(2,3)).toBe(0xb000);
  });

  it('selects 0x4044E9 attack sounds by native phase',()=>{
    expect(nativeAttackSoundEvent({step:2,attackerClassId:0,targetHp:10,
      hpDamage:4,mpDamage:0,resultFlag:0})).toBe(0x22);
    expect(nativeAttackSoundEvent({step:8,attackerClassId:0,targetHp:10,
      hpDamage:4,mpDamage:0,resultFlag:1})).toBe(0x21);
    expect(nativeAttackSoundEvent({step:13,attackerClassId:0,targetHp:0,
      hpDamage:10,mpDamage:0,resultFlag:0})).toBe(7);
    expect(nativeAttackSoundEvent({step:13,attackerClassId:0,targetHp:10,
      hpDamage:0,mpDamage:0,resultFlag:1})).toBe(0x1f);
    expect(nativeAttackSoundEvent({step:13,attackerClassId:0,targetHp:10,
      hpDamage:4,mpDamage:0,resultFlag:1})).toBe(0x24);
  });

  it('preserves the 0x4044E9 switch phases and nested critical waits',()=>{
    const input={
      attackerClassId:0,targetHp:100,hpDamage:20,mpDamage:0,resultFlag:0,
      attackerDirection:2,defenderDirection:0,maximumHp:100
    };
    const normal=nativeAttackPresentationTimeline(input);
    expect(normal.find(frame=>frame.step===0)).toMatchObject({
      phaseIncrement:1,
      attacker:{kind:'movement',frame:6},
      defender:{kind:'normal'}
    });
    expect(normal.find(frame=>frame.step===2)).toMatchObject({
      attacker:{kind:'attack',frame:0,flashStages:[]},
      sound:0x22
    });
    expect(normal.find(frame=>frame.step===0x0c)?.attacker)
      .toMatchObject({kind:'attack',frame:1});
    expect(normal.find(frame=>frame.step===0x0d)).toMatchObject({
      attacker:{kind:'attack',frame:2},
      defender:{kind:'hit',frame:3,flashStages:[12],criticalColor:false}
    });
    expect(normal.find(frame=>frame.step===0x0e)?.defender)
      .toMatchObject({kind:'hit',frame:3,flashStages:[12],criticalColor:false});
    expect(normal.find(frame=>frame.step===0x0f)?.defender)
      .toMatchObject({kind:'hit',frame:3,flashStages:[]});

    const twoHanded=nativeAttackPresentationTimeline({...input,attackerClassId:6});
    const stepEight=twoHanded.filter(frame=>frame.step===8);
    expect(stepEight).toHaveLength(1);
    expect(stepEight[0]).toMatchObject({
      phaseIncrement:1,holdTicks:9,
      attacker:{kind:'attack',frame:1,flashStages:[]}
    });

    const critical=nativeAttackPresentationTimeline({...input,resultFlag:1});
    const criticalEight=critical.filter(frame=>frame.step===8);
    expect(criticalEight.map(frame=>
      frame.attacker?.kind==='attack'?frame.attacker.flashStages:[]
    )).toEqual([
      [],[1],[1,1],[1,1,2],[1,1,2,2],[1,1,2,2,3],[1,1,2,2,3,3]
    ]);
    expect(criticalEight[0].sound).toBe(0x21);

    const additional=nativeAttackPresentationTimeline({
      ...input,
      additionalTargets:[
        {slot:41,hp:90,maximumHp:90,hpDamage:12,mpDamage:0,direction:0},
        {slot:42,hp:90,maximumHp:90,hpDamage:0,mpDamage:0,direction:2}
      ]
    });
    expect(additional.find(frame=>frame.step===0x11)).toMatchObject({
      holdTicks:5,
      additionalSounds:[0x23,0x1e],
      additional:[
        {slot:41,direction:0,visual:{kind:'hit',frame:3,flashStages:[]}},
        {slot:42,direction:2,visual:{kind:'hit',frame:0,flashStages:[]}}
      ]
    });
    expect(additional.find(frame=>frame.step===0x19)?.additional)
      .toEqual([
        {slot:41,direction:0,visual:{kind:'normal'}},
        {slot:42,direction:2,visual:{kind:'normal'}}
      ]);
  });

  it('preserves 0x403D85 hit frame, displacement and flash branches',()=>{
    expect(nativeAttackHitVisual(0,20,0,false)).toEqual({
      frame:3,offsetX:0,offsetY:4,flashStrength:12,criticalColor:false
    });
    expect(nativeAttackHitVisual(2,20,0,true)).toEqual({
      frame:3,offsetX:0,offsetY:-8,flashStrength:12,criticalColor:true
    });
    expect(nativeAttackHitVisual(1,0,0,false)).toEqual({
      frame:2,offsetX:-8,offsetY:0,flashStrength:0,criticalColor:false
    });
    expect([0,1,2,3].map(nativeHitSpriteMirrored))
      .toEqual([false,true,false,false]);
  });

  it('preserves the 0x4419B6 vanish modes and 0x441744 cleanup fields',()=>{
    const flicker=nativeUnitVanishTimeline(0);
    expect(flicker.map(frame=>frame.kind))
      .toEqual(['hidden','normal','hidden','normal']);
    expect(flicker.every(frame=>frame.holdTicks===3)).toBe(true);

    const shrink=nativeUnitVanishTimeline(1);
    expect(shrink).toHaveLength(13);
    expect(shrink[0]).toMatchObject({
      kind:'movement',frame:6,holdTicks:4,sound:6,soundBeforeDraw:true
    });
    expect(shrink.slice(1).map(frame=>frame.height))
      .toEqual([48,44,40,36,32,28,24,20,16,12,8,4]);
    expect(shrink[1]).toMatchObject({
      kind:'spc',frame:0,sound:0x11,soundBeforeDraw:true
    });

    const dissolve=nativeUnitVanishTimeline(2);
    expect(dissolve).toHaveLength(52);
    expect(dissolve.filter(frame=>frame.kind==='bright')).toHaveLength(16);
    expect(dissolve.filter(frame=>frame.kind==='fade')).toHaveLength(16);
    expect(dissolve.find(frame=>frame.kind==='bright'))
      .toMatchObject({sound:0x16,soundBeforeDraw:true});
    expect(dissolve[dissolve.length-1]).toMatchObject({kind:'fade',opacity:15});

    expect(nativeUnitRetirementPlan(1,0,0)).toEqual({
      mode:1,statusClass:3,statusFlags:0
    });
    expect(nativeUnitRetirementPlan(0,0,1)).toEqual({
      mode:0,sound:0x10,statusClass:3,statusFlags:0
    });
    expect(nativeUnitRetirementPlan(0,1,1).mode).toBe(2);
    expect(nativeUnitRetirementPlan(0,0,0).mode).toBe(2);

    const records=Array.from(
      {length:4},()=>({bytes:new Uint8Array(0x24)})
    );
    records[0]!.bytes[4]=0x10;records[0]!.bytes[8]=0x10;
    records[0]!.bytes[0x0e]=4;
    records[1]!.bytes[4]=0x10;records[1]!.bytes[8]=0xff;
    records[1]!.bytes[0x0e]=4;
    records[2]!.bytes[4]=0x11;records[2]!.bytes[8]=0x10;
    records[2]!.bytes[0x0e]=0;
    records[3]!.bytes[4]=0x10;records[3]!.bytes[8]=0x10;
    records[3]!.bytes[0x0e]=1;
    const resetPlan=nativeUnitRetirementPlan(1,0,1,records,0x10);
    expect(resetPlan.actorByte08ModeResets?.map(reset=>
      records.findIndex(record=>record.bytes===reset.actor.bytes)
    )).toEqual([0,2]);
  });

  it('wraps 0x45A7B7 retirement lookup, bit 0x80 and return codes',()=>{
    const records=Array.from(
      {length:0x73},()=>({bytes:new Uint8Array(0x24)})
    );
    const target=records[7]!;
    new DataView(target.bytes.buffer).setUint16(0,19,true);
    target.bytes[0x0c]=2;
    target.bytes[0x0d]=0x81;
    const calls:string[]=[];
    expect(nativeExecuteUnitRetirement(19,1,0,records,{
      retire:(actor,param1,param2)=>
        calls.push(`retire:${actor.bytes[0x0d]}:${param1}:${param2}`)
    })).toBe(1);
    expect(calls).toEqual(['retire:129:1:0']);
    expect(target.bytes[0x0d]).toBe(1);
    calls.length=0;
    expect(nativeExecuteUnitRetirement(20,1,0,records,{
      retire:()=>calls.push('unexpected')
    })).toBe(-1);
    expect(calls).toEqual([]);
  });

  it('preserves 0x43D108 neighbor filtering and UNIT_SPC frame order',()=>{
    expect(NATIVE_AUXILIARY_NEIGHBOR_OFFSETS).toEqual([
      [0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]
    ]);
    const width=5,height=5;
    const occupancy=new Uint8Array(width*height).fill(0xff);
    occupancy[2*width+3]=5;
    occupancy[3*width+1]=6;
    occupancy[1*width+3]=7;
    expect(nativeAuxiliaryPresentation({
      x:2,y:2,sideLeft:true,width,height,occupancy,
      actors:[
        {slot:5,x:3,y:2,sideLeft:true,statusClass:2,movementType:0x0c,art:108},
        {slot:6,x:1,y:3,sideLeft:false,statusClass:2,movementType:0x0c,art:109},
        {slot:7,x:3,y:1,sideLeft:true,statusClass:2,movementType:0x0b,art:110}
      ]
    })).toEqual([{
      slot:5,art:108,holdTicks:2,
      frames:[
        {frame:0,mirrored:false},
        {frame:2,mirrored:false},
        {frame:1,mirrored:false},
        {frame:2,mirrored:true},
        {frame:0,mirrored:false}
      ]
    }]);
  });

  it('rolls 0x450984 HP and MP values over five frames',()=>{
    expect(nativeDamageDisplayFrames(100,20,12,5)).toEqual([
      {hp:100,mp:19},{hp:97,mp:18},{hp:94,mp:17},
      {hp:91,mp:16},{hp:88,mp:15}
    ]);
  });

  it('includes the native status value in the 0x450036 rolling frames',()=>{
    expect(nativeBattleUnitDetailDisplayFrames450036(
      100,20,40,12,5,16
    )).toEqual([
      {hp:100,mp:19,status:40},
      {hp:97,mp:18,status:44},
      {hp:94,mp:17,status:48},
      {hp:91,mp:16,status:52},
      {hp:88,mp:15,status:56}
    ]);
  });

  it('preserves 0x43EB1F acted-darkening and status-icon selection',()=>{
    expect(nativeActorRenderOverlay(actor(0,6,0,100),0).darkened).toBe(true);
    expect(nativeActorRenderOverlay(actor(0,6,0,0),0).darkened).toBe(false);
    expect(nativeActorRenderOverlay(actor(0,0,16,100),1).statusColor).toBe(false);
    expect(nativeActorRenderOverlay(actor(0,0,16,100),2).statusColor).toBe(true);
    expect(nativeActorRenderOverlay(actor(0,0,2,100),0).icon)
      .toMatchObject({offset:0x1a4c0,x:4,y:0});
    expect(nativeActorRenderOverlay(actor(1,0,6,100),1).icon)
      .toMatchObject({offset:0x1a4c0,x:4,y:0});
    expect(nativeActorRenderOverlay(actor(2,0,10,100),0).icon)
      .toMatchObject({offset:0x1a4c0,x:28,y:0});
  });

  it('matches every 0x43EB1F status-icon mask and phase branch',()=>{
    const expected:Record<number,Array<[number,number]>>={
      2:[[0x1a4c0,4],[0x1a4c0,28]],
      4:[[0x1a3c0,4],[0x1a3c0,28]],
      6:[[0x1a3c0,28],[0x1a4c0,4]],
      8:[[0x1a2c0,4],[0x1a2c0,28]],
      10:[[0x1a4c0,28],[0x1a2c0,4]],
      12:[[0x1a3c0,28],[0x1a2c0,4]],
      14:[[0x1a4c0,28],[0x1a2c0,4]]
    };
    for(const [mask,directions] of Object.entries(expected)){
      for(let phase=0;phase<2;phase++){
        expect(nativeActorRenderOverlay(
          actor(0,0,Number(mask),100),phase
        ).icon).toEqual({
          offset:directions[phase]![0],
          x:directions[phase]![1],
          y:0,width:16,height:16
        });
      }
    }
    expect(nativeActorRenderOverlay(actor(0,0,0,100),0).icon).toBeUndefined();
  });

  it('matches all 512 captured 0x43EB1F status/phase icon calls',()=>{
    const oracle=JSON.parse(readFileSync(
      'docs/reverse-engineering/native-actor-status-icons.json','utf8'
    )) as {rows:Array<{
      flags:number;status:number;phase:number;
      icons:Array<{
        x:number;y:number;width:number;height:number;offset:number;
      }>;
    }>};
    expect(oracle.rows).toHaveLength(512);
    for(const row of oracle.rows){
      const actual=nativeActorRenderOverlay(
        actor(0,row.flags,row.status,1),row.phase,1
      ).icon;
      const expected=row.icons[0];
      if(!expected){
        expect(actual,`flags=${row.flags} status=${row.status} phase=${row.phase}`)
          .toBeUndefined();
        continue;
      }
      expect(actual,`flags=${row.flags} status=${row.status} phase=${row.phase}`)
        .toEqual({
          offset:expected.offset,x:expected.x,y:expected.y,
          width:expected.width,height:expected.height
        });
    }
  });
});
