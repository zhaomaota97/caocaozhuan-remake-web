import {describe,expect,it} from 'vitest';
import {
  nativeConstructShopOwner46a917,
  nativeLayoutShopColumns46b5e0,
  nativeLayoutShopColumns46bbe0,
  nativeActivateShopItem46befb,
  nativeConstructShopOwner46bfa5,
  nativeEmbeddedItemDialog46cea9,
  nativeRemoveShopItem46bc8d,
  nativeShopDialogProc46aa02,
  nativeShopDialogProc46b7ce,
  nativeEmbeddedShopDialog46ce1c,
  nativePaintShopButton46bdac,
  nativePurchaseShopItem46b479,
  nativePaintShopGauges46a6ae,
  nativeShopItemAction46b671,
  nativeShopItemClick46a89e
} from '../../src/native/functions/shopWindowProcs';

function fixture(){
  const calls:unknown[][]=[];
  const actor={bytes:new Uint8Array(0x48)};
  const state={
    dialogWindow:'dialog',
    gauges:['gauge-a','gauge-b'],
    ownerActor:actor,
    ownerView:'owner'
  };
  const host={
    dialogItem:(_window:unknown,id:number)=>{
      calls.push(['item',id]);return id===0x58f?'gauge-b':'name';
    },
    isWindowEnabled:()=>true,
    clientRect:()=>({left:0,top:0,right:100,bottom:20}),
    controllerCallback:(offset:number,...args:unknown[])=>{
      calls.push(['callback',offset,...args]);return 1;
    },
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);
      if(address==='4065f0')return 4;
      if(address==='409680')return 2;
      if(address==='4095e0')return 3;
      if(address==='463f9c')return 0x44;
      return 0;
    }
  };
  return{state,host,calls};
}

describe('native shop window procedures',()=>{
  it('paints only matching enabled 0x46A6AE gauges',()=>{
    const test=fixture();
    nativePaintShopGauges46a6ae(
      test.state,'dc','gauge-b',test.host
    );
    expect(test.calls).toEqual([
      ['item',0x58e],['item',0x58f],
      ['46146f','gauge-b','dc',
        {left:0,top:0,right:100,bottom:20},0,5]
    ]);
  });

  it('dispatches a valid 0x46A89E shop item slot',()=>{
    const test=fixture();
    nativeShopItemClick46a89e(test.state,1,test.host);
    expect(test.calls).toEqual([
      ['4065f0',test.state.ownerActor,1],
      ['409680',test.state.ownerActor,1],
      ['4095e0',test.state.ownerActor,1],
      ['4065f0',test.state.ownerActor,1],
      ['40bef7','dialog',4,3,2]
    ]);
    test.calls.length=0;
    nativeShopItemClick46a89e(test.state,3,test.host);
    expect(test.calls).toEqual([]);
  });

  it('constructs and cross-links all 0x46A917 owner sections',()=>{
    const state={
      bytes:new Uint8Array(9).fill(0xaa),
      section0c:'0c',sectionE0:'e0',section1b0:'1b0',section27c:'27c'
    };
    const calls:unknown[][]=[];
    nativeConstructShopOwner46a917(state,{
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    });
    expect(state.bytes[8]).toBe(0);
    expect(new DataView(state.bytes.buffer).getUint32(0,true)).toBe(0);
    expect(calls).toEqual([
      ['473010','0c'],['473060','e0'],['472f50','1b0'],
      ['40e290','27c'],['472a30','0c','1b0'],['472fd0','1b0','0c']
    ]);
  });

  it('preserves the 0x46B5E0 shop-column layout and item action',()=>{
    const test=fixture();
    const columns={
      modeByte:0,listWindow:'list',primaryState:'primary',field1c:9
    };
    const calls:unknown[][]=[];
    nativeLayoutShopColumns46b5e0(columns,{
      configureColumns:(
        _state:unknown,count:number,values:readonly number[]
      )=>calls.push(['columns',count,[...values]]),
      sendMessage:()=>0,
      call:(address:string,...args:unknown[])=>{
        calls.push(['call',address,...args]);return 0;
      }
    });
    expect(calls[0]).toEqual(['columns',5,[0,4,5,0xb,9,5]]);
    expect(columns.field1c).toBe(0);
    nativeShopItemAction46b671(test.state,2,test.host);
    expect(test.calls).toContainEqual(['callback',0x20,2]);
    expect(test.calls.at(-1)).toEqual(['46b479',test.state,0x44]);
  });

  it('preserves 0x46BBE0 layout and 0x46BDAC selected-button colors',()=>{
    const calls:unknown[][]=[];
    const columns={
      modeByte:0,listWindow:'list',primaryState:'primary',field1c:0
    };
    nativeLayoutShopColumns46bbe0(columns,{
      configureColumns:(
        _state:unknown,count:number,values:readonly number[]
      )=>calls.push(['columns',count,[...values]]),
      sendMessage:()=>0,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    });
    expect(calls[0]).toEqual(['columns',6,[0,3,1,2,5,8,6]]);
    expect(columns.field1c).toBe(0xffffffff);

    calls.length=0;
    nativePaintShopButton46bdac({selectedIndex:1},'dc','control',{
      dialogControlId:()=>0x572,
      systemColor:(index:number)=>{
        calls.push(['system',index]);return index;
      },
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    });
    expect(calls).toContainEqual(['system',0x0f]);
    expect(calls).toContainEqual(['system',8]);
    expect(calls).toContainEqual(['system',0x0d]);
    expect(calls).toContainEqual(['system',0x0e]);
    expect(calls.at(-1)?.[0]).toBe('46a6ae');
  });

  it('activates and purchases 0x46BEFB/0x46B479 shop items',()=>{
    const record=Uint8Array.of(5,0,0,0);
    const calls:unknown[][]=[];
    const state={
      ownerActor:'actor',inventoryState:'inventory',
      configuration:'config',listController:'list',
      dialogWindow:'dialog'
    };
    const host={
      itemRecordBytes:()=>record,
      setTextBold:(enabled:boolean)=>{
        calls.push(['bold',enabled]);
      },
      setDlgItemInt:(
        window:unknown,control:number,value:number,signed:boolean
      )=>calls.push(['dialog',window,control,value,signed]),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='4065f0')return 2;
        if(address==='40d6e0')return 200;
        if(address==='468cdc')return 1;
        if(address==='409500')return 5;
        if(address==='40c7a9')return 7;
        if(address==='40db3e')return 9;
        if(address==='46dd57')return 2;
        if(address==='40e1d0')return 100;
        return 0;
      }
    };
    nativeActivateShopItem46befb(state as any,1,host as any);
    expect(calls.slice(0,5)).toEqual([
      ['4065f0','actor',1],['40d6e0','config'],
      ['bold',false],['468cdc',state,1],['bold',true]
    ]);

    calls.length=0;
    nativePurchaseShopItem46b479(state as any,0x44,host as any);
    expect(calls).toContainEqual(['40dafb','inventory',5,7]);
    expect(calls).toContainEqual(['40dbed','inventory',14]);
    expect(calls).toContainEqual(['dialog','dialog',0x475,100,false]);
    expect(calls.at(-1)?.[0]).toBe('472ef0');
  });

  it('constructs 0x46BFA5 and bridges both embedded dialog procedures',()=>{
    const calls:unknown[][]=[];
    const owner={
      bytes:new Uint8Array(4).fill(0xaa),
      section08:'08',section6a0:'6a0'
    };
    nativeConstructShopOwner46bfa5(owner,{
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    });
    expect(new DataView(owner.bytes.buffer).getUint32(0,true)).toBe(0);
    expect(calls.map(([address])=>address)).toEqual([
      '4730b0','4730d0','472a30','472fd0'
    ]);

    for(const [handler,native] of [
      ['46aa02',nativeEmbeddedShopDialog46ce1c],
      ['46b7ce',nativeEmbeddedItemDialog46cea9]
    ] as const){
      const state={controller:0 as unknown};
      calls.length=0;
      native(state,'window',0x110,3,'controller',{
        bind:(controller:unknown,window:unknown)=>{
          calls.push(['bind',controller,window]);
        },
        call:(address:string,...args:unknown[])=>{
          calls.push([address,...args]);return 0;
        }
      });
      expect(state.controller).toBe('controller');
      expect(calls).toEqual([
        ['bind','controller','window'],
        [handler,'controller','window',0x110,3,'controller']
      ]);
      calls.length=0;
      native(state,'window',0x20,1,2,{
        bind:()=>{},
        call:(address:string,...args:unknown[])=>{
          calls.push([address,...args]);return 5;
        }
      });
      expect(calls).toEqual([[handler,'controller','window',0x20,1,2]]);
      calls.length=0;
      expect(native(state,'window',2,3,4,{
        bind:(controller:unknown,window:unknown)=>{
          calls.push(['bind',controller,window]);
        },
        call:(address:string,...args:unknown[])=>{
          calls.push([address,...args]);return 0;
        }
      })).toBe(0);
      expect(calls).toEqual([
        [handler,'controller','window',2,3,4],
        ['bind','controller',0]
      ]);
    }
  });

  it('preserves both embedded shop dialog procedures',()=>{
    const state={
      ownerWindow:'owner',
      primaryController:'primary',
      secondaryController:'secondary',
      innerController:'inner'
    };
    const calls:unknown[][]=[];
    const host={
      dispatch:(controller:unknown,message:number,wParam:unknown,lParam:unknown)=>{
        calls.push(['dispatch',controller,message,wParam,lParam]);return 0;
      },
      controllerCallback:(
        controller:unknown,offset:number,...args:unknown[]
      )=>{
        calls.push(['callback',controller,offset,...args]);return 0;
      },
      captureWindow:()=> 'window',
      releaseCapture:()=>{},
      endDialog:(window:unknown,result:number)=>{
        calls.push(['end',window,result]);
      },
      sendMessage:(
        _window:unknown,message:number,wParam:number,lParam:unknown
      )=>{
        calls.push(['send',message,wParam,lParam]);return 1;
      },
      notification:(lParam:unknown)=>lParam as {hwndFrom:unknown;code:number},
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    };
    expect(nativeShopDialogProc46b7ce(
      state,'window',0x110,3,4,host
    )).toBe(0);
    expect(calls.map(([value])=>value)).toEqual([
      '46b931','dispatch','dispatch','472a30','46b9dc'
    ]);
    calls.length=0;
    expect(nativeShopDialogProc46aa02(
      state,'window',0x111,0x404,0,host
    )).toBe(0);
    expect(calls).toContainEqual(['469adc','inner',1]);
    calls.length=0;
    nativeShopDialogProc46aa02(
      state,'window',0x4e,0,{hwndFrom:'child',code:-0x227},host
    );
    expect(calls).toContainEqual(['46af6e',state,1]);
  });

  it('removes a 0x46BC8D shop item in list/count order',()=>{
    const record=Uint8Array.of(5,2,7,8,0,0,0,0);
    const state={
      listWindow:'list',inventoryState:'inventory',
      ownerView:'owner',selectedIndex:-1
    };
    const calls:unknown[][]=[];
    nativeRemoveShopItem46bc8d(state,3,{
      itemRecordBytes:()=>record,
      controllerCallback:(offset:number,...args:unknown[])=>{
        calls.push(['callback',offset,...args]);
        return offset===0x10?4:0;
      },
      sendMessage:(
        _window:unknown,message:number,wParam:number,lParam:number
      )=>{
        calls.push(['send',message,wParam,lParam]);return 2;
      },
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='463f9c')return 0x44;
        if(address==='472f30')return 0x55;
        if(address==='407907')return 1;
        if(address==='41c3c0')return 3;
        return 0;
      }
    });
    expect(state.selectedIndex).toBe(3);
    expect(record[0]).toBe(0xff);
    expect(calls).toContainEqual([
      '468d7e','owner',Uint8Array.of(5,2,7,8,0,0,0,0)
    ]);
    expect(calls).toContainEqual(['callback',0x30,4]);
  });
});
