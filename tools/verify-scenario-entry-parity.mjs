import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {chromium} from 'playwright';


const root=resolve(import.meta.dirname,'..');
const baseUrl=process.argv.find(value=>value.startsWith('--url='))
  ?.slice('--url='.length)??'http://127.0.0.1:5175';
const nativeDirectory=resolve(
  root,
  process.argv.find(value=>value.startsWith('--native='))
    ?.slice('--native='.length)??'analysis/native-scenario-entry'
);
const scenarioArg=process.argv.find(value=>value.startsWith('--scenario='));
const scenarios=scenarioArg
  ?[Number(scenarioArg.slice('--scenario='.length))]
  :Array.from({length:57},(_,index)=>index+1);
const choiceArg=process.argv.find(value=>value.startsWith('--choice='));
const choice=choiceArg?Number(choiceArg.slice('--choice='.length)):undefined;
const choicesArg=process.argv.find(value=>value.startsWith('--choices='));
const choices=choicesArg?.slice('--choices='.length).split(',').map(Number);
if(choice!==undefined&&choices!==undefined){
  throw new Error('use either --choice or --choices, not both');
}
if(choices!==undefined&&(
  !choices.length||choices.some(value=>![1,2,3].includes(value))
)){
  throw new Error('--choices must contain values in 1,2,3');
}
const browser=await chromium.launch({channel:'msedge',headless:true});
const rows=[];

function byteMismatches(expected,actual){
  if(expected.length!==actual.length){
    return [{offset:-1,expectedLength:expected.length,actualLength:actual.length}];
  }
  const mismatches=[];
  for(let offset=0;offset<expected.length;offset++){
    if(expected[offset]!==actual[offset]){
      mismatches.push({
        offset,expected:expected[offset],actual:actual[offset]
      });
    }
  }
  return mismatches;
}

try{
  for(const scenario of scenarios){
    const name=`S_${String(scenario).padStart(2,'0')}`;
    const native=JSON.parse(await readFile(
      resolve(nativeDirectory,`${name}.json`),'utf8'
    ));
    const page=await browser.newPage({viewport:{width:1280,height:880}});
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    let web;
    try{
      const choiceQuery=choices!==undefined
        ?`&debug=1&choices=${choices.join(',')}`
        :choice===undefined?'':`&debug=1&choice=${choice}`;
      await page.goto(
        `${baseUrl}/?scenario=${scenario}&skipStory=1${choiceQuery}`
      );
      await page.waitForFunction(
        ()=>Boolean(window.nativePort?.session?.openingComplete),
        null,{timeout:45_000}
      );
      web=await page.evaluate(()=>{
        const port=window.nativePort;
        const memory=port.state.memory;
        const actors=[];
        for(let slot=0;slot<115;slot++){
          const offset=0x004b2c50-memory.base+slot*36;
          actors.push(Array.from(memory.bytes.subarray(offset,offset+36)));
        }
        return {
          mapId:port.state.mapId,width:port.state.width,
          height:port.state.height,actors,
          initialActors:port.session.initialActors,
          occupancy:[...port.state.occupancy],
          terrain:[...port.state.terrain],
          terrainCommands:[...port.session.terrainCommandTrace],
          actorCommands:[...port.session.actorCommandTrace],
          actorPlacements:[...port.session.actorPlacementTrace],
          moveTargets:[...port.session.eexMoveTargetTrace],
          eexCommandTrace:[...port.session.eexCommandTrace],
          dialogueTrace:[...port.session.dialogueTrace],
          choiceTrace:[...port.session.choiceTrace],
          unsupported:[...port.session.lastUnsupported]
        };
      });
    }finally{
      await page.close();
    }
    const actorMismatches=[];
    for(let slot=0;slot<115;slot++){
      const expected=Array.from(
        Buffer.from(native.actors[slot],'hex')
      );
      const actual=web.actors[slot];
      const differences=byteMismatches(expected,actual);
      if(differences.length){
        actorMismatches.push({
          slot,offsets:differences.map(row=>row.offset),
          expected:native.actors[slot],
          actual:Buffer.from(actual).toString('hex'),
          differences
        });
      }
    }
    const occupancyMismatches=byteMismatches(
      native.occupancy,web.occupancy
    );
    const initialActorMismatches=[];
    for(let slot=0;slot<115;slot++){
      const expected=native.initialActors?.[slot];
      if(!expected)continue;
      const actual=web.initialActors[slot];
      const differences=byteMismatches(
        Array.from(Buffer.from(expected,'hex')),actual
      );
      if(differences.length)initialActorMismatches.push({
        slot,expected,actual:Buffer.from(actual).toString('hex'),differences
      });
    }
    const terrainMismatches=native.terrain
      ?byteMismatches(native.terrain,web.terrain)
      :[];
    const nativeTerrainCommands=(native.terrainCommands??[]).map(command=>({
      kind:command.kind,x:command.x,y:command.y,before:command.before,
      after:command.after,token:command.token,
      replacement:command.kind==='set'?command.variant:undefined
    }));
    const webTerrainCommands=web.terrainCommands.map(command=>({
      kind:command.kind,x:command.x,y:command.y,before:command.before,
      after:command.after,token:command.token,replacement:command.replacement
    }));
    const terrainCommandMismatchIndex=native.terrainCommands
      ?Array.from({
        length:Math.max(nativeTerrainCommands.length,webTerrainCommands.length)
      }).findIndex((_,index)=>JSON.stringify(nativeTerrainCommands[index])
        !==JSON.stringify(webTerrainCommands[index]))
      :-1;
    // Native dispatch includes condition-opcode probes evaluated as part of a
    // branch. Web stores those predicates on the branch node and only traces
    // executed body commands, so predicate opcodes must be excluded from the
    // command-sequence comparison.
    const predicateOpcodes=new Set([
      2,3,5,7,19,37,38,45,46,54,55,63,64,65,66,67
    ]);
    const nativeEexCommands=(native.dispatches??[]).filter(command=>
      command.opcode!==0&&!predicateOpcodes.has(command.opcode)
    );
    const webEexCommands=web.eexCommandTrace.filter(command=>
      command.opcode!==0
    );
    const nativeEexStart=Math.max(
      0,nativeEexCommands.findIndex(command=>
        command.opcode===webEexCommands[0]?.opcode)
    );
    const nativeEexAligned=nativeEexCommands.slice(nativeEexStart);
    const eexOpcodeMismatchIndex=Array.from({
      length:Math.max(nativeEexAligned.length,webEexCommands.length)
    }).findIndex((_,index)=>nativeEexAligned[index]?.opcode
      !==webEexCommands[index]?.opcode);
    const nativeDialogues=(native.calls??[]).filter(
      call=>call.kind==='dialogue'
    ).map(call=>new TextDecoder('gbk').decode(
      Uint8Array.from(call.bytes??[])
    ));
    const webDialogues=web.dialogueTrace.map(line=>line.text);
    const dialogueMismatchIndex=Array.from({
      length:Math.max(nativeDialogues.length,webDialogues.length)
    }).findIndex((_,index)=>nativeDialogues[index]!==webDialogues[index]);
    const nativeChoiceCalls=(native.calls??[])
      .filter(call=>call.kind==='choice');
    const hasChoiceOptionCounts=nativeChoiceCalls.length>0
      &&nativeChoiceCalls.every(call=>Number.isInteger(call.optionCount));
    const nativeChoices=nativeChoiceCalls.map(call=>({
      defaultChoice:call.defaultChoice,selected:call.selectedChoice,
      ...(hasChoiceOptionCounts?{optionCount:call.optionCount}:{})
    }));
    const webChoices=web.choiceTrace.map(call=>({
      defaultChoice:call.defaultChoice,selected:call.selected,
      ...(hasChoiceOptionCounts?{optionCount:call.options.length}:{})
    }));
    const choiceMismatchIndex=nativeChoices.length
      ?Array.from({
        length:Math.max(nativeChoices.length,webChoices.length)
      }).findIndex((_,index)=>JSON.stringify(nativeChoices[index])
        !==JSON.stringify(webChoices[index]))
      :-1;
    const nativeActorCommands=(native.calls??[]).filter(call=>
      ['show-actor','move-request'].includes(call.kind)
    );
    const nativeActorPlacements=(native.actorPlacements??[]).map(placement=>({
      unitId:placement.unitId,x:placement.x,y:placement.y,
      direction:placement.direction,result:placement.result
    }));
    const hasNativeActorPlacements=Object.hasOwn(native,'actorPlacements');
    const webActorPlacements=web.actorPlacements.map(placement=>({
      unitId:placement.unitId,x:placement.x,y:placement.y,
      direction:placement.direction,result:placement.result
    }));
    const actorPlacementMismatchIndex=hasNativeActorPlacements
      ?Array.from({
        length:Math.max(
          nativeActorPlacements.length,webActorPlacements.length
        )
      }).findIndex((_,index)=>JSON.stringify(nativeActorPlacements[index])
        !==JSON.stringify(webActorPlacements[index]))
      :-1;
    const normalizeNativeActorCommand=command=>command.kind==='move-request'
      ?{kind:'move',unitId:command.actor,x:command.x,y:command.y,
        direction:command.direction}
      :{kind:'show',unitId:command.unitId};
    const normalizeWebActorCommand=command=>command.kind==='move'
      ?{kind:'move',unitId:command.unitId,x:command.requested?.[0],
        y:command.requested?.[1],direction:command.requested?.[2]}
      :{kind:'show',unitId:command.unitId};
    const nativeActorCommandSequence=nativeActorCommands.map(
      normalizeNativeActorCommand
    );
    // The native `calls` stream records 0x4570EE show-actor and opcode-50
    // move-request entries. Opcode-76 mode 1 instead enters 0x442B03 through
    // the 0x414F42 appearance path, which is represented in the native probe
    // by actorPositionCommands rather than show-actor. Keep those command
    // families separate so an expected mode-1 placement is not mistaken for
    // an extra 0x4570EE call.
    const webActorCommandSequence=web.actorCommands
      .filter(command=>command.kind!=='show-index')
      .map(normalizeWebActorCommand);
    const actorCommandMismatchIndex=Array.from({
      length:Math.max(
        nativeActorCommandSequence.length,
        webActorCommandSequence.length
      )
    }).findIndex((_,index)=>JSON.stringify(
      nativeActorCommandSequence[index]
    )!==JSON.stringify(webActorCommandSequence[index]));
    const identity={
      mapId:web.mapId===native.mapId,
      width:web.width===native.mapWidth,
      height:web.height===native.mapHeight
    };
    const row={
      scenario,name,native:{
        mapId:native.mapId,width:native.mapWidth,height:native.mapHeight
      },
      web:{mapId:web.mapId,width:web.width,height:web.height},
      identity,actorMismatchCount:actorMismatches.length,
      actorOffsetCounts:actorMismatches.reduce((counts,mismatch)=>{
        for(const offset of mismatch.offsets){
          counts[offset]=(counts[offset]??0)+1;
        }
        return counts;
      },{}),
      actorMismatches:actorMismatches.slice(0,8),
      initialActorMismatchCount:initialActorMismatches.length,
      initialActorMismatches:initialActorMismatches.slice(0,8),
      occupancyMismatchCount:occupancyMismatches.length,
      occupancyMismatches:occupancyMismatches.slice(0,16),
      terrainMismatchCount:terrainMismatches.length,
      terrainMismatches:terrainMismatches.slice(0,16),
      terrainCommandMismatchIndex,
      nativeTerrainCommands:nativeTerrainCommands.slice(
        Math.max(0,terrainCommandMismatchIndex-2),
        terrainCommandMismatchIndex+5
      ),
      webTerrainCommands:webTerrainCommands.slice(
        Math.max(0,terrainCommandMismatchIndex-2),
        terrainCommandMismatchIndex+5
      ),
      eexOpcodeMismatchIndex,
      dialogueMismatchIndex,
      choiceMismatchIndex,
      nativeChoices,
      webChoices,
      nativeDialogues:nativeDialogues.slice(
        Math.max(0,dialogueMismatchIndex-2),dialogueMismatchIndex+5
      ),
      webDialogues:webDialogues.slice(
        Math.max(0,dialogueMismatchIndex-2),dialogueMismatchIndex+5
      ),
      nativeEexCommands:nativeEexAligned.slice(
        Math.max(0,eexOpcodeMismatchIndex-3),
        eexOpcodeMismatchIndex+6
      ),
      webEexCommands:webEexCommands.slice(
        Math.max(0,eexOpcodeMismatchIndex-3),
        eexOpcodeMismatchIndex+6
      ),
      nativeActorCommands,
      webActorCommands:web.actorCommands,
      actorPlacementMismatchIndex,
      hasNativeActorPlacements,
      nativeActorPlacements,
      webActorPlacements,
      actorCommandMismatchIndex,
      nativeActorCommandSequence:
        nativeActorCommandSequence.slice(
          Math.max(0,actorCommandMismatchIndex-3),
          actorCommandMismatchIndex+6
        ),
      webActorCommandSequence:
        webActorCommandSequence.slice(
          Math.max(0,actorCommandMismatchIndex-3),
          actorCommandMismatchIndex+6
        ),
      webMoveTargets:web.moveTargets,
      webRuntimeModeTransitions:web.eexCommandTrace.reduce(
        (rows,command)=>{
          const previous=rows.at(-1)?.runtimeMode;
          if(!rows.length||previous!==command.runtimeMode){
            rows.push({offset:command.offset,opcode:command.opcode,
              runtimeMode:command.runtimeMode});
          }
          return rows;
        },[]),
      unsupported:web.unsupported,errors
    };
    rows.push(row);
    console.log(
      `${name}: actors=${actorMismatches.length} `
      +`initial=${initialActorMismatches.length} `
      +`occupancy=${occupancyMismatches.length} `
      +`terrain=${terrainMismatches.length} `
      +`terrainCommands=${terrainCommandMismatchIndex} `
      +`eexOpcodes=${eexOpcodeMismatchIndex} `
      +`dialogues=${dialogueMismatchIndex} `
      +`choices=${choiceMismatchIndex} `
      +`actorCommands=${actorCommandMismatchIndex} `
      +`actorPlacements=${actorPlacementMismatchIndex} `
      +`identity=${Object.values(identity).every(Boolean)}`
    );
  }
}finally{
  await browser.close();
}

const failures=rows.filter(row=>row.actorMismatchCount
  ||row.initialActorMismatchCount
  ||row.occupancyMismatchCount||row.terrainMismatchCount
  ||row.terrainCommandMismatchIndex>=0
  ||row.eexOpcodeMismatchIndex>=0
  ||row.dialogueMismatchIndex>=0
  ||row.choiceMismatchIndex>=0
  ||row.actorCommandMismatchIndex>=0
  ||row.actorPlacementMismatchIndex>=0
  ||row.unsupported.length||row.errors.length
  ||!Object.values(row.identity).every(Boolean));
const output=resolve(root,'analysis',`scenario-entry-parity-${Date.now()}.json`);
await mkdir(resolve(root,'analysis'),{recursive:true});
await writeFile(output,`${JSON.stringify({
  baseUrl,...(choice===undefined?{}:{choice}),
  ...(choices===undefined?{}:{choices}),rows,failures
},null,2)}\n`);
console.log(`scenarios=${rows.length} failures=${failures.length} evidence=${output}`);
if(failures.length)process.exitCode=1;
