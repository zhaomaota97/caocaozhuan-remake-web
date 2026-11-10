import {expect,test} from '@playwright/test';
import {readFileSync,writeFileSync} from 'node:fs';

const nativeR00Trajectories=JSON.parse(readFileSync(
  'tests/fixtures/native-r00-effect-trajectories.json','utf8'
)) as {
  identities:Record<string,Array<{
    x:number;y:number;screenX:number;screenY:number
  }>>;
};
const nativeR00SequenceFrames=JSON.parse(readFileSync(
  'tests/fixtures/native-r00-effect-sequence-frames.json','utf8'
)) as {
  paletteStates:Array<{
    scenePalette:number[];displayPalette:number[];
  }>;
  frames:Array<{
    phase:number;paletteState:number;
    records:Array<{
      identity:number;beforeBytes:number[];afterBytes:number[];
    }>;
  }>;
};
const nativeR00EffectTargets=JSON.parse(readFileSync(
  'tests/fixtures/native-r00-effect-targets.json','utf8'
)) as {targets:Array<{
  identity:number;result:number;beforeFlags:number;afterFlags:number;
}>};
const nativeR00DialogueMarker=JSON.parse(readFileSync(
  'tests/fixtures/native-r00-dialogue-effect-marker.json','utf8'
)) as {
  unitId:number;identity:number;
  record:{x:number;y:number;screenX:number;screenY:number;direction:number;
    state:number;pathBit:number;pathOffset:number};
  marker:{effectType:number;x:number;y:number;width:number;height:number;
    resourceOffset:number;rgbaFnv1a:string;nonzeroRgbPixels:number};
};
const nativeR00DialogueSequence=JSON.parse(readFileSync(
  'tests/fixtures/native-r00-dialogue-effect-sequence.json','utf8'
)) as {calls:Array<{
  call:number;unitId:number;identity:number;text:string;effects:Array<{
    index:number;identity:number;active:number;x:number;y:number;
    screenX:number;screenY:number;direction:number;state:number;
    pathBit:number;pathOffset:number;
  }>;
}>};
const nativeR00FirstDialogueFrame=JSON.parse(readFileSync(
  'tests/fixtures/native-r00-first-dialogue-frame.json','utf8'
)) as {width:number;height:number;rgbaFnv1a:string};

test('cold startup never composes the preloaded S00 battlefield',async({page})=>{
  await page.goto('/?skipMedia=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.renderer?.nativeMainMenuState?.().visible
  )),{timeout:60_000}).toBe(true);
  expect(await page.evaluate(()=>(window as any).nativePort.renderer
    .nativeStartupSurfaceState())).toEqual({
    owned:true,entryTitle:false,campaign:false
  });
});

test('startup and initial R00 keep campaign commands hidden',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?mute=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.renderer?.nativeMainMenuState?.().visible
  )),{timeout:60_000}).toBe(true);

  const menu=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return{
      floating:port.renderer.nativeFloatingCommandsState().windows
        .map((window:any)=>window.visible),
      runtimeMode:port.state.memory.readU8(0x004ac63c),
      startupVisible:port.renderer.nativeStartupPresentationState().visible,
      mainMenuVisible:port.renderer.nativeMainMenuState().visible
    };
  });
  expect(menu).toEqual({
    floating:[false,false,false,false],runtimeMode:0,
    startupVisible:true,mainMenuVisible:true
  });
  await page.screenshot({path:'test-results/startup-menu-clean-web.png'});

  const start=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(193);
    const control=template.controls.find((row:any)=>row.id===1027);
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return{
      x:metrics.rect.left+(
        Math.trunc((metrics.width-windowWidth)/2)+borderX+
        control.nativeRectPixels[0]+control.nativeRectPixels[2]/2
      )*metrics.rect.width/metrics.width,
      y:metrics.rect.top+(
        Math.trunc((metrics.height-windowHeight)/2)+borderY+
        control.nativeRectPixels[1]+control.nativeRectPixels[3]/2
      )*metrics.rect.height/metrics.height
    };
  });
  await page.mouse.click(start.x,start.y);
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort.renderer.nativeDialogueState()
  )),{timeout:20_000}).toBe(true);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.renderer.nativeCampaignObjectState()
      ?.drawnPixels??0
  ),{timeout:10_000}).toBeGreaterThan(0);

  const story=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return{
      floating:port.renderer.nativeFloatingCommandsState().windows
        .map((window:any)=>window.visible),
      runtimeMode:port.state.memory.readU8(0x004ac63c),
      startupVisible:port.renderer.nativeStartupPresentationState().visible,
      mainMenuVisible:port.renderer.nativeMainMenuState().visible,
      dialogue:port.renderer.nativeDialogueState(),
      campaignMap:port.renderer.nativeCampaignMapState(),
      campaignObjects:(port.renderer.nativeCampaignObjectState?.().records??[])
        .map((record:any)=>({
          identity:record.identity,x:record.x,y:record.y,
          screenX:record.screenX,screenY:record.screenY,
          direction:record.facing
        })).sort((left:any,right:any)=>left.identity-right.identity),
      campaignObjectDiagnostics:(()=>{
        const state=port.renderer.nativeCampaignObjectState();
        const memory=port.session.state.memory;
        return{
          boundResources:state.boundResources,
          missingSources:state.missingSources,
          sourcePointers:state.records.map((record:any)=>({
            identity:record.identity,
            sourcePointer:memory.readU32(
              0x0049cf68+record.index*0x40+0x10
            )
          })).sort((left:any,right:any)=>left.identity-right.identity)
        };
      })(),
      drawnPixels:port.renderer.nativeCampaignObjectState?.().drawnPixels,
      battleRenderEntries:port.renderer.nativeBattleRenderOrder().length,
      headerPixels:[[280,10],[450,10],[600,10]].map(([x,y])=>
        Array.from(document.querySelector<HTMLCanvasElement>('#battle')!
          .getContext('2d')!.getImageData(x,y,1,1).data)
      ),
      indicatorMagentaPixels:[[322,24],[546,24]].reduce(
        (count,[left,top])=>{
          const data=document.querySelector<HTMLCanvasElement>('#battle')!
            .getContext('2d')!.getImageData(left,top,16,16).data;
          for(let offset=0;offset<data.length;offset+=4){
            if(data[offset]===247&&data[offset+1]===0
              &&data[offset+2]===255)count++;
          }
          return count;
        },0
      ),
      progressBorderPixels:{
        corner:Array.from(document.querySelector<HTMLCanvasElement>('#battle')!
          .getContext('2d')!.getImageData(542,27,1,1).data),
        right:Array.from({length:10},(_,offset)=>
          Array.from(document.querySelector<HTMLCanvasElement>('#battle')!
            .getContext('2d')!.getImageData(543,27+offset,1,1).data))
      },
      unsupported:[...port.session.lastUnsupported]
    };
  });
  expect(story).toMatchObject({
    floating:[false,false,false,false],runtimeMode:2,
    startupVisible:false,mainMenuVisible:false,
    dialogue:{unitId:181,speaker:'士兵',layout:{panelX:192,horizontal:0}},
    campaignMap:{width:640,height:400},
    campaignObjects:[
      {identity:4096,x:40,y:35,screenX:352,screenY:84,direction:2},
      {identity:4253,x:54,y:65,screenX:224,screenY:260,direction:0},
      {identity:4277,x:40,y:45,screenX:272,screenY:124,direction:0},
      {identity:4278,x:40,y:25,screenX:432,screenY:44,direction:2}
    ],
    battleRenderEntries:0,
    headerPixels:[
      [0,0,112,255],[0,0,112,255],[0,0,112,255]
    ],
    indicatorMagentaPixels:0,
    progressBorderPixels:{
      corner:[160,160,160,255],
      right:Array(10).fill([255,255,255,255])
    },
    unsupported:[]
  });
  expect(story.drawnPixels).toBeGreaterThan(0);
  expect(story.campaignObjectDiagnostics).toMatchObject({
    boundResources:4,missingSources:0
  });
  expect(new Set(story.campaignObjectDiagnostics.sourcePointers.map(
    (row:any)=>row.sourcePointer
  )).size).toBe(4);
  expect(story.dialogue.effectMarker).toEqual({
    effectType:nativeR00DialogueMarker.marker.effectType,
    x:nativeR00DialogueMarker.marker.x,
    y:nativeR00DialogueMarker.marker.y,
    resourceOffset:nativeR00DialogueMarker.marker.resourceOffset
  });
  const markerPixels=await page.evaluate(marker=>Array.from(
    document.querySelector<HTMLCanvasElement>('#battle')!.getContext('2d')!
      .getImageData(marker.x,marker.y,marker.width,marker.height).data
  ),nativeR00DialogueMarker.marker);
  let markerHash=2166136261>>>0;
  for(const value of markerPixels){
    markerHash=Math.imul(markerHash^value,0x01000193)>>>0;
  }
  expect(markerHash.toString(16).padStart(8,'0')).toBe(
    nativeR00DialogueMarker.marker.rgbaFnv1a
  );
  const fullFramePixels=await page.evaluate(()=>Array.from(
    document.querySelector<HTMLCanvasElement>('#battle')!.getContext('2d')!
      .getImageData(0,0,640,440).data
  ));
  let fullFrameHash=2166136261>>>0;
  for(const value of fullFramePixels){
    fullFrameHash=Math.imul(fullFrameHash^value,0x01000193)>>>0;
  }
  expect(fullFrameHash.toString(16).padStart(8,'0')).toBe(
    nativeR00FirstDialogueFrame.rgbaFnv1a
  );
  const cameraBefore=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return{cameraX:renderer.cameraX,cameraY:renderer.cameraY};
  });
  await page.locator('#battle').hover();
  await page.mouse.wheel(0,480);
  await page.waitForTimeout(100);
  expect(await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return{cameraX:renderer.cameraX,cameraY:renderer.cameraY};
  })).toEqual(cameraBefore);
  await page.waitForTimeout(2_000);
  if(process.env.R00_STATE_OUTPUT)writeFileSync(
    process.env.R00_STATE_OUTPUT,
    JSON.stringify(await page.evaluate(()=>{
      const memory=(window as any).nativePort.session.state.memory;
      const tableOffset=0x0049cf68-memory.base;
      const records=Array.from({length:0x80},(_,index)=>{
        const bytes=memory.bytes.subarray(
          tableOffset+index*0x40,tableOffset+(index+1)*0x40
        );
        const active=bytes[0x28]|(bytes[0x29]<<8);
        return (active&0x8000)!==0?{index,bytes:Array.from(bytes)}:undefined;
      }).filter(Boolean);
      return {records,commands:(window as any).nativePort.session.eexCommandTrace
        .filter((command:any)=>[20,50,51].includes(command.opcode)),
        dialogue:(window as any).nativePort.renderer.nativeDialogueState(),
        targetTrace:(window as any).nativePort.renderer
          .nativeEffectTargetBindingState().trace};
    }))
  );
  await page.screenshot({path:'test-results/startup-r00-clean-web.png'});
  await page.locator('#battle').screenshot({
    path:'test-results/startup-r00-clean-canvas.png'
  });
  await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const original=renderer.advanceNativeEffectSequences.bind(renderer);
    (window as any).__nativeEffectAdvancesDuringDialogue=0;
    renderer.advanceNativeEffectSequences=(...args:any[])=>{
      (window as any).__nativeEffectAdvancesDuringDialogue++;
      return original(...args);
    };
    const originalTick=renderer.tickNativeEffectSequences.bind(renderer);
    (window as any).__nativeEffectTickRequests=0;
    renderer.tickNativeEffectSequences=(...args:any[])=>{
      (window as any).__nativeEffectTickRequests++;
      return originalTick(...args);
    };
  });
  await page.waitForTimeout(250);
  expect(await page.evaluate(()=>
    (window as any).__nativeEffectAdvancesDuringDialogue
  )).toBe(0);
  const requestsOnRelease=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const before=(window as any).__nativeEffectTickRequests;
    renderer.hideNativeDialogue();
    return (window as any).__nativeEffectTickRequests-before;
  });
  expect(requestsOnRelease).toBe(1);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).__nativeEffectAdvancesDuringDialogue
  ),{timeout:2_000}).toBeGreaterThan(0);
});

test('R00 through S00 opening calls preserve native text and effect records',async({page})=>{
  test.setTimeout(360_000);
  await page.goto('/?mute=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.renderer?.nativeMainMenuState?.().visible
  )),{timeout:60_000}).toBe(true);
  const start=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(193);
    const control=template.controls.find((row:any)=>row.id===1027);
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return{
      x:metrics.rect.left+(
        Math.trunc((metrics.width-windowWidth)/2)+borderX+
        control.nativeRectPixels[0]+control.nativeRectPixels[2]/2
      )*metrics.rect.width/metrics.width,
      y:metrics.rect.top+(
        Math.trunc((metrics.height-windowHeight)/2)+borderY+
        control.nativeRectPixels[1]+control.nativeRectPixels[3]/2
      )*metrics.rect.height/metrics.height
    };
  });
  await page.mouse.click(start.x,start.y);

  for(const expected of nativeR00DialogueSequence.calls){
    try{
      await expect.poll(()=>page.evaluate(({targetCall})=>{
        const port=(window as any).nativePort;
        const state=(window as any).nativePort.renderer.nativeDialogueState();
        if(state?.choices){
          document.querySelector<HTMLButtonElement>(
            '#dialogue-choices button'
          )?.click();
          return -1;
        }
        const calls=port.session.nativeTextRendererCallTrace.length;
        if(targetCall===48&&calls===47&&!port.session.busy){
          const pageWindow=window as any;
          if(!pageWindow.__nativeEndTurnProbe){
            pageWindow.__nativeEndTurnProbe={
              openingComplete:port.session.openingComplete,
              currentSide:port.session.currentSide,
              currentTurn:port.session.currentTurn
            };
            void port.session.endTurn().then(
              (result:boolean)=>pageWindow.__nativeEndTurnProbe.result=result,
              (error:unknown)=>pageWindow.__nativeEndTurnProbe.error=String(error)
            );
          }
        }
        return calls;
      },{targetCall:expected.call}),{
        timeout:expected.call===48?120_000:30_000
      })
        .toBeGreaterThanOrEqual(expected.call);
    }catch(error){
      const diagnostic=await page.evaluate(()=>{
        const port=(window as any).nativePort;
        return {
          probe:(window as any).__nativeEndTurnProbe,
          openingComplete:port.session.openingComplete,
          currentSide:port.session.currentSide,
          currentTurn:port.session.currentTurn,
          busy:port.session.busy,
          dialogue:port.renderer.nativeDialogueState(),
          battleText:port.renderer.nativeBattleTextState(),
          lastUnsupported:port.session.lastUnsupported
        };
      });
      throw new Error(JSON.stringify({expected:expected.call,diagnostic,error}));
    }
    const actual=await page.evaluate(({identity,call})=>{
      const port=(window as any).nativePort;
      const resolved=port.session.nativeTextRendererCallTrace[call-1];
      const memory=port.session.state.memory;
      const offset=0x0049cf68-memory.base;
      const matching=[];
      for(let index=0;index<0x80;index++){
        const bytes=memory.bytes.subarray(offset+index*0x40,offset+(index+1)*0x40);
        if(
          ((bytes[0x28]|(bytes[0x29]<<8))&0x8000)===0
          ||(bytes[0x3a]|(bytes[0x3b]<<8))!==identity
        )continue;
        matching.push({
          index,identity:bytes[0x3a]|(bytes[0x3b]<<8),
          active:bytes[0x28]|(bytes[0x29]<<8),
          x:bytes[4]|(bytes[5]<<8),y:bytes[6]|(bytes[7]<<8),
          screenX:bytes[0x1e]|(bytes[0x1f]<<8),
          screenY:bytes[0x20]|(bytes[0x21]<<8),
          direction:bytes[0x2e]|(bytes[0x2f]<<8),
          state:bytes[0x30]|(bytes[0x31]<<8),
          pathBit:bytes[0x3c]|(bytes[0x3d]<<8),
          pathOffset:bytes[0x3e]|(bytes[0x3f]<<8)
        });
      }
      return {
        call,resolved,effects:matching,
        busy:port.session.busy,
        openingComplete:port.session.openingComplete,
        trace:port.session.nativeTextRendererCallTrace.slice(35,call),
        commands:port.session.eexCommandTrace.slice(-20),
        predicates:port.session.scenarioEventPredicateTrace,
        executed:[...port.session.executedScenarioBranches],
        campaignExecuted:[...port.session.executedCampaignBranches],
        campaignUnsupported:port.session.pendingCampaignUnsupportedPredicates,
        flags:port.session.scriptFlags.slice(0,16)
      };
    },{identity:expected.identity,call:expected.call});
    expect(actual.resolved,JSON.stringify(actual)).toMatchObject({
      unitId:expected.unitId,text:expected.text
    });
    if(expected.call===42){
      expect(actual).toMatchObject({busy:true,openingComplete:false});
    }
    if(expected.effects.length){
      expect(actual.effects).toEqual(expected.effects);
    }
    await page.evaluate(()=>{
      document.querySelector<HTMLCanvasElement>('#battle')!.dispatchEvent(
        new PointerEvent('pointerdown',{bubbles:true,button:0})
      );
    });
  }
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    const result={
      runtimeMode:port.state.memory.readU8(0x004ac63c),
      dialogue:Boolean(port.renderer.nativeDialogueState()),
      battleRenderEntries:port.renderer.nativeBattleRenderOrder().length
    };
    if(
      result.runtimeMode===3&&!result.dialogue
      &&result.battleRenderEntries>0
    )return {...result,ready:true};
    const state=port.renderer.nativeDialogueState();
    if(state?.choices){
      document.querySelector<HTMLButtonElement>('#dialogue-choices button')?.click();
    }else if(state){
      const next=document.querySelector<HTMLButtonElement>('#dialogue-next');
      if(next&&!next.hidden)next.click();
      document.querySelector<HTMLCanvasElement>('#battle')?.dispatchEvent(
        new PointerEvent('pointerdown',{bubbles:true,button:0})
      );
    }
    return {...result,ready:false};
  }),{timeout:60_000}).toMatchObject({
    ready:true,runtimeMode:3,dialogue:false
  });
});

test('R00 moving effect records preserve native tick cells and projected fields',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?mute=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.renderer?.nativeMainMenuState?.().visible
  )),{timeout:60_000}).toBe(true);
  await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const original=renderer.advanceNativeEffectSequences.bind(renderer);
    const identities=new Set([4277,4096,4253,4278]);
    const rows:Record<string,Array<{
      x:number;y:number;screenX:number;screenY:number
    }>>={4277:[],4096:[],4253:[],4278:[]};
    const steps:Record<string,Array<{
      result:number;beforeBytes:number[];afterBytes:number[];
      scenePalette:number[];displayPaletteRgb:number[];phase:number;
    }>>={4277:[],4096:[],4253:[],4278:[]};
    renderer.advanceNativeEffectSequences=(...args:any[])=>{
      const table=(renderer.campaignMap
        ?renderer.nativeEffectObjectTable()
        :renderer.nativeBattleEffectTable) as
        Array<{bytes:Uint8Array}>|undefined;
      const before=new Map<number,number[]>();
      for(let index=0;index<4;index++){
        const bytes=table?.[index]?.bytes;
        if(bytes)before.set(index,Array.from(bytes));
      }
      const result=original(...args) as Array<{index:number;status:number}>;
      const port=(window as any).nativePort;
      const scenePalette=Array.from(renderer.nativeScenePalette??[]) as number[];
      const displayPaletteRgb=(
        renderer.nativeScenePaletteDisplayBytes?.()??[]
      ) as number[];
      const phase=port.state.memory.readU8(0x004b3d0d);
      for(let index=0;index<4;index++){
        const beforeBytes=before.get(index);
        const bytes=table?.[index]?.bytes;
        if(!beforeBytes||!bytes)continue;
        const identity=beforeBytes[0x3a]|(beforeBytes[0x3b]<<8);
        if(!identities.has(identity))continue;
        const afterBytes=Array.from(bytes);
        const signed=(value:number)=>value>=0x8000?value-0x10000:value;
        const row={
          x:afterBytes[4]|(afterBytes[5]<<8),
          y:afterBytes[6]|(afterBytes[7]<<8),
          screenX:signed(afterBytes[0x1e]|(afterBytes[0x1f]<<8)),
          screenY:signed(afterBytes[0x20]|(afterBytes[0x21]<<8))
        };
        rows[identity]!.push(row);
        if(JSON.stringify(beforeBytes)!==JSON.stringify(afterBytes)){
          const step={
            result:result.find((entry:any)=>entry.index===index)?.status??0,
            beforeBytes,afterBytes,scenePalette,displayPaletteRgb,phase
          };
          steps[identity]!.push(step);
        }
      }
      return result;
    };
    (window as any).__nativeR00Trajectories=rows;
    (window as any).__nativeR00SequenceSteps=steps;
  });
  const start=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(193);
    const control=template.controls.find((row:any)=>row.id===1027);
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return{
      x:metrics.rect.left+(
        Math.trunc((metrics.width-windowWidth)/2)+borderX+
        control.nativeRectPixels[0]+control.nativeRectPixels[2]/2
      )*metrics.rect.width/metrics.width,
      y:metrics.rect.top+(
        Math.trunc((metrics.height-windowHeight)/2)+borderY+
        control.nativeRectPixels[1]+control.nativeRectPixels[3]/2
      )*metrics.rect.height/metrics.height
    };
  });
  await page.mouse.click(start.x,start.y);
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort.renderer.nativeDialogueState()
  )),{timeout:20_000}).toBe(true);
  await expect.poll(()=>page.evaluate(()=>(window as any).nativePort.renderer
    .nativeCampaignObjectState().records
    .filter((record:any)=>[4277,4096,4253,4278].includes(record.identity))
    .sort((left:any,right:any)=>left.identity-right.identity)
    .map((record:any)=>[record.identity,record.x,record.y]))).toEqual([
    [4096,40,35],[4253,54,65],[4277,40,45],[4278,40,25]
  ]);
  const moveTargets=await page.evaluate(()=>(
    window as any).nativePort.session.eexMoveTargetTrace.map(
      (row:any)=>({
        offset:row.offset,status:row.status,
        followingOpcode:row.followingOpcode
      })
    )
  );
  expect(moveTargets).toEqual([
    {offset:179,status:2,followingOpcode:48},
    {offset:263,status:1,followingOpcode:50},
    {offset:295,status:1,followingOpcode:50},
    {offset:327,status:2,followingOpcode:48},
    {offset:385,status:1,followingOpcode:50},
    {offset:417,status:1,followingOpcode:50},
    {offset:449,status:1,followingOpcode:50},
    {offset:481,status:2,followingOpcode:9}
  ]);
  const effectTargets=await page.evaluate(()=>{
    const trace=(window as any).nativePort.renderer
      .nativeEffectTargetBindingState().trace as Array<{
        identity:number;status:number;pathBit:number;observedAt:number;
        completedAt:number;beforeFlags:number;afterFlags:number;
      }>;
    const start=trace[0]?.observedAt??0;
    return trace.map(row=>({
      identity:row.identity,status:row.status,pathBit:row.pathBit,
      elapsed:row.observedAt-start,
      duration:row.completedAt-row.observedAt,
      beforeFlags:row.beforeFlags,afterFlags:row.afterFlags
    }));
  });
  expect(effectTargets.map(row=>[row.identity,row.status,row.pathBit])).toEqual([
    [4277,0,0],[4277,0,0],[4096,0,1],[4253,0,2],
    [4277,0,0],[4096,0,1],[4278,0,2],[4253,0,3]
  ]);
  expect(effectTargets.map(row=>[
    row.beforeFlags,row.afterFlags
  ])).toEqual(nativeR00EffectTargets.targets.map(row=>[
    row.beforeFlags,row.afterFlags
  ]));
  expect(effectTargets.every(row=>row.duration>=0)).toBe(true);
  await page.evaluate(async()=>(window as any).nativePort.renderer
    .presentNativeEffectFallbackFade());
  expect(await page.evaluate(()=>(window as any).nativePort.renderer
    .nativeEffectFallbackFadeState())).toEqual({
    levels:[0,1,2,3,4,5,6,7,8,9],holdTicks:3,ownerResumed:true
  });
  if(process.env.R00_TARGET_TIMING_OUTPUT)writeFileSync(
    process.env.R00_TARGET_TIMING_OUTPUT,JSON.stringify(effectTargets)
  );
  const actual=await page.evaluate(()=>({
    cells:(window as any).__nativeR00Trajectories,
    steps:(window as any).__nativeR00SequenceSteps
  })) as {
    cells:Record<string,Array<{
      x:number;y:number;screenX:number;screenY:number
    }>>;
    steps:Record<string,Array<{
      result:number;beforeBytes:number[];afterBytes:number[];
      scenePalette:number[];displayPaletteRgb:number[];phase:number;
    }>>;
  };
  const pointerOf=(bytes:number[])=>
    (bytes[0x10]!|(bytes[0x11]!<<8)|(bytes[0x12]!<<16)
      |(bytes[0x13]!<<24))>>>0;
  const nativeSources=nativeR00SequenceFrames.frames.flatMap(frame=>
    frame.records.map(record=>pointerOf(record.beforeBytes))
  );
  const webSources=Object.values(actual.steps).flatMap(steps=>steps.flatMap(
    step=>[pointerOf(step.beforeBytes),pointerOf(step.afterBytes)]
  ));
  const nativeSourceBase=Math.min(...nativeSources);
  const webSourceBase=Math.min(...webSources);
  for(const identity of ['4277','4096','4253','4278']){
    const cells=(rows:Array<{x:number;y:number}>)=>rows.filter(
      (row,index)=>index===0||row.x!==rows[index-1]!.x
        ||row.y!==rows[index-1]!.y
    ).map(row=>({x:row.x,y:row.y}));
    const nativeCells=cells(nativeR00Trajectories.identities[identity]!);
    const webCells=cells(actual.cells[identity]!);
    // The native draw hook first fires after the object reaches y=6; Web's
    // scheduler can expose the valid y=5 pre-draw tick. Everything from the
    // first observed native cell through the endpoint must remain exact.
    expect(webCells.slice(-nativeCells.length),`identity ${identity}`)
      .toEqual(nativeCells);
    const expectedSteps=nativeR00SequenceFrames.frames.flatMap(frame=>{
      const record=frame.records.find(
        row=>row.identity===Number(identity)
      );
      const palette=nativeR00SequenceFrames.paletteStates[frame.paletteState];
      if(!palette)throw new Error('Missing native R00 palette state');
      return record?[{...record,
        scenePalette:palette.scenePalette,
        displayPalette:palette.displayPalette,
        phase:frame.phase
      }]:[];
    });
    const webSteps=actual.steps[identity]!;
    if(process.env.R00_SEQUENCE_OUTPUT)writeFileSync(
      `${process.env.R00_SEQUENCE_OUTPUT}-${identity}.json`,
      JSON.stringify({webSteps,expectedSteps})
    );
    expect(webSteps,`identity ${identity} step count`)
      .toHaveLength(expectedSteps.length);
    // +0x10 is a process pointer in native and a cache-slot offset in Web.
    // Normalize only the arena base, then compare the selected 0x3C000 cache
    // slot as part of the record contract. Zeroing this field previously
    // masked a real defect where every object aliased slot zero.
    const comparableBytes=(bytes:number[],sourceBase:number)=>{
      const pointer=pointerOf(bytes);
      const delta=pointer-sourceBase;
      if(delta<0||delta%0x3c000!==0){
        throw new Error(`Invalid native effect source pointer 0x${pointer.toString(16)}`);
      }
      const copy=bytes.slice();
      copy.fill(0,0x10,0x14);
      return {sourceSlot:delta/0x3c000,bytes:copy};
    };
    expect(webSteps.map(step=>({
      beforeRecord:comparableBytes(step.beforeBytes,webSourceBase),
      afterRecord:comparableBytes(step.afterBytes,webSourceBase)
    })),`identity ${identity} complete record bytes`).toEqual(
      expectedSteps.map(step=>({
        beforeRecord:comparableBytes(step.beforeBytes,nativeSourceBase),
        afterRecord:comparableBytes(step.afterBytes,nativeSourceBase)
      }))
    );
    const signedWord=(bytes:number[],offset:number)=>(
      bytes[offset]|(bytes[offset+1]<<8)
    )>=0x8000
      ?(bytes[offset]|(bytes[offset+1]<<8))-0x10000
      :bytes[offset]|(bytes[offset+1]<<8);
    const fields=(bytes:number[])=>({
      flags:bytes[0x28]|(bytes[0x29]<<8),
      identity:bytes[0x3a]|(bytes[0x3b]<<8),
      x:bytes[4]|(bytes[5]<<8),
      y:bytes[6]|(bytes[7]<<8),
      screenX:signedWord(bytes,0x1e),screenY:signedWord(bytes,0x20),
      pathBit:bytes[0x3c]|(bytes[0x3d]<<8),
      pathOffset:bytes[0x3e]|(bytes[0x3f]<<8),
      directionIndex:bytes[0x1a]|(bytes[0x1b]<<8),
      directionValue:bytes[0x2a]|(bytes[0x2b]<<8),
      direction:bytes[0x2e]|(bytes[0x2f]<<8),
      state:bytes[0x30]|(bytes[0x31]<<8)
    });
    const fieldsFromSteps=(
      steps:Array<{beforeBytes:number[];afterBytes:number[]}>
    )=>steps.map(step=>({
      before:fields(step.beforeBytes),after:fields(step.afterBytes)
    }));
    expect(fieldsFromSteps(webSteps),`identity ${identity} tick fields`)
      .toEqual(fieldsFromSteps(expectedSteps));
    const nativeDisplayRgb=(bytes:number[],first:number,last:number)=>
      Array.from({length:last-first+1},(_,offset)=>{
        const index=first+offset;
        return [bytes[index*4+2],bytes[index*4+1],bytes[index*4]];
      }).flat();
    expect(webSteps.map(step=>({
      phase:step.phase,
      scenePalette:step.scenePalette,
      displayPaletteRgb:step.displayPaletteRgb
    })),`identity ${identity} palette phase`).toEqual(expectedSteps.map(step=>({
      phase:step.phase,
      scenePalette:step.scenePalette,
      displayPaletteRgb:nativeDisplayRgb(step.displayPalette,0,255)
    })));
  }
});

test('startup main-menu environment settings opens the native dialog',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?mute=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.renderer?.nativeMainMenuState?.().visible
  )),{timeout:60_000}).toBe(true);
  const point=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(193);
    const control=template.controls.find((row:any)=>row.id===1058);
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return{
      x:metrics.rect.left+(
        Math.trunc((metrics.width-windowWidth)/2)+borderX+
        control.nativeRectPixels[0]+control.nativeRectPixels[2]/2
      )*metrics.rect.width/metrics.width,
      y:metrics.rect.top+(
        Math.trunc((metrics.height-windowHeight)/2)+borderY+
        control.nativeRectPixels[1]+control.nativeRectPixels[3]/2
      )*metrics.rect.height/metrics.height
    };
  });
  await page.mouse.click(point.x,point.y);
  await expect.poll(()=>page.evaluate(()=>({
    settings:Boolean((window as any).nativePort.renderer.nativeSettingsBounds()),
    menu:(window as any).nativePort.renderer.nativeMainMenuState().visible
  }))).toEqual({settings:true,menu:false});
  await page.locator('#battle').click({button:'right',position:{x:10,y:10}});
  await expect.poll(()=>page.evaluate(()=>({
    settings:Boolean((window as any).nativePort.renderer.nativeSettingsBounds()),
    menu:(window as any).nativePort.renderer.nativeMainMenuState().visible
  }))).toEqual({settings:false,menu:true});
  await page.screenshot({path:'test-results/startup-settings-native-web.png'});
});

test('0x426BD5 clears the memory-backed native effect object table',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);

  const state=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const memory=port.state.memory;
    const base=0x0049cf68-memory.base;
    for(const index of [0,0x7f]){
      const offset=base+index*0x40;
      memory.bytes[offset+0x28]=1;
      memory.bytes[offset+0x29]=0x80;
      memory.bytes[offset+0x2e]=0x34;
      memory.bytes[offset+0x2f]=0x12;
      memory.bytes.set([0x78,0x56,0x34,0x12],offset+0x10);
    }
    port.renderer.clearNativeEffectObjects();
    let active=0;
    const activeFlags:number[]=[];
    for(let index=0;index<0x80;index++){
      const offset=base+index*0x40;
      const flags=memory.bytes[offset+0x28]
        |(memory.bytes[offset+0x29]<<8);
      if(flags!==0){active++;activeFlags.push(flags)}
      if(
        memory.bytes[offset+0x2e]!==0
        ||memory.bytes[offset+0x2f]!==0
        ||memory.readU32(0x0049cf68+index*0x40+0x10)!==0
      )throw new Error(`Native object ${index} retained state`);
    }
    return{active,activeFlags};
  });
  expect(state).toEqual({active:0,activeFlags:[]});
});
