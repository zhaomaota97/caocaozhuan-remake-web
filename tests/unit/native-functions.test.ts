import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {
  nativeDeadline,nativeRemainingWaitTicks,nativeScheduleWait,
  nativeScheduleScaledWait,nativeSetWaitDeadline,nativeTick,nativeTickWaitMs,
  nativeWaitExpired,nativeWaitForTimer,nativeWaitTicks
} from '../../src/native/functions/clock';
import {
  nativeEffectRelation,nativeEffectShape,nativeRecordByte0c,nativeRecordByte0e,
  nativeRuntimeModeIsThree,nativeUnitByte2b,nativeUnitFlagMask,
  nativeUnitStateMask,nativeConfigureRuntimeMode
} from '../../src/native/functions/accessors';
import {nativeMovementFrames,nativeMovementType} from '../../src/native/functions/movement';
import {
  NativeSoundState,nativeMovementSound,nativeScriptSoundCommand,type NativeSoundHost
} from '../../src/native/functions/sound';
import {
  NATIVE_BATTLE_SAVE_ACTOR_COUNT,NATIVE_BATTLE_SAVE_ACTOR_OFFSET,
  NATIVE_BATTLE_SAVE_STATE_OFFSET,NATIVE_BATTLE_SAVE_OCCUPANCY_SIZE,
  NATIVE_BATTLE_SAVE_OCCUPANCY_OFFSET,
  NATIVE_BATTLE_SAVE_SIZE,nativeReadBattleSave,nativeWriteBattleSave,
  readNativeBattleStatePartition,writeNativeBattleStatePartition,
  nativeReadBattleState,nativeWriteBattleStatePrefix,
  nativeWriteBattleActorRecord,nativeReadBattleActorRecord,
  nativeWriteBattleState,nativeReadBattleStateStream,
  nativeBuildBattleOccupancy,type NativeActorRecord,type NativeByteSink
} from '../../src/native/save/battleSave';

describe('direct native function ports',()=>{
  it('reads the shared native effect and actor byte accessors',()=>{
    const bytes=new Uint8Array(0x30);
    bytes[0x0b]=1;bytes[0x0c]=13;bytes[0x0d]=0xa5;bytes[0x0e]=6;
    bytes[0x1e]=0x2a;bytes[0x2b]=30;
    const record={bytes};
    expect(nativeEffectRelation(record)).toBe(1);
    expect(nativeRecordByte0c(record)).toBe(13);
    expect(nativeEffectShape(record)).toBe(0xa5);
    expect(nativeRecordByte0e(record)).toBe(6);
    expect(nativeUnitByte2b(record)).toBe(30);
    expect(nativeUnitStateMask(record,0x2a)).toBe(0x2a);
    expect(nativeUnitFlagMask(record,0x05)).toBe(true);
    expect(nativeUnitFlagMask(record,0x02)).toBe(false);
    bytes[0]=3;expect(nativeRuntimeModeIsThree(record)).toBe(true);
    bytes[0]=2;expect(nativeRuntimeModeIsThree(record)).toBe(false);
    const config={bytes:new Uint8Array(4)};
    expect(nativeConfigureRuntimeMode(record,config,0x5a)).toBe(-1);
    expect(config.bytes[1]).toBe(0);
    bytes[0]=3;
    expect(nativeConfigureRuntimeMode(record,config,0x5a)).toBe(1);
    expect(config.bytes[1]).toBe(0x5a);
  });

  it('uses the 50ms native clock',()=>{
    expect(nativeTick(99)).toBe(1);
    expect(nativeDeadline(74,1)).toBe(100);
    expect(nativeDeadline(120,4)).toBe(300);
    expect(nativeTickWaitMs(120,4)).toBe(180);
    const timer={value:0};
    expect(nativeSetWaitDeadline(timer,1,74)).toBe(2);
    expect(timer.value).toBe(2);
    expect(nativeScheduleWait(timer,4,120)).toBe(6);
    expect(timer.value).toBe(6);
    expect(nativeRemainingWaitTicks(6,120,260)).toBe(1);
    expect(nativeRemainingWaitTicks(6,300,0)).toBe(0);
    expect(nativeWaitExpired(6,120,260)).toBe(false);
    expect(nativeWaitExpired(6,300,0)).toBe(true);
  });

  it('preserves the native timer wait loop and doubled wait ticks',()=>{
    let currentTick=0;
    let pumps=0;
    const now=()=>currentTick*50;
    const pump=()=>{currentTick++;pumps++;};
    const timer={value:0};
    expect(nativeScheduleScaledWait(timer,2,0)).toBe(4);
    nativeWaitForTimer(timer,now,pump);
    expect(pumps).toBe(4);

    currentTick=0;pumps=0;
    nativeWaitTicks(timer,3,now,pump);
    expect(timer.value).toBe(6);
    expect(pumps).toBe(6);

    currentTick=0;pumps=0;timer.value=99;
    nativeWaitTicks(timer,0,now,pump);
    expect(timer.value).toBe(99);
    expect(pumps).toBe(0);
  });

  it('maps movement types with native boundaries',()=>{
    const character=(classId:number)=>{
      const bytes=new Uint8Array(0x2c);
      bytes[0x2b]=classId;
      return {bytes};
    };
    expect(nativeMovementType(character(0))).toBe(0);
    expect(nativeMovementType(character(38))).toBe(12);
    expect(nativeMovementType(character(39))).toBe(13);
    expect(nativeMovementType(character(52))).toBe(26);
    expect(nativeMovementType(character(53))).toBe(27);
  });

  it('matches all 636 captured movement frame rows',()=>{
    const fixture=JSON.parse(readFileSync('tests/fixtures/native-movement-animation.json','utf8'));
    for(const row of fixture.rows){
      const samples=nativeMovementFrames(row.classId,row.direction,row.setting);
      expect(samples.map(sample=>({progress:sample.progress,frameOffset:sample.frame*2304})),JSON.stringify(row))
        .toEqual(row.draws.map((draw:{x:number;y:number;frameOffset:number})=>{
          const progress=row.direction===0?440-draw.y
            :row.direction===1?draw.x-384
            :row.direction===2?draw.y-440
            :384-draw.x;
          return {progress,frameOffset:draw.frameOffset};
        }));
    }
  });

  it('matches all 960 captured movement-sound rows',()=>{
    const mapping=JSON.parse(readFileSync('data/mappings/movement-sounds.json','utf8'));
    for(const row of mapping.rows)expect(nativeMovementSound(row.movementType,row.terrain)).toBe(row.soundIds[0]);
  });

  it('honors the native single-channel sound state machine',()=>{
    const events:string[]=[];
    let playing=false;
    const host:NativeSoundHost={
      stop(){events.push('stop');playing=false;},
      play(id,flags){
        events.push(`play:${id}:${flags}`);
        if((flags&0x10)!==0&&playing)return false;
        playing=true;return true;
      },
      wait(ticks){events.push(`wait:${ticks}`);}
    };
    const state=new NativeSoundState(host,{bytes:Uint8Array.of(0,0x10)});
    state.playWrapper(24);
    state.playWrapper(24);
    state.playWrapper(25);
    expect(events).toEqual([
      'stop','play:24:3','play:24:19','stop','play:25:3'
    ]);
    events.length=0;
    expect(nativeScriptSoundCommand(state,20,0xff)).toBeUndefined();
    expect(nativeScriptSoundCommand(state,20,1)).toBeUndefined();
    expect(events).toEqual(['stop','stop','play:20:3']);
  });

  it('round-trips every native S-partition while preserving unknown bytes',()=>{
    for(let slot=0;slot<10;slot++){
      const source=readFileSync(
        `public/assets/native-extracted/runtime-game/Sv${String(slot).padStart(2,'0')}s.e5s`
      );
      expect(source).toHaveLength(NATIVE_BATTLE_SAVE_SIZE);
      const actors=nativeReadBattleSave(source);
      expect(actors).toHaveLength(NATIVE_BATTLE_SAVE_ACTOR_COUNT);
      expect(Buffer.from(nativeWriteBattleSave(source,[]))).toEqual(source);
    }
  });

  it('writes only recovered native actor fields',()=>{
    const source=readFileSync('public/assets/native-extracted/runtime-game/Sv00s.e5s');
    const output=nativeWriteBattleSave(source,[{
      slot:0,hp:17,mp:9,x:4,y:6,stateByte:0xa5
    }]);
    const actor=nativeReadBattleSave(output).find(row=>row.slot===0)!;
    expect(actor).toMatchObject({hp:17,mp:9,x:4,y:6,stateByte:0xa5});
    const untouched=NATIVE_BATTLE_SAVE_ACTOR_OFFSET+26;
    expect(Buffer.from(output.subarray(untouched))).toEqual(source.subarray(untouched));
  });

  it('rebuilds the live S partition state, actors and occupancy',()=>{
    const source=new Uint8Array(NATIVE_BATTLE_SAVE_SIZE);
    source[0]=5;
    const state={bytes:new Uint8Array(0x508)};
    state.bytes[2]=6;
    state.bytes[0x0c]=9;
    const actors=Array.from({length:NATIVE_BATTLE_SAVE_ACTOR_COUNT},()=>({
      bytes:new Uint8Array(0x24)
    }));
    actors[0]!.bytes[0]=0x22;
    actors[0]!.bytes[6]=7;
    actors[0]!.bytes[7]=8;
    actors[0]!.bytes[0x0c]=2;
    const occupancy=new Uint8Array(NATIVE_BATTLE_SAVE_OCCUPANCY_SIZE);
    occupancy.fill(0xaa);
    const output=nativeWriteBattleSave(source,[],{
      state,actors,occupancy,headerByte1:11,
      headerString:Uint8Array.of(0x41,0x42,0)
    });
    expect(output).toHaveLength(NATIVE_BATTLE_SAVE_SIZE);
    expect([...output.subarray(0,7)]).toEqual([5,11,7,0,0,0x41,0x42]);
    expect(output[NATIVE_BATTLE_SAVE_STATE_OFFSET+5]).toBe(9);
    expect(output[NATIVE_BATTLE_SAVE_ACTOR_OFFSET+8]).toBe(7);
    expect(output[NATIVE_BATTLE_SAVE_ACTOR_OFFSET+9]).toBe(8);
    expect(output[NATIVE_BATTLE_SAVE_ACTOR_OFFSET+0x0e]).toBe(2);
    expect(Buffer.from(output.subarray(
      NATIVE_BATTLE_SAVE_OCCUPANCY_OFFSET,
      NATIVE_BATTLE_SAVE_OCCUPANCY_OFFSET+NATIVE_BATTLE_SAVE_OCCUPANCY_SIZE
    ))).toEqual(Buffer.from(occupancy));
  });

  it('round-trips and patches every native S-partition battle bridge',()=>{
    for(let slot=0;slot<10;slot++){
      const source=readFileSync(
        `public/assets/native-extracted/runtime-game/Sv${String(slot).padStart(2,'0')}s.e5s`
      );
      expect(source).toHaveLength(NATIVE_BATTLE_SAVE_SIZE);
      const partition=readNativeBattleStatePartition(source);
      expect(partition.state).toHaveLength(1266);
      expect(partition.actors).toHaveLength(115);
      expect(partition.occupancy).toHaveLength(0x640);
      expect(Buffer.from(writeNativeBattleStatePartition(source,[]))).toEqual(source);
    }
    const source=readFileSync('public/assets/native-extracted/runtime-game/Sv00s.e5s');
    const patched=writeNativeBattleStatePartition(
      source,[{slot:0,hp:31,mp:7,x:3,y:9,stateByte:0x24}]
    );
    expect(readNativeBattleStatePartition(patched).actors[0])
      .toMatchObject({hp:31,mp:7,x:3,y:9,stateByte:0x24});
    expect(Buffer.from(patched.subarray(0,NATIVE_BATTLE_SAVE_ACTOR_OFFSET)))
      .toEqual(source.subarray(0,NATIVE_BATTLE_SAVE_ACTOR_OFFSET));
  });

  it('writes slot-number occupancy through the native S bridge',()=>{
    const source=readFileSync('public/assets/native-extracted/runtime-game/Sv00s.e5s');
    const occupancy=nativeBuildBattleOccupancy([
      {slot:3,hp:10,hidden:false,x:2,y:1},
      {slot:35,hp:10,hidden:false,x:3,y:1},
      {slot:4,hp:0,hidden:false,x:4,y:1}
    ],20,20);
    const output=writeNativeBattleStatePartition(source,[],occupancy);
    const updated=readNativeBattleStatePartition(output).occupancy;
    expect([updated[22],updated[23]]).toEqual([3,35]);
  });

  it('preserves the exact native battle-state and actor field order',()=>{
    const source=readFileSync('public/assets/native-extracted/runtime-game/Sv00s.e5s');
    const stateRecord={bytes:new Uint8Array(0x508)};
    expect(nativeReadBattleState(
      stateRecord,source.subarray(NATIVE_BATTLE_SAVE_STATE_OFFSET)
    )).toBe(1266);
    const encodedState=new Uint8Array(1266);
    expect(nativeWriteBattleStatePrefix(stateRecord,encodedState)).toBe(1266);
    expect(Buffer.from(encodedState)).toEqual(
      source.subarray(NATIVE_BATTLE_SAVE_STATE_OFFSET,
        NATIVE_BATTLE_SAVE_STATE_OFFSET+1266)
    );

    const actor={bytes:Uint8Array.from({length:0x24},(_,index)=>index+1)};
    actor.bytes.set([0x34,0x12,0,0],0);
    actor.bytes.set([0x47,0x56,0,0],0x10);
    actor.bytes.set([0x22,0x11,0,0],0x14);
    const encodedActor=new Uint8Array(26);
    expect(nativeWriteBattleActorRecord(actor,encodedActor)).toBe(26);
    expect([...encodedActor]).toEqual([
      0x34,0x12,0x47,0x56,0x22,0x11,5,6,7,8,10,11,9,12,13,14,15,16,25,26,27,28,29,30,31,33
    ]);
    const decodedActor={bytes:new Uint8Array(0x24)};
    expect(nativeReadBattleActorRecord(decodedActor,encodedActor)).toBe(26);
    const reencodedActor=new Uint8Array(26);
    expect(nativeWriteBattleActorRecord(decodedActor,reencodedActor)).toBe(26);
    expect([...reencodedActor]).toEqual([
      0x34,0x12,0x47,0x56,0x22,0x11,5,6,7,8,10,11,9,12,13,14,15,16,25,26,27,28,29,30,31,33
    ]);

    const actors:NativeActorRecord[]=Array.from(
      {length:NATIVE_BATTLE_SAVE_ACTOR_COUNT},
      ()=>({bytes:actor.bytes})
    );
    const occupancy=new Uint8Array(NATIVE_BATTLE_SAVE_OCCUPANCY_SIZE);
    let written:Uint8Array|undefined;
    const sink:NativeByteSink={write(bytes){written=Uint8Array.from(bytes);}};
    nativeWriteBattleState(
      stateRecord,actors,occupancy,source[1],Uint8Array.from([0,0]),sink
    );
    expect(written).toHaveLength(0x23+1266+115*26+NATIVE_BATTLE_SAVE_OCCUPANCY_SIZE);
    expect(written?.[0]).toBe(5);
    expect(Buffer.from(written!.subarray(0x23,0x23+1266))).toEqual(
      Buffer.from(source.subarray(NATIVE_BATTLE_SAVE_STATE_OFFSET,
        NATIVE_BATTLE_SAVE_STATE_OFFSET+1266))
    );

    const loadedState={bytes:new Uint8Array(0x508)};
    const loadedActors:NativeActorRecord[]=Array.from(
      {length:NATIVE_BATTLE_SAVE_ACTOR_COUNT},
      ()=>({bytes:new Uint8Array(0x24)})
    );
    const loadedOccupancy=new Uint8Array(NATIVE_BATTLE_SAVE_OCCUPANCY_SIZE);
    nativeReadBattleStateStream(loadedState,loadedActors,loadedOccupancy,source);
    const reencodedState=new Uint8Array(1266);
    nativeWriteBattleStatePrefix(loadedState,reencodedState);
    expect(Buffer.from(reencodedState)).toEqual(
      Buffer.from(source.subarray(NATIVE_BATTLE_SAVE_STATE_OFFSET,
        NATIVE_BATTLE_SAVE_STATE_OFFSET+1266))
    );
    expect(Buffer.from(loadedOccupancy)).toEqual(
      Buffer.from(source.subarray(NATIVE_BATTLE_SAVE_OCCUPANCY_OFFSET,
        NATIVE_BATTLE_SAVE_OCCUPANCY_OFFSET+NATIVE_BATTLE_SAVE_OCCUPANCY_SIZE))
    );
  });
});

