import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';
import nativeTurnTwo from '../fixtures/native-slot0-turn-two';

const commandActorTable=readFileSync(
  'analysis/live-startup-20261029-101633/'
  +'post-load-command-109-actors-runtime.bin'
).toString('hex');
const loadedActorTable=readFileSync(
  'analysis/live-startup-20261029-101633/'
  +'load-slot0-snapshot-loaded-actors.bin'
).toString('hex');
const followupActorTable=readFileSync(
  'analysis/live-startup-20261029-112336/'
  +'post-load-followup-command-109-actors-runtime.bin'
).toString('hex');

type Snapshot={
  rng:number;
  battleState:string;
  actorTable:string;
  actors:Array<{
    slot:number;unitId:number;x:number;y:number;hp:number;mp:number;
    flags:number;order:number;attackMode:number;status:number;
  }>;
};

function stableBattleState(hex:string){
  const bytes=Uint8Array.from(
    hex.match(/../g)??[],value=>Number.parseInt(value,16)
  );
  return {
    mapId:bytes[0],commandState:bytes[1],turn:bytes[2],width:bytes[3],
    weather:bytes[4],sideMode:bytes[0x10],activeFrame:bytes[0x14]
  };
}

function firstActorTableDifference(actual:string,expected:string){
  const actualBytes=Buffer.from(actual,'hex');
  const expectedBytes=Buffer.from(expected,'hex');
  const length=Math.max(actualBytes.length,expectedBytes.length);
  for(let index=0;index<length;index++){
    if(actualBytes[index]!==expectedBytes[index])return {
      index,slot:Math.trunc(index/0x24),offset:index%0x24,
      actual:actualBytes[index],expected:expectedBytes[index]
    };
  }
  return undefined;
}

test('fixed-seed slot 0 reaches both native command-109 actor boundaries',async({page})=>{
  test.setTimeout(420_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);

  await page.evaluate(async(seed)=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv00${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);
    port.session.scenarioId=0;
    port.session.battleScript=new Uint8Array(await (await fetch(
      '/assets/native-extracted/runtime-game/S_00.eex'
    )).arrayBuffer());
    port.session.currentSide='player';
    port.session.openingComplete=true;
    port.session.rng.state=seed;
    // The native trace is captured after 0x44A3F6 enters the battle session,
    // which sets the active frame count before the first AI text wait.
    port.state.memory.writeU32(0x004b3d08+0x14,1);
    const memory=port.state.memory;
    const stateOffset=0x004b3d08-memory.base;
    const snapshot=()=>({
      rng:port.session.rng.state,
      battleState:[...memory.bytes.subarray(stateOffset,stateOffset+0x20)]
        .map((value:number)=>value.toString(16).padStart(2,'0')).join(''),
      actorTable:[...memory.bytes.subarray(
        0x004b2c50-memory.base,
        0x004b2c50-memory.base+0x73*0x24
      )].map((value:number)=>value.toString(16).padStart(2,'0')).join(''),
      actors:port.state.units
        .filter((unit:any)=>!unit.hidden&&unit.hp>0)
        .map((unit:any)=>{
          const actorOffset=0x004b2c50+unit.slot*0x24;
          return {
            slot:unit.slot,unitId:unit.unitId&0xfff,x:unit.x,y:unit.y,
            hp:unit.hp,mp:unit.mp,
            flags:memory.readU8(actorOffset+0x0d),
            order:memory.readU8(actorOffset+0x0b),
            attackMode:unit.attackMode,
            status:memory.readU8(actorOffset+0x1e)
          };
        }).sort((first:any,second:any)=>first.slot-second.slot)
    });
    (window as any).__nativeTurn={
      first:undefined as Snapshot|undefined,
      second:undefined as Snapshot|undefined,
      textWaits:0,
      initialActorTable:undefined as string|undefined,
      rngTrace:[] as Array<{kind:string;value:number}>,
      done:false,error:undefined as string|undefined
    };
    (window as any).__nativeTurn.initialActorTable=[...memory.bytes.subarray(
      0x004b2c50-memory.base,0x004b2c50-memory.base+0x73*0x24
    )].map((value:number)=>value.toString(16).padStart(2,'0')).join('');
    const traceRng=(kind:string)=>{
      (window as any).__nativeTurn.rngTrace.push({
        kind,value:port.session.rng.state
      });
    };
    const runAiSide=port.session.runAiSide.bind(port.session);
    port.session.runAiSide=async(side:string,reset:number)=>{
      traceRng(`ai-${side}-before`);
      const result=await runAiSide(side,reset);
      traceRng(`ai-${side}-after`);
      return result;
    };
    const applyWeather=port.session.applyNativeTurnWeather.bind(port.session);
    port.session.applyNativeTurnWeather=async()=>{
      traceRng('weather-before');
      const result=await applyWeather();
      traceRng('weather-after');
      return result;
    };
    const resetSession=port.session.resetNativeBattleSession44d427.bind(
      port.session
    );
    port.session.resetNativeBattleSession44d427=async()=>{
      traceRng('battle-reset-before');
      await resetSession();
      traceRng('battle-reset-after');
    };
    const showNativeBattleText=port.renderer.showNativeBattleText.bind(
      port.renderer
    );
    port.renderer.showNativeBattleText=async(...args:any[])=>{
      (window as any).__nativeTurn.textWaits++;
      if((window as any).__nativeTurn.textWaits===1){
        (window as any).__nativeTurn.first=snapshot();
      }
      await showNativeBattleText(...args);
    };
    const runEndTurn=port.session.endTurn.bind(port.session);
    port.session.endTurn=async()=>{
      try{return await runEndTurn();}
      catch(error){ (window as any).__nativeTurn.error=String(error); }
      finally{
        (window as any).__nativeTurn.second=snapshot();
        (window as any).__nativeTurn.done=true;
      }
    };
  },nativeTurnTwo.seed);

  await page.evaluate(()=>document.querySelector<HTMLButtonElement>(
    '#end-turn'
  )!.click());

  const first=await expect.poll(()=>page.evaluate(
    ()=>(window as any).__nativeTurn?.first as Snapshot|undefined
  ),{timeout:180_000}).not.toBeUndefined().then(()=>page.evaluate(
    ()=>(window as any).__nativeTurn.first as Snapshot
  ));
  expect(firstActorTableDifference(
    await page.evaluate(()=>(window as any).__nativeTurn.initialActorTable),
    loadedActorTable
  )).toBeUndefined();
  expect(await page.evaluate(()=>{
    const memory=(window as any).nativePort.state.memory;
    const address=0x004b2c50+38*0x24;
    return {
      x:memory.readU8(address+6),y:memory.readU8(address+7),
      hp:memory.readU32(address+0x10),mp:memory.readU32(address+0x14),
      order:memory.readU8(address+0x0b),status:memory.readU8(address+0x0c),
      flags:memory.readU8(address+0x0d),mode:memory.readU8(address+0x0e)
    };
  })).toEqual({
    x:9,y:15,hp:0,mp:5,order:3,status:3,flags:0,mode:1
  });
  expect(first.rng).toBe(nativeTurnTwo.first.rng);
  expect(firstActorTableDifference(first.actorTable,commandActorTable))
    .toBeUndefined();
  expect(first.actors).toEqual(nativeTurnTwo.first.active);
  expect(stableBattleState(first.battleState)).toEqual(
    stableBattleState(nativeTurnTwo.first.battleState)
  );

  await page.evaluate(()=>{
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    (window as any).__nativeTurn.clickTimer=setInterval(()=>{
      if((window as any).nativePort.renderer.pendingBattleTextAdvance){
        canvas.dispatchEvent(new PointerEvent('pointerdown',{
          bubbles:true,button:0
        }));
      }
    },30);
  });
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).__nativeTurn?.done
  ),{timeout:300_000}).toBe(true);
  await page.evaluate(()=>clearInterval(
    (window as any).__nativeTurn.clickTimer
  ));
  const result=await page.evaluate(()=>({
    second:(window as any).__nativeTurn.second as Snapshot|undefined,
    error:(window as any).__nativeTurn.error as string|undefined,
    session:{
      turn:(window as any).nativePort.session.currentTurn,
      side:(window as any).nativePort.session.currentSide,
      mapId:(window as any).nativePort.state.mapId,
      unsupported:(window as any).nativePort.session.lastUnsupported,
      ended:(window as any).nativePort.session.battleEnded
    },
    rngTrace:(window as any).__nativeTurn.rngTrace
    ,initialActorTable:(window as any).__nativeTurn.initialActorTable
  }));
  expect(result.error).toBeUndefined();
  expect(firstActorTableDifference(
    result.initialActorTable!,loadedActorTable
  )).toBeUndefined();
  expect(firstActorTableDifference(
    result.second!.actorTable,followupActorTable
  )).toBeUndefined();
  expect(result.second?.actors).toEqual(nativeTurnTwo.followup.active);
  expect(stableBattleState(result.second!.battleState)).toEqual(
    stableBattleState(nativeTurnTwo.followup.battleState)
  );
  expect(result.rngTrace.slice(0,3)).toEqual([
    {kind:'ai-ally-before',value:nativeTurnTwo.seed},
    {kind:'ai-ally-after',value:nativeTurnTwo.rngAfterAlliedPass},
    {kind:'battle-reset-before',value:nativeTurnTwo.rngAfterAlliedPass}
  ]);
  const reseeded=result.rngTrace[3]!;
  expect(reseeded.kind).toBe('battle-reset-after');
  expect(reseeded.value).toBeLessThan(0x7fffffff);
  expect(reseeded.value).not.toBe(nativeTurnTwo.rngAfterAlliedPass);
  expect(result.second?.rng).toBe(reseeded.value);
  expect(errors).toEqual([]);
});
