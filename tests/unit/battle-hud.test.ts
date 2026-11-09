import {describe,expect,it} from 'vitest';
import battleHeaderPatterns from '../../data/mappings/native-battle-header-patterns.json';
import {
  NATIVE_BATTLE_HUD_CHILD_WINDOW_COUNT,NATIVE_BATTLE_HUD_CLASS_REGISTRARS,
  NATIVE_BATTLE_HUD_COMPACT_SURFACE_LAYOUT,
  NATIVE_BATTLE_HUD_FULL_SURFACE_LAYOUT,
  NATIVE_BATTLE_HUD_CONTROLS,
  NATIVE_BATTLE_HUD_LAYOUT,NATIVE_BATTLE_HUD_REGISTRATIONS,
  NATIVE_BATTLE_HUD_SURFACE_LAYOUT,NATIVE_BATTLE_SIMPLE_PROGRESS_PATTERNS,
  NATIVE_BATTLE_TURN_FORMAT,
  nativeBattleMaximumWindowRect,nativeBattleNormalWindowRect,
  nativeConvergeBattleWindowSize,
  nativeBattleWindowMinMaxInfo,nativeSetBattleWindowSourceSize,
  nativeCreateBattleHud,nativeFormatBattleTurnLabel,
  nativeResetBattleWindow,nativeRestoreBattleViewExtent,
  nativeMinimizeBattleWindow,nativeRestoreBattleWindow,
  nativeSetBattleViewGeometry,
  nativeRefreshBattleHud,nativeRenderBattleMapName,
  nativeRenderBattleTurnName,type NativeBattleHeaderPaintHost,
  type NativeResetBattleWindowHost,
  type NativeBattleWindowMinimizeHost,type NativeBattleWindowRestoreHost,
  type NativeBattleWindowMetricsHost,type NativeBattleWindowView,
  type NativeMinMaxInfoState
} from '../../src/native/functions/battleHud';

describe('native battle HUD',()=>{
  const windowMetricsHost:NativeBattleWindowMetricsHost={
    systemMetric:index=>index===1?1200:index===4?30:index===0x37?6:0,
    workArea:()=>({left:10,top:20,right:1290,bottom:1050}),
    adjustWindowRect:(rect)=>(
      {
        left:rect.left-4,top:rect.top-30,
        right:rect.right+4,bottom:rect.bottom+30
      }
    )
  };
  const windowView=(mode=1):NativeBattleWindowView=>{
    const bytes=new Uint8Array(0x44);
    const view=new DataView(bytes.buffer);
    view.setUint32(0x00,mode,true);
    view.setUint32(0x14,640,true);
    view.setUint32(0x18,440,true);
    view.setUint32(0x2c,1536,true);
    view.setUint32(0x30,912,true);
    view.setUint32(0x34,960,true);
    view.setUint32(0x38,960,true);
    return{bytes};
  };

  it('derives exact normal and maximum window rectangles',()=>{
    const view=windowView();
    expect(nativeBattleNormalWindowRect(view,windowMetricsHost)).toEqual({
      left:162,top:20,right:1130,bottom:980
    });
    expect(nativeBattleMaximumWindowRect(view,windowMetricsHost)).toEqual({
      left:-4,top:-30,right:628,bottom:450
    });
  });

  it('preserves 0x47EC82 client convergence and centering',()=>{
    const calls:string[]=[];
    let clientReads=0;
    const state={
      surfaceIndex:0,disabled:false,
      desiredClientWidth:300,desiredClientHeight:200,flags:1,
      windows:['main'],maximumClientWidth:[2000],maximumClientHeight:[2000]
    };
    nativeConvergeBattleWindowSize(state,{
      workArea:()=>({left:0,top:0,right:1000,bottom:800}),
      systemMetric:()=>0,
      setWindowPosition:(_window,x,y,width,height,flags)=>
        calls.push(`size:${width}:${height}:${flags}`),
      clientRect:()=>{
        clientReads++;
        return clientReads===1
          ?{left:0,top:0,right:280,bottom:180}
          :{left:0,top:0,right:300,bottom:200};
      },
      windowRect:()=>({left:2,top:3,right:318,bottom:242}),
      moveWindow:(_window,x,y,width,height,repaint)=>
        calls.push(`move:${x}:${y}:${width}:${height}:${repaint}`)
    });
    expect(calls).toEqual([
      'size:300:200:6','size:320:220:6',
      'move:342:280:316:239:true'
    ]);
  });

  it('writes the native MINMAXINFO fields in both view modes',()=>{
    const output:NativeMinMaxInfoState={
      maxSizeWidth:0,maxSizeHeight:0,maxTrackWidth:0,maxTrackHeight:0,
      minTrackWidth:0,minTrackHeight:0
    };
    const host={...windowMetricsHost,windowStyle:()=>0x23f0000};
    nativeBattleWindowMinMaxInfo(windowView(1),'window',output,host);
    expect(output).toEqual({
      maxSizeWidth:968,maxSizeHeight:961,
      maxPositionX:162,maxPositionY:20,
      maxTrackWidth:632,maxTrackHeight:481,
      minTrackWidth:968,minTrackHeight:961
    });
    nativeBattleWindowMinMaxInfo(windowView(0),'window',output,host);
    expect(output).toMatchObject({
      maxSizeWidth:648,maxSizeHeight:500,
      maxTrackWidth:648,maxTrackHeight:500,
      minTrackWidth:648,minTrackHeight:500,
      maxPositionX:162,maxPositionY:20
    });
  });

  it('writes the source size fields used by the sizing path',()=>{
    const view=windowView();
    nativeSetBattleWindowSourceSize(view,1344,960);
    const data=new DataView(view.bytes.buffer,view.bytes.byteOffset);
    expect([data.getUint32(0x2c,true),data.getUint32(0x30,true)])
      .toEqual([1344,960]);
  });

  it('restores the 0x47BD6E view extents in native order',()=>{
    const view=windowView();
    const data=new DataView(view.bytes.buffer,view.bytes.byteOffset);
    data.setUint32(0x1c,0xaaaaaaaa,true);
    data.setUint32(0x20,0xbbbbbbbb,true);
    nativeRestoreBattleViewExtent(view);
    expect([data.getUint32(0x1c,true),data.getUint32(0x20,true)])
      .toEqual([640,440]);
  });

  it('applies the 0x47B410 48-pixel viewport geometry fields',()=>{
    const view=windowView();
    nativeSetBattleViewGeometry(view,100,600);
    const data=new DataView(view.bytes.buffer,view.bytes.byteOffset);
    expect([
      data.getUint32(0,true),data.getUint32(0xc,true),
      data.getUint32(0x10,true),data.getUint32(0x14,true),
      data.getUint32(0x18,true),data.getUint32(0x24,true),
      data.getUint32(0x28,true),data.getUint32(0x2c,true),
      data.getUint32(0x30,true),data.getUint32(0x34,true),
      data.getUint32(0x38,true)
    ]).toEqual([0,0,0,640,440,96,568,96,568,96,568]);
  });

  it('preserves the 0x47B4F7 window reset transaction',()=>{
    const bytes=new Uint8Array(0x40);
    const data=new DataView(bytes.buffer);
    data.setUint32(0x24,800,true);
    data.setUint32(0x28,600,true);
    data.setUint32(0x2c,1536,true);
    data.setUint32(0x30,912,true);
    const calls:string[]=[];
    const host:NativeResetBattleWindowHost={
      screenWidth:1536,screenHeight:960,
      isIconic:()=>true,isZoomed:()=>true,
      showWindow:command=>calls.push(`show:${command}`),
      restoreWindow:()=>calls.push('restore'),
      windowStyle:()=>0x100000,
      setWindowStyle:style=>calls.push(`style:${style.toString(16)}`),
      adjustWindowRect:rect=>{
        calls.push(`adjust:${rect.right}:${rect.bottom}`);
        return {
          left:rect.left-7,top:rect.top-7,
          right:rect.right+7,bottom:rect.bottom+7
        };
      },
      nativeConvergeBattleWindowSize47ec82:(width,height)=>
        calls.push(`main:${width}:${height}`),
      nativeSetSurfaceClip47d281:(width,height)=>
        calls.push(`renderer:${width}:${height}`),
      resizeToolbar:(width,height)=>calls.push(`toolbar:${width}:${height}`),
      setWindowTitle:title=>calls.push(`title:${title}`),
      updateWindow:()=>calls.push('update')
    };
    nativeResetBattleWindow({bytes},host);
    expect(calls).toEqual([
      'show:9','restore','style:20000',
      'adjust:1535:871','main:1550:886',
      'renderer:1536:920','toolbar:1550:886',
      'title:\u4e09\u56fd\u5fd7\u66f9\u64cd\u4f20','update'
    ]);
    expect([
      data.getUint32(0x00,true),data.getUint32(0x04,true),
      data.getUint32(0x08,true),data.getUint32(0x14,true),
      data.getUint32(0x18,true),data.getUint32(0x24,true),
      data.getUint32(0x28,true),data.getUint32(0x34,true),
      data.getUint32(0x38,true)
    ]).toEqual([0,0,0,1536,920,1536,912,1536,960]);
  });

  it('preserves 0x47BD26/0x47BD9D view and media transitions',()=>{
    const bytes=new Uint8Array(0x40);
    const data=new DataView(bytes.buffer);
    data.setUint32(0x14,800,true);
    data.setUint32(0x18,600,true);
    data.setUint32(0x1c,0x44,true);
    data.setUint32(0x20,0x66,true);
    const calls:string[]=[];
    const host:NativeBattleWindowMinimizeHost&NativeBattleWindowRestoreHost={
      minimize:()=>calls.push('minimize'),
      restore:()=>calls.push('restore'),
      maximize:()=>calls.push('maximize'),
      nativeCloseMciDeviceWrapper41f8ba:()=>calls.push('mci-close'),
      nativePauseCdAudio4744fb:()=>calls.push('cd-pause'),
      nativeSilenceBusySound47471e:()=>calls.push('silence'),
      nativeReplayPendingSound47473c:()=>calls.push('replay'),
      nativeResumeCdAudio474516:()=>calls.push('cd-resume'),
      nativePlayMciParentWindow41f8c9:()=>calls.push('mci-play')
    };
    nativeMinimizeBattleWindow({bytes},host);
    expect(calls).toEqual(['mci-close','cd-pause','silence','minimize']);
    expect([data.getUint32(0x1c,true),data.getUint32(0x20,true)])
      .toEqual([800,600]);
    data.setUint32(0x14,1,true);
    data.setUint32(0x18,2,true);
    nativeRestoreBattleWindow({bytes},host);
    expect(calls.slice(4)).toEqual([
      'replay','cd-resume','mci-play','restore'
    ]);
    expect([data.getUint32(0x14,true),data.getUint32(0x18,true)])
      .toEqual([800,600]);
  });

  it('preserves the 0x47257E redraw order',()=>{
    const calls:string[]=[];
    nativeRefreshBattleHud({
      target:'main',mainWindow:'main',mapName:'map-name',
      turnName:'turn-name',smallMap:'small-map',
      dependencies:{
        invalidate:(window)=>calls.push(`invalidate:${window}`),
        update:(window)=>calls.push(`update:${window}`)
      }
    });
    expect(calls).toEqual([
      'invalidate:main','update:main',
      'invalidate:map-name','update:map-name',
      'invalidate:turn-name','update:turn-name',
      'invalidate:small-map','update:small-map'
    ]);
  });

  it('only refreshes the target when it is not the main window',()=>{
    const calls:string[]=[];
    nativeRefreshBattleHud({
      target:'turn-name',mainWindow:'main',mapName:'map-name',
      turnName:'turn-name',smallMap:'small-map',
      dependencies:{
        invalidate:(window)=>calls.push(`invalidate:${window}`),
        update:(window)=>calls.push(`update:${window}`)
      }
    });
    expect(calls).toEqual(['invalidate:turn-name','update:turn-name']);
  });

  it('retains the recovered HUD geometry and child-window count',()=>{
    expect(NATIVE_BATTLE_HUD_CHILD_WINDOW_COUNT).toBe(21);
    expect(NATIVE_BATTLE_HUD_CONTROLS).toHaveLength(21);
    expect(NATIVE_BATTLE_HUD_CONTROLS.map(control=>control.windowClass)).toEqual([
      'SoldierFace','SoldierChar','SmallMap','Weather','Effect','Influence',
      'ButaiSlct','GoButaiSlct','NamePut','Practice','MgcEffect',
      'MgcInfluence','PracMesBox','TokugiEff','TokugiInf','SoldierFace',
      'Effect','HexMapName','HexTurnName','HexTurnName','HexTurnName'
    ]);
    expect(NATIVE_BATTLE_HUD_LAYOUT.mapName).toEqual(
      {index:17,windowClass:'HexMapName',x:32,y:34,width:160,height:17}
    );
    expect(NATIVE_BATTLE_HUD_LAYOUT.headerTurnName).toEqual(
      {index:18,windowClass:'HexTurnName',x:240,y:34,width:176,height:17}
    );
    expect(NATIVE_BATTLE_HUD_LAYOUT.noticeTurnName).toEqual(
      {index:19,windowClass:'HexTurnName',x:0,y:0,width:436,height:100}
    );
    expect(NATIVE_BATTLE_HUD_LAYOUT.weather).toEqual(
      {index:3,windowClass:'Weather',x:0,y:0,width:216,height:50}
    );
    expect(NATIVE_BATTLE_HUD_LAYOUT.smallMap).toEqual(
      {index:2,windowClass:'SmallMap',x:0,y:0,width:288,height:240}
    );
  });

  it('uses the runtime parented surfaces and native turn formatting',()=>{
    expect(NATIVE_BATTLE_HUD_FULL_SURFACE_LAYOUT).toEqual(
      NATIVE_BATTLE_HUD_SURFACE_LAYOUT
    );
    expect(NATIVE_BATTLE_HUD_COMPACT_SURFACE_LAYOUT).toEqual({
      mapName:{x:32,y:34,width:160,height:17},
      headerTurnName:{x:240,y:34,width:128,height:17},
      weather:{x:406,y:1,width:216,height:50}
    });
    expect(NATIVE_BATTLE_HUD_SURFACE_LAYOUT).toEqual({
      mapName:{x:271,y:5,width:160,height:17},
      headerTurnName:{x:448,y:5,width:176,height:17},
      progress:{x:343,y:28,width:199,height:8},
      weather:{x:406,y:1,width:216,height:50}
    });
    expect(NATIVE_BATTLE_TURN_FORMAT).toBe('回合数  %3d/%2d');
    expect(nativeFormatBattleTurnLabel(0,0)).toBe('回合数    0/ 0');
    expect(nativeFormatBattleTurnLabel(2,20)).toBe('回合数    2/20');
    expect(nativeFormatBattleTurnLabel(123,40)).toBe('回合数  123/40');
  });

  it('preserves the 0x47622D and 0x47631D header draw order',()=>{
    const calls:string[]=[];
    const host:NativeBattleHeaderPaintHost={
      surfaceWidth:160,surfaceHeight:17,
      selectSurface:index=>calls.push(`surface:${index}`),
      beginDrawing:()=>calls.push('begin'),
      setRenderMode:mode=>calls.push(`mode:${mode}`),
      setPattern:(pitch,rows,pattern)=>
        calls.push(`pattern:${pitch}:${rows}:${pattern.length}`),
      fillRectangle:(x,y,width,height,operation)=>
        calls.push(`fill:${x}:${y}:${width}:${height}:${operation}`),
      setInk:(a,b,c)=>calls.push(`ink:${a}:${b}:${c}`),
      measureText:text=>{calls.push(`measure:${text}`);return 8;},
      setTextRed:value=>calls.push(`red:${value}`),
      setTextGreen:value=>calls.push(`green:${value}`),
      setTextBlue:value=>calls.push(`blue:${value}`),
      moveText:(x,y)=>calls.push(`move:${x}:${y}`),
      drawText:text=>calls.push(`text:${text}`),
      mulDiv:(value,numerator,denominator)=>{
        calls.push(`muldiv:${value}:${numerator}:${denominator}`);
        return 13;
      },
      endDrawing:()=>calls.push('end')
    };
    nativeRenderBattleMapName('颍川之战',host);
    expect(calls).toEqual([
      'surface:18','begin','mode:7','pattern:8:18:144',
      'fill:0:0:159:16:2','ink:4:31:0','measure:颍川之战',
      'red:4','move:6:1','green:18','blue:0','text:颍川之战',
      'end','surface:0'
    ]);
    calls.length=0;
    nativeRenderBattleTurnName(2,20,host);
    expect(calls).toEqual([
      'muldiv:2:128:20','surface:19','begin','mode:7',
      'pattern:8:18:144','fill:0:0:127:16:2',
      'pattern:8:18:144','fill:0:0:12:16:2',
      'ink:4:31:0','red:4','move:1:1','green:18','blue:0',
      'text:回合数    2/20','end','surface:0'
    ]);
  });

  it('retains the two MARK.E5 header patterns byte-for-byte',()=>{
    expect(battleHeaderPatterns.source).toBe('MARK.E5');
    expect(battleHeaderPatterns.sourceSha256).toHaveLength(64);
    expect(battleHeaderPatterns.renderMode).toBe(7);
    expect(battleHeaderPatterns.patternRows).toBe(18);
    expect(battleHeaderPatterns.patternWidth).toBe(8);
    expect(battleHeaderPatterns.background.offset).toBe('0x1B4C0');
    expect(battleHeaderPatterns.turnProgress.offset).toBe('0x1B550');
    expect(Buffer.from(battleHeaderPatterns.background.bytesHex,'hex'))
      .toHaveLength(144);
    expect(Buffer.from(battleHeaderPatterns.turnProgress.bytesHex,'hex'))
      .toHaveLength(144);
    expect(battleHeaderPatterns.simpleProgress.low.offset).toBe('0x0');
    expect(battleHeaderPatterns.simpleProgress.mid.offset).toBe('0x40');
    expect(battleHeaderPatterns.simpleProgress.high.offset).toBe('0xC0');
    expect(Object.values(NATIVE_BATTLE_SIMPLE_PROGRESS_PATTERNS).map(
      pattern=>pattern.length
    )).toEqual([64,64,64]);
  });

  it('preserves 0x45F8CE registration, creation, sizing and finish order',()=>{
    const calls:string[]=[];
    const result=nativeCreateBattleHud({
      parent:'battle',
      dependencies:{
        registerWindowClass:(address)=>{
          calls.push(`register:${address}`);return true;
        },
        createControl:(control,parent)=>{
          calls.push(`create:${parent}:${control.index}:${control.windowClass}`);
          return {index:control.index};
        },
        sizeControl:(control,width,height)=>
          calls.push(`size:${(control as {index:number}).index}:${width}:${height}`),
        finish:()=>calls.push('finish')
      }
    });
    expect(result).toBe(1);
    expect(calls.slice(0,NATIVE_BATTLE_HUD_REGISTRATIONS.length)).toEqual(
      NATIVE_BATTLE_HUD_REGISTRATIONS.map(address=>`register:${address}`)
    );
    expect(calls.filter(call=>call.startsWith('create:'))).toHaveLength(21);
    expect(calls.filter(call=>call.startsWith('size:'))).toHaveLength(21);
    expect(calls.at(-1)).toBe('finish');
  });

  it('stops on registration or child-creation failure',()=>{
    const calls:string[]=[];
    const failedRegistration=nativeCreateBattleHud({
      parent:'battle',
      dependencies:{
        registerWindowClass:(address)=>{
          calls.push(address);return calls.length===1;
        },
        createControl:()=>{throw new Error('must not create');},
        sizeControl:()=>{throw new Error('must not size');},
        finish:()=>{throw new Error('must not finish');}
      }
    });
    expect(failedRegistration).toBe(0);
    expect(calls).toHaveLength(2);

    calls.length=0;
    let registrations=0,created=0;
    const failedCreation=nativeCreateBattleHud({
      parent:'battle',
      dependencies:{
        registerWindowClass:()=>{registrations++;return true;},
        createControl:()=>{
          created++;
          return created===6?undefined:{index:created};
        },
        sizeControl:()=>calls.push('size'),
        finish:()=>calls.push('finish')
      }
    });
    expect(failedCreation).toBe(0);
    expect(registrations).toBe(17);
    expect(created).toBe(6);
    expect(calls).toEqual(['size','size','size','size','size','finish']);
  });

  it('retains every native window-class registration descriptor',()=>{
    const kind=(name:string)=>{
      const registration=(NATIVE_BATTLE_HUD_CLASS_REGISTRARS as Record<
        string,typeof NATIVE_BATTLE_HUD_CLASS_REGISTRARS['0x0045FBBE']
      >)[name];
      const records:unknown[]=[];
      expect(registration('instance',{
        registerWindowClass:(instance,record)=>{
          records.push({instance,record});return 7;
        }
      })).toBe(7);
      return records[0] as {record:{className:string;style:number;iconResource?:number}};
    };
    expect(Object.keys(NATIVE_BATTLE_HUD_CLASS_REGISTRARS)).toHaveLength(17);
    expect(kind('0x0045FBBE').record).toMatchObject({
      className:'SoldierFace',style:3,cursorResource:0x7f00
    });
    expect(kind('0x0045FC90').record).toMatchObject({
      className:'SmallMap',style:3,iconResource:0x89
    });
    expect(kind('0x0045FE3F').record).toMatchObject({
      className:'ButaiSlct',style:0x0b
    });
    expect(kind('0x0045FF11').record).toMatchObject({
      className:'NamePut',style:0x0b,cursorResource:undefined
    });
  });
});
