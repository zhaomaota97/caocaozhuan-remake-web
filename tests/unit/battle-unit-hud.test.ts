import {describe,expect,it} from 'vitest';
import {
  nativePaintBattleUnitInformation,nativePaintDefaultBattleUnitInformation
} from '../../src/native/functions/battleUnitHud';
import {createNativeTextState} from '../../src/native/functions/textState';
import {NativeGameRng} from '../../src/native/functions/rng';
import {nativeOrdinaryAttackChanceInput} from '../../src/native/functions/combat';
import {nativeEffectDefinition} from '../../src/native/functions/effectTable';

describe('native battle unit information',()=>{
  it('preserves the 0x4404BD mode-zero and mode-one draw order',()=>{
    const actor={bytes:new Uint8Array(0x28)};
    new DataView(actor.bytes.buffer).setUint32(0,3,true);
    actor.bytes[4]=1;
    actor.bytes[5]=1;
    actor.bytes[6]=0;
    actor.bytes[7]=0;
    new DataView(actor.bytes.buffer).setUint32(0x10,100,true);
    new DataView(actor.bytes.buffer).setUint32(0x14,50,true);
    const character={bytes:new Uint8Array(0x48)};
    character.bytes[8]=0x41;
    character.bytes[0x2b]=0;
    character.bytes[0x2c]=3;
    character.bytes[0x2d]=10;
    character.bytes[0x2e]=0xff;
    character.bytes[0x31]=0xff;
    character.bytes[0x34]=0xff;
    const view={bytes:new Uint8Array(0x54)};
    const viewData=new DataView(view.bytes.buffer);
    viewData.setUint32(0x14,0x180,true);
    viewData.setUint32(0x18,0x180,true);
    const text=createNativeTextState();
    const textView=new DataView(text.bytes.buffer);
    textView.setInt32(0x0c,0,true);
    textView.setInt32(0x10,0x27,true);
    textView.setInt32(0x14,0,true);
    textView.setInt32(0x18,0xff,true);
    const surfaceBytes=new Uint8Array(200*200).fill(5);
    const resource6900=new Uint8Array(0x6900);
    const icon1=new Uint8Array(0x180);
    const icon2=new Uint8Array(0x3c0);
    const events:string[]=[];
    const state={
      currentSurface:0,strides:[200],
      originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:199,bottom:199}],
      drawModes:[7],drawValues:[0],
      drawParametersA:[0],drawParametersB:[0],dither:new Uint8Array(16),
      surfaceWidth:[200],surfaceHeight:[200],drawMode:0
    };
    const drawing={
      currentSurface:0,deferred:false,surfaceWidth:[200],surfaceHeight:[200],
      dirty:{x:[0],y:[0],width:[0],height:[0]},
      drawModes:[7],drawMasks:[0],drawValues:[0],
      drawParametersA:[0],drawParametersB:[0]
    };
    const graphics={
      count:1,current:0,handles:['surface'],width:[200],height:[200],
      flip:[-1],bases:[0],baseAddress:0
    };
    const bounds={left:[0],top:[0],right:[199],bottom:[199]};
    const host={
      characterRecord:()=>character,
      actorTableRecord:()=>{
        const bytes=new Uint8Array(0x40);
        bytes[3]=5;
        return {bytes};
      },
      weatherRecord:()=>({bytes:new Uint8Array(0x19)}),
      effectRecord:()=>({bytes:new Uint8Array(0x46)}),
      objectRecord:()=>({bytes:new Uint8Array(8)}),
      effectName:(type:number)=>new TextEncoder().encode(`effect-${type}`),
      weatherName:(type:number)=>new TextEncoder().encode(`weather-${type}`),
      className:(classId:number)=>new TextEncoder().encode(`class-${classId}`),
      terrainName:(terrain:number)=>new TextEncoder().encode(`terrain-${terrain}`),
      resource:(offset:number)=>{
        if(offset===0x6900)return resource6900;
        if(offset===0x180)return icon1;
        if(offset===0x3c0)return icon2;
        return new Uint8Array(offset);
      },
      palette:new Uint8Array(4096),
      lookup:new Uint8Array(4096),
      beginLayer:()=>events.push('layer-begin'),
      endLayer:()=>events.push('layer-end'),
      alternateView:()=>false,
      viewWidth:()=>200,
      viewHeight:()=>200,
      setInk:(ink:number)=>events.push(`ink:${ink}`),
      blit:(x:number,y:number,width:number,height:number)=>{
        events.push(`blit:${x}:${y}:${width}:${height}`);
      },
      surfaceBytes:()=>surfaceBytes,
      surfaceOffset:(_index:number,x:number,y:number)=>x+y*200,
      flush:()=>{},
      readByte:(address:number)=>surfaceBytes[address]??0,
      writeByte:(address:number,value:number)=>{
        surfaceBytes[address]=value&0xff;
      },
      maximum:(kind:number)=>kind===0?100:50,
      beginDrawing:()=>events.push('gauge-begin'),
      clearGauge:()=>{},
      drawIcon:(offset:number)=>events.push(`gauge-icon:${offset}`),
      drawBar:()=>{},
      endDrawing:()=>events.push('gauge-end'),
      moveText:(x:number,y:number)=>events.push(`gauge-text:${x}:${y}`),
      drawText:(name:Uint8Array)=>events.push(
        `name:${new TextDecoder().decode(name)}`
      ),
      drawGlyph:(glyph:{code:number})=>{
        events.push(`glyph:${glyph.code}`);
        return 0;
      },
      nativePaceAnimatedFrameCount:(count:number)=>events.push(`pace:${count}`)
    };
    nativePaintBattleUnitInformation(
      actor,0,0xff,0,view,text,{
        state,drawing,graphics,bounds,frame:{depth:0}
      },{
        map:{x:0,y:0,width:4,height:4,terrain:Uint8Array.of(3,0,0,0)}
      },host
    );
    expect(events).toContain('name:A');
    expect(events.filter(event=>event==='gauge-begin')).toHaveLength(2);
    expect(events).toContain('blit:64:24:24:24');
    expect(events).toContain('blit:64:48:24:24');
    expect(viewData.getUint32(0x50,true)).toBe(1);
    expect([...view.bytes.slice(0x44,0x48)]).toEqual([1,0,4,2]);
    expect(text.bytes[1]).toBe(0x12);

    events.length=0;
    nativePaintDefaultBattleUnitInformation(
      actor,view,text,{
        state,drawing,graphics,bounds,frame:{depth:0}
      },{
        map:{x:0,y:0,width:4,height:4,terrain:Uint8Array.of(3,0,0,0)}
      },host
    );
    expect(events).toContain('name:A');
    expect(events.filter(event=>event==='gauge-begin')).toHaveLength(2);

    const stats={
      slot:0,attack:40,defense:20,adaptation:10,nativeLevel:10,
      hp:100,mp:50,agility:20,luck:20,classId:1,statusFlags:0,
      actorFlags:0,equipmentSlots:[]
    };
    const rng=new NativeGameRng(7);
    const rngBefore=rng.state;
    events.length=0;
    nativePaintBattleUnitInformation(
      actor,1,0,0,view,text,{
        state,drawing,graphics,bounds,frame:{depth:0}
      },{
        map:{x:0,y:0,width:4,height:4,terrain:Uint8Array.of(3,0,0,0)},
        ordinary:{
          attacker:stats,defender:stats,items:[],rng,
          accuracy:nativeOrdinaryAttackChanceInput(stats,stats,[])
        }
      },host
    );
    expect(rng.state).toBe(rngBefore);
    expect(events.filter(event=>event==='gauge-begin')).toHaveLength(2);

    const effectDefinitions=Array.from({length:73},(_,id)=>
      nativeEffectDefinition(id)!
    );
    const accuracy={
      direction:0,actorBattleRecord:actor,targetBattleRecord:actor,
      battleRecords:Array.from({length:4},()=>actor),
      characterRecords:Array.from({length:4},()=>character),
      effectId:22,effectDefinitions,items:[],
      width:4,height:4,terrain:Uint8Array.of(3,0,0,0),leaderCharacterId:0
    };
    const magnitude={
      effectId:22,attack:40,defend:20,level:10,
      attackTier:0,defendTier:0,targetHp:100,targetMp:50,
      targetClassId:1,terrain:3,targetStatus:0
    };
    for(const [mode,effectId] of [[2,22],[3,0x2c],[4,1]] as const){
      nativePaintBattleUnitInformation(
        actor,mode,0,effectId,view,text,{
          state,drawing,graphics,bounds,frame:{depth:0}
        },{
          map:{x:0,y:0,width:4,height:4,terrain:Uint8Array.of(3,0,0,0)},
          effect:{magnitude:{...magnitude,effectId},accuracy,rng},
          reverse:{
            value:{
              effectId,targetSlot:0,noRandom:1,targetHp:100,targetMp:50,
              battleRecord:actor,characterRecord:character,
              slots:[],items:[],effectRelation:0,rng
            },
            accuracy:{...accuracy,effectId}
          },
          item:{
            restoreValue:30,maximumHp:100,maximumMp:50,
            eligibilityTarget:{statusFlags:0,classId:1,nativeLevel:10}
          }
        },host
      );
    }
    expect(events.filter(event=>event==='gauge-begin').length)
      .toBeGreaterThanOrEqual(4);
  });
});
