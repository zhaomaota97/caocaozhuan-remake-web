import {describe,expect,it} from 'vitest';
import {
  nativeActivateRosterRow,nativeDispatchRosterDialogMessage,
  nativeInitializeRosterDialog,nativeRebuildRosterList,
  nativeRefreshRosterAuxiliary4658c0,
  nativeRefreshRosterAuxControl,nativeRefreshRosterRows,
  nativeRefreshRosterRecordWindow,nativeRefreshRosterUnitPanel,
  nativeSelectRosterGroup,nativeSelectRosterRecord,
  nativeSelectRosterUnitByValue,
  nativeUpdateVisibleRosterUnit,
  type NativeRosterActorRecord,type NativeRosterListState,
  type NativeRosterPanelHost,type NativeRosterRecordSelectionHost,
  type NativeRosterUnitSelectionHost
} from '../../src/native/functions/rosterController';

function actor(slot:number,unitId:number,statusClass=2):NativeRosterActorRecord{
  const bytes=new Uint8Array(5);
  bytes[4]=slot;
  return {bytes,unitId,statusClass};
}

function state():NativeRosterListState{
  return {runtimeModeThree:true,friendlyGroup:true,selectedRow:-1,rows:[]};
}

describe('native roster controller',()=>{
  it('rebuilds the 0x4658C0 auxiliary command list in class order',()=>{
    const calls:string[]=[];
    const rows=Array.from({length:0x44},()=>({
      bytes:new Uint8Array(0x46)
    }));
    rows[0]!.bytes[0x11+3]=1;
    rows[1]!.bytes[0x11+3]=6;
    rows[2]!.bytes[0x11+3]=5;
    const actor={bytes:new Uint8Array(0x48)};
    actor.bytes[0x2b]=3;
    actor.bytes[0x2c]=5;
    nativeRefreshRosterAuxiliary4658c0(
      {byte14:0,listWindow:'list'},0,[42],{
        resetCommandStorage:(count,values)=>
          calls.push(`reset:${count}:${values.join(',')}`),
        initializeCommandList:()=>calls.push('initialize'),
        sendMessage:()=>calls.push('message'),
        rowRecord:index=>rows[index]!,
        actorRecord:()=>actor,
        addCommand:(group,index)=>calls.push(`add:${group}:${index}`),
        resizeColumns:()=>calls.push('resize'),
        selectCommand:(index,reset)=>calls.push(`select:${index}:${reset}`)
      }
    );
    expect(calls).toEqual([
      'reset:2:0,2,2','initialize','add:0:0','add:0:2',
      'resize','select:0:0'
    ]);
    calls.length=0;
    nativeRefreshRosterAuxiliary4658c0(
      {byte14:1,listWindow:'list'},0xffff,[42],{
        resetCommandStorage:()=>{},
        initializeCommandList:()=>{},
        sendMessage:(_window,message)=>calls.push(`message:${message}`),
        rowRecord:()=>{throw new Error('unreachable');},
        actorRecord:()=>{throw new Error('unreachable');},
        addCommand:()=>{},
        resizeColumns:()=>{},
        selectCommand:()=>{}
      }
    );
    expect(calls).toEqual(['message:4105']);
  });

  it('refreshes control 0x521 during 0x478615',()=>{
    const calls:string[]=[];
    const host={
      dialogItem:()=>undefined,
      refreshList:(state:unknown)=>calls.push(`refresh:${String(state)}`)
    };
    nativeRefreshRosterAuxControl('window','list',host);
    expect(calls).toEqual([]);
    nativeRefreshRosterAuxControl('window','list',{
      dialogItem:(_window,id)=>{
        expect(id).toBe(0x521);
        return {};
      },
      refreshList:state=>calls.push(`refresh:${String(state)}`)
    });
    expect(calls).toEqual(['refresh:list']);
  });

  it('fills the 0x4783C1 attribute, biography and sortie controls',()=>{
    const character={
      bytes:new Uint8Array(0x2b)
    };
    character.bytes.set([1,2,3,4,5],0x21);
    character.bytes[0x27]=6;
    character.bytes[0x29]=7;
    character.bytes[0x2a]=0;
    const texts=new Map<number,Uint8Array>();
    const calls:string[]=[];
    const biography=Uint8Array.from([
      0xd5,0xc5,0xc8,0xfd,0
    ]);
    nativeRefreshRosterUnitPanel(character,'window',{
      dialogItem:()=>({}),
      setItemInt:(_window,id,value)=>calls.push(`int:${id}:${value}`),
      setItemText:(_window,id,text)=>{
        texts.set(id,text);
        calls.push(`text:${id}`);
      },
      biographyOutput:()=>new Uint8Array(201),
      messageBlock:()=>biography
    });
    expect(calls).toEqual([
      'int:1018:2','int:1377:6','int:1009:4','int:1378:8',
      'int:1379:10','text:1446','text:1486'
    ]);
    expect(new TextDecoder('gbk').decode(texts.get(0x5ce)))
      .toBe('\u51fa\u9635\u6570  6  \u64a4\u9000\u6570  7');
    character.bytes[0x2a]=1;
    nativeRefreshRosterUnitPanel(character,'window',{
      dialogItem:()=>({}),
      setItemInt:()=>{},
      setItemText:(_window,id,text)=>texts.set(id,text),
      biographyOutput:()=>new Uint8Array(201),
      messageBlock:()=>biography
    });
    expect([...texts.get(0x5ce)!]).toEqual([0]);
  });

  it('refreshes the 0x478688 record window in native call order',()=>{
    const calls:string[]=[];
    const character={bytes:new Uint8Array(0x48)};
    character.bytes[0]=1;
    character.bytes[0x2a]=1;
    character.bytes[0x2b]=2;
    character.bytes[0x2c]=5;
    for(const offset of [0x2e,0x31,0x34])character.bytes[offset]=0xff;
    const actor={bytes:new Uint8Array(0x40)};
    actor.bytes[5]=1;
    const host:NativeRosterPanelHost={
      window:'dialog',selectedRow:1,rowUnitIds:[9,10,0xffffffff],
      rowListState:'rows',runtimeModeIsThree:true,
      character,common:{bytes:new Uint8Array(0x20)},
      actors:[{slot:1,unitId:1,statusClass:2}],
      actorRecord:slot=>slot===1?actor:undefined,
      portraitWindow:'portrait',portraitWidth:80,portraitHeight:96,
      screenWidth:640,screenHeight:480,
      items:[],itemName:itemId=>`item-${itemId}`,classMove:4,
      classGrowthRecord:{bytes:new Uint8Array(0x1b)},
      config:{money:123,byte6:0,byte12:0},
      staticText:address=>Uint8Array.of(address&0xff),
      encodeText:text=>new TextEncoder().encode(text),
      dialogItem:(_window,id)=>{
        calls.push(`item:${id}`);
        return {};
      },
      refreshList:()=>calls.push('refresh-list'),
      setItemInt:(_window,id,value)=>calls.push(`int:${id}:${value}`),
      setItemText:(_window,id,text)=>
        calls.push(`text:${id}:${new TextDecoder().decode(text)}`),
      biographyOutput:()=>new Uint8Array(201),
      messageBlock:()=>Uint8Array.of(0),
      enableControl:(_window,id,enabled)=>
        calls.push(`enable:${id}:${enabled}`),
      showControl:(_window,id,command)=>
        calls.push(`show:${id}:${command}`),
      refreshEquipment:entries=>calls.push(`equipment:${entries.length}`),
      refreshTraits:traits=>calls.push(`traits:${traits.className}`),
      selectSurface:index=>calls.push(`surface:${index}`),
      setSurfaceDrawMode:mode=>calls.push(`mode:${mode}`),
      setSurfaceDrawParameters:(value,first,second)=>
        calls.push(`params:${value}:${first}:${second}`),
      portraitResourceBase:()=>'portrait-resource',
      blitSurface:(x,y,width,height,source)=>
        calls.push(`blit:${x}:${y}:${width}:${height}:${String(source)}`),
      portraitBuffer:()=>new Uint8Array(0x900),
      readPortraitResource:(index,output)=>
        calls.push(`portrait:${index}:${output.length}`),
      setParent:(window,parent)=>
        calls.push(`parent:${String(window)}:${String(parent)}`),
      clientRectInParent:()=>({left:0,top:0,right:100,bottom:120}),
      setWindowPosition:(window,x,y,width,height,flags)=>
        calls.push(`position:${String(window)}:${x}:${y}:${width}:${height}:${flags}`),
      moveWindow:(window,x,y,width,height,repaint)=>
        calls.push(`move:${String(window)}:${x}:${y}:${width}:${height}:${repaint}`),
      showWindow:(window,command)=>
        calls.push(`window:${String(window)}:${command}`)
    };
    nativeRefreshRosterRecordWindow(host);
    expect(calls.slice(0,2)).toEqual([
      'enable:1027:true','enable:1028:false'
    ]);
    expect(calls[2]).toMatch(/^text:1003:/);
    expect(calls[3]).toMatch(/^text:1002:/);
    expect(calls).toContain('show:1015:5');
    expect(calls).toContain('portrait:223:2304');
    const surface=calls.indexOf('surface:1');
    expect(calls.slice(surface,surface+5)).toEqual([
      'surface:1','mode:7','params:4:18:0',
      'blit:0:0:640:480:portrait-resource','surface:0'
    ]);
    expect(calls).toContain('equipment:3');
    expect(calls).toContain('refresh-list');
    expect(calls.some(call=>call.startsWith('traits:'))).toBe(true);
    expect(calls.slice(-2)).toEqual(['show:1323:0','show:1074:0']);
  });

  it('stops 0x479728 before every side effect for ids at 0x200',()=>{
    const calls:string[]=[];
    const host={
      lockSurface:()=>{calls.push('lock');return 0;},
      rosterWindow:'window',
      isWindowVisible:()=>{calls.push('visible');return false;},
      sound:{} as never,
      recordHost:()=>{calls.push('record');throw new Error('unreachable');},
      redrawPages:()=>calls.push('redraw'),
      showWindow:()=>calls.push('show'),
      surface:{
        count:1,current:0,handles:[1],width:[1],height:[1],
        flip:[0],bases:[0],baseAddress:0
      }
    } satisfies NativeRosterRecordSelectionHost;
    nativeSelectRosterRecord(0x200,0,host);
    expect(calls).toEqual([]);
  });

  it('falls back from friendly to enemy rows before 0x479728',()=>{
    const enemy=actor(35,0x200);
    const roster=state();
    roster.selectedRow=-1;
    const calls:string[]=[];
    const host={
      lockSurface:()=>{calls.push('lock');return 0;},
      rosterWindow:'window',
      isWindowVisible:()=>{calls.push('visible');return true;},
      sound:{} as never,
      recordHost:()=>{calls.push('record');throw new Error('unreachable');},
      redrawPages:()=>calls.push('redraw'),
      showWindow:()=>calls.push('show'),
      surface:{
        count:1,current:0,handles:[1],width:[1],height:[1],
        flip:[0],bases:[0],baseAddress:0
      },
      runtimeMode:{bytes:Uint8Array.of(3)},
      state:roster,
      actors:[enemy],
      table:index=>roster.rows[index]??0xffffffff
    } satisfies NativeRosterUnitSelectionHost;
    nativeSelectRosterUnitByValue(0x200,host);
    expect(roster.selectedRow).toBe(0);
    expect(roster.rows.slice(0,2)).toEqual([0x200,0xffffffff]);
    expect(roster.rows).toHaveLength(0x200);
    expect(calls).toEqual([]);
  });

  it('rebuilds friendly and enemy rows from actor +4 and status class',()=>{
    const actors=[actor(0,10),actor(20,11),actor(34,12),actor(35,20),
      actor(40,21),actor(5,30,3)];
    const roster=state();
    expect(nativeRebuildRosterList(roster,actors,true)).toBe(3);
    expect(roster.rows.slice(0,4)).toEqual([10,11,12,0xffffffff]);
    expect(roster.rows).toHaveLength(0x200);
    expect(nativeRebuildRosterList(roster,actors,false)).toBe(2);
    expect(roster.rows.slice(0,3)).toEqual([20,21,0xffffffff]);
  });

  it('preserves group-switch side-effect and no-op ordering',()=>{
    const roster=state();
    const calls:string[]=[];
    const host={
      playUpdateSound:()=>calls.push('sound'),
      clearListSelection:()=>calls.push('clear'),
      refreshList:()=>calls.push('refresh')
    };
    expect(nativeSelectRosterGroup(roster,true,host)).toBe(1);
    expect(calls).toEqual([]);
    expect(nativeSelectRosterGroup(roster,false,host)).toBe(1);
    expect(calls).toEqual(['sound','clear','refresh']);
    expect(roster.friendlyGroup).toBe(false);
  });

  it('installs the eleven native columns and runtime radio branch',()=>{
    const roster=state();
    const calls:string[]=[];
    nativeInitializeRosterDialog(roster,true,{
      setGroupCheck:(id,checked)=>calls.push(`check:${id}:${checked}`),
      centerWindow:()=>calls.push('center'),
      setColumn:(index,type,label,format)=>
        calls.push(`column:${index}:${type}:${label}:${format}`),
      showGroupControls:visible=>calls.push(`visible:${visible}`),
      createImageList:()=>calls.push('image-list'),
      refreshList:()=>calls.push('refresh')
    });
    expect(calls[0]).toBe('check:1033:true');
    expect(calls[1]).toBe('center');
    expect(calls.slice(2,13)[0]).toBe('column:0:0:武将名:0');
    expect(calls).toContain('column:10:10:士气:1');
    expect(calls.slice(-3)).toEqual(['visible:true','image-list','refresh']);
    expect(roster).toMatchObject({runtimeModeThree:true,friendlyGroup:true});
  });

  it('refreshes live rows and preserves the selected row/column-fit order',()=>{
    const roster=state();
    roster.selectedRow=2;
    const calls:string[]=[];
    expect(nativeRefreshRosterRows(
      roster,[actor(0,10),actor(35,20)],{
        allCharacterIds:()=>[99],
        insertRow:(index,unitId)=>calls.push(`row:${index}:${unitId}`),
        restoreSelection:row=>calls.push(`select:${row}`),
        resizeColumns:()=>calls.push('resize')
      }
    )).toBe(1);
    expect(calls).toEqual(['row:0:10','select:2','resize']);
    roster.runtimeModeThree=false;
    nativeRefreshRosterRows(roster,[],{
      allCharacterIds:()=>[1,2,3],
      insertRow:(index,unitId)=>calls.push(`row:${index}:${unitId}`),
      restoreSelection:row=>calls.push(`select:${row}`),
      resizeColumns:()=>calls.push('resize')
    });
    expect(calls.slice(-5)).toEqual([
      'row:0:1','row:1:2','row:2:3','select:2','resize'
    ]);
  });

  it('dispatches only unhandled roster dialog commands',()=>{
    const calls:string[]=[];
    let controllerAvailable=false;
    const host={
      initializeController:()=>{
        controllerAvailable=true;
        calls.push('initialize');
        return true;
      },
      controllerAvailable:()=>controllerAvailable,
      invokeController:(message:number,wParam:number)=>{
        if(message===0x100&&wParam===1){
          calls.push('base');
          return true;
        }
        return false;
      },
      clearController:()=>{
        controllerAvailable=false;
        calls.push('clear');
      },
      endDialog:()=>calls.push('end'),
      selectGroup:(group:boolean)=>calls.push(`group:${group}`)
    };
    expect(nativeDispatchRosterDialogMessage(0x110,0,0,host)).toBe(1);
    expect(nativeDispatchRosterDialogMessage(0x100,1,0,host)).toBe(1);
    expect(calls).toEqual(['initialize','base']);
    expect(nativeDispatchRosterDialogMessage(0x111,0x409,0,host)).toBe(0);
    expect(nativeDispatchRosterDialogMessage(0x111,0x413,0,host)).toBe(0);
    expect(nativeDispatchRosterDialogMessage(0x111,2,0,host)).toBe(0);
    expect(nativeDispatchRosterDialogMessage(2,0,0,host)).toBe(0);
    expect(calls).toEqual([
      'initialize','base','group:true','group:false','end','clear'
    ]);
  });

  it('activates a selected row and preserves map-controller side effects',()=>{
    const calls:string[]=[];
    nativeActivateRosterRow(3,{
      rowRecord:row=>({unitId:row+10}),
      openUnitInfo:unitId=>calls.push(`open:${unitId}`),
      mapControllerActive:true,
      selectBattleUnit:unitId=>calls.push(`select:${unitId}`),
      activateMainWindow:()=>calls.push('activate')
    });
    expect(calls).toEqual(['open:13','select:13','activate']);
  });

  it('preserves 0x479A01 visible-row removal branches',()=>{
    const calls:string[]=[];
    const rows=[5,6,7];
    const roster={visible:true,count:2};
    nativeUpdateVisibleRosterUnit(roster,7,{
      runtimeModeThree:()=>true,
      battleSlot:()=>3,
      sideForSlot:()=>3,
      actorFlagForSlot:slot=>{calls.push(`flag:${slot}`);return true;},
      rebuildList:flag=>{
        calls.push(`rebuild:${flag}`);
        rows[1]=8;
      },
      findVisibleRow:()=>-1,
      rowAt:index=>rows[index]??0xffffffff,
      selectUnit:unit=>calls.push(`select:${unit}`),
      abortInvalidList:()=>calls.push('abort')
    });
    expect(roster.count).toBe(1);
    expect(calls).toEqual(['flag:3','rebuild:true','select:8']);

    calls.length=0;
    const second={visible:true,count:2};
    nativeUpdateVisibleRosterUnit(second,7,{
      runtimeModeThree:()=>true,
      battleSlot:()=>4,
      sideForSlot:()=>3,
      actorFlagForSlot:()=>false,
      rebuildList:flag=>calls.push(`rebuild:${flag}`),
      findVisibleRow:()=>1,
      rowAt:index=>index===1?7:0xffffffff,
      selectUnit:unit=>calls.push(`select:${unit}`),
      abortInvalidList:()=>calls.push('abort')
    });
    expect(second.count).toBe(1);
    expect(calls).toEqual(['rebuild:false','select:7']);

    calls.length=0;
    const invalid={visible:true,count:0};
    let rebuilt=false;
    nativeUpdateVisibleRosterUnit(invalid,7,{
      runtimeModeThree:()=>true,
      battleSlot:()=>2,
      sideForSlot:()=>3,
      actorFlagForSlot:()=>true,
      rebuildList:()=>{calls.push('rebuild');rebuilt=true;},
      findVisibleRow:()=>-1,
      rowAt:()=>rebuilt?0x200:7,
      selectUnit:()=>calls.push('select'),
      abortInvalidList:()=>calls.push('abort')
    });
    expect(invalid.count).toBe(-1);
    expect(calls).toEqual(['rebuild','abort']);

    calls.length=0;
    expect(nativeUpdateVisibleRosterUnit(
      {visible:false,count:0},7,{
        runtimeModeThree:()=>{throw new Error('must not query');},
        battleSlot:()=>0,sideForSlot:()=>0,actorFlagForSlot:()=>false,
        rebuildList:()=>{},findVisibleRow:()=>0,rowAt:()=>0,
        selectUnit:()=>{},abortInvalidList:()=>{}
      }
    )).toBeUndefined();
    expect(calls).toEqual([]);
  });
});
