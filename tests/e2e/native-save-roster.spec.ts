import {expect,test} from '@playwright/test';
import {createReadStream,existsSync,readFileSync,writeFileSync} from 'node:fs';
import {createInterface} from 'node:readline';
import slot0EndTurn from '../fixtures/native-slot0-end-turn';
import slot0BattleObjects from '../fixtures/native-slot0-battle-objects';
import nativeSlot8ThirdSeedEndTurn from '../fixtures/native-slot8-third-seed';
import nativeSlot8FifthSeedEndTurn from '../fixtures/native-slot8-fifth-seed';
import nativeSlot8TwoTurn from '../fixtures/native-slot8-two-turn';

async function readNativeFollowupEventRows(path:string){
  const events:Array<Record<string,any>>=[];
  const lines=createInterface({
    input:createReadStream(path),crlfDelay:Infinity
  });
  for await(const line of lines){
    if(!line.includes('post-player-followup-command')
      &&!line.includes('confirm-post-load-command')
      &&!line.includes('defer-post-player-followup-confirmation')){
      continue;
    }
    const row=JSON.parse(line);
    events.push(row.payload??row);
  }
  return events;
}

const nativeS45ReadyCapture=process.env.NATIVE_S45_READY_CAPTURE
  ??'analysis/live-startup-20261105-093827';
const nativeS45TurnCapture=process.env.NATIVE_S45_TURN_CAPTURE
  ??'analysis/live-startup-20261106-110600';
const nativeS45TurnSeed=Number(process.env.NATIVE_S45_TURN_SEED??987654321);
const nativeS45FollowupCaptureValue=
  process.env.NATIVE_S45_FOLLOWUP_CAPTURE;
const nativeS45FollowupCapture=nativeS45FollowupCaptureValue==='none'
  ?undefined:nativeS45FollowupCaptureValue
    ??'analysis/live-startup-20261107-023939';
const nativeS45TurnPrefix=process.env.NATIVE_S45_TURN_PREFIX
  ??'post-player-command-109-';
const nativeS45FollowupCount=Math.max(
  1,Number(process.env.NATIVE_S45_FOLLOWUP_COUNT??1)
);
const nativeS45FollowupStart=Math.max(
  1,Number(process.env.NATIVE_S45_FOLLOWUP_START_INDEX??1)
);
const nativeS45FollowupEnd=Math.max(
  nativeS45FollowupStart,
  Number(process.env.NATIVE_S45_FOLLOWUP_END_INDEX??nativeS45FollowupCount)
);
const nativeS45AllowPresentationResidue=
  process.env.NATIVE_S45_ALLOW_PRESENTATION_RESIDUE==='1';
const nativeS45SkipPresentation=
  process.env.NATIVE_S45_SKIP_PRESENTATION==='1';
const nativeS45LegacyClientInset=Number(
  process.env.NATIVE_S45_LEGACY_CLIENT_INSET??0
);

function normalizeS45LegacyClientRegion(
  bytes:Buffer,name:string,inset:number
):Buffer{
  if(!inset||(name!=='mapView'&&name!=='battleGlobals'))return bytes;
  const copy=Buffer.from(bytes);
  const base=name==='mapView'?0:0x004b4250-0x004b3d08;
  for(const offset of [0x14,0x18,0x1c,0x20]){
    const position=base+offset;
    if(position+4<=copy.length){
      copy.writeUInt32LE((copy.readUInt32LE(position)+inset)>>>0,position);
    }
  }
  return copy;
}

const terrainIndex=JSON.parse(readFileSync(
  'data/scenarios/native-terrain-index.json','utf8'
).replace(/^\uFEFF/,'')) as Record<string,{
  width:number;height:number;terrain:{value:number[]};
}>;
const nativeSlot2Queue=JSON.parse(readFileSync(
  'data/scenarios/native-campaign-queue-slot2.json','utf8'
)) as {base:string;table:string;cursorBytes:number[];rows:number[][]};
const nativeSlot3Queue=JSON.parse(readFileSync(
  'data/scenarios/native-campaign-queue-slot3.json','utf8'
)) as {base:string;table:string;rows:number[][]};
const nativeSlot6Queue=JSON.parse(readFileSync(
  'data/scenarios/native-campaign-queue-slot6.json','utf8'
)) as {base:string;table:string;rows:number[][]};
/** analysis/live-startup-20261026-125709: 51 identical native samples. */
const slot8EndTurn={
  sampleCount:51,uniqueActorFingerprints:1,
  active:[
    {slot:0,unitId:0,x:8,y:8,hp:252,mp:60,flags:0},
    {slot:3,unitId:23,x:8,y:4,hp:163,mp:90,flags:0},
    {slot:4,unitId:15,x:8,y:5,hp:274,mp:52,flags:0},
    {slot:6,unitId:20,x:8,y:7,hp:208,mp:97,flags:0},
    {slot:8,unitId:17,x:9,y:9,hp:165,mp:61,flags:0},
    {slot:10,unitId:6,x:7,y:9,hp:230,mp:42,flags:0},
    {slot:12,unitId:25,x:9,y:8,hp:141,mp:89,flags:0},
    {slot:35,unitId:139,x:7,y:22,hp:218,mp:94,flags:0},
    {slot:36,unitId:58,x:8,y:21,hp:272,mp:32,flags:0},
    {slot:37,unitId:9,x:6,y:21,hp:327,mp:38,flags:0},
    {slot:39,unitId:462,x:8,y:20,hp:236,mp:26,flags:0},
    {slot:40,unitId:463,x:7,y:20,hp:236,mp:26,flags:0},
    {slot:41,unitId:464,x:6,y:20,hp:236,mp:26,flags:0},
    {slot:42,unitId:465,x:9,y:20,hp:236,mp:26,flags:0},
    {slot:43,unitId:342,x:9,y:21,hp:143,mp:92,flags:0},
    {slot:44,unitId:390,x:2,y:19,hp:174,mp:26,flags:0},
    {slot:45,unitId:391,x:3,y:19,hp:174,mp:26,flags:0},
    {slot:46,unitId:392,x:12,y:19,hp:174,mp:26,flags:0},
    {slot:47,unitId:393,x:13,y:19,hp:174,mp:26,flags:0},
    {slot:48,unitId:234,x:2,y:20,hp:174,mp:31,flags:0},
    {slot:49,unitId:235,x:3,y:20,hp:174,mp:31,flags:0},
    {slot:50,unitId:236,x:12,y:20,hp:174,mp:31,flags:0},
    {slot:51,unitId:237,x:13,y:20,hp:174,mp:31,flags:0},
    {slot:52,unitId:57,x:7,y:21,hp:272,mp:32,flags:0},
    {slot:53,unitId:298,x:8,y:22,hp:174,mp:31,flags:0},
    {slot:54,unitId:299,x:7,y:23,hp:174,mp:31,flags:0},
    {slot:55,unitId:210,x:5,y:22,hp:236,mp:31,flags:0},
    {slot:56,unitId:211,x:5,y:23,hp:236,mp:31,flags:0},
    {slot:57,unitId:212,x:7,y:25,hp:236,mp:31,flags:0},
    {slot:58,unitId:213,x:8,y:25,hp:236,mp:31,flags:0},
    {slot:59,unitId:214,x:10,y:22,hp:236,mp:31,flags:8},
    {slot:60,unitId:215,x:10,y:23,hp:236,mp:31,flags:8}
  ]
};

/** analysis/live-startup-20261026-151657: fixed seed 68341296. */
const slot1EndTurn={
  sampleCount:34,uniqueActorFingerprints:8,
  active:[
    {slot:0,unitId:0,x:16,y:7,hp:317,mp:65,flags:0},
    {slot:1,unitId:1,x:20,y:3,hp:331,mp:55,flags:0},
    {slot:2,unitId:4,x:18,y:3,hp:267,mp:41,flags:8},
    {slot:3,unitId:5,x:21,y:3,hp:125,mp:19,flags:0},
    {slot:4,unitId:12,x:17,y:3,hp:134,mp:17,flags:8},
    {slot:5,unitId:8,x:19,y:2,hp:206,mp:42,flags:0},
    {slot:6,unitId:2,x:20,y:2,hp:323,mp:62,flags:0},
    {slot:7,unitId:16,x:18,y:2,hp:270,mp:65,flags:0},
    {slot:8,unitId:11,x:21,y:2,hp:366,mp:59,flags:0},
    {slot:9,unitId:18,x:17,y:2,hp:259,mp:84,flags:0},
    {slot:10,unitId:24,x:19,y:1,hp:208,mp:174,flags:0},
    {slot:11,unitId:20,x:20,y:1,hp:260,mp:123,flags:0},
    {slot:12,unitId:22,x:18,y:1,hp:200,mp:146,flags:0},
    {slot:13,unitId:19,x:21,y:1,hp:290,mp:144,flags:0},
    {slot:14,unitId:17,x:17,y:1,hp:198,mp:72,flags:0},
    {slot:35,unitId:67,x:20,y:25,hp:320,mp:45,flags:0},
    {slot:36,unitId:35,x:20,y:24,hp:197,mp:222,flags:0},
    {slot:37,unitId:69,x:19,y:22,hp:246,mp:118,flags:0},
    {slot:38,unitId:50,x:20,y:22,hp:197,mp:118,flags:0},
    {slot:39,unitId:55,x:17,y:24,hp:238,mp:114,flags:8},
    {slot:40,unitId:56,x:22,y:25,hp:191,mp:124,flags:0},
    {slot:41,unitId:210,x:19,y:21,hp:308,mp:43,flags:0},
    {slot:42,unitId:211,x:20,y:21,hp:308,mp:43,flags:0},
    {slot:43,unitId:212,x:16,y:24,hp:308,mp:43,flags:0},
    {slot:44,unitId:213,x:16,y:25,hp:308,mp:43,flags:0},
    {slot:45,unitId:214,x:23,y:24,hp:308,mp:43,flags:8},
    {slot:46,unitId:215,x:23,y:25,hp:308,mp:43,flags:8},
    {slot:47,unitId:234,x:18,y:22,hp:222,mp:43,flags:0},
    {slot:48,unitId:235,x:21,y:22,hp:222,mp:43,flags:0},
    {slot:49,unitId:236,x:17,y:23,hp:222,mp:43,flags:0},
    {slot:50,unitId:237,x:17,y:26,hp:222,mp:43,flags:0},
    {slot:51,unitId:238,x:22,y:23,hp:222,mp:43,flags:8},
    {slot:52,unitId:239,x:22,y:26,hp:222,mp:43,flags:8},
    {slot:53,unitId:342,x:17,y:25,hp:179,mp:116,flags:0},
    {slot:54,unitId:334,x:22,y:24,hp:222,mp:106,flags:8},
    {slot:55,unitId:298,x:19,y:24,hp:222,mp:43,flags:0},
    {slot:56,unitId:299,x:19,y:25,hp:222,mp:43,flags:0},
    {slot:57,unitId:68,x:10,y:24,hp:238,mp:57,flags:8},
    {slot:58,unitId:216,x:10,y:25,hp:308,mp:43,flags:0},
    {slot:59,unitId:70,x:29,y:24,hp:332,mp:47,flags:0},
    {slot:60,unitId:217,x:29,y:25,hp:308,mp:43,flags:8},
    {slot:61,unitId:218,x:19,y:15,hp:308,mp:43,flags:0},
    {slot:62,unitId:219,x:20,y:15,hp:308,mp:43,flags:0},
    {slot:63,unitId:220,x:14,y:8,hp:308,mp:43,flags:0},
    {slot:64,unitId:221,x:15,y:8,hp:245,mp:43,flags:8},
    {slot:65,unitId:222,x:24,y:8,hp:308,mp:43,flags:0},
    {slot:66,unitId:223,x:25,y:8,hp:308,mp:43,flags:0},
    {slot:67,unitId:310,x:6,y:19,hp:222,mp:53,flags:0},
    {slot:68,unitId:311,x:7,y:19,hp:222,mp:53,flags:0},
    {slot:69,unitId:312,x:32,y:19,hp:222,mp:53,flags:0},
    {slot:70,unitId:313,x:33,y:19,hp:222,mp:53,flags:0}
  ]
};

/** Final +0x0B actor bytes from the same fixed-seed native sample. */
const slot1ActionOrder:Array<[number,number]>=[
  [0,5],[1,6],[2,7],[3,8],[4,10],[5,3],[6,9],[7,11],[8,12],[9,4],
  [10,13],[11,0],[12,1],[13,2],[14,14],
  [35,0],[36,1],[37,3],[38,4],[39,5],[40,14],[41,15],[42,16],
  [43,17],[44,18],[45,19],[46,20],[47,7],[48,8],[49,9],[50,10],
  [51,11],[52,12],[53,21],[54,6],[55,2],[56,13],[57,22],[58,23],
  [59,24],[60,25],[61,26],[62,27],[63,28],[64,29],[65,30],[66,31],
  [67,32],[68,33],[69,34],[70,35]
];

const nativeMap=(mapId:number)=>terrainIndex[String(mapId)]!;

/** Historical native 4x2 row geometry captured at client origin (432,392). */
test('default unit-information row paints the full 4x2 native geometry',async({page})=>{
  test.setTimeout(180_000);
  const capture='analysis/live-startup-20261103-025940';
  const nativeRow=readFileSync(
    `${capture}/unit-information-row-frame-00.bin`
  );
  const nativePreRow=readFileSync(
    `${capture}/unit-information-row-pre.bin`
  );
  const palette=readFileSync(
    `${capture}/native-darkening-palette.bin`
  );
  const displayPalette=readFileSync(`${capture}/target-panel-runtime-palette.bin`);
  const actors=readFileSync(`${capture}/snapshot-actors.bin`);
  const actorRecords=readFileSync(`${capture}/snapshot-actor-records.bin`);
  const characters=readFileSync(`${capture}/snapshot-characters.bin`);
  const mapView=readFileSync(`${capture}/snapshot-map-view.bin`);
  const state=readFileSync(`${capture}/snapshot-state.bin`);
  const terrain=readFileSync(`${capture}/snapshot-terrain.bin`);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?arena=1&skipStory=1&debug=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:120_000}).toBe(true);
  const loaded=await page.evaluate(async()=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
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
  await expect.poll(()=>page.evaluate(()=>{
    const image=(window as any).nativePort.renderer.map;
    const renderer=(window as any).nativePort.renderer;
    return Boolean(
      image?.complete&&image.naturalWidth>0
      &&renderer.scenePalette&&renderer.nativeScenePalette
    );
  }),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async({
    palette:paletteBytes,displayPalette:displayPaletteBytes,
    actors:actorBytes,actorRecords:recordBytes,
    characters:characterBytes,mapView:mapViewBytes,state:stateBytes,
    terrain:terrainBytes,nativePreRow
  })=>{
    await new Promise(requestAnimationFrame);
    const port=(window as any).nativePort;
    const memory=port.state.memory;
    let terrainDifferences=0;
    for(let index=0;index<terrainBytes.length;index++){
      if(port.state.terrain[index]!==terrainBytes[index])terrainDifferences++;
    }
    memory.bytes.set(Uint8Array.from(characterBytes),0x004a1b68-memory.base);
    memory.bytes.set(Uint8Array.from(recordBytes),0x004b2c50-memory.base);
    memory.bytes.set(Uint8Array.from(mapViewBytes),0x004b4250-memory.base);
    // The separate 031944 row probe records row-enter phase 7. 0x43E572
    // reduces that to parity 1 when choosing the idle frame; the snapshot
    // byte in this frame capture predates the panel invocation.
    memory.writeU8(0x004b3d0d,1);
    const actors=Uint8Array.from(actorBytes);
    const characters=Uint8Array.from(characterBytes);
    for(let slot=0;slot<115;slot++){
      const offset=slot*26;
      const unit=port.state.units.find((candidate:any)=>candidate.slot===slot);
      if(!unit)continue;
      const unitId=actors[offset]!|(actors[offset+1]!<<8);
      const character=unitId*72;
      unit.unitId=unitId;
      unit.hp=actors[offset+2]!|(actors[offset+3]!<<8);
      unit.mp=actors[offset+4]!|(actors[offset+5]!<<8);
      unit.x=actors[offset+8]!;unit.y=actors[offset+9]!;
      unit.maxHp=new DataView(
        characters.buffer,characters.byteOffset+character+0x1c,4
      ).getUint32(0,true);
      unit.maxMp=characters[character+0x20]??0;
      unit.classId=characters[character+0x2b]??unit.classId;
      unit.direction=memory.readU8(0x004b2c50+slot*0x24+0x0f);
      unit.actorFlags=memory.readU8(0x004b2c50+slot*0x24+0x0d);
      unit.statusFlags=memory.readU8(0x004b2c50+slot*0x24+0x1e);
      const recordOffset=0x004b2c50+slot*0x24-memory.base;
      unit.art=port.session.nativeUnitArtForActor({
        bytes:memory.bytes.subarray(recordOffset,recordOffset+0x24)
      });
      unit.side=slot<35?'player':'enemy';
      unit.hidden=memory.readU8(0x004b2c50+slot*0x24+0x0c)!==2||unit.hp===0;
    }
    port.session.ensureNativeCharacterNameCache(0);
    const display=new Array(768).fill(0);
    for(let index=0;index<256;index++){
      display[index*3]=displayPaletteBytes[index*4+2]>>>4;
      display[index*3+1]=displayPaletteBytes[index*4+1]>>>4;
      display[index*3+2]=displayPaletteBytes[index*4]>>>4;
    }
    port.renderer.installNativeScenePalette([...paletteBytes],display);
    const actorUnit=port.state.units.find(
      (candidate:any)=>candidate.slot===0&&!candidate.hidden
    );
    if(!actorUnit)throw new Error('Native slot-0 actor is missing');
    const offset=0x004b2c50-memory.base;
    port.session.clearNativeSelection(false);
    port.renderer.syncNativeViewCamera();
    port.renderer.refresh();
    await new Promise(resolve=>setTimeout(resolve,100));
    // Resource gates above may advance the animation clock. Restore the native
    // phase immediately before the panel transaction so the row source cells
    // are compared on the same frame as the captured native surface.
    memory.writeU8(0x004b3d0d,1);
    port.renderer.refresh();
    port.renderer.draw();
    port.renderer.paintDefaultNativeBattleUnitInformation({
      bytes:memory.bytes.subarray(offset,offset+0x24)
    },Uint8Array.from(nativePreRow));
    const overlay=port.renderer.nativeBattleUnitInformationOverlay;
    if(!overlay)throw new Error('Native unit-information overlay is missing');
    port.renderer.draw();
    await new Promise(requestAnimationFrame);
    return {
      overlayX:overlay.x,overlayY:overlay.y,
      width:overlay.image.width,height:overlay.image.height,
      paintedPixels:overlay.paintedPixels,terrainDifferences,
      overlayIndices:[...overlay.indices],
      originalIndices:[...overlay.originalIndices],
      overlayPng:overlay.image.toDataURL()
    };
  },{
    palette:[...palette],displayPalette:[...displayPalette],
    actors:[...actors],actorRecords:[...actorRecords],
    characters:[...characters],mapView:[...mapView],state:[...state],
    terrain:[...terrain],nativePreRow:[...nativePreRow]
  });
  expect(result).toMatchObject({
    overlayX:432,overlayY:392,width:192,height:96
  });
  expect(result.terrainDifferences).toBe(0);
  expect(result.paintedPixels).toBeGreaterThan(17_000);
  let indexDifferences=0;
  let comparableIndexDifferences=0;
  let originalIndexDifferences=0;
  const cellDifferences:number[][]=[];
  const preCellDifferences:number[][]=[];
  const rowDifferences=new Array(96).fill(0) as number[];
  const differences:Array<{x:number;y:number;expected:number;actual:number}>= [];
  for(let cellRow=0;cellRow<2;cellRow++){
    const cells:number[]=[];
    const preCells:number[]=[];
    for(let cellColumn=0;cellColumn<4;cellColumn++){
      let count=0;
      let preCount=0;
      for(let y=cellRow*48;y<(cellRow+1)*48;y++){
        for(let x=cellColumn*48;x<(cellColumn+1)*48;x++){
          const index=y*192+x;
          if(result.overlayIndices[index]!==nativeRow[index]){
            count++;rowDifferences[y]!++;
            if(differences.length<2000)differences.push({
              x,y,expected:nativeRow[index]!,actual:result.overlayIndices[index]!
            });
          }
          if(result.originalIndices[index]!==nativePreRow[index])preCount++;
          else if(result.overlayIndices[index]!==nativeRow[index]){
            comparableIndexDifferences++;
          }
        }
      }
      cells.push(count);
      preCells.push(preCount);
    }
    cellDifferences.push(cells);
    preCellDifferences.push(preCells);
  }
  for(let index=0;index<nativeRow.length;index++){
    if(result.overlayIndices[index]!==nativeRow[index])indexDifferences++;
    if(result.originalIndices[index]!==nativeRow[index])originalIndexDifferences++;
  }
  let preRowDifferences=0;
  for(let index=0;index<nativePreRow.length;index++){
    if(result.originalIndices[index]!==nativePreRow[index])preRowDifferences++;
  }
  console.log(
    `unit-information native index differences: ${indexDifferences}; `
    +`comparable panel differences: ${comparableIndexDifferences}; `
    +`pre-overlay baseline: ${originalIndexDifferences}; `
    +`pre-row surface differences: ${preRowDifferences}`
  );
  writeFileSync(
    'test-results/unit-information-web-row.png',
    Buffer.from(result.overlayPng.split(',')[1]!,'base64')
  );
  writeFileSync(
    'test-results/unit-information-web-after.bin',
    Buffer.from(result.overlayIndices)
  );
  writeFileSync(
    'test-results/unit-information-web-pre.bin',
    Buffer.from(result.originalIndices)
  );
  writeFileSync(
    'test-results/unit-information-index-diff.json',
    JSON.stringify({
      indexDifferences,comparableIndexDifferences,
      originalIndexDifferences,preRowDifferences,
      cellDifferences,preCellDifferences,rowDifferences,
      firstDifferences:differences
    },null,2)
  );
  // Every pixel whose pre-row source state matches must be exact after the
  // panel transaction. Write diagnostics before failing so a regression can
  // be inspected without rerunning the browser.
  expect(comparableIndexDifferences).toBe(0);
  expect(indexDifferences).toBe(0);
  expect(preRowDifferences).toBe(0);
  expect(errors).toEqual([]);
});

// The explicit source-slot diagnostic path invokes 0x44049E for each captured
// actor directly, avoiding the 0x441488 input loop.
const defaultSourceCases=[
  {
    label:'slot3',capture:'analysis/live-startup-20261103-060224',
    sourceSlot:3,phase:6,x:432,y:248
  },
  {
    label:'slot4',capture:'analysis/live-startup-20261103-061332',
    sourceSlot:4,phase:6,x:432,y:296
  },
  {
    label:'slot8',capture:'analysis/live-startup-20261104-133227',
    sourceSlot:8,phase:7,x:480,y:440
  },
  {
    label:'slot10',capture:'analysis/live-startup-20261104-133426',
    sourceSlot:10,phase:7,x:384,y:440
  },
  {
    label:'slot12',capture:'analysis/live-startup-20261104-133525',
    sourceSlot:12,phase:7,x:480,y:392
  }
] as const;
for(const sourceCase of defaultSourceCases)test(
  `default unit-information row matches source ${sourceCase.label}`,
  async({page})=>{
  test.setTimeout(180_000);
  const capture=sourceCase.capture;
  const nativeRow=readFileSync(`${capture}/unit-information-row-frame-00.bin`);
  const nativePreRow=readFileSync(`${capture}/unit-information-row-pre.bin`);
  const palette=readFileSync(`${capture}/native-darkening-palette.bin`);
  const displayPalette=readFileSync(
    `${capture}/target-panel-runtime-palette.bin`
  );
  const actorRecords=readFileSync(`${capture}/snapshot-actor-records.bin`);
  const characters=readFileSync(`${capture}/snapshot-characters.bin`);
  const mapView=readFileSync(`${capture}/snapshot-map-view.bin`);
  await page.goto('/?arena=1&skipStory=1&debug=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:120_000}).toBe(true);
  await page.evaluate(async()=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv08${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);
  });
  await expect.poll(()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return Boolean(renderer.map?.complete&&renderer.scenePalette);
  }),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async({
    palette,displayPalette,actorRecords,characters,mapView,
    sourceSlot,phase,nativePreRow
  })=>{
    const port=(window as any).nativePort;
    const memory=port.state.memory;
    const characterBytes=Uint8Array.from(characters);
    const recordBytes=Uint8Array.from(actorRecords);
    memory.bytes.set(characterBytes,0x004a1b68-memory.base);
    memory.bytes.set(recordBytes,0x004b2c50-memory.base);
    memory.bytes.set(Uint8Array.from(mapView),0x004b4250-memory.base);
    for(let slot=0;slot<115;slot++){
      const unit=port.state.units.find((candidate:any)=>candidate.slot===slot);
      if(!unit)continue;
      const recordOffset=slot*0x24;
      const recordView=new DataView(
        recordBytes.buffer,recordBytes.byteOffset+recordOffset,0x24
      );
      const unitId=recordView.getUint16(0,true);
      unit.unitId=unitId;
      unit.hp=recordView.getUint32(0x10,true);
      unit.mp=recordView.getUint32(0x14,true);
      unit.x=recordBytes[recordOffset+6]!;
      unit.y=recordBytes[recordOffset+7]!;
      const character=unitId*72;
      unit.maxHp=new DataView(
        characterBytes.buffer,characterBytes.byteOffset+character+0x1c,4
      ).getUint32(0,true);
      unit.maxMp=characterBytes[character+0x20]??0;
      unit.classId=characterBytes[character+0x2b]??unit.classId;
      unit.direction=memory.readU8(0x004b2c50+slot*0x24+0x0f);
      unit.actorFlags=memory.readU8(0x004b2c50+slot*0x24+0x0d);
      unit.statusFlags=memory.readU8(0x004b2c50+slot*0x24+0x1e);
      unit.art=port.session.nativeUnitArtForActor({
        bytes:recordBytes.subarray(recordOffset,recordOffset+0x24)
      });
      unit.side=slot<35?'player':'enemy';
      unit.hidden=memory.readU8(0x004b2c50+slot*0x24+0x0c)!==2||unit.hp===0;
    }
    port.session.ensureNativeCharacterNameCache(0);
    const display=new Array(768).fill(0);
    for(let index=0;index<256;index++){
      display[index*3]=displayPalette[index*4+2]>>>4;
      display[index*3+1]=displayPalette[index*4+1]>>>4;
      display[index*3+2]=displayPalette[index*4]>>>4;
    }
    port.renderer.installNativeScenePalette([...palette],display);
    const offset=0x004b2c50+sourceSlot*0x24-memory.base;
    port.session.clearNativeSelection(false);
    port.renderer.syncNativeViewCamera();
    port.renderer.refresh();
    await new Promise(resolve=>setTimeout(resolve,100));
    memory.writeU8(0x004b3d0d,phase);
    port.renderer.refresh();
    port.renderer.draw();
    port.renderer.paintDefaultNativeBattleUnitInformation({
      bytes:memory.bytes.subarray(offset,offset+0x24)
    },Uint8Array.from(nativePreRow));
    const overlay=port.renderer.nativeBattleUnitInformationOverlay;
    if(!overlay)throw new Error(
      `Native source-slot ${sourceSlot} unit-information overlay is missing`
    );
    port.renderer.draw();
    await new Promise(requestAnimationFrame);
    return {
      x:overlay.x,y:overlay.y,width:overlay.image.width,height:overlay.image.height,
      paintedPixels:overlay.paintedPixels,
      after:[...overlay.indices],pre:[...overlay.originalIndices],
      overlayPng:overlay.image.toDataURL()
    };
  },{
    palette:[...palette],displayPalette:[...displayPalette],
    actorRecords:[...actorRecords],characters:[...characters],mapView:[...mapView],
    sourceSlot:sourceCase.sourceSlot,phase:sourceCase.phase,
    nativePreRow:[...nativePreRow]
  });
  expect(result).toMatchObject({
    x:sourceCase.x,y:sourceCase.y,width:192,height:96
  });
  expect(result.paintedPixels).toBeGreaterThan(17_000);
  let rawDifferences=0,comparableDifferences=0,preDifferences=0;
  const rowDifferences=new Map<number,number>();
  for(let index=0;index<nativeRow.length;index++){
    if(result.after[index]!==nativeRow[index])rawDifferences++;
    if(result.pre[index]!==nativePreRow[index])preDifferences++;
    else if(result.after[index]!==nativeRow[index]){
      comparableDifferences++;
      const y=Math.floor(index/192);
      rowDifferences.set(y,(rowDifferences.get(y)??0)+1);
    }
  }
  writeFileSync(
    `test-results/unit-information-source-${sourceCase.label}-web-row.png`,
    Buffer.from(result.overlayPng.split(',')[1]!,'base64')
  );
  writeFileSync(
    `test-results/unit-information-source-${sourceCase.label}-web-after.bin`,
    Buffer.from(result.after)
  );
  writeFileSync(
    `test-results/unit-information-source-${sourceCase.label}-web-pre.bin`,
    Buffer.from(result.pre)
  );
  writeFileSync(
    `test-results/unit-information-source-${sourceCase.label}-diff.json`,
    JSON.stringify({
      status:comparableDifferences===0?'panel-exact':'open',
      rawDifferences,comparableDifferences,preDifferences,
      rowDifferences:Object.fromEntries(rowDifferences),
      native:`${capture}/unit-information-row-frame-00.bin`
    },null,2)
  );
  expect(comparableDifferences).toBe(0);
  expect(rawDifferences).toBe(0);
  expect(preDifferences).toBe(0);
});

const modeOneCases:Array<{
  label:string;capture:string;sourceSlot:number;rowFrame:string;preFile?:string;
}>=[
  {label:'slot0',capture:'analysis/live-startup-20261103-034430',sourceSlot:0,
    rowFrame:'unit-information-row-frame-01.bin',
    preFile:'unit-information-function-before.bin'},
  {label:'slot3',capture:'analysis/live-startup-20261103-090128',sourceSlot:3,
    rowFrame:'unit-information-row-frame-00.bin'},
  {label:'loop-target-slot35',capture:'analysis/live-startup-20261104-124644',
    sourceSlot:3,rowFrame:'unit-information-row-frame-01.bin',
    preFile:'unit-information-function-before.bin'},
] as const;
for(const modeOneCase of modeOneCases)test(
  `mode-one unit-information row matches ${modeOneCase.label}`,
  async({page})=>{
  test.setTimeout(180_000);
  const capture=modeOneCase.capture;
  const nativeRow=readFileSync(`${capture}/${modeOneCase.rowFrame}`);
  const nativePreRow=readFileSync(
    `${capture}/${modeOneCase.preFile??'unit-information-row-pre.bin'}`
  );
  const palette=readFileSync(
    `${capture}/native-darkening-palette.bin`
  );
  const displayPalette=readFileSync(
    `${capture}/target-panel-runtime-palette.bin`
  );
  const actorRecords=readFileSync(
    `${capture}/row-mode1-snapshot-actor-records.bin`
  );
  const characters=readFileSync(
    `${capture}/row-mode1-snapshot-characters.bin`
  );
  const mapView=readFileSync(`${capture}/row-mode1-snapshot-map-view.bin`);
  const state=readFileSync(`${capture}/row-mode1-snapshot-state.bin`);
  const terrain=readFileSync(`${capture}/row-mode1-snapshot-terrain.bin`);
  await page.goto('/?arena=1&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:120_000}).toBe(true);
  await page.evaluate(async()=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv08${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    port.session.scriptTransitionTrace.push({
      selector:0,fileName:'S_31.EEX',completed:true,unsupported:[],
      moneyAtLoad:0
    });
    await port.session.loadNativeBattleSave(s,()=>{},'S_31.EEX');
    port.session.loadNativeScenarioObject(e);
  });
  await expect.poll(()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return Boolean(renderer.map?.complete&&renderer.scenePalette);
  }),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async({
    palette,displayPalette,actorRecords,characters,mapView,state,terrain,
    sourceSlot,nativePreRow
  })=>{
    const port=(window as any).nativePort;
    const memory=port.state.memory;
    const characterBytes=Uint8Array.from(characters);
    const recordBytes=Uint8Array.from(actorRecords);
    memory.bytes.set(characterBytes,0x004a1b68-memory.base);
    memory.bytes.set(Uint8Array.from(actorRecords),0x004b2c50-memory.base);
    memory.bytes.set(Uint8Array.from(mapView),0x004b4250-memory.base);
    memory.writeU8(0x004b3d0d,2);
    for(let slot=0;slot<115;slot++){
      const unit=port.state.units.find((candidate:any)=>candidate.slot===slot);
      if(!unit)continue;
      const recordOffset=slot*0x24;
      const recordView=new DataView(
        recordBytes.buffer,recordBytes.byteOffset+recordOffset,0x24
      );
      const unitId=recordView.getUint16(0,true);
      unit.unitId=unitId;
      unit.hp=recordView.getUint32(0x10,true);
      unit.mp=recordView.getUint32(0x14,true);
      unit.x=recordBytes[recordOffset+6]!;
      unit.y=recordBytes[recordOffset+7]!;
      const character=unitId*72;
      unit.maxHp=new DataView(
        characterBytes.buffer,characterBytes.byteOffset+character+0x1c,4
      ).getUint32(0,true);
      unit.maxMp=characterBytes[character+0x20]??0;
      unit.classId=characterBytes[character+0x2b]??unit.classId;
      unit.direction=memory.readU8(0x004b2c50+slot*0x24+0x0f);
      unit.actorFlags=memory.readU8(0x004b2c50+slot*0x24+0x0d);
      unit.statusFlags=memory.readU8(0x004b2c50+slot*0x24+0x1e);
      unit.art=port.session.nativeUnitArtForActor({
        bytes:recordBytes.subarray(recordOffset,recordOffset+0x24)
      });
      unit.side=slot<35?'player':'enemy';
      unit.hidden=memory.readU8(0x004b2c50+slot*0x24+0x0c)!==2||unit.hp===0;
    }
    port.session.ensureNativeCharacterNameCache(0);
    const display=new Array(768).fill(0);
    for(let index=0;index<256;index++){
      display[index*3]=displayPalette[index*4+2]>>>4;
      display[index*3+1]=displayPalette[index*4+1]>>>4;
      display[index*3+2]=displayPalette[index*4]>>>4;
    }
    port.renderer.installNativeScenePalette([...palette],display);
    const attacker=port.state.units.find((unit:any)=>unit.slot===sourceSlot);
    const target=port.state.units.find((unit:any)=>unit.slot===35);
    if(!attacker||!target)throw new Error('Native mode-one actors are missing');
    const record=(slot:number)=>{
      const offset=0x004b2c50+slot*0x24-memory.base;
      return {bytes:memory.bytes.subarray(offset,offset+0x24)};
    };
    const items=await (await fetch('/data/rules/item-categories.json')).json();
    port.session.clearNativeSelection(false);
    port.renderer.refresh();
    await new Promise(resolve=>setTimeout(resolve,100));
    const attackerCost=port.session.combatActor(attacker);
    const defenderCost=port.session.combatActor(target);
    const accuracyInput=port.session.nativeOrdinaryAttackChanceForUnits(
      attacker,target
    );
    port.renderer.syncNativeViewCamera();
    // Preserve the exact state written by the row-mode1 row-time snapshot.
    memory.writeU8(0x004b3d0d,state[5]??0);
    port.session.reach=undefined;
    port.renderer.setSelection(
      attacker,port.session.attackRangeOverlay(attacker),'attack'
    );
    port.renderer.battlefieldRangeView.bytes[0x54]=12;
    port.renderer.battlefieldRangeView.bytes[0x55]=7;
    port.renderer.draw();
    port.renderer.paintNativeBattleUnitInformation(
      record(35),1,sourceSlot,0xff,{
        map:{
          x:record(35).bytes[6],y:record(35).bytes[7],
          width:port.state.width,height:port.state.height,terrain:port.state.terrain
        },
        ordinary:{
          attacker:attackerCost,defender:defenderCost,
          items,rng:port.session.rng,
          accuracy:port.session.nativeOrdinaryAttackChanceForUnits(
            attacker,target
          )
        }
      },Uint8Array.from(nativePreRow)
    );
    const overlay=port.renderer.nativeBattleUnitInformationOverlay;
    if(!overlay)throw new Error('Native mode-one overlay is missing');
    port.renderer.draw();
    return {
      x:overlay.x,y:overlay.y,width:overlay.image.width,height:overlay.image.height,
      paintedPixels:overlay.paintedPixels,
      after:[...overlay.indices],pre:[...overlay.originalIndices],
      glyphTrace:overlay.glyphTrace,
      textTrace:overlay.textTrace,
      blitTrace:overlay.blitTrace,
      debug:{
        sourceSlot,targetSlot:target.slot,attacker:attackerCost,
        defender:defenderCost,accuracyInput,rng:port.session.rng.state,
        targetRecord:[...record(35).bytes]
      },
      hud:port.renderer.nativeBattleHeaderState(),
      hudTurn:port.session.nativeHudTurn(),
      clientPng:port.renderer.canvas.toDataURL('image/png'),
      overlayPng:overlay.image.toDataURL()
    };
  },{
    palette:[...palette],displayPalette:[...displayPalette],
    actorRecords:[...actorRecords],characters:[...characters],
    mapView:[...mapView],state:[...state],terrain:[...terrain],
    sourceSlot:modeOneCase.sourceSlot,nativePreRow:[...nativePreRow]
  });
  writeFileSync(
    `test-results/unit-information-mode1-${modeOneCase.label}-web-client.png`,
    Buffer.from(result.clientPng.split(',')[1]!,'base64')
  );
  expect(result).toMatchObject({
    x:384,y:728,width:192,height:96,
    hud:{mapName:'\u9a6c\u8d85\u8fce\u51fb\u6218'},
    hudTurn:2
  });
  expect(result.hud.turnName.replace(/\s+/g,' ')).toBe('\u56de\u5408\u6570 2/25');
  expect(result.paintedPixels).toBeGreaterThan(17_000);
  let rawDifferences=0,comparableDifferences=0,preDifferences=0;
  for(let index=0;index<nativeRow.length;index++){
    if(result.after[index]!==nativeRow[index])rawDifferences++;
    if(result.pre[index]!==nativePreRow[index])preDifferences++;
    else if(result.after[index]!==nativeRow[index])comparableDifferences++;
  }
  console.log(
    `mode-one unit-information native index differences: ${rawDifferences}; `
    +`comparable panel differences: ${comparableDifferences}; `
    +`pre-row surface differences: ${preDifferences}`
  );
  writeFileSync(
    `test-results/unit-information-mode1-${modeOneCase.label}-web-row.png`,
    Buffer.from(result.overlayPng.split(',')[1]!,'base64')
  );
  writeFileSync(
    `test-results/unit-information-mode1-${modeOneCase.label}-web-after.bin`,
    Buffer.from(result.after)
  );
  writeFileSync(
    `test-results/unit-information-mode1-${modeOneCase.label}-web-pre.bin`,
    Buffer.from(result.pre)
  );
  writeFileSync(
    `test-results/unit-information-mode1-${modeOneCase.label}-diff.json`,
    JSON.stringify({
      status:comparableDifferences===0?'panel-exact':'open',
      rawDifferences,comparableDifferences,preDifferences,
      native:`${capture}/${modeOneCase.rowFrame}`
    },null,2)
  );
  expect(comparableDifferences).toBe(0);
  expect(rawDifferences).toBe(0);
  expect(preDifferences).toBe(0);
  expect(result.glyphTrace).toContainEqual(expect.objectContaining({
    code:0x25,x:21,y:75
  }));
});

const modeThreeCases=[
  {label:'slot0',capture:'analysis/live-startup-20261103-043406',
    sourceSlot:0,targetSlot:3,phase:7,x:432,y:248},
  {label:'slot3',capture:'analysis/live-startup-20261103-084824',
    sourceSlot:3,targetSlot:0,phase:6,x:432,y:392}
] as const;
for(const modeThreeCase of modeThreeCases)test(
  `mode-three unit-information row matches direct ${modeThreeCase.label}`,
  async({page})=>{
  test.setTimeout(180_000);
  const capture=modeThreeCase.capture;
  const nativeRow=readFileSync(`${capture}/unit-information-row-frame-00.bin`);
  const nativePreRow=readFileSync(`${capture}/unit-information-row-pre.bin`);
  const palette=readFileSync(`${capture}/native-darkening-palette.bin`);
  const displayPalette=readFileSync(
    `${capture}/target-panel-runtime-palette.bin`
  );
  const actorRecords=readFileSync(`${capture}/snapshot-actor-records.bin`);
  const characters=readFileSync(`${capture}/snapshot-characters.bin`);
  const mapView=readFileSync(`${capture}/snapshot-map-view.bin`);
  const terrain=readFileSync(`${capture}/snapshot-terrain.bin`);
  const nativeRootPng=readFileSync(
    `${capture}/unit-information-row-window.png`
  ).toString('base64');
  const nativeRowPng=readFileSync(
    `${capture}/unit-information-row-frame-00.png`
  ).toString('base64');
  await page.goto('/?arena=1&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:120_000}).toBe(true);
  await page.evaluate(async()=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv08${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    port.session.scriptTransitionTrace.push({
      selector:0,fileName:'S_31.EEX',completed:true,unsupported:[],
      moneyAtLoad:0
    });
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);
  });
  await expect.poll(()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return Boolean(
      renderer.map?.complete&&renderer.scenePalette&&renderer.markerImage
    );
  }),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async({
    palette,displayPalette,actorRecords,characters,mapView,
    sourceSlot,targetSlot,phase,nativePreRow,nativeRootPng,nativeRowPng,
    rowX,rowY
  })=>{
    const port=(window as any).nativePort;
    const memory=port.state.memory;
    const characterBytes=Uint8Array.from(characters);
    const recordBytes=Uint8Array.from(actorRecords);
    memory.bytes.set(characterBytes,0x004a1b68-memory.base);
    memory.bytes.set(recordBytes,0x004b2c50-memory.base);
    memory.bytes.set(Uint8Array.from(mapView),0x004b4250-memory.base);
    for(let slot=0;slot<115;slot++){
      const unit=port.state.units.find((candidate:any)=>candidate.slot===slot);
      if(!unit)continue;
      const recordOffset=slot*0x24;
      const recordView=new DataView(
        recordBytes.buffer,recordBytes.byteOffset+recordOffset,0x24
      );
      const unitId=recordView.getUint16(0,true);
      unit.unitId=unitId;
      unit.hp=recordView.getUint32(0x10,true);
      unit.mp=recordView.getUint32(0x14,true);
      unit.x=recordBytes[recordOffset+6]!;
      unit.y=recordBytes[recordOffset+7]!;
      const character=unitId*72;
      unit.maxHp=new DataView(
        characterBytes.buffer,characterBytes.byteOffset+character+0x1c,4
      ).getUint32(0,true);
      unit.maxMp=characterBytes[character+0x20]??0;
      unit.classId=characterBytes[character+0x2b]??unit.classId;
      unit.direction=memory.readU8(0x004b2c50+slot*0x24+0x0f);
      unit.actorFlags=memory.readU8(0x004b2c50+slot*0x24+0x0d);
      unit.statusFlags=memory.readU8(0x004b2c50+slot*0x24+0x1e);
      unit.art=port.session.nativeUnitArtForActor({
        bytes:recordBytes.subarray(recordOffset,recordOffset+0x24)
      });
      unit.side=slot<35?'player':'enemy';
      unit.hidden=memory.readU8(0x004b2c50+slot*0x24+0x0c)!==2||unit.hp===0;
    }
    port.session.ensureNativeCharacterNameCache(0);
    const display=new Array(768).fill(0);
    for(let index=0;index<256;index++){
      display[index*3]=displayPalette[index*4+2]>>>4;
      display[index*3+1]=displayPalette[index*4+1]>>>4;
      display[index*3+2]=displayPalette[index*4]>>>4;
    }
    port.renderer.installNativeScenePalette([...palette],display);
    const effectTable=await (await fetch(
      '/data/rules/native-effect-table.json'
    )).json() as {effects:Array<{effectId:number;runtimeHex:string}>};
    for(const effect of effectTable.effects){
      const offset=0x004af4c0+effect.effectId*0x46-memory.base;
      memory.bytes.set(Uint8Array.from(
        effect.runtimeHex.match(/../g)??[],value=>Number.parseInt(value,16)
      ),offset);
    }
    const record=(slot:number)=>{
      const offset=0x004b2c50+slot*0x24-memory.base;
      return {bytes:memory.bytes.subarray(offset,offset+0x24)};
    };
    port.session.clearNativeSelection(false);
    port.renderer.refresh();
    await new Promise(resolve=>setTimeout(resolve,100));
    port.renderer.syncNativeViewCamera();
    port.renderer.battlefieldRangeView.bytes[0x54]=12;
    port.renderer.battlefieldRangeView.bytes[0x55]=7;
    const rangeView=new DataView(port.renderer.battlefieldRangeView.bytes.buffer);
    rangeView.setInt32(0x50,1,true);
    port.renderer.battlefieldRangeView.bytes[0x44]=0;
    port.renderer.battlefieldRangeView.bytes[0x45]=0;
    port.renderer.battlefieldRangeView.bytes[0x46]=
      Math.trunc(port.renderer.canvas.width/48);
    port.renderer.battlefieldRangeView.bytes[0x47]=
      Math.trunc(port.renderer.canvas.height/48);
    memory.writeU8(0x004b3d0d,phase);
    const markerTrace:unknown[]=[];
    const originalDrawMarker=port.renderer.drawMarkerResourceOffset
      .bind(port.renderer);
    port.renderer.drawMarkerResourceOffset=(x:number,y:number,offset:number)=>{
      markerTrace.push({x,y,offset});
      originalDrawMarker(x,y,offset);
    };
    port.renderer.draw();
    const preClientPng=port.renderer.canvas.toDataURL('image/png');
    port.session.paintNativeTargetUnitInformation(
      record(targetSlot),3,sourceSlot,39,Uint8Array.from(nativePreRow)
    );
    const overlay=port.renderer.nativeBattleUnitInformationOverlay;
    if(!overlay)throw new Error('Native mode-three overlay is missing');
    port.renderer.draw();
    const loadPng=async(base64:string)=>{
      const image=new Image();
      image.src=`data:image/png;base64,${base64}`;
      await image.decode();
      return image;
    };
    const [nativeRoot,nativeRowImage,preClientImage]=await Promise.all([
      loadPng(nativeRootPng),loadPng(nativeRowPng),
      loadPng(preClientPng.split(',')[1]!)
    ]);
    const composite=document.createElement('canvas');
    composite.width=port.renderer.canvas.width;
    composite.height=port.renderer.canvas.height;
    const compositeContext=composite.getContext('2d')!;
    compositeContext.drawImage(nativeRoot,0,0);
    compositeContext.drawImage(nativeRowImage,rowX,rowY);
    const nativePixels=compositeContext.getImageData(
      0,0,composite.width,composite.height
    ).data;
    const webPixels=port.renderer.canvas.getContext('2d')!.getImageData(
      0,0,composite.width,composite.height
    ).data;
    let compositeDifferentPixels=0;
    for(let offset=0;offset<nativePixels.length;offset+=4){
      if(
        nativePixels[offset]!==webPixels[offset]
        ||nativePixels[offset+1]!==webPixels[offset+1]
        ||nativePixels[offset+2]!==webPixels[offset+2]
      )compositeDifferentPixels++;
    }
    let overlayDifferentPixels=0;
    for(let y=rowY;y<Math.min(composite.height,rowY+overlay.image.height);y++){
      for(let x=rowX;x<Math.min(composite.width,rowX+overlay.image.width);x++){
        const offset=(y*composite.width+x)*4;
        if(
          nativePixels[offset]!==webPixels[offset]
          ||nativePixels[offset+1]!==webPixels[offset+1]
          ||nativePixels[offset+2]!==webPixels[offset+2]
        )overlayDifferentPixels++;
      }
    }
    const nativeBase=document.createElement('canvas');
    nativeBase.width=composite.width;nativeBase.height=composite.height;
    const nativeBaseContext=nativeBase.getContext('2d')!;
    nativeBaseContext.drawImage(nativeRoot,0,0);
    const nativeBasePixels=nativeBaseContext.getImageData(
      0,0,nativeBase.width,nativeBase.height
    ).data;
    const webBase=document.createElement('canvas');
    webBase.width=composite.width;webBase.height=composite.height;
    const webBaseContext=webBase.getContext('2d')!;
    webBaseContext.drawImage(preClientImage,0,0);
    const webBasePixels=webBaseContext.getImageData(
      0,0,webBase.width,webBase.height
    ).data;
    let preCompositeDifferentPixels=0;
    for(let offset=0;offset<nativeBasePixels.length;offset+=4){
      if(
        nativeBasePixels[offset]!==webBasePixels[offset]
        ||nativeBasePixels[offset+1]!==webBasePixels[offset+1]
        ||nativeBasePixels[offset+2]!==webBasePixels[offset+2]
      )preCompositeDifferentPixels++;
    }
    return {
      x:overlay.x,y:overlay.y,width:overlay.image.width,height:overlay.image.height,
      turn:{display:port.session.nativeDisplayTurn,
        limit:port.session.turnLimit,
        stateLimit:memory.readU8(0x004b3d08+3)},
      compositeDifferentPixels,
      overlayDifferentPixels,
      preCompositeDifferentPixels,
      paintedPixels:overlay.paintedPixels,
      after:[...overlay.indices],pre:[...overlay.originalIndices],
      glyphs:overlay.glyphTrace,texts:overlay.textTrace,
      cursorDebug:{
        cell:port.renderer.nativeBattlefieldCursorCell(),
        markerLoaded:Boolean(port.renderer.markerImage),
        viewMode:port.renderer.battlefieldRangeView.bytes[0x61],
        campaignMap:Boolean(port.renderer.campaignMap)
      },
      markerTrace,
      preClientPng,
      clientPng:port.renderer.canvas.toDataURL('image/png'),
      overlayPng:overlay.image.toDataURL()
    };
  },{
    palette:[...palette],displayPalette:[...displayPalette],
    actorRecords:[...actorRecords],characters:[...characters],
    mapView:[...mapView],terrain:[...terrain],
    sourceSlot:modeThreeCase.sourceSlot,targetSlot:modeThreeCase.targetSlot,
    phase:modeThreeCase.phase,nativePreRow:[...nativePreRow],
    nativeRootPng,nativeRowPng,rowX:modeThreeCase.x,rowY:modeThreeCase.y
  });
  writeFileSync(
    `test-results/unit-information-mode3-${modeThreeCase.label}-web-client.png`,
    Buffer.from(result.clientPng.split(',')[1]!,'base64')
  );
  writeFileSync(
    `test-results/unit-information-mode3-${modeThreeCase.label}-web-pre-client.png`,
    Buffer.from(result.preClientPng.split(',')[1]!,'base64')
  );
  expect(result).toMatchObject({
    x:modeThreeCase.x,y:modeThreeCase.y,width:192,height:96,
    turn:{display:2,limit:25,stateLimit:25}
  });
  expect(result.markerTrace).toContainEqual(
    expect.objectContaining({offset:0x1ec0})
  );
  expect(result.paintedPixels).toBeGreaterThan(17_000);
  let rawDifferences=0,comparableDifferences=0,preDifferences=0;
  const firstDifferences:Array<{x:number;y:number;native:number;web:number}>=[];
  const rowDifferences=new Map<number,number>();
  for(let index=0;index<nativeRow.length;index++){
    if(result.after[index]!==nativeRow[index])rawDifferences++;
    if(result.pre[index]!==nativePreRow[index])preDifferences++;
    else if(result.after[index]!==nativeRow[index]){
      comparableDifferences++;
      const y=Math.floor(index/192);
      rowDifferences.set(y,(rowDifferences.get(y)??0)+1);
      if(firstDifferences.length<200){
        firstDifferences.push({
          x:index%192,y,native:nativeRow[index]!,web:result.after[index]!
        });
      }
    }
  }
  writeFileSync(
    `test-results/unit-information-mode3-${modeThreeCase.label}-web-row.png`,
    Buffer.from(result.overlayPng.split(',')[1]!,'base64')
  );
  writeFileSync(
    `test-results/unit-information-mode3-${modeThreeCase.label}-web-after.bin`,Buffer.from(result.after)
  );
  writeFileSync(
    `test-results/unit-information-mode3-${modeThreeCase.label}-web-pre.bin`,Buffer.from(result.pre)
  );
  writeFileSync(
    `test-results/unit-information-mode3-${modeThreeCase.label}-diff.json`,
    JSON.stringify({
      status:comparableDifferences===0?'panel-exact':'open',
      rawDifferences,comparableDifferences,preDifferences,
      compositeDifferentPixels:result.compositeDifferentPixels,
      preCompositeDifferentPixels:result.preCompositeDifferentPixels,
      overlayDifferentPixels:result.overlayDifferentPixels,
      rowDifferences:Object.fromEntries(rowDifferences),firstDifferences,
      native:`${capture}/unit-information-row-frame-00.bin`
    },null,2)
  );
  // The indexed row and full-color overlay are exact. The captured native
  // client is 968x832 while the browser monitor-derived maximized client is
  // 970x834 in this environment; require the overlay to add no differences to
  // that pre-existing base-client delta rather than hiding it in this test.
  expect(result.overlayDifferentPixels).toBe(0);
  expect(comparableDifferences).toBe(0);
  expect(rawDifferences).toBe(0);
  expect(preDifferences).toBe(0);
});

// analysis/live-startup-20261103-054701: effect 37 has native effect type 18,
// outside the 0x440E89 effect-name set, so the footer is the bare 效果/percent.
test('mode-three unit-information row matches the no-name effect capture',async({page})=>{
  test.setTimeout(180_000);
  const capture='analysis/live-startup-20261103-054701';
  const nativeRow=readFileSync(`${capture}/unit-information-row-frame-00.bin`);
  const nativePreRow=readFileSync(`${capture}/unit-information-row-pre.bin`);
  const palette=readFileSync(`${capture}/native-darkening-palette.bin`);
  const displayPalette=readFileSync(
    `${capture}/target-panel-runtime-palette.bin`
  );
  const actorRecords=readFileSync(
    `${capture}/row-mode3-snapshot-actor-records.bin`
  );
  const characters=readFileSync(
    `${capture}/row-mode3-snapshot-characters.bin`
  );
  const mapView=readFileSync(`${capture}/row-mode3-snapshot-map-view.bin`);
  await page.goto('/?arena=1&skipStory=1&debug=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:120_000}).toBe(true);
  await page.evaluate(async()=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv08${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);
  });
  await expect.poll(()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return Boolean(renderer.map?.complete&&renderer.scenePalette);
  }),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async({
    palette,displayPalette,actorRecords,characters,mapView,nativePreRow
  })=>{
    const port=(window as any).nativePort;
    const memory=port.state.memory;
    const characterBytes=Uint8Array.from(characters);
    const recordBytes=Uint8Array.from(actorRecords);
    memory.bytes.set(characterBytes,0x004a1b68-memory.base);
    memory.bytes.set(recordBytes,0x004b2c50-memory.base);
    memory.bytes.set(Uint8Array.from(mapView),0x004b4250-memory.base);
    for(let slot=0;slot<115;slot++){
      const unit=port.state.units.find((candidate:any)=>candidate.slot===slot);
      if(!unit)continue;
      const recordOffset=slot*0x24;
      const recordView=new DataView(
        recordBytes.buffer,recordBytes.byteOffset+recordOffset,0x24
      );
      const unitId=recordView.getUint16(0,true);
      unit.unitId=unitId;
      unit.hp=recordView.getUint32(0x10,true);
      unit.mp=recordView.getUint32(0x14,true);
      unit.x=recordBytes[recordOffset+6]!;
      unit.y=recordBytes[recordOffset+7]!;
      const character=unitId*72;
      unit.maxHp=new DataView(
        characterBytes.buffer,characterBytes.byteOffset+character+0x1c,4
      ).getUint32(0,true);
      unit.maxMp=characterBytes[character+0x20]??0;
      unit.classId=characterBytes[character+0x2b]??unit.classId;
      unit.direction=memory.readU8(0x004b2c50+slot*0x24+0x0f);
      unit.actorFlags=memory.readU8(0x004b2c50+slot*0x24+0x0d);
      unit.statusFlags=memory.readU8(0x004b2c50+slot*0x24+0x1e);
      unit.art=port.session.nativeUnitArtForActor({
        bytes:recordBytes.subarray(recordOffset,recordOffset+0x24)
      });
      unit.side=slot<35?'player':'enemy';
      unit.hidden=memory.readU8(0x004b2c50+slot*0x24+0x0c)!==2||unit.hp===0;
    }
    port.session.ensureNativeCharacterNameCache(0);
    const display=new Array(768).fill(0);
    for(let index=0;index<256;index++){
      display[index*3]=displayPalette[index*4+2]>>>4;
      display[index*3+1]=displayPalette[index*4+1]>>>4;
      display[index*3+2]=displayPalette[index*4]>>>4;
    }
    port.renderer.installNativeScenePalette([...palette],display);
    const effectTable=await (await fetch(
      '/data/rules/native-effect-table.json'
    )).json() as {effects:Array<{effectId:number;runtimeHex:string}>};
    for(const effect of effectTable.effects){
      const offset=0x004af4c0+effect.effectId*0x46-memory.base;
      memory.bytes.set(Uint8Array.from(
        effect.runtimeHex.match(/../g)??[],value=>Number.parseInt(value,16)
      ),offset);
    }
    const record=(slot:number)=>{
      const offset=0x004b2c50+slot*0x24-memory.base;
      return {bytes:memory.bytes.subarray(offset,offset+0x24)};
    };
    port.session.clearNativeSelection(false);
    port.renderer.refresh();
    await new Promise(resolve=>setTimeout(resolve,100));
    port.renderer.syncNativeViewCamera();
    port.renderer.battlefieldRangeView.bytes[0x54]=0xff;
    port.renderer.battlefieldRangeView.bytes[0x55]=0xff;
    memory.writeU8(0x004b3d0d,7);
    port.renderer.draw();
    port.session.paintNativeTargetUnitInformation(
      record(3),3,0,37,Uint8Array.from(nativePreRow)
    );
    const overlay=port.renderer.nativeBattleUnitInformationOverlay;
    if(!overlay)throw new Error('Native mode-three no-name overlay is missing');
    port.renderer.draw();
    await new Promise(requestAnimationFrame);
    return {
      x:overlay.x,y:overlay.y,width:overlay.image.width,height:overlay.image.height,
      paintedPixels:overlay.paintedPixels,
      after:[...overlay.indices],pre:[...overlay.originalIndices],
      glyphs:overlay.glyphTrace,texts:overlay.textTrace,
      overlayPng:overlay.image.toDataURL()
    };
  },{
    palette:[...palette],displayPalette:[...displayPalette],
    actorRecords:[...actorRecords],characters:[...characters],mapView:[...mapView],
    nativePreRow:[...nativePreRow]
  });
  expect(result).toMatchObject({x:432,y:248,width:192,height:96});
  expect(result.paintedPixels).toBeGreaterThan(17_000);
  let rawDifferences=0,comparableDifferences=0,preDifferences=0;
  const rowDifferences=new Map<number,number>();
  for(let index=0;index<nativeRow.length;index++){
    if(result.after[index]!==nativeRow[index])rawDifferences++;
    if(result.pre[index]!==nativePreRow[index])preDifferences++;
    else if(result.after[index]!==nativeRow[index]){
      comparableDifferences++;
      const y=Math.floor(index/192);
      rowDifferences.set(y,(rowDifferences.get(y)??0)+1);
    }
  }
  writeFileSync(
    'test-results/unit-information-mode3-no-name-web-row.png',
    Buffer.from(result.overlayPng.split(',')[1]!,'base64')
  );
  writeFileSync(
    'test-results/unit-information-mode3-no-name-web-after.bin',
    Buffer.from(result.after)
  );
  writeFileSync(
    'test-results/unit-information-mode3-no-name-web-pre.bin',
    Buffer.from(result.pre)
  );
  writeFileSync(
    'test-results/unit-information-mode3-no-name-diff.json',
    JSON.stringify({
      status:comparableDifferences===0?'panel-exact':'open',
      rawDifferences,comparableDifferences,preDifferences,
      rowDifferences:Object.fromEntries(rowDifferences),
      glyphs:result.glyphs,texts:result.texts,
      native:`${capture}/unit-information-row-frame-00.bin`
    },null,2)
  );
  expect(comparableDifferences).toBe(0);
  expect(rawDifferences).toBe(0);
  expect(preDifferences).toBe(0);
});

const modeFourHpCases=[
  {label:'slot0',capture:'analysis/live-startup-20261103-055300',
    sourceSlot:0,targetSlot:3,x:432,y:248},
  {label:'slot3',capture:'analysis/live-startup-20261103-085349',
    sourceSlot:3,targetSlot:0,x:432,y:392}
] as const;
for(const modeFourHpCase of modeFourHpCases)test(
  `mode-four unit-information row matches HP ${modeFourHpCase.label}`,
  async({page})=>{
  test.setTimeout(180_000);
  const capture=modeFourHpCase.capture;
  const nativeRow=readFileSync(`${capture}/unit-information-row-frame-00.bin`);
  const nativePreRow=readFileSync(`${capture}/unit-information-row-pre.bin`);
  const palette=readFileSync(`${capture}/native-darkening-palette.bin`);
  const displayPalette=readFileSync(
    `${capture}/target-panel-runtime-palette.bin`
  );
  const actorRecords=readFileSync(
    `${capture}/row-mode4-snapshot-actor-records.bin`
  );
  const characters=readFileSync(
    `${capture}/row-mode4-snapshot-characters.bin`
  );
  const mapView=readFileSync(`${capture}/row-mode4-snapshot-map-view.bin`);
  await page.goto('/?arena=1&skipStory=1&debug=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:120_000}).toBe(true);
  await page.evaluate(async()=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv08${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);
  });
  await expect.poll(()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return Boolean(renderer.map?.complete&&renderer.scenePalette);
  }),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async({
    palette,displayPalette,actorRecords,characters,mapView,sourceSlot,targetSlot,
    nativePreRow
  })=>{
    const port=(window as any).nativePort;
    const memory=port.state.memory;
    const characterBytes=Uint8Array.from(characters);
    const recordBytes=Uint8Array.from(actorRecords);
    memory.bytes.set(characterBytes,0x004a1b68-memory.base);
    memory.bytes.set(recordBytes,0x004b2c50-memory.base);
    memory.bytes.set(Uint8Array.from(mapView),0x004b4250-memory.base);
    for(let slot=0;slot<115;slot++){
      const unit=port.state.units.find((candidate:any)=>candidate.slot===slot);
      if(!unit)continue;
      const recordOffset=slot*0x24;
      const recordView=new DataView(
        recordBytes.buffer,recordBytes.byteOffset+recordOffset,0x24
      );
      const unitId=recordView.getUint16(0,true);
      unit.unitId=unitId;
      unit.hp=recordView.getUint32(0x10,true);
      unit.mp=recordView.getUint32(0x14,true);
      unit.x=recordBytes[recordOffset+6]!;
      unit.y=recordBytes[recordOffset+7]!;
      const character=unitId*72;
      unit.maxHp=new DataView(
        characterBytes.buffer,characterBytes.byteOffset+character+0x1c,4
      ).getUint32(0,true);
      unit.maxMp=characterBytes[character+0x20]??0;
      unit.classId=characterBytes[character+0x2b]??unit.classId;
      unit.direction=memory.readU8(0x004b2c50+slot*0x24+0x0f);
      unit.actorFlags=memory.readU8(0x004b2c50+slot*0x24+0x0d);
      unit.statusFlags=memory.readU8(0x004b2c50+slot*0x24+0x1e);
      unit.art=port.session.nativeUnitArtForActor({
        bytes:recordBytes.subarray(recordOffset,recordOffset+0x24)
      });
      unit.side=slot<35?'player':'enemy';
      unit.hidden=memory.readU8(0x004b2c50+slot*0x24+0x0c)!==2||unit.hp===0;
    }
    port.session.ensureNativeCharacterNameCache(0);
    const display=new Array(768).fill(0);
    for(let index=0;index<256;index++){
      display[index*3]=displayPalette[index*4+2]>>>4;
      display[index*3+1]=displayPalette[index*4+1]>>>4;
      display[index*3+2]=displayPalette[index*4]>>>4;
    }
    port.renderer.installNativeScenePalette([...palette],display);
    const record=(slot:number)=>{
      const offset=0x004b2c50+slot*0x24-memory.base;
      return {bytes:memory.bytes.subarray(offset,offset+0x24)};
    };
    port.session.clearNativeSelection(false);
    port.renderer.refresh();
    await new Promise(resolve=>setTimeout(resolve,100));
    port.renderer.syncNativeViewCamera();
    port.renderer.battlefieldRangeView.bytes[0x54]=8;
    port.renderer.battlefieldRangeView.bytes[0x55]=4;
    memory.writeU8(0x004b3d0d,6);
    port.renderer.draw();
    port.session.paintNativeTargetUnitInformation(
      record(targetSlot),4,sourceSlot,87,Uint8Array.from(nativePreRow)
    );
    const overlay=port.renderer.nativeBattleUnitInformationOverlay;
    if(!overlay)throw new Error('Native mode-four overlay is missing');
    port.renderer.draw();
    await new Promise(requestAnimationFrame);
    return {
      x:overlay.x,y:overlay.y,width:overlay.image.width,height:overlay.image.height,
      paintedPixels:overlay.paintedPixels,
      after:[...overlay.indices],pre:[...overlay.originalIndices],
      overlayPng:overlay.image.toDataURL()
    };
  },{
    palette:[...palette],displayPalette:[...displayPalette],
    actorRecords:[...actorRecords],characters:[...characters],mapView:[...mapView],
    sourceSlot:modeFourHpCase.sourceSlot,targetSlot:modeFourHpCase.targetSlot,
    nativePreRow:[...nativePreRow]
  });
  expect(result).toMatchObject({
    x:modeFourHpCase.x,y:modeFourHpCase.y,width:192,height:96
  });
  expect(result.paintedPixels).toBeGreaterThan(0);
  let rawDifferences=0,comparableDifferences=0,preDifferences=0;
  const rowDifferences=new Map<number,number>();
  for(let index=0;index<nativeRow.length;index++){
    if(result.after[index]!==nativeRow[index])rawDifferences++;
    if(result.pre[index]!==nativePreRow[index])preDifferences++;
    else if(result.after[index]!==nativeRow[index]){
      comparableDifferences++;
      const y=Math.floor(index/192);
      rowDifferences.set(y,(rowDifferences.get(y)??0)+1);
    }
  }
  writeFileSync(
    `test-results/unit-information-mode4-${modeFourHpCase.label}-web-row.png`,
    Buffer.from(result.overlayPng.split(',')[1]!,'base64')
  );
  writeFileSync(
    `test-results/unit-information-mode4-${modeFourHpCase.label}-web-after.bin`,Buffer.from(result.after)
  );
  writeFileSync(
    `test-results/unit-information-mode4-${modeFourHpCase.label}-web-pre.bin`,Buffer.from(result.pre)
  );
  writeFileSync(
    `test-results/unit-information-mode4-${modeFourHpCase.label}-diff.json`,
    JSON.stringify({
      status:comparableDifferences===0?'panel-exact':'open',
      rawDifferences,comparableDifferences,preDifferences,
      rowDifferences:Object.fromEntries(rowDifferences),
      native:`${capture}/unit-information-row-frame-00.bin`
    },null,2)
  );
  expect(comparableDifferences).toBe(0);
  expect(rawDifferences).toBe(0);
  expect(preDifferences).toBe(0);
});

// analysis/live-startup-20261103-054952: item 90 has type 0x40 and takes the
// native dual-MP restore branch instead of the item-87 normal-status branch.
const modeFourMpCases=[
  {label:'slot0',capture:'analysis/live-startup-20261103-054952',
    sourceSlot:0,targetSlot:3,x:432,y:248},
  {label:'slot3',capture:'analysis/live-startup-20261103-085446',
    sourceSlot:3,targetSlot:0,x:432,y:392}
] as const;
for(const modeFourMpCase of modeFourMpCases)test(
  `mode-four unit-information row matches MP ${modeFourMpCase.label}`,
  async({page})=>{
  test.setTimeout(180_000);
  const capture=modeFourMpCase.capture;
  const nativeRow=readFileSync(`${capture}/unit-information-row-frame-00.bin`);
  const nativePreRow=readFileSync(`${capture}/unit-information-row-pre.bin`);
  const palette=readFileSync(`${capture}/native-darkening-palette.bin`);
  const displayPalette=readFileSync(
    `${capture}/target-panel-runtime-palette.bin`
  );
  const actorRecords=readFileSync(
    `${capture}/row-mode4-snapshot-actor-records.bin`
  );
  const characters=readFileSync(
    `${capture}/row-mode4-snapshot-characters.bin`
  );
  const mapView=readFileSync(`${capture}/row-mode4-snapshot-map-view.bin`);
  await page.goto('/?arena=1&skipStory=1&debug=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:120_000}).toBe(true);
  await page.evaluate(async()=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv08${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);
  });
  await expect.poll(()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return Boolean(renderer.map?.complete&&renderer.scenePalette);
  }),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async({
    palette,displayPalette,actorRecords,characters,mapView,sourceSlot,targetSlot,
    nativePreRow
  })=>{
    const port=(window as any).nativePort;
    const memory=port.state.memory;
    const characterBytes=Uint8Array.from(characters);
    const recordBytes=Uint8Array.from(actorRecords);
    memory.bytes.set(characterBytes,0x004a1b68-memory.base);
    memory.bytes.set(recordBytes,0x004b2c50-memory.base);
    memory.bytes.set(Uint8Array.from(mapView),0x004b4250-memory.base);
    for(let slot=0;slot<115;slot++){
      const unit=port.state.units.find((candidate:any)=>candidate.slot===slot);
      if(!unit)continue;
      const recordOffset=slot*0x24;
      const recordView=new DataView(
        recordBytes.buffer,recordBytes.byteOffset+recordOffset,0x24
      );
      const unitId=recordView.getUint16(0,true);
      unit.unitId=unitId;
      unit.hp=recordView.getUint32(0x10,true);
      unit.mp=recordView.getUint32(0x14,true);
      unit.x=recordBytes[recordOffset+6]!;
      unit.y=recordBytes[recordOffset+7]!;
      const character=unitId*72;
      unit.maxHp=new DataView(
        characterBytes.buffer,characterBytes.byteOffset+character+0x1c,4
      ).getUint32(0,true);
      unit.maxMp=characterBytes[character+0x20]??0;
      unit.classId=characterBytes[character+0x2b]??unit.classId;
      unit.direction=memory.readU8(0x004b2c50+slot*0x24+0x0f);
      unit.actorFlags=memory.readU8(0x004b2c50+slot*0x24+0x0d);
      unit.statusFlags=memory.readU8(0x004b2c50+slot*0x24+0x1e);
      unit.art=port.session.nativeUnitArtForActor({
        bytes:recordBytes.subarray(recordOffset,recordOffset+0x24)
      });
      unit.side=slot<35?'player':'enemy';
      unit.hidden=memory.readU8(0x004b2c50+slot*0x24+0x0c)!==2||unit.hp===0;
    }
    port.session.ensureNativeCharacterNameCache(0);
    const display=new Array(768).fill(0);
    for(let index=0;index<256;index++){
      display[index*3]=displayPalette[index*4+2]>>>4;
      display[index*3+1]=displayPalette[index*4+1]>>>4;
      display[index*3+2]=displayPalette[index*4]>>>4;
    }
    port.renderer.installNativeScenePalette([...palette],display);
    const record=(slot:number)=>{
      const offset=0x004b2c50+slot*0x24-memory.base;
      return {bytes:memory.bytes.subarray(offset,offset+0x24)};
    };
    port.session.clearNativeSelection(false);
    port.renderer.refresh();
    await new Promise(resolve=>setTimeout(resolve,100));
    port.renderer.syncNativeViewCamera();
    port.renderer.battlefieldRangeView.bytes[0x54]=8;
    port.renderer.battlefieldRangeView.bytes[0x55]=4;
    memory.writeU8(0x004b3d0d,6);
    port.renderer.draw();
    port.session.paintNativeTargetUnitInformation(
      record(targetSlot),4,sourceSlot,90,Uint8Array.from(nativePreRow)
    );
    const overlay=port.renderer.nativeBattleUnitInformationOverlay;
    if(!overlay)throw new Error('Native mode-four MP-restore overlay is missing');
    port.renderer.draw();
    await new Promise(requestAnimationFrame);
    return {
      x:overlay.x,y:overlay.y,width:overlay.image.width,height:overlay.image.height,
      paintedPixels:overlay.paintedPixels,
      after:[...overlay.indices],pre:[...overlay.originalIndices],
      overlayPng:overlay.image.toDataURL()
    };
  },{
    palette:[...palette],displayPalette:[...displayPalette],
    actorRecords:[...actorRecords],characters:[...characters],mapView:[...mapView],
    sourceSlot:modeFourMpCase.sourceSlot,targetSlot:modeFourMpCase.targetSlot,
    nativePreRow:[...nativePreRow]
  });
  expect(result).toMatchObject({
    x:modeFourMpCase.x,y:modeFourMpCase.y,width:192,height:96
  });
  expect(result.paintedPixels).toBeGreaterThan(0);
  let rawDifferences=0,comparableDifferences=0,preDifferences=0;
  const rowDifferences=new Map<number,number>();
  for(let index=0;index<nativeRow.length;index++){
    if(result.after[index]!==nativeRow[index])rawDifferences++;
    if(result.pre[index]!==nativePreRow[index])preDifferences++;
    else if(result.after[index]!==nativeRow[index]){
      comparableDifferences++;
      const y=Math.floor(index/192);
      rowDifferences.set(y,(rowDifferences.get(y)??0)+1);
    }
  }
  writeFileSync(
    `test-results/unit-information-mode4-mp-restore-${modeFourMpCase.label}-web-row.png`,
    Buffer.from(result.overlayPng.split(',')[1]!,'base64')
  );
  writeFileSync(
    `test-results/unit-information-mode4-mp-restore-${modeFourMpCase.label}-web-after.bin`,
    Buffer.from(result.after)
  );
  writeFileSync(
    `test-results/unit-information-mode4-mp-restore-${modeFourMpCase.label}-web-pre.bin`,
    Buffer.from(result.pre)
  );
  writeFileSync(
    `test-results/unit-information-mode4-mp-restore-${modeFourMpCase.label}-diff.json`,
    JSON.stringify({
      status:comparableDifferences===0?'panel-exact':'open',
      rawDifferences,comparableDifferences,preDifferences,
      rowDifferences:Object.fromEntries(rowDifferences),
      native:`${capture}/unit-information-row-frame-00.bin`
    },null,2)
  );
  expect(comparableDifferences).toBe(0);
  expect(rawDifferences).toBe(0);
  expect(preDifferences).toBe(0);
});

const modeTwoCases:Array<{
  label:string;capture:string;sourceSlot:number;phase:number;
  nativeRowCapture?:string;rowFile?:string;requireRaw?:boolean;
  synchronizedPre?:boolean;preFile?:string;
}>=[
  {label:'slot0',capture:'analysis/live-startup-20261103-054219',
    sourceSlot:0,phase:7,synchronizedPre:true,requireRaw:true},
  {label:'slot3',capture:'analysis/live-startup-20261103-083735',
    sourceSlot:3,phase:6,synchronizedPre:true,requireRaw:true},
  {label:'slot3-full-loop',capture:'analysis/live-startup-20261103-083735',
    nativeRowCapture:'analysis/live-startup-20261103-101058',
    sourceSlot:3,phase:6,rowFile:'unit-information-row-frame-01.bin',
    requireRaw:true,synchronizedPre:true},
  {label:'slot3-full-loop-return1',
    capture:'analysis/live-startup-20261103-102117',
    sourceSlot:3,phase:6,rowFile:'unit-information-row-frame-01.bin',
    preFile:'unit-information-function-before.bin',
    requireRaw:true,synchronizedPre:true}
];
for(const modeTwoCase of modeTwoCases)test(
  `mode-two unit-information row matches ${modeTwoCase.label}`,
  async({page})=>{
  test.setTimeout(180_000);
  const capture=modeTwoCase.capture;
  const nativeRowCapture=modeTwoCase.nativeRowCapture??capture;
  const nativeRowFile=modeTwoCase.rowFile??'unit-information-row-frame-00.bin';
  const nativeRow=readFileSync(`${nativeRowCapture}/${nativeRowFile}`);
  if(modeTwoCase.nativeRowCapture){
    const directRow=readFileSync(
      `${capture}/unit-information-row-frame-00.bin`
    );
    expect(nativeRow.equals(directRow)).toBe(true);
  }
  const nativePreRow=readFileSync(
    `${capture}/${modeTwoCase.preFile??'unit-information-row-pre.bin'}`
  );
  const palette=readFileSync(`${capture}/native-darkening-palette.bin`);
  const displayPalette=readFileSync(
    `${capture}/target-panel-runtime-palette.bin`
  );
  const actorRecords=readFileSync(`${capture}/row-mode2-snapshot-actor-records.bin`);
  const characters=readFileSync(`${capture}/row-mode2-snapshot-characters.bin`);
  const mapView=readFileSync(`${capture}/row-mode2-snapshot-map-view.bin`);
  await page.goto('/?arena=1&skipStory=1&debug=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:120_000}).toBe(true);
  await page.evaluate(async()=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv08${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);
  });
  await expect.poll(()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return Boolean(renderer.map?.complete&&renderer.scenePalette);
  }),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async({
    palette,displayPalette,actorRecords,characters,mapView,sourceSlot,phase,
    synchronizedPre,nativePreRow
  })=>{
    const port=(window as any).nativePort;
    const memory=port.state.memory;
    const characterBytes=Uint8Array.from(characters);
    const recordBytes=Uint8Array.from(actorRecords);
    memory.bytes.set(characterBytes,0x004a1b68-memory.base);
    memory.bytes.set(recordBytes,0x004b2c50-memory.base);
    memory.bytes.set(Uint8Array.from(mapView),0x004b4250-memory.base);
    for(let slot=0;slot<115;slot++){
      const unit=port.state.units.find((candidate:any)=>candidate.slot===slot);
      if(!unit)continue;
      const recordOffset=slot*0x24;
      const recordView=new DataView(
        recordBytes.buffer,recordBytes.byteOffset+recordOffset,0x24
      );
      const unitId=recordView.getUint16(0,true);
      unit.unitId=unitId;
      unit.hp=recordView.getUint32(0x10,true);
      unit.mp=recordView.getUint32(0x14,true);
      unit.x=recordBytes[recordOffset+6]!;
      unit.y=recordBytes[recordOffset+7]!;
      const character=unitId*72;
      unit.maxHp=new DataView(
        characterBytes.buffer,characterBytes.byteOffset+character+0x1c,4
      ).getUint32(0,true);
      unit.maxMp=characterBytes[character+0x20]??0;
      unit.classId=characterBytes[character+0x2b]??unit.classId;
      unit.direction=memory.readU8(0x004b2c50+slot*0x24+0x0f);
      unit.actorFlags=memory.readU8(0x004b2c50+slot*0x24+0x0d);
      unit.statusFlags=memory.readU8(0x004b2c50+slot*0x24+0x1e);
      unit.art=port.session.nativeUnitArtForActor({
        bytes:recordBytes.subarray(recordOffset,recordOffset+0x24)
      });
      unit.side=slot<35?'player':'enemy';
      unit.hidden=memory.readU8(0x004b2c50+slot*0x24+0x0c)!==2||unit.hp===0;
    }
    port.session.ensureNativeCharacterNameCache(0);
    const display=new Array(768).fill(0);
    for(let index=0;index<256;index++){
      display[index*3]=displayPalette[index*4+2]>>>4;
      display[index*3+1]=displayPalette[index*4+1]>>>4;
      display[index*3+2]=displayPalette[index*4]>>>4;
    }
    port.renderer.installNativeScenePalette([...palette],display);
    const effectTable=await (await fetch(
      '/data/rules/native-effect-table.json'
    )).json() as {effects:Array<{effectId:number;runtimeHex:string}>};
    for(const effect of effectTable.effects){
      const offset=0x004af4c0+effect.effectId*0x46-memory.base;
      memory.bytes.set(Uint8Array.from(
        effect.runtimeHex.match(/../g)??[],value=>Number.parseInt(value,16)
      ),offset);
    }
    const record=(slot:number)=>{
      const offset=0x004b2c50+slot*0x24-memory.base;
      return {bytes:memory.bytes.subarray(offset,offset+0x24)};
    };
    port.session.clearNativeSelection(false);
    port.renderer.refresh();
    await new Promise(resolve=>setTimeout(resolve,100));
    port.renderer.syncNativeViewCamera();
    port.renderer.battlefieldRangeView.bytes[0x54]=8;
    port.renderer.battlefieldRangeView.bytes[0x55]=14;
    memory.writeU8(0x004b3d0d,phase);
    port.session.rng.state=250118218;
    port.renderer.draw();
    const magnitudeRngBefore=port.session.rng.state;
    port.session.paintNativeTargetUnitInformation(
      record(35),2,sourceSlot,38,
      synchronizedPre?Uint8Array.from(nativePreRow):undefined
    );
    const magnitudeRngAfter=port.session.rng.state;
    const overlay=port.renderer.nativeBattleUnitInformationOverlay;
    if(!overlay)throw new Error('Native mode-two overlay is missing');
    port.renderer.draw();
    await new Promise(requestAnimationFrame);
    return {
      x:overlay.x,y:overlay.y,width:overlay.image.width,height:overlay.image.height,
      paintedPixels:overlay.paintedPixels,
      after:[...overlay.indices],pre:[...overlay.originalIndices],
      glyphs:overlay.glyphTrace,texts:overlay.textTrace,
      magnitudeRngBefore,magnitudeRngAfter,
      overlayPng:overlay.image.toDataURL()
    };
  },{
    palette:[...palette],displayPalette:[...displayPalette],
    actorRecords:[...actorRecords],characters:[...characters],
    mapView:[...mapView],sourceSlot:modeTwoCase.sourceSlot,
    phase:modeTwoCase.phase,
    synchronizedPre:Boolean(modeTwoCase.synchronizedPre),
    nativePreRow:[...nativePreRow]
  });
  expect(result).toMatchObject({x:384,y:728,width:192,height:96});
  expect(result.paintedPixels).toBeGreaterThan(
    modeTwoCase.synchronizedPre?0:17_000
  );
  expect(result.magnitudeRngAfter).toBe(result.magnitudeRngBefore);
  let rawDifferences=0,comparableDifferences=0,preDifferences=0;
  const rowDifferences=new Map<number,number>();
  for(let index=0;index<nativeRow.length;index++){
    if(result.after[index]!==nativeRow[index])rawDifferences++;
    if(result.pre[index]!==nativePreRow[index])preDifferences++;
    else if(result.after[index]!==nativeRow[index]){
      comparableDifferences++;
      const y=Math.floor(index/192);
      rowDifferences.set(y,(rowDifferences.get(y)??0)+1);
    }
  }
  writeFileSync(
    `test-results/unit-information-mode2-${modeTwoCase.label}-web-row.png`,
    Buffer.from(result.overlayPng.split(',')[1]!,'base64')
  );
  writeFileSync(
    `test-results/unit-information-mode2-${modeTwoCase.label}-web-after.bin`,Buffer.from(result.after)
  );
  writeFileSync(
    `test-results/unit-information-mode2-${modeTwoCase.label}-web-pre.bin`,Buffer.from(result.pre)
  );
  writeFileSync(
    `test-results/unit-information-mode2-${modeTwoCase.label}-diff.json`,
    JSON.stringify({
      status:comparableDifferences===0?'panel-exact':'open',
      rawDifferences,comparableDifferences,preDifferences,
      rowDifferences:Object.fromEntries(rowDifferences),
      glyphs:result.glyphs,texts:result.texts,
      magnitudeRngBefore:result.magnitudeRngBefore,
      magnitudeRngAfter:result.magnitudeRngAfter,
      native:`${nativeRowCapture}/${nativeRowFile}`
    },null,2)
  );
  expect(comparableDifferences).toBe(0);
  if(modeTwoCase.requireRaw)expect(rawDifferences).toBe(0);
});

const modeTwoNameCases=[
  {label:'slot0',capture:'analysis/live-startup-20261103-053631',sourceSlot:0},
  {label:'slot3',capture:'analysis/live-startup-20261103-084350',sourceSlot:3}
] as const;
for(const modeTwoNameCase of modeTwoNameCases)test(
  `mode-two effect-name row matches ${modeTwoNameCase.label}`,
  async({page})=>{
  test.setTimeout(180_000);
  const capture=modeTwoNameCase.capture;
  const nativeRow=readFileSync(`${capture}/unit-information-row-frame-00.bin`);
  const nativePreRow=readFileSync(`${capture}/unit-information-row-pre.bin`);
  const palette=readFileSync(`${capture}/native-darkening-palette.bin`);
  const displayPalette=readFileSync(
    `${capture}/target-panel-runtime-palette.bin`
  );
  const actorRecords=readFileSync(`${capture}/row-mode2-snapshot-actor-records.bin`);
  const characters=readFileSync(`${capture}/row-mode2-snapshot-characters.bin`);
  const mapView=readFileSync(`${capture}/row-mode2-snapshot-map-view.bin`);
  await page.goto('/?arena=1&skipStory=1&debug=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:120_000}).toBe(true);
  await page.evaluate(async()=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv08${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);
  });
  await expect.poll(()=>page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return Boolean(renderer.map?.complete&&renderer.scenePalette);
  }),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async({
    palette,displayPalette,actorRecords,characters,mapView,sourceSlot,
    nativePreRow
  })=>{
    const port=(window as any).nativePort;
    const memory=port.state.memory;
    const characterBytes=Uint8Array.from(characters);
    const recordBytes=Uint8Array.from(actorRecords);
    memory.bytes.set(characterBytes,0x004a1b68-memory.base);
    memory.bytes.set(recordBytes,0x004b2c50-memory.base);
    memory.bytes.set(Uint8Array.from(mapView),0x004b4250-memory.base);
    for(let slot=0;slot<115;slot++){
      const unit=port.state.units.find((candidate:any)=>candidate.slot===slot);
      if(!unit)continue;
      const recordOffset=slot*0x24;
      const recordView=new DataView(
        recordBytes.buffer,recordBytes.byteOffset+recordOffset,0x24
      );
      const unitId=recordView.getUint16(0,true);
      unit.unitId=unitId;
      unit.hp=recordView.getUint32(0x10,true);
      unit.mp=recordView.getUint32(0x14,true);
      unit.x=recordBytes[recordOffset+6]!;
      unit.y=recordBytes[recordOffset+7]!;
      const character=unitId*72;
      unit.maxHp=new DataView(
        characterBytes.buffer,characterBytes.byteOffset+character+0x1c,4
      ).getUint32(0,true);
      unit.maxMp=characterBytes[character+0x20]??0;
      unit.classId=characterBytes[character+0x2b]??unit.classId;
      unit.direction=memory.readU8(0x004b2c50+slot*0x24+0x0f);
      unit.actorFlags=memory.readU8(0x004b2c50+slot*0x24+0x0d);
      unit.statusFlags=memory.readU8(0x004b2c50+slot*0x24+0x1e);
      unit.art=port.session.nativeUnitArtForActor({
        bytes:recordBytes.subarray(recordOffset,recordOffset+0x24)
      });
      unit.side=slot<35?'player':'enemy';
      unit.hidden=memory.readU8(0x004b2c50+slot*0x24+0x0c)!==2||unit.hp===0;
    }
    port.session.ensureNativeCharacterNameCache(0);
    const display=new Array(768).fill(0);
    for(let index=0;index<256;index++){
      display[index*3]=displayPalette[index*4+2]>>>4;
      display[index*3+1]=displayPalette[index*4+1]>>>4;
      display[index*3+2]=displayPalette[index*4]>>>4;
    }
    port.renderer.installNativeScenePalette([...palette],display);
    const effectTable=await (await fetch(
      '/data/rules/native-effect-table.json'
    )).json() as {effects:Array<{effectId:number;runtimeHex:string}>};
    for(const effect of effectTable.effects){
      const offset=0x004af4c0+effect.effectId*0x46-memory.base;
      memory.bytes.set(Uint8Array.from(
        effect.runtimeHex.match(/../g)??[],value=>Number.parseInt(value,16)
      ),offset);
    }
    const record=(slot:number)=>{
      const offset=0x004b2c50+slot*0x24-memory.base;
      return {bytes:memory.bytes.subarray(offset,offset+0x24)};
    };
    port.session.clearNativeSelection(false);
    port.renderer.refresh();
    await new Promise(resolve=>setTimeout(resolve,100));
    port.renderer.syncNativeViewCamera();
    port.renderer.battlefieldRangeView.bytes[0x54]=8;
    port.renderer.battlefieldRangeView.bytes[0x55]=14;
    memory.writeU8(0x004b3d0d,7);
    port.session.rng.state=249771421;
    port.renderer.draw();
    const magnitudeRngBefore=port.session.rng.state;
    port.session.paintNativeTargetUnitInformation(
      record(35),2,sourceSlot,37,Uint8Array.from(nativePreRow)
    );
    const magnitudeRngAfter=port.session.rng.state;
    const overlay=port.renderer.nativeBattleUnitInformationOverlay;
    if(!overlay)throw new Error('Native mode-two effect-name overlay is missing');
    port.renderer.draw();
    await new Promise(requestAnimationFrame);
    return {
      x:overlay.x,y:overlay.y,width:overlay.image.width,height:overlay.image.height,
      paintedPixels:overlay.paintedPixels,
      after:[...overlay.indices],pre:[...overlay.originalIndices],
      glyphs:overlay.glyphTrace,texts:overlay.textTrace,
      magnitudeRngBefore,magnitudeRngAfter,
      overlayPng:overlay.image.toDataURL()
    };
  },{
    palette:[...palette],displayPalette:[...displayPalette],
    actorRecords:[...actorRecords],characters:[...characters],
    mapView:[...mapView],sourceSlot:modeTwoNameCase.sourceSlot,
    nativePreRow:[...nativePreRow]
  });
  expect(result).toMatchObject({x:384,y:728,width:192,height:96});
  expect(result.paintedPixels).toBeGreaterThan(0);
  expect(result.magnitudeRngAfter).toBe(result.magnitudeRngBefore);
  let rawDifferences=0,comparableDifferences=0,preDifferences=0;
  const rowDifferences=new Map<number,number>();
  for(let index=0;index<nativeRow.length;index++){
    if(result.after[index]!==nativeRow[index])rawDifferences++;
    if(result.pre[index]!==nativePreRow[index])preDifferences++;
    else if(result.after[index]!==nativeRow[index]){
      comparableDifferences++;
      const y=Math.floor(index/192);
      rowDifferences.set(y,(rowDifferences.get(y)??0)+1);
    }
  }
  writeFileSync(
    `test-results/unit-information-mode2-effect-name-${modeTwoNameCase.label}-web-row.png`,
    Buffer.from(result.overlayPng.split(',')[1]!,'base64')
  );
  writeFileSync(
    `test-results/unit-information-mode2-effect-name-${modeTwoNameCase.label}-web-after.bin`,
    Buffer.from(result.after)
  );
  writeFileSync(
    `test-results/unit-information-mode2-effect-name-${modeTwoNameCase.label}-web-pre.bin`,
    Buffer.from(result.pre)
  );
  writeFileSync(
    `test-results/unit-information-mode2-effect-name-${modeTwoNameCase.label}-diff.json`,
    JSON.stringify({
      status:comparableDifferences===0?'panel-exact':'open',
      rawDifferences,comparableDifferences,preDifferences,
      rowDifferences:Object.fromEntries(rowDifferences),
      glyphs:result.glyphs,texts:result.texts,
      magnitudeRngBefore:result.magnitudeRngBefore,
      magnitudeRngAfter:result.magnitudeRngAfter,
      native:`${capture}/unit-information-row-frame-00.bin`
    },null,2)
  );
  expect(comparableDifferences).toBe(0);
  expect(rawDifferences).toBe(0);
  expect(preDifferences).toBe(0);
});

test('native canvas index recovery preserves exact unit-layer identity',async({page})=>{
  await page.goto('/?scenario=0&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const unit=port.state.units.find((candidate:any)=>
      !candidate.hidden&&candidate.hp>0
      &&renderer.nativeActorStatusClass(candidate)===2
    );
    if(!unit)throw new Error('Native index unit is missing');
    const x=unit.x*48-renderer.cameraX;
    const y=56+unit.y*48-renderer.cameraY;
    const exact=renderer.nativeIndexedUnitRegion(x,y,48,48);
    const recovered=renderer.nativeCanvasIndexRegion(x,y,48,48);
    let knownPixels=0,mismatches=0;
    for(let pixel=0;pixel<48*48;pixel++){
      if(!exact.known[pixel])continue;
      knownPixels++;
      if(recovered[pixel]!==exact.indices[pixel])mismatches++;
    }
    return{knownPixels,mismatches};
  });
  expect(result.knownPixels).toBeGreaterThan(0);
  expect(result.mismatches).toBe(0);
});

test('native save restore rebuilds every active roster actor',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(
    ()=>page.evaluate(()=>Boolean(
      (window as any).nativePort?.session?.openingComplete
    )),
    {timeout:30_000}
  ).toBe(true);
  const restored=await page.evaluate(async()=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv01${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);
    const object={bytes:new Uint8Array(0x3e91)};
    port.saveTools.nativeReadScenarioObject(object,e);
    const scenarioRecordBytesMatch=port.state.nativeScenarioRecords.every(
      (record:any,index:number)=>record.bytes.every(
        (value:number,offset:number)=>value===object.bytes[0x2044+index*0x40+offset]
      )
    );
    const originalRoundTrip=port.session.writeNativeScenarioObject(e);
    const originalRoundTripMismatch=originalRoundTrip.findIndex(
      (value:number,index:number)=>value!==e[index]
    );
    const record=port.state.nativeScenarioRecords[0].bytes;
    const originalByte=record[4];
    record[4]=originalByte^0x5a;
    const mutated=port.session.writeNativeScenarioObject(e);
    const mutatedObject={bytes:new Uint8Array(0x3e91)};
    port.saveTools.nativeReadScenarioObject(mutatedObject,mutated);
    const mutatedRecordByte=mutatedObject.bytes[0x2048];
    const tailMismatch=mutated.findIndex(
      (value:number,index:number)=>index>=2120&&value!==e[index]
    );
    record[4]=originalByte;
    const objectView=new DataView(
      object.bytes.buffer,object.bytes.byteOffset,object.bytes.byteLength
    );
    const loadedFlag=port.session.scriptFlags[600];
    const flagLoadMatches=loadedFlag===
      objectView.getUint32(0x38+600*4,true);
    port.session.scriptFlags[600]=7;
    const flagMutated=port.session.writeNativeScenarioObject(e);
    port.session.scriptFlags[600]=loadedFlag;
    const serializedFlag=new DataView(
      flagMutated.buffer,flagMutated.byteOffset,flagMutated.byteLength
    ).getUint32(2120+600*4,true);
    const occupancyLength=port.state.width*port.state.height;
    const expectedOccupancy=s.subarray(0x10c3,0x10c3+occupancyLength);
    const occupancyMismatch=port.state.occupancy.findIndex(
      (value:number,index:number)=>value!==expectedOccupancy[index]
    );
    return {
      units:port.state.units.length,mapId:port.state.mapId,
      turn:port.session.currentTurn,
      displayTurn:port.session.nativeHudTurn(),
      width:port.state.width,height:port.state.height,
      terrain:[...port.state.terrain],occupancyMismatch,
      scenarioRecords:port.state.nativeScenarioRecords?.length??0,
      scenarioLookup:Object.keys(port.session.scenarioLookup??{}).length,
      scenarioRecordBytesMatch,
      originalRoundTripMismatch,mutatedRecordByte,
      expectedMutatedRecordByte:originalByte^0x5a,tailMismatch,
      loadedFlag,flagLoadMatches,serializedFlag,
      active:port.state.units.filter((unit:any)=>!unit.hidden).length,
      hidden:port.state.units.filter((unit:any)=>unit.hidden).length,
      friendly:port.state.units.filter((unit:any)=>
        unit.side!=='enemy'&&unit.hidden===false
      ).length,
      names:port.state.units.filter((unit:any)=>
        unit.side!=='enemy'&&unit.hidden===false
      ).sort((first:any,second:any)=>first.unitId-second.unitId)
        .map((unit:any)=>unit.name)
    };
  });
  expect(restored).toMatchObject({
    units:95,active:51,hidden:44,friendly:15,mapId:41,turn:0,displayTurn:1,
    width:40,height:28,occupancyMismatch:-1,
    scenarioRecords:115,scenarioLookup:2,scenarioRecordBytesMatch:true,
    originalRoundTripMismatch:-1,tailMismatch:-1,
    flagLoadMatches:true,serializedFlag:7
  });
  expect(restored.terrain).toEqual(nativeMap(41).terrain.value);
  await expect.poll(
    ()=>page.evaluate(
      ()=>(window as any).nativePort.renderer.nativeBattleMapAsset
    ),
    {timeout:20_000}
  ).toBe('/assets/maps/battle-41.png');
  expect(restored.mutatedRecordByte).toBe(restored.expectedMutatedRecordByte);
  expect(restored.names).toEqual([
    '曹操','夏侯惇','张辽','曹彰','曹仁','曹丕','李典','曹洪',
    '典韦','貂蝉','刘晔','司马懿','荀彧',
    '郭嘉','荀攸'
  ]);
  await page.evaluate(()=>{
    (window as any).nativePort.renderer.setNativeSmallMapVisible(false);
  });
  const metrics=await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeViewMetrics()
  );
  const rosterPoint=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    let first=-1,last=-1;
    for(let x=0;x<640;x++){
      if(renderer.toolbarCommandAt(x,4)!==105)continue;
      if(first<0)first=x;
      last=x;
    }
    if(first<0)throw new Error('Missing toolbar command 105');
    return {x:(first+last+1)/2,y:4};
  });
  await page.mouse.move(
    metrics.rect.left+rosterPoint.x*metrics.rect.width/metrics.width,
    metrics.rect.top+rosterPoint.y*metrics.rect.height/metrics.height
  );
  await page.mouse.click(
    metrics.rect.left+rosterPoint.x*metrics.rect.width/metrics.width,
    metrics.rect.top+rosterPoint.y*metrics.rect.height/metrics.height
  );
  await expect.poll(
    ()=>page.evaluate(
      ()=>(window as any).nativePort.renderer.nativeToolbarDialogState()
    ),
    {timeout:10_000}
  ).not.toBeUndefined();
  const state=await page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeToolbarDialogState()
  );
  expect(state).toMatchObject({templateId:186,rowCount:15,rosterFriendly:true});
  expect(state.firstRosterRow).toMatchObject({
    unitId:0,name:'曹操',className:'霸王',level:39,experience:65,
    maxHp:317,maxMp:73
  });
  const enemyRadio=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const template=renderer.toolbarDialogTemplates.get(186);
    const rect=template.controls.find(
      (control:any)=>control.id===1043
    ).nativeRectPixels;
    const metrics=renderer.nativeViewMetrics();
    const [windowWidth,windowHeight]=template.nativeWindowPixels;
    const [borderX,borderY]=template.nativeClientOriginPixels;
    return {
      x:Math.trunc((metrics.width-windowWidth)/2)
        +borderX+rect[0]+rect[2]/2,
      y:Math.trunc((metrics.height-windowHeight)/2)
        +borderY+rect[1]+rect[3]/2
    };
  });
  await page.mouse.click(
    metrics.rect.left+enemyRadio.x*metrics.rect.width/metrics.width,
    metrics.rect.top+enemyRadio.y*metrics.rect.height/metrics.height
  );
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeToolbarDialogState()
  )).toMatchObject({rowCount:36,rosterFriendly:false});
});

test('story save load uses D/E and the native EEX route instead of S battle state',async({page})=>{
  test.setTimeout(150_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(String(error)));
  await page.goto('/?skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  await page.evaluate(skipPresentation=>{
    const port=(window as any).nativePort;
    port.dialogue.setSkipPresentation(skipPresentation);
    port.session.automationMode=skipPresentation;
  },process.env.NATIVE_S45_SKIP_PRESENTATION==='1');
  await page.evaluate(()=>document.querySelector<HTMLButtonElement>(
    '#load-battle'
  )!.click());
  await expect(page.locator('#save-dialog-title')).toHaveText(
    '\u8bfb\u53d6\u8fdb\u5ea6'
  );
  await page.locator('#save-slot-list button').nth(2).click();
  await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const accept=renderer.confirmView?.onAccept;
    if(!accept)throw new Error('Native load confirmation is missing');
    renderer.confirmView=undefined;
    renderer.draw();
    accept();
  });
  await expect(page.locator('#details')).toContainText('R_36.EEX');
  await expect(page.locator('#save-dialog')).toBeHidden();
  const loaded=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return {
      mapId:port.state.mapId,width:port.state.width,height:port.state.height,
      units:port.state.units.length,
      toolbar:{
        loaded:Boolean(port.renderer.toolbarImage),
        width:port.renderer.toolbarImage?.naturalWidth??0,
        height:port.renderer.toolbarImage?.naturalHeight??0,
        active:port.renderer.hudBattleActive
      },
      header:port.renderer.nativeBattleHeaderState(),
      dialogue:port.renderer.nativeDialogueState(),
      scenarioRecords:port.state.nativeScenarioRecords?.length??0,
      scenarioScriptPosition:(()=>{
        const bytes=port.session.nativeScenarioObject?.bytes;
        if(!bytes)return undefined;
        const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
        return {
          entryIndex:view.getInt32(4,true),
          byteOffset:view.getInt32(8,true)
        };
      })(),
      campaignMap:port.renderer.nativeCampaignMapState(),
      campaignObjects:port.renderer.nativeCampaignObjectState(),
      campaignMapPixel:[...port.renderer.campaignMap
        .getContext('2d').getImageData(300,200,1,1).data]
    };
  });
  const map=terrainIndex['53']!;
  expect(loaded).toMatchObject({
    mapId:53,width:map.width,height:map.height,units:0,
    toolbar:{
      loaded:true,width:expect.any(Number),height:expect.any(Number),
      active:true
    },
    header:{
      mapName:'\u590f\u4faf\u6e0a\u7684\u9057\u7269',
      turnName:'\u6c49\u4e2d  \u66f9\u64cd\u519b\u4e3b\u8425',
      active:true,storyHeaderLabels:true
    },
    scenarioRecords:115,
    scenarioScriptPosition:{entryIndex:1,byteOffset:819},
    campaignMap:{backgroundIndex:93,paletteIndex:93,width:640,height:400},
    campaignMapPixel:[160,32,16,255]
  });
  expect(loaded.campaignObjects).toMatchObject({requested:7,count:7});
  expect(loaded.dialogue).toBeUndefined();
  expect(loaded.campaignObjects.spawnResults).toHaveLength(7);
  expect(loaded.campaignObjects.spawnResults.every(
    (row:any)=>row.index<0x80
  )).toBe(true);
  expect(loaded.campaignObjects.records).toEqual([
    {index:4,identity:0x100f,x:44,y:52,depth:0,facing:1,type:15,
      screenX:248,screenY:168},
    {index:2,identity:0x100c,x:44,y:58,depth:0,facing:1,type:4,
      screenX:200,screenY:192},
    {index:1,identity:0x1001,x:44,y:64,depth:0,facing:1,type:204,
      screenX:152,screenY:216},
    {index:5,identity:0x1017,x:64,y:52,depth:0,facing:3,type:23,
      screenX:408,screenY:248},
    {index:6,identity:0x1013,x:64,y:58,depth:0,facing:3,type:19,
      screenX:360,screenY:272},
    {index:3,identity:0x1014,x:64,y:64,depth:0,facing:3,type:20,
      screenX:312,screenY:296},
    {index:0,identity:0x1000,x:54,y:80,depth:0,facing:0,type:202,
      screenX:104,screenY:320}
  ]);
  expect(loaded.width*loaded.height).toBeGreaterThan(0);
  expect(errors).toEqual([]);
  const loadedQueue=await page.evaluate(()=>
    (window as any).nativePort.session.nativeCampaignQueueState()
  );
  expect(loadedQueue.rows).toEqual(nativeSlot2Queue.rows);
  expect(loadedQueue).toMatchObject({
    baseAddress:Number.parseInt(nativeSlot2Queue.base,16),
    tableAddress:Number.parseInt(nativeSlot2Queue.table,16)
  });
  expect(loadedQueue.cursor).toMatchObject({
    opcode:45,bytes:nativeSlot2Queue.cursorBytes
  });
  const missingPmap=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    try{
      await port.renderer.loadNativeCampaignObjects(
        port.session.nativeEffectTable,9999,60,25
      );
      return '';
    }catch(error){
      return String(error);
    }
  });
  expect(missingPmap).toContain('Native PMAP 9999 is unavailable');
  await page.waitForTimeout(250);
  await page.screenshot({path:'test-results/native-story-slot2-web.png'});
  await page.locator('#battle').screenshot({
    path:'test-results/native-story-slot2-web-canvas.png'
  });
  const canvasBox=(await page.locator('#battle').boundingBox())!;
  await page.screenshot({
    path:'test-results/native-story-slot2-web-640x440.png',
    clip:{x:canvasBox.x,y:canvasBox.y,width:640,height:440}
  });
  // Captured parity frame is the native restored 640x440 client.
  await page.locator('.native-window-titlebar button').nth(1).click();
  await page.waitForTimeout(250);
  await page.locator('#battle').screenshot({
    path:'test-results/native-story-slot2-web-client.png'
  });
  const campaignBox=(await page.locator('#battle').boundingBox())!;
  const hoveredRecord=loaded.campaignObjects.records.find(
    (candidate:any)=>candidate.identity===0x1014
  );
  expect(hoveredRecord).toBeDefined();
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const address=0x004a1b68+0x14*0x48;
    const offset=address-port.state.memory.base;
    for(let index=0x37;index<0x48;index++){
      port.state.memory.bytes[offset+index]=0xcc;
    }
  });
  await page.mouse.move(
    campaignBox.x+(hoveredRecord.screenX+24)*campaignBox.width/640,
    campaignBox.y+(hoveredRecord.screenY+32)*campaignBox.height/440
  );
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.renderer.nativeCampaignEffectSelectionState()
  )).toMatchObject({
    selectedIndex:hoveredRecord.index,previousIndex:0,
    markerPointer:0x004a1b68+0x14*0x48+0x37,
    tooltip:{visible:false,text:''}
  });
  const nameCache=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const address=0x004a1b68+0x14*0x48;
    const offset=address-port.state.memory.base;
    const bytes=port.state.memory.bytes.subarray(offset+0x37,offset+0x48);
    const end=bytes.indexOf(0);
    return {
      name:new TextDecoder('gbk').decode(
        bytes.subarray(0,end<0?bytes.length:end)
      ),
      expected:port.renderer.nativeCampaignObjectName(0x1014),
      hasTerminator:end>=0&&end<=15
    };
  });
  expect(nameCache).toEqual({
    name:nameCache.expected,expected:nameCache.expected,hasTerminator:true
  });
  expect(await page.evaluate(()=>(
    window as any
  ).nativePort.renderer.nativeCursor.snapshot().mode)).toBe(1);
  await page.mouse.move(campaignBox.x+600,campaignBox.y+100);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.renderer.nativeCampaignEffectSelectionState()
  )).toMatchObject({
    selectedIndex:0xffff,markerPointer:0,tooltip:{visible:false}
  });
  expect(await page.evaluate(()=>(
    window as any
  ).nativePort.renderer.nativeCursor.snapshot().mode)).toBe(0);
  const runtimeEffect=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const before=port.renderer.nativeCampaignObjectState();
    const spawned=await port.renderer.spawnNativeEffectObject(
      18,30,30,0,1,17
    );
    const after=port.renderer.nativeCampaignObjectState();
    return {before,spawned,after};
  });
  expect(runtimeEffect.spawned).toMatchObject({
    identity:0x1012,allocated:true
  });
  expect(runtimeEffect.spawned.index).toBeLessThan(0x80);
  expect(runtimeEffect.after.requested).toBe(
    runtimeEffect.before.requested+1
  );
  expect(runtimeEffect.after.count).toBe(runtimeEffect.before.count+1);
  expect(runtimeEffect.after.records).toContainEqual(
    expect.objectContaining({identity:0x1012,facing:1})
  );
  const campaignBranches=[
    {identity:0x1014,branch:'1:1',offset:5015,opcode:20},
    {identity:0x1013,branch:'1:2',offset:5128,opcode:20},
    {identity:0x100f,branch:'1:4',offset:5290,opcode:20},
    {identity:0x1001,branch:'1:5',offset:5359,opcode:1},
    {identity:0x100c,branch:'1:6',offset:5492,opcode:1},
    {identity:0x1017,branch:'1:7',offset:5710,opcode:20}
  ];
  for(const target of campaignBranches){
    const record=loaded.campaignObjects.records.find(
      (candidate:any)=>candidate.identity===target.identity
    );
    expect(record,String(target.identity)).toBeDefined();
    if(!record)throw new Error(`Missing campaign identity ${target.identity}`);
    await page.mouse.move(
      campaignBox.x+(record.screenX+24)*campaignBox.width/640,
      campaignBox.y+(record.screenY+32)*campaignBox.height/440
    );
    // This sweep deliberately starts every otherwise mutually-exclusive EEX
    // branch from the same captured scene. Restore the native selection gate
    // and consumed marker between synthetic selections; a player traverses a
    // single branch and leaves the common word gated off after the commit.
    await page.evaluate(()=>{
      const memory=(window as any).nativePort.state.memory;
      memory.writeU16(0x004b0772,1);
      memory.writeU32(0x0049cee0,0);
    });
    const traceStart=await page.evaluate(()=>
      (window as any).nativePort.session.eexCommandTrace.length
    );
    await page.mouse.down();
    await expect.poll(()=>page.evaluate(()=>Boolean(
      (window as any).nativePort.renderer.nativeDialogueState()
    )),{timeout:30_000}).toBe(true);
    expect(await page.evaluate(()=>
      (window as any).nativePort.session.nativeCampaignBranchState()
    )).toMatchObject({
      row1Value:target.identity&0xfff,lastObjectIndex:record.index
    });
    const branchQueue=await page.evaluate(()=>
      (window as any).nativePort.session.nativeCampaignQueueState()
    );
    expect(branchQueue).toMatchObject({
      rowCount:8,rowBytes:Array(8).fill(0x20),
      row1Low16:target.identity&0xfff,row1Dword:target.identity&0xfff
    });
    expect(branchQueue.cursor).toMatchObject({
      offset:expect.any(Number),opcode:expect.any(Number)
    });
    expect(branchQueue.cursor.bytes).toHaveLength(0x20);
    const loop=await page.evaluate(()=>
      (window as any).nativePort.renderer.nativeEffectSelectionLoopState()
    );
    expect(loop).toMatchObject({
      sceneIdentity:target.identity&0xfff,result:2,yielded:false
    });
    expect(loop.calls[0]).toBe('426ba3');
    expect(loop.calls).toContain('4181dd');
    const branchTrace=await page.evaluate(start=>
      (window as any).nativePort.session.eexCommandTrace.slice(start),
    traceStart);
    expect(branchTrace).toContainEqual(expect.objectContaining({
      offset:target.offset,opcode:target.opcode
    }));
    await page.mouse.up();
    for(let step=0;step<5;step++){
      const visible=await page.evaluate(()=>Boolean(
        (window as any).nativePort.renderer.nativeDialogueState()
      ));
      if(!visible)break;
      await page.locator('#dialogue-next').click();
    }
    await expect.poll(()=>page.evaluate(()=>
      (window as any).nativePort.session.nativeCampaignBranchState()
        .executedBranches
    )).toContain(target.branch);
    if(target.branch==='1:1'){
      const completedTrace=await page.evaluate(start=>
        (window as any).nativePort.session.eexCommandTrace.slice(start),
      traceStart);
      expect(completedTrace).toContainEqual(expect.objectContaining({
        offset:5101,opcode:0
      }));
      expect(await page.evaluate(()=>({
        branches:(window as any).nativePort.session.nativeCampaignBranchState()
          .executedBranches,
        dialogue:(window as any).nativePort.renderer.nativeDialogueState()
      }))).toEqual({branches:['1:1'],dialogue:undefined});
      await expect.poll(()=>page.evaluate(()=>({
        busy:(window as any).nativePort.session.busy,
        restart:(window as any).nativePort.session.campaignRestartAtNextResume
      }))).toEqual({busy:false,restart:true});
      const restart=await page.evaluate(async()=>{
        const session=(window as any).nativePort.session;
        const start=session.eexCommandTrace.length;
        const resumed=await session.resumeNativeCampaignSave();
        return {
          resumed,
          branch:session.nativeCampaignBranchState(),
          trace:session.eexCommandTrace.slice(start).map((row:any)=>({
            offset:row.offset,opcode:row.opcode
          }))
        };
      });
      expect(restart.resumed).toBe(true);
      expect(restart.branch).toMatchObject({
        row1Value:0x14,commonFlags:0xf820
      });
      expect(restart.trace.slice(0,6)).toEqual([
        {offset:4884,opcode:2},
        {offset:4897,opcode:7},
        {offset:4899,opcode:0},
        {offset:4992,opcode:2},
        {offset:5005,opcode:45},
        {offset:5011,opcode:0}
      ]);
    }
  }
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.busy
  )).toBe(false);
  await page.evaluate(()=>{
    void (window as any).nativePort.session.selectNativeCampaignObject(
      0xffff,6
    );
  });
  await expect.poll(()=>page.evaluate(()=>({
    dialogue:(window as any).nativePort.renderer.nativeDialogueState(),
    state:(window as any).nativePort.session.nativeCampaignBranchState()
  }))).toMatchObject({
    dialogue:{speaker:'\u590f\u4faf\u6e0a'},
    state:{row1Value:6,lastObjectIndex:0xffff}
  });
  for(let step=0;step<5;step++){
    const visible=await page.evaluate(()=>Boolean(
      (window as any).nativePort.renderer.nativeDialogueState()
    ));
    if(!visible)break;
    await page.locator('#dialogue-next').click();
  }
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.nativeCampaignBranchState()
      .executedBranches
  )).toContain('1:3');
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.state.memory.writeU8(0x004ae4c0,1);
    void port.session.resumeNativeCampaignSave(true);
  });
  await expect.poll(()=>page.evaluate(()=>({
    dialogue:(window as any).nativePort.renderer.nativeDialogueState(),
    eventFlag:(window as any).nativePort.state.memory.readU8(0x004ae4c0),
    floating:(window as any).nativePort.renderer.nativeFloatingCommandsState()
      .windows.map((window:any)=>window.visible),
    error:(window as any).nativePort.session.nativeCampaignContinuationError
  }))).toMatchObject({
    dialogue:{speaker:'曹操',unitId:0,text:'出兵！'},
    eventFlag:0,floating:[true,true,true,true],error:undefined
  });
  await page.locator('#dialogue-next').click();
  expect(await page.evaluate(()=>({
    battleStarted:(window as any).nativePort.session.battleStarted,
    battleEnded:(window as any).nativePort.session.battleEnded,
    runtimeWord02:(window as any).nativePort.state.memory.readU16(
      0x004b0770+2
    ),
    partyLimit:(window as any).nativePort.state.memory.readU8(0x004b09ec),
    forced:Array.from({length:5},(_,index)=>
      (window as any).nativePort.state.memory.readU32(
        0x004b09f0+index*4
      )
    ),
    excluded:Array.from({length:5},(_,index)=>
      (window as any).nativePort.state.memory.readU32(
        0x004b0a04+index*4
      )
    ),
    floating:(window as any).nativePort.renderer.nativeFloatingCommandsState()
      .windows.map((window:any)=>window.visible)
  }))).toEqual({
    battleStarted:false,battleEnded:false,runtimeWord02:0,
    partyLimit:1,forced:[65535,65535,65535,65535,65535],
    excluded:[65535,65535,65535,65535,65535],
    floating:[false,false,false,false]
  });
  expect(errors).toEqual([]);
});

test('campaign saves select only predicate-matching native EEX branches',async({page})=>{
  test.setTimeout(180_000);
  await page.goto('/',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session
  )),{timeout:60_000}).toBe(true);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.nativeCharacterSourcesInitialized
  ),{timeout:60_000}).toBe(true);
  await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    // This test invokes the save loader directly. Mirror the native UI command
    // precondition by dismissing the startup transaction before slot loading.
    renderer.nativeStartupPresentationEnabled=false;
    renderer.hideNativeStartupPresentation();
    renderer.hideNativeMainMenu();
  });
  const scripts=Object.fromEntries([2,3,4,5,6,7,9].map(slot=>{
    const name={2:'R_36',3:'R_45',4:'R_43',5:'R_36',6:'R_01',7:'R_45',9:'R_02'}[slot]!;
    return[slot,Array.from(readFileSync(
      `public/assets/native-extracted/runtime-game/${name}.eex`
    ))];
  }));
  const results=await page.evaluate(async(scripts)=>{
    const port=(window as any).nativePort;
    port.dialogue.setSkipPresentation(true);
    const read=async(path:string)=>new Uint8Array(await (await fetch(path))
      .arrayBuffer());
    const rows:any[]=[];
    for(const slot of [2,3,4,5,6,7,9]){
      const id=String(slot).padStart(2,'0');
      const [d,e]=await Promise.all([
        read(`/assets/native-extracted/runtime-game/Sv${id}d.e5s`),
        read(`/assets/native-extracted/runtime-game/Sv${id}e.e5s`)
      ]);
      try{
        const route=await port.session.loadNativeCampaignSave(d,e,
          Uint8Array.from(scripts[slot]!),slot
        );
        const memory=port.state.memory;
        const actorTableEmpty=Array.from({length:0x73},(_,actorSlot)=>{
          const offset=0x004b2c50+actorSlot*0x24-memory.base;
          return memory.readU16(0x004b2c50+actorSlot*0x24)===0xffff
            &&memory.bytes.subarray(offset+2,offset+0x24)
              .every((value:number)=>value===0);
        }).every(Boolean);
        const storyActorsEmpty=memory.bytes
          .subarray(0x004b2b98-memory.base,0x004b2b98-memory.base+8*0x0c)
          .every((value:number)=>value===0);
        const scenarioObject=port.session.nativeScenarioObject;
        const scenarioObjectOffset=0x00492f90-memory.base;
        const scenarioObjectAliased=Boolean(scenarioObject)
          &&memory.bytes.subarray(
            scenarioObjectOffset,scenarioObjectOffset+0x3e91
          ).every((value:number,index:number)=>
            value===scenarioObject.bytes[index]
          );
        const resumed=await port.session.resumeNativeCampaignSave();
        const effectObjectIdentities=Array.from(
          {length:0x81},(_,index)=>{
            const address=0x0049cf68+index*0x40;
            const active=memory.readU16(address+0x28);
            return (active&0x8000)!==0
              ?memory.readU16(address+0x3a):undefined;
          }
        ).filter((identity:number|undefined):identity is number=>
          identity!==undefined
        );
        rows.push({
          slot,route,resumed,
          actorTableEmpty,storyActorsEmpty,
          scenarioObjectAliased,effectObjectIdentities,
          openingComplete:port.session.openingComplete,
          branchState:port.session.nativeCampaignBranchState(),
          unsupported:[...port.session.lastUnsupported],
          mapId:port.state.mapId,units:port.state.units.length,
          scenarioRecords:port.state.nativeScenarioRecords?.length??0,
          queue:port.session.nativeCampaignQueueState(),
          campaignObjects:port.renderer.nativeCampaignObjectState?.(),
          campaignMap:port.renderer.nativeCampaignMapState?.()
        });
      }catch(error){
        rows.push({slot,error:String(error)});
      }
    }
    return rows;
  },scripts);
  expect(results.map(row=>({
    slot:row.slot,script:row.route?.eventScriptName,
    resumed:row.resumed,openingComplete:row.openingComplete,
    unsupported:row.unsupported,
    actorTableEmpty:row.actorTableEmpty,storyActorsEmpty:row.storyActorsEmpty,
    units:row.units,scenarioRecords:row.scenarioRecords,error:row.error
  }))).toEqual([
    {slot:2,script:'R_36.EEX',resumed:false,openingComplete:false,unsupported:[],actorTableEmpty:true,storyActorsEmpty:true,units:0,scenarioRecords:115,error:undefined},
    {slot:3,script:'R_45.EEX',resumed:true,openingComplete:false,unsupported:[],actorTableEmpty:true,storyActorsEmpty:true,units:0,scenarioRecords:115,error:undefined},
    {slot:4,script:'R_43.EEX',resumed:true,openingComplete:false,unsupported:[],actorTableEmpty:true,storyActorsEmpty:true,units:0,scenarioRecords:115,error:undefined},
    {slot:5,script:'R_36.EEX',resumed:true,openingComplete:false,unsupported:[],actorTableEmpty:true,storyActorsEmpty:true,units:0,scenarioRecords:115,error:undefined},
    {slot:6,script:'R_01.EEX',resumed:true,openingComplete:false,unsupported:[],actorTableEmpty:true,storyActorsEmpty:true,units:0,scenarioRecords:115,error:undefined},
    {slot:7,script:'R_45.EEX',resumed:true,openingComplete:false,unsupported:[],actorTableEmpty:true,storyActorsEmpty:true,units:0,scenarioRecords:115,error:undefined},
    {slot:9,script:'R_02.EEX',resumed:false,openingComplete:false,unsupported:[],actorTableEmpty:true,storyActorsEmpty:true,units:0,scenarioRecords:115,error:undefined}
  ]);
  expect(results[0].branchState).toMatchObject({
    pendingScript:true,pendingProgram:false,segment:1,
    executedBranches:[],row1Value:0xffffffff,error:undefined
  });
  expect(results[0].branchState.unsupportedPredicates).toEqual([]);
  for(const [slot,table] of [
    [3,nativeSlot3Queue],[6,nativeSlot6Queue]
  ] as const){
    const queue=results.find(result=>result.slot===slot)?.queue;
    expect(queue,`slot ${slot}`).toMatchObject({
      baseAddress:Number.parseInt(table.base,16),
      tableAddress:Number.parseInt(table.table,16)
    });
    expect(queue.rows,`slot ${slot}`).toEqual(table.rows);
  }
  expect(results[0].campaignObjects).toMatchObject({requested:7,count:7});
  for(const row of results.filter(result=>result.route?.mode===2)){
    expect(row.campaignMap,`slot ${row.slot}`).toMatchObject({
      backgroundIndex:row.route.mapId+0x28,
      paletteIndex:row.route.mapId+0x28,
      width:640,height:400
    });
    expect(row.campaignObjects,`slot ${row.slot}`).toMatchObject({
      requested:7,count:7
    });
  }
  expect(results.find(result=>result.slot===5)?.campaignObjects.records)
    .toEqual([
      {index:4,identity:0x100f,x:44,y:52,depth:0,facing:1,type:15,
        screenX:248,screenY:168},
      {index:2,identity:0x100c,x:44,y:58,depth:0,facing:1,type:4,
        screenX:200,screenY:192},
      {index:1,identity:0x1001,x:44,y:64,depth:0,facing:1,type:204,
        screenX:152,screenY:216},
      {index:5,identity:0x1017,x:64,y:52,depth:0,facing:3,type:23,
        screenX:408,screenY:248},
      {index:6,identity:0x1013,x:64,y:58,depth:0,facing:3,type:19,
        screenX:360,screenY:272},
      {index:3,identity:0x1014,x:64,y:64,depth:0,facing:3,type:20,
        screenX:312,screenY:296},
      {index:0,identity:0x1000,x:54,y:80,depth:0,facing:0,type:202,
        screenX:104,screenY:320}
    ]);
  expect(results.find(result=>result.slot===9)?.campaignObjects)
    .toMatchObject({
      spawnResults:[
        {identity:0x1000,facing:0},{identity:0x1001,facing:1},
        {identity:0x1005,facing:1},{identity:0x100a,facing:1},
        {identity:0x1006,facing:3},{identity:0x100c,facing:3},
        {identity:0x100b,facing:3}
      ]
    });
  expect(results.find(result=>result.slot===9)?.campaignObjects.records
    .map((record:any)=>({
      identity:record.identity,x:record.x,y:record.y,
      depth:record.depth,facing:record.facing
    })))
    .toEqual(expect.arrayContaining([
      {identity:0x1000,x:49,y:66,depth:0,facing:0},
      {identity:0x1001,x:39,y:52,depth:0,facing:1},
      {identity:0x1005,x:39,y:46,depth:0,facing:1},
      {identity:0x100a,x:39,y:40,depth:0,facing:1},
      {identity:0x1006,x:60,y:52,depth:0,facing:3},
      {identity:0x100c,x:60,y:46,depth:0,facing:3},
      {identity:0x100b,x:60,y:40,depth:0,facing:3}
    ]));
  expect(results.every(row=>row.scenarioObjectAliased)).toBe(true);
  expect(results.find(row=>row.slot===5)?.effectObjectIdentities)
    .toEqual([
      0x1000,0x1001,0x100c,0x1014,0x100f,0x1017,0x1013
    ]);
  expect(await page.evaluate(()=>({
    partyVisible:(window as any).nativePort.session.nativePartySetupVisible,
    partyBounds:(window as any).nativePort.renderer.nativePartySetupBounds(),
    dialogue:(window as any).nativePort.renderer.nativeDialogueState()
  }))).toEqual({partyVisible:false,partyBounds:undefined,dialogue:undefined});
  const floating=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const state=renderer.nativeFloatingCommandsState();
    return {
      canvas:[renderer.canvas.width,renderer.canvas.height],
      anchor:[state.x,state.y],
      visible:state.windows.map((window:any)=>window.visible)
    };
  });
  expect(floating.anchor).toEqual(floating.canvas);
  expect(floating.visible).toEqual([true,true,true,true]);
  await page.screenshot({path:'test-results/native-story-slot9-web.png'});
  await page.waitForTimeout(2_000);
  await page.locator('#battle').screenshot({
    path:'test-results/native-story-slot9-web-canvas.png'
  });
  const slot9Client=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const canvas=document.createElement('canvas');
    canvas.width=640;canvas.height=440;
    canvas.getContext('2d')!.drawImage(
      renderer.canvas,0,0,640,440,0,0,640,440
    );
    return canvas.toDataURL('image/png');
  });
  writeFileSync(
    'test-results/native-story-slot9-web-640x440.png',
    Buffer.from(slot9Client.split(',')[1]!, 'base64')
  );
  const slot9FullCanvas=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    return {
      url:renderer.canvas.toDataURL('image/png'),
      state:renderer.nativeFloatingCommandsState()
    };
  });
  writeFileSync(
    'test-results/native-story-slot9-web-fullcanvas.png',
    Buffer.from(slot9FullCanvas.url.split(',')[1]!, 'base64')
  );
  await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    renderer.nativeWindowMaximized=false;
    renderer.syncNativeWindowSize();
  });
  await expect.poll(()=>page.evaluate(()=>{
    const canvas=(window as any).nativePort.renderer.canvas as HTMLCanvasElement;
    return [canvas.width,canvas.height];
  })).toEqual([640,440]);
  await page.evaluate(()=>(window as any).nativePort.renderer.draw());
  const pixelParity=await page.evaluate(async()=>{
    const renderer=(window as any).nativePort.renderer;
    const response=await fetch(
      '/analysis/live-startup-20261027-023413/window-40-2.png'
    );
    const bitmap=await createImageBitmap(await response.blob());
    const native=document.createElement('canvas');
    native.width=640;native.height=440;
    const nativeContext=native.getContext('2d')!;
    nativeContext.drawImage(bitmap,0,0);
    const webContext=renderer.canvas.getContext('2d')!;
    const countDiff=(first:ImageData,second:ImageData)=>{
      let count=0;
      for(let index=0;index<first.data.length;index+=4){
        if(first.data[index]!==second.data[index]
          ||first.data[index+1]!==second.data[index+1]
          ||first.data[index+2]!==second.data[index+2]
          ||first.data[index+3]!==second.data[index+3])count++;
      }
      return count;
    };
    const scene=countDiff(
      nativeContext.getImageData(0,40,640,350),
      webContext.getImageData(0,40,640,350)
    );
    const state=renderer.nativeFloatingCommandsState();
    const buttons=state.windows.map((window:any)=>{
      const nativeX=640-window.width*(window.index+1);
      return countDiff(
        nativeContext.getImageData(nativeX,390,window.width,window.height),
        webContext.getImageData(window.x,window.y,window.width,window.height)
      );
    });
    return {scene,buttons};
  });
  expect(pixelParity).toEqual({scene:0,buttons:[0,0,0,0]});
  const buttonPoints=await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const metrics=renderer.nativeViewMetrics();
    return renderer.nativeFloatingCommandsState().windows.map((window:any)=>({
      index:window.index,
      hit:renderer.nativeFloatingCommandAt(
        window.x+window.width/2,window.y+window.height/2
      ),
      x:metrics.rect.left
        +(window.x+window.width/2)*metrics.rect.width/metrics.width,
      y:metrics.rect.top
        +(window.y+window.height/2)*metrics.rect.height/metrics.height
    }));
  });
  expect(buttonPoints.map((point:any)=>point.hit)).toEqual([0,1,2,3]);
  for(const [index,resourceId] of [[0,329],[1,327],[2,328]]){
    await page.mouse.click(
      buttonPoints.find((point:any)=>point.index===index).x,
      buttonPoints.find((point:any)=>point.index===index).y
    );
    await expect.poll(()=>page.evaluate(
      ()=>(window as any).nativePort.renderer.nativeShopState()?.resourceId
    )).toBe(resourceId);
    await page.evaluate(()=>(window as any).nativePort.renderer.hideNativeShop());
  }
  await page.mouse.click(
    buttonPoints.find((point:any)=>point.index===3).x,
    buttonPoints.find((point:any)=>point.index===3).y
  );
  await expect.poll(()=>page.evaluate(()=>({
    visible:(window as any).nativePort.session.nativePartySetupVisible,
    bounds:(window as any).nativePort.renderer.nativePartySetupBounds()
  }))).toMatchObject({visible:true,bounds:{width:615,height:494}});
  const partyGeometry=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const metrics=renderer.nativeViewMetrics();
    const template=renderer.partySetupTemplate;
    const control=(id:number)=>template.controls.find(
      (entry:any)=>entry.id===id
    ).nativeRectPixels;
    const origin=template.nativeClientOriginPixels;
    const [width,height]=template.nativeWindowPixels;
    const left=(x:number,y:number)=>({
      x:metrics.rect.left
        +(Math.trunc((metrics.width-width)/2)+origin[0]+x)
          *metrics.rect.width/metrics.width,
      y:metrics.rect.top
        +(Math.trunc((metrics.height-height)/2)+origin[1]+y)
          *metrics.rect.height/metrics.height
    });
    const roster=control(1087);
    const confirm=control(1);
    const view=new DataView(port.session.partySetupState.bytes.buffer);
    const required=view.getUint32(0x110,true);
    const additions=Array.from({length:3},(_,offset)=>{
      const index=required+offset;
      return left(
        roster[0]+8+(index%7)*0x38+28,
        roster[1]+8+Math.floor(index/7)*0x48+32
      );
    });
    return {
      canConfirm:port.session.partySetupCanConfirm(),
      additions,
      confirm:left(
        confirm[0]+confirm[2]/2,confirm[1]+confirm[3]/2
      )
    };
  });
  if(!partyGeometry.canConfirm){
    for(const point of partyGeometry.additions){
      await page.mouse.click(point.x,point.y);
    }
  }
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.partySetupCanConfirm()
  )).toBe(true);
  await page.mouse.click(partyGeometry.confirm.x,partyGeometry.confirm.y);
  await expect.poll(()=>page.evaluate(()=>({
    visible:(window as any).nativePort.session.nativePartySetupVisible,
    floating:(window as any).nativePort.renderer.nativeFloatingCommandsState()
      .windows.map((window:any)=>window.visible),
    sortie:(window as any).nativePort.state.memory.readU8(0x004ae4c0),
    config:(window as any).nativePort.state.memory.readU16(0x004b0772)
  }))).toEqual({
    visible:false,floating:[false,false,false,false],
    sortie:0,config:0
  });
  expect(await page.evaluate(()=>(window as any).nativePort.session
    .nativeCampaignBranchState().executedBranches)).toContain('3:0');
});

test('slot 9 real identity 1006 commits native row 1 and R_02 branch 3/2',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session
  )),{timeout:60_000}).toBe(true);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.nativeCharacterSourcesInitialized
  ),{timeout:60_000}).toBe(true);
  await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    renderer.nativeStartupPresentationEnabled=false;
    renderer.hideNativeStartupPresentation();
    renderer.hideNativeMainMenu();
    (window as any).nativePort.dialogue.setSkipPresentation(true);
  });
  const setup=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const read=async(path:string)=>new Uint8Array(await (await fetch(path))
      .arrayBuffer());
    const [d,e,script]=await Promise.all([
      read('/assets/native-extracted/runtime-game/Sv09d.e5s'),
      read('/assets/native-extracted/runtime-game/Sv09e.e5s'),
      read('/assets/native-extracted/runtime-game/R_02.eex')
    ]);
    const route=await port.session.loadNativeCampaignSave(d,e,script,9);
    const resumed=await port.session.resumeNativeCampaignSave();
    const objects=port.renderer.nativeCampaignObjectState();
    const record=objects.records.find(
      (candidate:any)=>candidate.identity===0x1006
    );
    const metrics=port.renderer.nativeViewMetrics();
    const box=port.renderer.canvas.getBoundingClientRect();
    return {
      route,resumed,record,before:port.session.nativeCampaignBranchState(),
      point:{
        x:box.left+(record.screenX+24)*box.width/metrics.width,
        y:box.top+(record.screenY+32)*box.height/metrics.height
      }
    };
  });
  expect(setup.record).toMatchObject({
    identity:0x1006,index:4,x:60,y:52,screenX:376,screenY:232
  });
  expect(setup.route).toMatchObject({mode:2,mapId:21,eventScriptName:'R_02.EEX'});
  expect(setup.before).toMatchObject({row1Value:0xffffffff});
  await page.mouse.move(setup.point.x,setup.point.y);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.renderer.nativeCampaignEffectSelectionState()
  )).toMatchObject({selectedIndex:4});
  await page.mouse.down();
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.nativeCampaignBranchState()
  )).toMatchObject({
    row1Value:6,lastObjectIndex:4,pendingScript:true
  });
  await page.mouse.up();
  for(let step=0;step<30;step++){
    const complete=await page.evaluate(()=>{
      const session=(window as any).nativePort.session;
      return !session.busy&&session.eexCommandTrace.some(
        (row:any)=>row.offset===5852&&row.opcode===0
      );
    });
    if(complete)break;
    const visible=await page.evaluate(()=>Boolean(
      (window as any).nativePort.renderer.nativeDialogueState()
    ));
    if(visible)await page.locator('#dialogue-next').click();
    else await page.waitForTimeout(100);
  }
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.nativeCampaignBranchState()
  )).toMatchObject({row1Value:6,lastObjectIndex:4});
  await expect.poll(()=>page.evaluate(()=>(window as any).nativePort.session
    .eexCommandTrace.some((row:any)=>
      row.offset===5852&&row.opcode===0
    ))).toBe(true);
  expect(await page.evaluate(()=>{
    const session=(window as any).nativePort.session;
    const trace=session.eexCommandTrace;
    const start=trace.findIndex((row:any)=>
      row.offset===5674&&row.opcode===20
    );
    const end=trace.findIndex((row:any,index:number)=>
      index>start&&row.offset===5852&&row.opcode===0
    );
    return {
      branches:session.nativeCampaignBranchState().executedBranches,
      segment:trace.slice(start,end+1).map((row:any)=>({
        offset:row.offset,opcode:row.opcode
      }))
    };
  })).toEqual({
    branches:expect.arrayContaining(['3:2']),
    segment:[
      {offset:5674,opcode:20},
      {offset:5852,opcode:0}
    ]
  });
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.campaignRestartAtNextResume
  )).toBe(true);
  const restart=await page.evaluate(async()=>{
    const session=(window as any).nativePort.session;
    const start=session.eexCommandTrace.length;
    const resumed=await session.resumeNativeCampaignSave(true);
    return {
      resumed,
      branch:session.nativeCampaignBranchState(),
      segment:session.eexCommandTrace.slice(start).map((row:any)=>({
        offset:row.offset,opcode:row.opcode
      }))
    };
  });
  expect(restart.resumed).toBe(true);
  expect(restart.branch).toMatchObject({
    row1Value:6,commonFlags:0xf820,lastObjectIndex:4,
    unsupportedPredicates:[]
  });
  expect(restart.segment).toEqual([
    {offset:5479,opcode:2},
    {offset:5492,opcode:7},
    {offset:5494,opcode:0},
    {offset:5587,opcode:2},
    {offset:5600,opcode:45},
    {offset:5606,opcode:0},
    {offset:5651,opcode:2},
    {offset:5664,opcode:45},
    {offset:5670,opcode:0},
    {offset:5674,opcode:20},
    {offset:5852,opcode:0}
  ]);
});

test('slot 9 duplicate identities resolve the first active effect index',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session
  )),{timeout:60_000}).toBe(true);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.nativeCharacterSourcesInitialized
  ),{timeout:60_000}).toBe(true);
  const setup=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    renderer.nativeStartupPresentationEnabled=false;
    renderer.hideNativeStartupPresentation();
    renderer.hideNativeMainMenu();
    port.dialogue.setSkipPresentation(true);
    const read=async(path:string)=>new Uint8Array(await (await fetch(path))
      .arrayBuffer());
    const [d,e,script]=await Promise.all([
      read('/assets/native-extracted/runtime-game/Sv09d.e5s'),
      read('/assets/native-extracted/runtime-game/Sv09e.e5s'),
      read('/assets/native-extracted/runtime-game/R_02.eex')
    ]);
    await port.session.loadNativeCampaignSave(d,e,script,9);
    await port.session.resumeNativeCampaignSave();
    const duplicate=port.session.nativeEffectTable[5].bytes;
    new DataView(
      duplicate.buffer,duplicate.byteOffset,duplicate.byteLength
    ).setUint16(0x3a,0x1006,true);
    const record=renderer.campaignObjectInfo.records.find(
      (candidate:any)=>candidate.index===5
    );
    record.identity=0x1006;
    const metrics=renderer.nativeViewMetrics();
    const box=renderer.canvas.getBoundingClientRect();
    return {
      record,
      firstIdentity:new DataView(
        port.session.nativeEffectTable[4].bytes.buffer,
        port.session.nativeEffectTable[4].bytes.byteOffset
      ).getUint16(0x3a,true),
      duplicateIdentity:new DataView(
        duplicate.buffer,duplicate.byteOffset
      ).getUint16(0x3a,true),
      point:{
        x:box.left+(record.screenX+24)*box.width/metrics.width,
        y:box.top+(record.screenY+32)*box.height/metrics.height
      }
    };
  });
  expect(setup).toMatchObject({
    firstIdentity:0x1006,duplicateIdentity:0x1006,
    record:{index:5,identity:0x1006,screenX:424,screenY:208}
  });
  await page.mouse.move(setup.point.x,setup.point.y);
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.renderer.nativeCampaignEffectSelectionState()
  )).toMatchObject({selectedIndex:4});
  await page.mouse.down();
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.session.nativeCampaignBranchState()
  )).toMatchObject({row1Value:6,lastObjectIndex:4,pendingScript:true});
  await page.mouse.up();
});

test('standalone mode-4 R_01 save executes segment chain and enters S_01',async({page})=>{
  test.setTimeout(90_000);
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.goto('/?skipStory=1&mute=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:60_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    port.dialogue.setSkipPresentation(true);
    const read=async(path:string)=>new Uint8Array(await(await fetch(path))
      .arrayBuffer());
    const [d,e,script]=await Promise.all([
      read('/assets/native-extracted/runtime-game/Sv06d.e5s'),
      read('/assets/native-extracted/runtime-game/Sv06e.e5s'),
      read('/assets/native-extracted/runtime-game/R_01.eex')
    ]);
    const route=await port.session.loadNativeCampaignSave(d,e,script,6);
    const sceneTraceStart=port.session.eexCommandTrace.length;
    let resumed=false,error:string|undefined;
    try{resumed=await port.session.resumeNativeCampaignSave();}
    catch(value){error=String(value);}
    return{
      route,resumed,error,
      pending:port.session.nativeCampaignBranchState(),
      sources:port.renderer.hasNativeCampaignObjectSources(),
      selector:port.state.memory.readU8(0x004b0770+7),
      map:port.renderer.nativeCampaignMapState(),
      unsupported:port.session.lastUnsupported,
      openingComplete:port.session.openingComplete,
      sceneCommands:port.session.eexCommandTrace.slice(sceneTraceStart)
        .filter((row:any)=>row.opcode===39)
        .map((row:any)=>({
          offset:row.offset,opcode:row.opcode,parameters:row.parameters
        }))
    };
  });
  expect(result.route).toMatchObject({
    mode:4,mapId:1,eventSelector:2,eventScriptName:'R_01.EEX'
  });
  expect(result.resumed).toBe(true);
  expect(result.error).toBeUndefined();
  expect(result.pending).toMatchObject({
    pendingScript:true,pendingProgram:false,segment:7,
    executedBranches:['0:0','1:0','2:0','3:0','4:0','5:0','6:0'],
    row1Value:0xffffffff,unsupportedPredicates:[]
  });
  expect(result.openingComplete).toBe(false);
  expect(result.sources).toBe(true);
  expect(result.selector).toBe(2);
  expect(result.map).toMatchObject({
    backgroundIndex:61,paletteIndex:61,width:640,height:400
  });
  expect(result.sceneCommands).toEqual([
    {offset:115,opcode:39,parameters:[0,16,0xffff,0xffff,0xffff]},
    {offset:289,opcode:39,parameters:[1,0xffff,0,0xffff,0xffff]},
    {offset:723,opcode:39,parameters:[0,16,0xffff,0xffff,0xffff]},
    {offset:927,opcode:39,parameters:[2,0xffff,0xffff,9,0xffff]},
    {offset:4302,opcode:39,parameters:[0,16,0xffff,0xffff,0xffff]},
    {offset:4415,opcode:39,parameters:[2,0xffff,0xffff,39,0xffff]},
    {offset:12094,opcode:39,parameters:[1,0xffff,0,0xffff,0xffff]},
    {offset:12720,opcode:39,parameters:[0,16,0xffff,0xffff,0xffff]},
    {offset:12820,opcode:39,parameters:[2,0xffff,0xffff,21,0xffff]},
    {offset:16027,opcode:39,parameters:[2,0xffff,0xffff,54,0xffff]},
    {offset:19250,opcode:39,parameters:[1,0xffff,0,0xffff,0xffff]},
    {offset:19716,opcode:39,parameters:[2,0xffff,0xffff,54,0xffff]},
    {offset:20979,opcode:39,parameters:[2,0xffff,0xffff,21,0xffff]}
  ]);
  expect(result.unsupported).toEqual([]);
  expect(errors).toEqual([]);

  const nextScript=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    port.state.memory.writeU8(0x004ae4c0,1);
    const resumed=await port.session.resumeNativeCampaignSave(true);
    return{
      resumed,
      selector:port.state.memory.readU8(0x004b0770+7),
      battleStarted:port.session.battleStarted,
      battleEnded:port.session.battleEnded,
      mapId:port.state.mapId,
      width:port.state.width,height:port.state.height,
      transitions:port.session.scriptTransitionTrace,
      branch:port.session.nativeCampaignBranchState(),
      unsupported:port.session.lastUnsupported,
      error:port.session.nativeCampaignContinuationError
    };
  });
  expect(nextScript.selector).toBeGreaterThanOrEqual(3);
  expect(nextScript.transitions).toContainEqual(expect.objectContaining({
    selector:3,fileName:'S_01.EEX'
  }));
  expect(nextScript).toMatchObject({
    battleStarted:true,battleEnded:false,mapId:1
  });
  await expect.poll(()=>page.evaluate(()=>
    (window as any).nativePort.renderer.hudMapName
  )).toBe('\u6c5c\u6c34\u5173\u4e4b\u6218');
  expect(nextScript.error).toBeUndefined();
  expect(errors).toEqual([]);
});

test('slot 8 restore matches the live native actor and occupancy snapshot',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const restored=await page.evaluate(async()=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv08${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);

    const expected:Array<{
      slot:number;unitId:number;hp:number;mp:number;x:number;y:number;
    }>=[];
    for(let slot=0;slot<115;slot++){
      const offset=0x515+slot*26;
      if(s[offset+14]!==2)continue;
      const hp=s[offset+2]|(s[offset+3]<<8);
      if(hp<=0)continue;
      expected.push({
        slot,
        unitId:s[offset]|(s[offset+1]<<8),
        hp,
        mp:s[offset+4]|(s[offset+5]<<8),
        x:s[offset+8],y:s[offset+9]
      });
    }
    const actual=port.state.units
      .filter((unit:any)=>!unit.hidden&&unit.hp>0)
      .map((unit:any)=>({
        slot:unit.slot,unitId:unit.unitId&0xffff,hp:unit.hp,mp:unit.mp,
        x:unit.x,y:unit.y
      }))
      .sort((first:any,second:any)=>first.slot-second.slot);
    const cells=new Map<string,number[]>();
    for(const unit of actual){
      const key=`${unit.x},${unit.y}`;
      const slots=cells.get(key)??[];
      slots.push(unit.slot);
      cells.set(key,slots);
    }
    const duplicateCells=[...cells.entries()].filter(([,slots])=>slots.length>1);
    const occupancyLength=port.state.width*port.state.height;
    const expectedOccupancy=s.subarray(0x10c3,0x10c3+occupancyLength);
    const occupancyMismatch=port.state.occupancy.findIndex(
      (value:number,index:number)=>value!==expectedOccupancy[index]
    );
    return{
      expected,actual,units:port.state.units.length,
      hidden:port.state.units.filter((unit:any)=>unit.hidden).length,
      duplicateCells,occupancyMismatch,mapId:port.state.mapId,
      width:port.state.width,height:port.state.height,
      turn:port.session.currentTurn,
      mapReady:Boolean(
        port.renderer.map
        &&port.renderer.nativeBattleMapAsset
          ==='/assets/maps/battle-31.png'
      ),
      terrain:[...port.state.terrain],
      scenarioRecords:port.state.nativeScenarioRecords?.length??0
    };
  });
  expect(restored.actual).toEqual(restored.expected);
  expect(restored).toMatchObject({
    units:40,hidden:8,duplicateCells:[],occupancyMismatch:-1,
    mapId:31,width:20,height:32,turn:1,scenarioRecords:115,mapReady:true
  });
  expect(restored.terrain).toEqual(nativeMap(31).terrain.value);
});

test('captured S partitions decode with their own map, actors and occupancy',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/?skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const slots=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const results:any[]=[];
    for(let slot=0;slot<10;slot++){
      const suffix=String(slot).padStart(2,'0');
      const read=async(kind:string)=>new Uint8Array(await (await fetch(
        `/assets/native-extracted/runtime-game/Sv${suffix}${kind}.e5s`
      )).arrayBuffer());
      const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
      port.session.setNativeCommonData(d);
      port.session.readNativeCharacterData(d);
      await port.session.loadNativeBattleSave(s);
      port.session.loadNativeScenarioObject(e);

      const expected:any[]=[];
      for(let actorSlot=0;actorSlot<115;actorSlot++){
        const offset=0x515+actorSlot*26;
        const hp=s[offset+2]|(s[offset+3]<<8);
        if(s[offset+14]!==2||hp<=0)continue;
        expected.push({
          slot:actorSlot,
          unitId:s[offset]|(s[offset+1]<<8),
          hp,
          mp:s[offset+4]|(s[offset+5]<<8),
          x:s[offset+8],y:s[offset+9]
        });
      }
      const actual=port.state.units
        .filter((unit:any)=>!unit.hidden&&unit.hp>0)
        .map((unit:any)=>({
          slot:unit.slot,unitId:unit.unitId&0xffff,hp:unit.hp,mp:unit.mp,
          x:unit.x,y:unit.y
        }))
        .sort((first:any,second:any)=>first.slot-second.slot);
      expected.sort((first,second)=>first.slot-second.slot);
      const cells=new Set(actual.map((unit:any)=>`${unit.x},${unit.y}`));
      const occupancyLength=port.state.width*port.state.height;
      const expectedOccupancy=s.subarray(0x10c3,0x10c3+occupancyLength);
      const stateOffset=0x004b3d08-port.state.memory.base;
      const state=port.state.memory.bytes.subarray(stateOffset,stateOffset+0x508);
      const serializedState=s.subarray(0x23,0x23+1266);
      const expectedState=new Uint8Array(0x508);
      expectedState.set(serializedState.subarray(0,4),0);
      expectedState[4]=serializedState[10];
      expectedState[5]=serializedState[0x0b];
      expectedState[8]=serializedState[4];
      expectedState[0x0c]=serializedState[5];
      expectedState[0x0d]=serializedState[6];
      expectedState[0x0e]=serializedState[7];
      expectedState[0x0f]=serializedState[8];
      expectedState[0x11]=serializedState[9];
      expectedState[0x500]=serializedState[0x0c];
      expectedState[0x504]=serializedState[0x0d];
      expectedState[0x4fc]=serializedState[0x0e];
      expectedState[0x4fd]=serializedState[0x0f];
      expectedState.set(serializedState.subarray(0x10),0x19);
      const mappedStateOffsets=[
        ...Array.from({length:4},(_,index)=>index),
        4,
        ...Array.from({length:4},(_,index)=>8+index),
        0x0c,0x0d,0x0e,0x0f,0x11,
        0x4fc,0x4fd,0x4fe,0x4ff,
        0x500,0x501,0x502,0x503,0x504,0x505,0x506,0x507,
        ...Array.from({length:0xfa*5},(_,index)=>0x19+index)
      ];
      const stateMappedMismatches=mappedStateOffsets
        .filter(offset=>state[offset]!==expectedState[offset])
        .map(offset=>({
          offset,expected:expectedState[offset],actual:state[offset]
        }));
      const idlePhase=port.state.memory.readU8(0x004b3d08+5);
      const actorFieldMismatches:any[]=[];
      for(let actorSlot=0;actorSlot<115;actorSlot++){
        const sourceOffset=0x515+actorSlot*26;
        const runtimeAddress=0x004b2c50+actorSlot*0x24;
        const expectedFields={
          unitId:s[sourceOffset]|(s[sourceOffset+1]<<8),
          hp:s[sourceOffset+2]|(s[sourceOffset+3]<<8),
          mp:s[sourceOffset+4]|(s[sourceOffset+5]<<8),
          byte5:s[sourceOffset+7],
          x:s[sourceOffset+8],y:s[sourceOffset+9],
          status:s[sourceOffset+0x0e],
          flags:s[sourceOffset+0x0f],
          attackMode:s[sourceOffset+0x10],
          direction:s[sourceOffset+0x11]
        };
        const actualFields={
          unitId:port.state.memory.readU16(runtimeAddress),
          hp:port.state.memory.readU32(runtimeAddress+0x10),
          mp:port.state.memory.readU32(runtimeAddress+0x14),
          byte5:port.state.memory.readU8(runtimeAddress+5),
          x:port.state.memory.readU8(runtimeAddress+6),
          y:port.state.memory.readU8(runtimeAddress+7),
          status:port.state.memory.readU8(runtimeAddress+0x0c),
          flags:port.state.memory.readU8(runtimeAddress+0x0d),
          attackMode:port.state.memory.readU8(runtimeAddress+0x0e),
          direction:port.state.memory.readU8(runtimeAddress+0x0f)
        };
        if(JSON.stringify(actualFields)!==JSON.stringify(expectedFields)){
          actorFieldMismatches.push({slot:actorSlot,expectedFields,actualFields});
        }
      }
      const battleObjects:Array<{
        x:number;y:number;terrain:number;appearance:number
      }>=[];
      for(let entry=0;entry<0xfa;entry++){
        const offset=0x19+entry*5;
        const x=state[offset]??0xff;
        const y=state[offset+1]??0xff;
        const terrain=state[offset+2]??0;
        const appearance=state[offset+4]??0xff;
        if(
          x!==0xff&&y!==0xff&&x<port.state.width
          &&y<port.state.height&&appearance!==0xff
        )battleObjects.push({x,y,terrain,appearance});
      }
      const arts:number[]=[...new Set<number>(actual.map((unit:any)=>{
        const live=port.state.units.find((row:any)=>row.slot===unit.slot);
        return live?.art??-1;
      }))];
      results.push({
        slot,mapId:port.state.mapId,turn:port.session.currentTurn,
        turnLimit:port.session.turnLimit,
        serializedTurnLimit:s[0x23+3],
        width:port.state.width,
        height:port.state.height,active:actual.length,
        actorMatch:JSON.stringify(actual)===JSON.stringify(expected),
        actorFieldMismatches,
        stateMappedMismatches,
        idlePhase,expectedIdlePhase:s[0x23+0x0b],
        loadedIdlePhase:port.session.nativeBattleSaveLoadState()?.phase,
        duplicateCells:actual.length-cells.size,
        occupancyMismatch:port.state.occupancy.findIndex(
          (value:number,index:number)=>value!==expectedOccupancy[index]
        ),
        terrain:[...port.state.terrain],
        battleObjects,
        scenarioRecords:port.state.nativeScenarioRecords?.length??0,
        battleAsset:port.renderer.nativeBattleMapAsset,
        missingMovementImages:arts.filter(
          (art:number)=>!port.renderer.unitImages.has(art)
        ),
        missingRawMovement:arts.filter(
          (art:number)=>!port.renderer.rawMovementImages.has(art)
        )
      });
    }
    return results;
  });
  const expected=[
    [0,0,20,20,22,1],[1,41,40,28,51,0],[2,10,24,20,22,0],
    [3,43,32,40,31,8],[4,21,20,40,55,0],[5,42,24,24,44,0],
    [6,45,40,24,75,0],[7,5,24,24,24,4],[8,31,20,32,32,1],
    [9,25,20,32,31,1]
  ].map(row=>({
    slot:row[0],mapId:row[1],width:row[2],height:row[3],
    active:row[4],turn:row[5]
  }));
  for(const row of slots){
    const map=expected[row.slot]!;
    expect(row).toMatchObject({
      ...map,actorMatch:true,duplicateCells:0,occupancyMismatch:-1,
      actorFieldMismatches:[],
      stateMappedMismatches:[],
      turnLimit:row.serializedTurnLimit,
      loadedIdlePhase:row.expectedIdlePhase,
      scenarioRecords:115,missingMovementImages:[],missingRawMovement:[]
    });
    const expectedTerrain=[...nativeMap(map.mapId).terrain.value];
    for(const object of row.battleObjects){
      expectedTerrain[object.y*map.width+object.x]=object.terrain;
    }
    expect(
      row.terrain,
      `slot ${row.slot} map ${map.mapId} terrain`
    ).toEqual(expectedTerrain);
    expect(row.battleAsset).toMatch(
      new RegExp(`/battle-${String(map.mapId).padStart(2,'0')}\\.png$`)
    );
  }
});

test('opcode 83 area retirement writes status three and clears the mirror bit',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv08${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);
    const unit=port.state.units.find((row:any)=>
      row.unitId===235&&row.slot===49
    );
    if(!unit)throw new Error('Native unit 235 slot 49 is missing');
    const actor=0x004b2c50+unit.slot*0x24;
    const x=port.state.memory.readU8(actor+6);
    const y=port.state.memory.readU8(actor+7);
    const occupancyIndex=y*port.state.width+x;
    port.state.memory.writeU8(actor+0x0d,
      port.state.memory.readU8(actor+0x0d)|8);
    port.session.replayingS00Checkpoint=true;
    const initial={
      status:port.state.memory.readU8(actor+0x0c),
      flags:port.state.memory.readU8(actor+0x0d),
      occupancy:port.state.occupancy[occupancyIndex]
    };
    await port.session.eexEventHost().retireArea({
      kind:'area',left:x,top:y,right:x,bottom:y,
      directionFilter:6,param1:0,param2:0
    });
    return{
      slot:unit.slot,initial,
      status:port.state.memory.readU8(actor+0x0c),
      flags:port.state.memory.readU8(actor+0x0d),
      hidden:unit.hidden,
      occupancy:port.state.occupancy[occupancyIndex]
    };
  });
  expect(result).toEqual({
    slot:49,
    initial:{status:2,flags:8,occupancy:49},
    status:3,flags:0,hidden:true,occupancy:0xff
  });
});

test('scenario script flags round-trip through the native E partition',async({page})=>{
  test.setTimeout(60_000);
  await page.goto('/?skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const e=new Uint8Array(await (await fetch(
      '/assets/native-extracted/runtime-game/Sv08e.e5s'
    )).arrayBuffer());
    const port=(window as any).nativePort;
    port.session.loadNativeScenarioObject(e);
    const loaded=[port.session.scriptFlags[500],port.session.scriptFlags[600]];
    const loadedChoice=port.session.lastEexChoice;
    const loadedRuntimeOption=port.session.scenarioRuntimeOption203c;
    port.session.scriptFlags[600]=7;
    port.session.lastEexChoice=3;
    port.session.scenarioRuntimeOption203c=9;
    const encoded=port.session.writeNativeScenarioObject(e);
    port.session.loadNativeScenarioObject(encoded);
    return{
      loaded,loadedChoice,reloaded:port.session.scriptFlags[600],
      reloadedChoice:port.session.lastEexChoice,
      loadedRuntimeOption,reloadedRuntimeOption:
        port.session.scenarioRuntimeOption203c,
      encodedFlag:new DataView(
        encoded.buffer,encoded.byteOffset,encoded.byteLength
      ).getUint32(2120+600*4,true),
      encodedChoice:new DataView(
        encoded.buffer,encoded.byteOffset,encoded.byteLength
      ).getUint32(2120+0x800*4,true),
      encodedRuntimeOption:new DataView(
        encoded.buffer,encoded.byteOffset,encoded.byteLength
      ).getUint32(2120+0x800*4+4,true)
    };
  });
  expect(result).toEqual({
    loaded:[1,1],loadedChoice:2,loadedRuntimeOption:0,
    reloaded:7,reloadedChoice:3,reloadedRuntimeOption:9,
    encodedFlag:7,encodedChoice:3,encodedRuntimeOption:9
  });
});

test('slot 8 completes a full AI turn without overlap or stale occupancy',async({page})=>{
  test.setTimeout(120_000);
  // Sv08d routes through S_31.EEX. Starting from scenario 0 incorrectly runs
  // the S00 0x44D427 turn-reset branch after loading the battle save.
  await page.goto('/?scenario=31&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async(overlays)=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv08${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);
    port.session.currentSide='player';
    port.session.openingComplete=true;
    port.session.rng.state=68341296;
    const before=port.state.units
      .filter((unit:any)=>!unit.hidden&&unit.hp>0)
      .map((unit:any)=>`${unit.slot}:${unit.x},${unit.y}`)
      .sort();
    await port.session.endTurn();
    const active=port.state.units.filter(
      (unit:any)=>!unit.hidden&&unit.hp>0
    );
    const cells=new Map<string,number[]>();
    const badBounds:any[]=[];
    const badOccupancy:any[]=[];
    for(const unit of active){
      if(unit.x<0||unit.x>=port.state.width||unit.y<0
        ||unit.y>=port.state.height)badBounds.push({slot:unit.slot,x:unit.x,y:unit.y});
      const key=`${unit.x},${unit.y}`;
      cells.set(key,[...(cells.get(key)??[]),unit.slot]);
      const occupancy=port.state.occupancy[unit.y*port.state.width+unit.x];
      if(occupancy!==unit.slot)badOccupancy.push({
        slot:unit.slot,x:unit.x,y:unit.y,occupancy
      });
    }
    const duplicates=[...cells.entries()]
      .filter(([,slots])=>slots.length>1)
      .map(([cell,slots])=>({cell,slots}));
    return{
      before,
      after:active.map((unit:any)=>`${unit.slot}:${unit.x},${unit.y}`).sort(),
      activeActors:active.map((unit:any)=>({
        slot:unit.slot,unitId:unit.unitId&0xfff,hp:unit.hp,mp:unit.mp,
        x:unit.x,y:unit.y,flags:unit.actorFlags
      })).sort((first:any,second:any)=>first.slot-second.slot),
      active:active.length,turn:port.session.currentTurn,
      side:port.session.currentSide,seedRng:68341296,
      rng:port.session.rng.state,
      stateTurn:port.state.memory.readU8(0x004b3d08+2),
      weather:port.state.memory.readU8(0x004b3d08+4),
      badBounds,badOccupancy,duplicates
    };
  });
  writeFileSync(
    'test-results/native-slot8-end-turn-web.json',
    JSON.stringify(result,null,2)+'\n'
  );
  expect(result.turn).toBe(2);
  expect(result.side).toBe('player');
  expect(result.badBounds).toEqual([]);
  expect(result.badOccupancy).toEqual([]);
  expect(result.duplicates).toEqual([]);
  expect(result.stateTurn).toBe(result.turn);
  expect(result.weather).toBe(3);
  expect(result.active).toBeGreaterThan(0);
  expect(slot8EndTurn.sampleCount).toBe(51);
  expect(slot8EndTurn.uniqueActorFingerprints).toBe(1);
  expect(result.activeActors).toEqual(slot8EndTurn.active);
});

// analysis/live-startup-20261104-144823: seed 1804289383, 32 active actors,
// final RNG 236723988 and no duplicate/overlapping cells.
test('slot 8 no-action AI branch matches the alternate native seed',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/?scenario=31&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async seed=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv08${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);
    port.session.currentSide='player';
    port.session.openingComplete=true;
    port.session.rng.state=seed;
    await port.session.endTurn();
    const active=port.state.units.filter(
      (unit:any)=>!unit.hidden&&unit.hp>0
    );
    const cells=new Map<string,number[]>();
    const badBounds:any[]=[];
    const badOccupancy:any[]=[];
    for(const unit of active){
      if(unit.x<0||unit.x>=port.state.width||unit.y<0
        ||unit.y>=port.state.height)badBounds.push({slot:unit.slot,x:unit.x,y:unit.y});
      const key=`${unit.x},${unit.y}`;
      cells.set(key,[...(cells.get(key)??[]),unit.slot]);
      const occupancy=port.state.occupancy[unit.y*port.state.width+unit.x];
      if(occupancy!==unit.slot)badOccupancy.push({
        slot:unit.slot,x:unit.x,y:unit.y,occupancy
      });
    }
    return{
      activeActors:active.map((unit:any)=>({
        slot:unit.slot,unitId:unit.unitId&0xfff,hp:unit.hp,mp:unit.mp,
        x:unit.x,y:unit.y,flags:unit.actorFlags
      })).sort((first:any,second:any)=>first.slot-second.slot),
      active:active.length,turn:port.session.currentTurn,
      side:port.session.currentSide,seedRng:seed,
      rng:port.session.rng.state,
      stateTurn:port.state.memory.readU8(0x004b3d08+2),
      weather:port.state.memory.readU8(0x004b3d08+4),
      actorCommands:[...port.session.actorCommandTrace],
      inlineAttacks:[...port.session.nativeAiInlineAttackTrace],
      inlineEffects:[...port.session.nativeAiInlineEffectTrace],
      badBounds,badOccupancy,
      duplicates:[...cells.entries()]
        .filter(([,slots])=>slots.length>1)
        .map(([cell,slots])=>({cell,slots}))
    };
  },1804289383);
  writeFileSync(
    'test-results/native-slot8-no-action-end-turn-web.json',
    JSON.stringify(result,null,2)+'\n'
  );
  expect(result.turn).toBe(2);
  expect(result.side).toBe('player');
  expect(result.rng).toBe(236723988);
  expect(result.active).toBe(32);
  expect(result.activeActors).toEqual(slot8EndTurn.active);
  expect(result.badBounds).toEqual([]);
  expect(result.badOccupancy).toEqual([]);
  expect(result.duplicates).toEqual([]);
  expect(result.stateTurn).toBe(result.turn);
  expect(result.weather).toBe(3);
});

// analysis/live-startup-20261106-084416: seed 42424242 reaches a second
// no-movement terminal with zero-based turn 2, weather 3 and RNG 1443152643.
test('slot 8 sixth native seed AI matches the no-movement terminal',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/?scenario=31&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async seed=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv08${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);
    port.session.currentSide='player';
    port.session.openingComplete=true;
    port.session.rng.state=seed;
    await port.session.endTurn();
    const active=port.state.units.filter(
      (unit:any)=>!unit.hidden&&unit.hp>0
    );
    const cells=new Map<string,number[]>();
    const badBounds:any[]=[];
    const badOccupancy:any[]=[];
    for(const unit of active){
      if(unit.x<0||unit.x>=port.state.width||unit.y<0
        ||unit.y>=port.state.height)badBounds.push({slot:unit.slot,x:unit.x,y:unit.y});
      const key=`${unit.x},${unit.y}`;
      cells.set(key,[...(cells.get(key)??[]),unit.slot]);
      const occupancy=port.state.occupancy[unit.y*port.state.width+unit.x];
      if(occupancy!==unit.slot)badOccupancy.push({
        slot:unit.slot,x:unit.x,y:unit.y,occupancy
      });
    }
    return{
      activeActors:active.map((unit:any)=>({
        slot:unit.slot,unitId:unit.unitId&0xfff,hp:unit.hp,mp:unit.mp,
        x:unit.x,y:unit.y,flags:unit.actorFlags
      })).sort((first:any,second:any)=>first.slot-second.slot),
      active:active.length,turn:port.session.currentTurn,
      side:port.session.currentSide,seedRng:seed,
      rng:port.session.rng.state,
      stateTurn:port.state.memory.readU8(0x004b3d08+2),
      weather:port.state.memory.readU8(0x004b3d08+4),
      badBounds,badOccupancy,
      duplicates:[...cells.entries()]
        .filter(([,slots])=>slots.length>1)
        .map(([cell,slots])=>({cell,slots}))
    };
  },42424242);
  writeFileSync(
    'test-results/native-slot8-sixth-seed-end-turn-web.json',
    JSON.stringify(result,null,2)+'\n'
  );
  expect(result.turn).toBe(2);
  expect(result.side).toBe('player');
  expect(result.rng).toBe(1443152643);
  expect(result.active).toBe(32);
  expect(result.activeActors).toEqual(slot8EndTurn.active);
  expect(result.badBounds).toEqual([]);
  expect(result.badOccupancy).toEqual([]);
  expect(result.duplicates).toEqual([]);
  expect(result.stateTurn).toBe(result.turn);
  expect(result.weather).toBe(3);
});

// analysis/live-startup-20261106-085703: seed 42424242 continues from the
// no-movement terminal into a second confirmed command-109 settlement.
test('slot 8 sixth native seed AI replays two consecutive turns',async({page})=>{
  test.setTimeout(180_000);
  const captureRows=readFileSync(
    'analysis/live-startup-20261106-085703/events.jsonl','utf8'
  ).trim().split(/\r?\n/).map(line=>JSON.parse(line));
  const capturePayloads=captureRows.map(row=>row.payload??row);
  const firstNative=capturePayloads.find(
    row=>row.event==='post-load-command-snapshot'
  );
  const secondNative=capturePayloads.find(
    row=>row.event==='post-load-followup-command-snapshot'
  );
  const finalNative=[...capturePayloads].reverse().find(
    row=>row.event==='native-turn-state-final'
  );
  const actorKeys=['slot','unitId','x','y','hp','mp','flags'] as const;
  const expectedActors=(rows:any[])=>rows.map(row=>Object.fromEntries(
    actorKeys.map(key=>[key,row[key]])
  ));
  await page.goto('/?scenario=31&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async seed=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv08${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);
    port.session.currentSide='player';
    port.session.openingComplete=true;
    port.session.rng.state=seed;
    const snapshot=()=>{
      const active=port.state.units.filter(
        (unit:any)=>!unit.hidden&&unit.hp>0
      );
      const cells=new Map<string,number[]>();
      const badBounds:any[]=[];
      const badOccupancy:any[]=[];
      for(const unit of active){
        if(unit.x<0||unit.x>=port.state.width||unit.y<0
          ||unit.y>=port.state.height)badBounds.push({slot:unit.slot,x:unit.x,y:unit.y});
        const key=`${unit.x},${unit.y}`;
        cells.set(key,[...(cells.get(key)??[]),unit.slot]);
        const occupancy=port.state.occupancy[unit.y*port.state.width+unit.x];
        if(occupancy!==unit.slot)badOccupancy.push({
          slot:unit.slot,x:unit.x,y:unit.y,occupancy
        });
      }
      return{
        activeActors:active.map((unit:any)=>({
          slot:unit.slot,unitId:unit.unitId&0xfff,hp:unit.hp,mp:unit.mp,
          x:unit.x,y:unit.y,flags:unit.actorFlags
        })).sort((first:any,second:any)=>first.slot-second.slot),
        active:active.length,turn:port.session.currentTurn,
        stateTurn:port.state.memory.readU8(0x004b3d08+2),
        weather:port.state.memory.readU8(0x004b3d08+4),
        side:port.session.currentSide,rng:port.session.rng.state,
        occupancy:[...port.state.occupancy],badBounds,badOccupancy,
        duplicates:[...cells.entries()]
          .filter(([,slots])=>slots.length>1)
          .map(([cell,slots])=>({cell,slots}))
      };
    };
    await port.session.endTurn();
    const first=snapshot();
    await port.session.endTurn();
    const second=snapshot();
    return {seedRng:seed,first,second};
  },42424242);
  writeFileSync(
    'test-results/native-slot8-sixth-seed-two-turn-web.json',
    JSON.stringify(result,null,2)+'\n'
  );
  for(const turn of [result.first,result.second]){
    expect(turn.side).toBe('player');
    expect(turn.badBounds).toEqual([]);
    expect(turn.badOccupancy).toEqual([]);
    expect(turn.duplicates).toEqual([]);
    expect(turn.stateTurn).toBe(turn.turn);
  }
  expect(result.first).toMatchObject({turn:2,weather:3,rng:1443152643});
  expect(result.first.activeActors).toEqual(
    expectedActors(firstNative.active_actors)
  );
  expect(result.second).toMatchObject({
    turn:finalNative.state[2],weather:finalNative.weather,
    rng:finalNative.rng,active:38
  });
  expect(result.second.activeActors).toEqual(
    expectedActors(secondNative.active_actors)
  );
});

// analysis/live-startup-20261105-035814: seed 123456789 exercises a distinct
// acting/movement sequence from the two earlier slot-8 captures.
test('slot 8 matched-movement AI branch matches the third native seed',async({page})=>{
  test.setTimeout(180_000);
  await page.goto('/?scenario=31&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async seed=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv08${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);
    port.session.currentSide='player';
    port.session.openingComplete=true;
    port.session.rng.state=seed;
    await port.session.endTurn();
    const active=port.state.units.filter(
      (unit:any)=>!unit.hidden&&unit.hp>0
    );
    const cells=new Map<string,number[]>();
    const badBounds:any[]=[];
    const badOccupancy:any[]=[];
    for(const unit of active){
      if(unit.x<0||unit.x>=port.state.width||unit.y<0
        ||unit.y>=port.state.height)badBounds.push({slot:unit.slot,x:unit.x,y:unit.y});
      const key=`${unit.x},${unit.y}`;
      cells.set(key,[...(cells.get(key)??[]),unit.slot]);
      const occupancy=port.state.occupancy[unit.y*port.state.width+unit.x];
      if(occupancy!==unit.slot)badOccupancy.push({
        slot:unit.slot,x:unit.x,y:unit.y,occupancy
      });
    }
    return{
      activeActors:active.map((unit:any)=>({
        slot:unit.slot,unitId:unit.unitId&0xfff,hp:unit.hp,mp:unit.mp,
        x:unit.x,y:unit.y,flags:unit.actorFlags
      })).sort((first:any,second:any)=>first.slot-second.slot),
      active:active.length,turn:port.session.currentTurn,
      side:port.session.currentSide,seedRng:seed,
      rng:port.session.rng.state,
      stateTurn:port.state.memory.readU8(0x004b3d08+2),
      weather:port.state.memory.readU8(0x004b3d08+4),
      actorCommands:[...port.session.actorCommandTrace],
      inlineAttacks:[...port.session.nativeAiInlineAttackTrace],
      inlineEffects:[...port.session.nativeAiInlineEffectTrace],
      badBounds,badOccupancy,
      duplicates:[...cells.entries()]
        .filter(([,slots])=>slots.length>1)
        .map(([cell,slots])=>({cell,slots}))
    };
  },123456789);
  writeFileSync(
    'test-results/native-slot8-third-seed-end-turn-web.json',
    JSON.stringify(result,null,2)+'\n'
  );
  expect(result.turn).toBe(2);
  expect(result.side).toBe('player');
  expect(result.badBounds).toEqual([]);
  expect(result.badOccupancy).toEqual([]);
  expect(result.duplicates).toEqual([]);
  expect(result.stateTurn).toBe(result.turn);
  expect(result.weather).toBe(2);
  expect(result.rng).toBe(nativeSlot8ThirdSeedEndTurn.rng);
  expect(result.activeActors).toEqual(nativeSlot8ThirdSeedEndTurn.active);
});

// analysis/live-startup-20261105-063119: seed 987654321 reaches weather 4,
// covering a distinct RNG/weather terminal while retaining the full actor table.
test('slot 8 fifth native seed AI matches the weather-4 terminal',async({page})=>{
  test.setTimeout(180_000);
  await page.goto('/?scenario=31&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async seed=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv08${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);
    port.session.currentSide='player';
    port.session.openingComplete=true;
    port.session.rng.state=seed;
    await port.session.endTurn();
    const active=port.state.units.filter(
      (unit:any)=>!unit.hidden&&unit.hp>0
    );
    const cells=new Map<string,number[]>();
    const badBounds:any[]=[];
    const badOccupancy:any[]=[];
    for(const unit of active){
      if(unit.x<0||unit.x>=port.state.width||unit.y<0
        ||unit.y>=port.state.height)badBounds.push({slot:unit.slot,x:unit.x,y:unit.y});
      const key=`${unit.x},${unit.y}`;
      cells.set(key,[...(cells.get(key)??[]),unit.slot]);
      const occupancy=port.state.occupancy[unit.y*port.state.width+unit.x];
      if(occupancy!==unit.slot)badOccupancy.push({
        slot:unit.slot,x:unit.x,y:unit.y,occupancy
      });
    }
    return{
      activeActors:active.map((unit:any)=>({
        slot:unit.slot,unitId:unit.unitId&0xfff,hp:unit.hp,mp:unit.mp,
        x:unit.x,y:unit.y,flags:unit.actorFlags
      })).sort((first:any,second:any)=>first.slot-second.slot),
      active:active.length,turn:port.session.currentTurn,
      side:port.session.currentSide,seedRng:seed,
      rng:port.session.rng.state,
      stateTurn:port.state.memory.readU8(0x004b3d08+2),
      weather:port.state.memory.readU8(0x004b3d08+4),
      badBounds,badOccupancy,
      duplicates:[...cells.entries()]
        .filter(([,slots])=>slots.length>1)
        .map(([cell,slots])=>({cell,slots}))
    };
  },987654321);
  writeFileSync(
    'test-results/native-slot8-fifth-seed-end-turn-web.json',
    JSON.stringify(result,null,2)+'\n'
  );
  expect(result.turn).toBe(2);
  expect(result.side).toBe('player');
  expect(result.badBounds).toEqual([]);
  expect(result.badOccupancy).toEqual([]);
  expect(result.duplicates).toEqual([]);
  expect(result.stateTurn).toBe(result.turn);
  expect(result.weather).toBe(nativeSlot8FifthSeedEndTurn.weather);
  expect(result.rng).toBe(nativeSlot8FifthSeedEndTurn.rng);
  expect(result.activeActors).toEqual(nativeSlot8FifthSeedEndTurn.active);
});

test('slot 8 replays two consecutive native AI turns',async({page})=>{
  test.setTimeout(180_000);
  await page.goto('/?scenario=31&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async seed=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv08${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);
    port.session.currentSide='player';
    port.session.openingComplete=true;
    port.session.rng.state=seed;
    const snapshot=()=>{
      const active=port.state.units.filter(
        (unit:any)=>!unit.hidden&&unit.hp>0
      );
      const cells=new Map<string,number[]>();
      const badBounds:any[]=[];
      const badOccupancy:any[]=[];
      for(const unit of active){
        if(unit.x<0||unit.x>=port.state.width||unit.y<0
          ||unit.y>=port.state.height)badBounds.push({slot:unit.slot,x:unit.x,y:unit.y});
        const key=`${unit.x},${unit.y}`;
        cells.set(key,[...(cells.get(key)??[]),unit.slot]);
        const occupancy=port.state.occupancy[unit.y*port.state.width+unit.x];
        if(occupancy!==unit.slot)badOccupancy.push({
          slot:unit.slot,x:unit.x,y:unit.y,occupancy
        });
      }
      return{
        activeActors:active.map((unit:any)=>({
          slot:unit.slot,unitId:unit.unitId&0xfff,hp:unit.hp,mp:unit.mp,
          x:unit.x,y:unit.y,flags:unit.actorFlags
        })).sort((first:any,second:any)=>first.slot-second.slot),
        active:active.length,turn:port.session.currentTurn,
        stateTurn:port.state.memory.readU8(0x004b3d08+2),
        weather:port.state.memory.readU8(0x004b3d08+4),
        side:port.session.currentSide,rng:port.session.rng.state,
        occupancy:[...port.state.occupancy],
        setupHash:port.state.nativeScenarioRecords.reduce(
          (hash:number,record:any)=>{
            for(const value of record.bytes){
              hash^=value;
              hash=Math.imul(hash,0x01000193)>>>0;
            }
            return hash;
          },0x811c9dc5
        ),
        badBounds,badOccupancy,
        duplicates:[...cells.entries()]
          .filter(([,slots])=>slots.length>1)
          .map(([cell,slots])=>({cell,slots}))
      };
    };
    await port.session.endTurn();
    const first=snapshot();
    await port.session.endTurn();
    const second=snapshot();
    const savedS=port.session.patchNativeBattleSave(s);
    const savedD=d.slice();
    const savedE=port.session.writeNativeScenarioObject(e);
    port.session.writeNativeCommonData(savedD);
    port.session.writeNativeCharacterData(savedD);
    port.session.setNativeCommonData(savedD);
    port.session.readNativeCharacterData(savedD);
    await port.session.loadNativeBattleSave(savedS);
    port.session.loadNativeScenarioObject(savedE);
    port.session.currentSide='player';
    port.session.openingComplete=true;
    const roundTrip=snapshot();
    return {
      seedRng:seed,first,second,roundTrip,
      actorCommands:[...port.session.actorCommandTrace]
    };
  },68341296);
  writeFileSync(
    'test-results/native-slot8-two-turn-web.json',
    JSON.stringify(result,null,2)+'\n'
  );
  for(const turn of [result.first,result.second]){
    expect(turn.side).toBe('player');
    expect(turn.badBounds).toEqual([]);
    expect(turn.badOccupancy).toEqual([]);
    expect(turn.duplicates).toEqual([]);
    expect(turn.stateTurn).toBe(turn.turn);
  }
  expect(result.first.turn).toBe(2);
  expect(result.second.turn).toBe(3);
  expect(result.first.rng).toBe(nativeSlot8TwoTurn.first.rng);
  expect(result.first.weather).toBe(nativeSlot8TwoTurn.first.weather);
  expect(result.first.activeActors).toEqual(nativeSlot8TwoTurn.first.actors);
  expect(result.second.rng).toBe(nativeSlot8TwoTurn.second.rng);
  expect(result.second.weather).toBe(nativeSlot8TwoTurn.second.weather);
  expect(result.second.activeActors).toEqual(nativeSlot8TwoTurn.second.actors);
  expect(result.roundTrip).toMatchObject({
    turn:result.second.turn,stateTurn:result.second.stateTurn,
    weather:result.second.weather,rng:result.second.rng,
    active:result.second.active,occupancy:result.second.occupancy,
    setupHash:result.second.setupHash
  });
  expect(result.roundTrip.activeActors).toEqual(result.second.activeActors);
});

// analysis/live-startup-20261105-064421: the weather-4 seed continues into a
// second confirmed native turn with six reinforcements and RNG 638681367.
test('slot 8 fifth native seed AI replays two consecutive turns',async({page})=>{
  test.setTimeout(180_000);
  await page.goto('/?scenario=31&skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async seed=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv08${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);
    port.session.currentSide='player';
    port.session.openingComplete=true;
    port.session.rng.state=seed;
    const snapshot=()=>{
      const active=port.state.units.filter(
        (unit:any)=>!unit.hidden&&unit.hp>0
      );
      const cells=new Map<string,number[]>();
      const badBounds:any[]=[];
      const badOccupancy:any[]=[];
      for(const unit of active){
        if(unit.x<0||unit.x>=port.state.width||unit.y<0
          ||unit.y>=port.state.height)badBounds.push({slot:unit.slot,x:unit.x,y:unit.y});
        const key=`${unit.x},${unit.y}`;
        cells.set(key,[...(cells.get(key)??[]),unit.slot]);
        const occupancy=port.state.occupancy[unit.y*port.state.width+unit.x];
        if(occupancy!==unit.slot)badOccupancy.push({
          slot:unit.slot,x:unit.x,y:unit.y,occupancy
        });
      }
      return{
        activeActors:active.map((unit:any)=>({
          slot:unit.slot,unitId:unit.unitId&0xfff,hp:unit.hp,mp:unit.mp,
          x:unit.x,y:unit.y,flags:unit.actorFlags
        })).sort((first:any,second:any)=>first.slot-second.slot),
        active:active.length,turn:port.session.currentTurn,
        stateTurn:port.state.memory.readU8(0x004b3d08+2),
        weather:port.state.memory.readU8(0x004b3d08+4),
        side:port.session.currentSide,rng:port.session.rng.state,
        occupancy:[...port.state.occupancy],
        setupHash:port.state.nativeScenarioRecords.reduce(
          (hash:number,record:any)=>{
            for(const value of record.bytes){
              hash^=value;
              hash=Math.imul(hash,0x01000193)>>>0;
            }
            return hash;
          },0x811c9dc5
        ),
        badBounds,badOccupancy,
        duplicates:[...cells.entries()]
          .filter(([,slots])=>slots.length>1)
          .map(([cell,slots])=>({cell,slots}))
      };
    };
    await port.session.endTurn();
    const first=snapshot();
    await port.session.endTurn();
    const second=snapshot();
    const savedS=port.session.patchNativeBattleSave(s);
    const savedD=d.slice();
    const savedE=port.session.writeNativeScenarioObject(e);
    port.session.writeNativeCommonData(savedD);
    port.session.writeNativeCharacterData(savedD);
    port.session.setNativeCommonData(savedD);
    port.session.readNativeCharacterData(savedD);
    await port.session.loadNativeBattleSave(savedS);
    port.session.loadNativeScenarioObject(savedE);
    port.session.currentSide='player';
    port.session.openingComplete=true;
    const roundTrip=snapshot();
    return {
      seedRng:seed,first,second,roundTrip,
      actorCommands:[...port.session.actorCommandTrace]
    };
  },987654321);
  writeFileSync(
    'test-results/native-slot8-fifth-seed-two-turn-web.json',
    JSON.stringify(result,null,2)+'\n'
  );
  for(const turn of [result.first,result.second]){
    expect(turn.side).toBe('player');
    expect(turn.badBounds).toEqual([]);
    expect(turn.badOccupancy).toEqual([]);
    expect(turn.duplicates).toEqual([]);
    expect(turn.stateTurn).toBe(turn.turn);
  }
  expect(result.first.turn).toBe(2);
  expect(result.first.weather).toBe(nativeSlot8FifthSeedEndTurn.weather);
  expect(result.first.rng).toBe(nativeSlot8FifthSeedEndTurn.rng);
  expect(result.first.activeActors).toEqual(nativeSlot8FifthSeedEndTurn.active);
  expect(result.second.turn).toBe(3);
  expect(result.second.weather).toBe(3);
  expect(result.second.rng).toBe(638681367);
  expect(result.second.active).toBe(38);
  expect(result.roundTrip).toMatchObject({
    turn:result.second.turn,stateTurn:result.second.stateTurn,
    weather:result.second.weather,rng:result.second.rng,
    active:result.second.active,occupancy:result.second.occupancy,
    setupHash:result.second.setupHash
  });
  expect(result.roundTrip.activeActors).toEqual(result.second.activeActors);
});

test('slot 8 AI save dialog round-trips live two-turn state',async({page})=>{
  test.setTimeout(180_000);
  const clickConfirmAccept=async()=>{
    await expect.poll(()=>page.evaluate(()=>Boolean(
      (window as any).nativePort?.renderer?.confirmView?.onAccept
    )),{timeout:20_000}).toBe(true);
    const confirm=await page.evaluate(()=>
      (window as any).nativePort.renderer.nativeConfirmBounds()
    );
    const accept=confirm.buttons.find((button:any)=>button.id===6);
    const canvas=await page.locator('#battle').boundingBox();
    const metrics=await page.evaluate(()=>
      (window as any).nativePort.renderer.nativeViewMetrics()
    );
    if(!canvas||!accept)throw new Error('Native confirmation is missing');
    await page.mouse.click(
      canvas.x+accept.x*canvas.width/metrics.width,
      canvas.y+accept.y*canvas.height/metrics.height
    );
  };
  const snapshot=()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    const active=port.state.units.filter(
      (unit:any)=>!unit.hidden&&unit.hp>0
    );
    return {
      turn:port.session.currentTurn,
      stateTurn:port.state.memory.readU8(0x004b3d08+2),
      weather:port.state.memory.readU8(0x004b3d08+4),
      rng:port.session.rng.state,active:active.length,
      actors:active.map((unit:any)=>({
        slot:unit.slot,unitId:unit.unitId&0xfff,hp:unit.hp,mp:unit.mp,
        x:unit.x,y:unit.y,flags:unit.actorFlags
      })).sort((first:any,second:any)=>first.slot-second.slot),
      occupancy:[...port.state.occupancy],
      setupHash:port.state.nativeScenarioRecords.reduce(
        (hash:number,record:any)=>{
          for(const value of record.bytes){
            hash^=value;
            hash=Math.imul(hash,0x01000193)>>>0;
          }
          return hash;
        },0x811c9dc5
      ),
      setupSlots:port.state.nativeScenarioRecords.map((record:any)=>{
        let hash=0x811c9dc5;
        for(const value of record.bytes){
          hash^=value;
          hash=Math.imul(hash,0x01000193)>>>0;
        }
        return hash;
      })
    };
  });
  await page.goto('/?scenario=31&skipStory=1&chrome=1',{
    waitUntil:'domcontentloaded'
  });
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  await page.evaluate(async seed=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv08${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);
    port.session.currentSide='player';
    port.session.openingComplete=true;
    port.session.rng.state=seed;
  },987654321);
  // Sv08 decodes at battle state +0x01 == 6, so the visible toolbar command is
  // correctly gated by 0x44EEC5. This case tests save/load, not that UI path;
  // use the same direct end-turn setup as the fixed-seed state tests.
  await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    port.session.battleStarted=true;
    await port.session.endTurn();
  });
  await expect.poll(()=>page.evaluate(()=>{
    const session=(window as any).nativePort.session;
    return {turn:session.currentTurn,busy:session.inTransition};
  }),{timeout:60_000}).toEqual({turn:2,busy:false});
  await page.evaluate(()=> (window as any).nativePort.session.endTurn());
  await expect.poll(()=>page.evaluate(()=>{
    const session=(window as any).nativePort.session;
    return {turn:session.currentTurn,busy:session.inTransition};
  }),{timeout:60_000}).toEqual({turn:3,busy:false});
  const before=await snapshot();
  // This fixture mutates the decoded session directly instead of traversing
  // the application loader. Re-run the normal status callback before testing
  // toolbar save availability.
  await page.evaluate(()=> (window as any).nativePort.session.onChange());
  await expect(page.locator('#save-battle')).toBeEnabled();
  await page.locator('#save-battle').evaluate(
    (button:HTMLButtonElement)=>button.click()
  );
  await expect(page.locator('#save-dialog')).toBeVisible();
  await page.locator('#save-slot-list button[data-save-slot="0"]').click();
  await clickConfirmAccept();
  await expect.poll(()=>page.evaluate(()=>
    Boolean(localStorage.getItem('native-port:Sv00'))
  ),{timeout:20_000}).toBe(true);
  const savedSetupSlots=await page.evaluate(()=>{
    const stored=JSON.parse(localStorage.getItem('native-port:Sv00')!);
    const binary=atob(stored.e);
    const source=Uint8Array.from(binary,value=>value.charCodeAt(0));
    const object={bytes:new Uint8Array(0x3e91)};
    (window as any).nativePort.saveTools.nativeReadScenarioObject(
      object,source
    );
    return Array.from({length:0x73},(_,slot)=>{
      let hash=0x811c9dc5;
      for(const value of object.bytes.subarray(
        0x2044+slot*0x40,0x2044+(slot+1)*0x40
      )){
        hash^=value;
        hash=Math.imul(hash,0x01000193)>>>0;
      }
      return hash;
    });
  });
  expect(savedSetupSlots).toEqual(before.setupSlots);
  await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const accept=renderer.confirmView?.onAccept;
    renderer.confirmView=undefined;
    renderer.draw();
    accept?.();
  });
  await page.goto('/?scenario=31&skipStory=1&chrome=1',{
    waitUntil:'domcontentloaded'
  });
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  await page.locator('#load-battle').evaluate(
    (button:HTMLButtonElement)=>button.click()
  );
  await expect(page.locator('#save-dialog')).toBeVisible();
  await page.locator('#save-slot-list button[data-save-slot="0"]').click();
  await clickConfirmAccept();
  await expect(page.locator('#details')).toContainText('读取完成',{
    timeout:60_000
  });
  await expect.poll(()=>page.evaluate(()=>{
    const port=(window as any).nativePort;
    return {
      complete:Boolean(port?.session?.openingComplete),
      busy:Boolean(port?.session?.inTransition),
      turn:port?.session?.currentTurn
    };
  }),{timeout:60_000}).toEqual({
    complete:true,busy:false,turn:before.turn
  });
  const after=await snapshot();
  expect(after).toMatchObject({
    turn:before.turn,stateTurn:before.stateTurn,
    weather:before.weather,active:before.active
  });
  expect(after.actors).toEqual(before.actors);
  expect(after.occupancy).toEqual(before.occupancy);
  expect(after.setupSlots).toEqual(before.setupSlots);
});

// Deterministic native run: seed 68341296 is installed immediately before the
// end-turn command. The 34 samples contain 8 ordered state fingerprints.
test('slot 1 AI turn matches the native post-turn actor state',async({page})=>{
  test.setTimeout(180_000);
  await page.goto('/?skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(async()=>{
    const complete=await page.evaluate(()=>Boolean(
      (window as any).nativePort?.session?.openingComplete
    ));
    if(!complete){
      const next=page.locator('#dialogue-next');
      if(await next.isVisible().catch(()=>false)){
        await next.click({timeout:2_000}).catch(()=>{});
      }
    }
    return complete;
  },{timeout:90_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv01${kind}.e5s`
    )).arrayBuffer());
    const [s,d,e]=await Promise.all([read('s'),read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    await port.session.loadNativeBattleSave(s);
    port.session.loadNativeScenarioObject(e);
    const scenarioScript=new Uint8Array(await (await fetch(
      '/assets/native-extracted/runtime-game/S_41.eex'
    )).arrayBuffer());
    port.session.scenarioId=41;
    port.session.battleScript=scenarioScript;
    port.session.currentSide='player';
    port.session.openingComplete=true;
    port.session.rng.state=68341296;
    const rotationBefore=port.state.memory.readU8(0x004b4238);
    const nativeNextUnits=Array.from({length:5},()=>
      port.session.nativeNextActionableUnitSlot()
    );
    const rotationAfter=port.state.memory.readU8(0x004b4238);
    port.state.memory.writeU8(0x004b3d09,6);
    let commandStateDuringEnemy:number|undefined;
    let rngAfterEnemy:number|undefined;
    const aiRendererSequence:string[]=[];
    const prepareAiCursor=port.renderer.prepareNativeAiCursor.bind(port.renderer);
    port.renderer.prepareNativeAiCursor=()=>{
      aiRendererSequence.push('cursor');prepareAiCursor();
    };
    const sendAiLeftButtonUp=port.renderer.sendNativeAiLeftButtonUp.bind(
      port.renderer
    );
    port.renderer.sendNativeAiLeftButtonUp=()=>{
      aiRendererSequence.push('mouse-up');sendAiLeftButtonUp();
    };
    const refreshUnitCell=port.renderer.refreshNativeUnitCell.bind(port.renderer);
    port.renderer.refreshNativeUnitCell=(record:any)=>{
      aiRendererSequence.push('unit-refresh');refreshUnitCell(record);
    };
    const movementOverlaps:any[]=[];
    const animatePath=port.renderer.animatePath.bind(port.renderer);
    port.renderer.animatePath=async(
      unit:any,path:number[],onStep:Function
    )=>animatePath(unit,path,(x:number,y:number,direction:number)=>{
      onStep(x,y,direction);
      const cells=new Map<string,number[]>();
      for(const row of port.state.units){
        if(row.hidden||row.hp<=0)continue;
        const key=`${row.x},${row.y}`;
        cells.set(key,[...(cells.get(key)??[]),row.slot]);
      }
      for(const [cell,slots] of cells){
        if(slots.length>1)movementOverlaps.push({cell,slots});
      }
    });
    const phaseTransitions:any[]=[];
    const beginPhase=port.renderer.beginNativeBattlePhaseTransition.bind(
      port.renderer
    );
    port.renderer.beginNativeBattlePhaseTransition=(
      hatch:number,columns:number,rows:number
    )=>{
      phaseTransitions.push({hatch,columns,rows});
      beginPhase(hatch,columns,rows);
    };
    const runAiSide=port.session.runAiSide.bind(port.session);
    port.session.runAiSide=async(side:string)=>{
      if(side==='enemy')commandStateDuringEnemy=port.state.memory.readU8(
        0x004b3d09
      );
      const completed=await runAiSide(side);
      if(side==='enemy')rngAfterEnemy=port.session.rng.state;
      return completed;
    };
    const trace:any[]=[];
    const attack=port.session.runNativeAttackRounds.bind(port.session);
    port.session.runNativeAttackRounds=async(actor:any,target:any)=>{
      const before={actorHp:actor.hp,targetHp:target.hp,targetMp:target.mp};
      const result=await attack(actor,target);
      trace.push({kind:'attack',actor:actor.slot,target:target.slot,before,
        after:{actorHp:actor.hp,targetHp:target.hp,targetMp:target.mp},result});
      return result;
    };
    const strategy=port.session.executeNativeStrategy.bind(port.session);
    port.session.executeNativeStrategy=async(effectId:number,targetSlot:number)=>{
      const target=port.state.units.find((unit:any)=>unit.slot===targetSlot);
      const before=target?{hp:target.hp,mp:target.mp}:undefined;
      const result=await strategy(effectId,targetSlot);
      trace.push({kind:'strategy',effectId,target:targetSlot,before,
        after:target?{hp:target.hp,mp:target.mp}:undefined,result});
      return result;
    };
    const generate=(port.session as any).generateNativeAttackResults.bind(port.session);
    port.session.generateNativeAttackResults=(
      context:any,owner:any,target:any,...rest:any[]
    )=>{
      const result=generate(context,owner,target,...rest);
      const damage=(offset:number)=>context.bytes[offset]
        |(context.bytes[offset+1]<<8)|(context.bytes[offset+2]<<16)
        |(context.bytes[offset+3]<<24);
      trace.push({kind:'generated',actor:owner.slot,target:target.slot,
        slots:Array.from(context.bytes.subarray(0x10,0x14)),
        hp:damage(0x84),mp:damage(0x254),result:damage(0x604),
        rngAfter:port.session.rng.state});
      return result;
    };
    const writeback=(port.session as any).writebackNativeAttack.bind(port.session);
    port.session.writebackNativeAttack=(context:any,owner:any,target:any)=>{
      const before={ownerHp:owner.hp,ownerMp:owner.mp,targetHp:target.hp,targetMp:target.mp};
      writeback(context,owner,target);
      trace.push({kind:'writeback',actor:owner.slot,target:target.slot,before,
        after:{ownerHp:owner.hp,ownerMp:owner.mp,targetHp:target.hp,targetMp:target.mp}});
    };
    await port.session.endTurn();
    const active=port.state.units.filter(
      (unit:any)=>!unit.hidden&&unit.hp>0
    );
    const cells=new Map<string,number[]>();
    const badOccupancy:any[]=[];
    for(const unit of active){
      const key=`${unit.x},${unit.y}`;
      cells.set(key,[...(cells.get(key)??[]),unit.slot]);
      const occupancy=port.state.occupancy[unit.y*port.state.width+unit.x];
      if(occupancy!==unit.slot)badOccupancy.push({
        slot:unit.slot,x:unit.x,y:unit.y,occupancy
      });
    }
    return{
      activeActors:active.map((unit:any)=>({
        slot:unit.slot,unitId:unit.unitId&0xfff,hp:unit.hp,mp:unit.mp,
        x:unit.x,y:unit.y,flags:unit.actorFlags
      })).sort((first:any,second:any)=>first.slot-second.slot),
      actionOrder:active.map((unit:any)=>[
        unit.slot,
        port.state.memory.readU8(0x004b2c50+unit.slot*0x24+0x0b)
      ]).sort((first:any,second:any)=>first[0]-second[0]),
      turn:port.session.currentTurn,side:port.session.currentSide,
      nativeNextUnits,rotationBefore,rotationAfter,
      aiRendererSequence,
      movementOverlaps,
      phaseTransitions,
      phaseMetrics:port.renderer.nativeViewMetrics(),
      nativeAiUnsupportedLeaves:[...port.session.nativeAiUnsupportedLeaves],
      nativeAiDeferredLeaves:[...port.session.nativeAiDeferredLeaves],
      nativeAiPresentationBoundaries:[
        ...port.session.nativeAiPresentationBoundaries
      ],
      nativeAiMouseGateTrace:[...port.session.nativeAiMouseGateTrace],
      nativeAiInlineAttackTrace:[
        ...port.session.nativeAiInlineAttackTrace
      ],
      nativeAiDefaultUnitInformationTrace:[
        ...port.session.nativeAiDefaultUnitInformationTrace
      ],
      nativeAiActionUnitInformationTrace:[
        ...port.session.nativeAiActionUnitInformationTrace
      ],
      selectionTriplet:[...(port.session.nativeBattleSelectionObject.get(3)??[])],
      commandStateDuringEnemy,
      commandStateAfterTurn:port.state.memory.readU8(0x004b3d09),
      statePrefix:Array.from(port.state.memory.bytes.subarray(
        0x004b3d08-port.state.memory.base,
        0x004b3d08-port.state.memory.base+32
      )).map(value=>(value as number).toString(16).padStart(2,'0')).join(''),
      stateCore:{
        map:port.state.memory.readU8(0x004b3d08),
        command:port.state.memory.readU8(0x004b3d08+1),
        turn:port.state.memory.readU8(0x004b3d08+2),
        scenarioByte:port.state.memory.readU8(0x004b3d08+3),
        sidePass:port.state.memory.readU8(0x004b3d08+0x10)
      },
      scenarioBranches:[...port.session.executedScenarioBranches],
      scenarioUnsupported:[...port.session.scenarioEventUnsupported],
      coordinateHit:port.session.eexEventHost().evaluate({
        opcode:37,parameters:[
          {value:port.state.units.find((unit:any)=>unit.slot===0).unitId},
          {value:port.state.units.find((unit:any)=>unit.slot===0).x},
          {value:port.state.units.find((unit:any)=>unit.slot===0).y}
        ]
      } as any),
      coordinateMiss:port.session.eexEventHost().evaluate({
        opcode:37,parameters:[
          {value:port.state.units.find((unit:any)=>unit.slot===0).unitId},
          {value:0xffff},{value:0xffff}
        ]
      } as any),
      configByte64Hit:port.session.eexEventHost().evaluate({
        opcode:64,parameters:[{
          value:port.state.memory.readU8(0x004b3d08+0x10)
        }]
      } as any),
      configByte64Miss:port.session.eexEventHost().evaluate({
        opcode:64,parameters:[{
          value:port.state.memory.readU8(0x004b3d08+0x10)^0xff
        }]
      } as any),
      finalRng:port.session.rng.state,
      weather:port.state.memory.readU8(0x004b3d0c),
      rngAfterEnemy,
      turnTwoEquals:port.session.eexEventHost().evaluate({
        opcode:63,parameters:[{value:2},{value:2}]
      } as any),
      turnTwoLessThanThree:port.session.eexEventHost().evaluate({
        opcode:63,parameters:[{value:3},{value:1}]
      } as any),
      trace,
      badOccupancy,
      duplicates:[...cells.entries()]
        .filter(([,slots])=>slots.length>1)
        .map(([cell,slots])=>({cell,slots}))
    };
  });
  expect(slot1EndTurn.sampleCount).toBe(34);
  expect(slot1EndTurn.uniqueActorFingerprints).toBe(8);
  expect(result.turn).toBe(2);
  expect(result.side).toBe('player');
  expect(result.nativeNextUnits).toEqual([3,5,6,7,8]);
  expect(result.rotationBefore).toBe(0);
  expect(result.rotationAfter).toBe(5);
  expect(result.commandStateDuringEnemy).toBe(6);
  expect(result.aiRendererSequence[0]).toBe('cursor');
  expect(result.aiRendererSequence).toContain('mouse-up');
  expect(result.aiRendererSequence).toContain('unit-refresh');
  expect(result.movementOverlaps).toEqual([]);
  expect(result.phaseTransitions.map((row:any)=>row.hatch)).toEqual([
    0x2d,0x2d,0x3f,0x2d
  ]);
  expect(new Set(result.phaseTransitions.map((row:any)=>row.columns)))
    .toEqual(new Set([
      Math.trunc(result.phaseMetrics.battlefieldWidth/0x30)
    ]));
  expect(new Set(result.phaseTransitions.map((row:any)=>row.rows)))
    .toEqual(new Set([
      Math.trunc(result.phaseMetrics.battlefieldHeight/0x30)
    ]));
  // 0x4064F1 now executes inline; unit-detail raster and 0x42C646 pacing are
  // explicit presentation boundaries rather than unsupported AI leaf calls.
  expect(result.nativeAiUnsupportedLeaves).toEqual([]);
  expect(result.nativeAiDeferredLeaves).toEqual([]);
  expect(result.nativeAiInlineAttackTrace.length).toBeGreaterThan(0);
  expect(result.nativeAiPresentationBoundaries).toEqual([]);
  expect(result.nativeAiDefaultUnitInformationTrace.length)
    .toBeGreaterThan(0);
  expect(result.nativeAiActionUnitInformationTrace)
    .toContainEqual(expect.arrayContaining([1]));
  expect(result.nativeAiMouseGateTrace.length).toBeGreaterThan(0);
  expect(result.nativeAiMouseGateTrace.every((action:number)=>action===0)).toBe(true);
  expect(result.selectionTriplet).toHaveLength(12);
  expect(result.commandStateAfterTurn).toBe(0);
  expect(result.statePrefix.slice(0,10)).toBe('2900011e02');
  expect(result.stateCore).toEqual({
    map:41,command:0,turn:1,scenarioByte:30,sidePass:2
  });
  expect(result.rngAfterEnemy).toBe(3720083770);
  expect(result.finalRng).toBe(735377899);
  expect(result.weather).toBe(2);
  expect(result.turnTwoEquals).toBe(true);
  expect(result.turnTwoLessThanThree).toBe(true);
  expect(result.scenarioUnsupported).toEqual([]);
  expect(result.coordinateHit).toBe(true);
  expect(result.coordinateMiss).toBe(false);
  expect(result.configByte64Hit).toBe(true);
  expect(result.configByte64Miss).toBe(false);
  expect(result.badOccupancy).toEqual([]);
  expect(result.duplicates).toEqual([]);
  expect(result.activeActors).toEqual(slot1EndTurn.active);
  expect(result.actionOrder).toEqual(slot1ActionOrder);
});

test('turn weather display changes play the centered native MEFF transition',async({page})=>{
  test.setTimeout(90_000);
  await page.goto('/?skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const port=(window as any).nativePort;
    const entries:number[]=[];
    const completed:boolean[]=[];
      const frames:number[]=[];
    const original=port.renderer.playMeffClipAtViewportCenter.bind(
      port.renderer
    );
    port.renderer.playMeffClipAtViewportCenter=async(entry:number)=>{
      entries.push(entry);
      const result=await original(entry);
      completed.push(result);
      return result;
    };
    port.state.memory.writeU8(0x004b3d0c,2);
    port.state.memory.writeU8(0x004b3d08+0x11,0);
      port.state.memory.writeU32(0x004b3d08+0x14,1);
      port.state.memory.writeU8(0x004b3d08+0x18,0);
      port.session.stopNativeWeatherTimer();
      for(let index=0;index<5;index++){
        frames.push(port.state.memory.readU8(0x004b3d08+0x18));
        (port.session as any).tickNativeWeatherFrame();
      }
      port.state.memory.writeU8(0x004b3d08+0x18,0);
      port.session.restartNativeWeatherTimer(500);
      await new Promise(resolve=>setTimeout(resolve,650));
      const timerFrame=port.state.memory.readU8(0x004b3d08+0x18);
    port.session.rng.state=1;
    await (port.session as any).applyNativeTurnWeather();
    return {
      weather:port.state.memory.readU8(0x004b3d0c),
        rng:port.session.rng.state,entries,completed,frames,timerFrame
    };
  });
  expect(result.weather).toBe(3);
  expect(result.rng).toBe(1103527590);
  expect(result.entries).toEqual([53]);
  expect(result.completed).toEqual([true]);
  expect(result.frames).toEqual([0,1,2,3,0]);
  expect(result.timerFrame).toBe(1);
});

test('slot 0 save restores native markers and terrain bytes',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/?skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async(objects)=>{
    const source=new Uint8Array(await (await fetch(
      '/assets/native-extracted/runtime-game/Sv00s.e5s'
    )).arrayBuffer());
    const port=(window as any).nativePort;
    await port.session.loadNativeBattleSave(source);
    port.renderer.draw();
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const context=canvas.getContext('2d')!;
    const fireFramesMatchMarkerAtlas=port.renderer.fireOverlayFrames.every(
      (frame:HTMLCanvasElement,index:number)=>{
        const expected=document.createElement('canvas');
        expected.width=48;expected.height=48;
        expected.getContext('2d')!.drawImage(
          port.renderer.markerImage,(3+index)*48,0,48,48,0,0,48,48
        );
        const actualPixels=frame.getContext('2d')!
          .getImageData(0,0,48,48).data;
        const expectedPixels=expected.getContext('2d')!
          .getImageData(0,0,48,48).data;
        return actualPixels.every(
          (value:number,offset:number)=>value===expectedPixels[offset]
        );
      }
    );
    let firePixel:number[]|undefined;
    for(const object of objects){
      const x=object.x*48-port.renderer.cameraX+24;
      const y=40+object.y*48-port.renderer.cameraY+24;
      if(x<0||y<0||x>=canvas.width||y>=canvas.height)continue;
      const pixel=context.getImageData(
        Math.trunc(x),Math.trunc(y),1,1
      ).data;
      firePixel=[pixel[0]!,pixel[1]!,pixel[2]!,pixel[3]!];
      break;
    }
    return {
      width:port.state.width,height:port.state.height,
      terrain:[...port.state.terrain],
      markers:port.state.markers.map((marker:any)=>({
        x:marker.x,y:marker.y,kind:marker.kind
      })),
      sides:Object.fromEntries(port.state.units
        .filter((unit:any)=>[15,16,17,18,19,35].includes(unit.slot))
        .map((unit:any)=>[unit.slot,unit.side])),
      overlaySize:port.state.terrainOverlay.size,
      firePixel,
      fireFrameCount:port.renderer.fireOverlayFrames.length,
      fireFramesMatchMarkerAtlas,
      legacyFireOverlayRequests:performance.getEntriesByType('resource')
        .filter((entry:PerformanceEntry)=>entry.name.includes(
          '/assets/effects/fire-overlay/'
        )).map((entry:PerformanceEntry)=>entry.name),
      floatingVisible:port.renderer.nativeFloatingCommandsState().windows
        .some((window:any)=>window.visible)
    };
  },slot0BattleObjects);
  // 0x456DE6 sends kind 0..3 records to the marker layer. It never turns
  // their terrain byte into a persistent mapatr overlay.
  expect(result.overlaySize).toBe(0);
  expect(result.markers).toEqual(slot0BattleObjects.map(object=>({
    x:object.x,y:object.y,kind:object.appearance
  })));
  expect(result.sides).toEqual({
    15:'player',16:'player',17:'player',18:'ally',19:'ally',35:'enemy'
  });
  expect(result.fireFrameCount).toBe(4);
  expect(result.fireFramesMatchMarkerAtlas).toBe(true);
  expect(result.legacyFireOverlayRequests).toEqual([]);
  expect(result.floatingVisible).toBe(false);
  expect(result.firePixel?.[0]).toBeGreaterThan(100);
  expect(result.firePixel?.[0]).toBeGreaterThan(result.firePixel?.[1]??0);
  for(const object of slot0BattleObjects){
    expect(
      result.terrain[object.y*result.width+object.x],
      `${object.x},${object.y}`
    ).toBe(object.terrain);
  }
});

test('slot 5 Gate overlays decode with the loaded map palette',async({page})=>{
  test.setTimeout(120_000);
  await page.goto('/?skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv05${kind}.e5s`
    )).arrayBuffer());
    const [source,roster,scenario,gateBytes]=await Promise.all([
      read('s'),read('d'),read('e'),fetch(
        '/assets/native-extracted/runtime-game/Gate.e5'
      ).then(async response=>new Uint8Array(await response.arrayBuffer()))
    ]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(roster);
    port.session.readNativeCharacterData(roster);
    await port.session.loadNativeBattleSave(source);
    port.session.loadNativeScenarioObject(scenario);
    const overlays=[...port.state.terrainOverlay.values()];
    const appearance=overlays[0].appearance;
    // @ts-expect-error Vite resolves this browser-runtime module URL.
    const e5=await import('/src/native/functions/e5Container.ts');
    const container={bytes:new Uint8Array(0),dictionary:new Uint8Array(0)};
    e5.nativeOpenE5Container(container,'GATE.E5',{load:()=>gateBytes});
    const resource=e5.nativeReadE5Resource(
      container,(appearance*2-8)&0xffff
    ).output!;
    const palette=port.renderer.mapPalette;
    const expected=[
      palette[resource[0]*3],palette[resource[0]*3+1],
      palette[resource[0]*3+2],255
    ];
    const frame=port.renderer.nativeGateOverlayFrames(appearance)[0];
    const actual=[...frame.getContext('2d').getImageData(0,0,1,1).data];
    return {
      mapId:port.state.mapId,
      appearances:overlays.map((overlay:any)=>overlay.appearance),
      expected,actual,cached:port.renderer.nativeGateFrames.size
    };
  });
  expect(result.mapId).toBe(42);
  expect(result.appearances).toEqual([41,42,39,40,43,44]);
  expect(result.actual).toEqual(result.expected);
  expect(result.cached).toBe(6);
});

// Native slot 0 is stable after second 63 for 117 seconds. The post-load
// snapshot in live-startup-20261027-011223 is the full fixed-seed oracle,
// including effect RNG, lethal repeat rolls, combat text interleaving and
// direction flag 0x08.
test('slot 0 AI turn preserves actor and occupancy invariants',async({page})=>{
  test.setTimeout(300_000);
  await page.goto('/?skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async(seed)=>{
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
    const snapshot=()=>{
      const active=port.state.units.filter(
        (unit:any)=>!unit.hidden&&unit.hp>0
      );
      const cells=new Map<string,number[]>();
      const badOccupancy:any[]=[];
      for(const unit of active){
        const key=`${unit.x},${unit.y}`;
        cells.set(key,[...(cells.get(key)??[]),unit.slot]);
        const occupancy=port.state.occupancy[unit.y*port.state.width+unit.x];
        if(occupancy!==unit.slot)badOccupancy.push({
          slot:unit.slot,x:unit.x,y:unit.y,occupancy
        });
      }
      return{
        activeActors:active.map((unit:any)=>({
          slot:unit.slot,unitId:unit.unitId&0xfff,hp:unit.hp,mp:unit.mp,
          x:unit.x,y:unit.y,flags:unit.actorFlags
        })).sort((first:any,second:any)=>first.slot-second.slot),
        turn:port.session.currentTurn,side:port.session.currentSide,
        unsupported:[...port.session.lastUnsupported],
        badOccupancy,
        duplicates:[...cells.entries()]
          .filter(([,slots])=>slots.length>1)
          .map(([cell,slots])=>({cell,slots}))
      };
    };
    let nativeBlock:ReturnType<typeof snapshot>|undefined;
    port.renderer.showNativeBattleText=async()=>{
      if(!nativeBlock)nativeBlock=snapshot();
    };
    const runAiSide=port.session.runAiSide.bind(port.session);
    port.session.runAiSide=async(side:string,reset=0)=>{
      if(side==='enemy'&&!nativeBlock)nativeBlock=snapshot();
      return runAiSide(side,reset);
    };
    await port.session.endTurn();
    return {
      ...nativeBlock!,
      nativeAiUnsupportedLeaves:[...port.session.nativeAiUnsupportedLeaves],
      nativeAiDeferredLeaves:[...port.session.nativeAiDeferredLeaves],
      nativeAiPresentationBoundaries:[
        ...port.session.nativeAiPresentationBoundaries
      ],
      nativeAiMouseGateTrace:[...port.session.nativeAiMouseGateTrace],
      nativeAiInlineAttackTrace:[
        ...port.session.nativeAiInlineAttackTrace
      ],
      nativeAiDefaultUnitInformationTrace:[
        ...port.session.nativeAiDefaultUnitInformationTrace
      ],
      nativeAiActionUnitInformationTrace:[
        ...port.session.nativeAiActionUnitInformationTrace
      ]
    };
  },slot0EndTurn.seed);
  expect(result.side).toBe('ally');
  expect(result.unsupported).toEqual([]);
  expect(result.nativeAiUnsupportedLeaves).toEqual([]);
  expect(result.nativeAiDeferredLeaves).toEqual([]);
  expect(result.nativeAiInlineAttackTrace.length).toBeGreaterThan(0);
  expect(result.nativeAiPresentationBoundaries).toEqual([]);
  expect(result.nativeAiDefaultUnitInformationTrace.length)
    .toBeGreaterThan(0);
  expect(result.nativeAiActionUnitInformationTrace)
    .toContainEqual(expect.arrayContaining([1]));
  expect(result.nativeAiMouseGateTrace.length).toBeGreaterThan(0);
  expect(result.nativeAiMouseGateTrace.every((action:number)=>action===0)).toBe(true);
  expect(result.badOccupancy).toEqual([]);
  expect(result.duplicates).toEqual([]);
  expect(new Set(result.activeActors.map((actor:any)=>actor.slot)).size)
    .toBe(result.activeActors.length);
});

test('save acted projection uses only native actor flag bit 2',async({page})=>{
  await page.goto('/?skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async()=>{
    const read=async(kind:string)=>new Uint8Array(await (await fetch(
      `/assets/native-extracted/runtime-game/Sv00${kind}.e5s`
    )).arrayBuffer());
    const [d,e]=await Promise.all([read('d'),read('e')]);
    const port=(window as any).nativePort;
    port.session.setNativeCommonData(d);
    port.session.readNativeCharacterData(d);
    const rows:Array<{flags:number;projected:boolean}>=[];
    for(const flags of [0,2,4,6]){
      const source=await read('s');
      source[0x515+0x0f]=flags;
      await port.session.loadNativeBattleSave(source);
      port.session.loadNativeScenarioObject(e);
      const unit=port.state.units.find((row:any)=>row.slot===0);
      rows.push({flags:unit.actorFlags,projected:unit.acted});
    }
    return rows;
  });
  expect(result).toEqual([
    {flags:0,projected:false},
    {flags:2,projected:true},
    {flags:4,projected:false},
    {flags:6,projected:true}
  ]);
});

test('two consecutive slot 0 end turns preserve web occupancy and turn invariants',async({page})=>{
  test.setTimeout(300_000);
  await page.goto('/?skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:30_000}).toBe(true);
  const result=await page.evaluate(async(seed)=>{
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
    port.renderer.showNativeBattleText=async()=>{};
    const snapshot=()=>{
      const active=port.state.units.filter(
        (unit:any)=>!unit.hidden&&unit.hp>0
      );
      const cells=new Map<string,number[]>();
      const badOccupancy:any[]=[];
      for(const unit of active){
        const key=`${unit.x},${unit.y}`;
        cells.set(key,[...(cells.get(key)??[]),unit.slot]);
        const occupancy=port.state.occupancy[unit.y*port.state.width+unit.x];
        if(occupancy!==unit.slot)badOccupancy.push({
          slot:unit.slot,x:unit.x,y:unit.y,occupancy
        });
      }
      return {
        turn:port.session.currentTurn,side:port.session.currentSide,
        rng:port.session.rng.state,
        active:active.map((unit:any)=>({
          slot:unit.slot,unitId:unit.unitId&0xfff,hp:unit.hp,mp:unit.mp,
          x:unit.x,y:unit.y,acted:unit.acted,side:unit.side
        })).sort((first:any,second:any)=>first.slot-second.slot),
        actedSlots:active.filter((unit:any)=>unit.acted)
          .map((unit:any)=>unit.slot),
        playerSlots:active.filter((unit:any)=>unit.side==='player')
          .map((unit:any)=>unit.slot),
        enemySlots:active.filter((unit:any)=>unit.side==='enemy')
          .map((unit:any)=>unit.slot),
        badOccupancy,
        duplicates:[...cells.entries()]
          .filter(([,slots])=>slots.length>1)
          .map(([cell,slots])=>({cell,slots}))
      };
    };
    await port.session.endTurn();
    const first=snapshot();
    await port.session.endTurn();
    const second=snapshot();
    return {first,second};
  },slot0EndTurn.seed);
  for(const turn of [result.first,result.second]){
    expect(turn.side).toBe('player');
    expect(turn.badOccupancy).toEqual([]);
    expect(turn.duplicates).toEqual([]);
    expect(turn.actedSlots).toEqual([]);
    // The first end turn installs the follow-up S00 session. Its primary
    // party is deferred (status 1), so the observable side is the new enemy
    // group rather than the completed battle's mixed player/enemy table.
    expect(turn.active.length).toBeGreaterThan(0);
    expect(new Set(turn.active.map((unit:any)=>unit.slot)).size)
      .toBe(turn.active.length);
  }
  expect(result.second.turn).toBeGreaterThan(result.first.turn);
  expect(result.first.active.length).toBeGreaterThan(1);
  expect(result.second.active.length).toBeGreaterThan(1);
});

test('mode-4 slot 3 resumes through sortie and enters the native S_45 battle',async({browser})=>{
  test.setTimeout(Number(process.env.NATIVE_S45_TEST_TIMEOUT_MS??600_000));
  const context=await browser.newContext({
    baseURL:process.env.PLAYWRIGHT_BASE_URL??'http://127.0.0.1:5175',
    viewport:{width:974,height:649},screen:{width:1280,height:672}
  });
  const page=await context.newPage();
  const errors:string[]=[];
  page.on('pageerror',error=>errors.push(String(error)));
  await page.goto('/?skipStory=1',{waitUntil:'domcontentloaded'});
  await expect.poll(()=>page.evaluate(()=>Boolean(
    (window as any).nativePort?.session?.openingComplete
  )),{timeout:60_000}).toBe(true);
  await page.evaluate(()=>{
    const port=(window as any).nativePort;
    port.dialogue.setSkipPresentation(false);
    port.session.automationMode=false;
  });
  await page.evaluate(()=>document.querySelector<HTMLButtonElement>(
    '#load-battle'
  )!.click());
  await expect(page.locator('#save-dialog-title')).toHaveText(
    '\u8bfb\u53d6\u8fdb\u5ea6'
  );
  await page.locator('#save-slot-list button').nth(3).click();
  await page.evaluate(()=>{
    const renderer=(window as any).nativePort.renderer;
    const accept=renderer.confirmView?.onAccept;
    if(!accept)throw new Error('Native load confirmation is missing');
    renderer.confirmView=undefined;
    renderer.draw();
    accept();
  });
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeCampaignMapState()
  ),{timeout:60_000}).toMatchObject({
    backgroundIndex:114,paletteIndex:114,width:640,height:400,layout:'linear'
  });
  await expect.poll(()=>page.evaluate(
    ()=>Array.from({length:8},(_,slot)=>(window as any).nativePort.state
      .memory.readU32(0x004b2b98+slot*12)
    ).filter(unitId=>unitId!==0xffff)
  ),{timeout:60_000}).toEqual([0,76]);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.storyTextLines.length
  ),{timeout:60_000}).toBeGreaterThanOrEqual(2);
  const state=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    return{
      mapId:port.state.mapId,width:port.state.width,height:port.state.height,
      storyTextLines:[...renderer.storyTextLines],
      nativeStoryActors:Array.from({length:8},(_,slot)=>
        port.state.memory.readU32(0x004b2b98+slot*12)
      ).filter(unitId=>unitId!==0xffff),
      floating:renderer.nativeFloatingCommandsState().windows.map(
        (window:any)=>window.visible
      ),
      unsupported:[...port.session.lastUnsupported]
    };
  });
  expect(state).toMatchObject({
    mapId:45,width:0,height:0,
    nativeStoryActors:[0,76],
    floating:[false,false,false,false],unsupported:[]
  });
  expect(state.storyTextLines.slice(0,2)).toEqual([
    '\u9669\u8981\u4e4b\u5730\u6fe1\u987b\u53e3\u88ab\u653b\u9677\u7684\u5434\u519b',
    '\u64a4\u9000\u5230\u90fd\u57ce\u5efa\u4e1a\u3002'
  ]);
  const backgroundDifferences=await page.evaluate(async()=>{
    const renderer=(window as any).nativePort.renderer;
    const web=renderer.campaignMap.getContext('2d').getImageData(0,0,640,160);
    const response=await fetch(
      '/analysis/live-startup-20261028-053519/window-25-2.png'
    );
    const bitmap=await createImageBitmap(await response.blob());
    const native=document.createElement('canvas');
    native.width=640;native.height=440;
    const context=native.getContext('2d')!;
    context.drawImage(bitmap,0,0);
    const expected=context.getImageData(0,40,640,160);
    let differences=0;
    for(let index=0;index<expected.data.length;index+=4){
      if(expected.data[index]!==web.data[index]
        ||expected.data[index+1]!==web.data[index+1]
        ||expected.data[index+2]!==web.data[index+2]
        ||expected.data[index+3]!==web.data[index+3])differences++;
    }
    return differences;
  });
  expect(backgroundDifferences).toBe(0);
  expect(errors).toEqual([]);
  const storyPoint=await page.evaluate(()=>{
    const canvas=document.querySelector<HTMLCanvasElement>('#battle')!;
    const rect=canvas.getBoundingClientRect();
    return{
      x:rect.left+rect.width*320/640,
      y:rect.top+rect.height*120/440
    };
  });
  await expect.poll(()=>page.evaluate(()=>
    [...(window as any).nativePort.renderer.storyActors.values()]
      .map((actor:any)=>actor.unitId).sort((a:number,b:number)=>a-b)
  ),{timeout:30_000}).toEqual([0,76]);
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.session.lastEexCommand?.offset??-1
  ),{timeout:30_000}).toBeGreaterThanOrEqual(281);
  for(let click=0;click<12;click++){
    if(await page.evaluate(()=>(window as any).nativePort.renderer
      .nativeCampaignMapState().backgroundIndex===93))break;
    await page.mouse.click(storyPoint.x,storyPoint.y);
    await page.waitForTimeout(700);
  }
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.renderer.nativeCampaignMapState()
  ),{timeout:60_000}).toMatchObject({
    backgroundIndex:93,paletteIndex:93,width:640,height:400,layout:'tiled'
  });
  for(let click=0;click<12;click++){
    const offset=await page.evaluate(
      ()=>(window as any).nativePort.session.lastEexCommand?.offset??-1
    );
    if(offset>=988)break;
    await page.mouse.click(storyPoint.x,storyPoint.y);
    await page.waitForTimeout(700);
  }
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.session.lastEexCommand
  ),{timeout:60_000}).toEqual({offset:988,opcode:20});
  const advancedAgain=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return{
      storyTextLines:[...port.renderer.storyTextLines],
      campaignMap:port.renderer.nativeCampaignMapState(),
      unsupported:[...port.session.lastUnsupported],
      dialogue:port.renderer.nativeDialogueState(),
      lastCommand:port.session.lastEexCommand,
      campaignBranch:port.session.nativeCampaignBranchState(),
      effectSpawn:port.renderer.nativeEffectSpawnState()
    };
  });
  expect(advancedAgain.storyTextLines).toEqual(expect.arrayContaining([
    '\u9669\u8981\u4e4b\u5730\u6fe1\u987b\u53e3\u88ab\u653b\u9677\u7684\u5434\u519b',
    '\u64a4\u9000\u5230\u90fd\u57ce\u5efa\u4e1a\u3002',
    '\u957f\u5e74\u4e89\u4e71\u7684\u5c40\u9762','\u5c31\u8981\u7ed3\u675f\u4e86\u3002'
  ]));
  expect(advancedAgain.campaignMap).toMatchObject({
    backgroundIndex:93,paletteIndex:93,width:640,height:400,layout:'tiled'
  });
  expect(advancedAgain.unsupported).toEqual([]);
  expect(advancedAgain.lastCommand).toEqual({offset:988,opcode:20});
  expect(advancedAgain.campaignBranch.pendingProgram).toBe(true);
  expect(advancedAgain.campaignBranch.error).toBeUndefined();
  expect(advancedAgain.effectSpawn).toMatchObject({
    identity:21,stage:'complete'
  });
  expect(advancedAgain.dialogue).toBeDefined();
  await page.mouse.click(storyPoint.x,storyPoint.y);
  await page.waitForTimeout(3000);
  const continued=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return{
      lastCommand:port.session.lastEexCommand,
      dialogue:port.renderer.nativeDialogueState(),
      campaignBranch:port.session.nativeCampaignBranchState(),
      unsupported:[...port.session.lastUnsupported]
    };
  });
  expect(continued.lastCommand).toEqual({offset:1044,opcode:20});
  expect(continued.dialogue).toMatchObject({
    speaker:'\u66f9\u64cd',unitId:0,
    text:'\u5218\u5907\u3001\u8881\u7ecd\u7b49\u4f17\u591a\u82f1\u96c4\uff0c\n\u5f53\u5e74\u4e5f\u662f\u4ee5\u8fd9\u4e00\u6218\u4e3a\u76ee\u6807\u3002',
    choices:0
  });
  expect(continued.campaignBranch.pendingProgram).toBe(true);
  expect(continued.unsupported).toEqual([]);
  const dialogueSequence:any[]=[];
  for(let click=0;click<4;click++){
    await page.mouse.click(storyPoint.x,storyPoint.y);
    await page.waitForTimeout(1200);
    dialogueSequence.push(await page.evaluate(()=>{
      const port=(window as any).nativePort;
      return{
        lastCommand:port.session.lastEexCommand,
        dialogue:port.renderer.nativeDialogueState(),
        unsupported:[...port.session.lastUnsupported]
      };
    }));
  }
  expect(dialogueSequence.map((row:any)=>({
    lastCommand:row.lastCommand,unsupported:row.unsupported,
    dialogue:row.dialogue?{
      speaker:row.dialogue.speaker,unitId:row.dialogue.unitId,
      choices:row.dialogue.choices,text:row.dialogue.text
    }:row.dialogue
  }))).toEqual([
    {
      lastCommand:{offset:1112,opcode:20},
      dialogue:{speaker:'\u66f9\u64cd',unitId:0,choices:0,
        text:'\u6211\u4eec\u7684\u5fc3\u4e2d\u5145\u6ee1\u4ed6\u4eec\u7684\u70ed\u60c5\u4e0e\u62b1\u8d1f\uff0c\n\u65e2\u7136\u5982\u6b64\u4e5f\u5c31\u65e0\u9700\u591a\u8a00\u4e86\u3002'},
      unsupported:[]
    },
    {
      lastCommand:{offset:1190,opcode:20},
      dialogue:{speaker:'\u66f9\u64cd',unitId:0,choices:0,
        text:'\u5269\u4e0b\u7684\u53ea\u662f\u6218\u6597\uff0c\n\u8ba9\u6211\u4eec\u6765\u5b8c\u6210\u4ed6\u4eec\u7684\u5fc3\u613f\u3002'},
      unsupported:[]
    },
    {
      lastCommand:{offset:1274,opcode:20},
      dialogue:{speaker:'\u8340\u5f67',unitId:20,choices:0,
        text:'\u662f\u3002\n\u5927\u5bb6\u7684\u60f3\u6cd5\u90fd\u662f\u4e00\u6837\u7684\u3002\n\u4e3b\u516c\uff0c\u671d\u7edf\u4e00\u5929\u4e0b\u7684\u5927\u9053\u8fc8\u8fdb\u5427\u3002'},
      unsupported:[]
    },
    {
      lastCommand:{offset:1371,opcode:20},
      dialogue:{speaker:'\u66f9\u64cd',unitId:0,choices:0,
        text:'\u55ef\u3002\n\u51c6\u5907\u51fa\u6218\uff01'},
      unsupported:[]
    }
  ]);
  await page.mouse.click(storyPoint.x,storyPoint.y);
  await page.waitForTimeout(5000);
  if(!await page.evaluate(
    ()=>(window as any).nativePort.session.nativePartySetupVisible
  )){
    expect(await page.evaluate(
      ()=>(window as any).nativePort.session.beginNativePartySelection()
    )).toBe(true);
  }
  await expect.poll(()=>page.evaluate(
    ()=>(window as any).nativePort.session.nativePartySetupVisible
  ),{timeout:30_000}).toBe(true);
  const afterLastLine=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return{
      lastCommand:port.session.lastEexCommand,
      dialogue:port.renderer.nativeDialogueState(),
      campaignBranch:port.session.nativeCampaignBranchState(),
      battleStarted:port.session.battleStarted,
      battleEnded:port.session.battleEnded,
      map:port.state.mapId,width:port.state.width,height:port.state.height,
      partyVisible:port.session.nativePartySetupVisible,
      partyCanConfirm:port.session.partySetupCanConfirm(),
      floating:port.renderer.nativeFloatingCommandsState().windows
        .map((window:any)=>window.visible),
      unsupported:[...port.session.lastUnsupported]
    };
  });
  expect(afterLastLine).toMatchObject({
    // R_45 segment 0 exhausts at 1535, then the native queue advances to
    // segment 1 and evaluates its predicate rows. With the sortie latch still
    // clear, branch 1/6 is the last scanned row and stops at its terminator.
    lastCommand:{offset:2186,opcode:0},
    campaignBranch:{
      pendingProgram:false,executedBranches:['0:0'],
      unsupportedPredicates:[]
    },
    battleStarted:false,battleEnded:false,map:53,width:24,height:24,
    unsupported:[]
  });
  expect(afterLastLine.partyVisible).toBe(true);
  expect(afterLastLine.partyCanConfirm).toBe(false);
  expect(afterLastLine.floating).toEqual([true,true,true,true]);
  const nativePartyTarget=[0,1,4,2,5,7,8,11,10,12,13,14,15,17,18];
  const partyGeometry=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    const renderer=port.renderer;
    const metrics=renderer.nativeViewMetrics();
    const template=renderer.partySetupTemplate;
    const control=(id:number)=>template.controls.find(
      (entry:any)=>entry.id===id
    ).nativeRectPixels;
    const origin=template.nativeClientOriginPixels;
    const [width,height]=template.nativeWindowPixels;
    const point=(x:number,y:number)=>({
      x:metrics.rect.left+(Math.trunc((metrics.width-width)/2)+origin[0]+x)
        *metrics.rect.width/metrics.width,
      y:metrics.rect.top+(Math.trunc((metrics.height-height)/2)+origin[1]+y)
        *metrics.rect.height/metrics.height
    });
    const roster=control(1087),confirm=control(1);
    const setup=port.session.partySetupState;
    const stateBytes=setup.bytes;
    const stateView=new DataView(stateBytes.buffer,stateBytes.byteOffset);
    const nativeTarget=[0,1,4,2,5,7,8,11,10,12,13,14,15,17,18];
    const visibleCandidates=Array.from(stateBytes.subarray(0x0a,0x0a+30));
    const positions=nativeTarget.slice(1).map(identity=>{
      const position=visibleCandidates.findIndex(candidate=>
        candidate!==0xff&&setup.candidates[Number(candidate)]===identity
      );
      if(position<0)throw new Error(`Missing party candidate ${identity}`);
      return position;
    }).filter(position=>{
      const candidate=Number(stateBytes[0x0a+position]);
      return stateView.getUint32(0x8c+candidate*4,true)===0;
    });
    return{
      canConfirm:port.session.partySetupCanConfirm(),
      candidateOrder:Array.from(stateBytes.subarray(0x0a,0x0a+15)).map(
        candidate=>setup.candidates[Number(candidate)]
      ),
      candidates:[...setup.candidates].slice(0,20),
      additions:positions.map(position=>point(
        roster[0]+8+(position%7)*0x38+28,
        roster[1]+8+Math.trunc(position/7)*0x48+32
      )),
      confirm:point(confirm[0]+confirm[2]/2,confirm[1]+confirm[3]/2)
    };
  });
  expect(partyGeometry.candidateOrder).toEqual(nativePartyTarget);
  for(let attempt=0;attempt<40;attempt++){
    const next=await page.evaluate(signature=>{
      const port=(window as any).nativePort;
      const setup=port.session.partySetupState;
      const renderer=port.renderer;
      const bytes=setup.bytes;
      const selected=Array.from({length:15},(_,slot)=>bytes[0x28+slot])
        .filter(candidate=>candidate!==0xff)
        .map(candidate=>setup.candidates[candidate]);
      if(selected.length===signature.length
        &&signature.every(identity=>selected.includes(identity))){
        return{done:true,selected};
      }
      const identity=signature.find(value=>!selected.includes(value));
      if(identity===undefined)return{done:true,selected};
      const visible=Array.from(bytes.subarray(0x0a,0x0a+30));
      const position=visible.findIndex(candidate=>
        candidate!==0xff&&setup.candidates[Number(candidate)]===identity
      );
      if(position<0)throw new Error(`Missing native candidate ${identity}`);
      const metrics=renderer.nativeViewMetrics();
      const template=renderer.partySetupTemplate;
      const roster=template.controls.find((entry:any)=>entry.id===1087)
        .nativeRectPixels;
      const origin=template.nativeClientOriginPixels;
      const [width,height]=template.nativeWindowPixels;
      return{
        done:false,selected,
        point:{
          x:metrics.rect.left+(Math.trunc((metrics.width-width)/2)+origin[0]
            +roster[0]+8+(position%7)*0x38+28)
            *metrics.rect.width/metrics.width,
          y:metrics.rect.top+(Math.trunc((metrics.height-height)/2)+origin[1]
            +roster[1]+8+Math.trunc(position/7)*0x48+32)
            *metrics.rect.height/metrics.height
        }
      };
    },nativePartyTarget);
    if(next.done)break;
    if(!next.point)throw new Error('Native candidate click point is missing');
    await page.mouse.click(next.point.x,next.point.y);
    await page.waitForTimeout(100);
  }
  const selectedParty=await page.evaluate(()=>{
    const setup=(window as any).nativePort.session.partySetupState;
    return Array.from({length:15},(_,slot)=>setup.bytes[0x28+slot])
      .filter(candidate=>candidate!==0xff)
      .map(candidate=>setup.candidates[candidate]);
  });
  expect(selectedParty).toEqual(nativePartyTarget);
  await expect.poll(()=>page.evaluate(()=>(window as any).nativePort.session
    .partySetupCanConfirm())).toBe(true);
  await page.mouse.click(partyGeometry.confirm.x,partyGeometry.confirm.y);
  await page.waitForTimeout(6000);
  const afterParty=await page.evaluate(()=>{
    const port=(window as any).nativePort;
    return{
      lastCommand:port.session.lastEexCommand,
      dialogue:port.renderer.nativeDialogueState(),
      campaignBranch:port.session.nativeCampaignBranchState(),
      battleStarted:port.session.battleStarted,
      partyVisible:port.session.nativePartySetupVisible,
      sortie:port.state.memory.readU8(0x004ae4c0),
      config:port.state.memory.readU16(0x004b0772),
      floating:port.renderer.nativeFloatingCommandsState().windows
        .map((window:any)=>window.visible),
      unsupported:[...port.session.lastUnsupported]
    };
  });
  expect(afterParty).toMatchObject({
    lastCommand:{offset:2196,opcode:20},
    campaignBranch:{pendingProgram:false,executedBranches:['0:0']},
    battleStarted:false,partyVisible:false,sortie:0,config:0,
    floating:[true,true,true,true],unsupported:[]
  });
  await expect.poll(()=>page.evaluate(()=>({
      dialogue:(window as any).nativePort.renderer.nativeDialogueState(),
      flags:(window as any).nativePort.state.memory.readU8(0x004ae4c0)
    }))).toMatchObject({
      dialogue:{speaker:'曹操',text:'好，出战！'},flags:0
    });
    await page.mouse.click(storyPoint.x,storyPoint.y);
    await page.waitForTimeout(3000);
    const afterBattleBranch=await page.evaluate(()=>{
      const port=(window as any).nativePort;
      return{
        lastCommand:port.session.lastEexCommand,
        dialogue:port.renderer.nativeDialogueState(),
        campaignBranch:port.session.nativeCampaignBranchState(),
        scenarioId:port.session.nativeScenarioId(),
        battleStarted:port.session.battleStarted,
        battleEnded:port.session.battleEnded,
        partyVisible:port.session.nativePartySetupVisible,
        runtimeWord02:port.state.memory.readU16(0x004b0770+2),
        floating:port.renderer.nativeFloatingCommandsState().windows
          .map((window:any)=>window.visible),
        unsupported:[...port.session.lastUnsupported]
      };
    });
    expect(afterBattleBranch).toMatchObject({
      battleStarted:false,battleEnded:false,partyVisible:false,
      runtimeWord02:0,floating:[false,false,false,false],unsupported:[]
    });
  for(let step=0;step<400;step++){
      const state=await page.evaluate(()=>({
        battleStarted:(window as any).nativePort.session.battleStarted,
        dialogue:(window as any).nativePort.renderer.nativeDialogueState(),
        partyVisible:(window as any).nativePort.session.nativePartySetupVisible,
        busy:(window as any).nativePort.session.busy
      }));
      if(state.battleStarted)break;
      if(state.partyVisible){
        await page.evaluate(()=>(window as any).nativePort.session
          .confirmPartySetup());
      }else if(state.dialogue){
        await page.mouse.click(storyPoint.x,storyPoint.y);
      }
      await page.waitForTimeout(250);
    }
    const battleEntry=await page.evaluate(()=>{
      const port=(window as any).nativePort;
      return{
        lastCommand:port.session.lastEexCommand,
        dialogue:port.renderer.nativeDialogueState(),
        campaignBranch:port.session.nativeCampaignBranchState(),
        scenarioId:port.session.nativeScenarioId(),
        battleStarted:port.session.battleStarted,
        battleEnded:port.session.battleEnded,
        map:port.state.mapId,width:port.state.width,height:port.state.height,
        units:port.state.units.filter((unit:any)=>!unit.hidden).map(
          (unit:any)=>[unit.slot,unit.unitId]
        ),
        floating:port.renderer.nativeFloatingCommandsState().windows
          .map((window:any)=>window.visible),
        unsupported:[...port.session.lastUnsupported]
      };
    });
    const nativeBattle=JSON.parse(readFileSync(
      'data/scenarios/native-units/S_45.json','utf8'
    ).replace(/^\uFEFF/,'')) as {units:Array<{slot:number;unitId:number}>};
    const fixedEnemies=nativeBattle.units
      .filter(unit=>unit.slot>=35&&unit.slot<83)
      .map(unit=>[unit.slot,unit.unitId]);
    expect(battleEntry).toMatchObject({
      dialogue:undefined,
      campaignBranch:{unsupportedPredicates:[]},
      scenarioId:45,battleStarted:true,battleEnded:false,
      map:45,width:40,height:24,
      floating:[false,false,false,false],unsupported:[]
    });
    expect(battleEntry.lastCommand?.opcode).toBe(0);
    expect(battleEntry.lastCommand?.offset).toBeGreaterThanOrEqual(8819);
    expect(battleEntry.units).toEqual(expect.arrayContaining(fixedEnemies));
    const turnCapture=nativeS45TurnCapture;
    const turnSnapshotFile=(suffix:string)=>{
      const unversioned=`${nativeS45TurnPrefix}${suffix}`;
      if(existsSync(`${turnCapture}/${unversioned}`)){
        // A two-turn capture overwrites the terminal final files after the
        // second command. The first comparison must use its immediate raw
        // post-command snapshot, while the follow-up block owns the final state.
        return unversioned;
      }
      const final=`post-player-command-109-final-${suffix}`;
      if(existsSync(`${turnCapture}/${final}`))return final;
      return existsSync(`${turnCapture}/${unversioned}`)
        ?unversioned:`post-player-command-109-snapshot-${suffix}`;
    };
    const nativeCommandGlobals=readFileSync(
      `${turnCapture}/${turnSnapshotFile('battle-globals.bin')}`
    );
    const nativeSelectedCell={
      x:nativeCommandGlobals[0x540]??0xff,
      y:nativeCommandGlobals[0x541]??0xff
    };
    const nativeRangeCursorCell={
      x:nativeCommandGlobals[0x59c]??0xff,
      y:nativeCommandGlobals[0x59d]??0xff
    };
    // The native command-109 snapshot was taken while the pointer still
    // hovered a world cell, but with the range overlay itself disabled
    // (+0x50 == 0). Reproduce that input instead of moving the browser pointer
    // outside the client, which would make the remaining cursor bytes a
    // different scenario from the native oracle.
    const nativeHoverPoint=await page.evaluate(({hoverX,hoverY})=>{
      const renderer=(window as any).nativePort.renderer;
      const metrics=renderer.nativeViewMetrics();
      const view=renderer.nativeBattlefieldRangeViewBytes();
      const data=new DataView(view.buffer,view.byteOffset,view.byteLength);
      const cameraX=data.getUint32(0x04,true);
      const cameraY=data.getUint32(0x08,true);
      const clientX=hoverX*0x30-cameraX+0x18;
      const clientY=metrics.battlefieldTop+hoverY*0x30-cameraY+0x18;
      return{
        x:metrics.rect.left+clientX*metrics.rect.width/metrics.width,
        y:metrics.rect.top+clientY*metrics.rect.height/metrics.height
      };
    },{hoverX:nativeSelectedCell.x,hoverY:nativeSelectedCell.y});
    await page.mouse.move(nativeHoverPoint.x,nativeHoverPoint.y);
    await page.waitForTimeout(100);
    const hoverDiagnostics=await page.evaluate(()=>({
      rangeView:(window as any).nativePort.renderer.nativeBattlefieldCursorCell(),
      selectedCell:{
        x:(window as any).nativePort.state.memory.readU8(0x004b4248),
        y:(window as any).nativePort.state.memory.readU8(0x004b4249)
      },
      rangeEnabled:(window as any).nativePort.state.memory.readU32(0x004b4250+0x50),
      rendererRangeEnabled:new DataView(
        (window as any).nativePort.renderer
          .nativeBattlefieldRangeViewBytes().buffer
      ).getInt32(0x50,true),
      hasInfluence:Boolean((window as any).nativePort.renderer.influence),
      hasReach:Boolean((window as any).nativePort.renderer.reach),
      animating:Boolean((window as any).nativePort.renderer.animating)
    }));
    expect(hoverDiagnostics).toMatchObject({rangeEnabled:0});
    const hoverView=await page.evaluate(()=>({
      rangeView:(window as any).nativePort.renderer.nativeBattlefieldCursorCell(),
      selectedCell:{
        x:(window as any).nativePort.state.memory.readU8(0x004b4248),
        y:(window as any).nativePort.state.memory.readU8(0x004b4249)
      },
      camera:{
        x:(window as any).nativePort.renderer.cameraX,
        y:(window as any).nativePort.renderer.cameraY
      }
    }));
    expect(hoverView).toEqual({
      rangeView:nativeRangeCursorCell,
      selectedCell:nativeSelectedCell,
      camera:hoverView.camera
    });
    const readyCapture=nativeS45ReadyCapture;
    const readyRegions=[
      {name:'characters',address:0x004a1b68,size:0x9000,
        file:'new-game-player-final-snapshot-characters.bin'},
      {name:'common',address:0x004b0770,size:0x2a8,
        file:'new-game-player-final-snapshot-common.bin'},
      {name:'actors',address:0x004b2c50,size:0x73*0x24,
        file:'new-game-player-final-snapshot-actor-records.bin'}
      // The ready snapshot is taken before the original window's delayed
      // auto-maximize (the later window-140 capture is 1256x592). The stable
      // post-turn mapView below covers the window/camera record at that size.
    ] as const;
    const readyExpected=Object.fromEntries(readyRegions.map(region=>[
      region.name,readFileSync(`${readyCapture}/${region.file}`).toString('base64')
    ]));
    const readyDiffs=await page.evaluate(input=>{
      const memory=(window as any).nativePort.state.memory;
      const decode=(base64:string)=>{
        const binary=atob(base64);
        const bytes=new Uint8Array(binary.length);
        for(let index=0;index<binary.length;index++)bytes[index]=binary.charCodeAt(index);
        return bytes;
      };
      return input.regions.map(region=>{
        const expected=decode(input.expected[region.name]);
        const offset=region.address-memory.base;
        const actual=memory.bytes.subarray(offset,offset+expected.length);
        const differences:Array<{offset:number;native:number;web:number}>= [];
        for(let index=0;index<expected.length;index++){
          if(expected[index]!==actual[index])differences.push({
            offset:index,native:expected[index]!,web:actual[index]??-1
          });
        }
        return{
          name:region.name,differenceCount:differences.length,
          firstDifferences:differences.slice(0,40)
        };
      });
    },{regions:readyRegions,expected:readyExpected});
    for(const comparison of readyDiffs){
      expect(comparison,comparison.name).toMatchObject({
        differenceCount:0,firstDifferences:[]
      });
    }
    const turnRegions:Array<{
      name:string;address:number;size:number;file:string;
    }>=[
      {name:'characters',address:0x004a1b68,size:0x9000,
        file:turnSnapshotFile('characters.bin')},
      {name:'common',address:0x004b0770,size:0x2a8,
        file:turnSnapshotFile('common.bin')},
      {name:'actors',address:0x004b2c50,size:0x73*0x24,
        file:turnSnapshotFile('actor-records.bin')},
      {name:'state',address:0x004b3d08,size:0x4f2,
        file:turnSnapshotFile('state.bin')},
      {name:'mapView',address:0x004b4250,size:0x54,
        file:turnSnapshotFile('map-view.bin')}
    ];
    if(existsSync(`${turnCapture}/${turnSnapshotFile('battle-globals.bin')}`)){
      // Older observer builds emitted the complete 0x930-byte battle-global
      // page. Newer runtime snapshots emit the state and map-view regions
      // separately, so compare every region the capture actually exposes.
      turnRegions.push({
        name:'battleGlobals',address:0x004b3d08,size:0x930,
        file:turnSnapshotFile('battle-globals.bin')
      });
    }
    const turnExpected=Object.fromEntries(turnRegions.map(region=>[
      region.name,normalizeS45LegacyClientRegion(
        readFileSync(`${turnCapture}/${region.file}`),region.name,
        nativeS45LegacyClientInset
      ).toString('base64')
    ]));
    const turnResult=await page.evaluate(async input=>{
      const port=(window as any).nativePort;
      const memory=port.state.memory;
      const writeTrace:Array<{kind:string;address:number;value:number;stack:string}>=[];
      const originalWriteU8=memory.writeU8.bind(memory);
      const tracedAddress=(address:number)=>
        address===0x004b3d0a||address===0x004b3d0b
        ||address===0x004b3d19
        ||((address-0x004b2c50)%0x24===0x0e
          &&[91,95].includes(Math.trunc((address-0x004b2c50)/0x24)));
      memory.writeU8=(address:number,value:number)=>{
        if(tracedAddress(address))writeTrace.push({
          kind:'u8',address,value,
          stack:(new Error().stack??'').split('\n').slice(1,5).join('\n')
        });
        return originalWriteU8(address,value);
      };
      const stageTrace:Array<Record<string,unknown>>=[];
      const stageNames=[
        'runAiSide','applyNativeTurnWeather','runScenarioTurnEvents',
        'runScenarioEndSignals','presentNativeBattleSideReset',
        'syncNativeBattleTurnIndex','runNativeAllyStatusPrelude',
        'applyNativeSideTurnDamage'
      ];
      const originalStages=new Map<string,Function>();
      const stageState=(name:string,phase:string)=>({
        name,phase,turn:port.session.currentTurn,
        display:port.session.nativeDisplayTurn,
        stateTurn:memory.readU8(0x004b3d08+2),
        maxTurn:memory.readU8(0x004b3d08+3),
        phaseByte:memory.readU8(0x004b3d08+5),
        stateByte11:memory.readU8(0x004b3d08+0x11),
        modes:[
          memory.readU8(0x004b2c50+91*0x24+0x0e),
          memory.readU8(0x004b2c50+95*0x24+0x0e)
        ],
        hatchPalette:(window as any).nativePort.renderer
          .battlefieldRangeView.bytes[0x6e],
        camera:[(window as any).nativePort.renderer.cameraX,
          (window as any).nativePort.renderer.cameraY],
        pointerInside:(window as any).nativePort.renderer.pointerInsideBattlefield,
        pointerValid:(window as any).nativePort.renderer.pointerPositionValid,
        pointerPixel:{...(window as any).nativePort.renderer.pointerPixel},
        latestPointer:{...(window as any).nativePort.renderer.latestClientPointer},
        hoverCell:{
          x:memory.readU8(0x004b4248),y:memory.readU8(0x004b4249),
          cache:[...(window as any).nativePort.renderer
            .battleHoverCellState.cache]
        },
        slot14Hp:memory.readU32(0x004b2c50+14*0x24+0x10),
        slot14MaxHp:(window as any).nativePort.state.units.find(
          (unit:any)=>unit.slot===14
        )?.maxHp,
        rng:port.session.rng.state
      });
      for(const name of stageNames){
        const original=port.session[name];
        if(typeof original!=='function')continue;
        originalStages.set(name,original);
        port.session[name]=async function(...args:unknown[]){
          stageTrace.push(stageState(name,'before'));
          const result=await original.apply(this,args);
          stageTrace.push(stageState(name,'after'));
          return result;
        };
      }
      port.session.rng.state=input.seedRng;
      const dialogueTimer=setInterval(()=>{
        const next=document.querySelector<HTMLButtonElement>('#dialogue-next');
        const root=document.querySelector<HTMLElement>('#dialogue');
        if(next&&root&&!root.hidden)next.click();
      },30);
      try{
        await port.session.endTurn();
      }finally{
        clearInterval(dialogueTimer);
        memory.writeU8=originalWriteU8;
        for(const [name,original] of originalStages){
          port.session[name]=original;
        }
      }
      const decode=(base64:string)=>{
        const binary=atob(base64);
        const bytes=new Uint8Array(binary.length);
        for(let index=0;index<binary.length;index++)bytes[index]=binary.charCodeAt(index);
        return bytes;
      };
      const regions=input.regions.map(region=>{
        const expected=decode(input.expected[region.name]);
        const offset=region.address-memory.base;
        const actual=memory.bytes.subarray(offset,offset+expected.length);
        const differences:Array<{offset:number;native:number;web:number}>= [];
        for(let index=0;index<expected.length;index++){
          if(expected[index]!==actual[index])differences.push({
            offset:index,native:expected[index]!,web:actual[index]??-1
          });
        }
        return{
          name:region.name,differenceCount:differences.length,
          firstDifferences:differences.slice(0,64),
          native:Array.from(expected),web:Array.from(actual)
        };
      });
      return{
        regions,
        summary:{
          currentTurn:port.session.currentTurn,
          currentSide:port.session.currentSide,
          displayTurn:port.session.nativeDisplayTurn,
          stateTurn:memory.readU8(0x004b3d08+2),
          maxTurn:memory.readU8(0x004b3d08+3),
          phase:memory.readU8(0x004b3d08+5),
          rng:port.session.rng.state,
          executedScenarioBranches:[...port.session.executedScenarioBranches],
          scenarioPredicates:[...port.session.scenarioEventPredicateTrace],
          scenarioEventUnsupported:[...port.session.scenarioEventUnsupported],
          unsupported:[...port.session.lastUnsupported],
          lastEexCommand:port.session.lastEexCommand,
          occupancy:Array.from(port.state.occupancy),
          targetResource:
            port.renderer.nativeTargetResourcePresentationState(),
          rangeViewPresentations:
            port.renderer.nativeRangeViewPresentationState(),
          modeOneAreaPollTrace:
            port.session.nativeModeOneAreaPollTrace,
          battleStarted:port.session.battleStarted,
          battleEnded:port.session.battleEnded,
          writeTrace,stageTrace
        }
      };
    },{regions:turnRegions,expected:turnExpected,seedRng:nativeS45TurnSeed});
    writeFileSync(
      'test-results/native-s45-end-turn-diffs.json',
      JSON.stringify(turnResult,null,2)+'\n'
    );
    // The S_45 branch is re-entered after the story wait. Each 0x4146D4 pass
    // starts its own mode-1 polling generation, including identical rectangle
    // parameters; the retired fixed five-second RAF budget failed this path.
    expect(new Set(turnResult.summary.modeOneAreaPollTrace.map(
      (row:{generation:number})=>row.generation
    )).size).toBe(4);
    for(const comparison of turnResult.regions){
      const stateRelativeOffsets=[0x05,0x18];
      if(nativeS45AllowPresentationResidue){
        stateRelativeOffsets.push(
          0x58c,0x58d,0x58e,0x58f,0x598
        );
      }
      const unstableOffsets=comparison.name==='state'
        ?[0x05,0x18]
        :comparison.name==='battleGlobals'
          ?stateRelativeOffsets
          :comparison.name==='mapView'&&nativeS45AllowPresentationResidue
            ?[0x44,0x45,0x46,0x47,0x50]
            :[];
      const stableDifferences=comparison.native
        .map((value:number,offset:number)=>{
          if(unstableOffsets.includes(offset))return undefined;
          return value===comparison.web[offset]?undefined:{offset,value};
        })
        .filter(Boolean);
      expect(stableDifferences,comparison.name).toEqual([]);
      if(comparison.name==='state'||comparison.name==='battleGlobals'){
        // +0x05 is the 0x406730 eight-frame action/idle animation phase and
        // +0x18 is the 0x44A2FC four-frame weather phase. Both continue to
        // advance while the capture is waiting for its final screenshot, so
        // they are ranges rather than a stable instantaneous value. Every
        // other state byte remains exact.
        expect(comparison.web[0x05]).toBeGreaterThanOrEqual(0);
        expect(comparison.web[0x05]).toBeLessThan(8);
        expect(comparison.web[0x18]).toBeGreaterThanOrEqual(0);
        expect(comparison.web[0x18]).toBeLessThan(4);
      }
    }
    const readyTerrainFile=
      `${readyCapture}/new-game-player-final-snapshot-terrain.bin`;
    // The 20261105-143252 observer predates terrain export. The two later
    // independent S_45 captures both emit the same 960-byte terrain page with
    // SHA-256 620498ac...97a88, so retain a real native terrain oracle rather
    // than skipping this comparison for the older capture.
    const nativeTerrain=readFileSync(existsSync(readyTerrainFile)
      ?readyTerrainFile
      :'analysis/live-startup-20261106-020836/new-game-player-final-snapshot-terrain.bin');
    const webTerrain=await page.evaluate(
      ()=>Array.from((window as any).nativePort.state.terrain as number[])
    );
    expect(Buffer.from(webTerrain)).toEqual(nativeTerrain);
    if(nativeS45SkipPresentation){
      await page.evaluate(()=>{
        (window as any).nativePort.dialogue.setSkipPresentation(true);
      });
    }
    if(nativeS45FollowupCapture){
    const nativeFollowupEvents=await readNativeFollowupEventRows(
      `${nativeS45FollowupCapture}/events.jsonl`
    );
    for(let followupIndex=nativeS45FollowupStart;
      followupIndex<=nativeS45FollowupEnd;
      followupIndex++){
      const prefix=followupIndex===1
        ?'post-player-followup-command-109-'
        :`post-player-followup-${followupIndex}-command-109-`;
      const followRegionFile=(suffix:string)=>{
        const raw=`${prefix}${suffix}`;
        if(existsSync(`${nativeS45FollowupCapture}/${raw}`))return raw;
        return `${prefix}snapshot-${suffix}`;
      };
      const followStateFile=followRegionFile('state.bin');
      const followRegions:Array<{
        name:string;address:number;size:number;file:string;
        serializedState?:boolean;
      }>=[
        {name:'characters',address:0x004a1b68,size:0x9000,
          file:followRegionFile('characters.bin')},
        {name:'common',address:0x004b0770,size:0x2a8,
          file:followRegionFile('common.bin')},
        {name:'actors',address:0x004b2c50,size:0x73*0x24,
          file:followRegionFile('actor-records.bin')},
        {name:'state',address:0x004b3d08,size:0x4f2,
          file:followStateFile,
          serializedState:followStateFile.endsWith('-snapshot-state.bin')},
        {name:'mapView',address:0x004b4250,size:0x54,
          file:followRegionFile('map-view.bin')}
      ];
      const followBattleGlobals=followRegionFile('battle-globals.bin');
      if(existsSync(`${nativeS45FollowupCapture}/${followBattleGlobals}`)){
        followRegions.push({
          name:'battleGlobals',address:0x004b3d08,size:0x930,
          file:followBattleGlobals
        });
      }
      const nativeFollowState=readFileSync(
        `${nativeS45FollowupCapture}/${followStateFile}`
      );
      const nativeTerminalPresentation=nativeFollowState[1]!==0;
      const followExpected=Object.fromEntries(followRegions.map(region=>[
        region.name,normalizeS45LegacyClientRegion(
          readFileSync(`${nativeS45FollowupCapture}/${region.file}`),
          region.name,nativeS45LegacyClientInset
        ).toString('base64')
      ]));
      const followResult=await page.evaluate(async input=>{
        const port=(window as any).nativePort;
        const memory=port.state.memory;
        const stageTrace:Array<Record<string,unknown>>=[];
        const originalStages=new Map<string,Function>();
        const stageState=(name:string,phase:string)=>({
          name,phase,turn:port.session.currentTurn,
          stateTurn:memory.readU8(0x004b3d08+2),
          phaseByte:memory.readU8(0x004b3d08+5),
          slot14Hp:memory.readU32(0x004b2c50+14*0x24+0x10),
          slot14MaxHp:(window as any).nativePort.state.units.find(
            (unit:any)=>unit.slot===14
          )?.maxHp,
          rng:port.session.rng.state
        });
        for(const name of [
          'runAiSide','applyNativeTurnWeather','runScenarioTurnEvents',
          'runScenarioEndSignals','presentNativeBattleSideReset',
          'syncNativeBattleTurnIndex','runNativeAllyStatusPrelude',
          'applyNativeSideTurnDamage'
        ]){
          const original=port.session[name];
          if(typeof original!=='function')continue;
          originalStages.set(name,original);
          port.session[name]=async function(...args:unknown[]){
            stageTrace.push(stageState(name,'before'));
            const result=await original.apply(this,args);
            stageTrace.push(stageState(name,'after'));
            return result;
          };
        }
        const dialogueTimer=setInterval(()=>{
          const next=document.querySelector<HTMLButtonElement>('#dialogue-next');
          const root=document.querySelector<HTMLElement>('#dialogue');
          if(next&&root&&!root.hidden)next.click();
        },30);
        try{
          await port.session.endTurn();
        }finally{
          clearInterval(dialogueTimer);
          for(const [name,original] of originalStages){
            port.session[name]=original;
          }
        }
        await new Promise<void>(resolve=>{
          let remaining=10;
          const step=()=>remaining--<=0?resolve():requestAnimationFrame(step);
          requestAnimationFrame(step);
        });
        const decode=(base64:string)=>{
          const binary=atob(base64);
          const bytes=new Uint8Array(binary.length);
          for(let index=0;index<binary.length;index++){
            bytes[index]=binary.charCodeAt(index);
          }
          return bytes;
        };
        const encodeNativeBattleState=()=>{
          const source=memory.bytes.subarray(
            0x004b3d08-memory.base,
            0x004b3d08-memory.base+0x508
          );
          const output=new Uint8Array(1266);
          for(let index=0;index<4;index++)output[index]=source[index]!;
          output[4]=source[8]!;
          output[5]=source[0x0c]!;
          output[6]=source[0x0d]!;
          output[7]=source[0x0e]!;
          output[8]=source[0x0f]!;
          output[9]=source[0x11]!;
          output[10]=source[4]!;
          output[0x0b]=source[5]!;
          output[0x0c]=source[0x500]!;
          output[0x0d]=source[0x504]!;
          output[0x0e]=source[0x4fc]!;
          output[0x0f]=source[0x4fd]!;
          for(let entry=0;entry<0xfa;entry++){
            for(let byte=0;byte<5;byte++){
              output[0x10+entry*5+byte]=source[0x19+entry*5+byte]!;
            }
          }
          return output;
        };
        const regions=input.regions.map(region=>{
          const expected=decode(input.expected[region.name]);
          const offset=region.address-memory.base;
          const actual=region.serializedState
            ?encodeNativeBattleState()
            :memory.bytes.subarray(offset,offset+expected.length);
          const differences:Array<{offset:number;native:number;web:number}>= [];
          for(let index=0;index<expected.length;index++){
            if(expected[index]!==actual[index])differences.push({
              offset:index,native:expected[index]!,web:actual[index]??-1
            });
          }
          return{
            name:region.name,differenceCount:differences.length,
            firstDifferences:differences.slice(0,64),
            serializedState:Boolean(region.serializedState),
            native:Array.from(expected),web:Array.from(actual)
          };
        });
        return{
          regions,
          summary:{
            turn:port.session.currentTurn,side:port.session.currentSide,
            battleStarted:port.session.battleStarted,
            battleEnded:port.session.battleEnded,
            dialogueVisible:Boolean(port.renderer.nativeDialogueState?.()),
            confirmVisible:Boolean(port.renderer.confirmView),
            compactConfirm:port.renderer.nativeCompactConfirmState?.(),
            stateTurn:memory.readU8(0x004b3d08+2),
            weather:memory.readU8(0x004b3d08+4),
            phase:memory.readU8(0x004b3d08+5),
            rng:port.session.rng.state,
            occupancy:Array.from(port.state.occupancy),
            aiUnsupportedLeaves:Array.from(
              port.session.nativeAiUnsupportedLeaves
            ),
            actorCommands:[...port.session.actorCommandTrace],
            aiTargetScoreTrace:[
              ...port.session.nativeAiTargetScoreTrace
            ],
            aiInlineAttacks:[...port.session.nativeAiInlineAttackTrace],
            aiInlineEffects:[...port.session.nativeAiInlineEffectTrace],
            combatTrace:[...port.session.nativeCombatTrace],
            aiEffectStateWrites:port.session.nativeAiEffectStateWrites,
            eexCommandCount:port.session.eexCommandTrace.length,
            eexCommandTail:port.session.eexCommandTrace.slice(-256),
            modeOneAreaPollTrace:
              port.session.nativeModeOneAreaPollTrace,
            scenarioPresentationTrace:
              port.session.nativeScenarioPresentationTrace,
            stageTrace
          }
        };
      },{regions:followRegions,expected:followExpected});
      writeFileSync(
        `test-results/native-s45-followup-turn-${followupIndex}-diffs.json`,
        JSON.stringify(followResult,null,2)+'\n'
      );
      for(const comparison of followResult.regions){
        // At the terminal prompt native has already entered 0x42C0A2's
        // post-battle LOGO/window mode. mapView and the tail of battleGlobals
        // therefore describe the host-owned confirmation presentation rather
        // than the battlefield. The separate 0x4B3D08..0x4B41F9 state region,
        // common record, characters and all actor records remain exact.
        if(nativeTerminalPresentation
          &&(comparison.name==='mapView'
            ||comparison.name==='battleGlobals'))continue;
        // +0x540/+0x541 and +0x59C/+0x59D mirror the native live hover-cell
        // X/Y pairs at the selected and range cursor records. +0x5B6 is the
        // last 0x451DBD hatch palette cache at view +0x6E; no range layer is
        // selected at this terminal, so no cached value contributes visible
        // pixels. The capture and Web host do not synchronize pointer/draw
        // history during this turn replay.
        const unstableOffsets=comparison.name==='state'
          ?comparison.serializedState?[0x0b]:[0x05,0x18]
          :comparison.name==='battleGlobals'
            ?[
              0x05,0x18,0x540,0x541,0x58c,0x58d,0x58e,0x58f,0x598,
              0x59c,0x59d,
              ...(nativeS45AllowPresentationResidue?[0x5b6]:[])
            ]
            :comparison.name==='mapView'&&nativeS45AllowPresentationResidue
              ?[0x44,0x45,0x46,0x47,0x50]
              :[];
        const stableDifferences=comparison.native
          .map((value:number,offset:number)=>{
            if(unstableOffsets.includes(offset))return undefined;
            return value===comparison.web[offset]?undefined:{offset,value};
          }).filter(Boolean);
        expect(stableDifferences,comparison.name).toEqual([]);
      }
      expect(followResult.summary.aiUnsupportedLeaves).toEqual([]);
      const commandEvent=nativeFollowupEvents.find(row=>
        row.event==='action'&&row.name==='post-player-followup-command'
        &&(row.index??1)===followupIndex
      );
      expect(commandEvent,`follow-up ${followupIndex} command`).toBeDefined();
      if(!commandEvent)throw new Error(
        `Native follow-up ${followupIndex} command is missing`
      );
      const followEvent=nativeFollowupEvents.find(row=>
        row.event==='post-player-followup-command-snapshot'
        &&(row.index??1)===followupIndex
      );
      expect(followEvent,`follow-up ${followupIndex}`).toBeDefined();
      if(!followEvent)throw new Error(
        `Native follow-up ${followupIndex} snapshot is missing`
      );
      const commandConfirmations=nativeFollowupEvents.filter(row=>
        row.event==='action'&&row.name==='confirm-post-load-command'
        &&row.observedAt>=commandEvent.observedAt
        &&row.observedAt<=followEvent.observedAt
      );
      expect(
        commandConfirmations,
        `follow-up ${followupIndex} snapshot must precede any terminal restart confirmation`
      ).toHaveLength(1);
      const deferredConfirmations=nativeFollowupEvents.filter(row=>
        row.event==='action'
        &&row.name==='defer-post-player-followup-confirmation'
        &&(row.index??1)===followupIndex
      );
      if(followEvent.turn_state[2]>=13){
        expect(deferredConfirmations,`follow-up ${followupIndex} terminal prompt`)
          .toHaveLength(1);
        expect(deferredConfirmations[0]!.observedAt)
          .toBeLessThan(followEvent.observedAt);
      }
      expect(followResult.summary.turn).toBe(followEvent.turn_state[2]);
      expect(followResult.summary.stateTurn).toBe(followEvent.turn_state[2]);
      expect(followResult.summary.weather).toBe(followEvent.turn_state[4]);
      expect(followResult.summary.rng).toBe(
        followEvent.rng.reduce((value:number,byte:number,index:number)=>
          (value|(byte<<(index*8)))>>>0,0)
      );
    }
    }
    expect(errors).toEqual([]);
  await context.close();
});
