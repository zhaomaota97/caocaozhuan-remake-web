import {expect,it} from 'vitest';
import manifest from
  '../../docs/reverse-engineering/native-live-ui-states-20261025/item-menu/manifest.json';
import controller from
  '../../docs/reverse-engineering/native-live-ui-states-20261025/item-menu-controller/manifest.json';
import manyController from
  '../../docs/reverse-engineering/native-live-ui-states-20261025/item-menu-controller-many/manifest.json';

it('uses the plain resource-242 report ListView without hot-hover styling',()=>{
  expect(manifest.resourceId).toBe(242);
  expect(manifest.controlId).toBe(1313);
  expect(manifest.style).toBe(0x50010445);
  expect(manifest.itemCount).toBe(3);
  expect(manifest.controller).toMatchObject({
    rowPainter:'0x0046776A',
    backgroundPainter:'0x00464599/0x004646AF',
    columnTypes:[0,4,11],rowHeight:18
  });
  expect(manifest.states.map(state=>state.size))
    .toEqual([[252,240],[252,240],[252,240]]);
  expect(new Set(manifest.states.map(state=>state.sha256)).size).toBe(1);
});

it('matches the live controller ListView geometry and focused selection',()=>{
  expect(controller.created.clientRect).toEqual({
    left:0,top:0,right:237,bottom:101
  });
  expect(controller.created.rowRects.map(row=>row.top)).toEqual([16,33,50]);
  expect(controller.columnWidths).toEqual([123,78,36]);
  expect(controller.selection.focusAfter).toBe(controller.created.list);
  expect(controller.selection.itemState&3).toBe(3);
  expect(controller.normalSha256).not.toBe(controller.selectedSha256);
});

it('records native ListView growth when all consumables are stocked',()=>{
  expect(manyController.count).toBe(17);
  expect(manyController.created.clientRect).toEqual({
    left:0,top:0,right:237,bottom:305
  });
  expect(manyController.created.rowRects).toHaveLength(17);
  expect(manyController.created.rowRects.at(-1)?.top).toBe(288);
  expect(manyController.columnWidths).toEqual([123,78,36]);
});
