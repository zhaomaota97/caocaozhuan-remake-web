import {describe,expect,it} from 'vitest';
import {NativeMemory} from '../../src/native/memory';
import {
  initializeNativeStoryActorTable,nativeCreateStoryActor,
  nativeFindStoryActorSlot,nativeMoveStoryActor,
  nativeStoryActorRecords,NATIVE_STORY_ACTOR_BASE
} from '../../src/native/script/storyPresentation';
import {nativeCopyEexText} from '../../src/native/script/eex';

describe('native story presentation state',()=>{
  it('initializes all eight story actor slots with the native empty id',()=>{
    const memory=new NativeMemory();
    initializeNativeStoryActorTable(memory);
    const records=nativeStoryActorRecords(memory);
    expect(records).toHaveLength(8);
    for(const record of records){
      expect(record.bytes).toEqual(new Uint8Array(12).fill(0).map((_,index)=>
        index===0||index===1?0xff:0
      ));
    }
    expect(memory.readU16(NATIVE_STORY_ACTOR_BASE)).toBe(0xffff);
  });

  it('allocates the first slot and preserves the native +0x28 y offset',()=>{
    const memory=new NativeMemory();
    initializeNativeStoryActorTable(memory);
    const records=nativeStoryActorRecords(memory);
    expect(nativeCreateStoryActor(records,0,260,60)).toBe(0);
    expect(nativeFindStoryActorSlot(records,0)).toBe(0);
    expect(memory.readU16(NATIVE_STORY_ACTOR_BASE)).toBe(0);
    expect(memory.readU32(NATIVE_STORY_ACTOR_BASE+4)).toBe(260);
    expect(memory.readU32(NATIVE_STORY_ACTOR_BASE+8)).toBe(100);
    expect(nativeCreateStoryActor(records,1,10,20)).toBe(1);
    expect(nativeCreateStoryActor(records,2,10,20)).toBe(2);
  });

  it('derives the R_01 native movement sequence',()=>{
    const memory=new NativeMemory();
    initializeNativeStoryActorTable(memory);
    const records=nativeStoryActorRecords(memory);
    nativeCreateStoryActor(records,0,260,60);
    const steps=nativeMoveStoryActor(records,0,336,100);
    expect(steps[0]).toEqual({slot:0,x:267,y:104});
    expect(steps.at(-1)).toEqual({slot:0,x:336,y:140});
    expect(memory.readU32(NATIVE_STORY_ACTOR_BASE+4)).toBe(336);
    expect(memory.readU32(NATIVE_STORY_ACTOR_BASE+8)).toBe(140);
  });

  it('filters text at NUL and the native newline-ampersand boundary',()=>{
    expect([...nativeCopyEexText(Uint8Array.from([
      0xb2,0xdc,0x0a,0x26,0xff,0
    ]))]).toEqual([0xb2,0xdc]);
    expect([...nativeCopyEexText(Uint8Array.from([0x41,0x42,0]))])
      .toEqual([0x41,0x42]);
  });
});
