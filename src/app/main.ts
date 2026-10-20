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
if(!canvas||!status||!details)throw new Error('Missing application shell');

const audio=new BrowserNativeSoundHost();
document.addEventListener('pointerdown',()=>audio.resume(),{once:true});

const state=loadS00State();
const updateStatus=()=>{
  const shown=state.units.filter(unit=>!unit.hidden).length;
  status.textContent=`原生单位 ${shown} / ${state.units.length}，已注册函数 ${nativeFunctions().length}`;
};
updateStatus();
details.textContent='点击单位查看当前 actor 记录。\n滚轮滚动战场。';

let session:S00Session;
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
const renderer=new BattleCanvas(canvas,state,(x,y)=>void session.clickTile(x,y).then(()=>{
  if(session.selected)showUnit(session.selected);
}));
session=new S00Session(state,audio,renderer,new DialogueHost(),updateStatus);

Object.assign(window,{nativePort:{state,session,renderer,nativeFunctions}});

void renderer.load().then(async()=>{
  await audio.prepare([23,24,25,26,27,28,29]);
  const response=await fetch('/assets/native-extracted/runtime-game/S_00.eex');
  if(!response.ok)throw new Error('Failed to load S_00.eex');
  const result=await session.runS00OpeningEvent(new Uint8Array(await response.arrayBuffer()));
  status.textContent=`原生单位 ${state.units.filter(unit=>!unit.hidden).length} / ${state.units.length}，脚本 ${result.completed?'完成':'中止'}`;
}).catch(error=>{
  status.textContent='资源加载失败';
  details.textContent=String(error);
});

