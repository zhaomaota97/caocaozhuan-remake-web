import {describe,expect,it} from 'vitest';
import {
  nativeEexTerrainCommand,nativeTerrainOverlayRestore,
  nativeTerrainOverlaySet,type NativeTerrainOverlayHost
} from '../../src/native/script/terrainCommands';
import {NativeSoundState} from '../../src/native/functions/sound';

function gateContainer():Uint8Array{
  const size=9*0x240+0x900;
  const dataOffset=0x200;
  const bytes=new Uint8Array(dataOffset+2*size);
  const view=new DataView(bytes.buffer);
  for(let index=0;index<2;index++){
    const header=0x110+index*0x0c;
    const offset=dataOffset+index*size;
    view.setUint32(header,size);
    view.setUint32(header+4,size);
    view.setUint32(header+8,offset);
    bytes.fill(index===0?3:4,offset,offset+size);
  }
  return bytes;
}

function overlayHost(){
  const calls:string[]=[];
  const tiles=Array.from({length:9},()=>new Uint8Array(0x900));
  const soundLog:string[]=[];
  const sound=new NativeSoundState({
    stop:()=>soundLog.push('stop'),
    play:(id,flags)=>{
      soundLog.push(`${id}:${flags}`);
      return true;
    },
    wait:ticks=>soundLog.push(`sound-wait:${ticks}`)
  },{bytes:Uint8Array.of(0,0x10)});
  const host:NativeTerrainOverlayHost={
    overlayRecords:new Uint8Array(0xfa*5).fill(0xff),
    overlayMap:new Uint8Array(9).fill(9),
    tokenMap:new Uint8Array(9).fill(0xff),
    view:{
      bytes:new Uint8Array(0x70),x:0,y:0,width:0x280,height:0x1b8,
      cellWidth:0x280,cellHeight:0x1b8
    },
    width:3,height:3,mapWidth:3,mapHeight:3,
    mapTile:index=>tiles[index]!,
    loadGateContainer:()=>gateContainer(),
    closeHandle:()=>true,
    sound,
    inputFlags:{bytes:new Uint8Array(2)},
    draw:{drawBattlefield:(x,y,width,height)=>{
      calls.push(`draw:${x}:${y}:${width}:${height}`);
    }},
    waitTicks:ticks=>calls.push(`wait:${ticks}`)
  };
  return{host,calls,tiles,soundLog};
}

describe('native terrain overlay commands',()=>{
  it('maps native terrain token values and restore actions',()=>{
    expect(nativeEexTerrainCommand([0,0,8,17,23,0,1]))
      .toEqual({kind:'set',x:17,y:23,token:0,replacement:0x1a});
    expect(nativeEexTerrainCommand([2,0,8,17,23,0,1]))
      .toEqual({kind:'set',x:17,y:23,token:2,replacement:0x1b});
    expect(nativeEexTerrainCommand([8,0,17,17,23,0,1]))
      .toEqual({kind:'set',x:17,y:23,token:8,replacement:17});
    expect(nativeEexTerrainCommand([8,1,16,17,23,0,0]))
      .toEqual({kind:'restore',x:17,y:23,token:8});
  });

  it('sets and restores a single-cell native terrain overlay',()=>{
    const {host,calls,soundLog}=overlayHost();
    expect(nativeTerrainOverlaySet(1,1,8,0,0,0,host)).toEqual({
      kind:'set',x:1,y:1,token:0,replacement:0x1a
    });
    expect([...host.overlayRecords.slice(0,5)]).toEqual([1,1,0x1a,9,0]);
    expect(host.overlayMap[4]).toBe(0x1a);
    expect(host.tokenMap[4]).toBe(0);
    expect(calls).toEqual(['draw:1:1:1:1','wait:1']);
    expect(soundLog).toContain('19:3');

    calls.length=0;
    expect(nativeTerrainOverlayRestore(1,1,0,0,host)).toEqual({
      kind:'restore',x:1,y:1,token:0
    });
    expect(calls).toEqual(['draw:1:1:1:1']);
    expect(host.overlayMap[4]).toBe(9);
    expect([...host.overlayRecords.slice(0,5)]).toEqual([
      0xff,0xff,0xff,0xff,0xff
    ]);
  });

  it('loads GATE.E5, composes nine tiles and draws both 3x3 passes',()=>{
    const {host,calls,tiles,soundLog}=overlayHost();
    nativeTerrainOverlaySet(1,1,0x0c,4,0,0,host);
    expect(calls).toEqual(['draw:0:0:3:3']);
    expect(tiles.every(tile=>tile[0]===3&&tile[0x8ff]===3)).toBe(true);
    expect(soundLog).toContain('16:3');
    expect([...host.overlayRecords.slice(0,5)]).toEqual([1,1,0x0c,9,4]);

    calls.length=0;
    nativeTerrainOverlayRestore(1,1,4,0,host);
    expect(calls).toEqual(['draw:0:0:3:3']);
    expect(tiles.every(tile=>tile[0]===4&&tile[0x8ff]===4)).toBe(true);
    expect(host.overlayMap[4]).toBe(9);
    expect([...host.overlayRecords.slice(0,5)]).toEqual([
      0xff,0xff,0xff,0xff,0xff
    ]);
  });
});
