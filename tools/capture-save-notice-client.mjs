import {writeFileSync} from 'node:fs';
import {chromium} from 'playwright';

const baseURL=process.env.PLAYWRIGHT_BASE_URL??'http://127.0.0.1:5175';
const output=process.argv[2]??'analysis/web-save-notice-client-20261103.png';
const browser=await chromium.launch({channel:'msedge',headless:true});

try{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  await page.goto(`${baseURL}/?scenario=0&chrome=1&skipStory=1`);
  await page.waitForFunction(()=>Boolean(
    window.nativePort?.session?.openingComplete
  ),undefined,{timeout:120_000});
  await page.evaluate(()=>document.querySelector('#load-battle').click());
  await page.evaluate(()=>{
    const renderer=window.nativePort.renderer;
    renderer.saveDialogSelected=0;
    renderer.draw();
  });
  const loadDialogCapture=await page.evaluate(()=>{
    const renderer=window.nativePort.renderer;
    const client=[356,200];
    const windowSize=[362,229];
    const border=[3,29];
    const originX=Math.trunc((renderer.canvas.width-windowSize[0])/2);
    const originY=Math.trunc((renderer.canvas.height-windowSize[1])/2);
    const pixels=renderer.canvas.getContext('2d').getImageData(
      originX+border[0],originY+border[1],client[0],client[1]
    );
    const target=document.createElement('canvas');
    target.width=client[0];target.height=client[1];
    target.getContext('2d').putImageData(pixels,0,0);
    return {dataURL:target.toDataURL('image/png')};
  });
  writeFileSync(
    'analysis/web-load-dialog-client-20261103.png',
    Buffer.from(loadDialogCapture.dataURL.split(',')[1],'base64')
  );
  await page.evaluate(()=>document.querySelector('#save-dialog-cancel').click());
  await page.evaluate(()=>document.querySelector('#save-battle').click());
  await page.evaluate(()=>{
    const renderer=window.nativePort.renderer;
    renderer.saveDialogSelected=9;
    renderer.draw();
  });

  const dialogCapture=await page.evaluate(()=>{
    const renderer=window.nativePort.renderer;
    const client=[356,200];
    const windowSize=[362,229];
    const border=[3,29];
    const originX=Math.trunc((renderer.canvas.width-windowSize[0])/2);
    const originY=Math.trunc((renderer.canvas.height-windowSize[1])/2);
    const source=renderer.canvas.getContext('2d');
    const pixels=source.getImageData(
      originX+border[0],originY+border[1],client[0],client[1]
    );
    const target=document.createElement('canvas');
    target.width=client[0];
    target.height=client[1];
    target.getContext('2d').putImageData(pixels,0,0);
    return {dataURL:target.toDataURL('image/png')};
  });
  writeFileSync(
    'analysis/web-save-dialog-client-20261103.png',
    Buffer.from(dialogCapture.dataURL.split(',')[1],'base64')
  );
  await page.locator('#save-slot-list button[data-save-slot="0"]').click();

  const confirm=await page.evaluate(()=>
    window.nativePort.renderer.nativeConfirmBounds()
  );
  const accept=confirm.buttons.find(button=>button.id===6);
  if(!accept)throw new Error('Native save confirmation has no Yes button');
  const canvas=page.locator('#battle');
  const box=await canvas.boundingBox();
  const logical=await page.evaluate(()=>({
    width:window.nativePort.renderer.canvas.width,
    height:window.nativePort.renderer.canvas.height
  }));
  if(!box)throw new Error('Battle canvas has no browser bounds');
  await page.mouse.click(
    box.x+accept.x*box.width/logical.width,
    box.y+accept.y*box.height/logical.height
  );
  await page.waitForFunction(()=>{
    const state=window.nativePort.renderer.nativeConfirmState();
    return state?.resourceId===339
      && state.message==='\u4fdd\u5b58\u5b8c\u6bd5\u3002';
  },undefined,{timeout:30_000});

  const capture=await page.evaluate(()=>{
    const renderer=window.nativePort.renderer;
    const layout=renderer.nativeConfirmLayout();
    if(!layout)throw new Error('Native save notice layout is unavailable');
    const source=renderer.canvas.getContext('2d');
    const pixels=source.getImageData(
      layout.originX+layout.borderX,
      layout.originY+layout.borderY,
      layout.clientWidth,layout.clientHeight
    );
    const target=document.createElement('canvas');
    target.width=layout.clientWidth;
    target.height=layout.clientHeight;
    target.getContext('2d').putImageData(pixels,0,0);
    return {
      dataURL:target.toDataURL('image/png'),
      width:layout.clientWidth,height:layout.clientHeight,
      outer:[layout.windowWidth,layout.windowHeight]
    };
  });
  writeFileSync(output,Buffer.from(capture.dataURL.split(',')[1],'base64'));
  console.log(JSON.stringify({output,...capture,dataURL:undefined},null,2));
}finally{
  await browser.close();
}
