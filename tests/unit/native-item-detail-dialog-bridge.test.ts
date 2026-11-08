import {expect,it,vi} from 'vitest';
import {
  NativeItemDetailDialogBridge
} from '../../src/host/nativeItemDetailDialogBridge';
import type {NativeItemDetailHost}
  from '../../src/native/functions/itemDetail';

it('preserves item-detail initialization and teardown lifecycle order',()=>{
  const onDraw=vi.fn();
  const onClosed=vi.fn();
  const bridge=new NativeItemDetailDialogBridge({
    cursor:{x:900,y:500},
    screenWidth:1000,
    screenHeight:600,
    windowWidth:100,
    windowHeight:50,
    onDraw,
    onClosed
  });

  expect(bridge.initialize(
    undefined as unknown as NativeItemDetailHost
  )).toBe(true);
  expect(bridge.snapshot()).toMatchObject({
    messages:[0x110],
    events:['initializeController','initializeCursor','initialize'],
    origin:{x:800,y:459},
    controllerBound:true,
    destroyed:false,
    finalized:false,
    vtable:0x00486fe8,
    imageVtable:0x00486f10,
    registryEntries:1
  });

  const closed=bridge.close();
  expect(closed).toMatchObject({
    messages:[0x110,0x111,2],
    events:[
      'initializeController','initializeCursor','initialize',
      'endDialog','destroy'
    ],
    controllerBound:false,
    endDialogResult:0xff,
    destroyed:true,
    finalized:true,
    vtable:0,
    imageVtable:0,
    registryEntries:0
  });
  expect(onClosed).toHaveBeenCalledTimes(1);
  expect(onDraw).not.toHaveBeenCalled();
});
