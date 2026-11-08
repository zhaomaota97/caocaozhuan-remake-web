import {describe,expect,it} from 'vitest';
import {
  nativeDrawUnitInfoGauge476b85,
  nativeDispatchUnitInfoItem47753d,
  nativePaintUnitInfoItemGauge4775c6,
  nativePaintUnitInfoItemValues477697,
  nativePaintCharacterGauge4794a2,
  nativeUnitInfoPageProc479164,
  nativeUnitInfoItemsProc477794,
  nativeSavePaneProc478641,
  nativeUnitInfoPaneProc4782e6,
  nativeUnitInfoPaneProc478553,
  nativeUnitInfoWindowProc476adf
} from '../../src/native/functions/unitInfoWindowProcs';

function fixture(){
  const actor={bytes:new Uint8Array(0x48)};
  const calls:unknown[][]=[];
  const host={
    dialogControlId:()=>0x566,
    clientRect:()=>({left:0,top:0,right:100,bottom:20}),
    showWindow:(window:unknown,command:number)=>{
      calls.push(['show',window,command]);
    },
    setParent:(window:unknown,parent:unknown)=>{
      calls.push(['parent',window,parent]);
    },
    attributeValue:(_actor:unknown,attribute:number)=>attribute===0?100:0,
    parentWindow:(window:unknown)=>`${String(window)}:parent`,
    systemColor:(index:number)=>(calls.push(['system-color',index]),index),
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);return 0;
    }
  };
  const state={
    mainWindow:'main',
    firstWindow:'first',
    secondWindow:'second',
    saveState:'save',
    selectedActor:()=>actor
  };
  return{actor,state,host,calls};
}

describe('native unit-info window procedures',()=>{
  it('dispatches 0x476ADF paint and control-color branches',()=>{
    const test=fixture();
    nativeUnitInfoWindowProc476adf(
      test.state,'window',0x110,'dc','control',test.host
    );
    nativeUnitInfoWindowProc476adf(
      test.state,'window',0x136,'dc','control',test.host
    );
    nativeUnitInfoWindowProc476adf(
      test.state,'window',0x138,'dc','control',test.host
    );
    expect(test.calls.map(([address])=>address)).toEqual([
      '476987','47128b','47158b','476b85'
    ]);
  });

  it('paints all five 0x476B85 gauge states',()=>{
    const test=fixture();
    test.host.call=(address:string,...args:unknown[])=>{
      test.calls.push([address,...args]);
      if(address==='477adc')return 2;
      if(address==='41df90')return 0;
      if(address==='43f4fe')return 50;
      return 0;
    };
    nativeDrawUnitInfoGauge476b85(
      'dc','control',test.actor,test.host
    );
    expect(test.calls).toContainEqual([
      '461448',expect.any(Uint8Array),100,50,400
    ]);
    expect(test.calls).toContainEqual([
      '46146f',expect.any(Uint8Array),'dc',
      {left:0,top:0,right:100,bottom:20},0,7
    ]);
  });

  it('preserves 0x4782E6 destroy and color branches',()=>{
    const test=fixture();
    nativeUnitInfoPaneProc4782e6(
      test.state,'window',2,'dc','control',test.host
    );
    expect(test.calls).toEqual([
      ['show','first',0],['show','second',0],
      ['parent','first','main'],['parent','second','main']
    ]);
    test.calls.length=0;
    expect(nativeUnitInfoPaneProc478553(
      test.state,'window',0x136,'dc','control',test.host
    )).toBe(1);
    expect(test.calls).toEqual([['47128b','dc','control',1,0]]);
  });

  it('routes 0x478641 through the 0x464A97 save procedure',()=>{
    const test=fixture();
    nativeSavePaneProc478641(
      test.state,'window',0x110,'dc',12,test.host
    );
    expect(test.calls).toEqual([
      ['464a97','save','window',0x110,'dc',0x521]
    ]);
  });

  it('dispatches and paints the three 0x477xxx item gauges',()=>{
    const test=fixture();
    test.host.parentWindow=()=> 'parent';
    test.host.systemColor=(index:number)=>{
      test.calls.push(['system-color',index]);return index;
    };
    test.host.call=(address:string,...args:unknown[])=>{
      test.calls.push([address,...args]);
      if(address==='409680')return 5;
      if(address==='4095e0')return 6;
      if(address==='4065f0')return 7;
      return 0;
    };
    nativeDispatchUnitInfoItem47753d(
      test.state,'control',1,test.host
    );
    expect(test.calls.at(-1)).toEqual([
      '40bef7','parent',7,6,5
    ]);

    test.calls.length=0;
    test.host.dialogControlId=()=>0x564;
    nativePaintUnitInfoItemGauge4775c6(
      test.state,'dc','control',1,test.host
    );
    expect(test.calls.slice(0,2)).toEqual([
      ['system-color',13],['system-color',14]
    ]);
    expect(test.calls.at(-1)?.[0]).toBe('4715ba');

    test.calls.length=0;
    test.host.dialogControlId=()=>0x58f;
    nativePaintUnitInfoItemValues477697(
      test.actor,'dc','control',test.host
    );
    expect(test.calls).toContainEqual([
      '461448',expect.any(Uint8Array),5,100,100
    ]);
    expect(test.calls).toContainEqual([
      '46146f',expect.any(Uint8Array),'dc',
      {left:0,top:0,right:100,bottom:20},0,5
    ]);
  });

  it('initializes and drags the 0x477794 item controls',()=>{
    const calls:unknown[][]=[];
    const actor={bytes:new Uint8Array(0x48)};
    const state:any={
      dragFlag:0,
      selection:{value:1},
      imageLists:['a','b','c'],
      selectedActor:()=>actor
    };
    const host={
      dialogItem:(_window:unknown,id:number)=>{
        calls.push(['item',id]);return `child-${id}`;
      },
      getCapture:()=> 'window',
      setCapture:(window:unknown)=>calls.push(['capture',window]),
      releaseCapture:()=>calls.push(['release']),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='45f670')return 7;
        if(address==='47774e')return 1;
        return 0;
      }
    };
    nativeUnitInfoItemsProc477794(
      state,'window',0x110,'dc','control',host
    );
    expect(calls.filter(([address])=>address==='46337d')).toEqual([
      ['46337d','a',7],['46337d','b',7],['46337d','c',7]
    ]);
    expect(calls.at(-1)).toEqual(['476eab',actor,'window']);

    calls.length=0;
    nativeUnitInfoItemsProc477794(
      state,'window',0x202,'dc','control',host
    );
    expect(calls).toEqual([
      ['47774e','window'],
      ['release'],
      ['47753d',actor,'window',1],
      ['47748b','window',state.selection]
    ]);
  });

  it('paints the 0x4794A2 character gauges with overriding colors',()=>{
    const calls:unknown[][]=[];
    nativePaintCharacterGauge4794a2('dc','control',{bytes:new Uint8Array(1)},{
      dialogControlId:()=>0x564,
      maximumHp:()=>10,
      maximumMp:()=>20,
      clientRect:()=>({left:0,top:0,right:50,bottom:20}),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='406650')return 30;
        if(address==='477adc')return 2;
        if(address==='4066e0')return 1;
        if(address==='472c90')return 100;
        if(address==='472840')return 200;
        return 0;
      }
    });
    expect(calls).toContainEqual([
      '461448',expect.any(Uint8Array),200,20,20
    ]);
    expect(calls).toContainEqual([
      '46146f',expect.any(Uint8Array),'dc',
      {left:0,top:0,right:50,bottom:20},0,4
    ]);
  });

  it('navigates and paints the 0x479164 unit-information page',()=>{
    const actors=Array.from(
      {length:4},(_,index)=>({bytes:Uint8Array.of(index)})
    );
    const state:any={
      currentIndex:1,
      ids:Uint16Array.of(0,1,2,3),
      actors,
      firstWindow:'first',
      mainWindow:'main'
    };
    state.selectedActor=()=>actors[state.currentIndex];
    const calls:unknown[][]=[];
    const host={
      showWindow:(window:unknown,command:number)=>{
        calls.push(['show',window,command]);
      },
      setParent:(window:unknown,parent:unknown)=>{
        calls.push(['parent',window,parent]);
      },
      sendMessage:(
        window:unknown,message:number,wParam:number,lParam:number
      )=>{
        calls.push(['send',window,message,wParam,lParam]);return 0;
      },
      notificationCode:()=>-0x227,
      notificationWindow:()=> 'child',
      currentDialogWindow:()=> 'dialog',
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='47fa9e')return 0;
        if(address==='47fa89')return 3;
        return 0;
      }
    };
    nativeUnitInfoPageProc479164(
      state,'window',0x110,'dc','control',host
    );
    expect(calls.at(-1)).toEqual(['478f7b',actors[1],'window']);
    calls.length=0;
    nativeUnitInfoPageProc479164(
      state,'window',0x111,0x403,'control',host
    );
    expect(state.currentIndex).toBe(0);
    expect(calls).toContainEqual(['478688',actors[0],'window']);
    calls.length=0;
    nativeUnitInfoPageProc479164(
      state,'window',0x111,0x404,'control',host
    );
    expect(state.currentIndex).toBe(3);
    calls.length=0;
    nativeUnitInfoPageProc479164(
      state,'window',0x138,'dc','control',host
    );
    expect(calls).toContainEqual(['4794a2','dc','control',actors[3]]);
  });
});
