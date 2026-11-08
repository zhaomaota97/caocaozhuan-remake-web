import {describe,expect,it} from 'vitest';
import {nativePaintBattleDetailText} from '../../src/native/functions/animation';
import {createNativeTextState} from '../../src/native/functions/textState';

function createText(){
  const state=createNativeTextState();
  const view=new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  );
  view.setInt32(0x0c,0,true);
  view.setInt32(0x10,0x27,true);
  view.setInt32(0x14,0,true);
  view.setInt32(0x18,0xff,true);
  return state;
}

function createHost(effectTypes:Record<number,number>,weatherTypes:Record<number,number>){
  const events:string[]=[];
  const host={
    effectRecord:(index:number)=>({
      bytes:Uint8Array.from({length:0x46},(_,offset)=>
        offset===0x0f?effectTypes[index]??0:0
      )
    }),
    weatherRecord:(index:number)=>({
      bytes:Uint8Array.from({length:0x19},(_,offset)=>
        offset===0x11?weatherTypes[index]??0:0
      )
    }),
    effectName:(type:number)=>new TextEncoder().encode(`effect-${type}`),
    weatherName:(type:number)=>new TextEncoder().encode(`weather-${type}`),
    drawText:(
      value:Uint8Array,_args:readonly (number|Uint8Array|null)[],
      state:{bytes:Uint8Array}
    )=>{
      const view=new DataView(
        state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
      );
      events.push(
        `${view.getInt32(4,true)}:${view.getInt32(8,true)}:`+
        `${state.bytes[1]}:${new TextDecoder('gbk').decode(value)}`
      );
    }
  };
  return {host,events};
}

describe('native battle detail text',()=>{
  it('preserves the four mode-1 draw positions and formats',()=>{
    const {host,events}=createHost({}, {});
    nativePaintBattleDetailText(
      10,20,17,75,1,0,createText(),host
    );
    expect(events).toEqual([
      '11:20:36:损伤',
      '16:20:18: 17',
      '22:20:67:命中',
      '27:20:18: 75%'
    ]);
  });

  it('selects loss or the native effect type in mode 2',()=>{
    let setup=createHost({[0x30]:0x0b},{});
    nativePaintBattleDetailText(
      4,8,22,50,2,0,createText(),setup.host
    );
    expect(setup.events).toEqual([
      '5:8:36:损伤',
      '10:8:18: 22',
      '16:8:67:命中',
      '21:8:18: 50%'
    ]);

    setup=createHost({[0x30]:0x0b},{});
    nativePaintBattleDetailText(
      4,8,22,50,2,0x30,createText(),setup.host
    );
    expect(setup.events).toEqual([
      '5:8:36:effect-11',
      '16:8:67:命中',
      '21:8:18: 50%'
    ]);
  });

  it('draws the mode-3 effect amount only for types 13 and 14',()=>{
    let setup=createHost({[7]:0x0b},{});
    nativePaintBattleDetailText(
      0,12,33,88,3,7,createText(),setup.host
    );
    expect(setup.events).toEqual([
      '1:12:53:effect-11',
      '12:12:67:效果',
      '17:12:18: 88%'
    ]);

    setup=createHost({[7]:0x13},{});
    nativePaintBattleDetailText(
      0,12,33,88,3,7,createText(),setup.host
    );
    expect(setup.events).toEqual([
      '1:12:53:effect-19',
      '11:12:18: 33',
      '12:12:67:效果',
      '17:12:18: 88%'
    ]);

    setup=createHost({[7]:0x30},{});
    nativePaintBattleDetailText(
      0,12,33,88,3,7,createText(),setup.host
    );
    expect(setup.events).toEqual([
      '12:12:67:效果',
      '17:12:18: 88%'
    ]);
  });

  it('preserves mode-4 weather positioning and 0x4B division',()=>{
    let setup=createHost({},{[4]:0x3f});
    nativePaintBattleDetailText(
      2,6,450,0,4,4,createText(),setup.host
    );
    expect(setup.events).toEqual([
      '3:6:53:weather-63',
      '14:6:18:450'
    ]);

    setup=createHost({},{[4]:0x4b});
    nativePaintBattleDetailText(
      2,6,450,0,4,4,createText(),setup.host
    );
    expect(setup.events).toEqual([
      '3:6:53:weather-75',
      '14:6:18:  4'
    ]);

    setup=createHost({},{[4]:0x60});
    nativePaintBattleDetailText(
      2,6,450,0,4,4,createText(),setup.host
    );
    expect(setup.events).toEqual([]);
  });
});
