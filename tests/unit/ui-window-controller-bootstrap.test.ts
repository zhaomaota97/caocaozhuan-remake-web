import {describe,expect,it} from 'vitest';
import {
  nativeImageControlWindowProc463442,
  nativeImageControlWindowProc4632b1,
  nativeBindRichEditTabs46823a,
  nativeDrawRichEditItem463a66,
  nativeFormatRichEditParagraphs4639d7,
  nativeHitTestRichEdit4638f9,
  nativeHitTestListCursor4644a6,
  nativeActivateListMouse464e90,
  nativeListCapturedMove465225,
  nativeLayoutItemColumns467e57,
  nativeLayoutItemColumns467f2e,
  nativeLayoutItemColumns468028,
  nativeLayoutItemColumns46878a,
  nativeLayoutItemColumns468b3e,
  nativeListParentProc465053,
  nativeOpenListPopup465839,
  nativePaintListSeparators4651f7,
  nativeRouteListMouse4652b9,
  nativeConfirmListSelection466340,
  nativeChangeSelectedItemQuantity468bd1,
  nativeConfirmItemRecord467ef5,
  nativeConsumeOwnedItem468d7e,
  nativeHandleSelectedItem468834,
  nativeAdjustItemQuantity4684cc,
  nativeItemPurchaseQuote4688eb,
  nativePromptItemQuantity4688eb,
  nativeOpenSelectedListItem467721,
  nativePaintSelectedListItem4670b5,
  nativeRefreshListSelection466388,
  nativeSelectItemDetail4683ef,
  nativeListItemWindowProc463691,
  nativeRichEditMouseProc463811,
  nativeSaveListDialogProc464a97,
  nativePaintListRows4649af,
  nativeSetListRowColor464599,
  nativeRunItemDialog461cb0,
  nativeRunUiDialog461d18
} from '../../src/native/functions/uiWindowControllers';

describe('native UI controller entry wrappers',()=>{
  it('runs the 0x461CB0 constructor, dialog and destructor order',()=>{
    const calls:unknown[][]=[];
    nativeRunItemDialog461cb0({
      moduleHandle:'module',mainWindow:'main',
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    });
    expect(calls.map(([address])=>address)).toEqual([
      '46bfa5','46c030','472600'
    ]);
    expect(calls[0]).toEqual(['46bfa5',expect.any(Uint8Array)]);
    expect(calls[1]?.[1]).toBeInstanceOf(Uint8Array);
    expect(calls[1]?.slice(2)).toEqual(['module','main']);
  });

  it('selects the two 0x461D18 dialog resources without a fallback',()=>{
    const calls:unknown[][]=[];
    const host={
      moduleHandle:'module',mainWindow:'main',
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    };
    nativeRunUiDialog461d18(0,host);
    expect(calls.map(([address])=>address)).toEqual([
      '46a917','46a9cd','4726d0'
    ]);
    calls.length=0;
    nativeRunUiDialog461d18(1,host);
    expect(calls.map(([address])=>address)).toEqual([
      '4728c0','46b799','472750'
    ]);
    calls.length=0;
    nativeRunUiDialog461d18(2,host);
    expect(calls).toEqual([]);
  });

  it('paints the image control and forwards every other message',()=>{
    const calls:unknown[][]=[];
    const paint={hdc:'dc'};
    const host={
      window:'window',
      imageControl:'image',
      beginPaint:()=>paint,
      endPaint:(_window:unknown,value:unknown)=>{
        calls.push(['end-paint',value]);
      },
      dispatchBase:(
        message:number,wParam:unknown,lParam:unknown,current:number
      )=>{
        calls.push(['base',message,wParam,lParam,current]);
        return 9;
      },
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    };
    expect(nativeImageControlWindowProc4632b1(
      0x0f,1,2,7,host
    )).toBe(0);
    expect(calls).toEqual([
      ['40a1c2','image',paint,0,0,0,1],
      ['end-paint',paint]
    ]);
    calls.length=0;
    expect(nativeImageControlWindowProc4632b1(
      0x20,3,4,8,host
    )).toBe(9);
    expect(calls).toEqual([['base',0x20,3,4,8]]);
  });

  it('draws disabled icons and falls back to the native base procedure',()=>{
    const calls:unknown[][]=[];
    const host={
      window:'window',
      imageControl:'image',
      invalidateRect:(_window:unknown,erase:boolean)=>{
        calls.push(['invalidate',erase]);
      },
      beginPaint:()=> 'paint',
      endPaint:(_window:unknown,paint:unknown)=>{
        calls.push(['end',paint]);
      },
      isWindowEnabled:()=>false,
      drawDisabledIcon:(
        dc:unknown,icon:unknown,width:number,height:number,flags:number
      )=>calls.push(['disabled',dc,icon,width,height,flags]),
      destroyIcon:(icon:unknown)=>calls.push(['destroy-icon',icon]),
      systemColor:(index:number)=>calls.push(['system-color',index]),
      createSolidBrush:(color:unknown)=>{
        calls.push(['brush',color]);
        return 'brush';
      },
      clientRect:()=>({left:0,top:0,right:10,bottom:20}),
      fillRect:(dc:unknown,rect:unknown,brush:unknown)=>{
        calls.push(['fill',dc,rect,brush]);
      },
      deleteObject:(object:unknown)=>calls.push(['delete',object]),
      dispatchBase:(
        message:number,wParam:unknown,lParam:unknown,current:number
      )=>{
        calls.push(['base',message,wParam,lParam,current]);
        return 11;
      },
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='40b80c')return 'icon';
        if(address==='40b7bc')return 16;
        if(address==='40b78d')return 18;
        if(address==='47109e')return 1;
        return 0;
      }
    };
    expect(nativeImageControlWindowProc463442(
      0x0f,0,0,5,host
    )).toBe(0);
    expect(calls).toEqual([
      ['40b80c','image'],
      ['40b7bc','image'],
      ['40b78d','image'],
      ['disabled','paint','icon',18,16,0x23],
      ['destroy-icon','icon'],
      ['end','paint']
    ]);
    calls.length=0;
    expect(nativeImageControlWindowProc463442(
      0x20,1,2,7,host
    )).toBe(11);
    expect(calls.at(-1)).toEqual(['base',0x20,1,2,7]);
  });

  it('resizes the 0x463691 list and updates the matching item command',()=>{
    const calls:unknown[][]=[];
    const host={
      window:'list',
      height:100,
      items:[{value:0},{value:7},{value:9}],
      parentWindow:()=> 'parent',
      clientRect:()=>({left:1,top:0,right:321,bottom:100}),
      setWindowPosition:(
        _window:unknown,x:number,y:number,
        width:number,height:number,flags:number
      )=>calls.push(['set-position',x,y,width,height,flags]),
      sendMessage:(
        _window:unknown,message:number,wParam:number,lParam:number
      )=>{
        calls.push(['send',message,wParam,lParam]);
        return wParam===7?1:0;
      },
      dispatchBase:(
        message:number,wParam:unknown,lParam:unknown,current:number
      )=>{
        calls.push(['base',message,wParam,lParam,current]);
        return message===0x201?12:13;
      },
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    };
    expect(nativeListItemWindowProc463691(
      5,(100<<16)|10,0,0,host
    )).toBe(0);
    expect(calls).toEqual([
      ['set-position',0,0,320,100,6]
    ]);
    calls.length=0;
    expect(nativeListItemWindowProc463691(
      0x201,4,5,0,host
    )).toBe(12);
    expect(calls).toEqual([
      ['base',0x201,4,5,0],
      ['send',0x40b,7,0],
      ['OnUpdateCharBold',0x004b69b0,0]
    ]);
  });

  it('hit-tests 0x4638F9 rich-edit lines and centers the x coordinate',()=>{
    const calls:unknown[][]=[];
    const result=nativeHitTestRichEdit4638f9({
      window:'edit',
      sendMessage:(_window:unknown,message:number,wParam:number,lParam:unknown)=>{
        calls.push([message,wParam,lParam]);
        if(message===0x1200)return 3;
        if(message===0x1203){
          const format=lParam as {width:number};
          format.width=[10,20,15][wParam]!;
        }
        return 0;
      }
    },{x:12,y:4});
    expect(result).toBe(1);
    const coordinates={x:12,y:4};
    nativeHitTestRichEdit4638f9({
      window:'edit',
      sendMessage:(_window:unknown,message:number,_wParam:number,lParam:unknown)=>{
        if(message===0x1206){
          (lParam as {mask:number}).mask=1;
        }
        return 0;
      }
    },coordinates);
    expect(calls[0]?.[0]).toBe(0x1206);
    const formatted=nativeHitTestRichEdit4638f9({
      window:'edit',
      sendMessage:(_window:unknown,message:number,wParam:number,lParam:unknown)=>{
        if(message===0x1200)return 2;
        if(message===0x1203){
          (lParam as {width:number}).width=wParam===0?10:20;
        }
        return 0;
      }
    },{x:12,y:4});
    expect(formatted).toBe(1);
  });

  it('preserves 0x463811 hit-test coordinates and click callback order',()=>{
    const calls:unknown[][]=[];
    let hit=0;
    const host={
      window:'edit',
      onUpdateCharBold:()=>calls.push(['bold']),
      eraseBackground:(dc:unknown)=>{
        calls.push(['erase',dc]);return 7;
      },
      sendMessage:(_window:unknown,message:number,_wParam:number,lParam:unknown)=>{
        if(message===0x1200)return 2;
        if(message===0x1203){
          (lParam as {width:number}).width=hit++===0?10:20;
        }
        return 0;
      },
      dispatchBase:(
        message:number,wParam:unknown,lParam:unknown,current:number
      )=>{
        calls.push(['base',message,wParam,lParam,current]);
        return 5;
      }
    };
    expect(nativeRichEditMouseProc463811(
      0x201,1,(4<<16)|12,0,host
    )).toBe(5);
    expect(calls).toContainEqual(['bold']);
    expect(calls.at(-1)).toEqual([
      'base',0x201,1,(4<<16)|20,0
    ]);
    calls.length=0;
    expect(nativeRichEditMouseProc463811(
      0x20,0,0,0,host
    )).toBe(0);
    expect(calls).toEqual([]);
    expect(nativeRichEditMouseProc463811(
      0x14,'dc',0,0,host
    )).toBe(7);
    expect(calls).toEqual([['erase','dc']]);
  });

  it('updates every 0x4639D7 paragraph mask to 0x8000',()=>{
    const formats:number[][]=[];
    nativeFormatRichEditParagraphs4639d7({window:'edit'},{
      sendMessage:(_window:unknown,message:number,wParam:number,lParam:unknown)=>{
        if(message===0x1200)return 2;
        if(message===0x1204){
          formats.push([
            wParam,(lParam as {mask:number}).mask
          ]);
        }
        return 0;
      }
    });
    expect(formats).toEqual([[0,0x8004],[1,0x8004]]);
  });

  it('draws the 0x463A66 text class selected by the RichEdit color flags',()=>{
    const calls:unknown[][]=[];
    let textId=-1;
    const draw={
      code:100,item:3,hdc:'dc',
      rect:{left:1,top:2,right:31,bottom:22}
    };
    const host={
      window:'edit',
      sendMessage:(
        _window:unknown,message:number,wParam:number,lParam:unknown
      )=>{
        expect([message,wParam]).toEqual([0x1203,3]);
        const format=lParam as {
          text:Uint8Array;colorFlags:number;
        };
        format.text.set([0xce,0xd2,0]);
        format.colorFlags=2;
        return 0;
      },
      systemColor:(index:number)=>{
        calls.push(['system-color',index]);
        return 0x00ffffff;
      },
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='40b0b8')return 1;
        if(address==='471411')textId=Number(args[3]);
        return 0;
      }
    };
    expect(nativeDrawRichEditItem463a66(draw,host)).toBe(1);
    expect(textId).toBe(0x18125);
    expect(calls[0]?.[0]).toBe('47109e');
    expect(calls[1]).toEqual(['40b0b8',0x00492e20]);
    expect(calls).toContainEqual(['system-color',8]);
    expect(calls.at(-1)?.[0]).toBe('471411');

    calls.length=0;
    expect(nativeDrawRichEditItem463a66(
      {...draw,code:99},host
    )).toBe(0);
    expect(calls).toEqual([]);
  });

  it('preserves the 0x4644A6 cursor hit path and captured return',()=>{
    const calls:unknown[][]=[];
    const state={listWindow:'list'};
    const base={
      capturedReturnValue:55,
      cursorPosition:()=>({x:12,y:34}),
      windowFromPoint:()=> 'list',
      screenToClient:()=>true,
      listRect:()=>({left:0,top:10,right:100,bottom:100}),
      sendMessage:(
        _window:unknown,message:number,wParam:number,lParam:unknown
      )=>{
        calls.push([message,wParam,lParam]);return 0;
      }
    };
    expect(nativeHitTestListCursor4644a6(state,base)).toBe(55);
    expect(calls).toEqual([
      [0x1012,0,{x:12,y:34}]
    ]);
    expect(nativeHitTestListCursor4644a6(state,{
      ...base,windowFromPoint:()=> 'other'
    })).toBe(-1);
    expect(nativeHitTestListCursor4644a6(state,{
      ...base,screenToClient:()=>false
    })).toBe(-1);
  });

  it('selects 0x464599 list-row text colors in both state branches',()=>{
    const bytes=new Uint8Array(0x40);
    const view=new DataView(bytes.buffer);
    view.setUint32(0x28,0x101,true);
    view.setUint32(0x2c,0x102,true);
    view.setUint32(0x30,0x201,true);
    view.setUint32(0x34,0x202,true);
    view.setUint32(0x38,0x301,true);
    const calls:unknown[][]=[];
    let selected=2,valid=0;
    const state={bytes,listWindow:'list'};
    nativeSetListRowColor464599(state,{item:1,hdc:'dc'},{
      sendMessage:()=>selected,
      queryColumn:()=>valid,
      setTextColor:(hdc:unknown,color:number)=>{
        calls.push(['color',hdc,color]);
      },
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    });
    expect(calls).toEqual([
      ['color','dc',0x1000018],
      ['4646af',state,'dc',1,0x1000014]
    ]);
    calls.length=0;valid=1;
    nativeSetListRowColor464599(state,{item:1,hdc:'dc'},{
      sendMessage:()=>selected,
      queryColumn:()=>valid,
      setTextColor:(hdc:unknown,color:number)=>{
        calls.push(['color',hdc,color]);
      },
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    });
    expect(calls).toEqual([
      ['color','dc',0xffffff],
      ['4646af',state,'dc',1,0x301]
    ]);
    calls.length=0;selected=0;valid=1;
    nativeSetListRowColor464599(state,{item:1,hdc:'dc'},{
      sendMessage:()=>selected,
      queryColumn:()=>valid,
      setTextColor:(hdc:unknown,color:number)=>{
        calls.push(['color',hdc,color]);
      },
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    });
    expect(calls[0]).toEqual(['color','dc',0x202]);
    expect(view.getUint32(0x3c,true)).toBe(0x102);
    calls.length=0;
    nativeSetListRowColor464599(state,{item:0,hdc:'dc'},{
      sendMessage:()=>selected,
      queryColumn:()=>valid,
      setTextColor:(hdc:unknown,color:number)=>{
        calls.push(['color',hdc,color]);
      },
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    });
    expect(calls).toEqual([
      ['color','dc',0x201],
      ['4646af',state,'dc',0,0x101]
    ]);
  });

  it('repaints the visible 0x4649AF row interval with alternating colors',()=>{
    const bytes=new Uint8Array(0x30);
    const view=new DataView(bytes.buffer);
    view.setUint32(0x28,0x10,true);
    view.setUint32(0x2c,0x11,true);
    const calls:unknown[][]=[];
    nativePaintListRows4649af({
      bytes,listWindow:'list'
    },'dc',{
      clientRect:()=>({left:0,top:0,right:100,bottom:103}),
      visibleRect:()=>({left:0,top:3,right:100,bottom:23}),
      firstVisibleIndex:()=>4,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    });
    expect(calls.map(([,,,item,color])=>[item,color])).toEqual([
      [4,0x10],[5,0x11],[6,0x10],[7,0x11],[8,0x10]
    ]);
  });

  it('preserves the 0x464A97 save-list notifications and initialization',()=>{
    const calls:unknown[][]=[];
    let selected=1;
    const state={
      listWindow:'list',imageList:'images',embeddedState:'embedded'
    };
    const host={
      notification:(lParam:unknown)=>lParam as {
        hwndFrom:unknown;code:number;item:number;
      },
      getDlgCode:()=>0x400,
      dialogItem:()=> 'child',
      controllerCallback:(offset:number,...args:unknown[])=>{
        calls.push(['callback',offset,...args]);
        return 0;
      },
      onItemSelected:(item:number)=>calls.push(['selected',item]),
      sendMessage:(
        _window:unknown,message:number,wParam:number,lParam:number
      )=>{
        calls.push(['send',message,wParam,lParam]);
        return message===0x102c?selected:0;
      },
      call:(address:string,...args:unknown[])=>{
        calls.push(['call',address,...args]);return 0;
      }
    };
    expect(nativeSaveListDialogProc464a97(
      state,'dialog',0x4e,0,
      {hwndFrom:'list',code:-0x65,item:3},host
    )).toBe(1);
    expect(calls).toEqual([
      ['send',0x102c,3,1],
      ['callback',0x30,3]
    ]);
    calls.length=0;
    expect(nativeSaveListDialogProc464a97(
      state,'dialog',0x4e,0,
      {hwndFrom:'list',code:-0x6c,item:4},host
    )).toBe(1);
    expect(calls).toEqual([['callback',0x3c,4]]);
    calls.length=0;
    expect(nativeSaveListDialogProc464a97(
      state,'dialog',0x110,'list',12,host
    )).toBe(1);
    expect(calls.map(event=>event[0]==='call'?event[1]:event[0])).toEqual([
      '472880','4728a0','464a44','send','46280a','callback','4639d7'
    ]);
    expect(calls).toContainEqual(['send',0x1001,0,0x1000013]);
    expect(nativeSaveListDialogProc464a97(
      state,'dialog',0x2b,0,'message',host
    )).toBe(0x400);
  });

  it('activates 0x464E90 mouse rows and requests item state',()=>{
    const calls:unknown[][]=[];
    const state={listWindow:'list',captureWindow:0};
    const host={
      controllerCallback:(offset:number,...args:unknown[])=>{
        calls.push(['callback',offset,...args]);
        return offset===0x10?4:0;
      },
      sendMessage:(
        _window:unknown,message:number,wParam:number,lParam:unknown
      )=>{
        calls.push(['send',message,wParam,lParam]);
        return 0;
      },
      setCapture:(window:unknown)=>calls.push(['capture',window]),
      releaseCapture:()=>{},
      getCapture:()=>0,
      pointEnabled:()=>true,
      setFocus:()=>{},
      dispatchBase:()=>0,
      rootWindow:()=> 'root',
      activeWindow:()=> 'root',
      getWindowStyle:()=>0,
      call:(address:string)=>{
        calls.push(['call',address]);
        return address==='463ecd'?1:0;
      }
    };
    expect(nativeActivateListMouse464e90(
      state,'list',0,0,host
    )).toBe(1);
    expect(calls).toContainEqual(['send',0x102c,4,2]);
    expect(calls).toContainEqual([
      'send',0x102b,4,{item:0,state:3,mask:3}
    ]);
    expect(calls.at(-1)).toEqual(['capture','list']);
    calls.length=0;
    expect(nativeActivateListMouse464e90(
      state,'other',0,0x205,host
    )).toBe(0);
    expect(calls).toEqual([
      ['call','463ecd'],
      ['callback',0x40],
      ['callback',0x38,-1]
    ]);
  });

  it('preserves 0x465053 notification and mouse branches',()=>{
    const calls:unknown[][]=[];
    const base={
      listWindow:'list',captureWindow:0
    };
    const host={
      controllerCallback:(offset:number,...args:unknown[])=>{
        calls.push(['callback',offset,...args]);return 0;
      },
      sendMessage:()=>0,
      setCapture:()=>{},
      releaseCapture:()=>{},
      getCapture:()=>0,
      pointEnabled:()=>true,
      setFocus:(window:unknown)=>calls.push(['focus',window]),
      dispatchBase:(
        message:number,wParam:unknown,lParam:unknown
      )=>{
        calls.push(['base',message,wParam,lParam]);return 7;
      },
      rootWindow:()=> 'root',
      activeWindow:()=> 'root',
      getWindowStyle:()=>0,
      nestedCallback:(lParam:unknown)=>{
        calls.push(['nested',lParam]);return 1;
      },
      notificationCode:(lParam:unknown)=>Number(lParam),
      lParamValue:(lParam:unknown)=>Number(lParam),
      call:(address:string)=>{
        calls.push(['call',address]);return address==='463ecd'?1:0;
      }
    };
    expect(nativeListParentProc465053(
      base,0x200,1,(3<<16)|4,host
    )).toBe(7);
    expect(calls).toEqual([
      ['callback',0x4c,1,4,3],
      ['base',0x200,1,(3<<16)|4]
    ]);
    calls.length=0;
    expect(nativeListParentProc465053(
      base,0x4e,0,-0x132,host
    )).toBe(1);
    expect(calls).toEqual([]);
    calls.length=0;
    expect(nativeListParentProc465053(
      base,0x201,0,0,host
    )).toBe(0);
    expect(calls).toEqual([
      ['call','463ecd'],['focus','list']
    ]);
  });

  it('paints 0x4651F7 and tracks captured 0x465225 list movement',()=>{
    const calls:unknown[][]=[];
    expect(nativePaintListSeparators4651f7({
      bytes:new Uint8Array(0x30),listWindow:'list'
    },'dc',{
      clientRect:()=>({left:0,top:0,right:0,bottom:0}),
      visibleRect:()=>({left:0,top:0,right:0,bottom:20}),
      firstVisibleIndex:()=>0,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    })).toBe(1);
    expect(calls[0]?.[0]).toBe('40b540');

    calls.length=0;
    const state={listWindow:'list',captureWindow:'list'};
    const host={
      controllerCallback:(offset:number,...args:unknown[])=>{
        calls.push(['callback',offset,...args]);return offset===0x10?2:0;
      },
      sendMessage:(
        _window:unknown,message:number,wParam:number,lParam:unknown
      )=>{
        calls.push(['send',message,wParam,lParam]);return 2;
      },
      setCapture:()=>{},
      releaseCapture:()=>calls.push(['release']),
      getCapture:()=> 'list',
      pointEnabled:()=>true,
      setFocus:()=>{},
      dispatchBase:()=>0,
      rootWindow:()=> 'root',
      activeWindow:()=> 'root',
      getWindowStyle:()=>0,
      call:()=>0
    };
    expect(nativeListCapturedMove465225(state,host)).toBe(1);
    expect(calls).toEqual([
      ['callback',0x10],['send',0x102c,2,2]
    ]);
  });

  it('routes 0x4652B9 active-window messages through controller callbacks',()=>{
    const calls:unknown[][]=[];
    const state={listWindow:'list',captureWindow:0};
    const host={
      controllerCallback:(offset:number,...args:unknown[])=>{
        calls.push(['callback',offset,...args]);
        return offset===0x20?1:0;
      },
      sendMessage:(
        _window:unknown,message:number,wParam:number,lParam:unknown
      )=>{
        calls.push(['send',message,wParam,lParam]);return 0;
      },
      setCapture:()=>{},
      releaseCapture:()=>{},
      getCapture:()=>0,
      pointEnabled:()=>true,
      setFocus:()=>{},
      dispatchBase:()=>0,
      rootWindow:()=> 'root',
      activeWindow:()=> 'root',
      getWindowStyle:()=>0,
      call:(address:string,...args:unknown[])=>{
        calls.push(['call',address,...args]);return address==='463ecd'?1:0;
      }
    };
    nativeRouteListMouse4652b9(state,0x202,3,4,host);
    expect(calls.map(([type,first])=>`${String(type)}:${String(first)}`))
      .toEqual([
        'call:463ecd','callback:16','call:463e67',
        'callback:32','callback:52','call:463e95'
      ]);
  });

  it('constructs and destroys the 0x465839 temporary popup',()=>{
    const calls:unknown[][]=[];
    let destroyed=false;
    nativeOpenListPopup465839({window:'dialog'},7,{
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return address==='463f9c'?0xabc:0;
      },
      destroyPopup:()=>{destroyed=true;}
    });
    expect(calls.map(([address])=>address)).toEqual([
      '481160','472960','463f9c','47008d'
    ]);
    expect(calls.at(-1)?.[3]).toBe(0xbc);
    expect(destroyed).toBe(true);
  });

  it('confirms and refreshes 0x466340/0x466388 selected list items',()=>{
    const common={
      controllerCallback:(offset:number)=>offset===0x20?1:0,
      sendMessage:()=>0,
      setCapture:()=>{},
      releaseCapture:()=>{},
      getCapture:()=>0,
      pointEnabled:()=>true,
      setFocus:()=>{},
      dispatchBase:()=>0,
      rootWindow:()=> 'root',
      activeWindow:()=> 'root',
      getWindowStyle:()=>0
    };
    const calls:unknown[][]=[];
    nativeConfirmListSelection466340({
      window:'dialog',listWindow:'list'
    },3,{
      ...common,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return address==='463f9c'?0x20:0;
      },
      endDialog:(window:unknown,result:number)=>{
        calls.push(['end-dialog',window,result]);
      }
    });
    expect(calls).toEqual([
      ['465392'],['463f9c',{window:'dialog',listWindow:'list'},3],
      ['end-dialog','dialog',0x20]
    ]);

    calls.length=0;
    const ratio={
      window:'dialog',scrollSource:'scroll',remaining:-1
    };
    nativeRefreshListSelection466388(ratio,3,{
      ...common,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='466446')return 25;
        if(address==='472840')return 100;
        return 0;
      },
      endDialog:()=>{},
      redrawWindow:(window:unknown,flags:number)=>{
        calls.push(['redraw',window,flags]);
      },
      dialogItem:()=> 'ratio'
    });
    expect(ratio.remaining).toBe(75);
    expect(calls.at(-1)).toEqual(['redraw','ratio',1]);
  });

  it('paints and opens 0x4670B5/0x467721 selected item records',()=>{
    const record=Uint8Array.of(0x31,0xc8,2,3);
    const calls:unknown[][]=[];
    const host={
      controllerCallback:(offset:number)=>offset===0x20?1:0,
      sendMessage:()=>0,
      setCapture:()=>{},
      releaseCapture:()=>{},
      getCapture:()=>0,
      pointEnabled:()=>true,
      setFocus:()=>{},
      dispatchBase:()=>0,
      rootWindow:()=> 'root',
      activeWindow:()=> 'root',
      getWindowStyle:()=>0,
      itemRecordBytes:()=>record,
      setTextColor:(dc:unknown,color:number)=>{
        calls.push(['text-color',dc,color]);
      },
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return address==='463f9c'?0x44:0;
      }
    };
    nativePaintSelectedListItem4670b5(
      {listWindow:'list',captureWindow:0},
      {item:2,hdc:'dc'},host
    );
    expect(calls).toContainEqual(['text-color','dc',0xff0000]);

    calls.length=0;
    nativeOpenSelectedListItem467721(
      {listWindow:'list',captureWindow:0},2,host
    );
    expect(calls).toEqual([
      ['463f9c',{listWindow:'list',captureWindow:0},2],
      ['40bef7','list',0x31,2,3]
    ]);
  });

  it('preserves item selection confirm, detail, quantity and removal order',()=>{
    const record=Uint8Array.of(0x31,0xc8,2,3);
    const state={
      dialogWindow:'dialog',detailViewModel:'detail',ownerState:'owner'
    };
    const calls:unknown[][]=[];
    let removalGate=1;
    const host={
      itemRecordBytes:()=>record,
      endDialog:(window:unknown,result:number)=>{
        calls.push(['end',window,result]);
      },
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='463f9c')return 0x44;
        if(address==='407907')return 1;
        if(address==='40c6ea')return 7;
        if(address==='468cdc')return removalGate;
        if(address==='409500')return 0x31;
        return 0;
      }
    };
    nativeConfirmItemRecord467ef5(state,3,host);
    expect(calls).toEqual([
      ['465392'],['463f9c',state,3],['end','dialog',0x31]
    ]);
    calls.length=0;
    nativeSelectItemDetail4683ef(state,-1,host);
    expect(calls).toEqual([
      ['468ebe','detail',Uint8Array.of(0xff,0,0,1,0,0,0,0)]
    ]);
    calls.length=0;
    nativeChangeSelectedItemQuantity468bd1(state,3,host);
    expect(calls).toEqual([
      ['465392'],['463f9c',state,3],['4688eb',state,0x44]
    ]);
    calls.length=0;
    expect(nativeConsumeOwnedItem468d7e(state,0x44,host)).toBe(1);
    expect(calls).toEqual([
      ['407907','owner',0x31],
      ['40c6ea',0x004a1140+0x31*0x19],
      ['468cdc',state,7],
      ['407d78','owner',7,0x31,2,3],
      ['46942a',state,7],
      ['409500','owner'],
      ['479a01',0x31]
    ]);
    calls.length=0;removalGate=0;
    expect(nativeConsumeOwnedItem468d7e(state,0x44,host)).toBe(0);
    expect(calls.at(-1)).toEqual(['468cdc',state,7]);
  });

  it('preserves all four 0x467E57 item-column layouts',()=>{
    const base={
      modeByte:0,
      listWindow:'list',
      windowA:'a',windowB:'b',
      primaryState:'primary',secondaryState:'secondary',
      ownerView:'view',field1c:9
    };
    const results:unknown[][]=[];
    const host={
      configureColumns:(
        _state:unknown,count:number,columns:readonly number[]
      )=>results.push(['columns',count,[...columns]]),
      sendMessage:(
        _window:unknown,message:number,wParam:number,lParam:number
      )=>{
        results.push(['send',message,wParam,lParam]);return 0;
      },
      call:(address:string,...args:unknown[])=>{
        results.push(['call',address,...args]);return 0;
      }
    };
    nativeLayoutItemColumns467e57({...base},host);
    expect(results[0]).toEqual(['columns',3,[0,4,0xb,3]]);
    expect(results).toContainEqual(['call','465ff9','view','a','b']);
    results.length=0;
    nativeLayoutItemColumns468028({...base},host);
    expect(results[0]).toEqual(['columns',4,[0,0xb,4,5,4]]);
    results.length=0;
    nativeLayoutItemColumns46878a({...base},host);
    expect(results[0]).toEqual([
      'columns',7,[0,3,8,5,0xb,7,6,7]
    ]);
    expect(results).toContainEqual([
      'call','466b2d',expect.any(Object),'secondary',0xff,0,1
    ]);
    results.length=0;
    nativeLayoutItemColumns468b3e({...base},host);
    expect(results[0]).toEqual(['columns',5,[0,4,5,0xb,6,5]]);

    results.length=0;
    nativeLayoutItemColumns468028({...base,modeByte:1},host);
    expect(results[0]).toEqual(['send',0x1009,0,0]);
  });

  it('preserves the 0x467F2E seven-column three-scan loop',()=>{
    const state={
      modeByte:0,
      listWindow:'list',
      windowA:'a',windowB:'b',
      primaryState:'primary',secondaryState:'secondary',
      ownerView:'view',field1c:0
    };
    const calls:unknown[][]=[];
    nativeLayoutItemColumns467f2e(state,{
      configureColumns:(_state:unknown,count:number,columns:readonly number[])=>{
        calls.push(['columns',count,[...columns]]);
      },
      sendMessage:(
        _window:unknown,message:number,wParam:number,lParam:number
      )=>{
        calls.push(['send',message,wParam,lParam]);return 0;
      },
      columnGroup:(
        _state:unknown,rowOffset:number
      )=>{
        calls.push(['group',rowOffset]);
        return `group-${rowOffset}`;
      },
      call:(address:string,...args:unknown[])=>{
        calls.push(['call',address,...args]);
        return address==='466d5d'?2:0;
      }
    });
    expect(calls[0]).toEqual([
      'columns',7,[0,0xc,3,5,1,2,0xa,7]
    ]);
    expect(calls.filter(([type,address])=>type==='call'&&address==='466d5d'))
      .toHaveLength(3);
    expect(calls).toContainEqual([
      'group',4
    ]);
    expect(calls.at(-1)?.[1]).toBe('4640cd');
  });

  it('routes 0x468834 through quantity then owned-item removal',()=>{
    const calls:unknown[][]=[];
    nativeHandleSelectedItem468834({detailViewModel:'detail'},4,{
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return address==='4684cc'?1:0;
      }
    });
    expect(calls).toEqual([
      ['463f9c',{detailViewModel:'detail'},4],
      ['4684cc',{detailViewModel:'detail'},0],
      ['468d7e','detail',0]
    ]);
  });

  it('preserves 0x4684CC and 0x4688EB quantity controller writes',()=>{
    const record=Uint8Array.of(5,0,0,0,1,0,0,0);
    const state={
      dialogWindow:'dialog',listWindow:'list',
      inventoryState:'inventory',ownerView:'owner'
    };
    const calls:unknown[][]=[];
    let inventoryReads=0;
    const host={
      itemRecordBytes:()=>record,
      sendMessage:(
        _window:unknown,message:number,wParam:number,lParam:number
      )=>{
        calls.push(['send',message,wParam,lParam]);return 0;
      },
      setDlgItemInt:(
        window:unknown,control:number,value:number,signed:boolean
      )=>calls.push(['dialog-int',window,control,value,signed]),
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='40e070')return 2;
        if(address==='40e1d0'){
          return [10,5,8][inventoryReads++]??8;
        }
        if(address==='40c6ea')return 2;
        if(address==='472f30')return 0x7700;
        if(address==='4065f0')return 3;
        if(address==='40d6e0')return 100;
        if(address==='40d28f')return 1;
        if(address==='41a170')return 0x8800;
        if(address==='46d9a4')return 1;
        if(address==='41c3c0')return 0;
        return 0;
      }
    };
    expect(nativeAdjustItemQuantity4684cc(state,0x44,host)).toBe(1);
    expect(calls).toContainEqual([
      'dialog-int','dialog',0x475,8,false
    ]);
    expect(calls).toContainEqual(['464060',state,0x44]);

    calls.length=0;inventoryReads=0;
    const promptHost={
      ...host,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='40e070')return 2;
        if(address==='40e1d0'){
          return [20,26][inventoryReads++]??26;
        }
        if(address==='40db3e')return 10;
        if(address==='46dd57')return 3;
        if(address==='41c3c0')return 0;
        return 0;
      }
    };
    expect(nativePromptItemQuantity4688eb(state,0x44,promptHost)).toBe(1);
    expect(calls).toContainEqual(['40dafb','inventory',5,13]);
    expect(calls).toContainEqual([
      '40dc23','inventory',6
    ]);
    expect(calls).toContainEqual([
      'dialog-int','dialog',0x475,26,false
    ]);
    expect(calls.at(-1)?.[0]).toBe('472ef0');
  });

  it('derives the 0x4688EB maximum from native stock and money reads',()=>{
    const state={
      dialogWindow:'dialog',listWindow:'list',
      inventoryState:'inventory',ownerView:'owner'
    };
    const calls:unknown[][]=[];
    const quote=nativeItemPurchaseQuote4688eb(
      state,0,{
        itemRecordBytes:()=>Uint8Array.of(87),
        sendMessage:()=>0,
        setDlgItemInt:()=>{},
        call:(address:string,...args:unknown[])=>{
          calls.push([address,...args]);
          if(address==='40e070')return 100;
          if(address==='40e1d0')return 500;
          if(address==='40db3e')return 2;
          return 0;
        }
      }
    );
    expect(quote).toEqual({
      itemId:87,unitAmount:100,currentMoney:500,held:2,available:5
    });
    expect(calls).toEqual([
      ['40e070',0x004a1140+87*0x19],
      ['40e1d0','inventory'],
      ['40db3e','inventory',87]
    ]);
  });

  it('binds the 0x46823A two rich-edit tab panes',()=>{
    const calls:unknown[][]=[];
    nativeBindRichEditTabs46823a({
      firstWindow:'first',secondWindow:'second',tabController:'tabs'
    },{
      rebindParent:(first:unknown,second:unknown)=>{
        calls.push(['rebind',first,second]);
      },
      dialogItem:(_window:unknown,id:number)=>{
        calls.push(['item',id]);return `control-${id}`;
      },
      bindWindow:(controller:unknown,window:unknown)=>{
        calls.push(['bind',controller,window]);
      },
      sendMessage:(
        window:unknown,message:number,wParam:number,lParam:number
      )=>{
        calls.push(['send',window,message,wParam,lParam]);return 0;
      },
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);return 0;
      }
    });
    expect(calls).toEqual([
      ['rebind','first','second'],
      ['item',0x405],['bind','tabs','control-1029'],
      ['item',0x5b1],['item',0x3eb],
      ['472281','control-1029',0x00486ca0,{
        first:'control-1457',second:'control-1003'
      }],
      ['send','control-1029',0x130c,0,0]
    ]);
  });
});
