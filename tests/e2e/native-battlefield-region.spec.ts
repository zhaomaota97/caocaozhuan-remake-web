import {expect,test} from '@playwright/test';
import {readFileSync,writeFileSync} from 'node:fs';

const actionMiddle=JSON.parse(readFileSync(
  'tests/fixtures/native-s01-unit-action-10-middle.json','utf8'
)) as {
  unitId:number;unitSpecialArt:number;selectedResourceFrame:number;
  opaquePixels:number;differingOpaquePixels:number;
};

const actionMatrix=JSON.parse(readFileSync(
  'tests/fixtures/native-unit-action-matrix/manifest.json','utf8'
)) as {
  fixtures:Array<{
    action:number;sourceIndex:number;kind:string;frame:number;
    mirrored:boolean;surfaceOffset:number;width:number;height:number;
    file:string;opaquePixels:number;
  }>;
};

const actionArt64=JSON.parse(readFileSync(
  'tests/fixtures/native-unit-action-matrix/action-art64-mov9.json','utf8'
)) as {
  action:number;surfaceOffset:number;unitArt:number;direction:number;
  sourceFrame:number;opaquePixels:number;
  crop:{x:number;y:number;width:number;height:number;file:string};
};

const naturalActions=JSON.parse(readFileSync(
  'tests/fixtures/native-natural-action-colors/manifest.json','utf8'
)) as {
  fixtures:Array<{
    unitId:number;action:number;surfaceOffset:number;slot:number;
    unitArt:number;kind:'Unit_spc'|'Unit_mov'|'Unit_atk';
    sourceFrame:number;mirrored:boolean;file:string;
    callIndex:number;actionDirection?:number;
    captureFrame:number;
    x:number;y:number;width:number;height:number;opaquePixels:number;
    actor:{x:number;y:number;direction:number;status:number;byte5:number};
    useCapturedScenePalette?:boolean;
    characterBase64?:string;
  }>;
};

const nativeNaturalActionScenePalette=readFileSync(
  'tests/fixtures/native-natural-action-colors/scene-palette-s45.bin'
).toString('base64');

test('refreshes native 0x45218F cells through the right clipped column',async({page})=>{
  await page.goto('/?scenario=1&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);

  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    port.renderer.cameraX=0;
    port.renderer.cameraY=0;
    port.renderer.syncNativeBattlefieldCameraFields();
    port.renderer.draw();
    const canvas:HTMLCanvasElement=port.renderer.canvas;
    const context=canvas.getContext('2d')!;
    const before=[...context.getImageData(960,296,8,144).data]
      .reduce((nonzero,value,index)=>index%4!==3&&value!==0
        ?nonzero+1:nonzero,0);

    const map=new Image();
    map.src='/assets/maps/battle-01.png';
    await map.decode();
    const source=document.createElement('canvas');
    source.width=map.naturalWidth;source.height=map.naturalHeight;
    const sourceContext=source.getContext('2d')!;
    sourceContext.drawImage(map,0,0);
    const expected=sourceContext.getImageData(0,288,8,144).data;

    port.renderer.refreshNativeBattlefieldCells(18,5,3,3);
    const actual=context.getImageData(960,296,8,144).data;
    let differingPixels=0;
    for(let pixel=0;pixel<8*144;pixel++){
      const offset=pixel*4;
      if(
        actual[offset]!==expected[offset]
        ||actual[offset+1]!==expected[offset+1]
        ||actual[offset+2]!==expected[offset+2]
      )differingPixels++;
    }
    port.renderer.cameraY=48;
    port.renderer.syncNativeBattlefieldCameraFields();
    port.renderer.draw();
    const afterRedraw=context.getImageData(960,296,8,144).data;
    let differingAfterRedraw=0;
    for(let pixel=0;pixel<8*144;pixel++){
      const offset=pixel*4;
      if(
        afterRedraw[offset]!==expected[offset]
        ||afterRedraw[offset+1]!==expected[offset+1]
        ||afterRedraw[offset+2]!==expected[offset+2]
      )differingAfterRedraw++;
    }
    return{
      before,differingPixels,differingAfterRedraw,totalPixels:8*144,
      size:[canvas.width,canvas.height]
    };
  });

  expect(result.size).toEqual([970,834]);
  expect(result.before).toBe(0);
  expect(result.differingPixels).toBe(0);
  expect(result.differingAfterRedraw).toBe(0);
  expect(result.totalPixels).toBe(1152);
});

test('keeps the native map blit inside the rendered client bottom edge',async({page})=>{
  await page.goto('/?scenario=1&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);

  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.renderer.cameraX=0;
    port.renderer.cameraY=0;
    port.renderer.syncNativeBattlefieldCameraFields();
    port.renderer.draw();
    const canvas:HTMLCanvasElement=port.renderer.canvas;
    const context=canvas.getContext('2d')!;
    // The native capture fills the map to the final client row. Sample the
    // final eight rows through the 768-pixel map column to ensure the blit was
    // not dropped or shifted by the host viewport geometry.
    const bottom=context.getImageData(0,canvas.height-8,768,8).data;
    let nonzero=0;
    for(let offset=0;offset<bottom.length;offset+=4){
      if(bottom[offset]!==0||bottom[offset+1]!==0||bottom[offset+2]!==0){
        nonzero+=1;
      }
    }
    return{size:[canvas.width,canvas.height],nonzero};
  });
  expect(result.size).toEqual([970,834]);
  expect(result.nonzero).toBeGreaterThan(0);
});

test('routes EEX actor action 10 through the native 3x3 refresh',async({page})=>{
  await page.goto('/?scenario=1&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);

  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.unitId===101)
      ??port.state.units.find((row:any)=>!row.hidden);
    if(!unit)throw new Error('Missing actor for action-10 regression');
    const address=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(address+0x0c,2);
    port.state.memory.writeU8(address+0x06,19);
    port.state.memory.writeU8(address+0x07,6);
    port.state.memory.writeU32(address+0x10,Math.max(1,unit.hp));
    unit.x=19;unit.y=6;unit.hidden=false;unit.hp=Math.max(1,unit.hp);
    unit.art=10;
    const map=new Image();
    map.src='/assets/maps/battle-01.png';
    await map.decode();
    const source=document.createElement('canvas');
    source.width=map.naturalWidth;source.height=map.naturalHeight;
    const sourceContext=source.getContext('2d')!;
    sourceContext.drawImage(map,0,0);
    const expected=sourceContext.getImageData(0,288,8,144).data;
    port.renderer.cameraX=0;port.renderer.cameraY=0;
    port.renderer.syncNativeBattlefieldCameraFields();
    port.renderer.draw();
    const calls:number[][]=[];
    const originalRefresh=port.renderer.refreshNativeBattlefieldCells
      .bind(port.renderer);
    port.renderer.refreshNativeBattlefieldCells=(
      x:number,y:number,columns:number,rows:number
    )=>{
      calls.push([x,y,columns,rows]);
      originalRefresh(x,y,columns,rows);
    };
    const actionFrames:number[][]=[];
    const originalActionFrame=port.renderer.drawNativeUnitActionFrame
      .bind(port.renderer);
    port.renderer.drawNativeUnitActionFrame=(
      actor:any,action:number,surfaceOffset:number,
      x:number,y:number,width:number,height:number,callIndex:number
    )=>{
      actionFrames.push([
        actor.art,action,surfaceOffset,x,y,width,height,callIndex
      ]);
      return originalActionFrame(
        actor,action,surfaceOffset,x,y,width,height,callIndex
      );
    };

    await port.session.eexEventHost().actorAction(unit.unitId,10,true,true);
    port.renderer.cameraX=0;port.renderer.cameraY=48;
    port.renderer.draw();

    const context=port.renderer.canvas.getContext('2d')!;
    const actual=context.getImageData(960,296,8,144).data;
    let different=0;
    for(let pixel=0;pixel<8*144;pixel++){
      const offset=pixel*4;
      if(
        actual[offset]!==expected[offset]
        ||actual[offset+1]!==expected[offset+1]
        ||actual[offset+2]!==expected[offset+2]
      )different++;
    }
    return{different,calls,actionFrames};
  });

  expect(result.different).toBe(0);
  expect(result.calls.length).toBeGreaterThan(0);
  expect(result.calls.some(call=>JSON.stringify(call)==='[18,5,3,3]'))
    .toBe(true);
  expect(result.calls).toContainEqual([19,6,1,1]);
  expect(result.actionFrames).toContainEqual([
    actionMiddle.unitSpecialArt,10,0x4000,912,292,48,48,0
  ]);
});

test('pins action art 135 frame 3 to the native middle frame',async({page})=>{
  await page.goto('/?scenario=1&skipStory=1',{waitUntil:'domcontentloaded'});
  const nativeBase64=readFileSync(
    'tests/fixtures/native-s01-unit-action-10-middle.png'
  ).toString('base64');
  const result=await page.evaluate(async({nativeBase64,actionMiddle})=>{
    const load=async(source:string)=>{
      const image=new Image();
      image.src=source;
      await image.decode();
      return image;
    };
    const native=await load(`data:image/png;base64,${nativeBase64}`);
    const atlas=await load(
      `/assets/animations/spc/spc-${String(
        actionMiddle.unitSpecialArt
      ).padStart(3,'0')}.png`
    );
    const nativeCanvas=document.createElement('canvas');
    nativeCanvas.width=48;nativeCanvas.height=48;
    const nativeContext=nativeCanvas.getContext('2d')!;
    nativeContext.drawImage(native,0,0);
    const nativePixels=nativeContext.getImageData(0,0,48,48).data;
    const atlasCanvas=document.createElement('canvas');
    atlasCanvas.width=48;atlasCanvas.height=48;
    const atlasContext=atlasCanvas.getContext('2d')!;
    atlasContext.drawImage(
      atlas,actionMiddle.selectedResourceFrame*48,0,48,48,0,0,48,48
    );
    const atlasPixels=atlasContext.getImageData(0,0,48,48).data;
    let opaque=0;let differing=0;
    for(let pixel=0;pixel<48*48;pixel++){
      const offset=pixel*4;
      if(atlasPixels[offset+3]===0)continue;
      opaque++;
      if(
        atlasPixels[offset]!==nativePixels[offset]
        ||atlasPixels[offset+1]!==nativePixels[offset+1]
        ||atlasPixels[offset+2]!==nativePixels[offset+2]
      )differing++;
    }
    return{opaque,differing};
  },{nativeBase64,actionMiddle});
  expect(result).toEqual({
    opaque:actionMiddle.opaquePixels,
    differing:actionMiddle.differingOpaquePixels
  });
});

test('renders native action 10 middle frame with matching full color',async({page})=>{
  const nativeBase64=readFileSync(
    'tests/fixtures/native-s01-unit-action-10-middle.png'
  ).toString('base64');
  await page.goto('/?scenario=1&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async({nativeBase64,actionMiddle})=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units.find((row:any)=>row.unitId===actionMiddle.unitId);
    if(!unit)throw new Error('Native action-10 unit is missing');
    unit.art=actionMiddle.unitSpecialArt;unit.direction=3;
    unit.x=19;unit.y=6;unit.hidden=false;unit.hp=1;
    const actor=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU16(actor,actionMiddle.unitId);
    port.state.memory.writeU8(actor+5,1);
    port.state.memory.writeU8(actor+6,19);
    port.state.memory.writeU8(actor+7,6);
    port.state.memory.writeU8(actor+0x0c,2);
    port.state.memory.writeU8(actor+0x0f,3);
    await renderer.prepareNativeUnitActionArt(unit,10);
    const context=renderer.canvas.getContext('2d')!;
    context.save();
    context.setTransform(1,0,0,1,0,0);
    context.clearRect(0,0,48,48);
    const drawn=renderer.drawNativeUnitActionFrame(
      unit,10,0x4000,0,0,48,48,0
    );
    const actual=context.getImageData(0,0,48,48).data;
    context.restore();
    const atlas=new Image();
    atlas.src=`/assets/animations/spc/spc-${String(
      actionMiddle.unitSpecialArt
    ).padStart(3,'0')}.png`;
    await atlas.decode();
    const mask=document.createElement('canvas');
    mask.width=48;mask.height=48;
    const maskContext=mask.getContext('2d')!;
    maskContext.drawImage(
      atlas,actionMiddle.selectedResourceFrame*48,0,48,48,0,0,48,48
    );
    const expectedMask=maskContext.getImageData(0,0,48,48).data;
    const nativeImage=new Image();
    nativeImage.src=`data:image/png;base64,${nativeBase64}`;
    await nativeImage.decode();
    const nativeCanvas=document.createElement('canvas');
    nativeCanvas.width=48;nativeCanvas.height=48;
    const nativeContext=nativeCanvas.getContext('2d')!;
    nativeContext.drawImage(nativeImage,0,0);
    const native=nativeContext.getImageData(0,0,48,48).data;
    let opaque=0,differing=0,maskDiffering=0;
    for(let pixel=0;pixel<48*48;pixel++){
      const offset=pixel*4;
      const actualOpaque=actual[offset+3]!==0;
      const expectedOpaque=expectedMask[offset+3]!==0;
      if(actualOpaque!==expectedOpaque)maskDiffering++;
      if(!actualOpaque)continue;
      opaque++;
      if(
        actual[offset]!==native[offset]
        ||actual[offset+1]!==native[offset+1]
        ||actual[offset+2]!==native[offset+2]
      )differing++;
    }
    renderer.draw();
    return{drawn,opaque,differing,maskDiffering};
  },{nativeBase64,actionMiddle});
  expect(result).toEqual({
    drawn:true,opaque:1023,differing:0,maskDiffering:0
  });
});

test('matches the complete captured action mask and atlas matrix',async({page})=>{
  await page.goto('/?scenario=1&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const fixtures=actionMatrix.fixtures;
  const result=await page.evaluate(async({fixtures})=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.unitId===101)
      ??port.state.units.find((row:any)=>row.art===135&&!row.hidden);
    if(!unit)throw new Error('Native action-matrix unit is missing');
    unit.art=135;unit.direction=3;unit.x=19;unit.y=6;unit.hidden=false;
    const address=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(address+6,19);
    port.state.memory.writeU8(address+7,6);
    port.state.memory.writeU8(address+0x0f,3);
    port.state.memory.writeU8(address+0x0c,2);
    const renderer=port.renderer;
    const canvas:HTMLCanvasElement=renderer.canvas;
    const context=canvas.getContext('2d')!;
    const rows=[];
    for(const fixture of fixtures){
      await renderer.prepareNativeUnitActionArt(unit,fixture.action);
      context.save();
      context.setTransform(1,0,0,1,0,0);
      context.clearRect(0,0,fixture.width,fixture.height);
      const drawn=renderer.drawNativeUnitActionFrame(
        unit,fixture.action,fixture.surfaceOffset,
        0,0,fixture.width,fixture.height,fixture.sourceIndex
      );
      const actual=context.getImageData(
        0,0,fixture.width,fixture.height
      ).data;
      context.restore();

      const folder=fixture.kind==='Unit_spc'?'spc'
        :fixture.kind==='Unit_mov'?'movement':'atk';
      const prefix=fixture.kind==='Unit_spc'?'spc'
        :fixture.kind==='Unit_mov'?'mov':'atk';
      const atlas=new Image();
      atlas.src=`/assets/animations/${folder}/`
        +`${prefix}-135.png`;
      await atlas.decode();
      const frameX=fixture.kind==='Unit_atk'
        ?(Math.trunc(fixture.frame/4))*fixture.width
        :fixture.frame*fixture.width;
      const frameY=fixture.kind==='Unit_atk'
        ?(fixture.frame&3)*fixture.height:0;
      const atlasCanvas=document.createElement('canvas');
      atlasCanvas.width=fixture.width;atlasCanvas.height=fixture.height;
      const atlasContext=atlasCanvas.getContext('2d')!;
      if(fixture.mirrored){
        atlasContext.translate(fixture.width,0);
        atlasContext.scale(-1,1);
      }
      atlasContext.drawImage(
        atlas,frameX,frameY,fixture.width,fixture.height,
        0,0,fixture.width,fixture.height
      );
      const native=atlasContext.getImageData(
        0,0,fixture.width,fixture.height
      ).data;
      let opaque=0,differing=0;
      for(let pixel=0;pixel<fixture.width*fixture.height;pixel++){
        const offset=pixel*4;
        if(actual[offset+3]===0)continue;
        opaque++;
        if(
          actual[offset]!==native[offset]
          ||actual[offset+1]!==native[offset+1]
          ||actual[offset+2]!==native[offset+2]
        )differing++;
      }
      rows.push({
        action:fixture.action,sourceIndex:fixture.sourceIndex,
        drawn,opaque,expectedOpaque:fixture.opaquePixels,differing
      });
    }
    renderer.draw();
    return rows;
  },{fixtures});
  expect(result).toHaveLength(actionMatrix.fixtures.length);
  expect(new Set(result.map(row=>row.action))).toEqual(
    new Set([3,4,5,6,7,8,9,11,12])
  );
  expect(result.every(row=>row.drawn)).toBe(true);
  expect(result.filter(row=>row.opaque!==row.expectedOpaque)).toEqual([]);
  expect(result.filter(row=>row.differing!==0)).toEqual([]);
});

test('action 2 follows the native direction frames 1,2,0,2',async({page})=>{
  await page.goto('/?scenario=1&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units.find((row:any)=>row.unitId===101)
      ??port.state.units.find((row:any)=>row.art===135&&!row.hidden);
    if(!unit)throw new Error('Native action-2 unit is missing');
    unit.art=135;unit.x=19;unit.y=6;unit.hidden=false;
    const actor=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU16(actor,101);
    port.state.memory.writeU8(actor+5,1);
    port.state.memory.writeU8(actor+6,19);
    port.state.memory.writeU8(actor+7,6);
    port.state.memory.writeU8(actor+0x0c,2);
    port.state.terrain[unit.y*port.state.width+unit.x]=0;
    await renderer.prepareNativeUnitActionArt(unit,2);
    const raw=new Uint8Array(await (await fetch(
      '/assets/native-extracted/Unit_spc/resource_0135.bin'
    )).arrayBuffer());
    const context:CanvasRenderingContext2D=renderer.canvas.getContext('2d')!;
    const frames:Uint8ClampedArray[]=[];
    for(let direction=0;direction<4;direction++){
      unit.direction=direction;
      port.state.memory.writeU8(actor+0x0f,direction);
      context.save();
      context.setTransform(1,0,0,1,0,0);
      context.clearRect(0,0,48,48);
      const drawn=renderer.drawNativeUnitActionFrame(
        unit,2,0,0,0,48,48
      );
      if(!drawn)throw new Error('Native action 2 frame did not draw');
      frames.push(context.getImageData(0,0,48,48).data);
      context.restore();
    }
    const opaque=(pixels:Uint8ClampedArray)=>Array.from(
      {length:48*48},(_,pixel)=>pixels[pixel*4+3]!==0
    ).filter(Boolean).length;
    const sourceFrames=[1,2,0,2];
    const differences:number[]=[];
    for(let direction=0;direction<4;direction++){
      const expected=renderer.specialSpriteImage(
        135,raw,sourceFrames[direction]!,[],false
      );
      const expectedCanvas=document.createElement('canvas');
      expectedCanvas.width=48;expectedCanvas.height=48;
      const expectedContext=expectedCanvas.getContext('2d')!;
      if(direction===1){
        expectedContext.translate(48,0);
        expectedContext.scale(-1,1);
      }
      expectedContext.drawImage(expected,0,0);
      const expectedPixels=expectedContext.getImageData(0,0,48,48).data;
      let differing=0;
      for(let channel=0;channel<frames[direction]!.length;channel++){
        if(frames[direction]![channel]!==expectedPixels[channel])differing++;
      }
      differences.push(differing);
    }
    renderer.draw();
    return{
      opaque:frames.map(opaque),sourceFrames,differences
    };
  });
  expect(result.opaque[0]).toBeGreaterThan(0);
  expect(result.sourceFrames).toEqual([1,2,0,2]);
  expect(result).toMatchObject({
    differences:[0,0,0,0]
  });
});

test('matches a clean natural new-game action crop in full color',async({page})=>{
  const nativeBase64=readFileSync(
    `tests/fixtures/native-unit-action-matrix/${actionArt64.crop.file}`
  ).toString('base64');
  await page.goto('/?newGame=1&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:60_000}).toBe(true);
  const result=await page.evaluate(async({nativeBase64,fixture})=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units[0];
    unit.art=fixture.unitArt;unit.direction=fixture.direction;
    unit.x=12;unit.y=16;unit.hidden=false;
    const actor=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU16(actor,334);
    port.state.memory.writeU8(actor+5,1);
    port.state.memory.writeU8(actor+6,12);
    port.state.memory.writeU8(actor+7,16);
    port.state.memory.writeU8(actor+0x0c,2);
    port.state.memory.writeU8(actor+0x0f,fixture.direction);
    await renderer.prepareNativeUnitActionArt(unit,fixture.action);
    const context=renderer.canvas.getContext('2d')!;
    context.save();
    context.setTransform(1,0,0,1,0,0);
    context.clearRect(0,0,fixture.crop.width,fixture.crop.height);
    const drawn=renderer.drawNativeUnitActionFrame(
      unit,fixture.action,fixture.surfaceOffset,
      0,0,fixture.crop.width,fixture.crop.height,0
    );
    const actual=context.getImageData(
      0,0,fixture.crop.width,fixture.crop.height
    ).data;
    context.restore();
    const image=new Image();
    image.src=`data:image/png;base64,${nativeBase64}`;
    await image.decode();
    const nativeCanvas=document.createElement('canvas');
    nativeCanvas.width=fixture.crop.width;
    nativeCanvas.height=fixture.crop.height;
    const nativeContext=nativeCanvas.getContext('2d')!;
    nativeContext.drawImage(image,0,0);
    const native=nativeContext.getImageData(
      0,0,fixture.crop.width,fixture.crop.height
    ).data;
    let opaque=0,differing=0;
    for(let pixel=0;pixel<fixture.crop.width*fixture.crop.height;pixel++){
      const offset=pixel*4;
      if(actual[offset+3]===0)continue;
      opaque++;
      if(
        actual[offset]!==native[offset]
        ||actual[offset+1]!==native[offset+1]
        ||actual[offset+2]!==native[offset+2]
      )differing++;
    }
    renderer.draw();
    return{drawn,opaque,differing};
  },{nativeBase64,fixture:actionArt64});
  expect(result).toEqual({
    drawn:true,opaque:actionArt64.opaquePixels,differing:0
  });
});

test('matches captured natural action sprites and alpha masks',async({page})=>{
  const fixtures=naturalActions.fixtures.map(fixture=>({
    ...fixture,
    paletteBase64:fixture.useCapturedScenePalette
      ?nativeNaturalActionScenePalette:undefined,
    nativeBase64:readFileSync(
      `tests/fixtures/native-natural-action-colors/${fixture.file}`
    ).toString('base64')
  }));
  await page.goto('/?newGame=1&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:60_000}).toBe(true);
  const result=await page.evaluate(async({fixtures})=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units[0];
    const context=renderer.canvas.getContext('2d')!;
    const rows=[];
    for(const fixture of fixtures){
      let previousPalette:unknown;
      if(fixture.paletteBase64){
        const nativePalette=Uint8Array.from(
          atob(fixture.paletteBase64),character=>character.charCodeAt(0)
        );
        const displayPalette=Array.from(nativePalette,value=>value*16);
        previousPalette={
          nativeScenePalette:renderer.nativeScenePalette,
          scenePalette:renderer.scenePalette,
          nativePaletteLookup:renderer.nativePaletteLookup,
          paletteLookup:renderer.paletteLookup
        };
        renderer.nativeScenePalette=Array.from(nativePalette);
        renderer.scenePalette=displayPalette;
        renderer.nativePaletteLookup=renderer.nativePaletteLookupForPalette(
          renderer.nativeScenePalette
        );
        renderer.paletteLookup=renderer.nativePaletteLookupForPalette(
          renderer.scenePalette
        );
      }
      unit.art=fixture.unitArt;
      unit.direction=fixture.actionDirection??fixture.actor.direction;
      unit.x=fixture.paletteBase64?0:fixture.actor.x;
      unit.y=fixture.paletteBase64?0:fixture.actor.y;
      unit.hidden=false;unit.hp=1;
      port.state.terrain[unit.y*port.state.width+unit.x]=0;
      let previousCharacter:number[]|undefined;
      if(fixture.characterBase64){
        const bytes=Uint8Array.from(
          atob(fixture.characterBase64),character=>character.charCodeAt(0)
        );
        const address=0x004a1b68+fixture.unitId*0x48;
        previousCharacter=Array.from(
          {length:bytes.length},(_,index)=>port.state.memory.readU8(address+index)
        );
        for(let index=0;index<bytes.length;index++){
          port.state.memory.writeU8(address+index,bytes[index]!);
        }
      }
      const actor=0x004b2c50+unit.slot*0x24;
      port.state.memory.writeU16(actor,fixture.unitId);
      port.state.memory.writeU8(actor+6,unit.x);
      port.state.memory.writeU8(actor+7,unit.y);
      port.state.memory.writeU8(actor+0x0c,fixture.actor.status);
      port.state.memory.writeU8(actor+0x0f,unit.direction);
      port.state.memory.writeU8(actor+5,fixture.actor.byte5);
      await renderer.prepareNativeUnitActionArt(unit,fixture.action);
      context.save();
      context.setTransform(1,0,0,1,0,0);
      context.clearRect(0,0,fixture.width,fixture.height);
      const drawn=renderer.drawNativeUnitActionFrame(
        unit,fixture.action,fixture.surfaceOffset,
        0,0,fixture.width,fixture.height,fixture.callIndex
      );
      const actual=context.getImageData(
        0,0,fixture.width,fixture.height
      ).data;
      const actualUnitArt=renderer.unitArt(unit);
      context.restore();
      if(previousCharacter){
        const address=0x004a1b68+fixture.unitId*0x48;
        previousCharacter.forEach((value,index)=>
          port.state.memory.writeU8(address+index,value)
        );
      }
      if(previousPalette){
        Object.assign(renderer,previousPalette);
      }

      const folder=fixture.kind==='Unit_spc'?'spc'
        :fixture.kind==='Unit_mov'?'movement':'atk';
      const prefix=fixture.kind==='Unit_spc'?'spc'
        :fixture.kind==='Unit_mov'?'mov':'atk';
      const atlas=new Image();
      atlas.src=`/assets/animations/${folder}/${prefix}-`
        +`${String(fixture.unitArt).padStart(3,'0')}.png`;
      await atlas.decode();
      const mask=document.createElement('canvas');
      mask.width=fixture.width;mask.height=fixture.height;
      const maskContext=mask.getContext('2d')!;
      if(fixture.mirrored){
        maskContext.translate(fixture.width,0);
        maskContext.scale(-1,1);
      }
      const frameX=fixture.kind==='Unit_atk'
        ?Math.trunc(fixture.sourceFrame/4)*fixture.width
        :fixture.sourceFrame*fixture.width;
      const frameY=fixture.kind==='Unit_atk'
        ?(fixture.sourceFrame&3)*fixture.height:0;
      maskContext.drawImage(
        atlas,frameX,frameY,fixture.width,fixture.height,
        0,0,fixture.width,fixture.height
      );
      const expectedMask=maskContext.getImageData(
        0,0,fixture.width,fixture.height
      ).data;
      const nativeImage=new Image();
      nativeImage.src=`data:image/png;base64,${fixture.nativeBase64}`;
      await nativeImage.decode();
      const nativeCanvas=document.createElement('canvas');
      nativeCanvas.width=fixture.width;nativeCanvas.height=fixture.height;
      const nativeContext=nativeCanvas.getContext('2d')!;
      nativeContext.drawImage(nativeImage,0,0);
      const native=nativeContext.getImageData(
        0,0,fixture.width,fixture.height
      ).data;
      let opaque=0,differing=0,maskDiffering=0;
      for(let pixel=0;pixel<fixture.width*fixture.height;pixel++){
        const offset=pixel*4;
        const actualOpaque=actual[offset+3]!==0;
        const expectedOpaque=expectedMask[offset+3]!==0;
        if(actualOpaque!==expectedOpaque)maskDiffering++;
        if(!actualOpaque)continue;
        opaque++;
        if(
          actual[offset]!==native[offset]
          ||actual[offset+1]!==native[offset+1]
          ||actual[offset+2]!==native[offset+2]
        )differing++;
      }
      rows.push({
        unitId:fixture.unitId,action:fixture.action,drawn,opaque,
        expectedOpaque:fixture.opaquePixels,differing,maskDiffering,
        actualUnitArt,
        terrain:port.state.terrain[unit.y*port.state.width+unit.x]
      });
    }
    renderer.draw();
    return rows;
  },{fixtures});
  expect(result).toHaveLength(naturalActions.fixtures.length);
  expect(result.filter(row=>!row.drawn)).toEqual([]);
  expect(result.filter(row=>row.opaque!==row.expectedOpaque)).toEqual([]);
  expect(result.filter(row=>row.differing!==0)).toEqual([]);
  expect(result.filter(row=>row.maskDiffering!==0)).toEqual([]);
});

test('replays the complete native battlefield for unit 334 action 4',async({page})=>{
  test.setTimeout(120_000);
  const capture='analysis/live-startup-20261102-170354';
  const actors=readFileSync(`${capture}/snapshot-actors.bin`);
  const records=readFileSync(`${capture}/snapshot-actor-records.bin`);
  const characters=readFileSync(`${capture}/snapshot-characters.bin`);
  const common=readFileSync(`${capture}/snapshot-common.bin`);
  const state=readFileSync(`${capture}/snapshot-state.bin`);
  const mapView=readFileSync(`${capture}/snapshot-map-view.bin`);
  const terrain=readFileSync(`${capture}/snapshot-terrain.bin`);
  await page.goto('/?scenario=0&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async oracle=>{
    const port=(window as any).nativePort;
    const memory=port.state.memory;
    const actors=Uint8Array.from(oracle.actors);
    const records=Uint8Array.from(oracle.records);
    const characters=Uint8Array.from(oracle.characters);
    memory.bytes.set(characters,0x004a1b68-memory.base);
    memory.bytes.set(records,0x004b2c50-memory.base);
    memory.bytes.set(Uint8Array.from(oracle.common),0x004b0770-memory.base);
    memory.bytes.set(Uint8Array.from(oracle.state),0x004b3d08-memory.base);
    memory.bytes.set(Uint8Array.from(oracle.mapView),0x004b4250-memory.base);
    for(let index=0;index<oracle.terrain.length;index++){
      port.state.terrain[index]=oracle.terrain[index];
    }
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
      unit.direction=records[recordOffset+0x0f]!;
      unit.actorFlags=records[recordOffset+0x0d]!;
      unit.statusFlags=records[recordOffset+0x1e]!;
      unit.art=port.session.nativeUnitArtForActor({
        bytes:records.subarray(recordOffset,recordOffset+0x24)
      });
      unit.side=records[recordOffset+4]!<0x23?'player':'enemy';
      unit.hidden=records[recordOffset+0x0c]!==2||unit.hp===0;
    }
    port.session.clearNativeSelection(false);
    port.renderer.cameraX=0;
    port.renderer.cameraY=192;
    port.renderer.syncNativeBattlefieldCameraFields();
    port.renderer.draw();
    const unit=port.state.units.find((candidate:any)=>candidate.slot===24);
    if(!unit)throw new Error('Missing native unit 334');
    await port.renderer.prepareNativeUnitActionArt(unit,4);
    const drawn=port.renderer.drawNativeUnitActionFrame(
      unit,4,0x4000,576,632,48,48,0
    );
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    return {
      drawn,size:[canvas.width,canvas.height],unit:{
        unitId:unit.unitId,slot:unit.slot,art:unit.art,
        direction:unit.direction,x:unit.x,y:unit.y
      },
      image:canvas.toDataURL()
    };
  },{
    actors:[...actors],records:[...records],characters:[...characters],
    common:[...common],state:[...state],mapView:[...mapView],
    terrain:[...terrain]
  });
  expect(result.drawn).toBe(true);
  expect(result.size).toEqual([970,834]);
  expect(result.unit).toMatchObject({
    unitId:334,slot:24,art:64,direction:0,x:12,y:16
  });
  writeFileSync(
    'test-results/native-action-334-4-web.png',
    Buffer.from(result.image.split(',')[1]!,'base64')
  );
});

test('replays native unit 146 action 4 onto its captured pre-surface',async({page})=>{
  test.setTimeout(120_000);
  const capture='analysis/live-startup-20261103-175314';
  const prefix=`${capture}/action-146-0-frame-001`;
  const preSurface=readFileSync(`${prefix}-pre-snapshot-working-surface.bin`);
  const postSurface=readFileSync(`${prefix}-post-snapshot-working-surface.bin`);
  const palette=readFileSync(`${prefix}-post-snapshot-display-palette.bin`);
  const actors=readFileSync(`${prefix}-pre-snapshot-actors.bin`);
  const records=readFileSync(`${prefix}-pre-snapshot-actor-records.bin`);
  const characters=readFileSync(`${prefix}-pre-snapshot-characters.bin`);
  const sourceBuffer=readFileSync(
    `${capture}/native-unit-action-blit-146-4-0090.bin`
  );
  const terrain=readFileSync(`${prefix}-pre-snapshot-terrain.bin`);
  const scenePalette=readFileSync(`${prefix}-pre-snapshot-scene-palette.bin`);
  const displayPalette=readFileSync(
    `${prefix}-pre-snapshot-display-palette.bin`
  );
  const displayRgb=new Uint8Array(768);
  for(let index=0;index<256;index++){
    displayRgb[index*3]=displayPalette[index*4+2]!;
    displayRgb[index*3+1]=displayPalette[index*4+1]!;
    displayRgb[index*3+2]=displayPalette[index*4]!;
  }
  const surfaceWidth=1552;
  const x=432,y=440,width=48,height=48;
  const pre=new Uint8ClampedArray(width*height*4);
  const expected=new Uint8ClampedArray(width*height*4);
  let changedPixels=0;
  for(let row=0;row<height;row++){
    for(let column=0;column<width;column++){
      const surfaceOffset=(y+row)*surfaceWidth+x+column;
      const output=(row*width+column)*4;
      for(const [source,target] of [[preSurface,pre],
        [postSurface,expected]] as const){
        const index=source[surfaceOffset]!;
        target[output]=palette[index*4+2]!;
        target[output+1]=palette[index*4+1]!;
        target[output+2]=palette[index*4]!;
        target[output+3]=255;
      }
      if(
        pre[output]!==expected[output]
        ||pre[output+1]!==expected[output+1]
        ||pre[output+2]!==expected[output+2]
      )changedPixels++;
    }
  }
  expect(changedPixels).toBeGreaterThan(0);

  await page.goto('/?scenario=0&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:60_000}).toBe(true);
  const result=await page.evaluate(async({actors,records,characters,
    scenePalette,displayPalette,pre,mask,terrain,x,y,width,height,expected})=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const memory=port.state.memory;
    const actorBytes=Uint8Array.from(actors);
    const recordBytes=Uint8Array.from(records);
    const characterBytes=Uint8Array.from(characters);
    memory.bytes.set(characterBytes,0x004a1b68-memory.base);
    memory.bytes.set(recordBytes,0x004b2c50-memory.base);
    const slot=35,actorOffset=slot*26,recordOffset=slot*0x24;
    const unitId=actorBytes[actorOffset]!|(actorBytes[actorOffset+1]!<<8);
    const unit=port.state.units.find((candidate:any)=>candidate.slot===slot);
    if(!unit||unitId!==146)throw new Error('Native unit 146 slot is missing');
    const characterOffset=unitId*72;
    unit.unitId=unitId;
    unit.hp=actorBytes[actorOffset+2]!|(actorBytes[actorOffset+3]!<<8);
    unit.mp=actorBytes[actorOffset+4]!|(actorBytes[actorOffset+5]!<<8);
    unit.x=actorBytes[actorOffset+8]!;unit.y=actorBytes[actorOffset+9]!;
    unit.maxHp=new DataView(characterBytes.buffer,
      characterBytes.byteOffset+characterOffset+0x1c,4).getUint32(0,true);
    unit.maxMp=characterBytes[characterOffset+0x20]??0;
    unit.classId=characterBytes[characterOffset+0x2b]??unit.classId;
    unit.direction=recordBytes[recordOffset+0x0f]!;
    unit.actorFlags=recordBytes[recordOffset+0x0d]!;
    unit.statusFlags=recordBytes[recordOffset+0x1e]!;
    unit.art=port.session.nativeUnitArtForActor({
      bytes:recordBytes.subarray(recordOffset,recordOffset+0x24)
    });
    unit.side='player';unit.hidden=false;
    for(let index=0;index<terrain.length;index++){
      port.state.terrain[index]=terrain[index]!;
    }
    await renderer.prepareNativeUnitActionArt(unit,4);
    const primed=renderer.drawNativeUnitActionFrame(
      unit,4,0x4000,x,y,width,height,90
    );
    renderer.installNativeScenePalette(
      Uint8Array.from(scenePalette),Uint8Array.from(displayPalette)
    );
    const context=renderer.canvas.getContext('2d')!;
    context.putImageData(new ImageData(Uint8ClampedArray.from(pre),width,height),x,y);
    const drawn=renderer.drawNativeUnitActionFrame(
      unit,4,0x4000,x,y,width,height,90
    );
    const actual=context.getImageData(x,y,width,height).data;
    const native=Uint8ClampedArray.from(expected);
    let differingPixels=0;
    let opaquePixels=0;
    for(let offset=0;offset<actual.length;offset+=4){
      if(mask[offset/4]===0)continue;
      opaquePixels++;
      if(
        actual[offset]!==native[offset]
        ||actual[offset+1]!==native[offset+1]
        ||actual[offset+2]!==native[offset+2]
      )differingPixels++;
    }
    renderer.draw();
    return{primed,drawn,differingPixels,unit:{unitId:unit.unitId,slot:unit.slot,
      art:unit.art,direction:unit.direction},
      opaquePixels};
  },{
    actors:[...actors],records:[...records],characters:[...characters],
    scenePalette:[...scenePalette],displayPalette:[...displayRgb],
    pre:[...pre],mask:[...sourceBuffer],terrain:[...terrain],
    x,y,width,height,expected:[...expected]
  });
  expect(result).toEqual({
    primed:true,drawn:true,differingPixels:0,opaquePixels:572,
    unit:{unitId:146,slot:35,art:expect.any(Number),direction:expect.any(Number)}
  });
});

test('replays the mirrored first pass of native unit 484 action 8',async({page})=>{
  test.setTimeout(120_000);
  const capture='analysis/live-startup-20261103-175314';
  const prefix=`${capture}/action-484-8-frame-001`;
  const sourceBuffer=readFileSync(
    `${capture}/native-unit-action-blit-484-8-0070.bin`
  );
  const preSurface=readFileSync(`${prefix}-pre-snapshot-working-surface.bin`);
  const postSurface=readFileSync(`${prefix}-post-snapshot-working-surface.bin`);
  const displayPalette=readFileSync(
    `${prefix}-pre-snapshot-display-palette.bin`
  );
  const actors=readFileSync(`${prefix}-pre-snapshot-actors.bin`);
  const records=readFileSync(`${prefix}-pre-snapshot-actor-records.bin`);
  const characters=readFileSync(`${prefix}-pre-snapshot-characters.bin`);
  const scenePalette=readFileSync(`${prefix}-pre-snapshot-scene-palette.bin`);
  const terrain=readFileSync(`${prefix}-pre-snapshot-terrain.bin`);
  const displayRgb=new Uint8Array(768);
  for(let index=0;index<256;index++){
    displayRgb[index*3]=displayPalette[index*4+2]!;
    displayRgb[index*3+1]=displayPalette[index*4+1]!;
    displayRgb[index*3+2]=displayPalette[index*4]!;
  }
  const surfaceWidth=1552,x=576,y=440,width=48,height=48;
  const pre=new Uint8ClampedArray(width*height*4);
  const expected=new Uint8ClampedArray(width*height*4);
  for(let row=0;row<height;row++)for(let column=0;column<width;column++){
    const sourceOffset=(y+row)*surfaceWidth+x+column;
    const output=(row*width+column)*4;
    for(const [source,target] of [[preSurface,pre],
      [postSurface,expected]] as const){
      const index=source[sourceOffset]!;
      target[output]=displayPalette[index*4+2]!;
      target[output+1]=displayPalette[index*4+1]!;
      target[output+2]=displayPalette[index*4]!;
      target[output+3]=255;
    }
  }

  await page.goto('/?scenario=0&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:60_000}).toBe(true);
  const result=await page.evaluate(async({actors,records,characters,
    scenePalette,displayPalette,pre,mask,terrain,x,y,width,height,expected})=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const memory=port.state.memory;
    const actorBytes=Uint8Array.from(actors);
    const recordBytes=Uint8Array.from(records);
    const characterBytes=Uint8Array.from(characters);
    memory.bytes.set(characterBytes,0x004a1b68-memory.base);
    memory.bytes.set(recordBytes,0x004b2c50-memory.base);
    const slot=47,actorOffset=slot*26,recordOffset=slot*0x24;
    const unitId=actorBytes[actorOffset]!|(actorBytes[actorOffset+1]!<<8);
    const unit=port.state.units.find((candidate:any)=>candidate.slot===slot);
    if(!unit||unitId!==484)throw new Error('Native unit 484 slot is missing');
    const characterOffset=unitId*72;
    unit.unitId=unitId;
    unit.hp=actorBytes[actorOffset+2]!|(actorBytes[actorOffset+3]!<<8);
    unit.mp=actorBytes[actorOffset+4]!|(actorBytes[actorOffset+5]!<<8);
    unit.x=actorBytes[actorOffset+8]!;unit.y=actorBytes[actorOffset+9]!;
    unit.maxHp=new DataView(characterBytes.buffer,
      characterBytes.byteOffset+characterOffset+0x1c,4).getUint32(0,true);
    unit.maxMp=characterBytes[characterOffset+0x20]??0;
    unit.classId=characterBytes[characterOffset+0x2b]??unit.classId;
    unit.direction=recordBytes[recordOffset+0x0f]!;
    unit.actorFlags=recordBytes[recordOffset+0x0d]!;
    unit.statusFlags=recordBytes[recordOffset+0x1e]!;
    unit.art=port.session.nativeUnitArtForActor({
      bytes:recordBytes.subarray(recordOffset,recordOffset+0x24)
    });
    unit.side=recordBytes[recordOffset+4]!<0x23?'player':'enemy';
    unit.hidden=false;
    for(let index=0;index<terrain.length;index++){
      port.state.terrain[index]=terrain[index]!;
    }
    await renderer.prepareNativeUnitActionArt(unit,8);
    const primed=renderer.drawNativeUnitActionFrame(
      unit,8,0,x,y,width,height,0
    );
    renderer.installNativeScenePalette(
      Uint8Array.from(scenePalette),Uint8Array.from(displayPalette)
    );
    const context=renderer.canvas.getContext('2d')!;
    context.putImageData(new ImageData(Uint8ClampedArray.from(pre),width,height),x,y);
    const drawn=renderer.drawNativeUnitActionFrame(
      unit,8,0,x,y,width,height,0
    );
    const actual=context.getImageData(x,y,width,height).data;
    const native=Uint8ClampedArray.from(expected);
    let differingPixels=0,opaquePixels=0;
    for(let offset=0;offset<actual.length;offset+=4){
      if(mask[offset/4]===0)continue;
      opaquePixels++;
      if(actual[offset]!==native[offset]
        ||actual[offset+1]!==native[offset+1]
        ||actual[offset+2]!==native[offset+2])differingPixels++;
    }
    renderer.draw();
    return{primed,drawn,differingPixels,opaquePixels,
      unit:{unitId:unit.unitId,slot:unit.slot,art:unit.art,
        direction:unit.direction,callIndex:0}};
  },{
    actors:[...actors],records:[...records],characters:[...characters],
    scenePalette:[...scenePalette],displayPalette:[...displayRgb],
    pre:[...pre],mask:[...sourceBuffer],terrain:[...terrain],
    x,y,width,height,expected:[...expected]
  });
  expect(result.drawn).toBe(true);
  expect(result.primed).toBe(true);
  expect(result.differingPixels).toBe(0);
  expect(result.opaquePixels).toBeGreaterThan(0);
  expect(result.unit).toMatchObject({unitId:484,slot:47,callIndex:0});
});

test('replays native unit 146 action 5 attack bank pixels',async({page})=>{
  test.setTimeout(120_000);
  const capture='analysis/live-startup-20261103-175314';
  const prefix=`${capture}/action-146-5-frame-001`;
  const sourceBuffer=readFileSync(
    `${capture}/native-unit-action-blit-146-5-0086.bin`
  );
  const preSurface=readFileSync(`${prefix}-pre-snapshot-working-surface.bin`);
  const postSurface=readFileSync(`${prefix}-post-snapshot-working-surface.bin`);
  const displayPalette=readFileSync(`${prefix}-pre-snapshot-display-palette.bin`);
  const actors=readFileSync(`${prefix}-pre-snapshot-actors.bin`);
  const records=readFileSync(`${prefix}-pre-snapshot-actor-records.bin`);
  const characters=readFileSync(`${prefix}-pre-snapshot-characters.bin`);
  const scenePalette=readFileSync(`${prefix}-pre-snapshot-scene-palette.bin`);
  const terrain=readFileSync(`${prefix}-pre-snapshot-terrain.bin`);
  const displayRgb=new Uint8Array(768);
  for(let index=0;index<256;index++){
    displayRgb[index*3]=displayPalette[index*4+2]!;
    displayRgb[index*3+1]=displayPalette[index*4+1]!;
    displayRgb[index*3+2]=displayPalette[index*4]!;
  }
  const surfaceWidth=1552,x=424,y=432,width=64,height=64;
  const pre=new Uint8ClampedArray(width*height*4);
  const expected=new Uint8ClampedArray(width*height*4);
  for(let row=0;row<height;row++)for(let column=0;column<width;column++){
    const sourceOffset=(y+row)*surfaceWidth+x+column;
    const output=(row*width+column)*4;
    for(const [source,target] of [[preSurface,pre],
      [postSurface,expected]] as const){
      const index=source[sourceOffset]!;
      target[output]=displayPalette[index*4+2]!;
      target[output+1]=displayPalette[index*4+1]!;
      target[output+2]=displayPalette[index*4]!;
      target[output+3]=255;
    }
  }

  await page.goto('/?scenario=0&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:60_000}).toBe(true);
  const result=await page.evaluate(async({actors,records,characters,
    scenePalette,displayPalette,pre,mask,terrain,x,y,width,height,expected})=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const memory=port.state.memory;
    const actorBytes=Uint8Array.from(actors);
    const recordBytes=Uint8Array.from(records);
    const characterBytes=Uint8Array.from(characters);
    memory.bytes.set(characterBytes,0x004a1b68-memory.base);
    memory.bytes.set(recordBytes,0x004b2c50-memory.base);
    const slot=35,actorOffset=slot*26,recordOffset=slot*0x24;
    const unitId=actorBytes[actorOffset]!|(actorBytes[actorOffset+1]!<<8);
    const unit=port.state.units.find((candidate:any)=>candidate.slot===slot);
    if(!unit||unitId!==146)throw new Error('Native unit 146 slot is missing');
    const characterOffset=unitId*72;
    unit.unitId=unitId;
    unit.hp=actorBytes[actorOffset+2]!|(actorBytes[actorOffset+3]!<<8);
    unit.mp=actorBytes[actorOffset+4]!|(actorBytes[actorOffset+5]!<<8);
    unit.x=actorBytes[actorOffset+8]!;unit.y=actorBytes[actorOffset+9]!;
    unit.maxHp=new DataView(characterBytes.buffer,
      characterBytes.byteOffset+characterOffset+0x1c,4).getUint32(0,true);
    unit.maxMp=characterBytes[characterOffset+0x20]??0;
    unit.classId=characterBytes[characterOffset+0x2b]??unit.classId;
    unit.direction=recordBytes[recordOffset+0x0f]!;
    unit.actorFlags=recordBytes[recordOffset+0x0d]!;
    unit.statusFlags=recordBytes[recordOffset+0x1e]!;
    unit.art=port.session.nativeUnitArtForActor({
      bytes:recordBytes.subarray(recordOffset,recordOffset+0x24)
    });
    unit.side='player';unit.hidden=false;
    for(let index=0;index<terrain.length;index++){
      port.state.terrain[index]=terrain[index]!;
    }
    await renderer.prepareNativeUnitActionArt(unit,5);
    const primed=renderer.drawNativeUnitActionFrame(
      unit,5,0,x,y,width,height,0
    );
    renderer.installNativeScenePalette(
      Uint8Array.from(scenePalette),Uint8Array.from(displayPalette)
    );
    const context=renderer.canvas.getContext('2d')!;
    context.putImageData(new ImageData(Uint8ClampedArray.from(pre),width,height),x,y);
    const drawn=renderer.drawNativeUnitActionFrame(
      unit,5,0,x,y,width,height,0
    );
    const actual=context.getImageData(x,y,width,height).data;
    const native=Uint8ClampedArray.from(expected);
    let differingPixels=0,opaquePixels=0;
    for(let offset=0;offset<actual.length;offset+=4){
      if(mask[offset/4]===0)continue;
      opaquePixels++;
      if(actual[offset]!==native[offset]
        ||actual[offset+1]!==native[offset+1]
        ||actual[offset+2]!==native[offset+2])differingPixels++;
    }
    renderer.draw();
    return{primed,drawn,differingPixels,opaquePixels,
      unit:{unitId:unit.unitId,slot:unit.slot,art:unit.art,
        direction:unit.direction,action:5}};
  },{
    actors:[...actors],records:[...records],characters:[...characters],
    scenePalette:[...scenePalette],displayPalette:[...displayRgb],
    pre:[...pre],mask:[...sourceBuffer],terrain:[...terrain],
    x,y,width,height,expected:[...expected]
  });
  expect(result.drawn).toBe(true);
  expect(result.primed).toBe(true);
  expect(result.differingPixels).toBe(0);
  expect(result.opaquePixels).toBe(784);
  expect(result.unit).toMatchObject({unitId:146,slot:35,action:5});
});



test('renders terrain-clipped unit 33 actions from native captures',async({page})=>{
  const manifest=JSON.parse(readFileSync(
    'tests/fixtures/native-terrain-clipped-actions/manifest.json','utf8'
  )) as {fixtures:Array<{
    unitId:number;action:number;unitArt:number;direction:number;
    x:number;y:number;surfaceOffset:number;
    capture:string;crop:{x:number;y:number;width:number;height:number};
    visibleOpaquePixels:number;terrainClipped:boolean;
  }>};
  const fixtures=manifest.fixtures.map(fixture=>({
    ...fixture,nativeBase64:readFileSync(fixture.capture).toString('base64')
  }));
  await page.goto('/?newGame=1&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:60_000}).toBe(true);
  const result=await page.evaluate(async({fixtures})=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units.find((row:any)=>row.unitId===33);
    if(!unit)throw new Error('Native unit 33 is missing');
    const context=renderer.canvas.getContext('2d')!;
    const rows=[];
    for(const fixture of fixtures){
      unit.art=fixture.unitArt;unit.direction=fixture.direction;
      unit.x=fixture.x;unit.y=fixture.y;unit.hidden=false;unit.hp=1;
      const actor=0x004b2c50+unit.slot*0x24;
      port.state.memory.writeU8(actor+6,fixture.x);
      port.state.memory.writeU8(actor+7,fixture.y);
      port.state.memory.writeU8(actor+0x0c,2);
      port.state.memory.writeU8(actor+0x0f,fixture.direction);
      await renderer.prepareNativeUnitActionArt(unit,fixture.action);
      context.save();
      context.setTransform(1,0,0,1,0,0);
      context.clearRect(0,0,fixture.crop.width,fixture.crop.height);
      const drawn=renderer.drawNativeUnitActionFrame(
        unit,fixture.action,fixture.surfaceOffset,
        0,0,fixture.crop.width,fixture.crop.height,0
      );
      const actual=context.getImageData(
        0,0,fixture.crop.width,fixture.crop.height
      ).data;
      context.restore();
      const image=new Image();
      image.src=`data:image/png;base64,${fixture.nativeBase64}`;
      await image.decode();
      const nativeCanvas=document.createElement('canvas');
      nativeCanvas.width=fixture.crop.width;
      nativeCanvas.height=fixture.crop.height;
      const nativeContext=nativeCanvas.getContext('2d')!;
      nativeContext.drawImage(
        image,fixture.crop.x,fixture.crop.y,
        fixture.crop.width,fixture.crop.height,
        0,0,fixture.crop.width,fixture.crop.height
      );
      const native=nativeContext.getImageData(
        0,0,fixture.crop.width,fixture.crop.height
      ).data;
      let opaque=0,differing=0;
      for(let pixel=0;pixel<fixture.crop.width*fixture.crop.height;pixel++){
        const offset=pixel*4;
        if(actual[offset+3]===0)continue;
        opaque++;
        if(
          actual[offset]!==native[offset]
          ||actual[offset+1]!==native[offset+1]
          ||actual[offset+2]!==native[offset+2]
        )differing++;
      }
      rows.push({
        unitId:fixture.unitId,action:fixture.action,drawn,opaque,differing,
        expectedOpaque:fixture.visibleOpaquePixels
      });
    }
    renderer.draw();
    return rows;
  },{fixtures});
  expect(result).toEqual([
    {unitId:33,action:5,drawn:true,opaque:791,differing:0,expectedOpaque:791},
    {unitId:33,action:6,drawn:true,opaque:791,differing:0,expectedOpaque:791}
  ]);
});

test('replays unit 33 whole-field actions in native refresh-blit order',async({page})=>{
  test.setTimeout(180_000);
  await page.setViewportSize({width:1280,height:900});
  const capture='analysis/live-startup-20261103-114504';
  const cases=[
    {action:5,frame:1,surfaceOffset:0,firePhase:2,
      output:'test-results/native-action-33-5-native-order-web.png'},
    {action:6,frame:2,surfaceOffset:0x3000,firePhase:0,
      output:'test-results/native-action-33-6-native-order-web.png'}
  ];
  for(const fixture of cases){
    const prefix=`${capture}/action-33-${fixture.action}-frame-`
      +`${String(fixture.frame).padStart(3,'0')}-pre-snapshot-`;
    const oracle={
      actors:[...readFileSync(`${prefix}actors.bin`)],
      records:[...readFileSync(`${prefix}actor-records.bin`)],
      characters:[...readFileSync(`${prefix}characters.bin`)],
      common:[...readFileSync(`${prefix}common.bin`)],
      state:[...readFileSync(`${prefix}state.bin`)],
      mapView:[...readFileSync(`${prefix}map-view.bin`)],
      terrain:[...readFileSync(`${prefix}terrain.bin`)]
    };
    await page.goto('/?scenario=0&skipStory=1',{waitUntil:'domcontentloaded'});
    await expect.poll(()=>page.evaluate(()=>Boolean(
      (window as any).nativePort?.session?.openingComplete
    )),{timeout:60_000}).toBe(true);
    const image=await page.evaluate(async({oracle,fixture})=>{
      const port=(window as any).nativePort;
      const memory=port.state.memory;
      const actors=Uint8Array.from(oracle.actors);
      const records=Uint8Array.from(oracle.records);
      const characters=Uint8Array.from(oracle.characters);
      const mapView=Uint8Array.from(oracle.mapView);
      memory.bytes.set(characters,0x004a1b68-memory.base);
      memory.bytes.set(records,0x004b2c50-memory.base);
      memory.bytes.set(Uint8Array.from(oracle.common),0x004b0770-memory.base);
      memory.bytes.set(Uint8Array.from(oracle.state),0x004b3d08-memory.base);
      memory.bytes.set(mapView,0x004b4250-memory.base);
      port.state.terrainOverlay.clear();
      for(let index=0;index<oracle.terrain.length;index++){
        const value=oracle.terrain[index]!;
        port.state.terrain[index]=value;
        if(value===26){
          port.state.terrainOverlay.set(index,{original:1,replacement:26});
        }
      }
      for(let slot=0;slot<115;slot++){
        const unit=port.state.units.find((candidate:any)=>candidate.slot===slot);
        if(!unit)continue;
        const actorOffset=slot*26,recordOffset=slot*0x24;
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
        unit.direction=records[recordOffset+0x0f]!;
        unit.actorFlags=records[recordOffset+0x0d]!;
        unit.statusFlags=records[recordOffset+0x1e]!;
        unit.art=port.session.nativeUnitArtForActor({
          bytes:records.subarray(recordOffset,recordOffset+0x24)
        });
        unit.side=records[recordOffset+4]!<0x23?'player':'enemy';
        unit.hidden=records[recordOffset+0x0c]!==2||unit.hp===0;
      }
      const view=new DataView(
        mapView.buffer,mapView.byteOffset,mapView.byteLength
      );
      port.session.clearNativeSelection(false);
      port.renderer.cameraX=Math.trunc(view.getInt32(4,true)/48);
      port.renderer.cameraY=Math.trunc(view.getInt32(8,true)/48);
      port.renderer.syncNativeBattlefieldCameraFields();
      port.renderer.tickNativeEffectSequences=()=>{};
      port.state.memory.writeU8(0x004b3d0d,fixture.firePhase);
      port.renderer.draw();
      const unit=port.state.units.find((candidate:any)=>
        candidate.unitId===33
      );
      if(!unit)throw new Error('Missing native unit 33');
      await port.renderer.prepareNativeUnitActionArt(unit,fixture.action);
      // Resource loading is asynchronous and the native idle controller may
      // advance the shared phase while it runs. Reinstall the captured phase
      // immediately before the target refresh/blit so the action frame and
      // the already-drawn background use the same native phase.
      port.state.memory.writeU8(0x004b3d0d,fixture.firePhase);
      unit.direction=2;
      // Native 0x45778F calls 0x4036F9 before 0x45137C. The cell refresh
      // removes the idle actor before the transparent action frame is drawn.
      port.renderer.refreshNativeBattlefieldCells(12,5,1,1);
      const drawn=port.renderer.drawNativeUnitActionFrame(
        unit,fixture.action,fixture.surfaceOffset,
        568,288,64,64,0
      );
      if(!drawn)throw new Error('Native action frame did not draw');
      return port.renderer.canvas.toDataURL();
    },{oracle,fixture});
    writeFileSync(fixture.output,Buffer.from(image.split(',')[1]!,'base64'));
  }
});

test('preserves the two-pass call ordinals of native action 8',async({page})=>{
  await page.goto('/?scenario=1&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);

  const frames=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.unitId===101)
      ??port.state.units.find((row:any)=>!row.hidden);
    if(!unit)throw new Error('Missing actor for action-8 regression');
    const address=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(address+0x0c,2);
    port.state.memory.writeU8(address+0x06,19);
    port.state.memory.writeU8(address+0x07,6);
    port.state.memory.writeU32(address+0x10,Math.max(1,unit.hp));
    unit.x=19;unit.y=6;unit.hidden=false;unit.hp=Math.max(1,unit.hp);
    const calls:number[][]=[];
    port.renderer.drawNativeUnitActionFrame=(
      actor:any,action:number,surfaceOffset:number,
      x:number,y:number,width:number,height:number,callIndex:number
    )=>{
      calls.push([
        actor.art,action,surfaceOffset,width,height,callIndex
      ]);
      return false;
    };
    await port.session.eexEventHost().actorAction(unit.unitId,8,false,false);
    return calls;
  });

  expect(frames).toHaveLength(16);
  expect(frames.map((frame)=>frame[5])).toEqual(
    Array.from({length:16},(_,index)=>index)
  );
  expect(frames.map((frame)=>frame[2])).toEqual([
    0,0x900,0,0x900,0x1200,0x1b00,0x1200,0x1b00,
    0,0x900,0,0x900,0x1200,0x1b00,0x1200,0x1b00
  ]);
});

test('loads both native banks required by action 11',async({page})=>{
  await page.goto('/?scenario=1&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);

  const frames=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.unitId===101)
      ??port.state.units.find((row:any)=>!row.hidden);
    if(!unit)throw new Error('Missing actor for action-11 regression');
    const address=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(address+0x0c,2);
    port.state.memory.writeU8(address+0x06,19);
    port.state.memory.writeU8(address+0x07,6);
    port.state.memory.writeU32(address+0x10,Math.max(1,unit.hp));
    unit.x=19;unit.y=6;unit.hidden=false;unit.hp=Math.max(1,unit.hp);
    const calls:Array<{offset:number;drawn:boolean}>=[]; 
    const originalActionFrame=port.renderer.drawNativeUnitActionFrame
      .bind(port.renderer);
    port.renderer.drawNativeUnitActionFrame=(
      actor:any,action:number,surfaceOffset:number,
      x:number,y:number,width:number,height:number,callIndex:number
    )=>{
      const drawn=originalActionFrame(
        actor,action,surfaceOffset,x,y,width,height,callIndex
      );
      calls.push({offset:surfaceOffset,drawn});
      return drawn;
    };
    await port.session.eexEventHost().actorAction(unit.unitId,11,false,false);
    return calls;
  });

  expect(frames.map((frame)=>frame.offset)).toEqual([
    0,0x1000,0x2000,0x3000,0,0x1000,0x2000,0x3000,0,0x4000
  ]);
  expect(frames.every((frame)=>frame.drawn)).toBe(true);
});

test('matches native action 3-12 source draws and dimensions',async({page})=>{
  test.setTimeout(180_000);
  await page.goto('/?scenario=1&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);

  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const unit=port.state.units.find((row:any)=>row.unitId===101)
      ??port.state.units.find((row:any)=>!row.hidden);
    if(!unit)throw new Error('Missing actor for native action matrix');
    const address=0x004b2c50+unit.slot*0x24;
    port.state.memory.writeU8(address+0x0c,2);
    port.state.memory.writeU8(address+0x06,19);
    port.state.memory.writeU8(address+0x07,6);
    port.state.memory.writeU32(address+0x10,Math.max(1,unit.hp));
    unit.x=19;unit.y=6;unit.hidden=false;unit.hp=Math.max(1,unit.hp);
    const original=port.renderer.drawNativeUnitActionFrame.bind(
      port.renderer
    );
    const actions=[3,4,5,6,7,9,10,12];
    const matrix:Record<number,Array<{
      art:number;offset:number;width:number;height:number;
      callIndex:number;drawn:boolean;
    }>>={};
    for(const action of actions){
      const frames:Array<{
        art:number;offset:number;width:number;height:number;
        callIndex:number;drawn:boolean;
      }>=[];
      port.renderer.drawNativeUnitActionFrame=(
        actor:any,actionType:number,surfaceOffset:number,
        x:number,y:number,width:number,height:number,callIndex:number
      )=>{
        const drawn=original(
          actor,actionType,surfaceOffset,x,y,width,height,callIndex
        );
        frames.push({
          art:actor.art,offset:surfaceOffset>>>0,width,height,callIndex,drawn
        });
        return drawn;
      };
      await port.session.eexEventHost().actorAction(
        unit.unitId,action,false,false
      );
      matrix[action]=frames;
    }
    return matrix;
  });

  const nativeOffsets:Record<number,number[]>={3:[0x4000],4:[0x4000],5:[0],
    6:[0,0x1000,0x2000,0x3000],
    7:[0,0x1000,0x2000,0x3000,0,0x1000,0x2000,0x3000],
    9:[0x4000,0x4900,0x4000,0x4900,0x4000,0x4900],
    10:[0x4000],12:[0,0x1000,0x2000,0x3000,0]};
  for(const [action,offsets] of Object.entries(nativeOffsets)){
    const frames=result[Number(action)]!;
    const dimension=Number(action)>=5&&Number(action)<=7?64:48;
    expect(frames.map(frame=>frame.offset)).toEqual(offsets);
    expect(frames.every(frame=>frame.art===135)).toBe(true);
    expect(frames.map(frame=>frame.width)).toEqual(
      offsets.map(()=>dimension)
    );
    expect(frames.map(frame=>frame.height)).toEqual(
      offsets.map(()=>dimension)
    );
    expect(frames.map(frame=>frame.callIndex)).toEqual(
      offsets.map((_,index)=>index)
    );
    expect(frames.every(frame=>frame.drawn)).toBe(true);
  }
});
