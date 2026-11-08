import {describe,expect,it} from 'vitest';
import {nativePlaceBattleUnit4591a1}
  from '../../src/native/functions/unitPlacement';
import type {NativeBattleViewState}
  from '../../src/native/functions/battleView';
import {NativeSoundState}
  from '../../src/native/functions/sound';

function actor(unitId:number,status:number){
  const bytes=new Uint8Array(0x24);
  new DataView(bytes.buffer).setUint32(0,unitId,true);
  bytes[0x0c]=status;
  bytes[4]=0x21;
  return {bytes};
}

function host(actorRecord:{bytes:Uint8Array},transition:number){
  const configs=Array.from({length:0x73},()=>({
    bytes:new Uint8Array(0x40)
  }));
  new DataView(configs[2]!.bytes.buffer).setUint32(0,10,true);
  const viewBytes=new Uint8Array(0x1b90);
  const viewData=new DataView(viewBytes.buffer);
  viewData.setUint32(0x14,4*0x30,true);
  viewData.setUint32(0x18,4*0x30,true);
  viewData.setUint32(0x34,4*0x30,true);
  viewData.setUint32(0x38,4*0x30,true);
  const view:NativeBattleViewState={
    bytes:viewBytes,x:0,y:0,width:4,height:4,
    cellWidth:4*0x30,cellHeight:4*0x30
  };
  const calls:string[]=[];
  const overlays:unknown[][]=[];
  let now=0;
  const sound=new NativeSoundState({
    stop:()=>calls.push('sound-stop'),
    play:(id)=>{
      calls.push(`sound:${id}`);
      return true;
    },
    wait:()=>{}
  },{bytes:Uint8Array.of(0,0x10,0,0)});
  return {
    battleRecords:[actorRecord],calls,configs,overlays,
    configRecord:(pointer:number)=>{
      const slot=Math.trunc((pointer-0x492f90-0x2044)/0x40);
      calls.push(`config:${slot}`);
      return configs[slot]!;
    },
    view,mapWidth:10,mapHeight:10,sound,
    resource:(offset:number)=>{
      calls.push(`resource:${offset}`);
      return new Uint8Array(0x900);
    },
    timer:{value:0},nowMs:()=>now+=100,
    pump:()=>calls.push('pump'),
    beginDrawing:()=>calls.push('tile-begin'),
    endDrawing:()=>calls.push('tile-end'),
    tileAt:(offset:number)=>{
      calls.push(`tile:${offset}`);
      return 'tile';
    },
    drawTile:(_source:unknown,x:number,y:number,width:number,height:number)=>
      calls.push(`draw-tile:${x}:${y}:${width}:${height}`),
    drawCells:(x:number,y:number,width:number,height:number)=>
      calls.push(`cells:${x}:${y}:${width}:${height}`),
    showCameraStep:(step:{x:number;y:number})=>{
      calls.push(`camera:${step.x}:${step.y}`);
    },
    removeFromRoster:(unitId:number)=>
      calls.push(`remove:${unitId}`),
    call:(address:string,...args:unknown[])=>{
      calls.push(address);
      if(address==='45137c')overlays.push(args);
      if(address==='4573c1')return transition;
      if(address==='44274c'){
        actorRecord.bytes[6]=3;
        actorRecord.bytes[7]=4;
      }
      return 0;
    }
  };
}

describe('native battle unit placement',()=>{
  it('takes the direct camera/cell branch and removes the roster entry',async()=>{
    const record=actor(10,3);
    const base=host(record,0);
    expect(await nativePlaceBattleUnit4591a1(10,3,4,2,base)).toBe(1);
    expect(new DataView(base.configs[2]!.bytes.buffer)
      .getUint32(8,true)).toBe(0x40);
    expect(base.calls).toContain('44274c');
    expect(base.calls).toContain('sound:15');
    expect(base.calls).toContain('44a88a');
    expect(base.calls.some(call=>call.startsWith('camera:'))).toBe(true);
    expect(base.calls.at(-1)).toBe('remove:10');
  });

  it('runs twelve transition slices in native order',async()=>{
    const record=actor(10,3);
    const base=host(record,1);
    expect(await nativePlaceBattleUnit4591a1(10,3,4,1,base)).toBe(1);
    expect(base.calls.filter(call=>call==='45137c')).toHaveLength(12);
    expect(base.overlays[0]?.slice(0,5)).toEqual([
      2*0x30,(4-2)*0x30+0x38,0x30,0x30,0x21
    ]);
    expect(base.calls.filter(call=>call==='41e5db')).toHaveLength(13);
    expect(base.calls.filter(call=>call==='41e5f6')).toHaveLength(13);
    expect(base.calls.filter(call=>call.startsWith('draw-tile:')))
      .toHaveLength(12);
    expect(base.calls).toContain('sound:42');
    expect(base.calls.some(call=>call.startsWith('camera:'))).toBe(true);
    expect(base.calls.at(-1)).toBe('remove:10');
  });

  it('does not remove a non-battle actor from the roster',async()=>{
    const record=actor(10,1);
    const base=host(record,0);
    expect(await nativePlaceBattleUnit4591a1(10,3,4,0,base)).toBe(1);
    expect(base.calls.at(-1)).toBe('remove:10');
    expect(base.calls).not.toContain('44274c');
  });
});
