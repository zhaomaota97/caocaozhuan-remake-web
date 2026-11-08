import {describe,expect,it} from 'vitest';
import {
  nativeResetEffectPresentation42b7c6,
  nativeCleanupEffectSystem42b6b2,
  nativeCollectEffectIcons421ce5,
  nativeTeardownEffectPresentation42f754,
  nativeTeardownEffectSystem42b5f0
} from '../../src/native/functions/effects';

describe('native effect presentation teardown',()=>{
  it('preserves the 0x42B7C6 reset call order',()=>{
    const calls:unknown[][]=[];
    nativeResetEffectPresentation42b7c6(1,{
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return 0;
      }
    });
    expect(calls.map(([address])=>address)).toEqual([
      '476870','476882','474652','474619','42c600',
      '41e68f','41f862','431290','42b5f0'
    ]);
    expect(calls[6]).toEqual(['41f862',2,0,0,0,0]);
    expect(calls[7]).toEqual(['431290',1]);
  });

  it('preserves 0x42F754 mode-specific teardown branches',()=>{
    for(const [mode,expected] of [
      [1,['41f862',1,0,0,0,0]],
      [3,['41f862',3,0,1,0,0]]
    ] as const){
      const calls:unknown[][]=[];
      nativeTeardownEffectPresentation42f754(mode,{
        modeFlag:1,
        call:(address:string,...args:unknown[])=>{
          calls.push([address,...args]);
          return 0;
        }
      });
      expect(calls.find(([address])=>address==='41f862')).toEqual(expected);
      expect(calls.at(-1)).toEqual(['41e222']);
    }

    const calls:unknown[][]=[];
    nativeTeardownEffectPresentation42f754(1,{
      modeFlag:0,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return 0;
      }
    });
    expect(calls).toEqual([]);
  });

  it('preserves 0x42B5F0 conditional system teardown',()=>{
    const calls:unknown[][]=[];
    nativeTeardownEffectSystem42b5f0(1,{
      mainWindow:'main',
      runtimeModeIsThree:()=>true,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return 0;
      }
    });
    expect(calls).toContainEqual(['4764b8']);
    expect(calls).toContainEqual(['42b6b2']);
    expect(calls.at(-4)).toEqual(['KillTimer','main',999]);
    expect(calls.at(-1)).toEqual(['481630',0]);

    calls.length=0;
    nativeTeardownEffectSystem42b5f0(0,{
      mainWindow:'main',
      runtimeModeIsThree:()=>false,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return 0;
      }
    });
    expect(calls.some(([address])=>address==='4764b8')).toBe(false);
    expect(calls.some(([address])=>address==='42b6b2')).toBe(false);
  });

  it('loads LOGO entry six and waits through 0x42B6B2 before cleanup',()=>{
    const calls:unknown[][]=[];
    const state={logoFlag:1,localRecord:'record'};
    nativeCleanupEffectSystem42b6b2(state,{
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='47fa40')return 0x3000;
        if(address==='41e5f6'){
          if(calls.filter(([name])=>name==='41e5f6').length===2){
            state.logoFlag=0;
          }
        }
        return 0;
      }
    });
    expect(calls.map(([address])=>address)).toEqual([
      '47b4f7','474619','42c600','4032b0','41e050','41fb35',
      '47fa40','41fc89','4192c5','41e5db','47cae3','41e68f',
      '47fa40','47e09b','41e5f6','41e5f6','41e405','42c540','4032d0'
    ]);
    expect(calls[3]).toEqual(['4032b0','record']);
    expect(calls[4]).toEqual(['41e050',1,2]);
    expect(calls[6]).toEqual(['47fa40',0x004aab68,0,0,4]);
    expect(calls[7]).toEqual(['41fc89','record',6,0x3000]);
    expect(calls[13]).toEqual(['47e09b',0,0x28,0x280,400,0x3000]);
    expect(calls.at(-1)).toEqual(['4032d0','record']);
  });

  it('collects the eight 0x421CE5 effect-icon categories in order',()=>{
    const calls:unknown[][]=[];
    const bytes=new Uint8Array(0x255+0x74);
    bytes.fill(0xff,0x0d,0x0d+0x74);
    bytes[0x0d]=1;
    bytes[0x255]=0x40;
    let allocation=0x4000;
    nativeCollectEffectIcons421ce5({bytes},{
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        if(address==='47fa40')return allocation++;
        if(address==='401e3c')return 1;
        return 0;
      }
    });
    expect(calls.filter(([address])=>address==='4014f8').map(
      call=>call[3]
    )).toEqual([8,0x19,0x1a,0x1b,0x17,0x21,0x11,10]);
    expect(calls.filter(([address])=>address==='4016ab')).toHaveLength(8);
    expect(calls.filter(([address])=>address==='401e3c')).toHaveLength(1);
    expect(calls.filter(([address])=>address==='401e5c')).toEqual([
      ['401e5c',0x004917b0,{bytes}]
    ]);
  });
});
