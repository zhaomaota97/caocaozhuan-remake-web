import {expect,it} from 'vitest';
import templates from '../../data/mappings/native-ui-templates.json';

interface GeometryDialog {
  resourceId:number|null;
  resourceName:string|null;
  nativeClientPixels?:[number,number];
  nativeWindowPixels?:[number,number];
  nativeClientOriginPixels?:[number,number];
  dialogBasePixels?:[number,number];
  controls:Array<{
    id:number;
    nativeItemHeightPixels?:number;
    nativeTabSelectionRects?:[number,number,number,number][][];
    nativeTabDisplayRect?:[number,number,number,number];
  nativeResolvedRectPixels?:[number,number,number,number];
  }>;
}

const dialogs=templates.dialogs as unknown as GeometryDialog[];

it('uses the measured client origin for native framed dialogs',()=>{
  const byResource=new Map(
    dialogs.map(dialog=>[dialog.resourceId??dialog.resourceName,dialog])
  );
  expect(byResource.get('KANKYOU')?.nativeClientOriginPixels).toEqual([8,31]);
  expect(byResource.get(166)?.nativeClientOriginPixels).toEqual([3,26]);
  expect(byResource.get(337)?.nativeClientOriginPixels).toEqual([8,31]);
  expect(byResource.get(338)?.nativeClientOriginPixels).toEqual([8,31]);
  expect(byResource.get(339)?.nativeClientOriginPixels).toEqual([8,31]);
});

it('stays on the original DPI-unaware dialog-unit scale',()=>{
  const byResource=new Map(
    dialogs.map(dialog=>[dialog.resourceId??dialog.resourceName,dialog])
  );
  expect(byResource.get('KANKYOU')?.dialogBasePixels).toEqual([6,12]);
  expect(byResource.get(338)?.nativeClientPixels).toEqual([356,209]);
  expect(byResource.get(338)?.nativeWindowPixels).toEqual([372,248]);
});

it('measures report-list row height with the original small image list',()=>{
  const save=dialogs.find(dialog=>dialog.resourceId===338)!;
  expect(save.controls.find(control=>control.id===1487))
    .toMatchObject({nativeItemHeightPixels:16});
});

it('matches the original Win32 control colors',()=>{
  expect(templates.systemColors).toMatchObject({
    buttonFace:0xf0f0f0,
    buttonShadow:0xa0a0a0,
    buttonDarkShadow:0x696969,
    buttonLight:0xe3e3e3,
    grayText:0x6d6d6d
  });
});

it('measures every top-level and child dialog resource',()=>{
  expect(dialogs).toHaveLength(32);
  for(const dialog of dialogs){
    expect(dialog.nativeClientPixels).toBeDefined();
    expect(dialog.nativeWindowPixels).toBeDefined();
    expect(dialog.nativeClientOriginPixels).toBeDefined();
  }
});

it('uses the native unit-info tab state rectangles',()=>{
  const unitInfo=dialogs.find(dialog=>dialog.resourceId===166)!;
  const tabs=unitInfo.controls.find(control=>control.id===1029)!;
  expect(tabs.nativeTabSelectionRects?.[0]?.[0]).toEqual([2,20,49,18]);
  expect(tabs.nativeTabSelectionRects?.[0]?.[3]).toEqual([2,2,73,18]);
  expect(tabs.nativeTabSelectionRects?.[4]?.[3]).toEqual([2,20,73,18]);
  expect(tabs.nativeTabDisplayRect).toEqual([2,38,144,231]);
});

it('uses the measured resource-166 outer and client rectangles',()=>{
  const unitInfo=dialogs.find(dialog=>dialog.resourceId===166)!;
  expect(unitInfo.nativeWindowPixels).toEqual([285,340]);
  expect(unitInfo.nativeClientPixels).toEqual([279,311]);
  expect(unitInfo.nativeClientOriginPixels).toEqual([3,26]);
});

it('uses the 0x477B62 runtime rectangles for unit-info portrait and hit-area',()=>{
  const traits=dialogs.find(dialog=>dialog.resourceId===284)!;
  expect(traits.controls.find(control=>control.id===1018))
    .toMatchObject({nativeResolvedRectPixels:[8,4,50,50]});
  expect(traits.controls.find(control=>control.id===1449))
    .toMatchObject({nativeResolvedRectPixels:[71,78,66,66]});
});

it('keeps measured client and window rectangles consistent',()=>{
  for(const dialog of dialogs){
    const client=dialog.nativeClientPixels;
    const window=dialog.nativeWindowPixels;
    const origin=dialog.nativeClientOriginPixels;
    if(!client||!window||!origin)continue;
    expect(origin[0]+client[0]).toBeLessThanOrEqual(window[0]);
    expect(origin[1]+client[1]).toBeLessThanOrEqual(window[1]);
  }
});

it('does not substitute symmetric non-client geometry for framed dialogs',()=>{
  const settings=dialogs.find(dialog=>dialog.resourceName==='KANKYOU')!;
  const [windowWidth,windowHeight]=settings.nativeWindowPixels!;
  const [clientWidth,clientHeight]=settings.nativeClientPixels!;
  expect(settings.nativeClientOriginPixels).not.toEqual([
    Math.trunc((windowWidth-clientWidth)/2),
    Math.trunc((windowHeight-clientHeight)/2)
  ]);
});
