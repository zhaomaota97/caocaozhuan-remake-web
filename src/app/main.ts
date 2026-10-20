import '../styles.css';
import {BrowserNativeSoundHost} from '../host/audio';
import {BattleCanvas} from '../host/battleCanvas';
import {nativeFunctions} from '../native/registry';
import {loadS00State,type S00UnitView} from '../native/state/s00';
import {S00Session} from './session';
import {DialogueHost} from '../host/dialogue';

const canvas=document.querySelector<HTMLCanvasElement>('#battle');
const status=document.querySelector<HTMLElement>('#status');
const details=document.querySelector<HTMLElement>('#details');
const endTurn=document.querySelector<HTMLButtonElement>('#end-turn');
const phaseBanner=document.querySelector<HTMLElement>('#phase-banner');
const phaseLabel=document.querySelector<HTMLElement>('#phase-label');
if(!canvas||!status||!details||!endTurn||!phaseBanner||!phaseLabel)throw new Error('Missing application shell');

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
  endTurn.disabled=!session?.openingComplete||Boolean(session?.inTransition)||session?.currentSide!=='player';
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
const renderer=new BattleCanvas(canvas,state,(x,y)=>void session!.clickTile(x,y).then(()=>{
  if(session?.selected)showUnit(session.selected);
}));
session=new S00Session(state,audio,renderer,new DialogueHost(),updateStatus);
endTurn.addEventListener('click',async()=>{
  endTurn.disabled=true;
  status.textContent='正在执行友军与敌军阶段...';
  try{
    if(!session)return;
    await session.endTurn();
    details.textContent=`第 ${session.currentTurn+1} 回合我方阶段。点击曹操选择部队。`;
  }catch(error){details.textContent=String(error);}
  updateStatus();
});

Object.assign(window,{nativePort:{state,session,renderer,nativeFunctions}});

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

