import {expect,it} from 'vitest';
import {
  nativeActivateColumnListSelection
} from '../../src/native/functions/listController';

it('preserves 0x4676EF selection message and column refresh order',()=>{
  const controller={bytes:new Uint8Array(0x14)};
  new DataView(controller.bytes.buffer).setUint32(0x10,0x1234,true);
  const selected={bytes:new Uint8Array(4)};
  new DataView(selected.bytes.buffer).setUint32(0,77,true);
  const calls:string[]=[];
  nativeActivateColumnListSelection(controller,selected,{
    sendMessage:(window,message,wParam,lParam)=>{
      calls.push(`${window}:${message}:${wParam}:${lParam}`);
    },
    refreshColumns:record=>calls.push(`refresh:${record===controller}`)
  });
  expect(calls).toEqual(['4660:4099:1:77','refresh:true']);
});
