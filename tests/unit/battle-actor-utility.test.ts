import {expect,it} from 'vitest';
import {
  nativeActionModeAvailable,
  nativeBattleCellMatchesActor,
  nativeActorTerrainAdaptation,
  nativeCopyBattleActor,nativeCopyObjectSlot,
  nativeFindLivingActorByUnitId,nativeMirrorActorById,
  nativeMoveActorById,nativeActorTableByte00,nativeActorTableByte1e,
  nativeResolveLiveUnitId,
  nativeMoveActorToPair,nativeSetBattleSelectionTriplet,
  nativeShowSelectedActorTriplet,nativeTransferActorStatus45a46e,
  nativeUpdateActorMoveCoordinates
} from '../../src/native/functions/battleActorUtility';
import {
  nativeEexActorCoordinateHandler
} from '../../src/native/script/eexAdvancedHandlers';

function makeActor(){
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
  const invalid=makeActor();
  nativeUpdateActorMoveCoordinates(invalid,3,4,coordinateHost(false));
  expect([...invalid.bytes.slice(8,11)]).toEqual([0xff,3,4]);

  const valid=makeActor();
  nativeUpdateActorMoveCoordinates(valid,12,14,coordinateHost(true));
  expect([...valid.bytes.slice(8,11)]).toEqual([0xff,12,14]);

  const outside=makeActor();
  nativeUpdateActorMoveCoordinates(outside,20,20,coordinateHost(false));
  expect([...outside.bytes]).toEqual([...new Uint8Array(0x24)]);
});

it('forwards 0x45B6D0 coordinate pairs in native order',()=>{
  const target=makeActor();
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
  const source=makeActor();
  source.bytes.fill(0x11);
  new DataView(source.bytes.buffer).setUint32(0,0x1234,true);
  source.bytes[6]=7;source.bytes[7]=8;
  source.bytes[8]=9;source.bytes[9]=10;source.bytes[10]=11;
  source.bytes[0xb]=12;source.bytes[0xc]=13;source.bytes[0xd]=14;
  source.bytes[0xe]=15;source.bytes[0xf]=16;
  source.bytes.set([17,18,19,20,21,22,23,24],0x10);
  source.bytes.set([25,26,27,28,29,30],0x19);
  source.bytes.set([31,32,33,34],0x20);
  const destination=makeActor();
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
  const friendly=makeActor();
  new DataView(friendly.bytes.buffer).setUint32(0,0x1234,true);
  friendly.bytes[4]=1;friendly.bytes[0xc]=2;
  new DataView(friendly.bytes.buffer).setUint32(0x10,1,true);
  const host={
    runtimeModeThree:()=>true,
    battlefieldWidth:()=>10,
    battlefieldHeight:()=>10,
    nativeActorAt435884:(x:number,y:number)=>
      x===3&&y===4?friendly:undefined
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

it('looks up 0x456079 slots through inclusive slot 0x72',()=>{
  const records=Array.from({length:0x73},()=>makeActor());
  const actor=records[0x72]!;
  new DataView(actor.bytes.buffer).setUint32(0,0x2345,true);
  actor.bytes[0xc]=1;
  expect(nativeFindLivingActorByUnitId(0x2345,records)).toBe(actor);
  expect(nativeFindLivingActorByUnitId(0x1234,records)).toBeUndefined();
  actor.bytes[0xc]=0;
  expect(nativeFindLivingActorByUnitId(0x2345,records)).toBeUndefined();
});

it('preserves 0x45602B live status, HP and 0xFFFF result',()=>{
  const records=[makeActor()];
  const actor=records[0]!;
  new DataView(actor.bytes.buffer).setUint32(0,0x2345,true);
  actor.bytes[0xc]=2;
  new DataView(actor.bytes.buffer).setUint32(0x10,18,true);
  expect(nativeResolveLiveUnitId(0x2345,records)).toBe(0x2345);
  expect(nativeResolveLiveUnitId(0x12345,records)).toBe(0xffff);
  new DataView(actor.bytes.buffer).setUint32(0x10,0,true);
  expect(nativeResolveLiveUnitId(0x2345,records)).toBe(0xffff);
  new DataView(actor.bytes.buffer).setUint32(0x10,18,true);
  actor.bytes[0xc]=1;
  expect(nativeResolveLiveUnitId(0x2345,records)).toBe(0xffff);
});

it('copies a 0x45A46E actor into the first free opposite-side slot',()=>{
  const source=makeActor();
  new DataView(source.bytes.buffer).setUint32(0,7,true);
  source.bytes[4]=0x23;
  source.bytes[0xc]=1;
  source.bytes[0xd]=0x80;
  const target=makeActor();
  const records=Array.from({length:0x73},()=>makeActor());
  records[0x20]=source;
  records[0]=target;
  const character=new Uint8Array(0x48);
  character[0x2a]=0x22;
  const calls:string[]=[];
  expect(nativeTransferActorStatus45a46e(7,0,{
    battleRecords:records,
    characterRecord:()=>({bytes:character}),
    call:(address:string,...args:unknown[])=>{
      calls.push(`${address}:${args.map(String).join(',')}`);
      return address==='43f935'?0x22:0;
    }
  })).toBe(1);
  expect(character[0x2a]).toBe(0);
  expect(new DataView(target.bytes.buffer).getUint32(0,true)).toBe(7);
  expect(target.bytes[0xd]).toBe(0x80);
  expect(calls).toEqual([
    '43fbd0:[object Object],0',
    '43fe2c:[object Object]'
  ]);
});

it('updates transition actors and missing actors through 0x45A46E',()=>{
  const actor=makeActor();
  new DataView(actor.bytes.buffer).setUint32(0,7,true);
  actor.bytes[0xc]=3;
  const character={bytes:new Uint8Array(0x48)};
  const host={
    battleRecords:[actor],
    characterRecord:()=>character,
    call:()=>0
  };
  expect(nativeTransferActorStatus45a46e(7,2,host)).toBe(1);
  expect(character.bytes[0x2a]).toBe(2);
  expect(nativeTransferActorStatus45a46e(7,2,host)).toBe(1);

  const missingCharacter={bytes:new Uint8Array(0x48)};
  let calls=0;
  expect(nativeTransferActorStatus45a46e(9,3,{
    battleRecords:[],
    characterRecord:()=>missingCharacter,
    call:()=>{
      calls++;
      return 0;
    }
  })).toBe(-1);
  expect(missingCharacter.bytes[0x2a]).toBe(0);
  expect(calls).toBe(0);
});

it('keeps the current friendly actor for 0x45A46E status zero',()=>{
  const source=makeActor();
  new DataView(source.bytes.buffer).setUint32(0,7,true);
  source.bytes[4]=1;
  source.bytes[0xc]=2;
  const free=makeActor();
  const records=Array.from({length:0x73},()=>makeActor());
  records[0x20]=source;
  records[0x23]=free;
  const character={bytes:new Uint8Array(0x48)};
  character.bytes[0x2a]=0x22;
  const calls:string[]=[];
  expect(nativeTransferActorStatus45a46e(7,0,{
    battleRecords:records,
    characterRecord:()=>character,
    call:(address:string,...args:unknown[])=>{
      calls.push(`${address}:${args.map(String).join(',')}`);
      return 0;
    }
  })).toBe(1);
  expect(new DataView(free.bytes.buffer).getUint32(0,true)).toBe(0);
  expect(new DataView(source.bytes.buffer).getUint32(0,true)).toBe(7);
  expect(calls).toContain('43fbd0:[object Object],0');
  expect(calls).not.toContain('43fbd0:[object Object],3');
});

it('moves 0x45A6BF records after native bounds and flag order',()=>{
  const records=[makeActor()];
  const actor=records[0]!;
  new DataView(actor.bytes.buffer).setUint32(0,7,true);
  actor.bytes[0xc]=1;actor.bytes[0xd]=0xff;
  const calls:number[][]=[];
  const host={
    validateMove:(_actor:any,x:number,y:number)=>{
      calls.push([x,y]);return false;
    },
    battlefieldWidth:()=>10,
    battlefieldHeight:()=>20
  };
  expect(nativeMoveActorById(7,3,4,records,host)).toBe(1);
  expect(calls).toEqual([[3,4]]);
  expect(actor.bytes[0xd]).toBe(0x7f);
  expect([...actor.bytes.slice(8,11)]).toEqual([0xff,3,4]);
  actor.bytes[0xd]=0xff;
  expect(nativeMoveActorById(7,10,4,records,host)).toBe(0xffffffff);
  expect(nativeMoveActorById(8,4,4,records,host)).toBe(0xffffffff);
  expect(actor.bytes[0xd]).toBe(0xff);
});

it('copies 0x45A751 source byte +4 into destination mirror byte',()=>{
  const destination=makeActor(),source=makeActor();
  const records=[destination,source];
  new DataView(destination.bytes.buffer).setUint32(0,7,true);
  destination.bytes[0xc]=1;destination.bytes[0xd]=0x81;
  new DataView(source.bytes.buffer).setUint32(0,8,true);
  source.bytes[0xc]=1;source.bytes[4]=3;
  expect(nativeMirrorActorById(7,8,records)).toBe(1);
  expect(destination.bytes[0xd]).toBe(1);
  expect(destination.bytes[8]).toBe(3);
  destination.bytes[0xd]=0x80;
  expect(nativeMirrorActorById(7,9,records)).toBe(0xffffffff);
  expect(destination.bytes[0xd]).toBe(0x80);
});

it('reads the 0x46CD5E actor-table indexed +0x1E byte',()=>{
  const records=Array.from({length:4},()=>makeActor());
  records[2]!.bytes[0x1e]=7;
  records[2]!.bytes[0x1f]=9;
  const calls:number[]=[];
  expect(nativeActorTableByte1e(0x102,1,{
    actorRecord:index=>{
      calls.push(index);return records[index]!;
    }
  })).toBe(9);
  expect(calls).toEqual([2]);
});

it('falls back from 0xFF +0x1E to the 0x46CC12 indexed byte',()=>{
  const records=Array.from({length:2},()=>makeActor());
  records[1]!.bytes[0x1e]=4;
  records[1]!.bytes[0]=9;
  expect(nativeActorTableByte00(1,0,{
    actorRecord:index=>records[index]!
  })).toBe(9);
  records[1]!.bytes[0x1e]=0xff;
  expect(nativeActorTableByte00(1,0,{
    actorRecord:index=>records[index]!
  })).toBe(0);
});

it('resolves 0x43F84D class/terrain adaptation from the native 0x4AE4E0 table',()=>{
  const actor=makeActor();
  new DataView(actor.bytes.buffer).setUint32(0,7,true);
  const character=new Uint8Array(0x48);
  character[0x2b]=5;
  const tableRecords=Array.from(
    {length:0x1b},()=>({bytes:new Uint8Array(0x3c+0x100)})
  );
  tableRecords[1]!.bytes[9]=4;
  const terrain=Array.from({length:100},()=>0);
  terrain[3*10+4]=9;
  const calls:number[]=[];
  const host={
    characterRecord:(unitId:number)=>{
      calls.push(unitId);
      return {bytes:character};
    },
    actorTableRecord:(movementType:number)=>{
      calls.push(movementType);
      return tableRecords[movementType]!;
    }
  };
  expect(nativeActorTerrainAdaptation(
    actor,{x:4,y:3,width:10,height:10,terrain},host
  )).toBe(4);
  expect(calls).toEqual([7,1]);

  tableRecords[1]!.bytes[9]=0xff;
  expect(nativeActorTerrainAdaptation(
    actor,{x:4,y:3,width:10,height:10,terrain},host
  )).toBe(0);

  character[0x2b]=0x35;
  calls.length=0;
  expect(nativeActorTerrainAdaptation(
    actor,{x:4,y:3,width:10,height:10,terrain},host
  )).toBe(0);
  expect(calls).toEqual([7]);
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
  const target=makeActor();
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

it('routes 0x411B50 event targets into 0x45B371 with an actor host',()=>{
  const actor=makeActor();
  new DataView(actor.bytes.buffer).setUint32(0,0x200,true);
  actor.bytes[4]=1;actor.bytes[0xc]=2;
  new DataView(actor.bytes.buffer).setUint32(0x10,1,true);
  const host={
    runtimeModeThree:()=>true,
    battlefieldWidth:()=>10,
    battlefieldHeight:()=>10,
    nativeActorAt435884:(x:number,y:number)=>
      x===3&&y===4?actor:undefined
  };
  expect(nativeEexActorCoordinateHandler(
    0x200,3,4,true,host
  )).toEqual({status:1,command:{unitId:0x200,x:3,y:4}});
  expect(nativeEexActorCoordinateHandler(
    0x200,4,4,true,host
  )).toEqual({status:0});
  expect(nativeEexActorCoordinateHandler(
    0x8000,3,4,true,host
  )).toEqual({status:5});
  expect(nativeEexActorCoordinateHandler(
    0x404,3,4,true,host
  )).toEqual({status:0});
});

it('applies 0x45B2A8 range state before scanning the action table',()=>{
  const calls:string[]=[];
  const input={
    actorSlot:0x105,actionMode:3,classId:6,origin:{x:5,y:6},
    attackShape:7,mapWidth:20,mapHeight:32,
    actionTable:[0,3,4,0xff]
  };
  expect(nativeActionModeAvailable(input,{
    applyRangeCells:(slot,origin,shape,cells)=>
      calls.push(`${slot}:${origin.x},${origin.y}:${shape}:${cells.length}`)
  })).toBe(1);
  expect(calls).toEqual(['5:5,6:1:8']);
  calls.length=0;
  expect(nativeActionModeAvailable({
    ...input,classId:0,attackShape:7,actionMode:9
  },{
    applyRangeCells:(_slot,_origin,shape,cells)=>
      calls.push(`${shape}:${cells.length}`)
  })).toBe(0);
  expect(calls).toEqual(['7:16']);
});
