import {defineNativeFunction} from '../registry';
import type {NativeRecord} from './recordFields';
import {nativeMirrorIndexedRows} from './frameResource';
import {
  nativeBlendTerrainEdges,type NativeTerrainBlendTables
} from './terrainBlend';

export interface NativeDuelActionSide {
  bytes:Uint8Array;
  actor:NativeRecord;
}

export interface NativeDuelActionHost {
  screenY:number;
  beginResource():void;
  endResource():void;
  openResource(name:string):void;
  readResource(index:number,output:unknown):void;
  closeResource():void;
  call(address:string,...args:unknown[]):unknown;
  buffer?(address:string,offset:number):Uint8Array|undefined;
  terrainTables?:NativeTerrainBlendTables;
  waitTicks(ticks:number):void;
}

function actionBuffer(
  host:NativeDuelActionHost,address:string,offset:number
):Uint8Array{
  const buffer=host.buffer?.(address,offset);
  if(!buffer)throw new RangeError(
    `Native duel action buffer ${address}+0x${offset.toString(16)} is missing`
  );
  return buffer;
}

function readActionI32(bytes:Uint8Array,offset:number):number{
  if(offset+4>bytes.length){
    throw new RangeError(`Native duel action dword +0x${offset.toString(16)} is missing`);
  }
  return new DataView(
    bytes.buffer,bytes.byteOffset+offset,4
  ).getInt32(0,true);
}

function writeActionI32(
  bytes:Uint8Array,offset:number,value:number
):void{
  if(offset+4>bytes.length){
    throw new RangeError(`Native duel action dword +0x${offset.toString(16)} is missing`);
  }
  new DataView(
    bytes.buffer,bytes.byteOffset+offset,4
  ).setInt32(0,value|0,true);
}

/** Original 0x445C81 duel attack atlas preparation. */
export const nativePrepareDuelAttack445c81=defineNativeFunction(
  {
    address:'0x00445C81',name:'FUN_00445c81',
    evidence:
      'docs/native-main/pseudocode/00445c81.c; UNIT_ATK.E5 decoding and ' +
      'indexed frame conversion remain host adapters'
  },
  (side:NativeDuelActionSide,host:NativeDuelActionHost):void=>{
    const resource=Number(host.call('43fc48',side.actor))&0xff;
    host.beginResource();
    host.openResource('UNIT_ATK.E5');
    host.readResource(resource,host.call('47fa40','4ae4c8',0x37800,0,4));
    host.closeResource();
    host.call('47fa40','4ae4c8',0,0,4);
    host.call('47fa40','4ae4c8',0x3f800,0,4);
    host.call('47fa40','4ae4c8',0x43800,0,4);
    for(let index=0;index<4;index++){
      const targetBuffer=actionBuffer(host,'4ae4c8',0);
      const frameBuffer=actionBuffer(
        host,'4ae4c8',
        (side.bytes[0x0e]??0)===1?0x43800:0x43800+index*0x1000
      );
      if((side.bytes[0x0e]??0)===1){
        nativeMirrorIndexedRows(
          actionBuffer(host,'4ae4c8',0x3f800),frameBuffer,
          index*0x1000,0,0x40,0x40
        );
      }
      if(!host.terrainTables)throw new RangeError(
        'Native duel terrain blend tables are missing'
      );
      nativeBlendTerrainEdges(
        frameBuffer,targetBuffer.subarray(index*0x4000),
        0x40,0x40,host.terrainTables
      );
    }
    host.endResource();
  }
);

/** Original 0x445E14 duel hit reaction. */
export const nativePresentDuelHit445e14=defineNativeFunction(
  {
    address:'0x00445E14',name:'FUN_00445e14',
    evidence:
      'docs/native-main/pseudocode/00445e14.c; capture, blending and blits remain host adapters'
  },
  (
    side:NativeDuelActionSide,attacker:NativeDuelActionSide,
    defender:NativeDuelActionSide,param:number,host:NativeDuelActionHost
  ):void=>{
    for(let hit=0;hit<2;hit++){
      const current=hit===0?defender:attacker;
      const heavy=Number(host.call('4400a2',current.actor))!==0;
      if(hit===0){
        host.call('41e5db');
        host.call('443aed',side,attacker,1);
        if(param===0){
          host.call(
            '443c1d',side,
            readActionI32(current.bytes,0x20)-0x10,host.screenY-0x10,
            0x80,0x80,host.call('47fa40','4ae4c8',0,0,4),current
          );
          host.call('41e5f6');
          host.waitTicks(2);
        }else{
          host.call('47467a','4b69b0',0x21,1);
          for(let frame=0;frame<0x0c;frame++){
            const buffer=host.call('47fa40','4ae4c8',0x18000,0,4);
            host.call('47fcfd',buffer,host.call('47fa40','4ae4c8',0,0,4),0x4000);
            host.call('4303c0',buffer,0x80,0x80,frame);
            host.call(
              '443c1d',side,
              readActionI32(current.bytes,0x20)-0x10,host.screenY-0x10,
              0x80,0x80,host.call('47fa40','4ae4c8',0x18000,0,4),current
            );
            host.call('41e5f6');
            host.waitTicks(1);
          }
        }
      }else if(!heavy){
        host.call('41e5db');
        host.call('443aed',side,attacker,1);
        host.call(
          '443c1d',side,
          readActionI32(current.bytes,0x20)-0x10,host.screenY-0x10,
          0x80,0x80,host.call('47fa40','4ae4c8',0x4000,0,4),current
        );
        host.call('41e5f6');
        host.waitTicks(1);
      }else{
        host.call('41e5db');
        host.call('443aed',side,attacker,1);
        if(param===0){
          host.call(
            '443c1d',side,
            readActionI32(current.bytes,0x20)-0x10,host.screenY-0x10,
            0x80,0x80,host.call('47fa40','4ae4c8',0x4000,0,4),current
          );
          host.call('41e5f6');
          host.waitTicks(8);
        }else{
          host.call('47467a','4b69b0',0x21,1);
          for(let frame=0;frame<0x0c;frame++){
            const buffer=host.call('47fa40','4ae4c8',0x18000,0,4);
            host.call('47fcfd',buffer,host.call('47fa40','4ae4c8',0x4000,0,4),0x4000);
            host.call('4303c0',buffer,0x80,0x80,frame);
            host.call(
              '443c1d',side,
              readActionI32(current.bytes,0x20)-0x10,host.screenY-0x10,
              0x80,0x80,host.call('47fa40','4ae4c8',0x18000,0,4),current
            );
            host.call('41e5f6');
            host.waitTicks(1);
          }
        }
      }
    }
  }
);

function duelActionFrames(
  side:NativeDuelActionSide,attacker:NativeDuelActionSide,
  defender:NativeDuelActionSide,param:number,
  variant:number,host:NativeDuelActionHost
):void{
  const resource=Number(host.call('43fc48',defender.actor))&0xff;
  const tileOffset=(side.bytes[0x0e]===1?-0x40:0)+0x20;
  host.beginResource();
  host.openResource('UNIT_SPC.E5');
  host.readResource(resource,host.call('47fa40','4ae4c8',0x37800,0,4));
  host.closeResource();
  const sprite=host.call('47fa40','4ae4c8',variant===0x38a00?0x38a00:0x39300,0,4);
  if(variant===0x38a00&&side.bytes[0x0e]!==1){
    host.call('41ee53',0x30,0x30,sprite,host.call('47fa40','4ae4c8',0x43800,0,4));
  }
  host.call('430a76',sprite,host.call('47fa40','4ae4c8',0x14000,0,4),0x30,0x30);
  nativePresentDuelHit445e14(side,attacker,defender,param,host);
  for(let frame=0;frame<6;frame++){
    host.call('41e5db');
    host.call('443aed',side,0,1);
    if(frame<2){
      host.call('47467a','4b69b0',variant===0x20?0x24:0x1f,1);
      if(variant===0x20){
        const buffer=host.call('47fa40','4ae4c8',0x14000,0,4);
        host.call('47fcfd',buffer,host.call('47fa40','4ae4c8',0x18000,0,4),0x4000);
        host.call('4303c0',buffer,0x60,0x60,0x0c);
      }
      host.call(
        '443c1d',side,
        readActionI32(defender.bytes,0x20)+tileOffset,host.screenY,
        0x60,0x60,host.call('47fa40','4ae4c8',0x14000,0,4),defender
      );
      host.call(
        '443c1d',side,
        readActionI32(attacker.bytes,0x20)-0x10,host.screenY-0x10,
        0x80,0x80,
        host.call('47fa40','4ae4c8',(frame+2)*0x4000,0,4),attacker
      );
    }else{
      host.call(
        '443c1d',side,readActionI32(defender.bytes,0x20),host.screenY,
        0x60,0x60,host.call('47fa40','4ae4c8',0x14000,0,4),defender
      );
      host.call(
        '443c1d',side,
        readActionI32(attacker.bytes,0x20)-0x10,host.screenY-0x10,
        0x80,0x80,host.call('47fa40','4ae4c8',0xc000,0,4),attacker
      );
    }
    host.call('41e5f6');
    host.waitTicks(1);
  }
  host.endResource();
}

/** Original 0x44620B thrust presentation. */
export const nativePresentDuelThrust44620b=defineNativeFunction(
  {
    address:'0x0044620B',name:'FUN_0044620b',
    evidence:
      'docs/native-main/pseudocode/0044620b.c; UNIT_SPC buffers and surface composition remain host adapters'
  },
  (
    side:NativeDuelActionSide,attacker:NativeDuelActionSide,
    defender:NativeDuelActionSide,mode:number,param:number,
    host:NativeDuelActionHost
  ):void=>duelActionFrames(
    side,attacker,defender,param,mode===0?0x39300:0x38a00,host
  )
);

/** Original 0x446613 lateral lunge presentation. */
export const nativePresentDuelLunge446613=defineNativeFunction(
  {
    address:'0x00446613',name:'FUN_00446613',
    evidence:
      'docs/native-main/pseudocode/00446613.c; movement and frame buffers remain host adapters'
  },
  (
    side:NativeDuelActionSide,attacker:NativeDuelActionSide,
    defender:NativeDuelActionSide,param:number,
    host:NativeDuelActionHost
  ):void=>{
    const offset=(side.bytes[0x0e]===1?-0x40:0)+0x20;
    duelActionFrames(side,attacker,defender,param,0x38a00,host);
    for(let frame=0;frame<6;frame++){
      const movement=frame===0||frame>2?(frame>2&&frame<5?Math.trunc(offset/2):0):offset;
      writeActionI32(
        defender.bytes,0x20,readActionI32(defender.bytes,0x20)+movement
      );
    }
  }
);

/** Original 0x4469EB forward step presentation. */
export const nativePresentDuelForward4469eb=defineNativeFunction(
  {
    address:'0x004469EB',name:'FUN_004469eb',
    evidence:
      'docs/native-main/pseudocode/004469eb.c; class frames and surface blits remain host adapters'
  },
  (
    side:NativeDuelActionSide,attacker:NativeDuelActionSide,
    defender:NativeDuelActionSide,param:number,
    host:NativeDuelActionHost
  ):void=>{
    host.call('43fc48',defender.actor);
    const offset=(side.bytes[0x0e]===1?-0x50:0)+0x28;
    const inset=(side.bytes[0x0e]===1?-0x20:0)+0x10;
    host.beginResource();
    host.call(
      '47fa40','4aab80',(defender.bytes[0x0d]??0)*0x6300+0x2400,0,4
    );
    host.call('430a76',host.call('47fa40','4aab80',(defender.bytes[0x0d]??0)*0x6300+0x2400,0,4),host.call('47fa40','4ae4c8',0x10000,0,4),0x30,0x30);
    host.call('430a76',host.call('47fa40','4aab80',(defender.bytes[0x0d]??0)*0x6300+0x2d00,0,4),host.call('47fa40','4ae4c8',0x14000,0,4),0x30,0x30);
    nativePresentDuelHit445e14(side,attacker,defender,param,host);
    for(let frame=0;frame<6;frame++){
      host.call('41e5db');
      host.call('443aed',side,0,1);
      if(frame<2){
        host.call('47467a','4b69b0',7,1);
        writeActionI32(
          defender.bytes,0x20,readActionI32(defender.bytes,0x20)+offset
        );
      }else if(frame===2){
        writeActionI32(
          defender.bytes,0x20,readActionI32(defender.bytes,0x20)+inset
        );
      }
      host.call(
        '443c1d',side,
        readActionI32(defender.bytes,0x20)+inset,host.screenY,
        0x60,0x60,host.call('47fa40','4ae4c8',0x10000,0,4),defender
      );
      host.call(
        '443c1d',side,
        readActionI32(attacker.bytes,0x20)-0x10,host.screenY-0x10,
        0x80,0x80,host.call('47fa40','4ae4c8',frame<2?(frame+2)*0x4000:0xc000,0,4),attacker
      );
      host.call('41e5f6');
      host.waitTicks(1);
    }
    host.endResource();
  }
);

/** Original 0x446DB6 backward retreat presentation. */
export const nativePresentDuelRetreat446db6=defineNativeFunction(
  {
    address:'0x00446DB6',name:'FUN_00446db6',
    evidence:
      'docs/native-main/pseudocode/00446db6.c; class frames and surface blits remain host adapters'
  },
  (
    side:NativeDuelActionSide,attacker:NativeDuelActionSide,
    defender:NativeDuelActionSide,param:number,
    host:NativeDuelActionHost
  ):void=>{
    host.call('43fc48',defender.actor);
    const offset=(side.bytes[0x0e]===1?0x180:0)-0xc0;
    host.beginResource();
    host.call('430a76',host.call('47fa40','4aab80',(defender.bytes[0x0d]??0)*0x6300+0x4800,0,4),host.call('47fa40','4ae4c8',0x10000,0,4),0x30,0x30);
    defender.bytes[0x0e]=side.bytes[0x0e]===1?1:3;
    host.call('43fd34',defender.actor,side.bytes[0x0e]===1?1:0);
    host.call('430a76',host.call('47fa40','4aab80',(defender.bytes[0x0d]??0)*0x6300+0x4800,0,4),host.call('47fa40','4ae4c8',0x14000,0,4),0x30,0x30);
    nativePresentDuelHit445e14(side,attacker,defender,param,host);
    for(let frame=0;frame<6;frame++){
      host.call('41e5db');
      host.call('443aed',side,0,1);
      if(frame<2)host.call('47467a','4b69b0',7,1);
      if(frame===5){
        writeActionI32(
          defender.bytes,0x20,readActionI32(defender.bytes,0x20)+offset
        );
      }
      host.call(
        '443c1d',side,
        readActionI32(attacker.bytes,0x20)-0x10,host.screenY-0x10,
        0x80,0x80,
        host.call('47fa40','4ae4c8',frame<2?(frame+2)*0x4000:0xc000,0,4),attacker
      );
      if(frame===5){
        host.call(
          '443c1d',side,readActionI32(defender.bytes,0x20),host.screenY,
          0x60,0x60,host.call('47fa40','4ae4c8',0x14000,0,4),defender
        );
      }
      host.call('41e5f6');
      host.waitTicks(1);
    }
    host.endResource();
  }
);

/**
 * Original 0x448394 duel attack-action dispatcher.
 */
export const nativeDispatchDuelAction448394=defineNativeFunction(
  {
    address:'0x00448394',name:'FUN_00448394',
    evidence:
      'docs/native-main/pseudocode/00448394.c; surface composition and timing ' +
      'remain explicit host calls'
  },
  (
    side:NativeDuelActionSide,attacker:NativeDuelActionSide,
    defender:NativeDuelActionSide,sideFlag:number,actionValue:number,
    param:number,host:NativeDuelActionHost
  ):void=>{
    const action=actionValue&0xff;
    const first=sideFlag!==0?defender:attacker;
    const second=sideFlag===0?defender:attacker;
    nativePrepareDuelAttack445c81(first,host);
    switch(action){
      case 0:
        nativePresentDuelThrust44620b(
          side,first,second,0,param,host
        );
        break;
      case 1:
        nativePresentDuelThrust44620b(
          side,first,second,1,param,host
        );
        break;
      case 2:
        nativePresentDuelLunge446613(
          side,first,second,param,host
        );
        break;
      case 3:
        nativePresentDuelForward4469eb(
          side,first,second,param,host
        );
        break;
      case 4:
        nativePresentDuelRetreat446db6(
          side,first,second,param,host
        );
        break;
    }
  }
);

/** Original 0x44711F duel charge-and-hit branch. */
export const nativePresentDuelCharge44711f=defineNativeFunction(
  {
    address:'0x0044711F',name:'FUN_0044711f',
    evidence:
      'docs/native-main/pseudocode/0044711f.c; indexed sprites and surface ' +
      'composition remain host adapters'
  },
  (
    side:NativeDuelActionSide,attacker:NativeDuelActionSide,
    defender:NativeDuelActionSide,param:number,
    host:NativeDuelActionHost
  ):void=>{
    const resource=Number(host.call('43fc48',defender.actor))&0xff;
    const offset=(side.bytes[0x0e]===1?-0x40:0)+0x20;
    host.beginResource();
    host.openResource('UNIT_SPC.E5');
    host.readResource(resource,host.call('47fa40','4ae4c8',0x37800,0,4));
    host.closeResource();
    host.call(
      '430a76',
      host.call('47fa40','4ae4c8',param===0?0x39300:0x38a00,0,4),
      host.call('47fa40','4ae4c8',0x10000,0,4),0x30,0x30
    );
    nativePresentDuelHit445e14(side,attacker,defender,0,host);
    for(let frame=0;frame<6;frame++){
      host.call('41e5db');
      host.call('443aed',side,0,1);
      if(frame===0){
        writeActionI32(
          attacker.bytes,0x20,readActionI32(attacker.bytes,0x20)+offset
        );
        writeActionI32(
          defender.bytes,0x20,readActionI32(defender.bytes,0x20)+offset
        );
      }
      if(frame<2){
        host.call('47467a','4b69b0',param===0?0x24:0x1f,1);
        host.call(
          '443c1d',side,
          readActionI32(defender.bytes,0x20)+offset,host.screenY,
          0x60,0x60,host.call('47fa40','4ae4c8',0x18000,0,4),defender
        );
        host.call(
          '443c1d',side,
          readActionI32(attacker.bytes,0x20)-0x10,host.screenY-0x10,
          0x80,0x80,host.call('47fa40','4ae4c8',(frame+2)*0x4000,0,4),attacker
        );
      }else{
        host.call(
          '443c1d',side,readActionI32(defender.bytes,0x20),host.screenY,
          0x60,0x60,host.call('47fa40','4ae4c8',0x10000,0,4),defender
        );
        host.call(
          '443c1d',side,
          readActionI32(attacker.bytes,0x20)-0x10,host.screenY-0x10,
          0x80,0x80,host.call('47fa40','4ae4c8',0xc000,0,4),attacker
        );
      }
      host.call('41e5f6');
      host.waitTicks(1);
    }
    host.endResource();
  }
);

/** Original 0x4475BE eight-frame duel exchange. */
export const nativePresentDuelExchange4475be=defineNativeFunction(
  {
    address:'0x004475BE',name:'FUN_004475be',
    evidence:
      'docs/native-main/pseudocode/004475be.c; sprite sheets and layered ' +
      'surface composition remain host adapters'
  },
  (
    side:NativeDuelActionSide,attacker:NativeDuelActionSide,
    defender:NativeDuelActionSide,param:number,
    host:NativeDuelActionHost
  ):void=>{
    const resource=Number(host.call('43fc48',defender.actor))&0xff;
    const offset=(side.bytes[0x0e]===1?-0x40:0)+0x20;
    const travel=(side.bytes[0x0e]===1?-0x80:0)+0x40;
    host.beginResource();
    host.openResource('UNIT_SPC.E5');
    host.readResource(resource,host.call('47fa40','4ae4c8',0x37800,0,4));
    host.closeResource();
    host.call(
      '430a76',
      host.call('47fa40','4ae4c8',param===0?0x39300:0x38a00,0,4),
      host.call('47fa40','4ae4c8',0x10000,0,4),0x30,0x30
    );
    for(let frame=0;frame<8;frame++){
      host.call('41e5db');
      host.call('443aed',side,0,1);
      if(frame<2){
        host.call('443aed',side,defender,0);
        for(let echo=0;echo<3;echo++){
          host.call(
            '443c1d',side,
            readActionI32(attacker.bytes,0x20)-0x10+
              (echo===2?travel:echo*offset),
            host.screenY-0x10,0x80,0x80,
            host.call('47fa40','4ae4c8',(frame+echo)*0x4000,0,4),attacker
          );
        }
        if(frame===0){
          writeActionI32(
            attacker.bytes,0x20,readActionI32(attacker.bytes,0x20)+travel
          );
        }
      }else if(frame<4){
        host.call('443aed',side,defender,0);
        host.call(
          '443c1d',side,
          readActionI32(defender.bytes,0x20)+offset,host.screenY,
          0x60,0x60,host.call('47fa40','4ae4c8',0x18000,0,4),defender
        );
        for(const echo of [-2,-1,0]){
          host.call(
            '443c1d',side,
            readActionI32(attacker.bytes,0x20)-0x10+travel*echo,
            host.screenY-0x10,0x80,0x80,
            host.call('47fa40','4ae4c8',echo===0?0x8000:0x4000,0,4),attacker
          );
        }
        if(frame===2){
          writeActionI32(
            attacker.bytes,0x20,readActionI32(attacker.bytes,0x20)+travel
          );
          host.call('47467a','4b69b0',param===0?0x24:0x1f,1);
        }
      }else{
        host.call(
          '443c1d',side,readActionI32(defender.bytes,0x20),host.screenY,
          0x60,0x60,host.call('47fa40','4ae4c8',0x10000,0,4),defender
        );
        host.call(
          '443c1d',side,
          readActionI32(attacker.bytes,0x20)-0x10,host.screenY-0x10,
          0x80,0x80,host.call('47fa40','4ae4c8',0xc000,0,4),attacker
        );
      }
      host.call('41e5f6');
      host.waitTicks(1);
    }
    host.endResource();
  }
);

/** Original 0x448004 closing duel collision. */
export const nativePresentDuelCollision448004=defineNativeFunction(
  {
    address:'0x00448004',name:'FUN_00448004',
    evidence:
      'docs/native-main/pseudocode/00448004.c; class sprite sheets and ' +
      'composition remain host adapters'
  },
  (
    side:NativeDuelActionSide,attacker:NativeDuelActionSide,
    defender:NativeDuelActionSide,host:NativeDuelActionHost
  ):void=>{
    const firstStep=(side.bytes[0x0e]===1?-0x30:0)+0x18;
    const secondStep=(side.bytes[0x0e]===1?-0x60:0)+0x30;
    for(let frame=0;frame<8;frame++){
      const movement=frame<4?firstStep:secondStep;
      writeActionI32(
        attacker.bytes,0x20,readActionI32(attacker.bytes,0x20)+movement
      );
      writeActionI32(
        defender.bytes,0x20,readActionI32(defender.bytes,0x20)-movement
      );
      host.call('41e5db');
      host.call('443aed',side,0,1);
      if(
        readActionI32(attacker.bytes,0x20)
        ===readActionI32(defender.bytes,0x20)
      ){
        host.call('47467a','4b69b0',0x1f,1);
        host.call(
          '443c1d',side,readActionI32(attacker.bytes,0x20),host.screenY,
          0x60,0x60,host.call('47fa40','4ae4c8',0x14000,0,4),attacker
        );
        host.call(
          '443c1d',side,readActionI32(defender.bytes,0x20),host.screenY,
          0x60,0x60,host.call('47fa40','4ae4c8',0x18000,0,4),defender
        );
      }else{
        host.call(
          '443c1d',side,readActionI32(attacker.bytes,0x20),host.screenY,
          0x60,0x60,
          host.call('47fa40','4ae4c8',(frame%2)*0x4000,0,4),attacker
        );
        host.call(
          '443c1d',side,readActionI32(defender.bytes,0x20),host.screenY,
          0x60,0x60,
          host.call('47fa40','4ae4c8',(frame%2)*0x4000+0x8000,0,4),defender
        );
      }
      host.call('41e5f6');
      host.waitTicks(1);
    }
    host.waitTicks(0x14);
  }
);

/** Original 0x44847B secondary duel action dispatcher. */
export const nativeDispatchDuelAction44847b=defineNativeFunction(
  {
    address:'0x0044847B',name:'FUN_0044847b',
    evidence:
      'docs/native-main/pseudocode/0044847b.c; sprite composition and timing ' +
      'remain explicit host calls'
  },
  (
    side:NativeDuelActionSide,attacker:NativeDuelActionSide,
    defender:NativeDuelActionSide,sideFlag:number,actionValue:number,
    param:number,host:NativeDuelActionHost
  ):void=>{
    const action=actionValue&0xff;
    const first=sideFlag!==0?defender:attacker;
    const second=sideFlag===0?defender:attacker;
    if(action===0){
      nativePrepareDuelAttack445c81(first,host);
      nativePresentDuelCharge44711f(side,first,second,param,host);
    }else if(action===1){
      nativePrepareDuelAttack445c81(first,host);
      nativePresentDuelExchange4475be(side,first,second,param,host);
    }else if(action===2){
      nativePresentDuelCollision448004(side,first,second,host);
    }
  }
);
