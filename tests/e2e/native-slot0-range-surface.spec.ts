import {expect,test} from '@playwright/test';
import {readFileSync,writeFileSync} from 'node:fs';

const rangeState=JSON.parse(readFileSync(
  'tests/fixtures/native-slot0-range-state.json','utf8'
)) as {
  actorTable:{path:string;sha256:string};
  config05:number;camera:{x:number;y:number};
  viewportCursorCell:{x:number;y:number};
  attack:{config05:number;actorFlags:number};
  ally15:{config05:number;camera:{x:number;y:number};
    viewportCursorCell:{x:number;y:number}};
  ally3:{config05:number;camera:{x:number;y:number};
    viewportCursorCell:{x:number;y:number};
    actorSlot:number;fixture:string;sourceTrace:string;sourceSurface:string;
    actorTable:{path:string;sha256:string};
    actors:{path:string;sha256:string};
    characters:{path:string;sha256:string}};
  ally4:{config05:number;camera:{x:number;y:number};
    viewportCursorCell:{x:number;y:number};
    actorSlot:number;fixture:string;sourceTrace:string;sourceSurface:string;
    actorTable:{path:string;sha256:string};
    actors:{path:string;sha256:string};
    characters:{path:string;sha256:string}};
};

const loadedActorTable=readFileSync(
  rangeState.actorTable.path
);
const actorRangeCases=[
  {fileStem:'slot3',label:'slot 3',state:rangeState.ally3},
  {fileStem:'slot4',label:'slot 4',state:rangeState.ally4}
];

test('slot 0 renders the captured native movement and attack range surface',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);

  const result=await page.evaluate(async oracle=>{
    const read=async(kind:string)=>new Uint8Array(await(await fetch(
      `/assets/native-extracted/runtime-game/Sv00${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);
    port.session.scenarioId=0;
    port.session.battleScript=new Uint8Array(await(await fetch(
      '/assets/native-extracted/runtime-game/S_00.eex'
    )).arrayBuffer());
    port.session.currentSide='player';
    port.session.openingComplete=true;

    const memory=port.state.memory;
    const actorBase=0x004b2c50-memory.base;
    const expectedBytes=Uint8Array.from(
      oracle.actorTableHex.match(/../g)??[],
      (value:string)=>Number.parseInt(value,16)
    );
    let firstDifference:number|undefined;
    for(let index=0;index<expectedBytes.length;index++){
      if(memory.bytes[actorBase+index]!==expectedBytes[index]){
        firstDifference=index;
        break;
      }
    }

    memory.writeU8(0x004b3d08+5,oracle.rangeState.config05);
    port.renderer.cameraX=oracle.rangeState.camera.x;
    port.renderer.cameraY=oracle.rangeState.camera.y;
    port.renderer.syncNativeBattlefieldCameraFields();
    port.session.debugSelectSlot(0);
    const rangeView=port.renderer.nativeBattlefieldRangeViewBytes();
    rangeView[0x54]=oracle.rangeState.viewportCursorCell.x;
    rangeView[0x55]=oracle.rangeState.viewportCursorCell.y;
    port.renderer.draw();
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const palette=port.renderer.scenePalette as number[];
    const movementImage=canvas.toDataURL();
    const movementBlue=palette.slice(0x3c*3,0x3c*3+3).map(value=>value*16);
    const countMovementPixels=(box?:{x:number;y:number;width:number;height:number})=>{
      const context=canvas.getContext('2d')!;
      const x=box?.x??0,y=box?.y??0;
      const width=box?.width??canvas.width,height=box?.height??canvas.height;
      const pixels=context.getImageData(x,y,width,height).data;
      let count=0;
      for(let offset=0;offset<pixels.length;offset+=4){
        if(
          pixels[offset]===movementBlue[0]
          &&pixels[offset+1]===movementBlue[1]
          &&pixels[offset+2]===movementBlue[2]
        )count++;
      }
      return count;
    };
    let exclusion:{x:number;y:number;width:number;height:number}|undefined;
    for(let y=0;y<=14&&!exclusion;y++){
      for(let x=0;x<=16;x++){
        const candidate={x:x*48,y:56+y*48,width:4*48,height:3*48};
        if(countMovementPixels(candidate)>0){
          exclusion=candidate;
          break;
        }
      }
    }
    if(!exclusion)throw new Error('No movement hatch inside a 4x3 cell region');
    const fullInside=countMovementPixels(exclusion);
    const fullOutside=countMovementPixels()-fullInside;
    rangeView[0x50]=1;
    rangeView[0x44]=exclusion.x/48;
    rangeView[0x45]=(exclusion.y-56)/48;
    rangeView[0x46]=4;
    rangeView[0x47]=3;
    port.renderer.draw();
    const excludedInside=countMovementPixels(exclusion);
    const excludedOutside=countMovementPixels()-excludedInside;
    rangeView[0x50]=0;
    rangeView[0x44]=0;
    rangeView[0x45]=0;
    rangeView[0x46]=0;
    rangeView[0x47]=0;
    port.renderer.draw();
    const initialContext0x64=port.renderer.influenceContext0x64;
    const initialManual0x68=port.renderer.influenceManual0x68;
    const unit=port.state.units.find((row:any)=>row.slot===0);
    const actorOffset=0x004b2c50-memory.base;
    const actor=memory.bytes.subarray(actorOffset,actorOffset+0x24);
    const phase=memory.readU8(0x004b3d08+5);
    const frame=(window as any).__nativePortActorFrame;
    memory.writeU8(0x004b2c50+0x0d,oracle.rangeState.attack.actorFlags);
    unit.actorFlags=oracle.rangeState.attack.actorFlags;
    const attackStarted=port.session.beginAttackSelection();
    const attackContext0x64=port.renderer.influenceContext0x64;
    const attackManual0x68=port.renderer.influenceManual0x68;
    memory.writeU8(0x004b3d08+5,oracle.rangeState.attack.config05);
    rangeView[0x54]=oracle.rangeState.viewportCursorCell.x;
    rangeView[0x55]=oracle.rangeState.viewportCursorCell.y;
    port.renderer.draw();
    const attackImage=canvas.toDataURL();
    const attackPhase=memory.readU8(0x004b3d08+5);
    port.session.cancelSelection();
    memory.writeU8(0x004b2c50+0x0d,6);
    unit.actorFlags=6;
    memory.writeU8(0x004b3d08+5,oracle.rangeState.ally15.config05);
    port.renderer.cameraX=oracle.rangeState.ally15.camera.x;
    port.renderer.cameraY=oracle.rangeState.ally15.camera.y;
    port.renderer.syncNativeBattlefieldCameraFields();
    const allySelected=port.session.debugSelectSlot(15);
    rangeView[0x54]=oracle.rangeState.ally15.viewportCursorCell.x;
    rangeView[0x55]=oracle.rangeState.ally15.viewportCursorCell.y;
    port.renderer.draw();
    return {
      firstDifference,
      width:canvas.width,height:canvas.height,
      context0x64:initialContext0x64,
      manual0x68:initialManual0x68,
      unit:{art:unit.art,classId:unit.classId,direction:unit.direction,
        flags:actor[0x0d],mode:actor[0x0e],phase,frame},
      fireFrame:port.renderer.nativeFireOverlayFrame,
      fireCells:[...port.state.terrainOverlay].flatMap(([index,overlay]:any[])=>
        overlay.replacement===26?[index]:[]),
      movementNo:palette.slice(0x3c*3,0x3c*3+3).map(value=>value*16),
      movementManual:palette.slice(0x5a*3,0x5a*3+3).map(value=>value*16),
      rangeExclusion:{fullInside,fullOutside,excludedInside,excludedOutside},
      image:movementImage,attackStarted,
      attackContext0x64,attackManual0x68,
      attackPhase,attackImage,
      allySelected,allyPhase:memory.readU8(0x004b3d08+5),
      allyContext0x64:port.renderer.influenceContext0x64,
      allyManual0x68:port.renderer.influenceManual0x68,
      allyImage:canvas.toDataURL()
    };
  },{actorTableHex:loadedActorTable.toString('hex'),rangeState});

  expect(result.firstDifference).toBeUndefined();
  expect([result.width,result.height]).toEqual([970,834]);
  expect(result.context0x64).toBe(1);
  expect(result.manual0x68).toBe(0);
  expect(result.unit.phase).toBe(rangeState.config05);
  expect(result.attackStarted).toBe(true);
  expect(result.attackContext0x64).toBe(0);
  expect(result.attackManual0x68).toBe(0);
  expect(result.attackPhase).toBe(rangeState.attack.config05);
  expect(result.allySelected).toBe(true);
  expect(result.allyPhase).toBe(rangeState.ally15.config05);
  expect(result.allyContext0x64).toBe(0);
  expect(result.allyManual0x68).toBe(1);
  expect(result.movementNo).toEqual([0,0,192]);
  expect(result.movementManual).toEqual([0,160,0]);
  expect(result.rangeExclusion.fullInside).toBeGreaterThan(0);
  expect(result.rangeExclusion.excludedInside).toBe(0);
  expect(result.rangeExclusion.excludedOutside)
    .toBe(result.rangeExclusion.fullOutside);
  writeFileSync(
    'test-results/native-slot0-range-web.png',
    Buffer.from(result.image.split(',')[1]!,'base64')
  );
  writeFileSync(
    'test-results/native-slot0-attack-range-web.png',
    Buffer.from(result.attackImage.split(',')[1]!,'base64')
  );
  writeFileSync(
    'test-results/native-slot15-range-web.png',
    Buffer.from(result.allyImage.split(',')[1]!,'base64')
  );
  writeFileSync(
    'test-results/native-slot0-range-state.json',
    JSON.stringify({
      unit:result.unit,fireFrame:result.fireFrame,fireCells:result.fireCells
    },null,2)+'\n'
  );
});

for(const actorCase of actorRangeCases)test(
  `${actorCase.label} renders the captured native AI-style range surface`,
  async({page})=>{
  test.setTimeout(120_000);
  const actorTable=readFileSync(actorCase.state.actorTable.path);
  const actors=readFileSync(actorCase.state.actors.path);
  const characters=readFileSync(actorCase.state.characters.path);
  await page.goto('/?arena=1&skipStory=1&debug=1',{
    waitUntil:'domcontentloaded'
  });
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);

  const loaded=await page.evaluate(async()=>{
    const read=async(kind:string)=>new Uint8Array(await(await fetch(
      `/assets/native-extracted/runtime-game/Sv08${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);
    return {mapId:port.state.mapId};
  });
  expect(loaded.mapId).toBe(31);
  await expect.poll(()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return Boolean(
      renderer.map?.complete&&renderer.map.naturalWidth>0
      &&renderer.scenePalette&&renderer.nativeScenePalette
    );
  }),{timeout:30_000}).toBe(true);

  const result=await page.evaluate(async oracle=>{
    const port=(window as any).nativePort;
    const memory=port.state.memory;
    const characters=Uint8Array.from(oracle.characters);
    const actors=Uint8Array.from(oracle.actors);
    const actorRecords=Uint8Array.from(oracle.actorTable);
    memory.bytes.set(
      characters,0x004a1b68-memory.base
    );
    memory.bytes.set(
      actorRecords,0x004b2c50-memory.base
    );
    for(let slot=0;slot<115;slot++){
      const unit=port.state.units.find((candidate:any)=>candidate.slot===slot);
      if(!unit)continue;
      const actorOffset=slot*26;
      const recordOffset=slot*0x24;
      const unitId=actors[actorOffset]!|(actors[actorOffset+1]!<<8);
      const character=unitId*72;
      unit.unitId=unitId;
      unit.hp=actors[actorOffset+2]!|(actors[actorOffset+3]!<<8);
      unit.mp=actors[actorOffset+4]!|(actors[actorOffset+5]!<<8);
      unit.x=actors[actorOffset+8]!;
      unit.y=actors[actorOffset+9]!;
      unit.maxHp=new DataView(
        characters.buffer,characters.byteOffset+character+0x1c,4
      ).getUint32(0,true);
      unit.maxMp=characters[character+0x20]??0;
      unit.classId=characters[character+0x2b]??unit.classId;
      unit.direction=actorRecords[recordOffset+0x0f]!;
      unit.actorFlags=actorRecords[recordOffset+0x0d]!;
      unit.statusFlags=actorRecords[recordOffset+0x1e]!;
      unit.art=port.session.nativeUnitArtForActor({
        bytes:actorRecords.subarray(recordOffset,recordOffset+0x24)
      });
      unit.side=actorRecords[recordOffset+4]!<0x23?'player':'enemy';
      unit.hidden=actorRecords[recordOffset+0x0c]!==2||unit.hp===0;
    }
    port.session.ensureNativeCharacterNameCache(0);
    port.session.clearNativeSelection(false);
    port.renderer.cameraX=oracle.camera.x;
    port.renderer.cameraY=oracle.camera.y;
    port.renderer.syncNativeBattlefieldCameraFields();
    memory.writeU8(0x004b3d0d,oracle.config05);
    const selected=port.session.debugSelectSlot(oracle.slot);
    const rangeView=port.renderer.nativeBattlefieldRangeViewBytes();
    rangeView[0x54]=oracle.viewportCursorCell.x;
    rangeView[0x55]=oracle.viewportCursorCell.y;
    port.renderer.draw();
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    return {
      selected,width:canvas.width,height:canvas.height,
      context0x64:port.renderer.influenceContext0x64,
      context0x68:port.renderer.influenceManual0x68,
      phase:memory.readU8(0x004b3d08+5),
      image:canvas.toDataURL()
    };
  },{
    slot:actorCase.state.actorSlot,
    actorTable:[...actorTable],
    actors:[...actors],
    characters:[...characters],
    config05:actorCase.state.config05,
    camera:actorCase.state.camera,
    viewportCursorCell:actorCase.state.viewportCursorCell
  });

  expect(result.selected).toBe(true);
  expect([result.width,result.height]).toEqual([970,834]);
  expect(result.context0x64).toBe(1);
  expect(result.context0x68).toBe(0);
  expect(result.phase).toBe(actorCase.state.config05);
  writeFileSync(
    `test-results/native-${actorCase.fileStem}-range-web.png`,
    Buffer.from(result.image.split(',')[1]!,'base64')
  );
});

test('real S00 selection paints ranges when the unit row is pending',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?scenario=0&skipStory=1&mute=1&rngSeed=0');
  await expect.poll(()=>page.evaluate(()=>
    Boolean((window as any).nativePort?.session?.battleStarted)
  ),{timeout:60_000}).toBe(true);

  const point=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===15);
    if(!unit)throw new Error('S00 player slot 15 is missing');
    return port.renderer.tileClientPoint(unit.x,unit.y);
  });
  await page.mouse.click(point.x,point.y);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.selected?.slot
  )).toBe(15);
  await page.waitForTimeout(500);

  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const context=canvas.getContext('2d')!;
    const top=renderer.nativeViewMetrics().battlefieldTop;
    const pixels=context.getImageData(
      0,top,canvas.width,canvas.height-top
    ).data;
    const palette=renderer.scenePalette as number[];
    const movementColor=palette.slice(0x5a*3,0x5a*3+3)
      .map(value=>value*16);
    let movementPixels=0;
    for(let offset=0;offset<pixels.length;offset+=4){
      if(
        pixels[offset]===movementColor[0]
        &&pixels[offset+1]===movementColor[1]
        &&pixels[offset+2]===movementColor[2]
      )movementPixels++;
    }
    return{
      movementPixels,
      attackCells:renderer.reach.filter(
        (value:number)=>value!==255
      ).length,
      actionMenuReady:port.session.actionMenuReady,
      menuVisible:!document.querySelector<HTMLElement>('#action-menu')!.hidden,
      rangeFlag:new DataView(renderer.battlefieldRangeView.bytes.buffer)
        .getUint32(0x50,true),
      exclusion:Array.from(renderer.battlefieldRangeView.bytes.slice(0x44,0x48))
    };
  });
  expect(result.movementPixels).toBeGreaterThan(1_000);
  expect(result.attackCells).toBeGreaterThan(0);
  expect(result).toMatchObject({
    actionMenuReady:false,menuVisible:false,rangeFlag:1
  });
  // The unit-information pending flag must not be paired with a synthetic
  // viewport-sized exclusion rectangle. Only 0x453C17 may write these bytes.
  expect(result.exclusion).not.toEqual([0,0,20,16]);
  await page.screenshot({path:'test-results/s00-selected-ranges-web.png'});

  const setup=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===15)!;
    return{
      slot:unit.slot,origin:{x:unit.x,y:unit.y}
    };
  });
  const target=await page.evaluate(({origin})=>{
    const port=(window as any).nativePort;
    const cell=port.session.debugReachableCells()
      .filter((candidate:any)=>
        candidate.cost>0
        &&candidate.y>origin.y
        &&port.state.occupancy[
          candidate.y*port.state.width+candidate.x
        ]===255
      )
      .sort((first:any,second:any)=>first.cost-second.cost)[0];
    if(!cell)throw new Error('No safe reachable cell below S00 player');
    return{
      x:cell.x,y:cell.y,point:port.renderer.tileClientPoint(cell.x,cell.y)
    };
  },setup);
  await page.mouse.click(target.point.x,target.point.y);
  expect(await page.evaluate(()=>({
    animating:(window as any).nativePort.renderer.animating,
    menuVisible:!document.querySelector<HTMLElement>('#action-menu')!.hidden,
    rangeVisible:(window as any).nativePort.renderer.nativeRangeOverlayVisible()
  }))).toEqual({animating:true,menuVisible:false,rangeVisible:false});
  await expect(page.locator('#action-menu')).toBeVisible({timeout:30_000});
  expect(await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const selected=port.session.selected;
    return{
      position:selected?{x:selected.x,y:selected.y}:undefined,
      rangeVisible:port.renderer.nativeRangeOverlayVisible(),
      menuBounds:port.renderer.nativeActionMenuBounds()
    };
  })).toMatchObject({
    position:{x:target.x,y:target.y},rangeVisible:false,
    menuBounds:{width:89,height:122}
  });
  await page.screenshot({path:'test-results/s00-action-menu-web.png'});

  await page.locator('#action-menu button').last().click();
  await expect(page.locator('#action-menu')).toBeHidden();
  expect(await page.evaluate(({slot,origin})=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.slot===slot)!;
    return{
      position:{x:unit.x,y:unit.y},
      originOccupancy:port.state.occupancy[
        origin.y*port.state.width+origin.x
      ]
    };
  },setup)).toEqual({
    position:setup.origin,originOccupancy:setup.slot
  });
  await page.screenshot({path:'test-results/s00-move-canceled-web.png'});
});
