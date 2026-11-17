import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import nativeEntry from '../fixtures/native-s00-new-game-entry';

test('S00 skip-story entry preserves the deterministic native opening AI prefix',async({page})=>{
  test.setTimeout(90_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
    let port:any;
    Object.defineProperty(window,'nativePort',{
      configurable:true,
      get(){return port;},
      set(value){
        port=value;
        const session=value?.session;
        if(!session||session.__s00EntryTraceInstalled)return;
        session.__s00EntryTraceInstalled=true;
        const sideTrace:any[]=[];
        const controlTrace:any[]=[];
        const unitRemovals:any[]=[];
        (window as any).__s00SideTrace=sideTrace;
        (window as any).__s00ControlTrace=controlTrace;
        (window as any).__s00UnitRemovals=unitRemovals;
        const playUnitRemoval=value.renderer.playUnitRemoval.bind(
          value.renderer
        );
        value.renderer.playUnitRemoval=async(
          unit:any,mode:number,onSound?:Function
        )=>{
          unitRemovals.push({slot:unit.slot,mode});
          return playUnitRemoval(unit,mode,onSound);
        };
        const runAiSide=session.runAiSide.bind(session);
        session.runAiSide=async(side:string)=>{
          const row={
            side,startCommandIndex:session.eexCommandTrace.length,
            endCommandIndex:-1
          };
          sideTrace.push(row);
          controlTrace.push({kind:'ai-side',side});
          try{
            return await runAiSide(side);
          }finally{
            row.endCommandIndex=session.eexCommandTrace.length;
          }
        };
        const runOpeningEvent=session.runOpeningEvent.bind(session);
        session.runOpeningEvent=async(
          script:Uint8Array,segment=0,branchNumber=0
        )=>{
          controlTrace.push({kind:'opening-event',segment,branchNumber});
          return runOpeningEvent(script,segment,branchNumber);
        };
        const trace:any[]=[];
        (window as any).__s00EntryTrace=trace;
        const choose=session.chooseAiAction.bind(session);
        session.chooseAiAction=async(actor:any,candidates:any[])=>{
          const plan=await choose(actor,candidates);
          trace.push({
            actorSlot:actor.slot,kind:plan?.kind??null,
            targetSlot:plan?.target?.slot??null,path:plan?.path??[]
          });
          return plan;
        };
        const commit=session.commitNativeAiTargetAction.bind(session);
        session.commitNativeAiTargetAction=(actor:any)=>{
          const result=commit(actor);
          if(actor.slot===40){
            const memory=value.state.memory;
            (window as any).__s00AiAfterSlot40=[15,16,17,35,36,37,38,39,40]
              .map(slot=>{
                const address=0x004b2c50+slot*0x24;
                return{
                  slot,unitId:memory.readU16(address),x:memory.readU8(address+6),
                  y:memory.readU8(address+7),hp:memory.readU32(address+0x10),
                  mp:memory.readU32(address+0x14),status:memory.readU8(address+0x0c),
                  flags:memory.readU8(address+0x0d),
                  actionMode:memory.readU8(address+0x0e),
                  direction:memory.readU8(address+0x0f),
                  statusFlags:memory.readU8(address+0x1e)
                };
              });
          }
          return result;
        };
        const movementOverlaps:any[]=[];
        (window as any).__s00MovementOverlaps=movementOverlaps;
        const animatePath=value.renderer.animatePath.bind(value.renderer);
        value.renderer.animatePath=async(
          unit:any,path:number[],onStep:Function
        )=>animatePath(unit,path,(x:number,y:number,direction:number)=>{
          onStep(x,y,direction);
          const cells=new Map<string,number[]>();
          for(const row of value.state.units){
            if(row.hidden||row.hp<=0)continue;
            const cell=`${row.x},${row.y}`;
            cells.set(cell,[...(cells.get(cell)??[]),row.slot]);
          }
          for(const [cell,slots] of cells){
            if(slots.length>1)movementOverlaps.push({cell,slots});
          }
        });
        (window as any).__s00BattleTextTimer=setInterval(()=>{
          value.renderer.pendingBattleTextAdvance?.();
        },50);
        const renderer=value.renderer;
        const phaseTransitions:any[]=[];
        let phase:any;
        const begin=renderer.beginNativeBattlePhaseTransition.bind(renderer);
        renderer.beginNativeBattlePhaseTransition=(color:number,columns:number,rows:number)=>{
          phase={hatchColor:color,rows,columns:[],labels:[],clearAfter:null};
          phaseTransitions.push(phase);
          return begin(color,columns,rows);
        };
        const setColumn=renderer.setNativeBattlePhaseColumn.bind(renderer);
        renderer.setNativeBattlePhaseColumn=(column:number)=>{
          phase?.columns.push(column);
          return setColumn(column);
        };
        const addText=renderer.addNativeBattlePhaseText.bind(renderer);
        renderer.addNativeBattlePhaseText=(...args:any[])=>{
          phase?.labels.push(String(args[0]).replace(/\0.*$/s,''));
          return addText(...args);
        };
        const beginClear=renderer.beginNativeBattlePhaseClear.bind(renderer);
        renderer.beginNativeBattlePhaseClear=()=>{
          if(phase)phase.clearAfter=phase.columns.length;
          return beginClear();
        };
        const end=renderer.endNativeBattlePhaseTransition.bind(renderer);
        renderer.endNativeBattlePhaseTransition=()=>{
          if(phase)phase.completed=true;
          phase=undefined;
          return end();
        };
        (window as any).__s00PhaseTransitions=phaseTransitions;
      }
    });
  });
  await page.goto('/?scenario=0&skipStory=1&mute=1&rngSeed=0');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:60_000}).toBe(true);

  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const memory=port.state.memory;
    const actorRows=(nativeSlots:number[])=>nativeSlots.map(slot=>{
      const address=0x004b2c50+slot*0x24;
      return {
        slot,unitId:memory.readU16(address),x:memory.readU8(address+6),
        y:memory.readU8(address+7),hp:memory.readU32(address+0x10),
        mp:memory.readU32(address+0x14),status:memory.readU8(address+0x0c),
        flags:memory.readU8(address+0x0d),actionMode:memory.readU8(address+0x0e),
        direction:memory.readU8(address+0x0f),statusFlags:memory.readU8(address+0x1e)
      };
    });
    return {
      unsupported:port.session.lastUnsupported,
      preexecuted:port.session.preexecutedSetupCommands,
      runtimeMode:memory.readU8(0x004ac63c),
      musicSelection:memory.readU8(0x004b0770+4),
      scenarioText:port.session.scenarioText,
      displayTurn:port.session.nativeDisplayTurn,
      currentSide:port.session.currentSide,
      weather:memory.readU8(0x004b3d08+4),
      season:memory.readU8(0x004b3d08+0x11),
      npcActors:actorRows([18,19,20,23,24,35,36,37,38,39,40,41,42,43,44,45,46,47,48]),
      playerActors:actorRows([15,16,17]),
      initialAiTrace:(window as any).__s00EntryTrace,
      sideTrace:(window as any).__s00SideTrace,
      controlTrace:(window as any).__s00ControlTrace,
      unitRemovals:(window as any).__s00UnitRemovals,
      eexTrace:port.session.eexCommandTrace.map((row:any)=>({
        offset:row.offset,opcode:row.opcode
      })),
      phaseTransitions:(window as any).__s00PhaseTransitions,
      initialAiAfterSlot40:(window as any).__s00AiAfterSlot40,
      movementOverlaps:(window as any).__s00MovementOverlaps,
      terrain:Array.from(port.state.terrain),
      markers:port.state.markers.map((marker:any)=>({
        x:marker.x,y:marker.y,kind:marker.kind
      })),
      terrainOverlaySize:port.state.terrainOverlay.size,
      occupancy:Array.from(port.state.occupancy),
      activePositionSlots:port.state.units.filter((unit:any)=>
        memory.readU8(0x004b2c50+unit.slot*0x24+0x0c)===2
        &&memory.readU32(0x004b2c50+unit.slot*0x24+0x10)>0
      ).map((unit:any)=>({slot:unit.slot,x:unit.x,y:unit.y})),
      visible:port.state.units.filter((unit:any)=>!unit.hidden).map(
        (unit:any)=>unit.slot
      )
    };
  });

  expect(result.unsupported).toEqual([]);
  expect(result.runtimeMode).toBe(3);
  expect(result.musicSelection).toBe(8);
  expect(result.scenarioText).toContain('胜利条件');
  expect({displayTurn:result.displayTurn,currentSide:result.currentSide})
    .toEqual({
    displayTurn:1,currentSide:'player'
  });
  expect({weather:result.weather,season:result.season})
    .toEqual({weather:1,season:1});
  expect(result.playerActors).toEqual(nativeEntry.nativePlayerActors);
  const actionIdentity=(row:any)=>({
    actorSlot:row.actorSlot,kind:row.kind,targetSlot:row.targetSlot
  });
  expect(result.initialAiTrace.slice(
    0,nativeEntry.nativeInitialAiTrace.length
  ).map(actionIdentity)).toEqual(
    nativeEntry.nativeInitialAiTrace.map(actionIdentity)
  );
  const branch10Start=result.eexTrace.findIndex(
    (row:any)=>row.offset===0x1e23&&row.opcode===79
  );
  const branch11Start=result.eexTrace.findIndex(
    (row:any)=>row.offset===0x1ecd&&row.opcode===76
  );
  const allySide=result.sideTrace.find((row:any)=>row.side==='ally');
  const enemySide=result.sideTrace.find((row:any)=>row.side==='enemy');
  expect(branch10Start).toBeGreaterThan(-1);
  expect(branch11Start).toBeGreaterThan(branch10Start);
  expect(allySide.startCommandIndex).toBeGreaterThan(branch10Start);
  // The side loop itself emits no top-level EEX commands, so it shares the
  // next command index with branch 1/1 while still completing beforehand.
  expect(allySide.startCommandIndex).toBeLessThanOrEqual(branch11Start);
  expect(enemySide.startCommandIndex).toBeGreaterThan(branch11Start);
  const allyControlIndex=result.controlTrace.findIndex(
    (row:any)=>row.kind==='ai-side'&&row.side==='ally'
  );
  const branch11ControlIndex=result.controlTrace.findIndex(
    (row:any)=>row.kind==='opening-event'
      &&row.segment===1&&row.branchNumber===1
  );
  const enemyControlIndex=result.controlTrace.findIndex(
    (row:any)=>row.kind==='ai-side'&&row.side==='enemy'
  );
  expect(allyControlIndex).toBeGreaterThan(-1);
  expect(branch11ControlIndex).toBeGreaterThan(allyControlIndex);
  expect(enemyControlIndex).toBeGreaterThan(branch11ControlIndex);
  expect(result.unitRemovals).toEqual([
    {slot:23,mode:0},{slot:24,mode:0},{slot:20,mode:0}
  ]);
  expect(result.phaseTransitions).toHaveLength(4);
  expect(result.phaseTransitions.map((phase:any)=>phase.hatchColor))
    .toEqual([45,45,63,45]);
  expect(result.phaseTransitions[0].labels).toEqual(expect.arrayContaining([
    '我军阶段','第 1回合'
  ]));
  expect(result.phaseTransitions[2].labels).toEqual([
    '敌军阶段','敌军阶段','敌军阶段'
  ]);
  expect(result.phaseTransitions[0].columns.slice(0,20))
    .toEqual(Array.from({length:20},(_,index)=>index));
  expect(result.phaseTransitions[2].columns.slice(0,20))
    .toEqual(Array.from({length:20},(_,index)=>19-index));
  expect(result.phaseTransitions.every((phase:any)=>
    phase.completed&&phase.clearAfter===20
  )).toBe(true);
  expect(result.initialAiAfterSlot40)
    .toEqual(nativeEntry.nativeInitialAiAfterSlot40);
  expect(result.movementOverlaps).toEqual([]);
  expect(result.npcActors.find((actor:any)=>actor.slot===18)?.flags).toBe(0);
  expect(result.npcActors.find((actor:any)=>actor.slot===19)?.flags).toBe(0);
  expect([37,38,39,40,41,42].map(slot=>
    result.npcActors.find((actor:any)=>actor.slot===slot)?.flags
  )).toEqual([8,0,0,0,0,8]);
  expect([18,19,37,38,39,40,41,42].map(slot=>
    result.npcActors.find((actor:any)=>actor.slot===slot)
  )).toEqual(nativeEntry.nativePlayerPhaseActors);
  const activeCells=result.activePositionSlots.map(
    (actor:{x:number;y:number})=>`${actor.x},${actor.y}`
  );
  expect(new Set(activeCells).size).toBe(activeCells.length);
  for(const actor of result.activePositionSlots){
    expect(result.occupancy[actor.y*nativeEntry.width+actor.x]).toBe(actor.slot);
  }
  expect(result.terrain).toEqual(Array.from(Buffer.from(
    nativeEntry.terrainBase64,'base64'
  )));
  expect(result.markers).toEqual([]);
  expect(result.terrainOverlaySize).toBe(0);
  expect(errors).toEqual([]);
  await page.evaluate(()=>clearInterval((window as any).__s00BattleTextTimer));
});

test('native new game completes R_00 before loading the S00 battlefield',async({page})=>{
  test.setTimeout(150_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
    (window as any).__nativeBattleEntryTitleSeen=false;
    (window as any).__nativeBattleEntryTitleTopF0=0;
    const timer=window.setInterval(()=>{
      const renderer=(window as any).nativePort?.renderer;
      if(renderer?.nativeBattleEntryTitleState?.().visible){
        (window as any).__nativeBattleEntryTitleSeen=true;
        const canvas=document.querySelector<HTMLCanvasElement>('#battle');
        const pixels=canvas?.getContext('2d')?.getImageData(0,0,640,56).data;
        let f0=0;
        if(pixels)for(let offset=0;offset<pixels.length;offset+=4){
          if(pixels[offset]===0xf0&&pixels[offset+1]===0xf0
            &&pixels[offset+2]===0xf0)f0++;
        }
        (window as any).__nativeBattleEntryTitleTopF0=f0;
        window.clearInterval(timer);
      }
    },5);
  });
  await page.goto('/?newGame=1&skipStory=1&mute=1&rngSeed=0');
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:120_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const actorRows=(slots:number[])=>slots.map(slot=>{
      const address=0x004b2c50+slot*0x24;
      return{
        slot,unitId:port.state.memory.readU16(address),
        x:port.state.memory.readU8(address+6),
        y:port.state.memory.readU8(address+7),
        hp:port.state.memory.readU32(address+0x10),
        mp:port.state.memory.readU32(address+0x14),
        status:port.state.memory.readU8(address+0x0c),
        flags:port.state.memory.readU8(address+0x0d),
        actionMode:port.state.memory.readU8(address+0x0e),
        direction:port.state.memory.readU8(address+0x0f),
        statusFlags:port.state.memory.readU8(address+0x1e)
      };
    });
    return{
      trace:port.session.scriptTransitionTrace,
      selector:port.state.memory.readU8(0x004b0770+7),
      openingComplete:port.session.openingComplete,
      battleStarted:port.session.battleStarted,
      battleEnded:port.session.battleEnded,
      unsupported:port.session.lastUnsupported,
      runtimeMode:port.state.memory.readU8(0x004ac63c),
      cachedCharacterNames:Array.from(
        port.session.nativeCharacterNameCached as Set<number>
      )
        .sort((first:number,second:number)=>first-second),
      configGauge:port.state.memory.readU8(0x004b0770+0x12),
      forcedParty:Array.from({length:5},(_,index)=>
        port.state.memory.readU32(0x004b09f0+index*4)
      ),
      excludedParty:Array.from({length:5},(_,index)=>
        port.state.memory.readU32(0x004b0a04+index*4)
      ),
      hiddenCoordinates:[0,21,22,25].map(slot=>({
        slot,
        x:port.state.memory.readU8(0x004b2c50+slot*0x24+6),
        y:port.state.memory.readU8(0x004b2c50+slot*0x24+7)
      })),
      unusedActorOrders:Array.from({length:0x73-0x31},(_,index)=>
        port.state.memory.readU8(0x004b2c50+(0x31+index)*0x24+0x0b)
      ),
      playerActors:actorRows([15,16,17]),
      playerPhaseActors:actorRows([18,19,37,38,39,40,41,42]),
      activePositionSlots:port.state.units.filter((unit:any)=>
        port.state.memory.readU8(0x004b2c50+unit.slot*0x24+0x0c)===2
        &&port.state.memory.readU32(0x004b2c50+unit.slot*0x24+0x10)>0
      ).map((unit:any)=>({slot:unit.slot,x:unit.x,y:unit.y})),
      terrain:Array.from(port.state.terrain),
      occupancy:Array.from(port.state.occupancy),
      completeCharacters:Array.from(port.state.memory.bytes.subarray(
        0x004a1b68-port.state.memory.base,
        0x004a1b68-port.state.memory.base+512*0x48
      )),
      completeCommon:Array.from(port.state.memory.bytes.subarray(
        0x004b0770-port.state.memory.base,
        0x004b0770-port.state.memory.base+0x2a8
      )),
      completeActors:Array.from(port.state.memory.bytes.subarray(
        0x004b2c50-port.state.memory.base,
        0x004b2c50-port.state.memory.base+0x73*0x24
      ))
    };
  });
  expect(result.trace).toEqual([
    {selector:0,fileName:'R_00.EEX',completed:true,unsupported:[]},
    {selector:1,fileName:'S_00.EEX',completed:true,unsupported:[]}
  ]);
  expect(result).toMatchObject({
    selector:1,openingComplete:true,battleStarted:true,battleEnded:false,
    unsupported:[],runtimeMode:3,configGauge:60
  });
  const windowGeometry=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    return{
      maximized:port.renderer.nativeWindowMaximized,
      canvasWidth:canvas.width,canvasHeight:canvas.height
    };
  });
  expect(windowGeometry.maximized).toBe(true);
  expect(windowGeometry.canvasWidth).toBeGreaterThan(640);
  expect(windowGeometry.canvasHeight).toBeGreaterThan(440);
  expect(result.forcedParty).toEqual(Array(5).fill(0xffff));
  expect(result.excludedParty).toEqual(Array(5).fill(0xffff));
  expect(result.hiddenCoordinates).toEqual([0,21,22,25].map(slot=>({
    slot,x:0xff,y:0xff
  })));
  expect(result.unusedActorOrders).toEqual(Array(0x73-0x31).fill(0xff));
  expect(result.cachedCharacterNames).toEqual(expect.arrayContaining(
    Array.from(nativeEntry.nativeFormattedCharacterIds)
  ));
  expect(result.playerActors).toEqual(nativeEntry.nativePlayerActors);
  expect(result.playerPhaseActors)
    .toEqual(nativeEntry.nativePlayerPhaseActors);
  expect(result.terrain).toEqual(Array.from(Buffer.from(
    nativeEntry.terrainBase64,'base64'
  )));
  const fixtureDir=resolve('tests/fixtures/native-s00-new-game-entry');
  expect(result.completeCharacters).toEqual(Array.from(
    readFileSync(resolve(fixtureDir,'final-characters.bin'))
  ));
  expect(result.completeCommon).toEqual(Array.from(
    readFileSync(resolve(fixtureDir,'final-common.bin'))
  ));
  expect(result.completeActors).toEqual(Array.from(
    readFileSync(resolve(fixtureDir,'final-actor-records.bin'))
  ));
  const activeCells=result.activePositionSlots.map(
    (actor:{x:number;y:number})=>`${actor.x},${actor.y}`
  );
  expect(new Set(activeCells).size).toBe(activeCells.length);
  for(const actor of result.activePositionSlots){
    expect(result.occupancy[actor.y*nativeEntry.width+actor.x]).toBe(actor.slot);
  }
  expect(errors).toEqual([]);
  expect(await page.evaluate(()=>
    (window as any).__nativeBattleEntryTitleSeen
  )).toBe(true);
  expect(await page.evaluate(()=>
    (window as any).__nativeBattleEntryTitleTopF0
  )).toBeGreaterThan(5_000);
});

test('S00 scene entry keeps battle labels pending until player command',async({page})=>{
  test.setTimeout(120_000);
  await page.addInitScript(()=>{
    const samples:any[]=[];
    let signature='';
    window.addEventListener('DOMContentLoaded',()=>{
      const timer=window.setInterval(()=>{
        const port=(window as any).nativePort;
        if(!port?.session)return;
        const entry=port.session.nativeBattleSceneEntryState();
        const header=port.renderer.nativeBattleHeaderState();
        const sample={
          battleStarted:port.session.battleStarted,
          openingComplete:port.session.openingComplete,
          entry,header,
          sceneEntryCommandSeen:port.session.eexCommandTrace.some(
            (row:{offset:number;opcode:number})=>
              row.offset===0x1800&&row.opcode===39
          ),
          sceneChangeLatch:port.state.memory.readU8(0x004abf9c),
          transitions:port.session.scriptTransitionTrace.map(
            (row:{fileName:string})=>row.fileName
          )
        };
        const next=JSON.stringify(sample);
        if(next!==signature){
          signature=next;
          samples.push(sample);
        }
        if(port.session.battleStarted){
          window.clearInterval(timer);
          (window as any).__s00HudEntrySamples=samples;
        }
      },25);
    });
  });
  await page.goto('/?newGame=1&skipStory=1&mute=1&rngSeed=0');
  await page.waitForFunction(()=>Boolean(
    (window as any).nativePort?.session?.battleStarted
    &&(window as any).__s00HudEntrySamples
  ),null,{timeout:110_000});
  const samples=await page.evaluate(()=>(window as any).__s00HudEntrySamples);
  const entered= samples.filter((sample:any)=>sample.entry.entered);
  const pending=entered.filter((sample:any)=>!sample.battleStarted);
  expect(pending.length).toBeGreaterThan(0);
  expect(entered.every((sample:any)=>sample.sceneEntryCommandSeen)).toBe(true);
  expect(entered.every((sample:any)=>
    (sample.sceneChangeLatch&2)!==0
  )).toBe(true);
  expect(pending.every((sample:any)=>
    !sample.header.active||sample.header.battleEntryPending
  )).toBe(true);
  expect(pending.every((sample:any)=>
    sample.header.compactToolbar&&!sample.header.storyHeaderLabels
  )).toBe(true);
  expect(pending.some((sample:any)=>
    sample.header.active&&sample.header.battleEntryPending
  )).toBe(true);
  expect(samples.some((sample:any)=>
    !sample.entry.entered&&sample.header.active
    &&sample.header.mapName==='\u988d\u5ddd\u4e4b\u6218'
  )).toBe(false);
  expect(samples.at(-1)).toMatchObject({
    battleStarted:true,
    entry:{entered:true,mapId:0,runtimeMode:3},
    header:{
      mapName:'\u988d\u5ddd\u4e4b\u6218',active:true,
      battlefieldActive:true,battleEntryPending:false,compactToolbar:true
    }
  });
  const topBar=await page.evaluate(()=>{
    const context=document.querySelector<HTMLCanvasElement>('#battle')!
      .getContext('2d')!;
    const pixels=context.getImageData(0,0,640,56).data;
    let nonBlack=0;
    for(let offset=0;offset<pixels.length;offset+=4){
      if(pixels[offset]!==0||pixels[offset+1]!==0
        ||pixels[offset+2]!==0)nonBlack++;
    }
    return{nonBlack,owned:(window as any).nativePort.renderer
      .nativeStartupSurfaceState().owned};
  });
  expect(topBar.owned).toBe(false);
  expect(topBar.nonBlack).toBeGreaterThan(10_000);
});

test('normal first-level entry retains movement and retirement presentation',async({page})=>{
  test.setTimeout(180_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.addInitScript(()=>{
    let port:any;
    Object.defineProperty(window,'nativePort',{
      configurable:true,
      get(){return port;},
      set(value){
        port=value;
        if(!value?.renderer||value.renderer.__presentationAuditInstalled)return;
        value.renderer.__presentationAuditInstalled=true;
        const movement:any[]=[];
        const removals:any[]=[];
        const dialogueStates:any[]=[];
        (window as any).__normalEntryMovement=movement;
        (window as any).__normalEntryRemovals=removals;
        (window as any).__normalEntryDialogueStates=dialogueStates;
        const showDialogue=value.renderer.showNativeDialogueLine.bind(
          value.renderer
        );
        value.renderer.showNativeDialogueLine=(
          speaker:string,text:string,speakerId?:number
        )=>{
          const result=showDialogue(speaker,text,speakerId);
          dialogueStates.push(value.renderer.nativeDialogueState());
          return result;
        };
        const animatePath=value.renderer.animatePath.bind(value.renderer);
        value.renderer.animatePath=async(
          unit:any,directions:number[],onStep:Function
        )=>{
          const row={
            slot:unit.slot,directions:[...directions],steps:0,duration:0
          };
          movement.push(row);
          const started=performance.now();
          const result=await animatePath(unit,directions,(
            x:number,y:number,direction:number
          )=>{
            row.steps++;
            onStep(x,y,direction);
          });
          row.duration=performance.now()-started;
          return result;
        };
        const playUnitRemoval=value.renderer.playUnitRemoval.bind(
          value.renderer
        );
        value.renderer.playUnitRemoval=async(
          unit:any,mode:number,onSound?:Function
        )=>{
          const row={slot:unit.slot,mode,duration:0};
          removals.push(row);
          const started=performance.now();
          const result=await playUnitRemoval(unit,mode,onSound);
          row.duration=performance.now()-started;
          return result;
        };
      }
    });
  });
  await page.goto('/?newGame=1&mute=1&rngSeed=0');
  await page.waitForFunction(
    ()=>Boolean((window as any).nativePort?.session),null,{timeout:120_000}
  );
  await page.evaluate(()=>{
    const timer=window.setInterval(()=>{
      const current=(window as any).nativePort;
      if(!current?.session)return;
      if(current.session.battleStarted){
        window.clearInterval(timer);
        return;
      }
      const state=current.renderer.nativeDialogueState?.();
      if(state?.choices){
        document.querySelector<HTMLButtonElement>(
          '#dialogue-choices button'
        )?.click();
      }else{
        document.querySelector<HTMLCanvasElement>('#battle')?.dispatchEvent(
          new PointerEvent('pointerdown',{bubbles:true,button:0})
        );
      }
      current.renderer.pendingBattleTextAdvance?.();
    },35);
  });
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.battleStarted
  )),{timeout:150_000}).toBe(true);
  const result=await page.evaluate(()=>({
    movement:(window as any).__normalEntryMovement,
    removals:(window as any).__normalEntryRemovals,
    dialogueTrace:(window as any).nativePort.session.dialogueTrace.map(
      (row:any)=>({
        speakerToken:row.speakerToken,speakerId:row.speakerId,text:row.text
      })
    ),
    dialogueStates:(window as any).__normalEntryDialogueStates,
    animating:(window as any).nativePort.renderer.animating,
    unsupported:(window as any).nativePort.session.lastUnsupported
  }));
  expect(result.unsupported).toEqual([]);
  expect(result.animating).toBe(false);
  expect(result.movement.length).toBeGreaterThan(0);
  expect(result.movement.every((row:any)=>row.directions.length===row.steps))
    .toBe(true);
  expect(result.movement.every((row:any)=>row.duration>0)).toBe(true);
  expect(result.removals.map((row:any)=>({slot:row.slot,mode:row.mode})))
    .toEqual([{slot:23,mode:0},{slot:24,mode:0},{slot:20,mode:0}]);
  expect(result.removals.every((row:any)=>row.duration>0)).toBe(true);
  expect(result.dialogueTrace.filter((row:any)=>
    row.speakerToken==='黄巾军4'&&row.text==='啊！'
  )).toHaveLength(1);
  expect(result.dialogueTrace.filter((row:any)=>
    row.speakerToken==='策士1'&&row.text==='啊……。'
  )).toHaveLength(1);
  const attackerShout=(result.dialogueStates as any[]).find(
    row=>row?.text==='啊！'
  );
  const targetResponse=(result.dialogueStates as any[]).find(
    row=>row?.text==='啊……。'
  );
  expect(attackerShout).toMatchObject({speaker:'黄巾军',unitId:477});
  expect(targetResponse).toMatchObject({speaker:'策士',unitId:334});
  expect(errors).toEqual([]);
});
