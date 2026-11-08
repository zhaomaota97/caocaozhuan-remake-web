import {describe,expect,it} from 'vitest';
import {
  nativeRefreshBattleName449e52,
  nativeRefreshBattleNameSurface449ea4
} from '../../src/native/functions/battleHud';

describe('native battle-name refresh',()=>{
  it('copies the indexed IMSG block into the separate name buffer',()=>{
    const block=new Uint8Array(201).fill(0x41);
    block[0]=0xce;
    block[1]=0xd2;
    block[2]=0;
    const state={
      index:Uint8Array.of(3),
      name:new Uint8Array(0x16).fill(0xaa)
    };
    let requested=-1;
    nativeRefreshBattleName449e52(state,{
      messageBlock:index=>{
        requested=index;
        return block;
      }
    });
    expect(requested).toBe(0xfd);
    expect(Array.from(state.name)).toEqual([
      0xce,0xd2,0,...new Array(0x13).fill(0x41)
    ]);
  });

  it('does not copy scenario indexes at or above 0x3A',()=>{
    const state={
      index:Uint8Array.of(0x3a),
      name:new Uint8Array(0x16).fill(0xaa)
    };
    let reads=0;
    nativeRefreshBattleName449e52(state,{
      messageBlock:()=>{
        reads++;
        return new Uint8Array(201);
      }
    });
    expect(reads).toBe(0);
    expect(state.name.every(value=>value===0xaa)).toBe(true);
  });

  it('wraps the 0x47622D map-name surface draw in one presentation frame',()=>{
    const calls:string[]=[];
    const name=Uint8Array.of(0xce,0xd2,0);
    const frame={depth:0};
    nativeRefreshBattleNameSurface449ea4({
      index:Uint8Array.of(0),name
    },frame,{
      beginLayer:()=>calls.push('layer:begin'),
      endLayer:()=>calls.push('layer:end'),
      mapName:bytes=>{
        calls.push(`name:${Array.from(bytes).join(',')}`);
        return 'map';
      },
      paint:{
        surfaceWidth:0x140,surfaceHeight:0xc8,
        selectSurface:index=>calls.push(`surface:${index}`),
        beginDrawing:()=>calls.push('drawing:begin'),
        setRenderMode:mode=>calls.push(`mode:${mode}`),
        setPattern:(pitch,rows)=>calls.push(`pattern:${pitch}:${rows}`),
        fillRectangle:(x,y,width,height,operation)=>
          calls.push(`fill:${x}:${y}:${width}:${height}:${operation}`),
        setInk:(foreground,first,second)=>
          calls.push(`ink:${foreground}:${first}:${second}`),
        measureText:()=>2,
        setTextRed:value=>calls.push(`red:${value}`),
        setTextGreen:value=>calls.push(`green:${value}`),
        setTextBlue:value=>calls.push(`blue:${value}`),
        moveText:(x,y)=>calls.push(`move:${x}:${y}`),
        drawText:text=>calls.push(`text:${text}`),
        mulDiv:()=>0,
        endDrawing:()=>calls.push('drawing:end')
      }
    });
    expect(frame.depth).toBe(0);
    expect(calls.slice(0,4)).toEqual([
      'layer:begin','name:206,210,0','surface:18','drawing:begin'
    ]);
    expect(calls.slice(-4)).toEqual([
      'text:map','drawing:end','surface:0','layer:end'
    ]);
    expect(calls.at(-1)).toBe('layer:end');
  });
});
