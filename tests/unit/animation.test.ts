import {describe,expect,it} from 'vitest';
import {
  NATIVE_ATTACK_POSE_FRAMES,NATIVE_IDLE_WAIT_MS,NATIVE_IDLE_WAIT_TICKS,
  nativeActorIdleFrame,nativeActorInjured,nativeActorRenderOverlay,
  nativeAttackBankSelection,nativeAttackSoundEvent,nativeDamageDisplayFrames,
  nativeUnitSpecialIndex
} from '../../src/native/functions/animation';

describe('native actor animation selectors',()=>{
  function actor(
    direction=0,flags=0,status=0,hp=100
  ){
    const bytes=new Uint8Array(0x24);
    bytes[0x0d]=flags;
    bytes[0x0f]=direction;
    bytes[0x1e]=status;
    bytes.set([hp,0,0,0],0x10);
    return {bytes};
  }

  it('preserves the 0x44015A injured-pose gate',()=>{
    expect(nativeActorInjured(actor(0,0,0,20),100)).toBe(false);
    expect(nativeActorInjured(actor(0,0,0,19),100)).toBe(true);
    expect(nativeActorInjured(actor(0,0x20,0,100),100)).toBe(true);
  });

  it('selects the 0x43E572 idle and acted banks',()=>{
    expect(nativeActorIdleFrame(actor(0,0,0,100),0,100)).toBe(2);
    expect(nativeActorIdleFrame(actor(0,0,0,100),1,100)).toBe(3);
    expect(nativeActorIdleFrame(actor(0,0,2,100),4,100)).toBe(3);
    expect(nativeActorIdleFrame(actor(1,0,0,100),0,100)).toBe(4);
    expect(nativeActorIdleFrame(actor(0,2,0,100),0,100)).toBe(7);
    expect(nativeActorIdleFrame(actor(1,6,0,100),0,100)).toBe(8);
    expect(nativeActorIdleFrame(actor(3,0,0,19),7,100)).toBe(9);
  });

  it('uses the native 0x455CB2 eight-tick idle cadence',()=>{
    expect(NATIVE_IDLE_WAIT_TICKS).toBe(8);
    expect(NATIVE_IDLE_WAIT_MS).toBe(400);
  });

  it('uses the native movement-sheet attack pose bank',()=>{
    expect(NATIVE_ATTACK_POSE_FRAMES).toEqual([7,8,6,8]);
  });

  it('maps battle classes to their UNIT_SPC resource index',()=>{
    expect(nativeUnitSpecialIndex(5,0)).toBe(15);
    expect(nativeUnitSpecialIndex(5,1)).toBe(16);
    expect(nativeUnitSpecialIndex(5,3)).toBe(17);
    expect(nativeUnitSpecialIndex(40,0)).toBe(108);
  });

  it('preserves 0x403B8F attack bank and east mirroring',()=>{
    expect(nativeAttackBankSelection(108,0)).toEqual({
      resourceIndex:108,bank:1,mirrored:false
    });
    expect(nativeAttackBankSelection(108,1)).toEqual({
      resourceIndex:108,bank:2,mirrored:true
    });
    expect(nativeAttackBankSelection(108,2)).toEqual({
      resourceIndex:108,bank:0,mirrored:false
    });
    expect(nativeAttackBankSelection(108,3)).toEqual({
      resourceIndex:108,bank:2,mirrored:false
    });
  });

  it('selects 0x4044E9 attack sounds by native phase',()=>{
    expect(nativeAttackSoundEvent({step:2,attackerClassId:0,targetHp:10,
      hpDamage:4,mpDamage:0,resultFlag:0})).toBe(0x22);
    expect(nativeAttackSoundEvent({step:8,attackerClassId:0,targetHp:10,
      hpDamage:4,mpDamage:0,resultFlag:1})).toBe(0x21);
    expect(nativeAttackSoundEvent({step:13,attackerClassId:0,targetHp:0,
      hpDamage:10,mpDamage:0,resultFlag:0})).toBe(7);
    expect(nativeAttackSoundEvent({step:13,attackerClassId:0,targetHp:10,
      hpDamage:0,mpDamage:0,resultFlag:1})).toBe(0x1f);
    expect(nativeAttackSoundEvent({step:13,attackerClassId:0,targetHp:10,
      hpDamage:4,mpDamage:0,resultFlag:1})).toBe(0x24);
  });

  it('rolls 0x450984 HP and MP values over five frames',()=>{
    expect(nativeDamageDisplayFrames(100,20,12,5)).toEqual([
      {hp:100,mp:19},{hp:97,mp:18},{hp:94,mp:17},
      {hp:91,mp:16},{hp:88,mp:15}
    ]);
  });

  it('preserves 0x43EB1F acted-darkening and status-icon selection',()=>{
    expect(nativeActorRenderOverlay(actor(0,6,0,100),0).darkened).toBe(true);
    expect(nativeActorRenderOverlay(actor(0,6,0,0),0).darkened).toBe(false);
    expect(nativeActorRenderOverlay(actor(0,0,16,100),1).statusColor).toBe(false);
    expect(nativeActorRenderOverlay(actor(0,0,16,100),2).statusColor).toBe(true);
    expect(nativeActorRenderOverlay(actor(0,0,2,100),0).icon)
      .toMatchObject({offset:0x1a4c0,x:4,y:0});
    expect(nativeActorRenderOverlay(actor(1,0,6,100),1).icon)
      .toMatchObject({offset:0x1a4c0,x:4,y:0});
    expect(nativeActorRenderOverlay(actor(2,0,10,100),0).icon)
      .toMatchObject({offset:0x1a4c0,x:28,y:0});
  });
});
