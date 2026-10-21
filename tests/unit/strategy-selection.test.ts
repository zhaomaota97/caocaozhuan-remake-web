import {describe,expect,it} from 'vitest';
import {
  nativeSelectStrategyTarget,type NativeStrategyTargetSelectionInput
} from '../../src/native/functions/strategySelection';

function dependencies(
  calls:string[],createResult:number,pollValues:number[],lookup:(raw:number)=>number
):NativeStrategyTargetSelectionInput['dependencies']{
  let pollIndex=0;
  return {
    createTargetGrid:(actor,position,current,same)=>{
      calls.push(`grid:${actor}:${position}:${current}:${same}`);return createResult;
    },
    drawSelection:(position,current,same)=>
      calls.push(`draw:${position}:${current}:${same}`),
    setGlobalTargetSlot:(actor)=>calls.push(`global:${actor}`),
    syncCursor:()=>calls.push('sync'),
    cursorMode:(actor)=>{calls.push(`mode:${actor}`);return 6;},
    effectShape:(effect)=>{calls.push(`shape:${effect}`);return 7;},
    pollSelection:()=>{const value=pollValues[pollIndex++]??0xff;calls.push(`poll:${value}`);return value;},
    lookupGridTarget:(raw)=>{const value=lookup(raw);calls.push(`lookup:${value}`);return value;},
    showTargetRejected:(same)=>calls.push(`rejected:${same}`),
    showSelectionFailure:()=>calls.push('failure'),
    applyCursorMove:(_state,x,y,width,height)=>
      calls.push(`move:${x}:${y}:${width}:${height}`),
    flushCursor:()=>calls.push('flush'),
    resetEffectCursor:()=>calls.push('reset')
  };
}

describe('native strategy target selection',()=>{
  it('preserves 0x45533D same-side selection and cleanup order',()=>{
    const records=Array.from({length:36},()=>({bytes:new Uint8Array(0x24)}));
    records[0].bytes.set([2,3],6);
    const uiState=new Uint8Array(0x1b90);
    uiState[0x54]=4;uiState[0x55]=5;uiState[0x61]=1;
    const calls:string[]=[];
    const result=nativeSelectStrategyTarget({
      uiState,actorSlot:0,currentTarget:1,mode:3,effectId:0x17,
      battleRecords:records,globalSelectionFlag:true,
      dependencies:dependencies(calls,1,[1],()=>1)
    });
    expect(result).toBe(1);
    expect(calls).toEqual([
      'grid:0:770:1:true','draw:770:1:true','sync','global:0','shape:23',
      'poll:1','lookup:1','draw:770:255:false','move:4:5:1:1','flush',
      'sync','reset'
    ]);
    expect(uiState[0x61]).toBe(0);
  });

  it('rejects opposite-side targets and reports selection failure',()=>{
    const records=Array.from({length:36},()=>({bytes:new Uint8Array(0x24)}));
    const uiState=new Uint8Array(0x1b90);
    const calls:string[]=[];
    const result=nativeSelectStrategyTarget({
      uiState,actorSlot:0,currentTarget:0xff,mode:2,effectId:3,
      battleRecords:records,globalSelectionFlag:true,
      dependencies:dependencies(calls,1,[1],()=>1)
    });
    expect(result).toBe(0xff);
    expect(calls).toContain('rejected:false');
    expect(calls).toContain('failure');
  });

  it('preserves initial grid failure path',()=>{
    const records=Array.from({length:2},()=>({bytes:new Uint8Array(0x24)}));
    const uiState=new Uint8Array(0x1b90);
    const calls:string[]=[];
    const result=nativeSelectStrategyTarget({
      uiState,actorSlot:0,currentTarget:0xff,mode:1,effectId:0,
      battleRecords:records,globalSelectionFlag:true,
      dependencies:dependencies(calls,0xff,[],()=>0xff)
    });
    expect(result).toBe(0xff);
    expect(calls).toEqual([
      'grid:0:0:255:false','sync','global:0','rejected:false',
      'draw:0:255:false','move:0:0:1:1','flush','sync','failure','reset'
    ]);
  });
});
