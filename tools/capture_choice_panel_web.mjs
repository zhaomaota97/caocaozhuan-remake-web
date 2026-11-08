import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {parseArgs} from 'node:util';
import {chromium} from '@playwright/test';

const {positionals,values}=parseArgs({
  allowPositionals:true,
  options:{
    base:{type:'string',default:'http://127.0.0.1:5175'},
    out:{type:'string'},
    'palette-map':{type:'string'},
    'native-palette':{type:'boolean',default:false}
  }
});
const nativeDir=positionals[0];
if(!nativeDir)throw new Error('usage: capture_choice_panel_web.mjs NATIVE_CAPTURE_DIR');

const nativePath=resolve(nativeDir);
const events=readFileSync(resolve(nativePath,'events.jsonl'),'utf8')
  .trim().split(/\r?\n/).map(line=>JSON.parse(line));
const enter=events.map(item=>item.payload??item)
  .find(item=>item.event==='choice-panel-enter');
if(!enter)throw new Error('native choice-panel-enter event is missing');
const text=new TextDecoder('gbk').decode(Uint8Array.from(enter.text));
const choices=text.split('\n').map(line=>line.replace(/^\d+\./,''));
const output=resolve(values.out??`analysis/web-choice-panel-${Date.now()}`);
mkdirSync(output,{recursive:true});

const browser=await chromium.launch({channel:'msedge',headless:true});
try{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  await page.goto(`${values.base}/?scenario=0&skipStory=1`);
  await page.waitForFunction(
    ()=>Boolean(window.nativePort?.session?.openingComplete),
    null,{timeout:30_000}
  );
  const result=await page.evaluate(async captured=>{
    const port=window.nativePort;
    const memory=port.state.memory;
    memory.bytes.set(captured.character,0x004a1b68-memory.base);
    memory.bytes.set(captured.common,0x004b0770-memory.base);
    if(captured.paletteMap!==null)port.state.mapId=captured.paletteMap;
    if(captured.nativePalette){
      port.renderer.scenePalette=captured.nativePalette;
      port.renderer.paletteLookup=new Uint8Array(captured.nativeLookup);
      port.renderer.nativeScenePalette=captured.nativePalette;
      port.renderer.nativePaletteLookup=new Uint8Array(captured.nativeLookup);
    }
    port.dialogue.setSkipPresentation(false);
    port.dialogue.choose(captured.choices,captured.characterIndex);
    await new Promise(resolve=>{
      const poll=()=>{
        if(port.renderer.nativeDialogueState()?.choiceReady)resolve();
        else window.setTimeout(poll,10);
      };
      poll();
    });
    const renderer=port.renderer;
    if(renderer.dialogueChoiceFadeTimer!==undefined){
      window.clearTimeout(renderer.dialogueChoiceFadeTimer);
      renderer.dialogueChoiceFadeTimer=undefined;
    }
    renderer.dialogueChoiceInputReady=false;
    const canvas=document.querySelector('#battle');
    if(!canvas)throw new Error('battle canvas is missing');
    const images={};
    let layout;
    for(let stage=15;stage>=1;stage--){
      renderer.dialogueChoiceFadeFrame=stage;
      renderer.draw();
      images[stage]=canvas.toDataURL('image/png');
      layout=renderer.nativeDialogueState()?.layout;
    }
    renderer.dialogueChoiceFadeFrame=1;
    renderer.dialogueChoiceInputReady=true;
    renderer.draw();
    const complete=canvas.toDataURL('image/png');
    return{
      text:captured.rawText,
      choices:captured.choices,
      characterIndex:captured.characterIndex,
      canvas:{width:canvas.width,height:canvas.height},
      metrics:renderer.nativeViewMetrics(),
      layout,
      complete,
      images
    };
  },{
    rawText:text,
    choices:choices.join('\n'),
    characterIndex:enter.characterIndex,
    character:enter.character,
    common:enter.common,
    paletteMap:values['palette-map']===undefined?null:Number(values['palette-map']),
    nativePalette:values['native-palette']?enter.destinationPalette:null,
    nativeLookup:values['native-palette']?enter.destinationLookup:null
  });
  const frames=[];
  for(let stage=15;stage>=1;stage--){
    const filename=`web-choice-stage-${String(stage).padStart(2,'0')}.png`;
    const data=result.images[stage];
    writeFileSync(resolve(output,filename),Buffer.from(data.split(',')[1],'base64'));
    frames.push({stage,file:filename});
  }
  writeFileSync(
    resolve(output,'web-choice-complete.png'),
    Buffer.from(result.complete.split(',')[1],'base64')
  );
  writeFileSync(resolve(output,'capture.json'),JSON.stringify({
    sourceNativeCapture:nativePath,
    nativeFunction:'0x0042DE12 -> 0x0042FD5A',
    text:result.text,
    characterIndex:result.characterIndex,
    paletteMap:values['palette-map']===undefined?null:Number(values['palette-map']),
    useNativePalette:values['native-palette'],
    canvas:result.canvas,
    metrics:result.metrics,
    layout:result.layout,
    stageOrder:[15,14,13,12,11,10,9,8,7,6,5,4,3,2,1],
    frames
  },null,2)+'\n');
  console.log(output);
}finally{
  await browser.close();
}
