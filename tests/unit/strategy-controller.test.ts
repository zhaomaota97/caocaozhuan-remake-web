import {describe,expect,it,vi} from 'vitest';
import {
  NATIVE_BATTLE_RECORD_BASE,NATIVE_BATTLE_RECORD_STRIDE,
  NATIVE_CHARACTER_RECORD_BASE,NATIVE_CHARACTER_RECORD_STRIDE,
  NATIVE_EFFECT_CONTROLLER_STATE_SIZE,
  nativeDispatchEffectController,nativeExecuteChargingEffect,
  nativeExecuteChanceTargetEffect,
  nativeExecuteFinalEffect,
  nativeExecuteMagnitudeTargetEffect,
  nativeExecuteMagnitudeStatusTargetEffect,
  nativeExecuteMultiTargetEffect,
  nativeExecuteRandomSelectionEffect,
  nativeExecuteRandomTargetEffect,
  nativeExecuteSameSideEffect,
  nativeExecuteScannedTargetEffect,
  nativeExecuteSingleTargetEffect,nativeFilterEffectTargets,
  nativeExecuteStatusTargetEffect,
  nativeExecuteWeatherEffect,
  nativeInitializeEffectController,type NativeEffectControllerDependencies
} from '../../src/native/functions/strategyController';
import {nativeEquipmentAttributeSlotScore} from '../../src/native/functions/attributes';
import {
  nativeEffectPrimaryScore,nativeTargetPower
} from '../../src/native/functions/strategyScoring';
import {nativeRangeTargetSlots} from '../../src/native/functions/ai';
import {NativeGameRng,nativeRandomBounded,nativeRandomChance} from '../../src/native/functions/rng';

function dword(bytes:Uint8Array,offset:number):number{
  return (
    bytes[offset]|(bytes[offset+1]<<8)|(bytes[offset+2]<<16)|(bytes[offset+3]<<24)
  )>>>0;
}

function setDword(bytes:Uint8Array,offset:number,value:number):void{
  for(let index=0;index<4;index++)bytes[offset+index]=value>>>(index*8);
}

class SequenceRng extends NativeGameRng {
  private index=0;
  constructor(private readonly values:number[]){super(1);}
  override bounded(bound:number):number{
    expect(bound).toBe(100);
    return this.values[this.index++]??0;
  }
}

function fixture(effectId=0,targetSlot=1,classByte5=0,relation=0){
  const battleRecords=Array.from({length:0x74},()=>({bytes:new Uint8Array(0x24)}));
  battleRecords[targetSlot].bytes[0]=7;
  battleRecords[targetSlot].bytes[5]=classByte5;
  battleRecords[targetSlot].bytes[6]=5;
  battleRecords[targetSlot].bytes[7]=5;
  battleRecords[targetSlot].bytes[0x0e]=relation;
  const effectDefinitions=Array.from({length:68},()=>({bytes:new Uint8Array(0x46)}));
  effectDefinitions[effectId].bytes[0x0c]=0x34;
  effectDefinitions[effectId].bytes[0x0d]=1;
  return {
    state:new Uint8Array(NATIVE_EFFECT_CONTROLLER_STATE_SIZE).fill(0xaa),
    effectId,targetSlot,battleRecords,effectDefinitions,
    sceneState:{bytes:new Uint8Array(0x20)}
  };
}

function rangeMemory(entries:Array<[slot:number,x:number,y:number]>){
  return {
    terrainWidth:10,terrainHeight:10,
    terrain:new Uint8Array(100),leaderCharacterId:0,
    occupants:entries.map(([slot,x,y])=>({slot,x,y,hp:100}))
  };
}

function dependencies():NativeEffectControllerDependencies{
  return {
    controller2313e:vi.fn(),controller2335b:vi.fn(),controller23549:vi.fn(),
    controller2378d:vi.fn(),controller23960:vi.fn(),controller23b2f:vi.fn(),
    controller23cc0:vi.fn(),controller23d6c:vi.fn(),controller23edc:vi.fn(),
    controller2423a:vi.fn(),controller24513:vi.fn(),controller24810:vi.fn(),
    controller24e9e:vi.fn(),startEffectClip:vi.fn(()=>0),
    setRequestState:vi.fn(),resetRequest:vi.fn(),
    applyEffectResourceWriteback:vi.fn()
  };
}

describe('native strategy controller ports',()=>{
  it('initializes every 0x4251E1 state field and pointer slot',()=>{
    const input=fixture(0x16,1,0,0x33);
    nativeInitializeEffectController(input);
    const state=input.state;
    expect(state[0]).toBe(0x16);
    expect(state[1]).toBe(1);
    expect(state[0x0c]).toBe(0xff);
    expect(dword(state,0x04))
      .toBe(NATIVE_CHARACTER_RECORD_BASE+7*NATIVE_CHARACTER_RECORD_STRIDE);
    expect(dword(state,0x08))
      .toBe(NATIVE_BATTLE_RECORD_BASE+NATIVE_BATTLE_RECORD_STRIDE);
    expect(dword(state,0x4a8)).toBe(1);
    expect(dword(state,0x4ac)).toBe(0);
    expect([state[0x2c9],state[0x2ca]]).toEqual([0x34,1]);
    expect([dword(state,0x2d0),dword(state,0x2d4)]).toEqual([0,0]);
    expect([...state.slice(0x0d,0x0d+0x74)]).toEqual(Array(0x74).fill(0xff));
    expect([...state.slice(0x84,0x84+0x74)]).toEqual(Array(0x74).fill(0));
    expect([...state.slice(0x255,0x255+0x74)]).toEqual(Array(0x74).fill(0));
    expect([...state.slice(0x2d8,0x2d8+0x74)]).toEqual(Array(0x74).fill(0));
    expect(dword(input.sceneState.bytes,4)).toBe(7);
  });

  it('preserves all three 0x4251E1 usability branches',()=>{
    for(const [classByte5,relation,expected] of [
      [0,0,1],[1,7,1],[1,6,0]
    ] as const){
      const input=fixture(1,1,classByte5,relation);
      nativeInitializeEffectController(input);
      expect(dword(input.state,0x4a8)).toBe(expected);
    }
  });

  it('keeps the current target before 0x43652E candidates and preserves order',()=>{
    const input=fixture(15,1);
    input.state[1]=1;
    input.state[0x0c]=2;
    input.state[0x0e]=0xab;
    input.state[0x2ca]=1;
    expect(nativeRangeTargetSlots({
      actorSlot:1,origin:{x:5,y:5},mode:1,relation:0,width:10,height:10,
      occupants:[
        {slot:1,x:5,y:5,hp:100},{slot:2,x:5,y:5,hp:100},
        {slot:35,x:5,y:4,hp:100},{slot:3,x:4,y:5,hp:100},
        {slot:36,x:6,y:5,hp:100}
      ]
    })).toEqual([35,36]);
    nativeFilterEffectTargets({
      state:input.state,effectId:20,filterMode:0,
      battleRecords:input.battleRecords,width:10,height:10,
      terrain:new Uint8Array(100),
      occupants:[
        {slot:1,x:5,y:5,hp:100},{slot:2,x:5,y:5,hp:100},
        {slot:35,x:5,y:4,hp:100},{slot:3,x:4,y:5,hp:100},
        {slot:36,x:6,y:5,hp:100}
      ]
    });
    expect([...input.state.slice(0x0d,0x14)])
      .toEqual([2,35,36,0xff,0xff,0xff,0xff]);
  });

  it('does not dispatch unavailable effects and leaves UI clip state clear',()=>{
    const input=fixture(0,1),deps=dependencies();
    const result=nativeDispatchEffectController({
      ...input,battleModeValue:2,actorHp:10,hasEffectSource:false,dependencies:deps
    });
    expect(result).toBe(0);
    expect(deps.controller2313e).not.toHaveBeenCalled();
    expect(deps.startEffectClip).not.toHaveBeenCalled();
    expect(deps.applyEffectResourceWriteback).not.toHaveBeenCalled();
  });

  it('writes the clip return and commits before the 0x422F0D boundary',()=>{
    const input=fixture(3,1),deps=dependencies();
    const order:string[]=[];
    deps.startEffectClip=vi.fn(()=>{order.push('clip');return 1;});
    deps.controller2313e=vi.fn(state=>{order.push('controller');setDword(state,0x4ac,9);});
    deps.setRequestState=vi.fn(()=>{order.push('commit-state');});
    deps.resetRequest=vi.fn(()=>{order.push('commit-reset');});
    deps.applyEffectResourceWriteback=vi.fn(()=>{order.push('writeback');});
    const result=nativeDispatchEffectController({
      ...input,battleModeValue:0,actorHp:10,hasEffectSource:true,dependencies:deps
    });
    expect(result).toBe(9);
    expect(dword(input.state,0x4b0)).toBe(1);
    expect(input.state[0x254]).toBe(0x40);
    expect(deps.startEffectClip).toHaveBeenCalledWith('MCALL00.E5');
    expect(order).toEqual([
      'clip','controller','commit-state','commit-reset','writeback'
    ]);
  });

  it('routes every captured effect through the 0x425627 native switch',()=>{
    const routes:Record<number,[string,number,number]>={
      0:['42313e',0,0x40],1:['42313e',0,0x40],2:['42313e',0,0x40],
      3:['42313e',0,0x40],4:['42313e',0,0x40],5:['42313e',0,0x40],
      6:['42313e',0,0x40],7:['42313e',0,0x40],8:['42313e',0,0x40],
      9:['42313e',0,0x40],10:['42313e',0,0x40],11:['42313e',0,0x40],
      12:['42313e',0,0x40],13:['42313e',0,0x40],14:['42423a',0,0x40],
      15:['42313e',0,0x40],16:['42313e',0,0x40],17:['42313e',0,0x40],
      18:['42313e',0,0x40],19:['42313e',0,0x40],20:['42313e',0,0x40],
      21:['42313e',0,0x40],22:['42313e',0,0x50],23:['42335b',0,0x62],
      24:['42335b',0,0x62],25:['42335b',0,0x64],26:['42335b',0,0x64],
      27:['42335b',0,0x60],28:['42335b',0,0x60],29:['42335b',0,0x61],
      30:['42335b',0,0x61],31:['423549',0,0x71],32:['423549',0,0x71],
      33:['423549',0,0x70],34:['423549',0,0x70],35:['423549',0,0x72],
      36:['423549',0,0x72],37:['423549',0,0x74],38:['423edc',0,0xff],
      39:['42378d',0,0x80],40:['42378d',0,0x80],41:['42378d',0,0x80],
      42:['42378d',0,0x80],43:['42378d',0,0x80],44:['42378d',0,0x90],
      45:['42378d',0,0x90],46:['423549',1,0xbf],47:['423549',1,0xbf],
      48:['42335b',1,0xa8],49:['42335b',1,0xa2],50:['42335b',1,0xa2],
      51:['42335b',1,0xa4],52:['42335b',1,0xa4],53:['42335b',1,0xa0],
      54:['42335b',1,0xa0],55:['42335b',1,0xa1],56:['42335b',1,0xa1],
      57:['423960',0,0xb8],58:['423b2f',0,0xc0],59:['423b2f',0,0xc0],
      60:['423b2f',0,0xc0],61:['423cc0',0,0xa0],62:['423d6c',0,0x90],
      63:['423cc0',0,0xaf],64:['424e9e',0,0x40],65:['42313e',0,0x40],
      66:['424810',0,0xff],67:['424513',0,0xbf]
    };
    for(let effectId=0;effectId<68;effectId++){
      const input=fixture(effectId),deps=dependencies();
      const calls:string[]=[];
      for(const name of [
        'controller2313e','controller2335b','controller23549','controller2378d',
        'controller23960','controller23b2f','controller23cc0','controller23d6c',
        'controller23edc','controller2423a','controller24513','controller24810',
        'controller24e9e'
      ] as const){
        deps[name]=vi.fn((_state:Uint8Array,...args:number[])=>{
          calls.push(`4${name.slice('controller'.length)}:${args[0]??0}`);
        });
      }
      nativeDispatchEffectController({
        ...input,battleModeValue:effectId===0x42?1:0,actorHp:10,
        hasEffectSource:true,dependencies:deps
      });
      const [address,argument,mask]=routes[effectId];
      expect([calls[0],input.state[0x254]],`effect ${effectId}`)
        .toEqual([`${address}:${argument}`,mask]);
    }
  });

  it('stops 0x423CC0 before presentation when target eligibility fails',()=>{
    const input=fixture(0x3d,2);
    nativeInitializeEffectController(input);
    const state=input.state;
    state[0x0c]=7;
    state[0x0d]=8;
    const calls:string[]=[];
    nativeExecuteSingleTargetEffect(state,{
      clearTargetCursor:()=>calls.push('clear'),
      targetEligible:(...args)=>{
        calls.push(`eligible:${args.join(',')}`);
        return 0;
      },
      prepareEffectPresentation:()=>calls.push('prepare'),
      executeEffectTargets:()=>calls.push('execute'),
      scoreEffectTarget:()=>{calls.push('scoreTarget');return 1;},
      scoreEffectAmbush:()=>{calls.push('scoreAmbush');return 2;}
    });
    expect([state[0x0c],state[0x0d]]).toEqual([2,2]);
    expect(calls).toEqual(['clear','eligible:61,2,2,1']);
  });

  it('preserves the 0x423CC0 success call order and state writes',()=>{
    const input=fixture(0x3f,3);
    nativeInitializeEffectController(input);
    const state=input.state;
    state[0x0c]=6;
    state[0x0d]=7;
    state[0x254]=0xaf;
    state[0x255]=0;
    const calls:string[]=[];
    nativeExecuteSingleTargetEffect(state,{
      clearTargetCursor:()=>calls.push('clear'),
      targetEligible:(...args)=>{
        calls.push(`eligible:${args.join(',')}`);
        return 1;
      },
      prepareEffectPresentation:()=>calls.push('prepare'),
      executeEffectTargets:()=>calls.push('execute'),
      scoreEffectTarget:()=>{calls.push('scoreTarget');return 0x1234;},
      scoreEffectAmbush:()=>{calls.push('scoreAmbush');return 0x5678;}
    });
    expect(calls).toEqual([
      'clear','eligible:63,3,3,1','prepare','execute','scoreTarget','scoreAmbush'
    ]);
    expect([state[0x0c],state[0x0d],state[0x255]]).toEqual([3,3,0xaf]);
    expect([dword(state,0x2d0),dword(state,0x2d4)]).toEqual([0x1234,0x5678]);
    expect([...state.slice(0x4ac,0x4b0)]).toEqual([1,0,0,0]);
  });

  function chargingInput(maximum:number,otherValue:number){
    const input=fixture(0x3e,1);
    nativeInitializeEffectController(input);
    const actorRecord={bytes:new Uint8Array(0x48)};
    actorRecord.bytes[0x2c]=20;
    const characterRecords=Array.from({length:8},()=>({bytes:new Uint8Array(0x48)}));
    characterRecords[7].bytes[0x2c]=10;
    characterRecords[7].bytes[0x20]=20;
    setDword(input.battleRecords[1].bytes,0x10,maximum);
    setDword(input.battleRecords[1].bytes,0x14,otherValue);
    const classRecords=Array.from({length:8},()=>({bytes:new Uint8Array(0x19)}));
    classRecords[0].bytes[0x11]=10;
    input.state[0x254]=0x90;
    input.state[0x255]=0;
    return {
      input,actorRecord,characterRecords,classRecords,
      attributeSlots:[{slot:0,itemId:0,byte1:0}],
      attributeItems:[{
        id:0,categoryByte:30,baseValue:0,growthValue:0,
        equipmentEffectCategory:255,secondaryValue:0
      }]
    };
  }

  it('stops 0x423D6C before presentation when target eligibility fails',()=>{
    const setup=chargingInput(50,30),calls:string[]=[];
    nativeExecuteChargingEffect({
      state:setup.input.state,actorRecord:setup.actorRecord,
      battleRecords:setup.input.battleRecords,
      characterRecords:setup.characterRecords,
      effectDefinitions:setup.input.effectDefinitions,
      classRecords:setup.classRecords,activeUnitId:7,
      attributeSlots:setup.attributeSlots,attributeItems:setup.attributeItems,
      dependencies:{
        targetEligible:(...args)=>{calls.push(`eligible:${args.join(',')}`);return 0;},
        prepareEffectPresentation:()=>calls.push('prepare'),
        executeEffectTargets:()=>calls.push('execute')
      }
    });
    expect(calls).toEqual(['eligible:62,1,1,1']);
    expect(setup.input.state[0x255]).toBe(0);
  });

  it('preserves both 0x423D6C coordinate layouts and clamps',()=>{
    for(const [maximum,otherValue,extent,charge] of [
      [50,30,49,10],[51,40,50,20]
    ] as const){
      const setup=chargingInput(maximum,otherValue),calls:string[]=[];
      const state=setup.input.state;
      nativeExecuteChargingEffect({
        state,actorRecord:setup.actorRecord,
        battleRecords:setup.input.battleRecords,
        characterRecords:setup.characterRecords,
        effectDefinitions:setup.input.effectDefinitions,
        classRecords:setup.classRecords,activeUnitId:7,
        attributeSlots:setup.attributeSlots,attributeItems:setup.attributeItems,
        dependencies:{
          targetEligible:()=>1,
          prepareEffectPresentation:()=>calls.push('prepare'),
          executeEffectTargets:()=>calls.push('execute')
        }
      });
      expect(calls).toEqual(['prepare','execute']);
      expect([dword(state,0x88),state[0x255]]).toEqual([extent,0x90]);
      expect(dword(state,0x84)|0).toBe(charge);
      expect([dword(state,0x2d0),dword(state,0x2d4)]).toEqual([5,2]);
      expect([...state.slice(0x4ac,0x4b0)]).toEqual([1,0,0,0]);
    }
  });

  function multiTargetInput(){
    const input=fixture(0x27,1);
    nativeInitializeEffectController(input);
    input.state[0x254]=0x80;
    input.state[0x255]=0;
    input.state[0x256]=0;
    const actorRecord={bytes:new Uint8Array(0x48)};
    actorRecord.bytes[0x2c]=20;
    const characterRecords=Array.from({length:10},()=>({bytes:new Uint8Array(0x48)}));
    characterRecords[8].bytes[0x2c]=10;
    characterRecords[9].bytes[0x2c]=20;
    setDword(characterRecords[8].bytes,0x1c,200);
    setDword(characterRecords[9].bytes,0x1c,200);
    characterRecords[8].bytes[0x20]=20;
    characterRecords[9].bytes[0x20]=20;
    setDword(input.battleRecords[1].bytes,0,8);
    setDword(input.battleRecords[1].bytes,0x10,100);
    setDword(input.battleRecords[35].bytes,0,8);
    setDword(input.battleRecords[35].bytes,0x10,100);
    input.battleRecords[35].bytes[6]=5;
    input.battleRecords[35].bytes[7]=4;
    setDword(input.battleRecords[36].bytes,0,9);
    setDword(input.battleRecords[36].bytes,0x10,200);
    input.battleRecords[36].bytes[6]=4;
    input.battleRecords[36].bytes[7]=5;
    setDword(input.battleRecords[2].bytes,0,8);
    setDword(input.battleRecords[2].bytes,0x10,100);
    input.battleRecords[2].bytes[6]=5;
    input.battleRecords[2].bytes[7]=4;
    setDword(input.battleRecords[3].bytes,0,9);
    setDword(input.battleRecords[3].bytes,0x10,200);
    input.battleRecords[3].bytes[6]=4;
    input.battleRecords[3].bytes[7]=5;
    const classRecords=Array.from({length:8},()=>({bytes:new Uint8Array(0x19)}));
    classRecords[0].bytes[0x11]=10;
    return {
      input,actorRecord,characterRecords,classRecords,
      attributeSlots:[{slot:0,itemId:0,byte1:0}],
      attributeItems:[{
        id:0,categoryByte:30,baseValue:0,growthValue:0,
        equipmentEffectCategory:255,secondaryValue:0
      }],
      targetEquipmentValue:(slot:number)=>slot===2?50:60,
      rangeMemory:rangeMemory([[1,5,5],[2,5,4],[3,4,5]])
    };
  }

  it('stops 0x42378D before target generation when eligibility fails',()=>{
    const setup=multiTargetInput(),calls:string[]=[];
    nativeExecuteMultiTargetEffect({
      state:setup.input.state,actorRecord:setup.actorRecord,
      battleRecords:setup.input.battleRecords,
      characterRecords:setup.characterRecords,
      effectDefinitions:setup.input.effectDefinitions,
      classRecords:setup.classRecords,activeUnitId:8,
      attributeSlots:setup.attributeSlots,attributeItems:setup.attributeItems,
      targetEquipmentValue:setup.targetEquipmentValue,
      ...setup.rangeMemory,
      dependencies:{
        selectCurrentTarget:()=>{calls.push('select');return 1;},
        targetEligible:()=>{calls.push('eligible');return 0;},
        prepareEffectPresentation:()=>calls.push('prepare'),
        executeEffectTargets:()=>calls.push('execute')
      }
    });
    expect(calls).toEqual(['select','eligible']);
  });

  it('preserves the 0x42378D two-target score and mask loop',()=>{
    const setup=multiTargetInput(),calls:string[]=[];
    const state=setup.input.state;
    expect(nativeEquipmentAttributeSlotScore(
      setup.attributeSlots,setup.attributeItems
    )).toBe(10);
    expect(nativeEffectPrimaryScore({
      available:1,effectRelation:0,effectId:0x27,actorLevel:20,targetLevel:10,
      targetHp:100,targetScore:(-25)>>>0,targetUnitId:8,activeUnitId:8,
      equipmentValue:10
    })).toBe(5);
    nativeExecuteMultiTargetEffect({
      state,actorRecord:setup.actorRecord,
      battleRecords:setup.input.battleRecords,
      characterRecords:setup.characterRecords,
      effectDefinitions:setup.input.effectDefinitions,
      classRecords:setup.classRecords,activeUnitId:8,
      attributeSlots:setup.attributeSlots,attributeItems:setup.attributeItems,
      rng:new NativeGameRng(1),
      targetEquipmentValue:(slot)=>{calls.push(`equip:${slot}`);return setup.targetEquipmentValue(slot);},
      ...setup.rangeMemory,
      dependencies:{
        selectCurrentTarget:()=>{calls.push('select');return 1;},
        targetEligible:()=>{calls.push('eligible');return 1;},
        prepareEffectPresentation:()=>calls.push('prepare'),
        executeEffectTargets:()=>calls.push('execute')
      }
    });
    expect(calls).toEqual([
      'select','eligible','equip:1','equip:2','equip:3','prepare','execute'
    ]);
    expect([dword(state,0x2d0),dword(state,0x2d4)]).toEqual([10,3]);
    expect([dword(state,0x2d8),dword(state,0x2dc)]).toEqual([24,20]);
    expect([state[0x255],state[0x256]]).toEqual([0x80,0x80]);
    expect([dword(state,0x84)|0,dword(state,0x88)|0]).toEqual([-40,-40]);
    expect([...state.slice(0x4ac,0x4b0)]).toEqual([1,0,0,0]);
  });

  it('uses the selected source-slot power for every 0x43C548 target',()=>{
    const setup=multiTargetInput();
    // Battle records 2 and 3 resolve character 8 and 9 respectively. The
    // native `this` record remains each current target, but 0x43C548 reads the
    // FUN_0043F5E3 power from `param_2`, which controller 0x42378D supplies as
    // state[1] (slot 1). Both targets must therefore use character 8's power.
    setup.characterRecords[8].bytes[0x17]=20;
    setup.characterRecords[9].bytes[0x17]=100;
    const sourcePower=nativeTargetPower({
      battleRecord:setup.input.battleRecords[1],
      characterRecord:setup.characterRecords[8],
      slots:setup.attributeSlots,items:setup.attributeItems
    });
    const expected=-((sourcePower/10|0)+0x28);
    nativeExecuteMultiTargetEffect({
      state:setup.input.state,actorRecord:setup.actorRecord,
      battleRecords:setup.input.battleRecords,
      characterRecords:setup.characterRecords,
      effectDefinitions:setup.input.effectDefinitions,
      classRecords:setup.classRecords,activeUnitId:8,
      attributeSlots:setup.attributeSlots,attributeItems:setup.attributeItems,
      rng:new NativeGameRng(1),
      targetEquipmentValue:setup.targetEquipmentValue,
      ...setup.rangeMemory,
      dependencies:{
        selectCurrentTarget:()=>1,targetEligible:()=>1,
        prepareEffectPresentation:()=>{},
        executeEffectTargets:()=>{}
      }
    });
    expect([
      dword(setup.input.state,0x84)|0,
      dword(setup.input.state,0x88)|0
    ]).toEqual([expected,expected]);
  });

  function chanceTargetInput(){
    const setup=multiTargetInput();
    const input=fixture(0x39,1);
    input.battleRecords=setup.input.battleRecords;
    nativeInitializeEffectController(input);
    input.battleRecords[1].bytes[4]=1;
    input.battleRecords[2].bytes[4]=2;
    setDword(input.battleRecords[2].bytes,0,8);
    setDword(input.battleRecords[2].bytes,0x10,100);
    input.battleRecords[2].bytes[5]=1;
    input.battleRecords[2].bytes[0x1e]=2;
    input.battleRecords[2].bytes[6]=5;
    input.battleRecords[2].bytes[7]=4;
    input.battleRecords[3].bytes[4]=3;
    setDword(input.battleRecords[3].bytes,0,9);
    setDword(input.battleRecords[3].bytes,0x10,200);
    input.battleRecords[3].bytes[5]=1;
    input.battleRecords[3].bytes[0x1e]=2;
    input.battleRecords[3].bytes[6]=4;
    input.battleRecords[3].bytes[7]=5;
    input.state[0x254]=0xb8;
    input.state[0x255]=0xff;
    input.state[0x256]=0xff;
    return {
      ...setup,input,
      rangeMemory:rangeMemory([[1,5,5],[2,5,4],[3,4,5]])
    };
  }

  it('stops 0x4423960 before target generation when eligibility fails',()=>{
    const setup=chanceTargetInput(),calls:string[]=[];
    nativeExecuteChanceTargetEffect({
      state:setup.input.state,actorRecord:setup.actorRecord,
      battleRecords:setup.input.battleRecords,
      characterRecords:setup.characterRecords,
      effectDefinitions:setup.input.effectDefinitions,
      classRecords:setup.classRecords,activeUnitId:8,
      attributeSlots:setup.attributeSlots,attributeItems:setup.attributeItems,
      targetEquipmentValue:setup.targetEquipmentValue,
      ...setup.rangeMemory,
      dependencies:{
        selectCurrentTarget:()=>{calls.push('select');return 1;},
        targetEligible:()=>{calls.push('eligible');return 0;},
        prepareEffectPresentation:()=>calls.push('prepare'),
        executeEffectTargets:()=>calls.push('execute')
      }
    });
    expect(calls).toEqual(['select','eligible']);
  });

  it('preserves the 0x4423960 chance and score loop',()=>{
    const setup=chanceTargetInput(),calls:string[]=[];
    const state=setup.input.state;
    nativeExecuteChanceTargetEffect({
      state,actorRecord:setup.actorRecord,
      battleRecords:setup.input.battleRecords,
      characterRecords:setup.characterRecords,
      effectDefinitions:setup.input.effectDefinitions,
      classRecords:setup.classRecords,activeUnitId:8,
      attributeSlots:setup.attributeSlots,attributeItems:setup.attributeItems,
      targetEquipmentValue:(slot)=>{calls.push(`equip:${slot}`);return setup.targetEquipmentValue(slot);},
      ...setup.rangeMemory,rng:new NativeGameRng(1),
      dependencies:{
        selectCurrentTarget:()=>{calls.push('select');return 1;},
        targetEligible:()=>{calls.push('eligible');return 1;},
        prepareEffectPresentation:()=>calls.push('prepare'),
        executeEffectTargets:()=>calls.push('execute')
      }
    });
    expect(calls).toEqual([
      'select','eligible','equip:1','equip:2','equip:3',
      'prepare','execute'
    ]);
    expect([dword(state,0x2d0),dword(state,0x2d4)]).toEqual([10,3]);
    expect([dword(state,0x2d8),dword(state,0x2dc)]).toEqual([0,0]);
    expect([state[0x255],state[0x256]]).toEqual([0,0xb8]);
    expect([...state.slice(0x4ac,0x4b0)]).toEqual([1,0,0,0]);
  });

  function weatherInput(effectId:number){
    const template=multiTargetInput();
    const input=fixture(effectId,1);
    input.battleRecords=template.input.battleRecords;
    nativeInitializeEffectController(input);
    input.battleRecords[1].bytes[4]=1;
    input.battleRecords[2].bytes[4]=2;
    input.state[0x255]=0xff;
    return {...template,input};
  }

  it('preserves the 0x423B2F weather selectors, masks and branches',()=>{
    for(const [effectId,selector,mask,selected,current] of [
      [0x3a,2,0xc0,55,55],[0x3b,0,0xc1,60,55],[0x3c,1,0xc2,70,70]
    ] as const){
      const setup=weatherInput(effectId),calls:string[]=[];
      const state=setup.input.state;
      nativeExecuteWeatherEffect({
        state,actorRecord:setup.actorRecord,
        battleRecords:setup.input.battleRecords,
        characterRecords:setup.characterRecords,
        effectDefinitions:setup.input.effectDefinitions,
        classRecords:setup.classRecords,activeUnitId:8,
        attributeSlots:setup.attributeSlots,attributeItems:setup.attributeItems,
        currentWeatherValue:current,
        dependencies:{
          lookupWeatherState:(value)=>{calls.push(`lookup:${value}`);return selected;},
          prepareEffectPresentation:()=>calls.push('prepare'),
          showDefaultWeatherEffect:()=>calls.push('default'),
          applyWeatherEffect:(_state,value)=>calls.push(`apply:${value}`)
        }
      });
      expect(calls).toEqual([
        `lookup:${selector}`,'prepare',selected===current?'default':`apply:${selected}`
      ]);
      expect([state[0x255],dword(state,0x84)]).toEqual([mask,selected]);
      expect([dword(state,0x2d0),dword(state,0x2d4)]).toEqual([5,2]);
      expect([...state.slice(0x4ac,0x4b0)]).toEqual([1,0,0,0]);
    }
  });

  function magnitudeTargetInput(){
    const template=multiTargetInput();
    const input=fixture(0,1);
    input.battleRecords=template.input.battleRecords;
    nativeInitializeEffectController(input);
    input.state[0x254]=0x40;
    input.state[0x255]=0xff;
    input.state[0x256]=0xff;
    return {
      ...template,input,
      rangeMemory:rangeMemory([[1,5,5],[35,5,4],[36,4,5]])
    };
  }

  it('stops 0x42313E before target generation when eligibility fails',()=>{
    const setup=magnitudeTargetInput(),calls:string[]=[];
    nativeExecuteMagnitudeTargetEffect({
      state:setup.input.state,actorRecord:setup.actorRecord,
      battleRecords:setup.input.battleRecords,
      characterRecords:setup.characterRecords,
      effectDefinitions:setup.input.effectDefinitions,
      classRecords:setup.classRecords,activeUnitId:8,
      attributeSlots:setup.attributeSlots,attributeItems:setup.attributeItems,
      targetEquipmentValue:setup.targetEquipmentValue,
      dependencies:{
        selectCurrentTarget:()=>{calls.push('select');return 1;},
        targetEligible:()=>{calls.push('eligible');return 0;},
        effectMagnitude:()=>{calls.push('magnitude');return 1;},
        prepareEffectPresentation:()=>calls.push('prepare'),
        executeEffectTargets:()=>calls.push('execute')
      }
    });
    expect(calls).toEqual(['select','eligible']);
  });

  it('preserves the 0x42313E magnitude masks and score loop',()=>{
    const setup=magnitudeTargetInput(),calls:string[]=[];
    const state=setup.input.state;
    nativeExecuteMagnitudeTargetEffect({
      state,actorRecord:setup.actorRecord,
      battleRecords:setup.input.battleRecords,
      characterRecords:setup.characterRecords,
      effectDefinitions:setup.input.effectDefinitions,
      classRecords:setup.classRecords,activeUnitId:8,
      attributeSlots:setup.attributeSlots,attributeItems:setup.attributeItems,
      targetEquipmentValue:(slot)=>{calls.push(`equip:${slot}`);return setup.targetEquipmentValue(slot);},
      ...setup.rangeMemory,
      dependencies:{
        selectCurrentTarget:()=>{calls.push('select');return 1;},
        targetEligible:()=>{calls.push('eligible');return 1;},
        effectMagnitude:(_slot,target,_effect)=>{
          calls.push(`magnitude:${target}`);
          return target===35?25:0;
        },
        prepareEffectPresentation:()=>calls.push('prepare'),
        executeEffectTargets:()=>calls.push('execute')
      }
    });
    expect(calls).toEqual([
      'select','eligible','magnitude:1','equip:1',
      'magnitude:35','equip:35',
      'magnitude:36','equip:36','prepare','execute'
    ]);
    expect([dword(state,0x2d0),dword(state,0x2d4)]).toEqual([10,3]);
    expect([dword(state,0x2d8),dword(state,0x2dc)]).toEqual([0,24]);
    expect([state[0x255],state[0x256]]).toEqual([0,0x40]);
    expect([dword(state,0x84),dword(state,0x88)]).toEqual([0,25]);
    expect([...state.slice(0x4ac,0x4b0)]).toEqual([1,0,0,0]);
  });

  function statusTargetInput(effectId:number){
    const template=multiTargetInput();
    const input=fixture(effectId,1);
    input.battleRecords=template.input.battleRecords;
    nativeInitializeEffectController(input);
    input.battleRecords[1].bytes[4]=1;
    input.battleRecords[2].bytes[4]=2;
    setDword(input.battleRecords[2].bytes,0,8);
    setDword(input.battleRecords[2].bytes,0x10,100);
    input.battleRecords[2].bytes[6]=4;
    input.battleRecords[2].bytes[7]=5;
    input.battleRecords[3].bytes[4]=3;
    setDword(input.battleRecords[3].bytes,0,9);
    setDword(input.battleRecords[3].bytes,0x10,200);
    input.battleRecords[3].bytes[6]=5;
    input.battleRecords[3].bytes[7]=4;
    input.state[0x255]=0xff;
    input.state[0x256]=0xff;
    return {
      ...template,input,
      rangeMemory:effectId===0x1f
        ?rangeMemory([[1,5,5],[35,5,4],[36,4,5]])
        :rangeMemory([[1,5,5],[2,5,4],[3,4,5]])
    };
  }

  it('preserves 0x42335B argument modes, chance masks and scores',()=>{
    const setup=statusTargetInput(0x17),calls:string[]=[];
    const state=setup.input.state;
    state[0x254]=0x62;
    state.fill(7,0x4ad,0x4b0);
    nativeExecuteStatusTargetEffect({
      state,actorRecord:setup.actorRecord,argument:1,
      battleRecords:setup.input.battleRecords,
      characterRecords:setup.characterRecords,
      effectDefinitions:setup.input.effectDefinitions,
      classRecords:setup.classRecords,activeUnitId:8,
      attributeSlots:setup.attributeSlots,attributeItems:setup.attributeItems,
      targetEquipmentValue:(slot)=>{calls.push(`equip:${slot}`);return setup.targetEquipmentValue(slot);},
      ...setup.rangeMemory,rng:new SequenceRng([0,99]),
      dependencies:{
        selectCurrentTarget:(_effect,_slot,_shape,mode)=>{
          calls.push(`select:${mode}`);return 1;
        },
        targetEligible:()=>{calls.push('eligible');return 1;},
        prepareEffectPresentation:()=>calls.push('prepare'),
        executeEffectTargets:()=>calls.push('execute')
      }
    });
    expect(calls).toEqual([
      'select:3','eligible','equip:1','equip:2','equip:3',
      'prepare','execute'
    ]);
    expect([dword(state,0x2d0),dword(state,0x2d4)]).toEqual([10,3]);
    expect([dword(state,0x2d8),dword(state,0x2dc)]).toEqual([0,0]);
    expect([state[0x255],state[0x256]]).toEqual([0x62,0]);
    expect([...state.slice(0x4ac,0x4b0)]).toEqual([1,0,0,0]);
  });

  it('preserves 0x4423549 chance, magnitude and score order',()=>{
    const setup=statusTargetInput(0x1f),calls:string[]=[];
    const state=setup.input.state;
    state[0x254]=0x71;
    state.fill(7,0x4ad,0x4b0);
    nativeExecuteMagnitudeStatusTargetEffect({
      state,actorRecord:setup.actorRecord,argument:0,
      battleRecords:setup.input.battleRecords,
      characterRecords:setup.characterRecords,
      effectDefinitions:setup.input.effectDefinitions,
      classRecords:setup.classRecords,activeUnitId:8,
      attributeSlots:setup.attributeSlots,attributeItems:setup.attributeItems,
      targetEquipmentValue:(slot)=>{calls.push(`equip:${slot}`);return setup.targetEquipmentValue(slot);},
      ...setup.rangeMemory,rng:new SequenceRng([0,99]),
      dependencies:{
        selectCurrentTarget:(_effect,_slot,_shape,mode)=>{
          calls.push(`select:${mode}`);return 1;
        },
        targetEligible:()=>{calls.push('eligible');return 1;},
        effectMagnitude:(_slot,target,_effect)=>{
          calls.push(`magnitude:${target}`);return target===35?25:0;
        },
        prepareEffectPresentation:()=>calls.push('prepare'),
        executeEffectTargets:()=>calls.push('execute')
      }
    });
    expect(calls).toEqual([
      'select:2','eligible','magnitude:1','equip:1',
      'magnitude:35','equip:35',
      'magnitude:36','equip:36','prepare','execute'
    ]);
    expect([dword(state,0x2d0),dword(state,0x2d4)]).toEqual([10,3]);
    expect([dword(state,0x2d8),dword(state,0x2dc)]).toEqual([0,24]);
    expect([state[0x255],state[0x256]]).toEqual([0x71,0]);
    expect([dword(state,0x84),dword(state,0x88)]).toEqual([0,25]);
    expect([...state.slice(0x4ac,0x4b0)]).toEqual([1,0,0,0]);
  });

  function scannedTargetInput(withTargets:boolean){
    const battleRecords=Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    const characterRecords=Array.from({length:10},()=>({bytes:new Uint8Array(0x48)}));
    characterRecords[7].bytes[0x2c]=10;
    characterRecords[8].bytes[0x2c]=10;
    characterRecords[9].bytes[0x2c]=20;
    setDword(battleRecords[1].bytes,0,7);
    setDword(battleRecords[1].bytes,0x10,100);
    if(withTargets){
      for(const slot of [2,3]){
        battleRecords[slot].bytes[0x0c]=2;
        battleRecords[slot].bytes[4]=40;
        setDword(battleRecords[slot].bytes,0,slot+6);
        setDword(battleRecords[slot].bytes,0x10,slot===2?100:200);
      }
    }
    const input=fixture(0x0e,1);
    input.battleRecords=battleRecords;
    nativeInitializeEffectController(input);
    const classRecords=Array.from({length:8},()=>({bytes:new Uint8Array(0x19)}));
    classRecords[0].bytes[0x11]=10;
    return {
      input,
      actorRecord:{bytes:Uint8Array.from({length:0x48},(_,index)=>index===0x2c?20:0)},
      characterRecords,classRecords,
      attributeSlots:[{slot:0,itemId:0,byte1:0}],
      attributeItems:[{
        id:0,categoryByte:30,baseValue:0,growthValue:0,
        equipmentEffectCategory:255,secondaryValue:0
      }],
      targetEquipmentValue:(slot:number)=>slot===2?50:60,
      rangeMemory:rangeMemory([[1,5,5],[2,4,5],[3,5,4]])
    };
  }

  it('preserves 0x42423A scanned targets, magnitude masks and scores',()=>{
    const setup=scannedTargetInput(true),calls:string[]=[];
    const state=setup.input.state;
    nativeExecuteScannedTargetEffect({
      state,actorRecord:setup.actorRecord,
      battleRecords:setup.input.battleRecords,
      characterRecords:setup.characterRecords,
      effectDefinitions:setup.input.effectDefinitions,
      classRecords:setup.classRecords,activeUnitId:8,
      attributeSlots:setup.attributeSlots,attributeItems:setup.attributeItems,
      targetEquipmentValue:(slot)=>{calls.push(`equip:${slot}`);return setup.targetEquipmentValue(slot);},
      dependencies:{
        targetEligible:(_effect,slot)=>{calls.push(`eligible:${slot}`);return true;},
        effectMagnitude:(_slot,target,_effect)=>{
          calls.push(`magnitude:${target}`);return target===2?25:0;
        },
        fallbackPresentation:()=>calls.push('fallback'),
        prepareEffectPresentation:()=>calls.push('prepare'),
        executeEffectTargets:()=>calls.push('execute')
      }
    });
    expect(calls).toEqual([
      'eligible:2','eligible:3','magnitude:2','equip:2',
      'magnitude:3','equip:3','prepare','execute'
    ]);
    expect([dword(state,0x2d0),dword(state,0x2d4)]).toEqual([10,3]);
    expect([dword(state,0x2d8),dword(state,0x2dc)]).toEqual([20,0]);
    expect([state[0x255],state[0x256]]).toEqual([0x40,0]);
    expect(dword(state,0x4ac)).toBe(1);
  });

  it('preserves the 0x42423A no-target fallback',()=>{
    const setup=scannedTargetInput(false),calls:string[]=[];
    const state=setup.input.state;
    setDword(state,0x84,123);
    state[0x2c8]=0xff;
    nativeExecuteScannedTargetEffect({
      state,actorRecord:setup.actorRecord,
      battleRecords:setup.input.battleRecords,
      characterRecords:setup.characterRecords,
      effectDefinitions:setup.input.effectDefinitions,
      classRecords:setup.classRecords,activeUnitId:8,
      attributeSlots:setup.attributeSlots,attributeItems:setup.attributeItems,
      targetEquipmentValue:setup.targetEquipmentValue,
      dependencies:{
        targetEligible:()=>{calls.push('eligible');return true;},
        effectMagnitude:()=>{calls.push('magnitude');return 1;},
        fallbackPresentation:()=>calls.push('fallback'),
        prepareEffectPresentation:()=>calls.push('prepare'),
        executeEffectTargets:()=>calls.push('execute')
      }
    });
    expect(calls).toEqual(['fallback','execute']);
    expect([dword(state,0x84),state[0x2c8]]).toEqual([0,0]);
    expect(dword(state,0x2d0)).toBe(5);
    expect(dword(state,0x4ac)).toBe(1);
  });

  function sameSideInput(){
    const battleRecords=Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
    const characterRecords=Array.from({length:10},()=>({bytes:new Uint8Array(0x48)}));
    characterRecords[8].bytes[0x2c]=10;
    characterRecords[9].bytes[0x2c]=20;
    setDword(characterRecords[8].bytes,0x1c,200);
    setDword(characterRecords[9].bytes,0x1c,200);
    characterRecords[8].bytes[0x20]=20;
    characterRecords[9].bytes[0x20]=20;
    setDword(battleRecords[1].bytes,0,7);
    setDword(battleRecords[1].bytes,0x10,100);
    for(const slot of [2,3]){
      battleRecords[slot].bytes[0x0c]=2;
      setDword(battleRecords[slot].bytes,0,slot+6);
      setDword(battleRecords[slot].bytes,0x10,slot===2?100:200);
    }
    const input=fixture(0x43,1);
    input.battleRecords=battleRecords;
    nativeInitializeEffectController(input);
    input.battleRecords[1].bytes[4]=1;
    input.battleRecords[2].bytes[4]=2;
    input.battleRecords[3].bytes[4]=3;
    input.state[0x254]=0xbf;
    const classRecords=Array.from({length:8},()=>({bytes:new Uint8Array(0x19)}));
    classRecords[0].bytes[0x11]=10;
    return {
      input,
      actorRecord:{bytes:Uint8Array.from({length:0x48},(_,index)=>index===0x2c?20:0)},
      characterRecords,classRecords,
      attributeSlots:[{slot:0,itemId:0,byte1:0}],
      attributeItems:[{
        id:0,categoryByte:30,baseValue:0,growthValue:0,
        equipmentEffectCategory:255,secondaryValue:0
      }],
      targetEquipmentValue:(slot:number)=>slot===2?50:60,
      rangeMemory:rangeMemory([[1,5,5],[2,4,5],[3,5,4]])
    };
  }

  it('preserves 0x4424513 same-side scoring and HP/state writeback',()=>{
    const setup=sameSideInput(),calls:string[]=[];
    const state=setup.input.state;
    nativeExecuteSameSideEffect({
      state,actorRecord:setup.actorRecord,
      battleRecords:setup.input.battleRecords,
      characterRecords:setup.characterRecords,
      effectDefinitions:setup.input.effectDefinitions,
      classRecords:setup.classRecords,activeUnitId:8,
      attributeSlots:setup.attributeSlots,attributeItems:setup.attributeItems,
      targetEquipmentValue:(slot)=>{calls.push(`equip:${slot}`);return setup.targetEquipmentValue(slot);},
      ...setup.rangeMemory,rng:new NativeGameRng(1),
      dependencies:{
        targetEligible:(_effect,current)=>{
          calls.push(`eligible:${current}`);return true;
        },
        maximumHp:(target)=>{calls.push(`maxhp:${target}`);return 200;},
        applyEffectTargetState:(effect,target)=>calls.push(`apply:${effect}:${target}`),
        prepareEffectPresentation:()=>calls.push('prepare')
      }
    });
    expect(calls).toEqual([
      'eligible:255','eligible:255','equip:2','equip:3',
      'prepare','maxhp:2','apply:67:2','maxhp:3','apply:67:3'
    ]);
    expect([dword(state,0x2d0),dword(state,0x2d4)]).toEqual([10,3]);
    expect([dword(state,0x2d8),dword(state,0x2dc)]).toEqual([20,0]);
    expect([state[0x255],state[0x256]]).toEqual([0xbf,0xbf]);
    expect(dword(setup.input.battleRecords[2].bytes,0x10)).toBe(170);
    expect(dword(setup.input.battleRecords[3].bytes,0x10)).toBe(200);
    expect(dword(state,0x4ac)).toBe(1);
  });

  it('ports both native random draw leaves',()=>{
    class FixedRng extends NativeGameRng {
      constructor(private readonly value:number){super(1);}
      override bounded(bound:number):number{
        expect(bound).toBe(100);
        return this.value;
      }
    }
    expect(nativeRandomChance(new FixedRng(42),43)).toBe(true);
    expect(nativeRandomChance(new FixedRng(43),43)).toBe(false);
    expect(nativeRandomBounded(new NativeGameRng(1),0)).toBe(0);
    expect(nativeRandomBounded(new NativeGameRng(1),1)).toBe(0);
  });

  it('preserves all eight 0x423EDC random target modes',()=>{
    const mappings:[number,number,number][]=[
      [0,0x40,25],[1,0x71,0],[2,0x72,0],[3,0x74,0],
      [4,0x70,25],[5,0x6f,0],[6,0xaf,0],[7,0x80,(-100)>>>0]
    ];
    for(const [mode,mask,targetValue] of mappings){
      const template=multiTargetInput();
      const input=fixture(0x26,1);
      input.battleRecords=template.input.battleRecords;
      nativeInitializeEffectController(input);
      input.state[0x254]=0xff;
      const actions:string[]=[];
      const rng=new NativeGameRng(1);
      vi.spyOn(rng,'bounded').mockReturnValue(mode);
      nativeExecuteRandomTargetEffect({
        state:input.state,actorRecord:template.actorRecord,
        battleRecords:input.battleRecords,
        characterRecords:template.characterRecords,
        effectDefinitions:input.effectDefinitions,
        classRecords:template.classRecords,activeUnitId:8,
        attributeSlots:template.attributeSlots,attributeItems:template.attributeItems,
        targetEquipmentValue:template.targetEquipmentValue,rng,
        ...rangeMemory([[1,5,5],[35,5,4]]),
        dependencies:{
          selectCurrentTarget:()=>1,
          targetEligible:()=>1,
          effectMagnitude:(_slot,_target,effect)=>{
            actions.push(`magnitude:${effect}`);return 25;
          },
          prepareEffectPresentation:()=>actions.push('prepare'),
          executeEffectTargets:()=>actions.push('execute')
        }
      });
      expect(input.state[0x255],`mode ${mode}`).toBe(mask);
      expect(dword(input.state,0x84),`mode ${mode}`).toBe(targetValue);
      expect(actions.at(-2),`mode ${mode}`).toBe('prepare');
      expect(actions.at(-1),`mode ${mode}`).toBe('execute');
      if(mode===0)expect(actions).toContain('magnitude:38');
      if(mode===4)expect(actions).toContain('magnitude:33');
      if(mode===7)expect(actions).not.toContain('reverse');
    }
  });

  it('preserves the 0x424E9E five-success random selection loop',()=>{
    const template=multiTargetInput();
    const input=fixture(0x40,1);
    input.battleRecords=template.input.battleRecords;
    nativeInitializeEffectController(input);
    input.state[0x254]=0x40;
    const calls:string[]=[];
    expect(nativeRangeTargetSlots({
      actorSlot:1,origin:{x:5,y:5},mode:1,relation:0,width:10,height:10,
      occupants:[
        {slot:1,x:5,y:5,hp:100},{slot:35,x:5,y:4,hp:100},
        {slot:36,x:4,y:5,hp:100},{slot:37,x:5,y:6,hp:100}
      ]
    })).toEqual([35,37,36]);
    const rng=new NativeGameRng(1);
    vi.spyOn(rng,'bounded').mockImplementation((bound:number)=>{
      calls.push(`draw:${bound}`);
      return bound===3?1:0;
    });
    nativeExecuteRandomSelectionEffect({
      state:input.state,actorRecord:template.actorRecord,
      battleRecords:input.battleRecords,
      characterRecords:template.characterRecords,
      effectDefinitions:input.effectDefinitions,
      classRecords:template.classRecords,activeUnitId:8,
      attributeSlots:template.attributeSlots,attributeItems:template.attributeItems,
      targetEquipmentValue:template.targetEquipmentValue,rng,
      ...rangeMemory([[1,5,5],[35,5,4],[36,4,5],[37,5,6]]),
      dependencies:{
        selectCurrentTarget:()=>{calls.push('select');return 1;},
        targetAlive:(target)=>{calls.push(`alive:${target}`);return target===36;},
        effectMagnitude:(_slot,target,_effect)=>{
          calls.push(`magnitude:${target}`);return target===36?25:0;
        },
        fallbackPresentation:()=>calls.push('fallback'),
        prepareRandomSelection:()=>calls.push('random-present'),
        prepareEffectPresentation:()=>calls.push('prepare'),
        executeEffectTargets:()=>calls.push('execute')
      }
    });
    expect(calls.filter(value=>value==='magnitude:36')).toHaveLength(5);
    expect(calls.filter(value=>value==='prepare')).toHaveLength(5);
    expect(calls.filter(value=>value==='execute')).toHaveLength(5);
    expect(calls.filter(value=>value==='alive:36')).toHaveLength(5);
    expect(calls.slice(0,5)).toEqual([
      'select','fallback','random-present','draw:3','alive:37'
    ]);
    expect([dword(input.state,0x84),input.state[0x255]])
      .toEqual([25,0x40]);
    expect([dword(input.state,0x2d0),dword(input.state,0x2d4),dword(input.state,0x2d8)])
      .toEqual([10,3,24]);
    expect(dword(input.state,0x4ac)).toBe(1);
  });

  it('preserves all seven 0x4424810 random mask and apply branches',()=>{
    const masks=[0x71,0x72,0x74,0x70,0x6f,0xaf,0x80];
    for(let mode=0;mode<7;mode++){
      const battleRecords=Array.from({length:0x73},()=>({bytes:new Uint8Array(0x24)}));
      battleRecords[2].bytes[0x0c]=2;
      setDword(battleRecords[2].bytes,0,8);
      setDword(battleRecords[2].bytes,0x10,100);
      const input=fixture(0x42,1);
      input.battleRecords=battleRecords;
      nativeInitializeEffectController(input);
      const characterRecords=Array.from({length:10},()=>({bytes:new Uint8Array(0x48)}));
      characterRecords[8].bytes[0x2c]=10;
      setDword(characterRecords[8].bytes,0x1c,200);
      characterRecords[8].bytes[0x20]=20;
      const classRecords=Array.from({length:8},()=>({bytes:new Uint8Array(0x19)}));
      classRecords[0].bytes[0x11]=10;
      const calls:string[]=[];
      let phase=0;
      const rng=new NativeGameRng(1);
      vi.spyOn(rng,'bounded').mockReturnValue(mode);
      nativeExecuteFinalEffect({
        state:input.state,
        actorRecord:{bytes:Uint8Array.from({length:0x48},(_,index)=>index===0x2c?20:0)},
        battleRecords,characterRecords,
        effectDefinitions:input.effectDefinitions,
        classRecords,activeUnitId:8,classIds:[0,0,0],
        attributeSlots:[{slot:0,itemId:0,byte1:0}],
        attributeItems:[{
          id:0,categoryByte:30,baseValue:0,growthValue:0,
          equipmentEffectCategory:255,secondaryValue:0
        }],
        targetEquipmentValue:()=>50,rng,
        dependencies:{
          targetEligible:()=>true,
          maximumHp:()=>{calls.push('maxhp');return 200;},
          refreshActor:(actor)=>calls.push(`refresh:${actor}`),
          showTargetEffect:(target)=>calls.push(`show:${target}`),
          effectVariantByte:()=>phase,
          advanceEffectVariant:()=>{phase=(phase+1)&7;calls.push(`phase:${phase}`);},
          prepareEffectPresentation:()=>calls.push('prepare'),
          prepareControllerPresentation:()=>calls.push('controller')
        }
      });
      expect(input.state[0x255],`mode ${mode}`).toBe(masks[mode]);
      expect(calls.slice(0,2)).toEqual(['prepare','controller']);
      expect(calls.at(-1)).toBe('show:2');
      if(mode===6){
        expect(dword(input.state,0x84)).toBe((-100)>>>0);
        expect([...calls]).toEqual([
          'prepare','controller','phase:1','phase:2','maxhp','show:2'
        ]);
        expect(dword(battleRecords[2].bytes,0x10)).toBe(200);
      }else{
        const refreshCount=[1,1,1,1,4,5][mode];
        expect(calls.filter(value=>value==='refresh:8')).toHaveLength(refreshCount);
        if(mode===0)expect(battleRecords[2].bytes[0x1e]&8).toBe(8);
        if(mode===1)expect(battleRecords[2].bytes[0x1e]&2).toBe(2);
        if(mode===2)expect(battleRecords[2].bytes[0x1e]&4).toBe(4);
        if(mode===3)expect(battleRecords[2].bytes[0x1e]&0x10).toBe(0x10);
        if(mode===5){
          expect([battleRecords[2].bytes[0x18],battleRecords[2].bytes[0x19],
            battleRecords[2].bytes[0x1b],battleRecords[2].bytes[0x1c],
            battleRecords[2].bytes[0x1d]]).toEqual([3,3,3,3,3]);
        }
      }
    }
  });
});
