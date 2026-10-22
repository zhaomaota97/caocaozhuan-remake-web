import {expect,it} from 'vitest';
import {
  nativeDestroyActorTable43e4be,nativeDestroyArrayRecords,
  nativeDestroyCharacterTable42b0f0,nativeDestroyClassGrowthTable42b1f5,
  nativeDestroyDescriptorTable42b2a1,nativeDestroyEffectTable42b19f,
  nativeDestroyEquipmentTable42b24b,nativeDestroyItemTable42b149,
  nativeDestroyTable4267be,nativeDestroyTable426856
} from '../../src/native/functions/arrayLifecycle';

function host(){
  const calls:string[]=[];
  return{
    calls,
    host:{
      destroyRecord:(address:number,callback:number)=>
        calls.push(`${address.toString(16)}:${callback.toString(16)}`),
      finishDestruction:()=>calls.push('finish')
    }
  };
}

it('preserves the 0x4814E0 reverse destruction order',()=>{
  const fixture=host();
  nativeDestroyArrayRecords(0x1000,4,3,0x2000,fixture.host);
  expect(fixture.calls).toEqual([
    '1008:2000','1004:2000','1000:2000','finish'
  ]);
});

it('uses the captured table bases, strides, counts and callbacks',()=>{
  const cases:Array<[(host:any)=>void,number,string]>=[
    [nativeDestroyCharacterTable42b0f0,0x200,'42b4d0'],
    [nativeDestroyItemTable42b149,0x68,'42b510'],
    [nativeDestroyEffectTable42b19f,0x44,'42b510'],
    [nativeDestroyClassGrowthTable42b1f5,0x35,'42b510'],
    [nativeDestroyEquipmentTable42b24b,0x1b,'42b510'],
    [nativeDestroyDescriptorTable42b2a1,0x3a,'42b510'],
    [nativeDestroyActorTable43e4be,0x73,'42b510'],
    [nativeDestroyTable4267be,8,'42b510'],
    [nativeDestroyTable426856,0x81,'42b510']
  ];
  for(const [run,count,callback] of cases){
    const fixture=host();
    run(fixture.host);
    expect(fixture.calls).toHaveLength(count+1);
    expect(fixture.calls[0]).toMatch(new RegExp(`:${callback}$`));
    expect(fixture.calls.at(-1)).toBe('finish');
  }
});
