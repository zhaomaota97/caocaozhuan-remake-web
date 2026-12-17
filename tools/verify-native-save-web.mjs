import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {chromium} from 'playwright';

const [savePath,characterPath,thirdPath,fourthPath]
  =process.argv.slice(2);
const eventPath=thirdPath&&!thirdPath.startsWith('http')?thirdPath:undefined;
const baseUrl=thirdPath?.startsWith('http')
  ?thirdPath:(fourthPath??'http://127.0.0.1:5175');
if(!savePath){
  throw new Error(
    'usage: node tools/verify-native-save-web.mjs <SVxxS.E5S> [SVxxD.E5S] [SVxxE.E5S] [baseUrl]'
  );
}

const saveBase64=readFileSync(resolve(savePath)).toString('base64');
const characterBase64=characterPath
  ?readFileSync(resolve(characterPath)).toString('base64'):undefined;
const eventBase64=eventPath
  ?readFileSync(resolve(eventPath)).toString('base64'):undefined;
const browser=await chromium.launch({channel:'msedge',headless:true});
try{
  const page=await browser.newPage();
  await page.goto(`${baseUrl}/?scenario=0&skipStory=1`);
  await page.waitForFunction(()=>Boolean(window.nativePort?.session?.openingComplete),null,{
    timeout:30_000
  });
  const result=await page.evaluate(({base64,characterBase64,eventBase64})=>{
    const port=window.nativePort;
    const source=Uint8Array.from(atob(base64),character=>character.charCodeAt(0));
    port.session.loadNativeBattleSave(source);
    let characterRoundTripMismatch=-1;
    if(characterBase64){
      const characterSource=Uint8Array.from(
        atob(characterBase64),character=>character.charCodeAt(0)
      );
      port.session.setNativeCommonData(characterSource);
      port.session.readNativeCharacterData(characterSource);
      const output=new Uint8Array(characterSource.length);
      port.session.writeNativeCharacterData(output);
      const start=0x14dc,end=start+512*32;
      for(let index=start;index<end;index++){
        if(output[index]!==characterSource[index]){
          characterRoundTripMismatch=index;
          break;
        }
      }
    }
    let eventRoundTripMismatch=-1;
    let scenarioLookupCount=0;
    let scenarioRecordCount=0;
    if(eventBase64){
      const eventSource=Uint8Array.from(
        atob(eventBase64),character=>character.charCodeAt(0)
      );
      const object={bytes:new Uint8Array(0x3e91)};
      port.saveTools.nativeReadScenarioObject(object,eventSource);
      const output=new Uint8Array(eventSource.length);
      port.saveTools.nativeWriteScenarioObject(object,output);
      eventRoundTripMismatch=output.findIndex(
        (value,index)=>value!==eventSource[index]
      );
      port.session.loadNativeScenarioObject(eventSource);
      scenarioLookupCount=Object.keys(port.session.scenarioLookup??{}).length;
      scenarioRecordCount=port.state.nativeScenarioRecords?.length??0;
    }
    const parsed=port.saveTools.readNativeBattleStatePartition(source);
    const mismatches=[];
    const missing=[];
    for(const record of parsed.actors){
      if(record.unitId===0xffff)continue;
      const unit=port.state.units.find(candidate=>candidate.slot===record.slot);
      if(!unit||unit.unitId!==record.unitId){
        missing.push({slot:record.slot,unitId:record.unitId});
        continue;
      }
      const address=0x004b2c50+record.slot*0x24;
      const actual={
        hp:port.state.memory.readU32(address+0x10),
        mp:port.state.memory.readU32(address+0x14),
        x:port.state.memory.readU8(address+6),
        y:port.state.memory.readU8(address+7),
        status:port.state.memory.readU8(address+0x0c),
        flags:port.state.memory.readU8(address+0x0d),
        direction:port.state.memory.readU8(address+0x0f),
        state1e:port.state.memory.readU8(address+0x1e)
      };
      const expected={
        hp:record.hp,mp:record.mp,x:record.x,y:record.y,
        status:record.stateByte,flags:record.record[0x0f],
        direction:record.record[0x11],state1e:record.record[0x18]
      };
      if(JSON.stringify(actual)!==JSON.stringify(expected)){
        mismatches.push({slot:record.slot,actual,expected});
      }
    }
    const occupancyMismatch=port.state.occupancy.findIndex(
      (value,index)=>value!==parsed.occupancy[index]
    );
    return {
      actorCount:parsed.actors.filter(record=>record.unitId!==0xffff).length,
      occupied:new Set([...port.state.occupancy].filter(
        value=>value!==0xff
      )).size,
      missing,mismatches,
      occupancyMismatch,characterRoundTripMismatch,
      eventRoundTripMismatch,scenarioLookupCount,scenarioRecordCount
    };
  },{base64:saveBase64,characterBase64,eventBase64});
  console.log(JSON.stringify(result,null,2));
  if(result.missing.length||result.mismatches.length
    ||result.occupancyMismatch!==-1
    ||result.characterRoundTripMismatch!==-1
    ||result.eventRoundTripMismatch!==-1
    ||(eventBase64&&result.scenarioRecordCount!==0x73)){
    process.exitCode=1;
  }
}finally{
  await browser.close();
}
