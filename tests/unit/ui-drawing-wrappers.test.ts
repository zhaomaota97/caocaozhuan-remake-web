import {describe,expect,it} from 'vitest';
import {
  nativeDrawSystemBackground,nativeDrawSystemFrame,
  nativeDrawSystemFrameExtra,nativeDrawSystemPanel,
  nativeDrawControlBackground,nativeDrawControlText,
  nativeDrawSystemControlBackground,
  nativeDrawTextWithShadow,nativeDrawTransparentControlBackground,
  nativeDrawOffsetTextRect41ecf8,
  nativeRenderTextBitmap41e9b4,
  nativePaintSystemControl,nativeRenderControlText,
  nativePaintOwnerDrawTabItem,
  nativeDrawButtonIcon,
  nativeInitializeProgressText,
  nativeResolveButtonPaint,
  nativeRefreshTemporarySurface,nativeDrawPositionedChildFrame
} from '../../src/native/functions/uiDrawingWrappers';

describe('native UI drawing wrappers',()=>{
  it('initializes the 0x4613F3 progress-text fields',()=>{
    const record={bytes:new Uint8Array(0x20).fill(0xaa)};
    expect(nativeInitializeProgressText(
      record,17,100,0x25,0x8024
    )).toBe(record);
    const data=new DataView(record.bytes.buffer);
    expect([
      data.getUint32(0,true),data.getUint32(4,true),
      data.getUint32(8,true),data.getUint32(0x0c,true),
      data.getUint32(0x10,true),data.getUint32(0x14,true),
      data.getUint32(0x18,true),data.getUint32(0x1c,true)
    ]).toEqual([
      17,100,0x25,0x8024,0x80,0x2ff00ff,0,0x2ffff00
    ]);
  });

  it('preserves system color lookup and wrapper argument order',()=>{
    const calls:string[]=[];
    const host={
      systemColor:(index:number)=>{
        calls.push(`color:${index}`);
        return 0x100+index;
      },
      drawBackground:(
        dc:unknown,window:unknown,color:number,mode:number,rect:unknown
      )=>calls.push(`background:${String(dc)}:${String(window)}:${color}:${mode}:${String(rect)}`),
      drawFrame:(
        dc:unknown,window:unknown,background:number,
        foreground:number,mode:number,rect:unknown
      )=>calls.push(`frame:${String(dc)}:${String(window)}:${background}:${foreground}:${mode}:${String(rect)}`),
      drawFrameExtra:(
        dc:unknown,window:unknown,background:number,
        foreground:number,mode:number,extra:unknown,rect:unknown
      )=>calls.push(`extra:${String(dc)}:${String(window)}:${background}:${foreground}:${mode}:${String(extra)}:${String(rect)}`),
      drawPanel:(
        context:unknown,color:number,mode:number,rect:unknown
      )=>calls.push(`panel:${String(context)}:${color}:${mode}:${String(rect)}`)
    };
    nativeDrawSystemBackground('dc','window',3,'rect',host);
    nativeDrawSystemFrame('dc','window',4,'rect',host);
    nativeDrawSystemFrameExtra('dc','window',5,'extra','rect',host);
    nativeDrawSystemPanel('context',6,'rect',host);
    expect(calls).toEqual([
      'color:15','background:dc:window:271:3:rect',
      'color:8','color:15','frame:dc:window:271:264:4:rect',
      'color:8','color:15',
      'extra:dc:window:271:264:5:extra:rect',
      'color:15','panel:context:271:6:rect'
    ]);
  });

  it('preserves 0x4705FA child-to-parent frame placement',()=>{
    const record={bytes:new Uint8Array(0x20)};
    const view=new DataView(record.bytes.buffer);
    view.setUint32(4,0x1234,true);
    view.setInt32(0x18,3,true);
    view.setInt32(0x1c,4,true);
    const calls:string[]=[];
    nativeDrawPositionedChildFrame(record,'dc','child',{
      clientToScreen:(window,x,y)=>{
        calls.push(`client:${String(window)}:${x}:${y}`);return{x:100,y:200};
      },
      screenToClient:(window,x,y)=>{
        calls.push(`screen:${String(window)}:${x}:${y}`);return{x:10,y:20};
      },
      systemColor:index=>index,
      drawBackground:()=>{},
      drawFrame:(dc,window,background,foreground,mode,rect)=>{
        calls.push(
          `frame:${String(dc)}:${String(window)}:${background}:${foreground}:`
          +`${mode}:${(rect as any).left}:${(rect as any).top}`
        );
      },
      drawFrameExtra:()=>{},
      drawPanel:()=>{}
    });
    expect(calls).toEqual([
      'client:child:0:0','screen:4660:100:200',
      'frame:dc:child:15:8:1:13:24'
    ]);
  });

  it('preserves temporary surface 21 parent and mode restoration',()=>{
    const calls:string[]=[];
    nativeRefreshTemporarySurface(
      {surface:'surface',mainWindow:'main'},'dialog',{
        setParent:(window,parent)=>
          calls.push(`parent:${String(window)}:${String(parent)}`),
        selectSurface:index=>calls.push(`surface:${index}`),
        setMode:mode=>calls.push(`mode:${mode}`),
        drawPanel:(x,y)=>calls.push(`draw:${x}:${y}`)
      }
    );
    expect(calls).toEqual([
      'parent:surface:dialog','surface:21','mode:7','draw:0:0',
      'parent:surface:main','surface:0'
    ]);
  });

  it('preserves 0x4710C8 class setup and button-face branch',()=>{
    const state={class8Initialized:false,class1Initialized:false};
    const calls:string[]=[];
    let class1Result=1;
    const host={
      beginControlDrawing:()=>calls.push('begin'),
      rootWindow:(window:unknown)=>{calls.push(`root:${String(window)}`);return 'root';},
      clientPointInRoot:()=>{calls.push('point');return {x:3,y:4};},
      clientRect:()=>({left:0,top:0,right:10,bottom:10}),
      systemColor:(index:number)=>index,
      initializeClass8:()=>calls.push('class8'),
      initializeClass1:()=>calls.push('class1'),
      drawClass8:()=>{calls.push('draw8');return 1;},
      drawClass1:()=>{calls.push('draw1');return class1Result;},
      fillRect:()=>calls.push('fill')
    };
    expect(nativeDrawControlBackground(
      state,'dc','window',15,undefined,7,undefined,host
    )).toBe(1);
    expect(calls).toEqual([
      'begin','root:window','point','class8','class1','draw8'
    ]);
    calls.length=0;
    class1Result=0;
    expect(nativeDrawControlBackground(
      state,'dc','window',9,undefined,7,{x:1,y:2},host
    )).toBe(1);
    expect(calls).toEqual([
      'begin','root:window','draw1','fill'
    ]);
  });

  it('routes 0x47109E through color 15 and the native class-8 branch',()=>{
    const state={class8Initialized:false,class1Initialized:false};
    const calls:string[]=[];
    nativeDrawSystemControlBackground(
      state,'dc','window',undefined,1,undefined,{
        beginControlDrawing:dc=>calls.push(`begin:${String(dc)}`),
        rootWindow:window=>{calls.push(`root:${String(window)}`);return 'root';},
        clientPointInRoot:()=>{calls.push('point');return{x:2,y:3};},
        clientRect:()=>({left:1,top:2,right:3,bottom:4}),
        systemColor:index=>{calls.push(`color:${index}`);return index;},
        initializeClass8:()=>calls.push('class8'),
        initializeClass1:()=>calls.push('class1'),
        drawClass8:(_dc,color,_target,_point,flags)=>{
          calls.push(`draw8:${color}:${flags}`);
          return 1;
        },
        drawClass1:()=>{throw new Error('class1 must not draw');},
        fillRect:()=>{throw new Error('fill must not run');}
      }
    );
    expect(calls).toEqual([
      'color:15','begin:dc','root:window','point','class8','class1',
      'color:15','draw8:15:1'
    ]);
  });

  it('forces gray text and shadow for disabled 0x4714E4 controls',()=>{
    const calls:string[]=[];
    nativeDrawControlText('dc','window',4,0,undefined,9,0,{
      clientRect:()=>({left:1,top:2,right:3,bottom:4}),
      windowTextBytes:()=>({text:'abc',bytes:Uint8Array.from([97,98,99])}),
      isEnabled:()=>false,
      systemColor:index=>{calls.push(`color:${index}`);return 16;},
      drawText:(_dc,text,length,flags,color,rect,parameters,shadow)=>
        calls.push(`${text}:${length}:${flags}:${color}:${rect.left}:${parameters}:${shadow}`)
    });
    expect(calls).toEqual(['color:16','abc:3:4:16:1:9:1']);
  });

  it('resets the clip region after successful 0x4712B1 drawing',()=>{
    const calls:string[]=[];
    const host={
      beginControlDrawing:()=>calls.push('begin'),
      rootWindow:()=> 'root',
      clientPointInRoot:()=>({x:1,y:2}),
      clientRect:()=>({left:0,top:0,right:10,bottom:10}),
      systemColor:()=>15,
      initializeClass8:()=>calls.push('class8'),
      initializeClass1:()=>calls.push('class1'),
      drawClass8:()=>{calls.push('draw8');return 1;},
      drawClass1:()=>{calls.push('draw1');return 1;},
      fillRect:()=>calls.push('fill'),
      resetClip:()=>calls.push('reset')
    };
    nativeDrawTransparentControlBackground(
      {class8Initialized:false,class1Initialized:false},
      'dc','window',15,7,undefined,host
    );
    expect(calls).toEqual(['begin','class8','class1','draw8','reset']);
  });

  it('dispatches Button and Static controls through 0x4715BA',()=>{
    const makeHost=(className:string,style:number,enabled:boolean,text:string)=>{
      const calls:string[]=[];
      const host={
        className:()=>className,
        windowStyle:()=>style,
        sendMessage:()=>0,
        legacyTextShadowEnabled:()=>true,
        drawButton:()=>calls.push('button'),
        drawStaticIcon:()=>calls.push('icon'),
        beginControlDrawing:()=>calls.push('begin'),
        rootWindow:()=> 'root',
        clientPointInRoot:()=>({x:0,y:0}),
        clientRect:()=>({left:0,top:0,right:10,bottom:10}),
        systemColor:(index:number)=>{
          calls.push(`system:${index}`);
          return index===0x0f?15:16;
        },
        initializeClass8:()=>calls.push('class8'),
        initializeClass1:()=>calls.push('class1'),
        drawClass8:()=>{calls.push('draw8');return 1;},
        drawClass1:()=>{calls.push('draw1');return 1;},
        fillRect:()=>calls.push('fill'),
        resetClip:()=>calls.push('reset'),
        windowTextBytes:()=>({
          text,bytes:Uint8Array.from(text,character=>character.charCodeAt(0))
        }),
        isEnabled:()=>enabled,
        drawText:(
          _dc:unknown,value:string,_length:number,flags:number,color:number,
          _rect:unknown,_parameters:unknown,shadow:number
        )=>
          calls.push(`text:${value}:${flags}:${color}:${shadow}`)
      };
      return {calls,host};
    };
    const button=makeHost('Button',0,true,'');
    nativePaintSystemControl(
      {class8Initialized:false,class1Initialized:false},
      'dc','window',15,1,4,undefined,undefined,button.host
    );
    expect(button.calls).toEqual(['button']);

    const icon=makeHost('Static',4,true,'');
    nativePaintSystemControl(
      {class8Initialized:false,class1Initialized:false},
      'dc','window',15,1,4,undefined,undefined,icon.host
    );
    expect(icon.calls).toEqual([
      'begin','class8','class1','system:15','draw8','reset'
    ]);

    const text=makeHost('Static',0,false,'abc');
    nativePaintSystemControl(
      {class8Initialized:false,class1Initialized:false},
      'dc','window',15,1,4,undefined,undefined,text.host
    );
    expect(text.calls).toEqual([
      'begin','class8','class1','system:15','draw8','system:15',
      'system:16','text:abc:16:16:1','reset'
    ]);
  });

  it('creates the native nine-point font and restores text state',()=>{
    const calls:string[]=[];
    const width=nativeRenderControlText(
      'dc','abc',3,4,5,{left:0,top:0,right:10,bottom:10},'params',1,{
        deviceCapsVerticalResolution:()=>96,
        createControlFont:height=>{
          calls.push(`font:${height}`);
          return 'font';
        },
        selectFont:font=>{
          calls.push(`select:${String(font)}`);
          return 'old';
        },
        systemColor:index=>{
          calls.push(`color:${index}`);
          return 20;
        },
        setBackgroundMode:mode=>calls.push(`background:${mode}`),
        textColor:()=>{calls.push('old-color');return 7;},
        setTextColor:color=>calls.push(`text-color:${color}`),
        drawCoreText:(_dc,text,length,rect,flags,parameters)=>
          calls.push(`draw:${text}:${length}:${rect.left}:${flags}:${String(parameters)}`),
        textExtent:()=>{
          calls.push('extent');
          return {width:17,height:12};
        },
        restoreFont:font=>calls.push(`restore:${String(font)}`),
        deleteFont:font=>calls.push(`delete:${String(font)}`)
      }
    );
    expect(width).toBe(17);
    expect(calls).toEqual([
      'font:12','select:font','color:20',
      'background:1','old-color','text-color:20',
      'draw:abc:3:1:4:params',
      'text-color:5','draw:abc:3:0:4:params','text-color:7',
      'extent','restore:old','delete:font'
    ]);
  });

  it('preserves 0x472000 ODT_TAB item geometry and selected flags',()=>{
    const calls:string[]=[];
    const result=nativePaintOwnerDrawTabItem(
      {class8Initialized:false,class1Initialized:false},{
        kind:0x65,itemIndex:5,imageIndex:2,window:'window',
        drawContext:'dc',background:15,
        rect:{left:0,top:0,right:100,bottom:30}
      },4,undefined,{
        beginControlDrawing:()=>calls.push('begin'),
        rootWindow:()=> 'root',
        clientPointInRoot:()=>({x:0,y:0}),
        clientRect:()=>({left:0,top:0,right:100,bottom:30}),
        systemColor:index=>{calls.push(`color:${index}`);return index;},
        initializeClass8:()=>calls.push('class8'),
        initializeClass1:()=>calls.push('class1'),
        drawClass8:()=>{calls.push('draw8');return 1;},
        drawClass1:()=>{calls.push('draw1');return 1;},
        fillRect:()=>calls.push('fill'),
        itemText:()=> 'abc',
        textExtent:()=>({width:20,height:10}),
        itemRect:()=>({left:0,top:0,right:100,bottom:20}),
        drawItemIcon:(_dc,_window,index,x,y,width,height,enabled)=>
          calls.push(`icon:${index}:${x}:${y}:${width}:${height}:${enabled}`),
        isEnabled:()=>true,
        legacyTextShadowEnabled:()=>true,
        renderText:(_dc,text,length,flags,color,rect,shadow)=>
          calls.push(
            `text:${text}:${length}:${flags}:${color}:`
            +`${rect.left}:${rect.top}:${rect.right}:${rect.bottom}:${shadow}`
          )
      }
    );
    expect(result).toBe(1);
    expect(calls).toEqual([
      'begin','class8','class1','color:15','draw8',
      'icon:2:29:1:42:18:true',
      'color:8','text:abc:-1:38:8:29:1:71:19:1'
    ]);

    calls.length=0;
    nativePaintOwnerDrawTabItem(
      {class8Initialized:true,class1Initialized:true},{
        kind:0x65,itemIndex:2,imageIndex:-1,window:'window',
        drawContext:'dc',background:15,
        rect:{left:0,top:0,right:100,bottom:30}
      },4,undefined,{
        beginControlDrawing:()=>{},
        rootWindow:()=> 'root',
        clientPointInRoot:()=>({x:0,y:0}),
        clientRect:()=>({left:0,top:0,right:100,bottom:30}),
        systemColor:index=>index,
        initializeClass8:()=>{},
        initializeClass1:()=>{},
        drawClass8:()=>1,
        drawClass1:()=>1,
        fillRect:()=>{},
        itemText:()=> 'abc',
        textExtent:()=>({width:20,height:10}),
        itemRect:()=>({left:0,top:0,right:100,bottom:20}),
        drawItemIcon:()=>calls.push('unexpected-icon'),
        isEnabled:()=>true,
        legacyTextShadowEnabled:()=>false,
        renderText:(_dc,_text,_length,flags)=>calls.push(`flags:${flags}`)
      }
    );
    expect(calls).toEqual(['flags:37']);
  });

  it('draws shadow and foreground through native 0x47130C order',()=>{
    const calls:string[]=[];
    nativeDrawTextWithShadow(
      'dc','x',1,{left:2,top:3,right:8,bottom:9},4,5,6,'params',{
        setBackgroundMode:mode=>calls.push(`background:${mode}`),
        textColor:()=>{calls.push('old');return 7;},
        setTextColor:color=>calls.push(`color:${color}`),
        drawText:(_dc,_text,_length,rect,_flags,_parameters)=>
          calls.push(`draw:${rect.left}:${rect.top}:${rect.right}:${rect.bottom}`)
      }
    );
    expect(calls).toEqual([
      'background:1','old','color:6','draw:3:4:9:10',
      'color:5','draw:2:3:8:9','color:7'
    ]);
  });

  it('places both 0x472403 button icons with native disabled dimensions',()=>{
    const calls:string[]=[];
    nativeDrawButtonIcon(
      'dc',{left:10,top:20,right:90,bottom:46},false,3,{
        iconSize:()=>({width:16,height:16}),
        drawIcon:()=>{throw new Error('disabled icon must use DrawState');},
        drawDisabledIcon:(_dc,x,y,width,height)=>
          calls.push(`${x}:${y}:${width}:${height}`)
      }
    );
    expect(calls).toEqual(['16:25:16:16','68:25:16:16']);
    calls.length=0;
    nativeDrawButtonIcon(
      'dc',{left:10,top:20,right:90,bottom:46},true,3,{
        iconSize:()=>({width:16,height:16}),
        drawIcon:(_dc,x,y,enabled)=>calls.push(`${x}:${y}:${enabled}`),
        drawDisabledIcon:()=>{throw new Error('enabled icon must draw normally');}
      }
    );
    expect(calls).toEqual(['16:25:true','68:25:true']);
  });

  it('resolves 0x4719B4 button content and text flags',()=>{
    expect(nativeResolveButtonPaint(
      0x50010000,0,true,{left:0,top:0,right:83,bottom:21}
    )).toEqual({
      pressed:false,
      contentRect:{left:2,top:2,right:81,bottom:19},
      textFlags:0x25
    });
    expect(nativeResolveButtonPaint(
      0x50010000,4,true,{left:0,top:0,right:83,bottom:21}
    )).toEqual({
      pressed:true,
      contentRect:{left:3,top:3,right:82,bottom:20},
      textFlags:0x25
    });
  });

  it('offsets all 0x41ECF8 rectangle coordinates before drawing',()=>{
    const calls:unknown[][]=[];
    const rect={left:1,top:2,right:81,bottom:42};
    nativeDrawOffsetTextRect41ecf8(
      rect,3,32,0x1234,'text',4,{
        call:(address:string,...args:unknown[])=>{
          calls.push([address,...args]);
          return 0;
        }
      }
    );
    expect(rect).toEqual({left:4,top:5,right:84,bottom:45});
    expect(calls).toEqual([
      ['47d239',4,0x34,0],
      ['41e9b4',rect,16,32,'text',4,0,0]
    ]);
  });

  it('renders and vertically flips the 0x41E9B4 text bitmap',()=>{
    const calls:unknown[][]=[];
    const info={handle:'info',bytes:new Uint8Array(0x30)};
    const bits=new Uint8Array(40);
    for(let row=0;row<10;row++)bits.fill(row,row*4,row*4+4);
    nativeRenderTextBitmap41e9b4(
      {left:0,top:10,right:100,bottom:50},8,16,
      'AB',0,1,0,{
        mainWindow:'main',
        strlen:()=>2,
        getDC:()=> 'screen',
        createCompatibleDC:()=> 'memory',
        createFont:(height,width)=>`font:${height}:${width}`,
        selectObject:(_dc,object)=>{
          calls.push(['select',object]);
          return 'previous';
        },
        measureText:()=>({width:20,height:10}),
        allocate:()=>info,
        free:handle=>calls.push(['free',handle]),
        createDibSection:()=>({bitmap:'bitmap',bits}),
        setBackgroundColor:()=>calls.push(['background']),
        setTextColor:()=>calls.push(['text-color']),
        textOut:()=>{
          calls.push(['text-out']);
          for(let row=0;row<10;row++)bits.fill(row,row*4,row*4+4);
        },
        deleteObject:object=>calls.push(['delete',object]),
        deleteDC:()=>calls.push(['delete-dc']),
        releaseDC:()=>calls.push(['release-dc']),
        showError:()=>calls.push(['error']),
        call:(address:string,...args:unknown[])=>{
          calls.push([address,...args]);
          return 0;
        }
      }
    );
    const data=new DataView(info.bytes.buffer);
    expect([
      data.getUint32(0,true),data.getUint32(4,true),
      data.getUint32(8,true),data.getUint16(0x0c,true),
      data.getUint16(0x0e,true),data.getUint32(0x14,true)
    ]).toEqual([0x28,32,10,1,1,40]);
    expect(bits[0]).toBe(9);
    expect(bits[36]).toBe(0);
    expect(calls[0]).toEqual(['select','font:-16:8']);
    expect(calls.find(([name])=>name==='47e382')).toEqual([
      '47e382',40,25,32,10,bits
    ]);
    expect(calls.slice(-6)).toEqual([
      ['free','info'],['select','previous'],['delete','font:-16:8'],
      ['delete-dc'],['delete','bitmap'],['release-dc']
    ]);
  });
});
