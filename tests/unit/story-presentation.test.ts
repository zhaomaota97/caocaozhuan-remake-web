import {describe,expect,it} from 'vitest';
import {NativeMemory} from '../../src/native/memory';
import {
  initializeNativeStoryActorTable,nativeCreateStoryActor,
  nativeBlitStoryPortraitSlot,nativeReadStoryPortraitSlot,
  nativeFindStoryActorSlot,nativeMoveStoryActor,
  nativePresentStoryPortrait,nativeDismissStoryPortrait433070,
  nativeShowStoryTextBufferOne,nativeShowStoryTextBufferTwo,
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

  it('allocates the first slot and preserves the native +0x28 y offset',async()=>{
    const memory=new NativeMemory();
    initializeNativeStoryActorTable(memory);
    const records=nativeStoryActorRecords(memory);
    expect(await nativeCreateStoryActor(records,0,260,60)).toBe(0);
    expect(nativeFindStoryActorSlot(records,0)).toBe(0);
    expect(memory.readU16(NATIVE_STORY_ACTOR_BASE)).toBe(0);
    expect(memory.readU32(NATIVE_STORY_ACTOR_BASE+4)).toBe(260);
    expect(memory.readU32(NATIVE_STORY_ACTOR_BASE+8)).toBe(100);
    expect(await nativeCreateStoryActor(records,1,10,20)).toBe(1);
    expect(await nativeCreateStoryActor(records,2,10,20)).toBe(2);
  });

  it('derives the R_01 native movement sequence',async()=>{
    const memory=new NativeMemory();
    initializeNativeStoryActorTable(memory);
    const records=nativeStoryActorRecords(memory);
    await nativeCreateStoryActor(records,0,260,60);
    const presented:Array<{slot:number;x:number;y:number}>=[];
    const steps=await nativeMoveStoryActor(records,0,336,100,{
      presentStep:step=>{presented.push(step);}
    });
    expect(steps[0]).toEqual({slot:0,x:267,y:104});
    expect(steps.at(-1)).toEqual({slot:0,x:336,y:140});
    expect(presented).toEqual(steps);
    expect(memory.readU32(NATIVE_STORY_ACTOR_BASE+4)).toBe(336);
    expect(memory.readU32(NATIVE_STORY_ACTOR_BASE+8)).toBe(140);
  });

  it('presents the created slot through 0x432ED9 in native palette order',async()=>{
    const memory=new NativeMemory();
    initializeNativeStoryActorTable(memory);
    const records=nativeStoryActorRecords(memory);
    const calls:Array<[number,number,number]>=[];
    const palette=new Uint8Array(256*3);
    expect(await nativeCreateStoryActor(records,4,20,30,{
      palette,
      presentStoryPortrait:(slot,readBack,animate)=>{
        calls.push([slot,readBack,animate]);
      }
    })).toBe(0);
    palette[0x3a*3]=1;
    expect(await nativeCreateStoryActor(records,5,20,30,{
      palette,
      presentStoryPortrait:(slot,readBack,animate)=>{
        calls.push([slot,readBack,animate]);
      }
    })).toBe(1);
    expect(calls).toEqual([[0,1,0],[1,1,1]]);
  });

  it('filters text at NUL and the native newline-ampersand boundary',()=>{
    expect([...nativeCopyEexText(Uint8Array.from([
      0xb2,0xdc,0x0a,0x26,0xff,0
    ]))]).toEqual([0xb2,0xdc]);
    expect([...nativeCopyEexText(Uint8Array.from([0x41,0x42,0]))])
      .toEqual([0x41,0x42]);
  });

  it('blits and reads 0x432E21/0x432E7D story portrait slots',()=>{
    const records=[{bytes:new Uint8Array(0x0c)},
      {bytes:new Uint8Array(0x0c)}];
    new DataView(records[1]!.bytes.buffer).setUint32(4,7,true);
    new DataView(records[1]!.bytes.buffer).setUint32(8,9,true);
    const resourceOffsets=Uint32Array.from([0x10,0x20]);
    const portrait=Uint8Array.from({length:0x40*0x50},()=>5);
    const destination=new Uint8Array(0x280*0x1b8);
    const calls:string[]=[];
    let readMode=false;
    const state=(width:number,height:number)=>({
      currentSurface:0,originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:width-1,bottom:height-1}],
      drawModes:[7],drawValues:[0],strides:[width]
    });
    const surfaceHost=(bytes:Uint8Array,width:number)=>({
      surfaceBytes:()=>bytes,
      surfaceOffset:(_index:number,x:number,y:number)=>y*width+x,
      flush:(_surface:number,x:number,y:number,width:number,height:number)=>
        calls.push(`flush:${x}:${y}:${width}:${height}`)
    });
    const host={
      loadResource:(offset:number)=>{
        calls.push(`load:${offset}`);
        return readMode?destination:portrait;
      },
      blitSurface:()=>({
        state:state(0x280,0x1b8),
        host:surfaceHost(destination,0x280)
      }),
      readSurface:()=>({
        state:state(0x40,0x50),
        host:surfaceHost(portrait,0x40)
      })
    };
    nativeBlitStoryPortraitSlot(records,1,resourceOffsets,host);
    expect(destination[9*0x280+7]).toBe(5);
    expect(destination[88*0x280+70]).toBe(5);
    expect(calls).toEqual(['load:32','flush:7:9:64:80']);

    destination.fill(0);
    calls.length=0;
    readMode=true;
    nativeReadStoryPortraitSlot(records,1,resourceOffsets,host);
    expect(destination[0]).toBe(5);
    expect(destination[0x40*0x50-1]).toBe(5);
    expect(calls).toEqual(['load:32']);
  });

  it('runs 0x433070 sixteen-frame dismissal and clears the actor',async()=>{
    const records=[{bytes:new Uint8Array(0x0c)}];
    const recordView=new DataView(records[0]!.bytes.buffer);
    recordView.setUint32(0,10,true);
    recordView.setUint32(4,2,true);
    recordView.setUint32(8,3,true);
    const work=new Uint8Array(0x40*0x50);
    const framePixels=new Uint8Array(0x40*0x50);
    const portrait=new Uint8Array(0x40*0x50).fill(5);
    const destination=new Uint8Array(0x280*0x1b8);
    const calls:string[]=[];
    let presentations=0;
    const surfaceState={
      currentSurface:0,originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:0x27f,bottom:0x1b7}],
      drawModes:[7],drawValues:[0],strides:[0x280]
    };
    const host={
      portraitResourceOffsets:Uint32Array.of(0x120),
      frameResourceOffsets:Uint32Array.of(0x220),
      frame:{depth:0},
      palette:new Uint8Array(256*3),
      lookup:new Uint8Array(4096),
      loadResource:(offset:number)=>{
        calls.push(`load:${offset.toString(16)}`);
        return offset===0x20800?work
          :offset===0x120?portrait
          :framePixels;
      },
      blitSurface:()=>({
        state:surfaceState,
        host:{
          surfaceBytes:()=>destination,
          surfaceOffset:(_index:number,x:number,y:number)=>y*0x280+x,
          flush:(_surface:number,x:number,y:number,width:number,height:number)=>{
            calls.push(`flush:${x}:${y}:${width}:${height}`);
          }
        }
      }),
      readSurface:()=>({
        state:surfaceState,
        host:{
          surfaceBytes:()=>destination,
          surfaceOffset:(_index:number,x:number,y:number)=>y*0x280+x
        }
      }),
      beginPresentation:()=>{
        presentations++;
        calls.push('begin');
      },
      endPresentation:()=>calls.push('end'),
      waitTicks:(ticks:number)=>{calls.push(`wait:${ticks}`);}
    };
    await nativeDismissStoryPortrait433070(records,10,host);
    expect(presentations).toBe(17);
    expect(calls.slice(0,8)).toEqual([
      'begin','load:20800','load:120','load:220',
      'load:20800','flush:2:3:64:80','end','wait:1'
    ]);
    expect(calls.filter(call=>call==='wait:1')).toHaveLength(16);
    expect(calls.filter(call=>call.startsWith('flush:'))).toHaveLength(17);
    expect(calls.at(-3)).toBe('load:220');
    expect(calls.at(-2)).toBe('flush:2:3:64:80');
    expect(calls.at(-1)).toBe('end');
    expect(host.frame.depth).toBe(0);
    expect(recordView.getUint32(0,true)).toBe(0xffff);
    expect(recordView.getUint32(4,true)).toBe(0);
    expect(recordView.getUint32(8,true)).toBe(0);
  });

  it('runs the two 0x40BB48/0x40BB78 text wrappers in native order',()=>{
    const bufferOne={bytes:new Uint8Array(4)};
    const bufferTwo={bytes:new Uint8Array(4)};
    const calls:string[]=[];
    const messageArgs:unknown[][]=[];
    const host={
      bufferOne,bufferTwo,
      call:(address:string,...args:unknown[])=>{
        calls.push(address);
        if(address==='42f699')messageArgs.push(args);
        return 0;
      }
    };
    const first=Uint8Array.from([0x31,0]);
    const second=Uint8Array.from([0x32,0]);
    nativeShowStoryTextBufferOne(first,host);
    nativeShowStoryTextBufferTwo(second,host);
    expect([...bufferOne.bytes]).toEqual([0x31,0,0,0]);
    expect([...bufferTwo.bytes]).toEqual([0x32,0,0,0]);
    expect(calls).toEqual([
      '47650f','42f699','476612','42f699'
    ]);
    expect(messageArgs).toEqual([
      [{format:first,args:[]},2],
      [{format:second,args:[]},2]
    ]);
  });

  it('runs fifteen 0x432ED9 portrait frames before the final draw',async()=>{
    const records=[{bytes:new Uint8Array(0x0c)}];
    const view=new DataView(records[0].bytes.buffer);
    view.setUint32(0,10,true);
    view.setUint32(4,5,true);
    view.setUint32(8,6,true);
    const calls:Array<[string,...unknown[]]>=[];
    const portrait=Uint8Array.from({length:0x40*0x50},()=>3);
    const surface={bytes:new Uint8Array(0x40*0x50)};
    const surfaceState={
      currentSurface:0,originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:0x3f,bottom:0x4f}],
      drawModes:[7],drawValues:[0],strides:[0x40],
      bytes:surface.bytes
    };
    const host={
      portraitResourceOffsets:[0x100],
      surfaceResourceOffsets:[0x200],
      frame:{depth:0},
      palette:new Uint8Array(256*3),
      lookup:new Uint8Array(4096),
      beginPresentation:()=>calls.push(['begin']),
      endPresentation:()=>calls.push(['end']),
      characterRecord:()=>({bytes:new Uint8Array(0x48)}),
      commonRecord:{bytes:new Uint8Array(0x20)},
      loadResource:(offset:number)=>{
        calls.push(['load',offset]);
        return portrait;
      },
      blitSurface:()=>({
        state:surfaceState,
        host:{
          surfaceBytes:()=>surface.bytes,
          surfaceOffset:(_index:number,x:number,y:number)=>y*0x40+x,
          flush:()=>calls.push(['flush'])
        }
      }),
      readSurface:()=>({
        state:surfaceState,
        host:{
          surfaceBytes:()=>surface.bytes,
          surfaceOffset:(_index:number,x:number,y:number)=>y*0x40+x,
          flush:()=>{}
        }
      }),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return address==='47fa40'?0x1234:0;
      },
      waitTicks:(ticks:number)=>{calls.push(['wait',ticks]);}
    };

    await nativePresentStoryPortrait(records,0,0,1,1,host);

    expect(calls.filter(([address])=>address==='47fa40')[0])
      .toEqual(['47fa40',0x004ae4c8,0x100,0,4]);
    expect(calls.find(([address])=>address==='41fc89')?.[3]).toBe(0x1234);
    expect(calls.filter(([address])=>address==='wait')).toHaveLength(15);
    expect(calls.filter(([address])=>address==='begin')).toHaveLength(16);
    expect(calls.filter(([address])=>address==='end')).toHaveLength(16);
    expect(calls.filter(([address])=>address==='flush')).toHaveLength(16);
    const loads=calls.filter(([address])=>address==='load');
    expect(loads.slice(0,4)).toEqual([
      ['load',0x200],['load',0x20800],['load',0x200],['load',0x100]
    ]);
    expect(loads.at(-1)).toEqual(['load',0x100]);
    expect(calls.at(-1)?.[0]).toBe('end');
    expect(calls.some(([address])=>address==='41fc89')).toBe(true);
    expect(calls.some(([address])=>address==='load')).toBe(true);
    expect(host.frame.depth).toBe(0);
  });
});
