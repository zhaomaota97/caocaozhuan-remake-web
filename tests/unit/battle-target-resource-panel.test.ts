import {describe,expect,it} from 'vitest';
import {
  nativeSelectTargetResourcePanel450984
} from '../../src/native/functions/battleTargetResourcePanel';
import {
  nativePrepareBattleUnitDetailValues450036
} from '../../src/native/functions/battleUnitDetailPanel';

function actor(byte5:number){
  const bytes=new Uint8Array(0x24);
  bytes[5]=byte5;
  return{bytes};
}

describe('native target-resource panel dispatch',()=>{
  it('skips 0x450984 when all five change arguments are zero',()=>{
    expect(nativeSelectTargetResourcePanel450984(
      actor(0),0,0,0,0,0,1
    )).toBeUndefined();
  });

  it('uses the 4x2 inline compact path for nonzero actor byte +0x05',()=>{
    expect(nativeSelectTargetResourcePanel450984(
      actor(1),3,1,7,3,4,1
    )).toEqual({
      branch:'compact',frameWidth:4,frameHeight:2,
      drawsStatus:false,drawsItemGrowth:false,
      valueFrameCount:5,itemFrameCount:0,finalWait:8
    });
  });

  it('uses the 4x3 0x450036 detail path for actor byte +0x05 == 0',()=>{
    expect(nativeSelectTargetResourcePanel450984(
      actor(0),3,1,7,3,4,0
    )).toEqual({
      branch:'detail',frameWidth:4,frameHeight:3,
      drawsStatus:true,drawsItemGrowth:true,
      valueFrameCount:5,itemFrameCount:4,finalWait:4
    });
  });
});

describe('0x450036 argument preparation',()=>{
  it('clamps status and both item growth arguments before drawing',()=>{
    const bytes=new Uint8Array(0x48);
    bytes[0x2d]=90;
    bytes[0x2e]=52;bytes[0x2f]=2;bytes[0x30]=95;
    bytes[0x31]=53;bytes[0x32]=2;bytes[0x33]=0xff;
    expect(nativePrepareBattleUnitDetailValues450036(
      {bytes},20,0,20,20,7
    )).toEqual({
      item0Visible:true,item1Visible:true,
      hpChange:20,mpChange:0,statusChange:10,
      itemGrowth0:5,itemGrowth1:0
    });
  });
});
