import {describe,expect,it} from 'vitest';
import {
  NATIVE_BATTLEFIELD_RANGE_CELLS,nativeBattleCellOverlayLayers,
  nativeBattleMarkerResourceOffset,
  nativePrepareStrategyCursor,
  nativeRangeCursorContains,nativeRangeHatchMask
} from '../../src/native/functions/battlefieldRange';

function cells(mode:number,includeOrigin=false):number[]{
  const bytes=new Uint8Array(NATIVE_BATTLEFIELD_RANGE_CELLS);
  nativePrepareStrategyCursor({
    bytes,width:20,height:20,mode,origin:10|(10<<8),includeOrigin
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

  it('builds the 0x451DBD alternating-pixel mask',()=>{
    const mask=nativeRangeHatchMask({size:4,paletteIndex:0x28});
    expect([...mask]).toEqual([
      0x28,0,0x28,0,
      0,0x28,0,0x28,
      0x28,0,0x28,0,
      0,0x28,0,0x28
    ]);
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

  it('preserves 0x45218F range layer selection and draw order',()=>{
    expect(nativeBattleCellOverlayLayers({
      movementCell:2,movementContext0x64:1,manualMovement0x68:0,
      attackCell:1,attackKind:'attack'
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
    })).toEqual([]);
    expect(nativeBattleCellOverlayLayers({
      movementCell:2,movementContext0x64:0,manualMovement0x68:0,
      attackCell:1,attackKind:'attack'
    })).toEqual([]);
    expect(nativeBattleCellOverlayLayers({
      movementCell:2,movementContext0x64:1,manualMovement0x68:1,
      attackCell:1,attackKind:'attack'
    })[0]).toEqual({kind:'movement-hatch',paletteIndex:0x3c});
  });
});
