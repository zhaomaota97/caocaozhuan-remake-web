import {describe,expect,it} from 'vitest';
import {
  NATIVE_BATTLEFIELD_RANGE_CELLS,nativeBattleCellOverlayLayers,
  nativeBattlefieldCellVisible,
  nativeBattleMarkerResourceOffset,
  nativeUpdateBattlefieldCursorCell,
  nativeInitializeBattlefieldRangeView,
  nativeMirrorBattlefieldEffectState,
  nativePrepareStrategyCursor,
  nativeRangeCursorContains,nativeRangeHatchMask,
  nativeResetBattlefieldRangeSelection,
  nativeSetBattlefieldOverlayMask
} from '../../src/native/functions/battlefieldRange';

function cells(mode:number,includeOrigin=false):number[]{
  const bytes=new Uint8Array(NATIVE_BATTLEFIELD_RANGE_CELLS);
  const viewBytes=new Uint8Array(0x1b88);
  nativePrepareStrategyCursor({
    bytes,viewBytes,width:20,height:20,mode,origin:10|(10<<8),includeOrigin
  });
  return Array.from(bytes.keys()).filter(index=>bytes[index]!==0);
}

function relative(cell:number):[number,number]{
  return [cell%20-10,Math.floor(cell/20)-10];
}

describe('native battlefield range cursor',()=>{
  it('preserves every 0x452898 shape branch',()=>{
    const counts=[4,8,8,20,36,8,12,16,36,4,400,0,24,40,12,20];
    for(let shape=0;shape<counts.length;shape++){
      expect(cells(shape),`shape ${shape}`).toHaveLength(counts[shape]!);
    }
  });

  it('uses the include-origin flag before dispatching the shape',()=>{
    const excluding=cells(0,false);
    const including=cells(0,true);
    expect(including).toHaveLength(excluding.length+1);
    expect(excluding).not.toContain(10*20+10);
    expect(including).toContain(10*20+10);
  });

  it('stores the 0x4539DC mode and packed origin in the shared view',()=>{
    const bytes=new Uint8Array(NATIVE_BATTLEFIELD_RANGE_CELLS).fill(1);
    const viewBytes=new Uint8Array(0x1b88);
    nativePrepareStrategyCursor({
      bytes,viewBytes,width:20,height:20,mode:0xab,
      origin:0x1234,includeOrigin:false
    });
    expect(viewBytes[0x1b85]).toBe(0xab);
    expect(viewBytes[0x1b86]).toBe(0x34);
    expect(viewBytes[0x1b87]).toBe(0x12);

    bytes.fill(1);
    nativePrepareStrategyCursor({
      bytes,viewBytes,width:20,height:20,mode:0xff,
      origin:0x5678,includeOrigin:true
    });
    expect(viewBytes[0x1b85]).toBe(0xff);
    expect(viewBytes[0x1b86]).toBe(0x78);
    expect(viewBytes[0x1b87]).toBe(0x56);
    expect(bytes.every(value=>value===0)).toBe(true);
  });

  it('keeps shape-specific cells rather than treating all shapes as radius one',()=>{
    expect(new Set(cells(2).map(relative).map(cell=>cell.join(',')))).toEqual(
      new Set([
        '-2,0','-1,-1','-1,1','0,-2','0,2',
        '1,-1','1,1','2,0'
      ])
    );
    expect(new Set(cells(7).map(relative).map(cell=>cell.join(',')))).toEqual(
      new Set([
        '-4,0','-3,-1','-3,1','-2,-2','-2,2',
        '-1,-3','-1,3','0,-4','0,4','1,-3',
        '1,3','2,-2','2,2','3,-1','3,1','4,0'
      ])
    );
    expect(cells(11)).toEqual([]);
    expect(cells(10)).toHaveLength(20*20);
  });

  it('preserves 0x451ECD cursor membership modes',()=>{
    const input={bytes:new Uint8Array(NATIVE_BATTLEFIELD_RANGE_CELLS),
      width:20,height:20,origin:10|(10<<8)};
    expect(nativeRangeCursorContains({...input,mode:1,x:10,y:12})).toBe(false);
    expect(nativeRangeCursorContains({...input,mode:1,x:10,y:11})).toBe(true);
    expect(nativeRangeCursorContains({...input,mode:1,x:12,y:12})).toBe(false);
    expect(nativeRangeCursorContains({...input,mode:2,x:12,y:12})).toBe(false);
    expect(nativeRangeCursorContains({...input,mode:2,x:11,y:11})).toBe(true);
    expect(nativeRangeCursorContains({...input,mode:3,x:12,y:10})).toBe(true);
    expect(nativeRangeCursorContains({...input,mode:3,x:12,y:12})).toBe(false);
    expect(nativeRangeCursorContains({...input,mode:0,x:10,y:10})).toBe(true);
    expect(nativeRangeCursorContains({...input,mode:255,x:10,y:10})).toBe(true);
  });

  it('caches and draws the fixed 0x451DBD alternating-pixel mask',()=>{
    const viewBytes=new Uint8Array(0x1b88);
    const calls:string[]=[];
    const callLog:Array<{address:string;args:unknown[]}>= [];
    const input={
      viewBytes,paletteIndex:0x28,
      destination:new Uint8Array(0),destinationY:0x1234,
      host:{call:(address:string,...args:unknown[])=>{
        calls.push(`call:${address}:${args.map(String).join(',')}`);
        callLog.push({address,args});
        return 0;
      }}
    };
    const mask=nativeRangeHatchMask(input);
    expect(viewBytes[0x6e]).toBe(0x28);
    expect(mask).toHaveLength(0x900);
    expect([...mask.subarray(0,16)]).toEqual([
      0x28,0,0x28,0,0x28,0,0x28,0,
      0x28,0,0x28,0,0x28,0,0x28,0
    ]);
    /*
    expect(calls).toEqual([
      'call:47d1f1:4,31,0',
      'call:47e09b:.,4660,48,48,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,40,0,...'
    ]);
    */
    expect(callLog[0]).toEqual({address:'47d1f1',args:[4,0x1f,0]});
    expect(callLog[1]?.address).toBe('47e09b');
    expect(callLog[1]?.args.slice(0,5)).toEqual([
      input.destination,0x1234,0x30,0x30,mask
    ]);
    viewBytes[0x126f]=1;
    nativeRangeHatchMask(input);
    expect(viewBytes[0x126f]).toBe(1);
    input.paletteIndex=0x29;
    const rebuilt=nativeRangeHatchMask(input);
    expect(viewBytes[0x126f]).toBe(0x29);
    expect(rebuilt[0]).toBe(0x29);
  });

  it('preserves every 0x452744 marker resource branch',()=>{
    expect(nativeBattleMarkerResourceOffset(0,0)).toBe(0x8bc0);
    expect(nativeBattleMarkerResourceOffset(0,3)).toBe(0xa6c0);
    expect(nativeBattleMarkerResourceOffset(0,4)).toBe(0x8bc0);
    expect(nativeBattleMarkerResourceOffset(1,0)).toBe(0xafc0);
    expect(nativeBattleMarkerResourceOffset(1,1)).toBe(0xb8c0);
    expect(nativeBattleMarkerResourceOffset(1,2)).toBe(0xafc0);
    expect(nativeBattleMarkerResourceOffset(2,0)).toBe(0x1b5e0);
    expect(nativeBattleMarkerResourceOffset(2,1)).toBe(0x1bee0);
    expect(nativeBattleMarkerResourceOffset(3,0)).toBe(0x1ec0);
    expect(nativeBattleMarkerResourceOffset(3,255)).toBe(0x1ec0);
    expect(nativeBattleMarkerResourceOffset(4,0)).toBeUndefined();
    expect(nativeBattleMarkerResourceOffset(255,3)).toBeUndefined();
  });

  it('preserves 0x451AB5 view fields and constrained dimensions',()=>{
    const state={bytes:new Uint8Array(0x1b90)};
    const data=new DataView(state.bytes.buffer);
    data.setInt32(0x2c,700,true);
    data.setInt32(0x30,500,true);
    nativeInitializeBattlefieldRangeView(
      state,0,0x38,640,400,20,32
    );
    expect(data.getInt32(0x00,true)).toBe(1);
    expect(data.getInt32(0x14,true)).toBe(640);
    expect(data.getInt32(0x18,true)).toBe(400);
    expect(data.getInt32(0x24,true)).toBe(700);
    expect(data.getInt32(0x28,true)).toBe(500);
    expect(data.getInt32(0x34,true)).toBe(960);
    expect(data.getInt32(0x38,true)).toBe(1536);
    expect(data.getInt32(0x3c,true)).toBe(0);
    expect(data.getInt32(0x40,true)).toBe(0x38);
    expect(state.bytes[0x1b85]).toBe(0xff);
    data.setInt32(0x2c,800,true);
    data.setInt32(0x30,400,true);
    nativeInitializeBattlefieldRangeView(
      state,1,2,640,400,20,32
    );
    expect(data.getInt32(0x24,true)).toBe(800);
    expect(data.getInt32(0x28,true)).toBe(400);
  });

  it('preserves 0x451CEA overlay-mask substitution and parity',()=>{
    const state={bytes:new Uint8Array(0x1b90)};
    nativeSetBattlefieldOverlayMask(state,0);
    expect(state.bytes[0x6d]).toBe(0);
    expect(state.bytes[0x96f]).toBe(0x1f);
    expect(state.bytes[0x970]).toBe(0);
    expect(state.bytes[0x971]).toBe(0x1f);
    nativeSetBattlefieldOverlayMask(state,0x2e);
    expect(state.bytes[0x6d]).toBe(0x2e);
    expect(state.bytes[0x96f]).toBe(0x2e);
  });

  it('reports the 0x453C17 exclusion rectangle through 0x453B6D',()=>{
    const state={bytes:new Uint8Array(0x1b90)};
    const data=new DataView(state.bytes.buffer);
    data.setInt32(0x50,1,true);
    state.bytes[0x44]=2;
    state.bytes[0x45]=3;
    state.bytes[0x46]=4;
    state.bytes[0x47]=5;
    expect(nativeBattlefieldCellVisible(state,95,143)).toBe(false);
    expect(nativeBattlefieldCellVisible(state,96,144)).toBe(true);
    expect(nativeBattlefieldCellVisible(state,287,383)).toBe(true);
    expect(nativeBattlefieldCellVisible(state,288,384)).toBe(false);
    data.setInt32(0x50,0,true);
    expect(nativeBattlefieldCellVisible(state,96,144)).toBe(false);
  });

  it('preserves 0x4544D3 hover-cell fields and zoom redraw regions',()=>{
    const state={bytes:new Uint8Array(0x1b90)};
    const data=new DataView(state.bytes.buffer);
    data.setInt32(0x04,96,true);
    data.setInt32(0x08,48,true);
    data.setInt32(0x14,480,true);
    data.setInt32(0x18,288,true);
    const calls:number[][]=[];
    expect(nativeUpdateBattlefieldCursorCell(
      state,{x:5,y:3},{drawRegion:(...region)=>calls.push(region)}
    )).toBe(true);
    expect([state.bytes[0x54],state.bytes[0x55]]).toEqual([3,2]);
    expect(calls).toEqual([[3,2,1,1]]);
    state.bytes[0x61]=2;
    nativeUpdateBattlefieldCursorCell(
      state,{x:5,y:3},{drawRegion:(...region)=>calls.push(region)}
    );
    expect(calls[1]).toEqual([2,1,3,3]);
    state.bytes[0x61]=3;
    nativeUpdateBattlefieldCursorCell(
      state,{x:5,y:3},{drawRegion:(...region)=>calls.push(region)}
    );
    expect(calls[2]).toEqual([1,0,5,5]);
    expect(nativeUpdateBattlefieldCursorCell(
      state,{x:1,y:2},{drawRegion:()=>{}}
    )).toBe(false);
  });

  it('preserves 0x453EA8 preparation and effect dword mirrors',()=>{
    const state={bytes:new Uint8Array(0x1b90)};
    const effect={bytes:new Uint8Array(0x20)};
    new DataView(effect.bytes.buffer).setUint32(0x18,0x11223344,true);
    new DataView(effect.bytes.buffer).setUint32(0x1c,0x55667788,true);
    const calls:string[]=[];
    nativeMirrorBattlefieldEffectState(state,effect,()=>calls.push('prepare'));
    const view=new DataView(state.bytes.buffer);
    expect(calls).toEqual(['prepare']);
    expect(view.getUint32(0x1b70,true)).toBe(0x11223344);
    expect(view.getUint32(0x1b74,true)).toBe(0x55667788);
  });

  it('preserves 0x453A40 range reset and selected-cell branches',()=>{
    const view={bytes:new Uint8Array(0x1b90)};
    const cursor=new Uint8Array(NATIVE_BATTLEFIELD_RANGE_CELLS).fill(7);
    nativeResetBattlefieldRangeSelection(
      {view,cursor,actor:{x:3,y:2},mapWidth:20,mapHeight:32},4
    );
    expect(view.bytes[0x1b85]).toBe(0);
    expect(cursor[2*20+3]).toBe(1);
    expect(cursor[0]).toBe(0);
    cursor.fill(9);
    nativeResetBattlefieldRangeSelection(
      {view,cursor,mapWidth:20,mapHeight:32},0xff
    );
    expect(view.bytes[0x1b85]).toBe(0xff);
    expect([...cursor]).toEqual(new Array(NATIVE_BATTLEFIELD_RANGE_CELLS).fill(0));
    cursor.fill(9);
    nativeResetBattlefieldRangeSelection(
      {view,cursor,actor:{x:0xff,y:0xff},mapWidth:20,mapHeight:32},5
    );
    expect([...cursor]).toEqual(new Array(NATIVE_BATTLEFIELD_RANGE_CELLS).fill(0));
  });

  it('preserves 0x45218F range layer selection and draw order',()=>{
    expect(nativeBattleCellOverlayLayers({
      movementCell:2,movementContext0x64:1,manualMovement0x68:0,
      attackCell:1,attackKind:'attack'
    })).toEqual([
      {kind:'movement-hatch',paletteIndex:0x3c},
      {kind:'attack-mark',resourceOffset:0x0cc0}
    ]);
    expect(nativeBattleCellOverlayLayers({
      movementCell:2,movementContext0x64:1,manualMovement0x68:0,
      attackCell:1,attackKind:'move'
    })).toEqual([
      {kind:'movement-hatch',paletteIndex:0x3c},
      {kind:'attack-mark',resourceOffset:0x0cc0}
    ]);
    expect(nativeBattleCellOverlayLayers({
      movementCell:0,movementContext0x64:0,manualMovement0x68:1,
      attackCell:0,attackKind:'attack'
    })).toEqual([{kind:'movement-hatch',paletteIndex:0x5a}]);
    expect(nativeBattleCellOverlayLayers({
      movementCell:0xff,movementContext0x64:0,manualMovement0x68:0,
      attackCell:1,attackKind:'strategy'
    })).toEqual([{kind:'strategy-hatch',paletteIndex:0x28}]);
    expect(nativeBattleCellOverlayLayers({
      movementCell:0xff,movementContext0x64:0,manualMovement0x68:0,
      attackCell:1,attackKind:'move'
    })).toEqual([{kind:'strategy-hatch',paletteIndex:0x28}]);
    expect(nativeBattleCellOverlayLayers({
      movementCell:2,movementContext0x64:0,manualMovement0x68:0,
      attackCell:1,attackKind:'attack'
    })).toEqual([{kind:'strategy-hatch',paletteIndex:0x28}]);
    expect(nativeBattleCellOverlayLayers({
      movementCell:2,movementContext0x64:1,manualMovement0x68:1,
      attackCell:1,attackKind:'attack'
    })[0]).toEqual({kind:'movement-hatch',paletteIndex:0x3c});
  });
});
