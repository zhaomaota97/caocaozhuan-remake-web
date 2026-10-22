import {describe,expect,it} from 'vitest';
import {
  nativeActivateRosterRow,nativeDispatchRosterDialogMessage,
  nativeInitializeRosterDialog,nativeRebuildRosterList,
  nativeRefreshRosterRows,nativeSelectRosterGroup,
  nativeUpdateVisibleRosterUnit,
  type NativeRosterActorRecord,type NativeRosterListState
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
  it('rebuilds friendly and enemy rows from actor +4 and status class',()=>{
    const actors=[actor(0,10),actor(20,11),actor(34,12),actor(35,20),
      actor(40,21),actor(5,30,3)];
    const roster=state();
    expect(nativeRebuildRosterList(roster,actors,true)).toBe(3);
    expect(roster.rows).toEqual([10,11,12]);
    expect(nativeRebuildRosterList(roster,actors,false)).toBe(2);
    expect(roster.rows).toEqual([20,21]);
  });

  it('preserves group-switch side-effect and no-op ordering',()=>{
    const roster=state();
    const calls:string[]=[];
    const host={
      clearListSelection:()=>calls.push('clear'),
      refreshList:()=>calls.push('refresh')
    };
    expect(nativeSelectRosterGroup(roster,true,host)).toBe(1);
    expect(calls).toEqual([]);
    expect(nativeSelectRosterGroup(roster,false,host)).toBe(1);
    expect(calls).toEqual(['clear','refresh']);
    expect(roster.friendlyGroup).toBe(false);
  });

  it('installs the eleven native columns and runtime radio branch',()=>{
    const roster=state();
    const calls:string[]=[];
    nativeInitializeRosterDialog(roster,true,{
      setGroupCheck:(id,checked)=>calls.push(`check:${id}:${checked}`),
      setColumn:(index,type,label,format)=>
        calls.push(`column:${index}:${type}:${label}:${format}`),
      showGroupControls:visible=>calls.push(`visible:${visible}`),
      createImageList:()=>calls.push('image-list'),
      refreshList:()=>calls.push('refresh')
    });
    expect(calls[0]).toBe('check:1033:true');
    expect(calls.slice(1,12)[0]).toBe('column:0:0:武将名:0');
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
        replaceRows:rows=>calls.push(`rows:${rows.join(',')}`),
        restoreSelection:row=>calls.push(`select:${row}`),
        resizeColumns:()=>calls.push('resize')
      }
    )).toBe(1);
    expect(calls).toEqual(['rows:10','select:2','resize']);
    roster.runtimeModeThree=false;
    nativeRefreshRosterRows(roster,[],{
      allCharacterIds:()=>[1,2,3],
      replaceRows:rows=>calls.push(`all:${rows.join(',')}`),
      restoreSelection:row=>calls.push(`select:${row}`),
      resizeColumns:()=>calls.push('resize')
    });
    expect(calls.slice(-3)).toEqual(['all:1,2,3','select:2','resize']);
  });

  it('dispatches only unhandled roster dialog commands',()=>{
    const calls:string[]=[];
    const host={
      invokeBase:(message:number,wParam:number)=>
        message===0x100&&wParam===1,
      endDialog:()=>calls.push('end'),
      selectGroup:(group:boolean)=>calls.push(`group:${group}`)
    };
    expect(nativeDispatchRosterDialogMessage(0x100,1,0,host)).toBe(1);
    expect(calls).toEqual([]);
    expect(nativeDispatchRosterDialogMessage(0x111,0x409,0,host)).toBe(0);
    expect(nativeDispatchRosterDialogMessage(0x111,0x413,0,host)).toBe(0);
    expect(nativeDispatchRosterDialogMessage(0x111,2,0,host)).toBe(0);
    expect(calls).toEqual(['group:true','group:false','end']);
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
      removeUnit:unit=>calls.push(`remove:${unit}`),
      abortInvalidList:()=>calls.push('abort')
    });
    expect(roster.count).toBe(1);
    expect(calls).toEqual(['flag:3','rebuild:true','remove:8']);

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
      removeUnit:unit=>calls.push(`remove:${unit}`),
      abortInvalidList:()=>calls.push('abort')
    });
    expect(second.count).toBe(1);
    expect(calls).toEqual(['rebuild:false','remove:7']);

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
      removeUnit:()=>calls.push('remove'),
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
        removeUnit:()=>{},abortInvalidList:()=>{}
      }
    )).toBeUndefined();
    expect(calls).toEqual([]);
  });
});
