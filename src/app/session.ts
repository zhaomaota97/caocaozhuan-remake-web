import itemCategories from '../../data/rules/item-categories.json';
import terrainMovement from '../../data/rules/terrain-movement.json';
import classMovement from '../../data/rules/class-movement.json';
import {nativeMovementCosts,type CostActor} from '../native/functions/costs';
import {nativeMovementPath} from '../native/functions/path';
import {nativeMovementSound,NativeSoundState} from '../native/functions/sound';
import {nativeMovementType} from '../native/functions/movement';
import {nativeFacingBetween} from '../native/functions/facing';
import {nativeDeadline} from '../native/functions/clock';
import {nativeAttackRange,nativeInAttackRange} from '../native/functions/attackRange';
import {nativeOrdinaryExchange,type ExchangeActor} from '../native/functions/combat';
import {NativeGameRng} from '../native/functions/rng';
import classRanges from '../../data/rules/class-attack-ranges.json';
import targetShapes from '../../data/rules/target-shapes.json';
import {parseEexBranchProgram,parseEexBranches} from '../native/script/eex';
import {runEexProgram,type EexEventHost} from '../native/script/runner';
import type {NativeDialogueSegment} from '../native/script/dialogue';
import type {BrowserNativeSoundHost} from '../host/audio';
import type {BattleCanvas} from '../host/battleCanvas';
import type {DialogueHost} from '../host/dialogue';
import {s00CostActors,type S00State,type S00UnitView} from '../native/state/s00';

export class S00Session {
  selected?:S00UnitView;
  private reach?:number[];
  private busy=false;
  private readonly sound:NativeSoundState;
  readonly scriptFlags:number[]=[];
  readonly rng=new NativeGameRng(0);
  actionMode?:'attack';

  constructor(
    private readonly state:S00State,
    private readonly audio:BrowserNativeSoundHost,
    private readonly renderer:BattleCanvas,
    private readonly dialogue:DialogueHost,
    private readonly onChange:()=>void
  ){
    this.sound=new NativeSoundState(audio);
  }

  async clickTile(x:number,y:number){
    if(this.busy)return;
    const unit=this.state.units.find(candidate=>!candidate.hidden&&candidate.x===x&&candidate.y===y);
    if(this.actionMode==='attack'&&this.selected&&unit&&this.areHostile(unit)){
      await this.executeAttack(unit);
      return;
    }
    if(unit){
      this.selected=unit;
      this.reach=unit.side==='player'?this.costsFor(unit):undefined;
      this.renderer.setSelection(unit,this.reach);
      this.onChange();
      return;
    }
    if(!this.selected||this.selected.side!=='player'||!this.reach||this.reach[y*this.state.width+x]===255)return;
    const directions=nativeMovementPath(
      this.state.width,this.state.height,this.reach,s00CostActors(this.state),
      this.costActor(this.selected),x,y,itemCategories
    );
    if(!directions.length)return;
    this.busy=true;
    try{
      await this.renderer.animatePath(this.selected,directions,(nextX,nextY,direction)=>{
        this.writeActorPosition(this.selected!,nextX,nextY,direction);
        const terrain=this.state.terrain[nextY*this.state.width+nextX];
        const soundId=nativeMovementSound(nativeMovementType(this.selected!.classId),terrain);
        if(soundId!==undefined)this.sound.playWrapper(soundId);
      });
      this.reach=this.costsFor(this.selected);
      this.renderer.setSelection(this.selected,this.reach);
      this.onChange();
    }finally{
      this.busy=false;
    }
  }

  beginAttackSelection(){
    if(!this.selected||this.selected.side!=='player'||this.selected.hp<=0)return false;
    this.actionMode='attack';
    const range=nativeAttackRange(this.costActor(this.selected),itemCategories,classRanges);
    const reachable=this.state.units.filter(unit=>!unit.hidden&&unit.hp>0&&this.areHostile(unit)
      &&nativeInAttackRange(this.costActor(this.selected!),unit,range,targetShapes.shapes));
    this.renderer.setSelection(this.selected,undefined);
    this.onChange();
    return reachable.length>0;
  }

  async executeAttack(target:S00UnitView){
    if(!this.selected||this.actionMode!=='attack')return {supported:false as const,strikes:[],reason:'No attack selection'};
    const result=nativeOrdinaryExchange(this.combatActor(this.selected),this.combatActor(target),this.rng,
      {items:itemCategories,classes:classRanges,shapes:targetShapes.shapes});
    if(result.supported){
      for(const strike of result.strikes){
        const defender=strike.defender===this.unitId(target)?target
          :strike.defender===this.unitId(this.selected)?this.selected:undefined;
        if(!defender)continue;
        defender.hp=strike.after.hp;defender.mp=strike.after.mp;defender.statusFlags=strike.after.statusFlags;
        defender.actorFlags=strike.after.actorFlags;
      }
      this.selected.actorFlags=(this.selected.actorFlags??0)|6;
      this.actionMode=undefined;this.reach=undefined;
      this.renderer.setSelection(this.selected);
      this.onChange();
    }
    return result;
  }

  debugSelectSlot(slot:number){
    const unit=this.state.units.find(candidate=>candidate.slot===slot);
    if(!unit)return false;
    this.selected=unit;
    this.reach=this.costsFor(unit);
    this.renderer.setSelection(unit,this.reach);
    this.onChange();
    return true;
  }

  debugReachableCells(){
    if(!this.reach)return [];
    return this.reach.flatMap((cost,index)=>cost===255?[]:[{x:index%this.state.width,y:Math.floor(index/this.state.width),cost}]);
  }

  async runS00OpeningEvent(script:Uint8Array){
    const branch=parseEexBranches(script).find(row=>row.segment===1&&row.branch===1);
    if(!branch)throw new Error('S00 opening branch is missing');
    const commands=parseEexBranchProgram(script,branch).body;
    this.busy=true;
    try{
      const result=await runEexProgram(commands,this.eexEventHost());
      this.renderer.refresh();
      this.onChange();
      return result;
    }finally{this.busy=false;}
  }

  private eexEventHost():EexEventHost{
    return {
      evaluate:(condition)=>{
        if(condition.opcode===2){
          throw new Error(`Native labeled EEX block scheduling is not yet ported at 0x${condition.offset.toString(16)}`);
        }
        if(condition.opcode===5){
          return (condition.required??[]).every(flag=>this.scriptFlags[flag]===1)
            &&(condition.forbidden??[]).every(flag=>this.scriptFlags[flag]!==1);
        }
        throw new Error(`Unsupported EEX condition opcode ${condition.opcode} at 0x${condition.offset.toString(16)}`);
      },
      showActor:async(unitId:number)=>{
        const unit=this.unitByUnitId(unitId);
        if(!unit)return;
        unit.hidden=false;
        this.renderer.refresh();
        await this.waitTicks(4);
      },
      dialogue:async(line:NativeDialogueSegment)=>this.dialogue.show(line),
      orient:async(actorId:number,targetId:number,direction:number)=>{
        const actor=this.unitByUnitId(actorId),target=this.unitByUnitId(targetId);
        if(!actor)return;
        const selected=direction===0xffff&&target
          ?nativeFacingBetween(actor,target,false)
          :direction&3;
        actor.direction=selected;
        this.state.memory.writeU8(0x004b2c50+actor.slot*0x24+15,selected);
        this.renderer.refresh();
        await this.waitTicks(8);
      },
      moveActor:async(unitId:number,x:number,y:number,direction:number)=>{
        const unit=this.unitByUnitId(unitId);
        if(!unit)return;
        this.selected=unit;
        const costs=this.costsFor(unit);
        const directions=nativeMovementPath(this.state.width,this.state.height,costs,s00CostActors(this.state),
          this.costActor(unit),x,y,itemCategories);
        if(!directions.length)return;
        await this.renderer.animatePath(unit,directions,(nextX,nextY,nextDirection)=>{
          this.writeActorPosition(unit,nextX,nextY,nextDirection);
          const terrain=this.state.terrain[nextY*this.state.width+nextX];
          const soundId=nativeMovementSound(nativeMovementType(unit.classId),terrain);
          if(soundId!==undefined)this.sound.playWrapper(soundId);
        });
        if(direction!==0xffff){
          unit.direction=direction&3;
          this.state.memory.writeU8(0x004b2c50+unit.slot*0x24+15,unit.direction);
        }
        this.renderer.refresh();
      },
      setTerrain:async(x:number,y:number,variant:number,modeA:number,_modeB:number)=>{
        const index=y*this.state.width+x;
        if(variant===0){
          if(!this.state.terrainOverlay.has(index))this.state.terrainOverlay.set(index,{original:this.state.terrain[index],replacement:26});
          this.state.terrain[index]=this.state.terrainOverlay.get(index)!.replacement;
        }else if(variant===1&&modeA===0){
          const overlay=this.state.terrainOverlay.get(index);
          if(overlay)this.state.terrain[index]=overlay.original;
        }
        this.renderer.refresh();
      },
      actorAction:async(_unitId:number,_action:number,waitBefore:boolean,waitAfter:boolean)=>{
        if(waitBefore)await this.waitTicks(8);
        if(waitAfter)await this.waitTicks(8);
      },
      flashActor:async(unitId:number)=>{
        const unit=this.unitByUnitId(unitId);
        if(!unit)return;
        // 0x416E17 toggles the battlefield overlay three times with two
        // 10-tick waits per pass. It does not write actor HP or type.
        await this.waitTicks(60);
        this.renderer.refresh();
      },
      showMessage:async(text:string)=>this.dialogue.show({text}),
      beginBattleTransition:async()=>this.onChange(),
      setScriptFlag:(index:number,value:number)=>{this.scriptFlags[index]=value;},
      wait:async(ticks:number)=>this.waitTicks(ticks)
    };
  }

  private unitByUnitId(unitId:number){
    return this.state.units.find(unit=>unit.unitId===unitId);
  }

  private waitTicks(ticks:number){
    return new Promise<void>(resolve=>setTimeout(resolve,Math.max(0,nativeDeadline(performance.now(),ticks)-performance.now())));
  }

  private costsFor(unit:S00UnitView){
    const actors=s00CostActors(this.state);
    const actor=this.costActor(unit);
    return nativeMovementCosts({
      width:this.state.width,height:this.state.height,terrain:this.state.terrain,
      actors,actor,items:itemCategories,terrainTable:terrainMovement,classTable:classMovement
    });
  }

  private costActor(unit:S00UnitView):CostActor{
    return {
      slot:unit.slot,x:unit.x,y:unit.y,classId:unit.classId,statusFlags:unit.statusFlags,
      movementTier:unit.movementTier,equipmentSlots:unit.equipmentSlots
    };
  }

  private combatActor(unit:S00UnitView):ExchangeActor{
    const movementKind=nativeMovementType(unit.classId);
    const terrain=this.state.terrain[unit.y*this.state.width+unit.x];
    const rawAdaptation=terrainMovement.find(row=>row.movementType===movementKind)?.adaptation?.[terrain]??0;
    return {
      id:this.unitId(unit),x:unit.x,y:unit.y,hp:unit.hp,mp:unit.mp,actorFlags:unit.actorFlags,
      statusFlags:unit.statusFlags,attack:unit.attack,defense:unit.defense,agility:unit.agility,
      luck:unit.luck,adaptation:rawAdaptation===255?0:rawAdaptation,nativeLevel:unit.nativeLevel,
      classId:unit.classId,equipmentSlots:unit.equipmentSlots
    };
  }

  private unitId(unit:S00UnitView){return `slot-${unit.slot}`;}
  private areHostile(unit:S00UnitView){return this.selected!==undefined&&unit.side!==this.selected.side&&unit.side==='enemy';}

  private writeActorPosition(unit:S00UnitView,x:number,y:number,direction:number){
    const address=0x004b2c50+unit.slot*0x24;
    unit.x=x;unit.y=y;
    this.state.memory.writeU8(address+6,x);
    this.state.memory.writeU8(address+7,y);
    unit.actorFlags=this.state.memory.readU8(address+13)|4;
    this.state.memory.writeU8(address+13,unit.actorFlags);
  }
}

