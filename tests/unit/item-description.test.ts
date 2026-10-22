import {expect,it} from 'vitest';
import {
  ITEM_CATEGORY_LABELS_48BC20,ITEM_REFERENCE_IDS,
  nativeItemDescription40c02f,nativeItemThresholdAverage40c14f,
  nativeRefreshItemDetail40c843
} from '../../src/native/functions/itemDescription';
import type {NativeGameRng} from '../../src/native/functions/rng';

function itemDefinition(){
  return {bytes:new Uint8Array(0x48)};
}

it('preserves the captured 0x40C02F twenty-one-entry table',()=>{
  expect(ITEM_REFERENCE_IDS).toEqual([
    0,1,2,3,6,7,9,0x0d,0x0f,0x10,0x11,
    0x21,0x22,0x24,0x39,0x54,0x5f,0x6c,0x6d,0x77,0x20
  ]);
});

it('uses a direct 0x40C02F message id and translates backslash-n',()=>{
  const output=new Uint8Array(8);
  const requested:number[]=[];
  nativeItemDescription40c02f(
    output,2,{bounded:()=>2} as unknown as NativeGameRng,{
      itemDefinition:()=>itemDefinition(),
      messageBlock:(index)=>{
        requested.push(index);
        return Uint8Array.from([0x41,0x5c,0x6e,0x42,0]);
      }
    }
  );
  expect(requested).toEqual([702]);
  expect([...output.slice(0,4)]).toEqual([0x41,10,0x42,0]);
});

it('computes the 0x40C02F fallback id from byte +0x26 and bounded RNG',()=>{
  const definition=itemDefinition();
  definition.bytes[0x26]=2;
  const output=new Uint8Array(8);
  let requested=0;
  nativeItemDescription40c02f(
    output,99,{bounded:(bound:number)=>{
      expect(bound).toBe(3);return 2;
    }} as unknown as NativeGameRng,{
      itemDefinition:()=>definition,
      messageBlock:(index)=>{
        requested=index;return Uint8Array.from([0x43,0]);
      }
    }
  );
  expect(requested).toBe(729);
  expect(output[0]).toBe(0x43);
});

it('preserves the 0x40C14F bubble-sort temporary in the average',()=>{
  const definitions=Array.from({length:0x1a},itemDefinition);
  for(const definition of definitions)definition.bytes.fill(1);
  definitions[0]!.bytes[0x2a]=0;
  definitions[0]!.bytes[0x2c]=1;
  definitions[1]!.bytes[0x2a]=0;
  definitions[1]!.bytes[0x2c]=4;
  expect(nativeItemThresholdAverage40c14f({
    itemDefinition:(index)=>definitions[index]!
  })).toBe(3);
});

it('returns one for an empty 0x40C14F candidate set',()=>{
  expect(nativeItemThresholdAverage40c14f({
    itemDefinition:()=>({bytes:new Uint8Array(0x48).fill(1)})
  })).toBe(1);
});

it('preserves the captured 0x40C843 category label table',()=>{
  expect(ITEM_CATEGORY_LABELS_48BC20.map(value=>[...value])).toEqual([
    [189,163],[199,185],[185,173],[185,247],[197,218,179,181],
    [201,200],[177,166,189,163],[238,248,188,215],
    [210,194,183,254],[184,168,214,250],[181,192,190,223]
  ]);
});

it('refreshes 0x40C843 text, numbers and movement controls in order',()=>{
  const definition={bytes:new Uint8Array(0x48)};
  definition.bytes[0x11]=1;
  definition.bytes[0x12]=0xfe;
  definition.bytes[0x17]=3;
  const events:string[]=[];
  const ability=Array.from({length:0x26},()=>({
    bytes:new Uint8Array(0x1b)
  }));
  for(const record of ability)record.bytes[10]=1;
  const logText=(control:number,text:Uint8Array|string)=>{
    if(typeof text==='string'){
      events.push(`text:${control}:${text}`);return;
    }
    const end=text.indexOf(0);
    const value=text.subarray(0,end<0?text.length:end);
    events.push(`text:${control}:${[...value].join('.')}`);
  };
  nativeRefreshItemDetail40c843(
    definition,'parent',0xff,2,{
      itemAttributes:[],
      messageBlock:(index)=>{
        events.push(`message:${index}`);
        return Uint8Array.from([0x4d,0x53,0x47,0]);
      },
      abilityRecord:(index)=>ability[index]!,
      runtimeText:()=>({
        attribute:Uint8Array.from([0x41]),
        secondary:Uint8Array.from([0x42]),
        noValue:Uint8Array.from([0x2d,0x2d,0x2d])
      }),
      getItem:(control)=>{
        events.push(`get:${control}`);return control;
      },
      setItemText:logText,
      setItemInt:(control,value,signed)=>
        events.push(`int:${control}:${value}:${signed}`),
      showWindow:(item,command)=>
        events.push(`show:${String(item)}:${command}`),
      enableWindow:(item,enabled)=>
        events.push(`enable:${String(item)}:${enabled}`)
    }
  );
  expect(events.slice(0,11)).toEqual([
    'message:255','text:1070:77.83.71',
    'text:1017:65','text:1016:',
    'get:1451','show:1451:5','int:1452:2:false',
    'text:1023:189.163','int:1018:25400:false',
    'text:1025:','text:1455:'
  ]);
  expect(events).toContain('enable:1472:true');
  expect(
    events.filter(value=>value.startsWith('enable:'))
  ).toHaveLength(13);
});

it('uses 0x40C843 high-category control visibility rules',()=>{
  const definition={bytes:new Uint8Array(0x48)};
  definition.bytes[0x11]=0x12;
  definition.bytes[0x12]=0xff;
  definition.bytes[0x17]=5;
  const events:string[]=[];
  const logText=(control:number,text:Uint8Array|string)=>{
    if(typeof text==='string'){
      events.push(`text:${control}:${text}`);return;
    }
    const end=text.indexOf(0);
    const value=text.subarray(0,end<0?text.length:end);
    events.push(`text:${control}:${[...value].join('.')}`);
  };
  nativeRefreshItemDetail40c843(
    definition,0,0xff,0,{
      itemAttributes:[],
      messageBlock:()=>Uint8Array.of(0),
      abilityRecord:()=>({bytes:new Uint8Array(0x1b)}),
      runtimeText:()=>({
        attribute:Uint8Array.of(0),
        secondary:Uint8Array.of(0),
        noValue:Uint8Array.from([0x2d,0x2d,0x2d])
      }),
      getItem:(control)=>{events.push(`get:${control}`);return control;},
      setItemText:logText,
      setItemInt:(control,value,signed)=>
        events.push(`int:${control}:${value}:${signed}`),
      showWindow:(item,command)=>
        events.push(`show:${String(item)}:${command}`),
      enableWindow:(item,enabled)=>
        events.push(`enable:${String(item)}:${enabled}`)
    }
  );
  expect(events).toContain('show:1381:0');
  expect(events).toContain('show:1453:0');
  expect(events).toContain('text:1018:45.45.45');
  expect(events).toContain('enable:1477:true');
  expect(events).toContain('enable:1472:false');
});
