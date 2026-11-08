import {describe,expect,it} from 'vitest';
import {
  createNativeStrategyTargetSelection,nativeSelectStrategyTarget,
  type NativeStrategyTargetSelectionInput
} from '../../src/native/functions/strategySelection';
import {
  NATIVE_CANNOT_ATTACK_ALLY_FORMAT,NATIVE_NO_ALLY_IN_RANGE_FORMAT
} from '../../src/native/functions/nativeMessages';

const encoded=(bytes:Uint8Array)=>`bytes:${Array.from(bytes)
  .map(value=>value.toString(16).padStart(2,'0')).join('')}`;

function dependencies(
  calls:string[],createResult:number,pollValues:number[],
  gridValues:number[]=[],targetValues:number[]=[],
  friendlyValues:number[]=[],status=7
):NativeStrategyTargetSelectionInput['dependencies']{
  let pollIndex=0,gridIndex=0,targetIndex=0,friendlyIndex=0;
  return {
    call:(address,...args)=>{
      const value=args.map(arg=>arg instanceof Uint8Array&&arg.length<=64
        ?encoded(arg)
        :typeof arg==='object'?'object':String(arg))
        .join(',');
      calls.push(`call:${address}:${value}`);
      if(address==='425ad0')return status;
      if(address==='406710')return friendlyValues[friendlyIndex++]??0;
      if(address==='435884')return targetValues[targetIndex++]??0xff;
      return 0;
    },
    clearTargetGrid:()=>calls.push('clear'),
    nativeCreateTargetGrid436586:(actor,position,current,same)=>{
      calls.push(`grid:${actor}:${position}:${current}:${same}`);
      return createResult;
    },
    prepareCursor:(mode,origin,include)=>{
      calls.push(`prepare:${mode}:${origin}:${include}`);
    },
    targetGridCell:()=>gridValues[gridIndex++]??0,
    setGlobalTargetSlot:(actor)=>calls.push(`global:${actor}`),
    nativePollTargetSelection4541a9:()=>{
      const value=pollValues[pollIndex++]??0xff;
      calls.push(`poll:${value}`);
      return value;
    }
  };
}

function records():{bytes:Uint8Array}[]{
  const values=Array.from({length:36},()=>({bytes:new Uint8Array(0x24)}));
  values[0]!.bytes.set([2,3],6);
  return values;
}

function select(
  calls:string[],createResult:number,pollValues:number[],
  gridValues:number[]=[],targetValues:number[]=[],
  friendlyValues:number[]=[],mode=3,globalSelectionFlag=true,status=7
):number{
  const uiState=new Uint8Array(0x1b90);
  uiState[0x61]=1;
  return nativeSelectStrategyTarget({
    uiState,actorSlot:0,currentTarget:1,mode,effectId:0x17,
    battleRecords:records(),globalSelectionFlag,globalFallback:0x5a,
    dependencies:dependencies(
      calls,createResult,pollValues,gridValues,targetValues,
      friendlyValues,status
    )
  });
}

describe('native strategy target selection',()=>{
  it('preserves 0x45533D same-side selection and cleanup order',()=>{
    const calls:string[]=[];
    const result=select(calls,1,[1],[0],[1],[1,1]);
    expect(result).toBe(1);
    expect(calls).toEqual([
      'call:425ad0:object','clear','grid:0:770:1:true',
      'prepare:1:770:true','call:453b13:object','global:0',
      `call:425b50:${0x004af4c0+0x17*0x46}`,
      'poll:1','call:435884:1',
      'call:406710:object','call:406710:object',
      'call:4539dc:4932176,770,255,0','call:45461c:object',
      'call:453b13:object','call:42b81b:0'
    ]);
  });

  it('keeps rejected opposite-side candidates in the polling loop',()=>{
    const calls:string[]=[];
    const result=select(
      calls,1,[1,2],[0,0],[1,2],[0,0,0,1],2
    );
    expect(result).toBe(2);
    expect(calls.filter(call=>call==='call:47467a:4942256,2,1'))
      .toHaveLength(1);
    expect(calls).toContain(
      `call:42f699:${encoded(NATIVE_CANNOT_ATTACK_ALLY_FORMAT)},2`
    );
  });

  it('runs the initial grid failure cleanup without polling',()=>{
    const calls:string[]=[];
    const result=select(calls,0xff,[],[]);
    expect(result).toBe(0xff);
    expect(calls).toEqual([
      'call:425ad0:object','clear','grid:0:770:1:true',
      'prepare:1:770:true','call:453b13:object','global:0',
      `call:42f699:${encoded(NATIVE_NO_ALLY_IN_RANGE_FORMAT)},2`,
      `call:425b50:${0x004af4c0+0x17*0x46}`,
      'call:4539dc:4932176,770,255,0','call:45461c:object',
      'call:453b13:object','call:47467a:4942256,1,1',
      'call:42c600:','call:42b81b:0'
    ]);
  });

  it('returns the global fallback outside the modal branch',()=>{
    const calls:string[]=[];
    const result=select(calls,1,[],[],[],[],1,false,0);
    expect(result).toBe(0x5a);
    expect(calls).toEqual(['call:425ad0:object']);
  });

  it('resumes one native selection frame across rejected clicks',()=>{
    const calls:string[]=[];
    const continuation=createNativeStrategyTargetSelection({
      uiState:new Uint8Array(0x1b90),actorSlot:0,currentTarget:0xff,
      mode:2,effectId:0x17,battleRecords:records(),
      globalSelectionFlag:true,globalFallback:0xff,
      dependencies:dependencies(
        calls,1,[],[0,0],[1,2],[0,0,0,1]
      )
    });
    expect(continuation.next()).toEqual({status:'poll'});
    expect(continuation.next(1)).toEqual({status:'poll'});
    expect(continuation.next(2)).toEqual({status:'complete',selected:2});
    expect(calls.filter(call=>call==='clear')).toHaveLength(1);
    expect(calls.filter(call=>
      call===`call:42f699:${encoded(NATIVE_CANNOT_ATTACK_ALLY_FORMAT)},2`
    )).toHaveLength(1);
    expect(calls.filter(call=>call==='call:4539dc:4932176,770,255,0'))
      .toHaveLength(1);
  });
});
