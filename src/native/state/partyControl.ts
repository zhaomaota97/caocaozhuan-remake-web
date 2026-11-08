export interface NativePartyControlUnit {
  unitId:number;
  side:'player'|'ally'|'enemy';
}

/**
 * Web-side projection for a successful native party-selection command.
 *
 * 0x41856A writes identities through 0x409500 and 0x412230 consumes the list
 * to populate scenario actor slots. The list is not serialized by 0x41AD06 or
 * 0x41B16A and is not the predicate used by 0x44E851. This helper therefore
 * projects the selected scenario party onto the Web view model; it is not a
 * recovered native player-control predicate. Enemy records retain their side.
 */
export function nativeProjectScenarioPartyIdentities<S extends NativePartyControlUnit,
  T extends S>(units:readonly T[],identities:readonly number[],
  unitIdOf:(unit:T)=>number=(unit:T)=>unit.unitId,
  isEnemy:(unit:T)=>boolean=(unit:T)=>unit.side==='enemy'):T[]{
  const selected=new Set<number>();
  for(const identity of identities){
    const value=identity>>>0;
    if(value===0xffff)break;
    selected.add((value&0xfff)>>>0);
  }
  for(const unit of units){
    if(isEnemy(unit))continue;
    unit.side=selected.has((unitIdOf(unit)&0xfff)>>>0)?'player':'ally';
  }
  return units as T[];
}
