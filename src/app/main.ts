import '../styles.css';
import {BrowserNativeSoundHost} from '../host/audio';
import {BattleCanvas} from '../host/battleCanvas';
import {nativeFunctions} from '../native/registry';
import {loadS00State,type S00UnitView} from '../native/state/s00';
import {S00Session} from './session';
import {DialogueHost} from '../host/dialogue';
import {
  nativeReadBattleEPartition,nativeReadBattleSave,
  nativeWriteBattleEPartition,nativeWriteBattleSave
} from '../native/save/battleSave';

const canvas=document.querySelector<HTMLCanvasElement>('#battle');
const status=document.querySelector<HTMLElement>('#status');
const details=document.querySelector<HTMLElement>('#details');
const endTurn=document.querySelector<HTMLButtonElement>('#end-turn');
const saveBattle=document.querySelector<HTMLButtonElement>('#save-battle');
const loadBattle=document.querySelector<HTMLButtonElement>('#load-battle');
const phaseBanner=document.querySelector<HTMLElement>('#phase-banner');
const phaseLabel=document.querySelector<HTMLElement>('#phase-label');
const actionMenu=document.querySelector<HTMLElement>('#action-menu');
if(!canvas||!status||!details||!endTurn||!saveBattle||!loadBattle
  ||!phaseBanner||!phaseLabel||!actionMenu)throw new Error('Missing application shell');

const audio=new BrowserNativeSoundHost();
document.addEventListener('pointerdown',()=>audio.resume(),{once:true});

const state=loadS00State();
let session:S00Session|undefined;
let phaseTimer:number|undefined;
let shownPhase:'ally'|'enemy'|'player'|undefined;
const updateStatus=()=>{
  const shown=state.units.filter(unit=>!unit.hidden).length;
  const phase=session?.battleStarted?{ally:'我军回合',enemy:'敌军回合',player:'我方回合'}[session.currentSide]:'剧情阶段';
  status.textContent=`原生单位 ${shown} / ${state.units.length}，第 ${(session?.currentTurn??0)+1} 回合 · ${phase}，已注册函数 ${nativeFunctions().length}`;
  endTurn.disabled=!session?.openingComplete||Boolean(session?.inTransition)
    ||session?.currentSide!=='player'||Boolean(session?.battleEnded);
  saveBattle.disabled=!session?.openingComplete||Boolean(session?.inTransition);
  loadBattle.disabled=!session?.openingComplete||Boolean(session?.inTransition);
  if(session?.inTransition&&session.openingComplete&&shownPhase!==session.currentSide){
    shownPhase=session.currentSide;
    phaseLabel.textContent={ally:'我军回合',enemy:'敌军回合',player:'我方回合'}[session.currentSide];
    phaseBanner.dataset.phase=session.currentSide;
    phaseBanner.hidden=false;
    window.clearTimeout(phaseTimer);
    phaseTimer=window.setTimeout(()=>{phaseBanner.hidden=true;},900);
  }
};
updateStatus();
details.textContent='点击单位查看当前 actor 记录。\n滚轮滚动战场。';

const showUnit=(unit:S00UnitView)=>{
  const address=(0x004b2c50+unit.slot*0x24).toString(16).toUpperCase().padStart(8,'0');
  details.textContent=[
    `${unit.name}  slot ${unit.slot}`,
    `actor 0x${address}`,
    `unitId ${unit.unitId}`,
    `坐标 ${unit.x},${unit.y}`,
    `兵种 ${unit.classId}`,
    `HP ${unit.hp}/${unit.maxHp}`,
    `MP ${unit.mp}`,
    `阵营 ${unit.side}`
  ].join('\n');
};
const refreshActionMenu=()=>{
  const current=session;
  if(!current?.canShowActionMenu()||!current.selected){
    actionMenu.hidden=true;
    return;
  }
  const point=renderer.tileClientPoint(current.selected.x,current.selected.y);
  actionMenu.style.left=`${Math.min(window.innerWidth-122,Math.max(4,point.x+8))}px`;
  actionMenu.style.top=`${Math.min(window.innerHeight-156,Math.max(4,point.y-24))}px`;
  const attack=actionMenu.querySelector<HTMLButtonElement>('[data-command="1287"]');
  if(attack)attack.disabled=!current.canAttackSelected();
  actionMenu.hidden=false;
};
const renderer=new BattleCanvas(canvas,state,(x,y)=>void session!.clickTile(x,y).then(()=>{
  if(session?.selected)showUnit(session.selected);
  refreshActionMenu();
}));
session=new S00Session(state,audio,renderer,new DialogueHost(),updateStatus);
let nativeSavePartitions:{s:Uint8Array;d:Uint8Array;e:Uint8Array}|undefined;
const loadNativeSavePartitions=async()=>{
  if(nativeSavePartitions)return nativeSavePartitions;
  const names=['s','d','e'] as const;
  const buffers=await Promise.all(names.map(async kind=>{
    const response=await fetch(`/assets/native-extracted/runtime-game/Sv00${kind}.e5s`);
    if(!response.ok)throw new Error(`Failed to load Sv00${kind}.e5s`);
    return kind=== 's'?new Uint8Array(await response.arrayBuffer()):new Uint8Array(await response.arrayBuffer());
  }));
  nativeSavePartitions={s:buffers[0],d:buffers[1],e:buffers[2]};
  return nativeSavePartitions;
};
const bytesToBase64=(bytes:Uint8Array)=>{
  let binary='';
  for(let offset=0;offset<bytes.length;offset+=0x8000){
    binary+=String.fromCharCode(...bytes.subarray(offset,offset+0x8000));
  }
  return btoa(binary);
};
const base64ToBytes=(text:string)=>{
  const binary=atob(text);
  const bytes=new Uint8Array(binary.length);
  for(let index=0;index<binary.length;index++)bytes[index]=binary.charCodeAt(index);
  return bytes;
};
saveBattle.addEventListener('click',async()=>{
  try{
    const base=await loadNativeSavePartitions();
    const saved=session!.patchNativeBattleSave(base.s);
    const savedE=nativeWriteBattleEPartition(base.e,session!.battleSavePatches());
    localStorage.setItem('native-port:Sv00',JSON.stringify({
      s:bytesToBase64(saved),d:bytesToBase64(base.d),e:bytesToBase64(savedE)
    }));
    details.textContent='保存完成。演员字段已写入原生 Sv00 S 分区。';
  }catch(error){details.textContent=String(error);}
});
loadBattle.addEventListener('click',async()=>{
  try{
    const stored=localStorage.getItem('native-port:Sv00');
    if(!stored)throw new Error('Sv00 没有已保存的原生快照');
    const bundle=JSON.parse(stored) as {s:string;d:string;e:string};
    session!.loadNativeBattleSave(base64ToBytes(bundle.s));
    details.textContent='读取完成。演员 HP、MP、坐标和状态字节已从原生 S 分区恢复。';
    updateStatus();
  }catch(error){details.textContent=String(error);}
});
actionMenu.addEventListener('click',event=>{
  const button=(event.target as HTMLElement).closest<HTMLButtonElement>('button[data-command]');
  if(!button||!session||button.disabled)return;
  const command=Number(button.dataset.command);
  if(command===1287&&session.beginAttackSelection()){
    details.textContent='选择攻击目标。';
  }else if(command===1291&&session.waitSelected()){
    details.textContent='该部队进入待命。';
  }else if(command===2){
    session.cancelSelection();
    details.textContent='已取消选择。';
  }else if(command===1287){
    details.textContent='攻击范围内没有敌方部队。';
  }
  renderer.refresh();
  updateStatus();
  refreshActionMenu();
});
endTurn.addEventListener('click',async()=>{
  actionMenu.hidden=true;
  endTurn.disabled=true;
  status.textContent='正在执行友军与敌军阶段...';
  try{
    if(!session)return;
    await session.endTurn();
    details.textContent=`第 ${session.currentTurn+1} 回合我方阶段。点击曹操选择部队。`;
  }catch(error){details.textContent=String(error);}
  updateStatus();
  refreshActionMenu();
});

Object.assign(window,{nativePort:{
  state,session,renderer,nativeFunctions,
  saveTools:{nativeReadBattleEPartition,nativeReadBattleSave,nativeWriteBattleEPartition,nativeWriteBattleSave}
}});

void renderer.load().then(async()=>{
  await audio.prepare([23,24,25,26,27,28,29]);
  const response=await fetch('/assets/native-extracted/runtime-game/S_00.eex');
  if(!response.ok)throw new Error('Failed to load S_00.eex');
  const result=await session.runS00OpeningEvent(new Uint8Array(await response.arrayBuffer()));
  updateStatus();
  status.textContent=`原生单位 ${state.units.filter(unit=>!unit.hidden).length} / ${state.units.length}，脚本 ${result.completed?'完成':'中止'}`;
}).catch(error=>{
  status.textContent='资源加载失败';
  details.textContent=String(error);
});

