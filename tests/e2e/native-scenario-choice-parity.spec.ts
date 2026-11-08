import {expect,test} from '@playwright/test';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';

interface Fixture {
  scenario:number;
  mapId:number;
  width:number;
  height:number;
  actors:Array<{slot:number;hex:string}>;
  initialActorsBase64:string;
  occupancyBase64:string;
  terrainBase64:string;
  dialogues?:string[];
  choices?:Array<{defaultChoice:number;selected:number}>;
}

interface ChoiceCase {
  scenario:number;choice?:number;choices?:readonly number[];fixtureDirectory:string;
}

const cases:ChoiceCase[]=[
  {scenario:33,choice:1,fixtureDirectory:'native-scenario-entry-choice1'},
  {scenario:41,choice:1,fixtureDirectory:'native-scenario-entry-choice1'},
  {scenario:33,choice:2,fixtureDirectory:'native-scenario-entry-choice2'},
  {scenario:41,choice:2,fixtureDirectory:'native-scenario-entry-choice2'},
  {
    scenario:42,choices:[2,2,2],
    fixtureDirectory:'native-scenario-entry-multi-choice-s42-222'
  },
  {
    scenario:42,choices:[2,1],
    fixtureDirectory:'native-scenario-entry-multi-choice-s42-21'
  },
  {
    scenario:17,choices:[2,1,2,1],
    fixtureDirectory:'native-scenario-entry-multi-choice-s17-2121'
  },
  {
    scenario:42,choices:[2,2,1],
    fixtureDirectory:'native-scenario-entry-multi-choice-s42-221'
  },
  {
    scenario:42,choices:[2,2,3],
    fixtureDirectory:'native-scenario-entry-multi-choice-s42-223-fallback'
  }
];

for(const row of cases){
  const selection=row.choices?`choices ${row.choices.join('/')}`:`choice ${row.choice}`;
  test(`native scenario S_${String(row.scenario).padStart(2,'0')} ${selection}`,async({page})=>{
    test.setTimeout(60_000);
    const expected=JSON.parse(readFileSync(resolve(
      `tests/fixtures/${row.fixtureDirectory}/`+
      `S_${String(row.scenario).padStart(2,'0')}.json`
    ),'utf8')) as Fixture;
    const query=row.choices
      ?`debug=1&choices=${row.choices.join(',')}`:`debug=1&choice=${row.choice}`;
    await page.goto(
      `/?scenario=${row.scenario}&skipStory=1&${query}`
    );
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
        choices:port.session.choiceTrace.map((choice:any)=>({
          defaultChoice:choice.defaultChoice,selected:choice.selected
        })),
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
    expect(actual.dialogues).toEqual(expected.dialogues);
    if(expected.choices)expect(actual.choices).toEqual(expected.choices);
    expect(actual.unsupported).toEqual([]);
  });
}
