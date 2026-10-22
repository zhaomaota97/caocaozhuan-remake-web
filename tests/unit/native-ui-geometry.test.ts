import {expect,it} from 'vitest';
import templates from '../../data/mappings/native-ui-templates.json';

interface GeometryDialog {
  resourceId:number|null;
  resourceName:string|null;
  nativeClientPixels?:[number,number];
  nativeWindowPixels?:[number,number];
  nativeClientOriginPixels?:[number,number];
  dialogBasePixels?:[number,number];
}

const dialogs=templates.dialogs as GeometryDialog[];

it('uses the measured client origin for native framed dialogs',()=>{
  const byResource=new Map(
    dialogs.map(dialog=>[dialog.resourceId??dialog.resourceName,dialog])
  );
  expect(byResource.get('KANKYOU')?.nativeClientOriginPixels).toEqual([8,31]);
  expect(byResource.get(166)?.nativeClientOriginPixels).toEqual([8,31]);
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
