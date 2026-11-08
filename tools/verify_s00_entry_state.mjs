import {readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';

const args=process.argv.slice(2);
const values=new Map();
for(let index=0;index<args.length;index++){
  const key=args[index];
  if(!key?.startsWith('--'))continue;
  values.set(key.slice(2),args[++index]??'');
}
const nativeDir=resolve(
  values.get('native-dir')??'tests/fixtures/native-s00-new-game-entry'
);
const webPath=resolve(values.get('web')??'analysis/s00-entry-state.json');
const output=resolve(values.get('output')??webPath.replace(/\.json$/,'-verification.json'));
const capture=JSON.parse(readFileSync(webPath,'utf8'));
const diffs=(actual,expected)=>Array.from(actual).flatMap((value,offset)=>
  value===expected[offset]?[]:[{offset,actual:value,expected:expected[offset]}]
);
const compare=(state,prefix,actorFile)=> {
  const characterDiffs=diffs(
    Uint8Array.from(state.characters),
    readFileSync(resolve(nativeDir,`${prefix}characters.bin`))
  );
  const commonDiffs=diffs(
    Uint8Array.from(state.common),
    readFileSync(resolve(nativeDir,`${prefix}common.bin`))
  );
  const actorDiffs=diffs(
    Uint8Array.from(state.actors??[]),
    readFileSync(resolve(nativeDir,actorFile))
  );
  return {
    characterDifferenceCount:characterDiffs.length,
    characterDifferenceRecords:[...new Set(
      characterDiffs.map(row=>Math.trunc(row.offset/0x48))
    )],
    characterDifferences:characterDiffs,
    commonDifferenceCount:commonDiffs.length,
    commonDifferences:commonDiffs,
    actorDifferenceCount:actorDiffs.length,
    actorDifferenceSlots:[...new Set(
      actorDiffs.map(row=>Math.trunc(row.offset/0x24))
    )],
    actorDifferences:actorDiffs
  };
};
const deploymentDiagnostic=compare(
  capture.entry,'deployment-boundary-','deployment-boundary-actor-records.bin'
);
const final=compare(capture.final,'final-','final-actor-records.bin');
const result={
  scope:'S00 complete new-game post-NPC character/common/actor state',
  native:nativeDir,web:webPath,
  deploymentDiagnostic:{
    ...deploymentDiagnostic,activeActorSlots:capture.entry.activeActorSlots,
    boundary:'observed polling sample; not a completion gate'
  },
  final,
  passed:final.characterDifferenceCount===0
    &&final.commonDifferenceCount===0
    &&final.actorDifferenceCount===0
};
writeFileSync(output,JSON.stringify(result,null,2)+'\n');
console.log(
  `S00 deployment diagnostic: ${deploymentDiagnostic.characterDifferenceCount} `
  +`character-byte differences in ${deploymentDiagnostic.characterDifferenceRecords.length} records, `
  +`${deploymentDiagnostic.commonDifferenceCount} common-byte differences, `
  +`${deploymentDiagnostic.actorDifferenceCount} actor-byte differences`
);
console.log(
  `S00 player-final state: ${final.characterDifferenceCount} character-byte differences in `
  +`${final.characterDifferenceRecords.length} records, ${final.commonDifferenceCount} common-byte differences, `
  +`${final.actorDifferenceCount} actor-byte differences in ${final.actorDifferenceSlots.length} slots`
);
console.log(`report: ${output}`);
if(!result.passed)process.exitCode=1;
