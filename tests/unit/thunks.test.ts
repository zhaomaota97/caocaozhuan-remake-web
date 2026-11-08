import {describe,expect,it} from 'vitest';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import * as allThunks from '../../src/native/functions/thunks';
import {
  nativeConstantMinusOne480619,nativeConstantTrue4805c9,
  nativeConstantZero480612,nativeConstantZero48061d
} from '../../src/native/functions/miscNativeFunctions';
import {
  nativeThunk4036e0,nativeThunk40b10e,nativeThunk40e480,
  nativeThunk4036ea,nativeThunk40b118,nativeThunk40e48a,
  nativeThunk403179,nativeThunk4031b8,
  nativeThunk4031d9,nativeThunk40b592,nativeThunk40b5b3,
  nativeThunk40b64b,nativeThunk40b697,nativeThunk40b6e3,
  nativeThunk40b72f,nativeThunk4109bf,nativeThunk4109e0,
  nativeThunk41957f,nativeThunk425b7f,nativeThunk4267e5,
  nativeThunk426806,nativeThunk43334a,nativeThunk43515a,
  nativeThunk435173,nativeThunk449a9f,nativeThunk449c9f,
  nativeThunk44f9ef,nativeThunk45e66a,nativeThunk45e68b,
  nativeThunk45f85f,nativeThunk45f89e,nativeThunk47435f,
  nativeThunk47439e,nativeThunk4743bf,nativeThunk474380,
  nativeThunk41958e,nativeThunk425b8e,nativeThunk4267f4,
  nativeThunk47436e,nativeThunk4743ad,
  nativeThunk474619,nativeThunk47462c,
  type NativeThunkHost,
  nativeThunk41c4da,nativeThunk41e1f3,nativeThunk41feba,
  nativeThunk426ba3,nativeThunk42b302,nativeThunk42b31b,
  nativeThunk42b334,nativeThunk42b34d,nativeThunk42b366,
  nativeThunk42b37f,nativeThunk42b398,nativeThunk42b3b1,
  nativeThunk42b3ca,nativeThunk42b3e3,
  nativeThunk47316a,
  nativeThunk41c4d0,nativeThunk41e1e9,nativeThunk41feb0,
  nativeThunk42979e,nativeThunk42b2f8,nativeThunk42b311,
  nativeThunk42b32a,nativeThunk42b343,nativeThunk42b35c,
  nativeThunk42b375,nativeThunk42b38e,nativeThunk42b3a7,
  nativeThunk42b3c0,nativeThunk42b3d9,nativeThunk4431a0,
  nativeThunk473160
} from '../../src/native/functions/thunks';

describe('native thunk functions',()=>{
  it('keeps every defineThunk body a single forwarding call',()=>{
    const source=readFileSync('src/native/functions/thunks.ts','utf8');
    const definitions=[...source.matchAll(
      /defineThunk\(\s*'0x([0-9A-Fa-f]{8})'\s*,\s*'[^']+'\s*,\s*'([0-9a-f]+)'/g
    )];
    expect(definitions.length).toBeGreaterThan(0);
    for(const [,address,target] of definitions){
      const body=readFileSync(join(
        'docs/native-main/pseudocode',`${address!.toLowerCase()}.c`
      ),'utf8');
      expect(body,address).not.toMatch(/\b(?:if|switch|while|do|for)\s*\(/);
      const calls=[...body.matchAll(/FUN_([0-9A-Fa-f]{8})/g)].map(
        match=>match[1]!.toLowerCase()
      );
      expect(new Set(calls),address).toEqual(new Set([
        address!.toLowerCase(),target!.padStart(8,'0')
      ]));
      expect(calls,address).toHaveLength(2);
    }
  });

  it('registers the first recovered 481100 callback wrappers',()=>{
    const entries:[((host:{appendCallback:(value:number)=>boolean})=>number),string][]=[
      [allThunks.nativeThunk40b5a1,'40b5b3'],
      [allThunks.nativeThunk40b5ed,'40b5ff'],
      [allThunks.nativeThunk40b639,'40b64b'],
      [allThunks.nativeThunk40b685,'40b697'],
      [allThunks.nativeThunk40b6d1,'40b6e3'],
      [allThunks.nativeThunk40b71d,'40b72f'],
      [allThunks.nativeThunk4109ce,'4109e0'],
      [allThunks.nativeThunk41958e,'4195a0'],
      [allThunks.nativeThunk4267ac,'4267be'],
      [allThunks.nativeThunk4267f4,'426806'],
      [allThunks.nativeThunk426844,'426856'],
      [allThunks.nativeThunk43e4ac,'43e4be'],
      [allThunks.nativeThunk449aae,'449ac0'],
      [allThunks.nativeThunk44f9fe,'44fa10'],
      [allThunks.nativeThunk47436e,'474380'],
      [allThunks.nativeThunk4743ad,'4743bf'],
      [allThunks.nativeThunk475907,'475919'],
      [allThunks.nativeThunk475946,'475958'],
      [allThunks.nativeThunk476e76,'476e88'],
      [allThunks.nativeThunk4785f4,'478606'],
      [allThunks.nativeThunk47c626,'47c638']
    ];
    for(const [thunk,target] of entries){
      const callbacks:number[]=[];
      expect(thunk({appendCallback:callback=>{
        callbacks.push(callback);return true;
      }})).toBe(0);
      expect(callbacks).toEqual([Number(`0x${target}`)]);
    }
  });

  it('registers the second recovered 481100 callback batch',()=>{
    const entries:[((host:{appendCallback:(value:number)=>boolean})=>number),string][]=[
      [allThunks.nativeThunk403188,'40319a'],
      [allThunks.nativeThunk4031c7,'4031d9'],
      [allThunks.nativeThunk41ef5e,'41ef70'],
      [allThunks.nativeThunk41ef9d,'41efaf'],
      [allThunks.nativeThunk425b8e,'425ba0'],
      [allThunks.nativeThunk42b08e,'42b0a0'],
      [allThunks.nativeThunk42b0de,'42b0f0'],
      [allThunks.nativeThunk42b137,'42b149'],
      [allThunks.nativeThunk42b18d,'42b19f'],
      [allThunks.nativeThunk42b1e3,'42b1f5'],
      [allThunks.nativeThunk42b239,'42b24b'],
      [allThunks.nativeThunk42b28f,'42b2a1'],
      [allThunks.nativeThunk42b2d7,'42b2e9'],
      [allThunks.nativeThunk42b410,'42b422'],
      [allThunks.nativeThunk42b44f,'42b461'],
      [allThunks.nativeThunk42b48e,'42b4a0']
    ];
    for(const [thunk,target] of entries){
      const callbacks:number[]=[];
      expect(thunk({appendCallback:callback=>{
        callbacks.push(callback);return true;
      }})).toBe(0);
      expect(callbacks).toEqual([Number(`0x${target}`)]);
    }
  });

  it('computes and caches both native battle hover-cell variants',()=>{
    const bytes=new Uint8Array(0x1b78);
    const view=new DataView(bytes.buffer);
    view.setInt32(0x14,0x280,true);
    view.setInt32(0x18,0x1e0,true);
    view.setInt32(4,0x30,true);
    view.setInt32(8,0x60,true);
    view.setInt32(0x3c,2,true);
    view.setInt32(0x40,4,true);
    view.setInt32(0x1b70,0x62,true);
    view.setInt32(0x1b74,0x64,true);
    const calls:string[]=[];
    const host={
      mainWindow:'main',
      activeWindow:()=> 'main',
      clientRect:()=>({right:0x280,bottom:0x1e0}),
      call:(address:string,...args:unknown[])=>{
        calls.push(`${address}:${args.join(',')}`);
        return 0;
      }
    };
    const direct={
      view:{bytes},cache:Uint8Array.of(0,0),initialized:false
    };
    expect([...allThunks.nativeThunk453ee3(direct,host)])
      .toEqual([0x02,0x02]);
    expect(calls.slice(0,3)).toEqual([
      '45f710:0,0',`481100:${0x00453ffe}`,'45f710:255,255'
    ]);

    calls.length=0;
    const camera={
      view:{bytes},cache:Uint8Array.of(0,0),initialized:false
    };
    expect([...allThunks.nativeThunk454003(camera,host)])
      .toEqual([0x03,0x04]);
    expect(calls).toContain('4544d3:[object Object],3,4');
    expect(calls.slice(-3)).toEqual([
      '41e5db:','4544d3:[object Object],3,4','41e5f6:'
    ]);
  });

  it('returns the captured constant leaf values',()=>{
    expect(nativeConstantTrue4805c9()).toBe(1);
    expect(nativeConstantZero480612()).toBe(0);
    expect(nativeConstantMinusOne480619()).toBe(-1);
    expect(nativeConstantZero48061d()).toBe(0);
  });

  it('preserves each original jump target',()=>{
    const calls:string[]=[];
    const host={call:(address:string,...args:number[]):number=>{
      calls.push(`${address}:${args.join(',')}`);
      return 1;
    }};
    const thunks=[
      [nativeThunk4036e0,'4036ea'],
      [nativeThunk40e480,'40e48a'],
      [nativeThunk41c4d0,'41c4da'],
      [nativeThunk41e1e9,'41e1f3'],
      [nativeThunk41feb0,'41feba'],
      [nativeThunk42979e,'426ba3'],
      [nativeThunk4431a0,'4431aa'],
      [nativeThunk473160,'47316a'],
      [nativeThunk40b10e,'40b118'],
      [nativeThunk42b2f8,'42b302'],
      [nativeThunk42b311,'42b31b'],
      [nativeThunk42b32a,'42b334'],
      [nativeThunk42b343,'42b34d'],
      [nativeThunk42b35c,'42b366'],
      [nativeThunk42b375,'42b37f'],
      [nativeThunk42b38e,'42b398'],
      [nativeThunk42b3a7,'42b3b1'],
      [nativeThunk42b3c0,'42b3ca'],
      [nativeThunk42b3d9,'42b3e3']
    ] as const;
    for(const [thunk,target] of thunks)expect(thunk(host)).toBe(1);
    expect(calls).toEqual(thunks.map(([,target])=>`${target}:`));
  });

  it('preserves constant arguments and dependent thunk calls',()=>{
    const calls:string[]=[];
    const host={call:(address:string,...args:number[]):number=>{
      calls.push(`${address}:${args.join(',')}`);
      return address==='42c88d'?77:1;
    }};
    nativeThunk4036ea(host);
    nativeThunk40e48a(host);
    nativeThunk41c4da(host);
    nativeThunk41feba(host);
    nativeThunk47316a(host);
    nativeThunk40b118(host);
    nativeThunk42b302(host);
    nativeThunk42b31b(host);
    nativeThunk42b334(host);
    nativeThunk42b34d(host);
    nativeThunk42b366(host);
    nativeThunk42b37f(host);
    nativeThunk42b398(host);
    nativeThunk42b3b1(host);
    nativeThunk42b3ca(host);
    nativeThunk42b3e3(host);
    nativeThunk41e1f3(host);
    nativeThunk426ba3(host);
    expect(calls).toEqual([
      '406580:4794352','40eab7:4796216','41dd50:4814672',
      '425a90:4815608','4731ec:4942128','40b8c0:4795936',
      '42b520:4908200','42b520:4893568','42b520:4909880',
      '42b520:4893544','42b520:4912296','42b520:4908232',
      '42b520:4912272','42b520:4909904','42b520:4912248',
      '42b520:4854032','47d1ca:7','47e867:10,236,4814734',
      '42c88d:','426b35:77'
    ]);
  });

  it('preserves the constant-target UI/resource thunks',()=>{
    const calls:string[]=[];
    const callbacks:number[]=[];
    const host={call:(address:string,...args:number[]):number=>{
      calls.push(`${address}:${args.join(',')}`);
      return 0;
    },appendCallback:(callback:number)=>{
      callbacks.push(callback);return true;
    }};
    const directThunks:[((host:NativeThunkHost)=>number),string][]=[
      [nativeThunk403179,'401265'],
      [nativeThunk4031b8,'403510'], [nativeThunk4031d9,'403650'],
      [nativeThunk40b592,'40b8c0'], [nativeThunk40b5b3,'40b8e0'],
      [nativeThunk40b64b,'40b17f'], [nativeThunk40b697,'40b17f'],
      [nativeThunk40b6e3,'40b17f'], [nativeThunk40b72f,'40b17f'],
      [nativeThunk4109bf,'418a30'], [nativeThunk4109e0,'418a10'],
      [nativeThunk41957f,'41a130'], [nativeThunk425b7f,'41f8e0'],
      [nativeThunk4267e5,'42aa80'], [nativeThunk426806,'42b4d0'],
      [nativeThunk43334a,'45f710'], [nativeThunk43515a,'45f710'],
      [nativeThunk435173,'45f710'], [nativeThunk449a9f,'44f8a0'],
      [nativeThunk449c9f,'44a2fc'], [nativeThunk44f9ef,'451a07'],
      [nativeThunk45e66a,'45f6b0'], [nativeThunk45e68b,'45f720'],
      [nativeThunk45f85f,'461c20'], [nativeThunk45f89e,'461c40'],
      [nativeThunk47435f,'474a70'], [nativeThunk47439e,'474ac0'],
      [nativeThunk4743bf,'47463f'], [nativeThunk474380,'4743ce']
    ];
    const callbackThunks:[((host:{appendCallback:(value:number)=>boolean})=>number),string][]=[
      [nativeThunk41958e,'4195a0'],
      [nativeThunk425b8e,'425ba0'],
      [nativeThunk4267f4,'426806'],
      [nativeThunk47436e,'474380'],
      [nativeThunk4743ad,'4743bf']
    ];
    for(const [thunk] of directThunks)thunk(host);
    expect(calls.map(call=>call.split(':')[0])).toEqual(
      directThunks.map(([,target])=>target)
    );
    for(const [thunk] of callbackThunks)thunk(host);
    expect(callbacks.map(value=>value.toString(16))).toEqual([
      '4195a0','425ba0','426806','474380','4743bf'
    ]);
    calls.length=0;
    nativeThunk474619(1234,host);
    nativeThunk47462c(5678,host);
    expect(calls).toEqual(['4744d4:1234','474531:5678']);
  });
});
