import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';

const args=process.argv.slice(2);
const values=new Map();
for(let index=0;index<args.length;index++){
  const key=args[index];
  if(!key?.startsWith('--'))continue;
  values.set(key.slice(2),args[++index]??'');
}

const webPath=resolve(values.get('web')??'analysis/r01-s01-web-turn-seed987654321.json');
const nativeDirectory=resolve(
  values.get('native')??'analysis/live-startup-20261107-075543'
);
const prefix=values.get('prefix')??'post-player-command-109-';
const webSection=values.get('section')??'postTurn';
const followupIndex=values.has('turn-index')
  ?Number(values.get('turn-index')):undefined;
const reportPath=values.has('report')?resolve(values.get('report')):undefined;
const web=JSON.parse(readFileSync(webPath,'utf8'));
const webTurn=followupIndex===undefined
  ?web[webSection]
  :web[webSection]?.followupTurns?.[followupIndex];
if(!webTurn)throw new Error(
  `Web capture has no ${webSection} section`
  +(followupIndex===undefined?'':` turn ${followupIndex}`)
);

const regions=[
  {name:'characters',webKey:'characters',file:`${prefix}characters.bin`},
  {name:'common',webKey:'common',file:`${prefix}common.bin`},
  {name:'actorRecords',webKey:'actors',file:`${prefix}actor-records.bin`},
  {name:'state',webKey:'state',file:`${prefix}state.bin`},
  {name:'mapView',webKey:'mapView',file:`${prefix}map-view.bin`}
];

const comparisons=regions.map(region=>{
  const expected=readFileSync(resolve(nativeDirectory,region.file));
    const actual=Uint8Array.from(webTurn[region.webKey]??[]);
  const differences=[];
  const length=Math.max(expected.length,actual.length);
  for(let offset=0;offset<length;offset++){
    if(expected[offset]!==actual[offset])differences.push({
      offset,native:expected[offset]??null,web:actual[offset]??null
    });
  }
  return{
    name:region.name,file:region.file,
    nativeLength:expected.length,webLength:actual.length,
    differenceCount:differences.length,
    firstDifferences:differences.slice(0,128)
  };
});

const report={
  web:webPath,
  native: nativeDirectory,
  section:webSection,
  turnIndex:followupIndex,
  prefix,
  beforeRng:webTurn.beforeTurn?.rngState,
  afterRng:webTurn.rngState,
  stateTurnByte:webTurn.stateTurnByte,
  regions:comparisons,
  failures:comparisons.filter(region=>region.differenceCount!==0).length
};
const encoded=JSON.stringify(report,null,2)+'\n';
console.log(encoded);
if(reportPath)writeFileSync(reportPath,encoded,'utf8');
if(report.failures)process.exitCode=1;
