import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {chromium} from 'playwright';

const baseUrl=process.argv[2]??'http://127.0.0.1:5175';
const browser=await chromium.launch({headless:true});
try{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  const openItemMenu=async()=>{
    await page.evaluate(()=>{
      const port=window.nativePort;
      const unit=port.state.units.find(row=>row.slot===0);
      port.session.debugSelectSlot(0);
      port.renderer.onTile(unit.x,unit.y);
    });
    await page.locator('#action-menu button[data-command]').nth(2).click();
    await page.locator('#item-menu').waitFor({state:'visible'});
  };
  await page.goto(`${baseUrl}/?arena=1&skipStory=1`,{
    waitUntil:'domcontentloaded',timeout:120_000
  });
  await page.waitForFunction(
    ()=>Boolean(window.nativePort?.session?.openingComplete),
    null,{timeout:60_000}
  );
  await openItemMenu();
  const initial=await page.evaluate(()=>{
    const list=document.querySelector('#item-list');
    const renderer=window.nativePort.renderer;
    const buttons=[...list.querySelectorAll('button[data-menu-row]')];
    return {
      selection:renderer.nativeItemMenuSelectionState(),
      bounds:renderer.nativeItemMenuBounds(),
      clientHeight:list.clientHeight,
      rows:buttons.map(button=>({
        itemId:Number(button.dataset.itemId),
        row:Number(button.dataset.menuRow),
        height:button.getBoundingClientRect().height,
        offset:button.offsetTop
      }))
    };
  });
  await page.keyboard.press('ArrowDown');
  const down=await page.evaluate(()=>({
    selection:window.nativePort.renderer.nativeItemMenuSelectionState(),
    row:Number(document.activeElement?.dataset.menuRow)
  }));
  await page.keyboard.press('End');
  const end=await page.evaluate(()=>({
    selection:window.nativePort.renderer.nativeItemMenuSelectionState(),
    row:Number(document.activeElement?.dataset.menuRow),
    cancelFocused:document.activeElement?.dataset.nativeControl==='2'
  }));
  await page.keyboard.press('Home');
  const home=await page.evaluate(()=>({
    selection:window.nativePort.renderer.nativeItemMenuSelectionState(),
    row:Number(document.activeElement?.dataset.menuRow)
  }));
  await page.keyboard.press('Escape');
  const escaped=await page.evaluate(()=>({
    hidden:document.querySelector('#item-menu').hidden,
    actionMode:window.nativePort.session.actionMode
  }));
  await openItemMenu();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  const activated=await page.evaluate(()=>({
    hidden:document.querySelector('#item-menu').hidden,
    actionMode:window.nativePort.session.actionMode,
    selection:window.nativePort.renderer.nativeItemMenuSelectionState()
  }));

  const failures=[];
  if(initial.rows.length!==17){
    failures.push('arena item menu did not expose the native seventeen rows');
  }
  if(initial.rows.some((row,index)=>
    row.height!==17||row.offset!==index*17||row.row!==index
  )){
    failures.push('item rows are not on the native 17px ListView grid');
  }
  if(initial.selection.selected!==undefined){
    failures.push('item menu opened with a synthetic selected row');
  }
  if(down.selection.selected!==0||down.row!==0){
    failures.push('ArrowDown did not select row zero inside the ListView');
  }
  if(end.selection.selected!==16||end.row!==16||end.cancelFocused){
    failures.push('End did not select the final ListView row');
  }
  if(home.selection.selected!==0||home.row!==0){
    failures.push('Home did not restore row zero');
  }
  if(!escaped.hidden||escaped.actionMode!==undefined){
    failures.push('Escape did not cancel the native item action mode');
  }
  if(!activated.hidden||activated.actionMode!=='item'){
    failures.push('Enter did not activate the selected item row');
  }
  const output={
    scope:'native resource-242 item ListView keyboard selection',
    initial,down,end,home,escaped,activated,failures
  };
  writeFileSync(
    resolve('analysis/native-item-menu-keyboard-validation.json'),
    JSON.stringify(output,null,2)+'\n'
  );
  console.log(JSON.stringify(output,null,2));
  if(failures.length)process.exitCode=1;
}finally{
  await browser.close();
}
