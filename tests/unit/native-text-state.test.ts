import {expect,it} from 'vitest';
import {
  createNativeTextState,nativeProcessTextByte,
  nativeProcessCenteredTextString,nativeProcessTextString,
  nativeProcessTextStringNested,
  nativeTextMoveToXY,nativeTextNewLine,nativeTextSetLineX,
  nativeTextSetX,nativeTextSetY,
  type NativeTextStateHost
} from '../../src/native/functions/textState';

function integer(state:ReturnType<typeof createNativeTextState>,offset:number):number{
  return new DataView(state.bytes.buffer).getInt32(offset,true);
}

function setInteger(
  state:ReturnType<typeof createNativeTextState>,offset:number,value:number
):void{
  new DataView(state.bytes.buffer).setInt32(offset,value,true);
}

function host(calls:string[]):NativeTextStateHost{
  return {
    nativePaceAnimatedFrameCount:value=>calls.push(`pace:${value}`),
    drawGlyph:input=>{
      calls.push(
        `glyph:${input.code.toString(16)}:${input.x}:${input.y}`
        +`:${input.foreground}:${input.green}:${input.blue}`
      );
      return 0;
    }
  };
}

it('preserves native text wrapping and newline cursor state',()=>{
  const state=createNativeTextState();
  setInteger(state,0xc,0);
  setInteger(state,0x10,100);
  setInteger(state,0x14,0);
  setInteger(state,0x18,100);
  setInteger(state,0x1c,10);
  state.bytes[0x24]=16;
  nativeTextSetX(state,123);
  nativeTextSetLineX(state,45);
  nativeTextSetY(state,40);
  expect([integer(state,4),integer(state,8),integer(state,0x1c)])
    .toEqual([22,40,45]);
  nativeTextNewLine(state);
  expect([integer(state,4),integer(state,8)]).toEqual([45,56]);
});

it('moves the native rectangle through 0x40EB54 before 0x40EB97',()=>{
  const state=createNativeTextState();
  setInteger(state,0xc,2);
  setInteger(state,0x10,6);
  setInteger(state,0x14,3);
  setInteger(state,0x18,20);
  nativeTextMoveToXY(state,7,4);
  expect([integer(state,4),integer(state,8)]).toEqual([4,7]);
});

it('parses native ESC coordinate and color sub-states',()=>{
  const calls:string[]=[];
  const state=createNativeTextState();
  setInteger(state,0xc,0);
  setInteger(state,0x10,100);
  setInteger(state,0x14,0);
  setInteger(state,0x18,200);
  for(const value of [0x1b,0x3d,0x30,0x41])nativeProcessTextByte(state,value,host(calls));
  expect(integer(state,4)).toBe(33);
  expect(integer(state,8)).toBe(128);
  expect(integer(state,0x3c)).toBe(0);
  for(const value of [0x1b,0x43,0x41])nativeProcessTextByte(state,value,host(calls));
  for(const value of [0x1b,0x42,0x35])nativeProcessTextByte(state,value,host(calls));
  for(const value of [0x1b,0x4d,0x33])nativeProcessTextByte(state,value,host(calls));
  expect([...state.bytes.slice(0,3)]).toEqual([3,10,5]);
  expect(integer(state,0x20)).toBe(0);
});

it('processes ASCII, CR/LF and DBCS glyphs with native advances',()=>{
  const calls:string[]=[];
  const state=createNativeTextState();
  setInteger(state,0xc,0);
  setInteger(state,0x10,100);
  setInteger(state,0x18,100);
  setInteger(state,0x1c,7);
  state.bytes[0x24]=16;
  nativeProcessTextByte(state,0x41,host(calls));
  expect(integer(state,4)).toBe(1);
  nativeProcessTextByte(state,13,host(calls));
  expect(integer(state,4)).toBe(7);
  nativeProcessTextByte(state,10,host(calls));
  expect(integer(state,8)).toBe(16);
  nativeProcessTextByte(state,0x81,host(calls));
  expect(state.bytes[0x25]).toBe(0x81);
  nativeProcessTextByte(state,0x40,host(calls));
  expect(integer(state,4)).toBe(9);
  expect(calls).toEqual([
    'glyph:41:0:0:0:0:0','glyph:8140:7:16:0:0:0'
  ]);
});

it('preserves ESC shadow, line-origin and animation-wait branches',()=>{
  const calls:string[]=[];
  const state=createNativeTextState();
  setInteger(state,0xc,0);
  setInteger(state,0x10,100);
  for(const value of [0x1b,0x46,0x41])nativeProcessTextByte(state,value,host(calls));
  expect(integer(state,0x20)).toBe(10);
  for(const value of [0x1b,0x47,0x32])nativeProcessTextByte(state,value,host(calls));
  expect(integer(state,0x34)).toBe(2);
  for(const value of [0x1b,0x52,0x21])nativeProcessTextByte(state,value,host(calls));
  expect(integer(state,0x1c)).toBe(1);
  for(const value of [0x1b,0x57])nativeProcessTextByte(state,value,host(calls));
  expect(calls).toEqual(['pace:1']);
});

it('processes NUL-terminated strings and centers by native byte length',()=>{
  const calls:string[]=[];
  const state=createNativeTextState();
  setInteger(state,0xc,0);
  setInteger(state,0x10,100);
  setInteger(state,0x18,100);
  setInteger(state,0x1c,0);
  state.bytes[0x24]=16;
  nativeProcessTextString(state,Uint8Array.from([0x41,0,0x42]),host(calls));
  expect(calls).toEqual(['glyph:41:0:0:0:0:0']);
  setInteger(state,4,10);
  nativeProcessCenteredTextString(
    state,10,Uint8Array.from([0x41,0x42,0x43,0x44]),host(calls)
  );
  expect(calls.slice(1)).toEqual([
    'glyph:41:13:0:0:0:0',
    'glyph:42:14:0:0:0:0',
    'glyph:43:15:0:0:0:0',
    'glyph:44:16:0:0:0:0'
  ]);
});

it('preserves the 0x40FA1A nested entry ordering',()=>{
  const order:string[]=[];
  const textHost=host([]);
  const state=createNativeTextState();
  setInteger(state,0x10,100);
  nativeProcessTextStringNested(
    state,Uint8Array.from([0x41]),textHost,{
      begin:()=>order.push('begin'),
      end:()=>order.push('end')
    }
  );
  expect(order).toEqual(['begin','end']);
});
