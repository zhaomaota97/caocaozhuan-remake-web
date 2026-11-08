import {describe,expect,it} from 'vitest';
import {
  NATIVE_STRATEGY_COLUMN_LABELS,
  NATIVE_UNIT_INFO_STRATEGY_COLUMN_LABELS,
  NATIVE_UNIT_INFO_STRATEGY_COLUMN_TYPES,
  nativeEffectDefinition,nativeEffectRecord,nativeLearnedEffects,
  nativeInstallStrategyListColumns,nativeLearnedStrategies,
  nativeLayoutStrategyPopup,nativePaintStrategyListRow,
  nativeStrategyColumnWidth,nativeStrategyCostAvailable,
  nativeStrategyEffectLabel,nativeStrategyEffectType
} from '../../src/native/functions/effectTable';

describe('native effect table',()=>{
  it('uses the native strategy-list columns and effect labels',()=>{
    expect(NATIVE_STRATEGY_COLUMN_LABELS)
      .toEqual(['\u7b56\u7565\u540d\u3000','\u6548\u679c','MP']);
    const strategy=nativeLearnedStrategies(0,1)[0]!;
    const effectType=nativeStrategyEffectType(strategy.definition);
    expect(effectType).toBe(3);
    expect(nativeStrategyEffectLabel(effectType)).toBe('攻击(风)');
  });

  it('keeps resource-200 on its native two-column controller types',()=>{
    expect(NATIVE_UNIT_INFO_STRATEGY_COLUMN_TYPES).toEqual([0,2]);
    expect(NATIVE_UNIT_INFO_STRATEGY_COLUMN_LABELS)
      .toEqual(['\u7b56\u7565\u540d','MP']);
  });

  it('preserves 0x465453 strategy column requested widths',()=>{
    const measured:string[]=[];
    const host={measureText:(text:string)=>{
      measured.push(text);
      return text===NATIVE_STRATEGY_COLUMN_LABELS[0]?53:
        text==='\u80fd\u529b\u4e0a\u5347'?53:14;
    }};
    expect([0,1,2,3].map(type=>nativeStrategyColumnWidth(type,host)))
      .toEqual([75,65,26,0]);
    expect(measured).toEqual([
      '\u7b56\u7565\u540d\u3000','\u80fd\u529b\u4e0a\u5347','99'
    ]);
  });

  it('preserves 0x4654E1 column install, fit and first-row order',()=>{
    const calls:string[]=[];
    const record={bytes:new Uint8Array(0x15)};
    record.bytes[0x14]=3;
    nativeInstallStrategyListColumns(record,[0,1,2],{
      setColumn:(index,label,flags)=>
        calls.push(`column:${index}:${label}:${flags}`),
      fitColumnWidths:()=>calls.push('fit'),
      selectFirstRow:()=>calls.push('select')
    });
    expect(calls).toEqual([
      'column:0:策略名:0','column:1:能力上升:2',
      'column:2:99:1','fit','select'
    ]);
    expect(()=>nativeInstallStrategyListColumns(record,[0,3,2],{
      setColumn:()=>{},fitColumnWidths:()=>{},selectFirstRow:()=>{}
    })).toThrow('Unsupported native strategy column type 3');
  });

  it('preserves 0x4659F9 slot and MP affordability boundaries',()=>{
    expect(nativeStrategyCostAvailable(-1,0,30)).toBe(false);
    expect(nativeStrategyCostAvailable(0,30,30)).toBe(true);
    expect(nativeStrategyCostAvailable(1,31,30)).toBe(false);
    expect(nativeStrategyCostAvailable(2,48,50)).toBe(true);
  });

  it('preserves 0x4655E5 row cell order, icon offset and cost color',()=>{
    const calls:string[]=[];
    nativePaintStrategyListRow({
      rowRect:{left:0,top:0,right:0,bottom:16},
      columnTypes:[0,1,2],columnWidths:[95,104,38],
      columnStates:[0,1,2],iconIndex:3,name:'旋风',
      effectText:'攻击(风)',cost:6,costEnabled:false
    },{
      prepareRow:()=>calls.push('prepare'),
      cellState:column=>column,
      drawImage:(index,x,y,style)=>
        calls.push(`image:${index}:${x}:${y}:${style}`),
      drawText:(column,text,rect,style,color)=>
        calls.push(
          `text:${column}:${text}:${rect.left}:${rect.right}:${style}:${color}`
        )
    });
    expect(calls).toEqual([
      'prepare','image:3:1:0:1',
      'text:0:旋风:17:90:32804:undefined',
      'text:1:攻击(风):95:194:32806:undefined',
      'text:2:6:199:232:32805:128'
    ]);
  });

  it('preserves 0x465FF9 row sizing and actor-relative placement',()=>{
    const input={
      view:{originX:0,originY:56,cameraX:0,cameraY:0,width:960,height:776},
      actor:{x:8,y:9},itemHeight:16,itemTop:0,
      list:{width:239,height:240},window:{width:248,height:293},
      cancel:{x:165,y:264,width:75,height:21}
    };
    expect(nativeLayoutStrategyPopup({...input,rowCount:1})).toEqual({
      rows:5,scroll:false,
      window:{x:448,y:445,width:248,height:135},
      list:{width:239,height:82},
      cancel:{x:165,y:106,width:75,height:21}
    });
    expect(nativeLayoutStrategyPopup({...input,rowCount:68})).toEqual({
      rows:25,scroll:true,
      window:{x:448,y:285,width:232,height:455},
      list:{width:223,height:402},
      cancel:{x:149,y:426,width:75,height:21}
    });
  });

  it('retains every runtime effect geometry, relation and cost field',()=>{
    expect(nativeEffectRecord(0)).toMatchObject({
      effectId:0,relation:0,targetShape:13,effectShape:0,cost:6
    });
    expect(nativeEffectRecord(39)).toMatchObject({
      effectId:39,relation:1,targetShape:13,effectShape:0,cost:6
    });
    expect(nativeEffectRecord(255)).toBeUndefined();
  });

  it('resolves class learning by native effect id and level threshold',()=>{
    expect(nativeLearnedEffects(24,1).map(row=>row.effectId)).toEqual([0]);
    expect(nativeLearnedEffects(24,5).map(row=>row.effectId)).toEqual([0,15,61]);
    expect(nativeLearnedEffects(30,5).map(row=>row.effectId)).toEqual([23,25,33]);
    expect(nativeLearnedEffects(40,99)).toEqual([]);
  });

  it('restores every captured 70-byte native effect definition',()=>{
    for(let effectId=0;effectId<73;effectId++){
      expect(nativeEffectDefinition(effectId)?.bytes).toHaveLength(70);
    }
    expect(nativeEffectDefinition(10)?.bytes.slice(0x0b,0x0f)).toEqual(
      Uint8Array.from([0,13,0,6])
    );
    expect(nativeEffectDefinition(73)).toBeUndefined();
  });

  it('resolves the first class strategy with its complete native definition',()=>{
    const strategies=nativeLearnedStrategies(0,1);
    expect(strategies.map(row=>[row.effectId,row.name])).toEqual([[10,'旋风']]);
    expect(strategies[0].definition.bytes).toHaveLength(70);
    expect(strategies[0].definition.bytes.slice(0x0b,0x0f))
      .toEqual(Uint8Array.from([0,13,0,6]));
    expect(nativeLearnedStrategies(40,99)).toEqual([]);
  });
});
