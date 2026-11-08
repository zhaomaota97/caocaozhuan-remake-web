import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';


interface NativeEntryFixture {
  scenario:number;
  mapId:number;
  width:number;
  height:number;
  actors:Array<{slot:number;hex:string}>;
  initialActorsBase64:string;
  occupancyBase64:string;
  terrainBase64:string;
  dialogues?:string[];
}

const fixture=(scenario:number):NativeEntryFixture=>JSON.parse(
  readFileSync(resolve(
    `tests/fixtures/native-scenario-entry/S_${String(scenario).padStart(2,'0')}.json`
  ),'utf8')
) as NativeEntryFixture;

for(const scenario of [1,3,6,7,10,17,27,29,30,33,37,38,41,44,47,50,55]){
  test(`native scenario S_${String(scenario).padStart(2,'0')} post-map actor table`,async({page})=>{
    test.setTimeout(60_000);
    const expected=fixture(scenario);
    await page.goto(`/?scenario=${scenario}&skipStory=1`);
    await expect.poll(()=>page.evaluate(()=>Boolean(
      (window as any).nativePort?.session?.openingComplete
    )),{timeout:45_000}).toBe(true);
    const actual=await page.evaluate(()=>{
      const port=(window as any).nativePort;
      const memory=port.state.memory;
      const actors:Record<number,string>={};
      for(let slot=0;slot<115;slot++){
        const offset=0x004b2c50-memory.base+slot*36;
        actors[slot]=[...memory.bytes.subarray(offset,offset+36)]
          .map(value=>value.toString(16).padStart(2,'0')).join('');
      }
      return {
        mapId:port.state.mapId,width:port.state.width,
        height:port.state.height,actors,
        initialActors:port.session.initialActors,
        occupancy:[...port.state.occupancy],
        terrain:[...port.state.terrain],
        dialogues:port.session.dialogueTrace.map((line:any)=>line.text),
        unsupported:[...port.session.lastUnsupported]
      };
    });
    expect({
      mapId:actual.mapId,width:actual.width,height:actual.height
    }).toEqual({
      mapId:expected.mapId,width:expected.width,height:expected.height
    });
    for(const actor of expected.actors){
      expect(actual.actors[actor.slot],`actor slot ${actor.slot}`)
        .toBe(actor.hex);
    }
    expect(actual.initialActors.flat()).toEqual([
      ...Buffer.from(expected.initialActorsBase64,'base64')
    ]);
    expect(actual.occupancy).toEqual([
      ...Buffer.from(expected.occupancyBase64,'base64')
    ]);
    expect(actual.terrain).toEqual([
      ...Buffer.from(expected.terrainBase64,'base64')
    ]);
    if(expected.dialogues)expect(actual.dialogues).toEqual(expected.dialogues);
    expect(actual.unsupported).toEqual([]);
  });
}
