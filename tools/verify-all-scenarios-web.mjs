import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {chromium} from 'playwright';

const baseUrl=process.argv[2]??'http://127.0.0.1:5175';
const scenarioArg=process.argv.find(value=>value.startsWith('--scenario='));
const strictNative=!process.argv.includes('--allow-native-mismatch');
const strictActors=process.argv.includes('--strict-actors');
const waitPlayer=process.argv.includes('--wait-player');
const selectedScenarios=scenarioArg
  ?[Number(scenarioArg.slice('--scenario='.length))]
  :Array.from({length:58},(_,index)=>index);
const outputDirectory=resolve('analysis');
const terrainIndex=JSON.parse(readFileSync(
  'data/scenarios/native-terrain-index.json','utf8'
).replace(/^\uFEFF/,''));
mkdirSync(outputDirectory,{recursive:true});
const browser=await chromium.launch({channel:'msedge',headless:true});
const scenarios=[];
try{
  for(const scenario of selectedScenarios){
    const suffix=String(scenario).padStart(2,'0');
    const nativeDocument=scenario===0?undefined:JSON.parse(readFileSync(
      `data/scenarios/native-units/S_${suffix}.json`,
      'utf8'
    ));
    // native-units is the pre-script scenario template. S_01-S_57 execute the
    // root EEX branch after the checkpoint, so their post-opening actor table
    // must be compared with the native scenario-entry oracle, not the template.
    const nativeEntry=scenario===0?undefined:JSON.parse(readFileSync(
      `analysis/native-scenario-entry/S_${suffix}.json`,
      'utf8'
    ));
    const nativeActorExpectations=scenario===0?[]:nativeEntry.actors.map(
      (actorHex,slot)=>({slot,actorHex})
    );
    const nativeInitialActorExpectations=nativeEntry?.initialActors?.map(
      (actorHex,slot)=>({slot,actorHex})
    )??[];
    const nativeActorSource=scenario===0?'unavailable':`S_${suffix}.json actors`;
    const nativeInitialActorSource=scenario===0?'unavailable'
      :`S_${suffix}.json initialActors`;
    let row;
    for(let attempt=0;attempt<3;attempt++){
      const page=await browser.newPage({viewport:{width:1280,height:880}});
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      let openingComplete=false;
      let playerReady=false;
      let result;
      try{
        await page.goto(`${baseUrl}/?scenario=${scenario}&skipStory=1`);
        await page.waitForFunction(
          ()=>Boolean(window.nativePort?.state),null,{timeout:30_000}
        );
        const deadline=Date.now()+45_000;
        while(Date.now()<deadline){
          const readiness=await page.evaluate(()=>{
            const session=window.nativePort?.session;
            return{
              openingComplete:Boolean(session?.openingComplete),
              playerReady:Boolean(
                session?.battleStarted&&session.currentSide==='player'
                &&!session.inTransition
              )
            };
          });
          openingComplete=readiness.openingComplete;
          playerReady=readiness.playerReady;
          if(waitPlayer?readiness.playerReady:openingComplete)break;
          const next=page.locator('#dialogue-next');
          if(await next.isVisible().catch(()=>false)){
            await next.click({timeout:2_000}).catch(()=>{});
          }
          await page.waitForTimeout(50);
        }
        result=await page.evaluate(({
          nativeDocument,nativeActorExpectations,
          nativeInitialActorExpectations,nativeActorSource,
          nativeInitialActorSource,terrainIndex
        })=>{
          const port=window.nativePort;
          const units=port.state.units.map(unit=>{
            const address=0x004b2c50+unit.slot*0x24;
            return {
              slot:unit.slot,unitId:unit.unitId,x:unit.x,y:unit.y,
              hidden:unit.hidden,
              status:port.state.memory.readU8(address+0x0c)
            };
          });
          const presented=units.filter(unit=>!unit.hidden&&unit.status===2);
          const duplicateCells=[];
          const occupied=new Set();
          for(const unit of presented){
            const key=`${unit.x},${unit.y}`;
            if(occupied.has(key))duplicateCells.push(key);
            occupied.add(key);
          }
          const actorMismatches=[];
          for(const expected of nativeActorExpectations){
              const offset=0x004b2c50+expected.slot*0x24-port.state.memory.base;
              const actualHex=[...port.state.memory.bytes.subarray(
                offset,offset+0x24
              )].map(value=>value.toString(16).padStart(2,'0')).join('');
              if(actualHex!==expected.actorHex){
                const offsets=[];
                for(let index=0;index<0x24;index++){
                  if(actualHex.slice(index*2,index*2+2)
                    !==expected.actorHex.slice(index*2,index*2+2))offsets.push(index);
                }
                actorMismatches.push({
                  slot:expected.slot,offsets,
                  expected:expected.actorHex,
                  actual:actualHex
                });
              }
          }
          const initialActorMismatches=[];
          if(Array.isArray(port.session.initialActors)){
            for(const expected of nativeInitialActorExpectations){
              const actualValue=port.session.initialActors[expected.slot];
              const actualHex=typeof actualValue==='string'
                ?actualValue
                :Array.isArray(actualValue)||actualValue instanceof Uint8Array
                  ?[...actualValue].map(value=>
                    Number(value).toString(16).padStart(2,'0')
                  ).join('')
                  :undefined;
              if(typeof actualHex!=='string'){
                initialActorMismatches.push({
                  slot:expected.slot,offsets:[-1],expected:expected.actorHex,
                  actual:String(actualValue)
                });
                continue;
              }
              if(actualHex!==expected.actorHex){
                const offsets=[];
                for(let index=0;index<0x24;index++){
                  if(actualHex.slice(index*2,index*2+2)
                    !==expected.actorHex.slice(index*2,index*2+2))offsets.push(index);
                }
                initialActorMismatches.push({
                  slot:expected.slot,offsets,
                  expected:expected.actorHex,actual:actualHex
                });
              }
            }
          }
          const expectedMap=nativeDocument
            ?terrainIndex[String(nativeDocument.mapId)]
            :undefined;
          const nativeMismatches={
            actorSource:nativeActorSource,
            actorSlots:actorMismatches.length,
            actorOffsetCounts:actorMismatches.reduce((counts,mismatch)=>{
              for(const offset of mismatch.offsets){
                counts[offset]=(counts[offset]??0)+1;
              }
              return counts;
            },{}),
            actorDetails:actorMismatches.slice(0,4),
            initialActorSource:nativeInitialActorSource,
            initialActorSlots:initialActorMismatches.length,
            initialActorOffsetCounts:initialActorMismatches.reduce(
              (counts,mismatch)=>{
                for(const offset of mismatch.offsets){
                  counts[offset]=(counts[offset]??0)+1;
                }
                return counts;
              },{}
            ),
            initialActorDetails:initialActorMismatches.slice(0,4),
            mapId:nativeDocument&&port.state.mapId!==nativeDocument.mapId,
            width:nativeDocument&&port.state.width!==nativeDocument.width,
            height:nativeDocument&&port.state.height!==nativeDocument.height,
            unitCount:nativeDocument&&port.state.units.length!==nativeDocument.units.length
              ?{expected:nativeDocument.units.length,actual:port.state.units.length}
              :false,
            occupancy:nativeDocument?port.state.occupancy.findIndex(
              (value,index)=>value!==nativeDocument.occupancy[index]
            ):undefined,
            terrain:expectedMap?port.state.terrain.findIndex(
              (value,index)=>value!==expectedMap.terrain.value[index]
            ):undefined
          };
          return {
            title:document.querySelector('#inspector h1')?.textContent??'',
            mapId:port.state.mapId,width:port.state.width,height:port.state.height,
            unitCount:units.length,visibleUnits:units.filter(unit=>!unit.hidden).length,
            presentedUnits:presented.length,duplicateCells,
            unsupported:[...port.session.lastUnsupported],
            unsupportedEffects:port.renderer.nativeUnsupportedEffectRecords?.()??[],
            rendering:Boolean(port.renderer.canvas.width&&port.renderer.canvas.height),
            session:{
              openingComplete:Boolean(port.session.openingComplete),
              battleStarted:Boolean(port.session.battleStarted),
              currentSide:port.session.currentSide,
              inTransition:Boolean(port.session.inTransition)
            },
            nativeMismatches
          };
        },{
          nativeDocument,nativeActorExpectations,
          nativeInitialActorExpectations,nativeActorSource,
          nativeInitialActorSource,terrainIndex
        });
      }catch(error){
        errors.push(String(error));
      }
      const transient=errors.some(error=>
        error.includes('Execution context was destroyed')
      );
      await page.close();
      if(transient&&attempt<2)continue;
      row={scenario,attempts:attempt+1,openingComplete,playerReady,errors,...result};
      break;
    }
    scenarios.push(row);
    console.log(`${scenario}: ${row.openingComplete?'complete':'FAILED'} ${
      row.rendering?`units=${row.presentedUnits}/${row.unitCount} map=${row.mapId}`:'no-state'
    }${row.duplicateCells?.length?` duplicates=${row.duplicateCells.join(';')}`:''}${
      row.unsupportedEffects?.length?` unsupportedEffects=${row.unsupportedEffects.map(x=>x.recordIndex).join(';')}`:''}`
    );
  }
}finally{
  await browser.close();
}
const nativeFailure=(row)=>row.nativeMismatches&&(
  row.nativeMismatches.mapId||row.nativeMismatches.width
  ||row.nativeMismatches.height||row.nativeMismatches.unitCount
  ||(strictActors&&(
    row.nativeMismatches.actorSlots||row.nativeMismatches.initialActorSlots
  ))
);
const failures=scenarios.filter(row=>!row.openingComplete||row.errors.length
  ||row.unsupported?.length||row.unsupportedEffects?.length
  ||row.duplicateCells?.length||!row.rendering
  ||(waitPlayer&&!row.playerReady)
  ||(strictNative&&nativeFailure(row)));
const path=resolve(outputDirectory,`all-scenarios-web-${Date.now()}.json`);
writeFileSync(path,`${JSON.stringify({
  baseUrl,strictActors,waitPlayer,scenarios,failures
},null,2)}\n`);
console.log(`scenarios=${scenarios.length} failures=${failures.length} evidence=${path}`);
if(failures.length)process.exitCode=1;
