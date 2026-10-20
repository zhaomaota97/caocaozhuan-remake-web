import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {nativeDeadline,nativeTick,nativeTickWaitMs} from '../../src/native/functions/clock';
import {nativeMovementFrames,nativeMovementType} from '../../src/native/functions/movement';
import {NativeSoundState,nativeMovementSound,type NativeSoundHost} from '../../src/native/functions/sound';

describe('direct native function ports',()=>{
  it('uses the 50ms native clock',()=>{
    expect(nativeTick(99)).toBe(1);
    expect(nativeDeadline(74,1)).toBe(100);
    expect(nativeDeadline(120,4)).toBe(300);
    expect(nativeTickWaitMs(120,4)).toBe(180);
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
  });
});

