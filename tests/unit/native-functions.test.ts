import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {
  nativeDeadline,nativeRemainingWaitTicks,nativeScheduleWait,
  nativeSetWaitDeadline,nativeTick,nativeTickWaitMs,nativeWaitExpired
} from '../../src/native/functions/clock';
import {
  nativeEffectRelation,nativeEffectShape,nativeRecordByte0c,nativeRecordByte0e,
  nativeRuntimeModeIsThree,nativeUnitByte2b,nativeUnitFlagMask,nativeUnitStateMask
} from '../../src/native/functions/accessors';
import {nativeMovementFrames,nativeMovementType} from '../../src/native/functions/movement';
import {
  NativeSoundState,nativeMovementSound,nativeScriptSoundCommand,type NativeSoundHost
} from '../../src/native/functions/sound';
import {
  NATIVE_BATTLE_SAVE_ACTOR_COUNT,NATIVE_BATTLE_SAVE_ACTOR_OFFSET,
  NATIVE_BATTLE_SAVE_SIZE,nativeReadBattleSave,nativeWriteBattleSave,
  nativeReadBattleState,nativeWriteBattleState,nativeBuildBattleOccupancy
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

  it('maps movement types with native boundaries',()=>{
    expect(nativeMovementType(0)).toBe(0);
    expect(nativeMovementType(38)).toBe(12);
    expect(nativeMovementType(39)).toBe(13);
    expect(nativeMovementType(52)).toBe(26);
    expect(nativeMovementType(53)).toBe(27);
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
      playNoStop(id){events.push(`nostop:${id}`);if(playing)return false;playing=true;return true;},
      play(id){events.push(`play:${id}`);playing=true;return true;},
      wait(ticks){events.push(`wait:${ticks}`);}
    };
    const state=new NativeSoundState(host);
    state.playWrapper(24);
    state.playWrapper(24);
    state.playWrapper(25);
    expect(events).toEqual(['stop','play:24','nostop:24','stop','play:25']);
    events.length=0;
    expect(nativeScriptSoundCommand(state,20,0xff)).toBe(true);
    expect(nativeScriptSoundCommand(state,20,1)).toBe(true);
    expect(events).toEqual(['stop','stop','play:20']);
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

  it('round-trips and patches every native S-partition battle bridge',()=>{
    for(let slot=0;slot<10;slot++){
      const source=readFileSync(
        `public/assets/native-extracted/runtime-game/Sv${String(slot).padStart(2,'0')}s.e5s`
      );
      expect(source).toHaveLength(NATIVE_BATTLE_SAVE_SIZE);
      const partition=nativeReadBattleState(source);
      expect(partition.state).toHaveLength(1266);
      expect(partition.actors).toHaveLength(115);
      expect(partition.occupancy).toHaveLength(0x640);
      expect(Buffer.from(nativeWriteBattleState(source,[]))).toEqual(source);
    }
    const source=readFileSync('public/assets/native-extracted/runtime-game/Sv00s.e5s');
    const patched=nativeWriteBattleState(source,[{slot:0,hp:31,mp:7,x:3,y:9,stateByte:0x24}]);
    expect(nativeReadBattleState(patched).actors[0])
      .toMatchObject({hp:31,mp:7,x:3,y:9,stateByte:0x24});
    expect(Buffer.from(patched.subarray(0,NATIVE_BATTLE_SAVE_ACTOR_OFFSET)))
      .toEqual(source.subarray(0,NATIVE_BATTLE_SAVE_ACTOR_OFFSET));
  });

  it('writes slot-number occupancy through the native E bridge',()=>{
    const source=readFileSync('public/assets/native-extracted/runtime-game/Sv00s.e5s');
    const occupancy=nativeBuildBattleOccupancy([
      {slot:3,hp:10,hidden:false,x:2,y:1},
      {slot:35,hp:10,hidden:false,x:3,y:1},
      {slot:4,hp:0,hidden:false,x:4,y:1}
    ],20,20);
    const output=nativeWriteBattleState(source,[],occupancy);
    const updated=nativeReadBattleState(output).occupancy;
    expect([updated[22],updated[23]]).toEqual([3,35]);
  });
});

