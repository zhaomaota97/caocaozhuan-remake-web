import {describe,expect,it} from 'vitest';
import {
  NATIVE_BATTLE_HUD_CHILD_WINDOW_COUNT,NATIVE_BATTLE_HUD_CLASS_REGISTRARS,
  NATIVE_BATTLE_HUD_CONTROLS,
  NATIVE_BATTLE_HUD_LAYOUT,NATIVE_BATTLE_HUD_REGISTRATIONS,
  NATIVE_BATTLE_HUD_SURFACE_LAYOUT,NATIVE_BATTLE_TURN_FORMAT,
  nativeCreateBattleHud,nativeFormatBattleTurnLabel,
  nativeMaximizedBattleWindowSize,
  nativeRefreshBattleHud
} from '../../src/native/functions/battleHud';

describe('native battle HUD',()=>{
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

  it('derives maximized client size from screen and map pixels',()=>{
    expect(nativeMaximizedBattleWindowSize({
      screenWidth:1536,screenHeight:912,mapPixelWidth:960
    })).toEqual({width:968,height:832});
    expect(nativeMaximizedBattleWindowSize({
      screenWidth:1536,screenHeight:912,mapPixelWidth:1344
    })).toEqual({width:1352,height:832});
    expect(nativeMaximizedBattleWindowSize({
      screenWidth:1536,screenHeight:912,mapPixelWidth:1920
    })).toEqual({width:1536,height:832});
    expect(nativeMaximizedBattleWindowSize({
      screenWidth:800,screenHeight:600,mapPixelWidth:960
    })).toEqual({width:800,height:520});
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
    expect(NATIVE_BATTLE_HUD_SURFACE_LAYOUT).toEqual({
      mapName:{x:32,y:34,width:160,height:17},
      headerTurnName:{x:240,y:34,width:128,height:17},
      weather:{x:406,y:1,width:216,height:50}
    });
    expect(NATIVE_BATTLE_TURN_FORMAT).toBe('回合数  %3d/%2d');
    expect(nativeFormatBattleTurnLabel(2,20)).toBe('回合数    2/20');
    expect(nativeFormatBattleTurnLabel(123,40)).toBe('回合数  123/40');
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
