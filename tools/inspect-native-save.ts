import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {
  nativeReadBattleSave,readNativeBattleStatePartition
} from '../src/native/save/battleSave';
import {
  nativeReadScenarioObject,nativeWriteScenarioObject
} from '../src/native/save/scenarioObject';
import {
  NATIVE_CHARACTER_SAVE_COUNT,NATIVE_CHARACTER_SAVE_OFFSET,
  NATIVE_CHARACTER_SAVE_SIZE,nativeReadCharacterRecord
} from '../src/native/save/characterTable';

const [characterPath,savePath,eventPath]=process.argv.slice(2);
if(!characterPath||!savePath){
  throw new Error(
    'usage: vite-node tools/inspect-native-save.ts <SVxxD.E5S> <SVxxS.E5S> [SVxxE.E5S]'
  );
}

const characterSource=new Uint8Array(readFileSync(resolve(characterPath)));
const saveSource=new Uint8Array(readFileSync(resolve(savePath)));
const characters=[];
for(let index=0;index<NATIVE_CHARACTER_SAVE_COUNT;index++){
  const offset=NATIVE_CHARACTER_SAVE_OFFSET+index*NATIVE_CHARACTER_SAVE_SIZE;
  const source=characterSource.subarray(
    offset,offset+NATIVE_CHARACTER_SAVE_SIZE
  );
  const record={bytes:new Uint8Array(0x48)};
  nativeReadCharacterRecord(record,source);
  if(record.bytes.every(value=>value===0))continue;
  characters.push({
    identity:index,
    classId:record.bytes[0x2b],
    level:record.bytes[0x2c],
    experience:record.bytes[0x2d]
  });
}

const actors=nativeReadBattleSave(saveSource);
const state=readNativeBattleStatePartition(saveSource);
const activeActors=actors
  .filter(actor=>actor.unitId!==0xffff&&actor.stateByte!==0)
  .map(actor=>({
    slot:actor.slot,unitId:actor.unitId,hp:actor.hp,mp:actor.mp,
    x:actor.x,y:actor.y,stateByte:actor.stateByte
  }));

let eventRoundTripMismatch=-1;
if(eventPath){
  const source=new Uint8Array(readFileSync(resolve(eventPath)));
  const object={bytes:new Uint8Array(0x3e91)};
  nativeReadScenarioObject(object,source);
  const output=new Uint8Array(source.length);
  nativeWriteScenarioObject(object,output);
  eventRoundTripMismatch=output.findIndex(
    (value,index)=>value!==source[index]
  );
}

console.log(JSON.stringify({
  characterBytes:characterSource.length,
  saveBytes:saveSource.length,
  characterCount:characters.length,
  characters,
  activeActors,
  eventRoundTripMismatch,
  statePrefix:[...state.state.subarray(0,0x20)],
  occupancyActors:new Set([...state.occupancy].filter(
    slot=>slot!==0xff
  )).size
},null,2));
