import {describe,expect,it,vi} from 'vitest';
import {
  nativeClearStrategyCursor,nativeCommitEffectRequest,nativeCommitScreenPosition,
  nativeExecuteEffectTargets,nativePrepareEffectPresentation,
  nativeSelectEffectClip,nativeSortEffectTargets,
  nativePresentEffectAt4218a9,
  type NativeExecuteEffectTargetsInput
} from '../../src/native/functions/strategyPresentation';

describe('native strategy presentation leaves',()=>{
  it('commits 0x4218A9 position only after a selected effect clip',()=>{
    const calls:string[]=[];
    const host={
      selectResource:(name:string)=>{calls.push(name);return 0;},
      setScreenPosition:(x:number,y:number)=>calls.push(`position:${x}:${y}`),
      wait:(ticks:number)=>calls.push(`wait:${ticks}`),
      present:()=>calls.push('present')
    };
    nativePresentEffectAt4218a9(3,10,20,host);
    expect(calls).toEqual(['MCALL_03_E5']);
    calls.length=0;
    nativePresentEffectAt4218a9(4,10,20,{
      ...host,selectResource:()=>1
    });
    expect(calls).toEqual(['position:10:20','wait:4','present']);
  });

  it('preserves all 0x45461C cursor size and coordinate branches',()=>{
    for(const [mode,x,y,expected] of [
      [0,18,20,[18,20,1,1]],
      [1,18,20,[17,19,3,3]],
      [2,0,20,[0,19,3,3]],
      [3,18,20,[16,18,5,5]],
      [4,18,20,[18,20,1,1]]
    ] as const){
      const record=new Uint8Array(0x70);
      record[0x54]=x;
      record[0x55]=y;
      record[0x61]=mode;
      const applyMove=vi.fn(),flushCursor=vi.fn();
      nativeClearStrategyCursor({record,applyMove,flushCursor});
      expect([record[0x54],record[0x55]]).toEqual([0xff,0xff]);
      expect(applyMove).toHaveBeenCalledWith(record,...expected);
      expect(flushCursor).toHaveBeenCalledOnce();
    }
    const missing=new Uint8Array(0x70);
    missing[0x54]=0xff;
    missing[0x55]=20;
    const applyMove=vi.fn(),flushCursor=vi.fn();
    nativeClearStrategyCursor({record:missing,applyMove,flushCursor});
    expect(applyMove).not.toHaveBeenCalled();
    expect(flushCursor).toHaveBeenCalledOnce();
  });

  it('preserves the 0x421879 set-wait-present order',()=>{
    const calls:string[]=[];
    nativeCommitScreenPosition(12,34,{
      setScreenPosition:(x,y)=>calls.push(`position:${x}:${y}`),
      wait:(frames)=>calls.push(`wait:${frames}`),
      present:()=>calls.push('present')
    });
    expect(calls).toEqual(['position:12:34','wait:4','present']);
  });

  it('preserves the 0x425452 Y/X insertion sort and parallel swaps',()=>{
    const state=new Uint8Array(0x4b4);
    state[0x0d]=3;state[0x0e]=1;state[0x0f]=2;state[0x10]=0xff;
    state[0x254]=0x80;state[0x255]=0x81;state[0x256]=0x82;
    const setDword=(offset:number,value:number)=>{
      for(let index=0;index<4;index++)state[offset+index]=value>>>(index*8);
    };
    setDword(0x84,30);setDword(0x88,10);setDword(0x8c,20);
    setDword(0x2d4,3);setDword(0x2d8,1);setDword(0x2dc,2);
    const battleRecords=Array.from({length:4},()=>({bytes:new Uint8Array(0x24)}));
    battleRecords[1].bytes.set([2,1],6);
    battleRecords[2].bytes.set([1,1],6);
    battleRecords[3].bytes.set([1,2],6);
    nativeSortEffectTargets({state,battleRecords});
    expect([...state.slice(0x0d,0x11)]).toEqual([2,1,3,0xff]);
    expect([...state.slice(0x254,0x257)]).toEqual([0x80,0,0x82]);
    expect([0x84,0x88,0x8c].map(offset=>
      state[offset]|(state[offset+1]<<8)|(state[offset+2]<<16)|(state[offset+3]<<24)
    )).toEqual([20,10,30]);
    expect([0x2d4,0x2d8,0x2dc].map(offset=>
      state[offset]|(state[offset+1]<<8)|(state[offset+2]<<16)|(state[offset+3]<<24)
    )).toEqual([3,0,2]);
  });

  it('preserves 0x40269B state/advance order',()=>{
    const calls:string[]=[],object={};
    nativeCommitEffectRequest(object,{
      setState:(target,mode)=>calls.push(`state:${target===object}:${mode}`),
      advance:(target,value)=>calls.push(`advance:${target===object}:${value}`)
    });
    expect(calls).toEqual(['state:true:3','advance:true:1']);
  });

  it('preserves 0x4217FF MCALL filename formatting and return value',()=>{
    const selected:string[]=[];
    for(const [code,expected] of [[100,'MCALL_00_E5'],[101,'MCALL_01_E5'],
      [108,'MCALL_08_E5'],[255,'MCALL_55_E5']] as const){
      expect(nativeSelectEffectClip(code,{
        selectResource:(filename)=>{selected.push(filename);return code+1;}
      })).toBe(code+1);
      expect(selected.at(-1)).toBe(expected);
    }
  });

  it('preserves 0x4214BF target coordinates, resource map, frame count and order',()=>{
    const state=new Uint8Array(0x4b4);
    state[0]=3;state[0x0d]=1;state[0x0e]=2;state[0x0f]=0xff;
    const battleRecords=Array.from({length:3},()=>({bytes:new Uint8Array(0x24)}));
    battleRecords[1].bytes.set([2,3],6);
    const calls:string[]=[];
    nativePrepareEffectPresentation({
      state,battleRecords,
      dependencies:{
        fallbackPresentation:()=>calls.push('fallback'),
        screenDimensions:()=>({width:400,height:300}),
        prepareTargetOrigin:()=>calls.push('origin'),
        targetScreenPosition:()=>({x:10,y:20}),
        setScreenPosition:(x,y)=>calls.push(`position:${x}:${y}`),
        wait:(frames)=>calls.push(`wait:${frames}`),
        present:()=>calls.push('present'),
        handleSpecialEffect:()=>calls.push('special'),
        loadEffectResource:(code)=>calls.push(`resource:${code}`),
        highlightEffectTargets:()=>{calls.push('highlight');return true;},
        applyEffectTargets:()=>calls.push('apply'),
        finishEffectRequest:()=>calls.push('finish'),
        beginEffectFrame:()=>calls.push('begin'),
        updateTargetPresentation:(target)=>calls.push(`target:${target}`)
      }
    });
    expect([state[0x2cb],state[0x2cc]]).toEqual([2,3]);
    expect(calls).toEqual([
      'fallback','origin','resource:1','highlight','apply','finish',
      'begin','target:1','target:2','wait:15','present'
    ]);
  });

  it('preserves 0x4214BF centered flag path and 0xFF remap',()=>{
    const state=new Uint8Array(0x4b4);
    state[0]=0x42;state[0x0d]=1;state[0x0e]=0xff;state[0x10]=0xff;state[0x4b0]=1;
    const battleRecords=[{bytes:new Uint8Array(0x24)},{bytes:new Uint8Array(0x24)}];
    const calls:string[]=[];
    nativePrepareEffectPresentation({
      state,battleRecords,
      dependencies:{
        fallbackPresentation:()=>calls.push('fallback'),
        screenDimensions:()=>({width:400,height:300}),
        prepareTargetOrigin:()=>calls.push('origin'),
        targetScreenPosition:()=>({x:0,y:0}),
        setScreenPosition:(x,y)=>calls.push(`position:${x}:${y}`),
        wait:(frames)=>calls.push(`wait:${frames}`),
        present:()=>calls.push('present'),
        handleSpecialEffect:()=>calls.push('special'),
        loadEffectResource:(code)=>calls.push(`resource:${code}`),
        highlightEffectTargets:()=>{calls.push('highlight');return false;},
        applyEffectTargets:()=>calls.push('apply'),
        finishEffectRequest:()=>calls.push('finish'),
        beginEffectFrame:()=>calls.push('begin'),
        updateTargetPresentation:(target)=>calls.push(`target:${target}`)
      }
    });
    expect(calls).toEqual([
      'fallback','position:200:206','wait:4','present','begin',
      'target:1','wait:10','present'
    ]);
    expect([...state.slice(0x4b0,0x4b4)]).toEqual([0,0,0,0]);
  });

  function targetDependencies(calls:string[]):NativeExecuteEffectTargetsInput['dependencies']{
    return {
      rotateFacing:()=>calls.push('rotate'),
      focusTarget:(target)=>calls.push(`focus:${target}`),
      presentTargetEffect:(code,target)=>{
        calls.push(`effect:${code}:${target}`);
      },
      wait:(frames)=>calls.push(`wait:${frames}`),
      present:()=>calls.push('present'),
      maximumHp:()=>200,
      maximumMp:()=>100,
      applyTargetResource:(target,mode,hp,mp)=>{
        calls.push(`resource:${target}:${mode}:${hp}:${mp}`);
      },
      shouldTriggerCounter:()=>false,
      triggerCounter:(target,interactive)=>calls.push(`counter:${target}:${interactive}`),
      counterAllowed:()=>false,
      updateCharacterPresentation:(actor,value)=>
        calls.push(`update:${actor}:${value}`),
      refreshActor:(actor)=>calls.push(`refresh:${actor}`)
    };
  }

  it('preserves 0x4224A8 zero-value presentation path',()=>{
    const state=new Uint8Array(0x4b4);
    state[0]=0;state[1]=1;state[0x0d]=1;state[0x0e]=0xff;
    state[0x255]=0;state[0x2ca]=1;
    const battleRecords=[{bytes:new Uint8Array(0x24)},{bytes:new Uint8Array(0x24)}];
    battleRecords[1].bytes[0]=8;
    for(let index=0;index<4;index++)state[0x2d8+index]=7>>>(index*8);
    const calls:string[]=[];
    nativeExecuteEffectTargets({
      state,battleRecords,classIds:[0,0],
      dependencies:targetDependencies(calls)
    });
    expect(calls).toEqual([
      'rotate','focus:1','effect:45:1','wait:8','present','update:8:7','refresh:8'
    ]);
  });

  it('preserves 0x4224A8 status, resource and HP/MP writeback',()=>{
    const state=new Uint8Array(0x4b4);
    state[0]=0;state[1]=1;state[0x0d]=1;state[0x0e]=0xff;
    state[0x255]=0x71;
    for(let index=0;index<4;index++){
      state[0x84+index]=25>>>(index*8);
      state[0x2d8+index]=9>>>(index*8);
    }
    const battleRecords=[{bytes:new Uint8Array(0x24)},{bytes:new Uint8Array(0x24)}];
    battleRecords[1].bytes[0]=8;
    for(let index=0;index<4;index++){
      battleRecords[1].bytes[0x10+index]=100>>>(index*8);
      battleRecords[1].bytes[0x14+index]=50>>>(index*8);
    }
    const calls:string[]=[];
    nativeExecuteEffectTargets({
      state,battleRecords,classIds:[0,0],
      dependencies:targetDependencies(calls)
    });
    expect(calls).toEqual([
      'rotate','focus:1','refresh:8','effect:48:1',
      'resource:1:1:25:0','update:8:9','refresh:8'
    ]);
    expect(battleRecords[1].bytes[0x1e]&8).toBe(8);
    expect(battleRecords[1].bytes[0x10]).toBe(75);
    expect(battleRecords[1].bytes[0x14]).toBe(50);
  });
});
