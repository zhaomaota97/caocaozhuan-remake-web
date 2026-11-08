import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
import path from 'node:path';

const url=process.argv[2]??'http://127.0.0.1:5175/';
const durationMs=Number(process.argv[3]??10000);
const intervalMs=Number(process.argv[4]??100);
const stamp=new Date().toISOString().replace(/[:.]/g,'-');
const output=path.resolve('analysis',`web-startup-${stamp}`);
await mkdir(output,{recursive:true});

const browser=await chromium.launch({headless:true});
const context=await browser.newContext({
  viewport:{width:1280,height:672},
  screen:{width:1280,height:672},
  deviceScaleFactor:1
});
const page=await context.newPage();
const events=[];
page.on('console',message=>events.push({
  at:Date.now(),type:'console',level:message.type(),text:message.text()
}));
page.on('pageerror',error=>events.push({
  at:Date.now(),type:'pageerror',text:String(error)
}));

const started=Date.now();
await page.goto(url,{waitUntil:'commit'});
let frame=0;
while(Date.now()-started<=durationMs){
  const elapsed=Date.now()-started;
  const state=await page.evaluate(()=>{
    const visible=[...document.querySelectorAll('body *')]
      .filter(element=>{
        const style=getComputedStyle(element);
        const rect=element.getBoundingClientRect();
        return style.display!=='none'&&style.visibility!=='hidden'
          &&Number(style.opacity)!==0&&rect.width>0&&rect.height>0;
      })
      .map(element=>({
        tag:element.tagName.toLowerCase(),id:element.id,
        class:element.className,
        text:(element.textContent??'').trim().slice(0,120),
        rect:[
          Math.round(element.getBoundingClientRect().x),
          Math.round(element.getBoundingClientRect().y),
          Math.round(element.getBoundingClientRect().width),
          Math.round(element.getBoundingClientRect().height)
        ]
      }));
    return{
      readyState:document.readyState,
      bodyClass:document.body.className,
      openingComplete:Boolean(window.nativePort?.session?.openingComplete),
      battleStarted:Boolean(window.nativePort?.session?.battleStarted),
      busy:Boolean(window.nativePort?.session?.busy),
      visible
    };
  }).catch(error=>({evaluateError:String(error)}));
  const name=`frame-${String(frame).padStart(4,'0')}-${String(elapsed).padStart(5,'0')}ms.png`;
  let screenshotError;
  try{
    await page.screenshot({path:path.join(output,name)});
  }catch(error){
    screenshotError=String(error);
  }
  events.push({
    at:elapsed,type:'frame',name,state,
    ...(screenshotError?{screenshotError}:{})
  });
  frame++;
  await page.waitForTimeout(intervalMs);
}
await writeFile(
  path.join(output,'events.json'),
  JSON.stringify(events,null,2)+'\n',
  'utf8'
);
await browser.close();
console.log(output);
