import {
  parseEexBranches,parseEexPredicates,type EexCommand
} from './eex';

export interface NativeScenarioDeathBranch {
  unitId:number;
  branch:number;
}

export interface NativeScenarioConfig {
  openingBranch:number;
  victorySignalBranches:number[];
  defeatSignalBranches:number[];
  deathBranches:NativeScenarioDeathBranch[];
}

function opcodeValue(command:EexCommand):number|undefined{
  const value=command.parameters[0]?.value;
  return typeof value==='number'?value:undefined;
}

/**
 * Reads scenario control branches from the original EEX predicate records.
 * No scene-level branch table is authored in the Web layer.
 */
export function readNativeScenarioConfig(data:Uint8Array):NativeScenarioConfig{
  const branches=parseEexBranches(data);
  const opening=branches.find(row=>row.segment===0&&row.branch===0);
  if(!opening)throw new Error('Native scenario has no segment-0 branch-0 opening');
  const victorySignalBranches:number[]=[];
  const defeatSignalBranches:number[]=[];
  const deathBranches:NativeScenarioDeathBranch[]=[];
  for(const branch of branches){
    if(branch.segment!==1)continue;
    const predicates=parseEexPredicates(data,branch);
    for(const predicate of predicates){
      if(predicate.opcode===66)victorySignalBranches.push(branch.branch);
      if(predicate.opcode===67)defeatSignalBranches.push(branch.branch);
      if(predicate.opcode===54){
        const unitId=opcodeValue(predicate);
        if(unitId!==undefined&&!deathBranches.some(row=>
          row.unitId===unitId&&row.branch===branch.branch)){
          deathBranches.push({unitId,branch:branch.branch});
        }
      }
    }
  }
  return {
    openingBranch:opening.branch,
    victorySignalBranches:[...new Set(victorySignalBranches)].sort((a,b)=>a-b),
    defeatSignalBranches:[...new Set(defeatSignalBranches)].sort((a,b)=>a-b),
    deathBranches:deathBranches.sort((a,b)=>a.unitId-b.unitId||a.branch-b.branch)
  };
}
