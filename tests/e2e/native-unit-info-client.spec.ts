import {expect,test} from '@playwright/test';
import {readFileSync,writeFileSync} from 'node:fs';

const capture='analysis/live-startup-20261104-064424';
const read=(name:string)=>Array.from(readFileSync(`${capture}/${name}`));

test('replays every resource-166 client page from the native slot-1 state',async({page})=>{
  test.setTimeout(180_000);
  await page.setViewportSize({width:1280,height:900});
  await page.goto('/?scenario=0&skipStory=1&chrome=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:45_000}).toBe(true);

  const oracle={
    actors:read('snapshot-actors.bin'),
    records:read('snapshot-actor-records.bin'),
    characters:read('snapshot-characters.bin'),
    common:read('snapshot-common.bin'),
    state:read('snapshot-state.bin'),
    view:read('snapshot-map-view.bin'),
    terrain:read('snapshot-terrain.bin'),
    battleGlobals:read('load-slot1-snapshot-battle-globals.bin'),
    runtime:read('load-slot1-snapshot-runtime-config.bin'),
    scenePalette:read('snapshot-scene-palette.bin')
  };

  await page.evaluate(async data=>{
    const port=(window as any).nativePort;
    const memory=port.state.memory;
    const actors=Uint8Array.from(data.actors);
    const records=Uint8Array.from(data.records);
    const characters=Uint8Array.from(data.characters);
    const state=Uint8Array.from(data.state);
    const battleGlobals=Uint8Array.from(data.battleGlobals);
    memory.bytes.set(characters,0x004a1b68-memory.base);
    memory.bytes.set(records,0x004b2c50-memory.base);
    memory.bytes.set(Uint8Array.from(data.common),0x004b0770-memory.base);
    memory.bytes.set(state,0x004b3d08-memory.base);
    memory.bytes.set(Uint8Array.from(data.view),0x004b4250-memory.base);
    memory.bytes.set(Uint8Array.from(data.runtime),0x004ac63c-memory.base);
    port.state.mapId=battleGlobals[0]!;
    port.state.width=40;
    port.state.height=28;
    for(let index=0;index<data.terrain.length;index++){
      port.state.terrain[index]=data.terrain[index]!;
    }
    for(let slot=0;slot<115;slot++){
      const unit=port.state.units.find((candidate:any)=>candidate.slot===slot);
      if(!unit)continue;
      const actorOffset=slot*26;
      const recordOffset=slot*0x24;
      const unitId=actors[actorOffset]!|(actors[actorOffset+1]!<<8);
      if(unitId===0xffff){
        unit.unitId=unitId;
        unit.hidden=true;
        continue;
      }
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
      unit.equipmentSlots=Array.from({length:3},(_,equipmentSlot)=>({
        slot:equipmentSlot,
        itemId:characters[character+0x2e+equipmentSlot*3]??0xff,
        byte1:characters[character+0x2f+equipmentSlot*3]??0,
        byte2:characters[character+0x30+equipmentSlot*3]??0
      }));
      unit.direction=records[recordOffset+0x0f]!;
      unit.actorFlags=records[recordOffset+0x0d]!;
      unit.statusFlags=records[recordOffset+0x1e]!;
      unit.art=port.session.nativeUnitArtForActor({
        bytes:records.subarray(recordOffset,recordOffset+0x24)
      });
      if(slot===0){
        // Captured actor slot 0 combat values from unit-info page 0.
        unit.attack=295;unit.spirit=163;unit.defense=304;
        unit.agility=188;unit.luck=190;
      }
      unit.side=records[recordOffset+4]!<0x23?'player':'enemy';
      unit.hidden=records[recordOffset+0x0c]!==2||unit.hp===0;
    }
    (port.renderer as any).installNativeScenePalette(
      Array.from(Uint8Array.from(data.scenePalette))
    );
    port.renderer.draw();
    if(!port.session.debugSelectSlot(0))throw new Error('Native actor slot 0 is missing');
    await new Promise(requestAnimationFrame);
  },oracle);

  await expect(page.locator('#unit-info')).toBeEnabled();
  await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const original=renderer.nativeUnitInfoProgressPattern.bind(renderer);
    (window as any).__unitInfoGaugeCalls=[];
    renderer.nativeUnitInfoProgressPattern=(
      offset:number,width:number,height:number
    )=>{
      (window as any).__unitInfoGaugeCalls.push({offset,width,height});
      return original(offset,width,height);
    };
  });
  await page.locator('#unit-info').click();
  await expect(page.locator('#unit-info-dialog')).toBeVisible();
  await page.evaluate(()=>{
    // The captured native slot-1 character has a following unit-info record:
    // 0x478688 enables 0x404 and paints its label with COLOR_WINDOWTEXT.
    // This replay installs memory snapshots but does not instantiate every
    // friendly session unit, so preserve the captured navigation state.
    const renderer=(window as any).nativePort.renderer;
    renderer.unitInfoView.canNext=true;
    renderer.draw();
  });
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeUnitInfoBounds()?.pageResourceId
  )).toBe(178);
  const portraitCache=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const portraitIndex=renderer.unitInfoView.portraitIndex;
    const atMap41=renderer.portraitDataUrl(portraitIndex);
    port.state.mapId=0;
    const atMap0=renderer.portraitDataUrl(portraitIndex);
    port.state.mapId=41;
    const restoredMap41=renderer.portraitDataUrl(portraitIndex);
    return {
      portraitIndex,atMap0,atMap41,restoredMap41,
      cacheKeys:Array.from(renderer.portraitImages.keys())
    };
  });
  expect(portraitCache.atMap0).toBeTruthy();
  expect(portraitCache.atMap41).toBeTruthy();
  expect(portraitCache.restoredMap41).toBe(portraitCache.atMap41);
  expect(portraitCache.cacheKeys).toEqual(expect.arrayContaining([
    `0:${portraitCache.portraitIndex}`,
    `41:${portraitCache.portraitIndex}`
  ]));
  const gaugeColors=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.unitInfoTemplate;
    const [width,height]=template.nativeWindowPixels;
    const [borderX,borderY]=renderer.nativeDialogClientOrigin(template);
    const originX=Math.trunc((renderer.canvas.width-width)/2);
    const originY=Math.trunc((renderer.canvas.height-height)/2);
    const counts=(id:number)=>{
      const rect=template.controls.find((row:any)=>row.id===id)
        .nativeRectPixels;
      const data=renderer.canvas.getContext('2d').getImageData(
        originX+borderX+rect[0],originY+borderY+rect[1],rect[2],rect[3]
      ).data;
      const result={green:0,yellow:0,magenta:0,blue:0,black:0};
      for(let offset=0;offset<data.length;offset+=4){
        const red=data[offset],greenValue=data[offset+1],blueValue=data[offset+2];
        if(greenValue>red+40&&greenValue>blueValue+40)result.green++;
        if(red>180&&greenValue>180&&blueValue<80)result.yellow++;
        if(red>180&&blueValue>120&&greenValue<200)result.magenta++;
        if(blueValue>180&&red<80)result.blue++;
        if(red<8&&greenValue<8&&blueValue<8)result.black++;
      }
      return result;
    };
    return {hp:counts(1376),mp:counts(1380),experience:counts(1381)};
  });
  expect(gaugeColors.hp.green).toBeGreaterThan(300);
  expect(gaugeColors.hp.blue).toBeGreaterThan(20);
  expect(gaugeColors.mp.yellow).toBeGreaterThan(300);
  expect(gaugeColors.mp.blue).toBeGreaterThan(20);
  expect(gaugeColors.experience.magenta).toBeGreaterThan(50);
  expect(gaugeColors.experience.blue).toBeGreaterThan(20);
  expect(gaugeColors.experience.black).toBeGreaterThan(10);
  const layout=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.unitInfoTemplate;
    const control=template.controls.find((row:any)=>row.id===1443);
    return {
      control,rect:renderer.nativeDialogControlRect(template,control),
      name:renderer.unitInfoView.name,
      className:renderer.unitInfoView.className,
      level:renderer.unitInfoView.level,
      experience:renderer.unitInfoView.experience,
      portraitIndex:renderer.unitInfoView.portraitIndex,
      baseStats:[...renderer.unitInfoView.baseStats],
      hp:renderer.unitInfoView.hp,maxHp:renderer.unitInfoView.maxHp,
      mp:renderer.unitInfoView.mp,maxMp:renderer.unitInfoView.maxMp,
      money:renderer.unitInfoView.money,
      moneyVisible:renderer.unitInfoView.moneyVisible,
      actorSlot:renderer.unitInfoView.actorSlot,
      affiliation:renderer.unitInfoView.affiliation,
      unitId:renderer.unitInfoView.unitId,x:renderer.unitInfoView.x,
      y:renderer.unitInfoView.y,move:renderer.unitInfoView.move,
      moveText:renderer.unitInfoView.moveText,
      battleSummary:renderer.unitInfoView.battleSummary,
      classTraits:{...renderer.unitInfoView.classTraits},
      status:renderer.unitInfoView.statusText,
      gaugeMaximums:[...renderer.unitInfoView.gaugeMaximums],
      gaugeTypes:[...renderer.unitInfoView.gaugeTypes],
      combat:[
        renderer.unitInfoView.attack,renderer.unitInfoView.spirit,
        renderer.unitInfoView.defense,renderer.unitInfoView.agility,
        renderer.unitInfoView.luck
      ],
      gaugePatternCalls:(window as any).__unitInfoGaugeCalls,
      abilityClipTrace:renderer.unitInfoAbilityGaugeClipTrace.slice(-15),
      lines:renderer.wrapNativeText(
        renderer.unitInfoView.statusText,control.nativeRectPixels[2]-16,6
      ),
      biography:renderer.unitInfoView.biography,
      classDescription:renderer.unitInfoView.classDescription,
      strategies:renderer.unitInfoView.strategies,
      movementArt:renderer.unitInfoView.movementArt,
      attackRange:renderer.unitInfoView.attackRange,
      equipment:renderer.unitInfoView.equipment.map((row:any)=>({
        itemId:row.itemId,name:row.name,level:row.level,
        experience:row.experience,effectText:row.effectText,
        iconUrl:row.iconUrl,
        icon:renderer.nativeItemIcons.get(row.iconUrl)
          ?{
              width:renderer.nativeItemIcons.get(row.iconUrl).naturalWidth,
              height:renderer.nativeItemIcons.get(row.iconUrl).naturalHeight
            }
          :null
      }))
    };
  });
  writeFileSync(
    'test-results/native-unit-info-slot1-layout.json',
    JSON.stringify(layout,null,2)+'\n'
  );
  expect(layout.status.length).toBeGreaterThan(0);
  expect(layout.lines).toHaveLength(4);
  expect(layout.combat).toEqual([295,163,304,188,190]);
  expect(layout.gaugeMaximums).toEqual([246,163,254,157,159]);

  for(let tab=0;tab<5;tab++){
    await page.evaluate(index=>
      (window as any).nativePort.renderer.selectNativeUnitInfoTab(index)
    ,tab);
    await expect.poll(()=>page.evaluate(
      ()=>(window as any).nativePort.renderer.nativeUnitInfoBounds()?.tab
    )).toBe(tab);
    const image=await page.evaluate(()=>{
      const renderer=(window as any).nativePort.renderer;
      const template=renderer.unitInfoTemplate;
      const [width,height]=template.nativeWindowPixels;
      const [borderX,borderY]=renderer.nativeDialogClientOrigin(template);
      const originX=Math.trunc((renderer.canvas.width-width)/2);
      const originY=Math.trunc((renderer.canvas.height-height)/2);
      const client=document.createElement('canvas');
      client.width=279;client.height=311;
      client.getContext('2d')!.drawImage(
        renderer.canvas,originX+borderX,originY+borderY,279,311,
        0,0,279,311
      );
      return client.toDataURL('image/png');
    });
    writeFileSync(
      `test-results/native-unit-info-slot1-client-${tab}.png`,
      Buffer.from(image.split(',')[1]!,'base64')
    );
  }
});
