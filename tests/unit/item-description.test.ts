import {expect,it} from 'vitest';
import {
  ITEM_REFERENCE_IDS,nativeItemDescription40c02f,
  nativeItemThresholdAverage40c14f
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
