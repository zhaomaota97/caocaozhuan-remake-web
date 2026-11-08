 const attack=new NativeFunction(b.add(0x3f4fe),'uint',['pointer'],'fastcall');
 const defense=new NativeFunction(b.add(0x3f595),'uint',['pointer'],'fastcall');
 const adaptation=new NativeFunction(b.add(0x3f84d),'uint',['pointer'],'fastcall');
 const agility=new NativeFunction(b.add(0x3f631),'uint',['pointer'],'fastcall');
 const luck=new NativeFunction(b.add(0x3f67f),'uint',['pointer'],'fastcall');
 const accuracy=new NativeFunction(b.add(0x3b50d),'uint',['pointer','int','pointer'],'thiscall');
 const damage=new NativeFunction(b.add(0x3bc4b),'uint',['pointer','pointer','int','int'],'thiscall');
 const characterOf=actor=>b.add(0xa1b68+actor.readU32()*72);
 const actorAt=slot=>b.add(0xb2c50+slot*36);
 const bytesFromHex=text=>Uint8Array.from(text.match(/../g).map(x=>parseInt(x,16)));
 function actorStats(slot){
  const actor=actorAt(slot),character=characterOf(actor);
  return {slot,unitId:actor.readU32()&0xffff,hp:actor.add(16).readU32(),
    mp:actor.add(20).readU32(),classId:character.add(0x2b).readU8(),
    level:character.add(0x2c).readU8(),attack:attack(actor),
    defense:defense(actor),adaptation:adaptation(actor)&255,
    agility:agility(actor),luck:luck(actor),actorFlags:actor.add(13).readU8(),
    statusFlags:actor.add(30).readU8(),
    equipmentSlots:Array.from({length:3},(_,slot)=>({
      slot,itemId:character.add(0x2e+slot*3).readU8(),
      byte1:character.add(0x2f+slot*3).readU8(),
      byte2:character.add(0x30+slot*3).readU8()
    }))};
 }
 function strike(attackerSlot,defenderSlot,seed,counter,mode){
  const actor=actorAt(attackerSlot),target=actorAt(defenderSlot);
  const before={rng:b.add(0x8ecd4).readU32(),
    attackerHp:actor.add(16).readU32(),attackerMp:actor.add(20).readU32(),
    targetHp:target.add(16).readU32(),targetMp:target.add(20).readU32()};
  b.add(0x8ecd4).writeU32(seed);
  const value=damage(actor,characterOf(target),mode,counter);
  return {mode,counter,seed,before,value,rngAfter:b.add(0x8ecd4).readU32()};
 }
 const action=Memory.alloc(0x620);
 const metadataCallbacks=[];
 for(const rva of [0x379b,0x397d,0x3a85]){
  const callback=new NativeCallback(()=>0,'uint',['pointer','uint'],'thiscall');
  metadataCallbacks.push(callback);
  Interceptor.replace(b.add(rva),callback);
 }
 Interceptor.flush();
 const generateResult=new NativeFunction(b.add(0x5e03),'void',['pointer'],'fastcall');
 function fullRound(attackerSlot,defenderSlot,seed,counter){
  const actor=actorAt(attackerSlot),target=actorAt(defenderSlot);
  action.writeByteArray(new Uint8Array(0x620));
  action.add(12).writePointer(actor);
  action.add(8).writePointer(characterOf(actor));
  action.add(1).writeU8(defenderSlot);
  action.add(16).writeByteArray(new Uint8Array(116).fill(255));
  action.add(16).writeU8(defenderSlot);
  b.add(0x92e04).writeU8(counter);
  b.add(0x8ecd4).writeU32(seed);
  generateResult(action);
  return {seed,counter,targetSlot:defenderSlot,
    slots:Array.from(action.add(16).readByteArray(4)),
    hpDamage:action.add(0x84).readU32(),mpDamage:action.add(0x254).readU32(),
    critical:action.add(0x604).readU32()!==0,
    rngAfter:b.add(0x8ecd4).readU32()};
 }
 for(let slot=0;slot<35;slot++){
  const actor=actorAt(slot);
  actor.add(13).writeU8(actor.add(13).readU8()&0xf9);
 }
 const phaseDefender=actorAt(0);
 phaseDefender.add(14).writeU8(7);
 phaseDefender.add(15).writeU8(3);
 actorAt(0).writeByteArray(bytesFromHex('0000000000001007ff000005020007023d01000041000000060603060603000001000000'));
 actorAt(64).writeByteArray(bytesFromHex('dd00000040020f08ff00001d02080201340100002b000000030303030303000001000000'));
 const attacker=actorAt(64),defender=actorAt(0);
 return {actors:out,probe:{
  actor64:actorStats(64),actor0:actorStats(0),
  actor64To0Accuracy:accuracy(attacker,0,defender),
  actor0To64Accuracy:accuracy(defender,0,attacker),
  actor64To0Base:strike(64,0,0,0,0),
  actor64To0Random:strike(64,0,68341296,0,1),
  actor0To64Base:strike(0,64,0,1,0),
  actor0To64Random:strike(0,64,2851833902,1,1),
  full64Seed0:fullRound(64,0,68341296,0),
  full64Seed1:fullRound(64,0,536124073,0),
  full64Seed2:fullRound(64,0,2851833902,0),
  full64Run150623:fullRound(64,0,75065578,0),
  full0After64Seed2:fullRound(0,64,86716367,1)
 }};
