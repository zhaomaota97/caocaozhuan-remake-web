import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {chromium} from 'playwright';

const baseUrl=process.argv[2]??'http://127.0.0.1:5175';
const browser=await chromium.launch({headless:true});
try{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  await page.goto(`${baseUrl}/?arena=1&skipStory=1&debug=1`,{
    waitUntil:'domcontentloaded',timeout:120_000
  });
  await page.waitForFunction(
    ()=>Boolean(window.nativePort?.session?.openingComplete),
    null,{timeout:60_000}
  );
  await page.locator('#save-battle').click();
  await page.locator('#save-dialog').waitFor({state:'visible'});
  const initial=await page.evaluate(()=>({
    pointer:window.nativePort.renderer.nativeSaveDialogPointerState(),
    rows:[...document.querySelectorAll('#save-slot-list button')].map(button=>({
      slot:Number(button.dataset.saveSlot),
      height:button.getBoundingClientRect().height
    }))
  }));
  await page.keyboard.press('ArrowDown');
  const down=await page.evaluate(()=>({
    pointer:window.nativePort.renderer.nativeSaveDialogPointerState(),
    active:Number(document.activeElement?.getAttribute('data-save-slot'))
  }));
  await page.keyboard.press('End');
  const end=await page.evaluate(()=>({
    pointer:window.nativePort.renderer.nativeSaveDialogPointerState(),
    active:Number(document.activeElement?.getAttribute('data-save-slot'))
  }));
  await page.keyboard.press('Home');
  const home=await page.evaluate(()=>({
    pointer:window.nativePort.renderer.nativeSaveDialogPointerState(),
    active:Number(document.activeElement?.getAttribute('data-save-slot'))
  }));
  await page.keyboard.press('Escape');
  const escaped=await page.evaluate(()=>document.querySelector('#save-dialog').hidden);
  await page.locator('#save-battle').click();
  await page.locator('#save-dialog').waitFor({state:'visible'});
  await page.keyboard.press('Enter');
  const confirmed=await page.evaluate(()=>({
    dialogHidden:document.querySelector('#save-dialog').hidden,
    confirm:window.nativePort.renderer.nativeConfirmState(),
    pointer:window.nativePort.renderer.nativeSaveDialogPointerState()
  }));
  const failures=[];
  if(initial.rows.length!==10||initial.rows.some(row=>row.height!==14)){
    failures.push('save list rows are not ten native 14px rows');
  }
  if(initial.pointer.selected!==0xffffffff){
    failures.push('save list did not open without a selected row');
  }
  if(down.pointer.selected!==0||down.active!==0){
    failures.push('ArrowDown did not select and focus slot 0');
  }
  if(end.pointer.selected!==9||end.active!==9){
    failures.push('End did not select and focus slot 9');
  }
  if(home.pointer.selected!==0||home.active!==0){
    failures.push('Home did not restore slot 0');
  }
  if(!escaped)failures.push('Escape did not close the save dialog');
  if(!confirmed.dialogHidden||confirmed.confirm?.title!=='保存'){
    failures.push('Enter did not pass through nativeSaveListSelection');
  }
  const output={
    scope:'native resource-337/338 save-list keyboard adapter',
    initial,down,end,home,escaped,confirmed,failures
  };
  writeFileSync(
    resolve('analysis/native-save-list-keyboard-validation.json'),
    JSON.stringify(output,null,2)+'\n'
  );
  console.log(JSON.stringify(output,null,2));
  if(failures.length)process.exitCode=1;
}finally{
  await browser.close();
}
