import {expect,it} from 'vitest';
import {
  nativeRenderSettingsArt
} from '../../src/native/functions/settingsArt';

it('composes 0x45DAF5 portraits, rows and icons in surface order',()=>{
  const record={bytes:new Uint8Array(0x100)};
  new DataView(record.bytes.buffer).setUint32(4,2,true);
  record.bytes[10]=3;record.bytes[11]=4;
  const calls:string[]=[];
  let bufferCalls=0;
  nativeRenderSettingsArt(record,{
    selectSurface:index=>calls.push(`surface:${index}`),
    buffer:(offset,size)=>{
      bufferCalls++;
      calls.push(`buffer:${offset}:${size}`);return bufferCalls;
    },
    characterPosition:character=>{
      calls.push(`character:${character}`);return {x:100+character,y:200};
    },
    rowRect:row=>({left:10,top:10+row*20,right:98,bottom:26+row*20}),
    iconPosition:index=>{
      calls.push(`icon:${index}`);return {x:index*10,y:index*20};
    },
    copy:(x,y,width,height,destination)=>
      calls.push(`copy:${x}:${y}:${width}:${height}:${String(destination)}`),
    blit:(x,y,width,height,source)=>
      calls.push(`blit:${x}:${y}:${width}:${height}:${String(source)}`),
    tint:(_buffer,width,height,first,second,third,fourth)=>
      calls.push(`tint:${width}:${height}:${first}:${second}:${third}:${fourth}`)
  });
  expect(calls.slice(0,9)).toEqual([
    'surface:7','buffer:76:3584','character:3',
    'copy:103:200:56:64:1',
    'buffer:3660:3584','character:4',
    'copy:104:200:56:64:2',
    'buffer:116:1408','copy:12:14:88:16:3'
  ]);
  expect(calls.filter(call=>call.startsWith('tint:'))).toHaveLength(2);
  expect(calls).toContain('copy:300:244:90:42:3');
  expect(calls).toContain('surface:8');
  expect(calls.filter(call=>call.startsWith('icon:'))).toHaveLength(15);
  expect(calls.filter(call=>call.startsWith('copy:0:0:48:48'))).toHaveLength(1);
  expect(calls.at(-1)).toBe('surface:0');
});
