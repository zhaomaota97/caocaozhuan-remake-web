import {expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import parity from '../../data/mappings/native-ui-parity.json';
import verification from '../../data/mappings/verification-manifest.json';
import dynamicStates from '../../analysis/native-ui-dynamic-state-validation.json';

it('accounts for every native dialog resource and control',()=>{
  expect(parity.summary).toMatchObject({
    dialogs:32,
    dialogControls:382,
    unmeasuredControls:0,
    menus:1,
    cursorModes:24,
    buttonThemeStates:6
  });
  expect(parity.dialogs.map(dialog=>String(dialog.key)).sort())
    .toEqual([
      '166','167','178','179','186','193','200','205','236','242','279',
      '282','284','285','297','320','325','327','328','329','333','334',
      '335','337','338','339','340','345','346','347','348','KANKYOU'
    ].sort());
  expect(parity.menus.map(menu=>menu.key)).toEqual(['APPMENU']);
  expect(parity.errors).toEqual([]);
});

it('keeps every style, rectangle and owner-draw contract in the matrix',()=>{
  for(const dialog of parity.dialogs){
    expect(dialog.nativeClientPixels).toBeDefined();
    expect(dialog.nativeWindowPixels).toBeDefined();
    expect(dialog.nativeClientOriginPixels).toBeDefined();
    for(const control of dialog.controls){
      expect(control.styleHex).toMatch(/^0x[0-9a-f]+$/);
      expect(control.exStyleHex).toMatch(/^0x[0-9a-f]+$/);
      expect(control.className).not.toBe('unknown');
    }
  }
});

it('keeps live dynamic-state evidence linked to every control class',()=>{
  expect(dynamicStates.passed).toBe(true);
  expect(dynamicStates.missing).toEqual([]);
  expect(dynamicStates.classCounts).toEqual({
    BUTTON:84,COMBOBOX:3,EDIT:1,STATIC:273,SysListView32:15,
    SysTabControl32:5,msctls_updown32:1
  });
  expect(dynamicStates.metrics.framedDialogNonClientCaptures).toBe(18);
  expect(dynamicStates.metrics.actionMenuStates).toBe(16);
});

it('reports every partial or unsupported resource without hiding gaps',()=>{
  expect(parity.summary.unexplainedGaps).toBe(parity.gaps.length);
  for(const row of [...parity.dialogs,...parity.menus]){
    if(row.status!=='ported')expect(row.open.length).toBeGreaterThan(0);
  }
});

it('keeps the completion manifest aligned with zero UI gaps',()=>{
  expect(verification.passed).toBe(verification.total);
  const ui=verification.checks.find(
    check=>check.name==='native UI resource/control/cursor inventory'
  );
  expect(ui).toMatchObject({
    passed:true,
    metric:'32 captures / 32 dialogs / 382 controls / 24 cursor modes / 4 floating children / APPMENU 3 roots 15 items'
  });
});

it('captures all 24 native cursor table modes',()=>{
  expect(parity.cursors.map(row=>row.mode))
    .toEqual(Array.from({length:24},(_,index)=>index));
});

it('keeps a dimension-checked native capture for every dialog resource',()=>{
  expect(parity.summary.nativeDialogCaptures).toBe(32);
  for(const dialog of parity.dialogs){
    const expected=dialog.nativeCapture.kind==='client'
      ?dialog.nativeClientPixels:dialog.nativeWindowPixels;
    expect(dialog.nativeCapture).toMatchObject({
      path:expect.stringContaining('native-dialog-references'),
      width:expected[0],
      height:expected[1]
    });
  }
});

it('records every themed native push-button state and its nine-slice',()=>{
  expect(parity.buttonTheme).toMatchObject({
    themeClass:'BUTTON',
    part:'BP_PUSHBUTTON',
    nineSlice:[6,6,6,6]
  });
  expect(parity.buttonTheme.states.map(state=>state.state)).toEqual([
    'normal','hot','pressed','disabled','defaulted','defaulted-animated'
  ]);
  for(const state of parity.buttonTheme.states){
    expect(state).toMatchObject({width:83,height:21});
    expect(state.sha256).toMatch(/^[0-9a-f]{64}$/);
  }
  for(const group of [parity.buttonTheme.controlGroups.checkbox,
    parity.buttonTheme.controlGroups.radio]){
    expect(group.states.map(state=>state.state)).toEqual([
      'unchecked-normal','unchecked-hot','unchecked-pressed',
      'unchecked-disabled','checked-normal','checked-hot',
      'checked-pressed','checked-disabled'
    ]);
    for(const state of group.states){
      expect(state).toMatchObject({width:13,height:13});
    }
  }
});

it('uses the measured APPMENU popup widths and native row metrics',()=>{
  const menu=parity.menus.find(row=>row.key==='APPMENU')!;
  expect(menu.measured.barRect).toEqual([8,31,114,19]);
  expect(menu.measured.roots.map(root=>root.rect?.[2]))
    .toEqual([38,38,38]);
  expect(menu.measured.roots.map(root=>root.rect?.[3]))
    .toEqual([19,19,19]);
  expect(menu.measured.popups.map(popup=>popup.items[0]?.rect?.[2]))
    .toEqual([140,176,164]);
  expect(menu.measured.popups.flatMap(popup=>popup.items)
    .filter(item=>item.state!==3).map(item=>item.rect?.[3]))
    .toEqual(Array.from({length:13},()=>22));
  expect(menu.measured.popups.flatMap(popup=>popup.items)
    .filter(item=>item.state===3).map(item=>item.rect?.[3]))
    .toEqual([9,9]);
});

it('keeps APPMENU checked state inside the shipped template boundary',()=>{
  const menu=parity.menus.find(row=>row.key==='APPMENU')!;
  const items=[
    ...menu.measured.roots,
    ...menu.measured.popups.flatMap(popup=>popup.items)
  ];
  expect(items.filter(item=>item.state===2)).toEqual([]);
  expect([...new Set(items.map(item=>item.state))].sort()).toEqual([0,1,3]);
});

it('keeps KANKYOU disabled controls outside its native dialog lifecycle',()=>{
  const dialog=parity.dialogs.find(row=>row.key==='KANKYOU')!;
  for(const control of dialog.controls){
    expect(Number.parseInt(control.styleHex,16)&0x08000000).toBe(0);
  }
  const procedure=readFileSync(new URL(
    '../../docs/native-main/pseudocode/0041badd.c',import.meta.url
  ),'utf8');
  expect(procedure).not.toContain('EnableWindow');
});

it('keeps non-client colors and title metrics as captured native data',()=>{
  expect(parity.dialogTheme).toMatchObject({
    framed:{
      caption:'#f3f3f3',
      title:'#6d6d6d',
      titleX:20,
      sideFrame:'#000000',
      sideFrameWidth:8,
      client:'#f0f0f0'
    },
    borderless:{
      outer:'#e3e3e3',
      highlight:'#ffffff',
      client:'#f0f0f0'
    }
  });
});
