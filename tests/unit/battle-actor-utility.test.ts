import {expect,it} from 'vitest';
import {
  nativeBattleCellMatchesActor,nativeCopyBattleActor,nativeCopyObjectSlot,
  nativeMoveActorToPair,nativeSetBattleSelectionTriplet,
  nativeShowSelectedActorTriplet,nativeUpdateActorMoveCoordinates
} from '../../src/native/functions/battleActorUtility';

function actor(){
  return {bytes:new Uint8Array(0x24)};
}

function coordinateHost(valid:boolean){
  return {
    validateMove:()=>valid,
    battlefieldWidth:()=>10,
    battlefieldHeight:()=>10
  };
}

it('preserves 0x44268C coordinate write branches',()=>{
  const invalid=actor();
  nativeUpdateActorMoveCoordinates(invalid,3,4,coordinateHost(false));
  expect([...invalid.bytes.slice(8,11)]).toEqual([0xff,3,4]);

  const valid=actor();
  nativeUpdateActorMoveCoordinates(valid,12,14,coordinateHost(true));
  expect([...valid.bytes.slice(8,11)]).toEqual([0xff,12,14]);

  const outside=actor();
  nativeUpdateActorMoveCoordinates(outside,20,20,coordinateHost(false));
  expect([...outside.bytes]).toEqual([...new Uint8Array(0x24)]);
});

it('forwards 0x45B6D0 coordinate pairs in native order',()=>{
  const target=actor();
  const calls:number[][]=[];
  nativeMoveActorToPair(target,Uint8Array.from([5,6]),{
    validateMove:(_record,x,y)=>{
      calls.push([x,y]);return true;
    },
    battlefieldWidth:()=>10,
    battlefieldHeight:()=>10
  });
  expect(calls).toEqual([[5,6]]);
  expect([...target.bytes.slice(8,11)]).toEqual([0xff,5,6]);
});

it('copies 0x45B700 actor fields and derives action mode +0x0E',()=>{
  const source=actor();
  source.bytes.fill(0x11);
  new DataView(source.bytes.buffer).setUint32(0,0x1234,true);
  source.bytes[6]=7;source.bytes[7]=8;
  source.bytes[8]=9;source.bytes[9]=10;source.bytes[10]=11;
  source.bytes[0xb]=12;source.bytes[0xc]=13;source.bytes[0xd]=14;
  source.bytes[0xe]=15;source.bytes[0xf]=16;
  source.bytes.set([17,18,19,20,21,22,23,24],0x10);
  source.bytes.set([25,26,27,28,29,30],0x19);
  source.bytes.set([31,32,33,34],0x20);
  const destination=actor();
  destination.bytes[4]=2;
  const calls:number[]=[];
  nativeCopyBattleActor(destination,source,{
    characterRecord:unitId=>{
      calls.push(unitId);
      const character=new Uint8Array(0x48);
      character[0x2a]=0;
      return character;
    }
  });
  expect(calls).toEqual([0x1234]);
  expect(destination.bytes[4]).toBe(2);
  expect(destination.bytes[6]).toBe(7);
  expect(destination.bytes[0xe]).toBe(7);
  expect([...destination.bytes.slice(0x10,0x18)]).toEqual(
    [17,18,19,20,21,22,23,24]
  );
  expect(destination.bytes[5]).toBe(0x11);
});

it('queries 0x45B371 any/friendly/enemy/identity cell actors',()=>{
  const friendly=actor();
  new DataView(friendly.bytes.buffer).setUint32(0,0x1234,true);
  friendly.bytes[4]=1;friendly.bytes[0xc]=2;
  new DataView(friendly.bytes.buffer).setUint32(0x10,1,true);
  const host={
    runtimeModeThree:()=>true,
    battlefieldWidth:()=>10,
    battlefieldHeight:()=>10,
    actorAt:(x:number,y:number)=>x===3&&y===4?friendly:undefined
  };
  expect(nativeBattleCellMatchesActor(0x400,3,4,host)).toBe(1);
  expect(nativeBattleCellMatchesActor(0x401,3,4,host)).toBe(1);
  expect(nativeBattleCellMatchesActor(0x402,3,4,host)).toBe(0);
  expect(nativeBattleCellMatchesActor(0x1234,3,4,host)).toBe(1);
  expect(nativeBattleCellMatchesActor(0x400,4,4,host)).toBe(0);
  expect(nativeBattleCellMatchesActor(0x400,3,4,{
    ...host,runtimeModeThree:()=>false
  })).toBe(0);
});

it('copies 12-byte object slots through 0x410077 and 0x45B910',()=>{
  const values=Uint8Array.from([
    1,2,3,4,5,6,7,8,9,10,11,12,13
  ]);
  const calls:Array<[unknown,number,Uint8Array]>=[];
  const host={
    copyObjectSlot:(object:unknown,index:number,bytes:Uint8Array)=>{
      calls.push([object,index,bytes]);
    }
  };
  nativeCopyObjectSlot('object',2,values,host);
  nativeSetBattleSelectionTriplet('object',values,host);
  expect(calls.map(call=>[call[1],[...call[2]]])).toEqual([
    [2,[1,2,3,4,5,6,7,8,9,10,11,12]],
    [3,[1,2,3,4,5,6,7,8,9,10,11,12]]
  ]);
});

it('presents 0x45B5FE unitId,x,y only for active status-2 actors',()=>{
  const target=actor();
  new DataView(target.bytes.buffer).setUint32(0,0x1234,true);
  target.bytes[6]=7;target.bytes[7]=8;target.bytes[0xc]=2;
  const calls:string[]=[];
  const host={
    runtimePaused:()=>false,
    selectedActorObject:()=>'object',
    copyObjectSlot:(object:unknown,index:number,bytes:Uint8Array)=>{
      calls.push(
        `copy:${String(object)}:${index}:${[...bytes].join(',')}`
      );
    },
    refreshOverlay:()=>calls.push('refresh')
  };
  nativeShowSelectedActorTriplet(target,host);
  expect(calls).toEqual([
    'copy:object:3:52,18,0,0,7,8,0,0,0,0,0,0','refresh'
  ]);
  calls.length=0;
  nativeShowSelectedActorTriplet(target,{
    ...host,runtimePaused:()=>true
  });
  target.bytes[0xc]=1;
  nativeShowSelectedActorTriplet(target,host);
  expect(calls).toEqual([]);
});
