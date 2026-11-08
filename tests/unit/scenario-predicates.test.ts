import {describe,expect,it} from 'vitest';
import {
  nativeEexDefeatRegisterEquals,nativeEexDefeatSignal,nativeEexUnitCountPredicate,
  nativeEexUnitRelation,nativeEexVictoryRegisterEquals,nativeEexVictorySignal,
  nativeUnitInRectangle
} from '../../src/native/script/scenarioPredicates';
describe('native scenario predicates',()=>{
  it('matches all 6144 captured EEX unit-count rows',()=>{
    const actors=Array.from({length:4},(_,slot)=>({
      slot,faction:slot,statusClass:2,x:slot,y:0
    }));
    let total=0;
    for(const group of [0,1,2,3,4,5,6,0xffff]){
      for(const region of [0,1])for(let active=0;active<16;active++){
        for(let threshold=0;threshold<6;threshold++)for(const operator of [0,1,2,99]){
          const count=actors.filter(actor=>active&(1<<actor.slot)&&
            (!region||(actor.x<=1&&actor.y<=0))&&
            (group===actor.faction||group===4&&actor.slot<2||group===5&&actor.slot>=2
              ||group===6||group===0xffff)
          ).length;
          const expected=operator===0?Number(count>=threshold):
            operator===1?Number(count<threshold):Number(count===threshold);
          const actual=nativeEexUnitCountPredicate({
            group,threshold,operator,region:Boolean(region),left:0,top:0,right:1,bottom:0,
            actors:actors.filter(actor=>active&(1<<actor.slot))
          });
          expect(actual,JSON.stringify({group,region,active,threshold,operator,count}))
            .toBe(expected);
          total++;
        }
      }
    }
    expect(total).toBe(6144);
  });

  it('matches native victory/defeat register values and faction fallbacks',()=>{
    const actor=(slot:number,unitId:number,statusClass:number,faction:number)=>({
      slot,unitId,statusClass,faction,x:0,y:0
    });
    const writes:[number,number][]=[];
    const registers:Record<5|6,number>={5:0xffffffff,6:0xffffffff};
    const host={writeRegister:(row:5|6,value:1)=>{
      writes.push([row,value]);
      registers[row]=value;
    }};
    expect(nativeEexVictoryRegisterEquals(1)).toBe(true);
    expect(nativeEexVictoryRegisterEquals(0)).toBe(false);
    expect(nativeEexDefeatRegisterEquals(1)).toBe(true);
    expect(nativeEexDefeatRegisterEquals(2)).toBe(false);
    expect(nativeEexVictorySignal([actor(35,134,2,2),actor(0,0,2,0)])).toBe(false);
    expect(nativeEexVictorySignal([actor(0,0,2,0)],0,()=>false,host)).toBe(true);
    expect(writes).toEqual([[5,1]]);
    expect(nativeEexVictoryRegisterEquals(registers[5])).toBe(true);
    writes.length=0;
    registers[5]=0xffffffff;
    expect(nativeEexVictorySignal([actor(0,0,2,0)],7,()=>false,host)).toBe(true);
    expect(writes).toEqual([]);
    expect(nativeEexVictoryRegisterEquals(registers[5])).toBe(false);
    expect(nativeEexDefeatSignal([actor(0,0,2,0)])).toBe(false);
    expect(nativeEexDefeatSignal([],0,()=>false,host)).toBe(true);
    expect(writes).toEqual([[6,1]]);
    expect(nativeEexDefeatRegisterEquals(registers[6])).toBe(true);
    writes.length=0;
    registers[6]=0xffffffff;
    expect(nativeEexDefeatSignal([],9,()=>false,host)).toBe(true);
    expect(writes).toEqual([]);
    expect(nativeEexDefeatRegisterEquals(registers[6])).toBe(false);
    expect(nativeEexDefeatSignal([actor(0,99,2,0)])).toBe(false);
    expect(nativeEexDefeatSignal([actor(0,0,2,0),actor(35,134,4,2)])).toBe(false);
    expect(nativeEexDefeatSignal(
      [actor(0,0,2,0),actor(35,134,4,2)],0,id=>id===134,host
    )).toBe(true);
    expect(writes).toEqual([[6,1]]);
  });

  it('matches native live-unit rectangle selectors',()=>{
    const actors=[
      {slot:0,unitId:0,statusClass:2,faction:0,x:2,y:3,hp:10,friendly:true},
      {slot:35,unitId:134,statusClass:2,faction:2,x:4,y:5,hp:10,friendly:false},
      {slot:36,unitId:135,statusClass:2,faction:2,x:6,y:7,hp:0,friendly:false}
    ];
    expect(nativeUnitInRectangle(0x400,2,3,4,5,actors)).toBe(true);
    expect(nativeUnitInRectangle(0x401,2,3,2,3,actors)).toBe(true);
    expect(nativeUnitInRectangle(0x402,2,3,4,5,actors)).toBe(true);
    expect(nativeUnitInRectangle(134,4,5,4,5,actors)).toBe(true);
    expect(nativeUnitInRectangle(135,4,5,8,8,actors)).toBe(false);
    expect(nativeUnitInRectangle(0x400,8,8,9,9,actors)).toBe(false);
    expect(nativeUnitInRectangle(
      0x400,2,3,4,5,actors,false
    )).toBe(false);
  });

  it('matches native unit adjacency and mutual attack relation modes',()=>{
    const characterRecords=Array.from({length:200},()=>({
      bytes:new Uint8Array(0x48)
    }));
    for(const [index,bytes] of characterRecords.entries()){
      new DataView(bytes.bytes.buffer).setUint16(0,index,true);
      for(const offset of [0x2e,0x31,0x34])bytes.bytes[offset]=0xff;
    }
    const battleRecords=Array.from({length:0x73},()=>({
      bytes:new Uint8Array(0x24)
    }));
    const place=(slot:number,unitId:number,x:number,y:number)=>{
      new DataView(battleRecords[slot].bytes.buffer)
        .setUint32(0,unitId,true);
      new DataView(battleRecords[slot].bytes.buffer)
        .setUint32(0x10,10,true);
      battleRecords[slot].bytes[0x0c]=2;
      battleRecords[slot].bytes[6]=x;
      battleRecords[slot].bytes[7]=y;
    };
    place(0,3,2,2);
    place(35,134,2,3);
    place(36,135,3,3);
    const occupancy=new Uint8Array(16).fill(0xff);
    occupancy[2*4+2]=0;
    occupancy[3*4+2]=35;
    occupancy[3*4+3]=36;
    const host={
      runtimeModeIsThree:true,width:4,height:4,
      characterRecords,battleRecords,occupancy,
      items:[],classes:[{id:0,range:0}],
      actionTable:[0,35,0xff],
      applyRangeCells:()=>{}
    };
    expect(nativeEexUnitRelation(3,134,0,host)).toBe(true);
    expect(nativeEexUnitRelation(3,135,0,host)).toBe(false);
    expect(nativeEexUnitRelation(3,135,1,host)).toBe(true);
  });
});
