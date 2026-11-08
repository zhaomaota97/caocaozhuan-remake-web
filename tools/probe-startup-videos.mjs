import {chromium} from '@playwright/test';

const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1280,height:672}});
await page.goto('http://127.0.0.1:5175/',{waitUntil:'commit'});
for(let index=0;index<40;index++){
  const state=await page.evaluate(()=>{
    const renderer=window.nativePort?.renderer;
    const frame=renderer?.nativeStartupVideoFrame;
    const canvas=document.querySelector('#battle');
    const rect=canvas?.getBoundingClientRect();
    return{
      boot:document.documentElement.classList.contains('native-booting'),
      hasPort:Boolean(window.nativePort),
      requests:renderer?.nativeBattleStartupTrace?.presentationRequests??null,
      frame:frame?{
        width:frame.width,height:frame.height,
        currentTime:frame.video.currentTime,paused:frame.video.paused,
        muted:frame.video.muted,volume:frame.video.volume,
        src:frame.video.currentSrc
      }:null,
      canvas:canvas&&rect?{
        width:canvas.width,height:canvas.height,
        css:[rect.x,rect.y,rect.width,rect.height]
      }:null
    };
  }).catch(error=>({error:String(error)}));
  console.log(index*250,state);
  await page.waitForTimeout(250);
}
await browser.close();
