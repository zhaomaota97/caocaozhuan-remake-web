import {chromium} from 'playwright';
import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';

const baseUrl=process.argv[2]??'http://127.0.0.1:5175';
const browser=await chromium.launch({headless:true});
try{
  const page=await browser.newPage({viewport:{width:1280,height:900}});
  await page.goto(`${baseUrl}/?arena=1&skipStory=1`);
  await page.waitForFunction(
    ()=>Boolean(window.nativePort?.session?.openingComplete),
    null,{timeout:60_000}
  );
  await page.evaluate(()=>{
    const port=window.nativePort;
    const unit=port.state.units.find(row=>row.slot===0);
    port.session.debugSelectSlot(0);
    port.renderer.onTile(unit.x,unit.y);
  });
  await page.locator('#action-menu button').filter({hasText:'策略'}).click();
  await page.locator('#strategy-menu').waitFor({state:'visible'});
  await page.keyboard.press('End');
  const real=await page.evaluate(()=>{
    const rows=document.querySelector('#strategy-list-rows');
    const bounds=window.nativePort.renderer.nativeStrategyMenuBounds();
    return {
      scrollTop:rows.scrollTop,scrollHeight:rows.scrollHeight,
      clientHeight:rows.clientHeight,bounds
    };
  });
  await page.keyboard.press('Escape');
  const report=await page.evaluate(async()=>{
    const renderer=window.nativePort.renderer;
    const rows=Array.from({length:30},(_,index)=>({
      effectId:index,name:`strategy-${index}`,effectText:'attack',
      cost:index*3,supported:index%5!==0,iconIndex:0
    }));
    const layout=renderer.nativeStrategyMenuLayout(30,0,0);
    if(!layout)throw new Error('strategy layout is unavailable');
    renderer.showNativeStrategyMenu(rows,50,'test',layout,100);
    const menu=document.querySelector('#strategy-menu');
    const list=document.querySelector('#strategy-list');
    const rowViewport=document.querySelector('#strategy-list-rows');
    if(!menu||!list||!rowViewport)throw new Error('strategy list is missing');
    menu.hidden=false;
    menu.style.left='0px';menu.style.top='0px';
    menu.style.width=`${layout.window.width}px`;
    menu.style.height=`${layout.window.height}px`;
    list.style.width=`${layout.list.width}px`;
    list.style.height=`${layout.list.height}px`;
    rowViewport.style.left='1px';
    rowViewport.style.right='1px';
    rowViewport.style.top='18px';
    rowViewport.style.bottom='2px';
    rowViewport.replaceChildren(...rows.map(row=>{
      const button=document.createElement('button');
      button.dataset.effectId=String(row.effectId);
      button.textContent=row.name;
      return button;
    }));
    await new Promise(resolve=>requestAnimationFrame(()=>resolve()));
    const buttons=[...rowViewport.querySelectorAll('button')];
    const rowHeights=buttons.map(button=>button.getBoundingClientRect().height);
    const rowOffsets=buttons.slice(0,5).map(button=>button.offsetTop);
    rowViewport.scrollTop=17*5+5;
    rowViewport.dispatchEvent(new Event('scroll'));
    await new Promise(resolve=>requestAnimationFrame(()=>resolve()));
    renderer.setNativeStrategyMenuSelection(7);
    return {
      layout,
      rowHeights,
      rowOffsets,
      bounds:renderer.nativeStrategyMenuBounds(),
      viewportHeight:rowViewport.clientHeight,
      scrollTop:rowViewport.scrollTop
    };
  });
  const failures=[];
  if(report.layout.rows!==23||report.layout.scroll!==true){
    failures.push('0x465FF9 did not cap the 30-row list at 23 scroll rows');
  }
  if(report.rowHeights.some(height=>height!==17)){
    failures.push('HTML strategy row height is not the native 17px advance');
  }
  if(report.rowOffsets.some((offset,index)=>offset!==index*17)){
    failures.push('HTML strategy row offsets are not 17px apart');
  }
  if(report.viewportHeight!==report.layout.list.height-20){
    failures.push(
      'HTML row viewport does not exclude the native header and bottom border'
    );
  }
  if(report.bounds?.scroll!==5){
    failures.push('HTML scrollTop is not mapped through the native 17px stride');
  }
  if(report.scrollTop!==85||report.scrollTop%17!==0){
    failures.push('HTML scroll position did not snap to a native row boundary');
  }
  if(report.bounds?.selectedRow!==7){
    failures.push('strategy selection index was not preserved');
  }
  const output={
    scope:'native strategy list multi-row scroll and hit strides',
    real,report,failures
  };
  if(
    real.bounds?.rowCount!==68||real.bounds?.selectedRow!==67
    ||real.bounds?.scroll!==63||real.scrollTop!==1071
    ||real.clientHeight!==85
  )failures.push('real 68-row End-key scroll did not match the native row grid');
  writeFileSync(
    resolve('analysis/strategy-menu-multrow-validation.json'),
    JSON.stringify(output,null,2)+'\n'
  );
  console.log(JSON.stringify(output,null,2));
  if(failures.length)process.exitCode=1;
}finally{
  await browser.close();
}
