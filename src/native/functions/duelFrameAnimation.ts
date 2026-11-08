import {defineNativeFunction} from '../registry';
import {nativeMemSet} from './crtMemory';
import {
  nativePresentDuelText4431af,type NativeDuelTextPanelHost
} from './duelTextPanel';
import {nativeCopyBytes} from './frameResource';
import {nativeFlashColorPixel} from './palette';
import type {NativeRecord} from './recordFields';
import {
  nativeBlendTerrainEdges,type NativeTerrainBlendTables
} from './terrainBlend';

export interface NativeDuelFrameAnimationState {
  bytes:Uint8Array;
  actorA:NativeRecord;
  actorB:NativeRecord;
}

export interface NativeDuelFrameAnimationSide {
  bytes:Uint8Array;
  actor:NativeRecord;
}

export interface NativeDuelFrameAnimationHost {
  call(address:string,...args:unknown[]):unknown;
  beginResource():void;
  endResource():void;
  openResource(name:string):void;
  readResource(index:number,output:unknown):void;
  closeResource():void;
  frame?(buffer:unknown,offset:number):unknown;
}

export interface NativeDuelTerrainFrameHost
  extends NativeDuelFrameAnimationHost {
  terrainTables:NativeTerrainBlendTables;
  flashPalette:ArrayLike<number>;
  flashLookup:ArrayLike<number>;
  textHost:NativeDuelTextPanelHost;
}

const SIDE_SIZE=0x2c;
const SIDE_A_OFFSET=4;
const SIDE_B_OFFSET=0x30;
const FRAME_SIZE=0x4000;
const TILE_SIZE=0x900;

function readFrameI32(bytes:Uint8Array,offset:number):number{
  if(offset<0||offset+4>bytes.length){
    throw new RangeError(
      `Native duel animation dword +0x${offset.toString(16)} is missing`
    );
  }
  return new DataView(
    bytes.buffer,bytes.byteOffset+offset,4
  ).getInt32(0,true);
}

function writeFrameI32(
  bytes:Uint8Array,offset:number,value:number
):void{
  if(offset<0||offset+4>bytes.length){
    throw new RangeError(
      `Native duel animation dword +0x${offset.toString(16)} is missing`
    );
  }
  new DataView(
    bytes.buffer,bytes.byteOffset+offset,4
  ).setInt32(0,value|0,true);
}

function animationSide(
  state:NativeDuelFrameAnimationState,sideValue:number
):NativeDuelFrameAnimationSide{
  const offset=sideValue!==0?SIDE_B_OFFSET:SIDE_A_OFFSET;
  if(offset+SIDE_SIZE>state.bytes.length){
    throw new RangeError('Native duel animation side record is truncated');
  }
  return {
    bytes:state.bytes.subarray(offset,offset+SIDE_SIZE),
    actor:sideValue!==0?state.actorB:state.actorA
  };
}

function framePointer(
  host:NativeDuelFrameAnimationHost,base:unknown,offset:number
):unknown{
  if(offset===0)return base;
  const result=host.frame?.(base,offset);
  if(result!==undefined)return result;
  if(base instanceof Uint8Array){
    if(offset<0||offset>base.length){
      throw new RangeError('Native duel animation frame offset is out of range');
    }
    return base.subarray(offset);
  }
  return base;
}

function drawFrame(
  state:NativeDuelFrameAnimationState,side:NativeDuelFrameAnimationSide,
  other:NativeDuelFrameAnimationSide,sprite:unknown,size:number,
  host:NativeDuelFrameAnimationHost,xOffset=0,yOffset=0
):void{
  host.call('41e5db');
  host.call('443aed',state,other,1);
  host.call(
    '443c1d',state,
    readFrameI32(side.bytes,0x20)+xOffset,
    readFrameI32(state.bytes,0x80)+yOffset,
    size,size,sprite,side
  );
  host.call('41e5f6');
}

function tick(
  host:NativeDuelFrameAnimationHost,count:number
):void{
  host.call('403340','4b1b18',count);
  host.call('42c4e0');
}

function loadSpcAtlas(
  side:NativeDuelFrameAnimationSide,
  host:NativeDuelFrameAnimationHost
):void{
  host.openResource('UNIT_SPC.E5');
  host.readResource(
    Number(host.call('43fc48',side.actor))&0xff,
    host.call('47fa40','4ae4c8',0x37800,0,4)
  );
  host.closeResource();
}

function loadAtkAtlas(
  side:NativeDuelFrameAnimationSide,
  host:NativeDuelFrameAnimationHost
):void{
  host.openResource('UNIT_ATK.E5');
  host.readResource(
    Number(host.call('43fc48',side.actor))&0xff,
    host.call('47fa40','4ae4c8',0x37800,0,4)
  );
  host.closeResource();
}

function prepareAtkFrames(
  side:NativeDuelFrameAnimationSide,
  destination:unknown,
  source:unknown,
  temporary:unknown,
  host:NativeDuelFrameAnimationHost
):void{
  for(let index=0;index<4;index++){
    let frame:unknown;
    if(side.bytes[0x0e]===1){
      const sourceFrame=framePointer(
        host,source,index*0x1000
      );
      host.call('41ee53',0x40,0x40,sourceFrame,temporary);
      frame=temporary;
    }else{
      frame=framePointer(host,source,index*0x1000);
    }
    host.call(
      '430a76',frame,framePointer(host,destination,index*FRAME_SIZE),
      0x40,0x40
    );
  }
}

/** Original 0x443CE6 one-frame class sprite paint. */
export const nativeDuelFrame443ce6=defineNativeFunction(
  {
    address:'0x00443CE6',name:'FUN_00443ce6',
    evidence:
      'docs/native-main/pseudocode/00443ce6.c; indexed source conversion and ' +
      'final layer composition remain host adapters'
  },
  (
    state:NativeDuelFrameAnimationState,sideValue:number,
    otherValue:number,host:NativeDuelFrameAnimationHost
  ):void=>{
    const side=animationSide(state,sideValue);
    const other=animationSide(state,otherValue);
    const frame=host.call('47fa40','4ae4c8',0,0,4);
    const source=host.call(
      '47fa40','4aab80',(side.bytes[0x0d]!)*0x6300+0x4800,0,4
    );
    host.call('430a76',source,frame,0x30,0x30);
    host.call('47467a','4b69b0',8,1);
    drawFrame(state,side,other,frame,0x60,host);
  }
);

/** Original 0x443D8D transparent frame submission. */
export const nativeDuelFrame443d8d=defineNativeFunction(
  {
    address:'0x00443D8D',name:'FUN_00443d8d',
    evidence:
      'docs/native-main/pseudocode/00443d8d.c; frame memory and final layer ' +
      'composition remain host adapters'
  },
  (
    state:NativeDuelFrameAnimationState,sideValue:number,
    otherValue:number,host:NativeDuelFrameAnimationHost
  ):void=>{
    const side=animationSide(state,sideValue);
    const other=animationSide(state,otherValue);
    const frame=host.call('47fa40','4ae4c8',0,0,4);
    if(!(frame instanceof Uint8Array)){
      throw new RangeError('Native duel transparent frame is missing');
    }
    nativeMemSet(frame,0,FRAME_SIZE);
    drawFrame(state,side,other,frame,0x60,host);
  }
);

/** Original 0x443DFF single-unit SPC attack frame. */
export const nativeDuelFrame443dff=defineNativeFunction(
  {
    address:'0x00443DFF',name:'FUN_00443dff',
    evidence:
      'docs/native-main/pseudocode/00443dff.c; UNIT_SPC resource loading, ' +
      'indexed conversion and layer blits remain host adapters'
  },
  (
    state:NativeDuelFrameAnimationState,sideValue:number,
    otherValue:number,host:NativeDuelFrameAnimationHost
  ):void=>{
    const side=animationSide(state,sideValue);
    const other=animationSide(state,otherValue);
    host.beginResource();
    loadSpcAtlas(side,host);
    const frame=host.call('47fa40','4ae4c8',0,0,4);
    const source=host.call('47fa40','4ae4c8',0x39c00,0,4);
    host.call('430a76',source,frame,0x30,0x30);
    host.call('47467a','4b69b0',8,1);
    drawFrame(state,side,other,frame,0x60,host);
    host.endResource();
  }
);

/** Original 0x443F51 mirrored SPC attack frame. */
export const nativeDuelFrame443f51=defineNativeFunction(
  {
    address:'0x00443F51',name:'FUN_00443f51',
    evidence:
      'docs/native-main/pseudocode/00443f51.c; SPC resource decoding, frame ' +
      'mirroring and layer blits remain host adapters'
  },
  (
    state:NativeDuelFrameAnimationState,sideValue:number,
    otherValue:number,host:NativeDuelFrameAnimationHost
  ):void=>{
    const side=animationSide(state,sideValue);
    const other=animationSide(state,otherValue);
    host.beginResource();
    loadSpcAtlas(side,host);
    const frame=host.call('47fa40','4ae4c8',0,0,4);
    const source=host.call('47fa40','4ae4c8',0x38a00,0,4);
    const temporary=host.call('47fa40','4ae4c8',0x43800,0,4);
    if(side.bytes[0x0e]===1){
      host.call('41ee53',0x30,0x30,source,temporary);
      host.call('430a76',temporary,frame,0x30,0x30);
    }else{
      host.call('430a76',source,frame,0x30,0x30);
    }
    host.call('47467a','4b69b0',8,1);
    drawFrame(state,side,other,frame,0x60,host);
    host.endResource();
  }
);

/** Original 0x4440F1 alternate SPC attack frame. */
export const nativeDuelFrame4440f1=defineNativeFunction(
  {
    address:'0x004440F1',name:'FUN_004440f1',
    evidence:
      'docs/native-main/pseudocode/004440f1.c; SPC resource decoding, ' +
      'indexed conversion and layer blits remain host adapters'
  },
  (
    state:NativeDuelFrameAnimationState,sideValue:number,
    otherValue:number,host:NativeDuelFrameAnimationHost
  ):void=>{
    const side=animationSide(state,sideValue);
    const other=animationSide(state,otherValue);
    host.beginResource();
    loadSpcAtlas(side,host);
    const frame=host.call('47fa40','4ae4c8',0,0,4);
    const source=host.call('47fa40','4ae4c8',0x39300,0,4);
    host.call('430a76',source,frame,0x30,0x30);
    host.call('47467a','4b69b0',8,1);
    drawFrame(state,side,other,frame,0x60,host);
    host.endResource();
  }
);

/** Original 0x444243 class sprite at the alternate frame offset. */
export const nativeDuelFrame444243=defineNativeFunction(
  {
    address:'0x00444243',name:'FUN_00444243',
    evidence:
      'docs/native-main/pseudocode/00444243.c; indexed class-surface conversion ' +
      'and final layer composition remain host adapters'
  },
  (
    state:NativeDuelFrameAnimationState,sideValue:number,
    otherValue:number,host:NativeDuelFrameAnimationHost
  ):void=>{
    const side=animationSide(state,sideValue);
    const other=animationSide(state,otherValue);
    const frame=host.call('47fa40','4ae4c8',0,0,4);
    const source=host.call(
      '47fa40','4aab80',(side.bytes[0x0d]!)*0x6300+0x5100,0,4
    );
    host.call('430a76',source,frame,0x30,0x30);
    host.call('47467a','4b69b0',8,1);
    drawFrame(state,side,other,frame,0x60,host);
  }
);

/** Original 0x4442EA doubled-size attack frame. */
export const nativeDuelFrame4442ea=defineNativeFunction(
  {
    address:'0x004442EA',name:'FUN_004442ea',
    evidence:
      'docs/native-main/pseudocode/004442ea.c; UNIT_ATK decoding, mirroring ' +
      'and doubled layer blits remain host adapters'
  },
  (
    state:NativeDuelFrameAnimationState,sideValue:number,
    otherValue:number,host:NativeDuelFrameAnimationHost
  ):void=>{
    const side=animationSide(state,sideValue);
    const other=animationSide(state,otherValue);
    host.beginResource();
    loadAtkAtlas(side,host);
    const frame=host.call('47fa40','4ae4c8',0,0,4);
    const source=host.call('47fa40','4ae4c8',0x3f800,0,4);
    const temporary=host.call('47fa40','4ae4c8',0x43800,0,4);
    if(side.bytes[0x0e]===1){
      host.call('41ee53',0x40,0x40,source,temporary);
      host.call('430a76',temporary,frame,0x40,0x40);
    }else{
      host.call('430a76',source,frame,0x40,0x40);
    }
    host.call('47467a','4b69b0',8,1);
    drawFrame(state,side,other,frame,0x80,host,-0x10,-0x10);
    host.endResource();
  }
);

/** Original 0x444496 four-frame doubled-size attack. */
export const nativeDuelFrame444496=defineNativeFunction(
  {
    address:'0x00444496',name:'FUN_00444496',
    evidence:
      'docs/native-main/pseudocode/00444496.c; UNIT_ATK frame decoding and ' +
      'indexed layer composition remain host adapters'
  },
  (
    state:NativeDuelFrameAnimationState,sideValue:number,
    otherValue:number,host:NativeDuelFrameAnimationHost
  ):void=>{
    const side=animationSide(state,sideValue);
    const other=animationSide(state,otherValue);
    host.beginResource();
    loadAtkAtlas(side,host);
    const destination=host.call('47fa40','4ae4c8',0,0,4);
    const source=host.call('47fa40','4ae4c8',0x3f800,0,4);
    const temporary=host.call('47fa40','4ae4c8',0x43800,0,4);
    prepareAtkFrames(side,destination,source,temporary,host);
    host.call('47467a','4b69b0',7,1);
    for(let frame=0;frame<4;frame++){
      drawFrame(
        state,side,other,framePointer(host,destination,frame*FRAME_SIZE),
        0x80,host,-0x10,-0x10
      );
      tick(host,1);
    }
    host.endResource();
  }
);

/** Original 0x4446D1 two passes over four doubled-size attack frames. */
export const nativeDuelFrame4446d1=defineNativeFunction(
  {
    address:'0x004446D1',name:'FUN_004446d1',
    evidence:
      'docs/native-main/pseudocode/004446d1.c; UNIT_ATK frame decoding and ' +
      'indexed layer composition remain host adapters'
  },
  (
    state:NativeDuelFrameAnimationState,sideValue:number,
    otherValue:number,host:NativeDuelFrameAnimationHost
  ):void=>{
    const side=animationSide(state,sideValue);
    const other=animationSide(state,otherValue);
    host.beginResource();
    loadAtkAtlas(side,host);
    const destination=host.call('47fa40','4ae4c8',0,0,4);
    const source=host.call('47fa40','4ae4c8',0x3f800,0,4);
    const temporary=host.call('47fa40','4ae4c8',0x43800,0,4);
    prepareAtkFrames(side,destination,source,temporary,host);
    for(let pass=0;pass<2;pass++){
      host.call('47467a','4b69b0',7,1);
      for(let frame=0;frame<4;frame++){
        drawFrame(
          state,side,other,framePointer(host,destination,frame*FRAME_SIZE),
          0x80,host,-0x10,-0x10
        );
        tick(host,2);
      }
    }
    host.endResource();
  }
);

/** Original 0x444939 eight-pixel approach sequence. */
export const nativeDuelFrame444939=defineNativeFunction(
  {
    address:'0x00444939',name:'FUN_00444939',
    evidence:
      'docs/native-main/pseudocode/00444939.c; class-frame decoding, actor ' +
      'state query and indexed layer composition remain host adapters'
  },
  (
    state:NativeDuelFrameAnimationState,sideValue:number,
    otherValue:number,host:NativeDuelFrameAnimationHost
  ):void=>{
    const side=animationSide(state,sideValue);
    const other=animationSide(state,otherValue);
    const destination=host.call('47fa40','4ae4c8',0,0,4);
    const source=host.call(
      '47fa40','4aab80',(side.bytes[0x0d]!)*0x6300+0x2400,0,4
    );
    for(let frame=0;frame<2;frame++){
      host.call(
        '430a76',framePointer(host,source,frame*TILE_SIZE),
        framePointer(host,destination,frame*FRAME_SIZE),0x30,0x30
      );
    }
    host.call(
      '43f4d3',Number(host.call('43b470',side.actor))&0xff
    );
    for(let frame=0;frame<4;frame++){
      writeFrameI32(
        side.bytes,0x20,
        readFrameI32(side.bytes,0x20)+(side.bytes[0x0e]===1?8:-8)
      );
      drawFrame(
        state,side,other,
        framePointer(host,destination,(frame>>1)*FRAME_SIZE),
        0x60,host
      );
      tick(host,1);
    }
  }
);

/** Original 0x444A7C twenty-four-pixel approach sequence. */
export const nativeDuelFrame444a7c=defineNativeFunction(
  {
    address:'0x00444A7C',name:'FUN_00444a7c',
    evidence:
      'docs/native-main/pseudocode/00444a7c.c; class-frame decoding, actor ' +
      'state query and indexed layer composition remain host adapters'
  },
  (
    state:NativeDuelFrameAnimationState,sideValue:number,
    otherValue:number,host:NativeDuelFrameAnimationHost
  ):void=>{
    const side=animationSide(state,sideValue);
    const other=animationSide(state,otherValue);
    const destination=host.call('47fa40','4ae4c8',0,0,4);
    const source=host.call(
      '47fa40','4aab80',(side.bytes[0x0d]!)*0x6300+0x2400,0,4
    );
    for(let frame=0;frame<2;frame++){
      host.call(
        '430a76',framePointer(host,source,frame*TILE_SIZE),
        framePointer(host,destination,frame*FRAME_SIZE),0x30,0x30
      );
    }
    for(let frame=0;frame<4;frame++){
      host.call(
        '43f4d3',Number(host.call('43b470',side.actor))&0xff
      );
      writeFrameI32(
        side.bytes,0x20,
        readFrameI32(side.bytes,0x20)+(side.bytes[0x0e]===1?0x18:-0x18)
      );
      drawFrame(
        state,side,other,
        framePointer(host,destination,(frame>>1)*FRAME_SIZE),
        0x60,host
      );
      tick(host,1);
    }
  }
);

/** Original 0x444BBF six alternating alternate-offset class frames. */
export const nativeDuelFrame444bbf=defineNativeFunction(
  {
    address:'0x00444BBF',name:'FUN_00444bbf',
    evidence:
      'docs/native-main/pseudocode/00444bbf.c; class-frame decoding and ' +
      'indexed layer composition remain host adapters'
  },
  (
    state:NativeDuelFrameAnimationState,sideValue:number,
    otherValue:number,host:NativeDuelFrameAnimationHost
  ):void=>{
    const side=animationSide(state,sideValue);
    const other=animationSide(state,otherValue);
    const destination=host.call('47fa40','4ae4c8',0,0,4);
    const source=host.call(
      '47fa40','4aab80',(side.bytes[0x0d]!)*0x6300+0x5100,0,4
    );
    for(let frame=0;frame<2;frame++){
      host.call(
        '430a76',framePointer(host,source,frame*TILE_SIZE),
        framePointer(host,destination,frame*FRAME_SIZE),0x30,0x30
      );
    }
    host.call('47467a','4b69b0',8,1);
    for(let frame=0;frame<6;frame++){
      drawFrame(
        state,side,other,
        framePointer(host,destination,(frame%2)*FRAME_SIZE),
        0x60,host
      );
      tick(host,8);
    }
  }
);

/** Original 0x444CCF facing-state toggle and class frame. */
export const nativeDuelFrame444ccf=defineNativeFunction(
  {
    address:'0x00444CCF',name:'FUN_00444ccf',
    evidence:
      'docs/native-main/pseudocode/00444ccf.c; actor facing update, indexed ' +
      'conversion and layer composition remain host adapters'
  },
  (
    state:NativeDuelFrameAnimationState,sideValue:number,
    otherValue:number,host:NativeDuelFrameAnimationHost
  ):void=>{
    const side=animationSide(state,sideValue);
    const other=animationSide(state,otherValue);
    if(side.bytes[0x0e]===1){
      side.bytes[0x0e]=3;
      host.call('43fd34',side.actor,0);
    }else{
      side.bytes[0x0e]=1;
      host.call('43fd34',side.actor,1);
    }
    const frame=host.call('47fa40','4ae4c8',0,0,4);
    const source=host.call(
      '47fa40','4aab80',(side.bytes[0x0d]!)*0x6300+0x4800,0,4
    );
    host.call('430a76',source,frame,0x30,0x30);
    host.call('47467a','4b69b0',6,1);
    drawFrame(state,side,other,frame,0x60,host);
  }
);

/** Original 0x444DAD four-frame direction-dependent retreat. */
export const nativeDuelFrame444dad=defineNativeFunction(
  {
    address:'0x00444DAD',name:'FUN_00444dad',
    evidence:
      'docs/native-main/pseudocode/00444dad.c; class-frame decoding and ' +
      'indexed layer composition remain host adapters'
  },
  (
    state:NativeDuelFrameAnimationState,sideValue:number,
    otherValue:number,host:NativeDuelFrameAnimationHost
  ):void=>{
    const side=animationSide(state,sideValue);
    const other=animationSide(state,otherValue);
    const destination=host.call('47fa40','4ae4c8',0,0,4);
    const source=host.call(
      '47fa40','4aab80',(side.bytes[0x0d]!)*0x6300+0x2400,0,4
    );
    for(let frame=0;frame<2;frame++){
      host.call(
        '430a76',framePointer(host,source,frame*TILE_SIZE),
        framePointer(host,destination,frame*FRAME_SIZE),0x30,0x30
      );
    }
    host.call('47467a','4b69b0',6,1);
    for(let frame=0;frame<4;frame++){
      writeFrameI32(
        side.bytes,0x20,
        readFrameI32(side.bytes,0x20)+(side.bytes[0x0e]===1?-8:8)
      );
      drawFrame(
        state,side,other,
        framePointer(host,destination,(frame>>1)*FRAME_SIZE),
        0x60,host
      );
      tick(host,1);
    }
  }
);

/**
 * Original 0x444EEA long duel movement and attack timeline.
 *
 * The sequence preserves all 5 SPC frame conversions, the 17+9+9 movement
 * loop, three 0x28/0x14 waits, the class-surface writes, the eight-frame
 * approach, and the final 20+18 doubled attack frames.
 */
export const nativeDuelFrame444eea=defineNativeFunction(
  {
    address:'0x00444EEA',name:'FUN_00444eea',
    evidence:
      'docs/native-main/pseudocode/00444eea.c; resource loading, indexed ' +
      'surface conversion, layer blits and frame pumping remain host adapters'
  },
  (
    state:NativeDuelFrameAnimationState,sideValue:number,
    otherValue:number,host:NativeDuelFrameAnimationHost
  ):void=>{
    const side=animationSide(state,sideValue);
    const other=animationSide(state,otherValue);
    host.beginResource();
    loadSpcAtlas(side,host);
    const destination=host.call('47fa40','4ae4c8',0,0,4);
    const spc=host.call('47fa40','4ae4c8',0x37800,0,4);
    let temporary=host.call('47fa40','4ae4c8',0x43800,0,4);
    host.call('4745fe','4b69b8',0x15);

    for(let index=0;index<4;index++){
      let source:unknown;
      if(index===3){
        source=temporary;
        host.call(
          '41ee53',0x30,0x30,framePointer(host,spc,0x1200),temporary
        );
      }else if(index===2){
        source=framePointer(host,spc,0x900);
      }else if(index===1){
        source=framePointer(host,spc,0x1200);
      }else{
        source=spc;
      }
      host.call(
        '430a76',source,framePointer(host,destination,index*FRAME_SIZE),
        0x30,0x30
      );
    }
    host.call(
      '430a76',framePointer(host,spc,0x2400),
      framePointer(host,destination,4*FRAME_SIZE),0x30,0x30
    );

    for(let frame=0;frame<0x11;frame++){
      drawFrame(
        state,side,other,
        framePointer(host,destination,(frame%4)*FRAME_SIZE),
        0x60,host
      );
      tick(host,4);
    }
    tick(host,4);
    drawFrame(
      state,side,other,framePointer(host,destination,0x10000),0x60,host
    );
    tick(host,0x28);

    for(let frame=0;frame<9;frame++){
      writeFrameI32(
        side.bytes,0x20,readFrameI32(side.bytes,0x20)-8
      );
      drawFrame(
        state,side,other,
        framePointer(host,destination,(frame%4)*FRAME_SIZE),
        0x60,host
      );
      tick(host,4);
    }
    tick(host,4);
    drawFrame(
      state,side,other,framePointer(host,destination,0x10000),0x60,host
    );
    tick(host,0x14);

    for(let frame=0;frame<9;frame++){
      writeFrameI32(
        side.bytes,0x20,readFrameI32(side.bytes,0x20)+8
      );
      drawFrame(
        state,side,other,
        framePointer(host,destination,(frame%4)*FRAME_SIZE),
        0x60,host
      );
      tick(host,4);
    }
    tick(host,4);
    drawFrame(
      state,side,other,framePointer(host,destination,0x10000),0x60,host
    );
    tick(host,0x28);

    const classSurface=host.call(
      '47fa40','4aab80',(side.bytes[0x0d]!)*0x6300,0,4
    );
    for(let index=0;index<3;index++){
      const target=index<2
        ?framePointer(host,classSurface,(index+4)*TILE_SIZE)
        :framePointer(host,classSurface,0x5100);
      host.call(
        '430a76',framePointer(host,destination,index*FRAME_SIZE),
        target,0x30,0x30
      );
    }

    for(let frame=0;frame<8;frame++){
      writeFrameI32(
        side.bytes,0x20,readFrameI32(side.bytes,0x20)+0x10
      );
      drawFrame(
        state,side,other,
        framePointer(host,destination,(frame%2)*FRAME_SIZE),
        0x60,host
      );
      tick(host,2);
    }
    drawFrame(
      state,side,other,framePointer(host,destination,0x8000),0x60,host
    );
    tick(host,0x28);
    for(let frame=0;frame<4;frame++){
      writeFrameI32(
        side.bytes,0x20,readFrameI32(side.bytes,0x20)-8
      );
      drawFrame(
        state,side,other,framePointer(host,destination,0x8000),
        0x60,host
      );
      tick(host,8);
    }
    tick(host,0x28);

    loadAtkAtlas(side,host);
    const atk=host.call('47fa40','4ae4c8',0x37800,0,4);
    for(let index=0;index<4;index++){
      let source:unknown;
      if(index===3){
        source=temporary;
        host.call(
          '41ee53',0x40,0x40,framePointer(host,atk,0xb000),temporary
        );
      }else if(index===2){
        source=framePointer(host,atk,0x7000);
      }else if(index===1){
        source=framePointer(host,atk,0xb000);
      }else{
        source=framePointer(host,atk,0x3000);
      }
      host.call(
        '430a76',source,framePointer(host,destination,index*FRAME_SIZE),
        0x40,0x40
      );
    }
    for(let frame=0;frame<0x14;frame++){
      writeFrameI32(
        side.bytes,0x20,readFrameI32(side.bytes,0x20)-4
      );
      drawFrame(
        state,side,other,
        framePointer(host,destination,(frame%4)*FRAME_SIZE),
        0x80,host,-0x10,-0x10
      );
      tick(host,2);
    }
    tick(host,0x28);
    for(let frame=0;frame<0x12;frame++){
      writeFrameI32(
        side.bytes,0x20,readFrameI32(side.bytes,0x20)+4
      );
      drawFrame(
        state,side,other,
        framePointer(host,destination,(frame%4)*FRAME_SIZE),
        0x80,host,-0x10,-0x10
      );
      tick(host,2);
    }
    tick(host,0x28);
    host.endResource();
  }
);

/**
 * Original 0x445943 alternating class-frame display.
 *
 * The initial and final six-frame groups alternate source halves every pass;
 * the middle timing values 4/8 and 0xA are preserved exactly.
 */
export const nativeDuelFrame445943=defineNativeFunction(
  {
    address:'0x00445943',name:'FUN_00445943',
    evidence:
      'docs/native-main/pseudocode/00445943.c; class-frame conversion, ' +
      'indexed layer blits and frame pumping remain host adapters'
  },
  (
    state:NativeDuelFrameAnimationState,sideValue:number,
    otherValue:number,host:NativeDuelFrameAnimationHost
  ):void=>{
    const side=animationSide(state,sideValue);
    const other=animationSide(state,otherValue);
    host.call('4745fe','4b69b8',0x14);
    const destination=host.call('47fa40','4ae4c8',0,0,4);
    const classSurface=host.call(
      '47fa40','4aab80',(side.bytes[0x0d]!)*0x6300,0,4
    );
    for(let index=0;index<4;index++){
      host.call(
        '430a76',framePointer(host,destination,index*FRAME_SIZE),
        framePointer(host,classSurface,index*TILE_SIZE),0x30,0x30
      );
    }
    tick(host,0x14);

    let active=destination;
    for(let pass=0;pass<4;pass++){
      for(let frame=0;frame<6;frame++){
        drawFrame(
          state,side,other,
          framePointer(host,active,(frame%2)*FRAME_SIZE),0x60,host
        );
        tick(host,frame===0||frame>2?4:8);
      }
      active=framePointer(
        host,destination,pass%2!==0?0:0x8000
      );
      tick(host,0xa);
    }

    const temporary=host.call('47fa40','4ae4c8',0x43800,0,4);
    for(let index=0;index<4;index++){
      if(index<2){
        host.call(
          '430a76',framePointer(host,active,index*FRAME_SIZE),
          framePointer(host,classSurface,(index+4)*TILE_SIZE),0x30,0x30
        );
      }else{
        host.call(
          '41ee53',0x30,0x30,
          framePointer(host,classSurface,(index+2)*TILE_SIZE),temporary
        );
        host.call(
          '430a76',framePointer(host,active,index*FRAME_SIZE),
          temporary,0x30,0x30
        );
      }
    }

    const alternate=framePointer(host,active,0x8000);
    for(let pass=0;pass<2;pass++){
      for(let frame=0;frame<6;frame++){
        drawFrame(
          state,side,other,
          framePointer(host,active,(frame%2)*FRAME_SIZE),0x60,host
        );
        tick(host,frame===0||frame>2?4:8);
      }
      active=pass%2!==0?destination:alternate;
      tick(host,0xa);
    }
  }
);

export type NativeDuelAnimationBranch=
  0|1|2|3|4|5|6|7|8|9|10|11|12|13|14|15;

/**
 * Original 0x448524 duel animation dispatcher.
 *
 * Side zero addresses controller +0x04 and side one +0x30. The selected side
 * is always passed first to the branch; values outside 0..15 return without
 * touching either record, matching the native switch default.
 */
export const nativeDispatchDuelFrame448524=defineNativeFunction(
  {
    address:'0x00448524',name:'FUN_00448524',
    evidence:'docs/native-main/pseudocode/00448524.c'
  },
  (
    state:NativeDuelFrameAnimationState,sideValue:number,
    branchValue:number,host:NativeDuelFrameAnimationHost
  ):void=>{
    const branch=branchValue&0xff;
    const side=sideValue!==0?1:0;
    const other=side===0?1:0;
    switch(branch){
      case 0:nativeDuelFrame443ce6(state,side,other,host);break;
      case 1:nativeDuelFrame444ccf(state,side,other,host);break;
      case 2:nativeDuelFrame444a7c(state,side,other,host);break;
      case 3:nativeDuelFrame444939(state,side,other,host);break;
      case 4:nativeDuelFrame444dad(state,side,other,host);break;
      case 5:nativeDuelFrame443dff(state,side,other,host);break;
      case 6:nativeDuelFrame443f51(state,side,other,host);break;
      case 7:nativeDuelFrame4440f1(state,side,other,host);break;
      case 8:nativeDuelFrame4442ea(state,side,other,host);break;
      case 9:nativeDuelFrame444496(state,side,other,host);break;
      case 10:nativeDuelFrame4446d1(state,side,other,host);break;
      case 11:nativeDuelFrame444243(state,side,other,host);break;
      case 12:nativeDuelFrame444bbf(state,side,other,host);break;
      case 13:nativeDuelFrame443d8d(state,side,other,host);break;
      case 14:nativeDuelFrame444eea(state,side,other,host);break;
      case 15:nativeDuelFrame445943(state,side,other,host);break;
    }
  }
);

/**
 * Original 0x449480 terrain-color fade followed by the selected branch.
 *
 * The selected 0x30x0x30 class frame is terrain-expanded to 0x60x0x60. Sixteen
 * copies are brightened by strengths 15..0, each followed by one native tick.
 * A nonzero follow-up branch dispatches 0x448524 before 0x4431AF presents the
 * duel text.
 */
export const nativeFadeDuelTerrainFrame449480=defineNativeFunction(
  {
    address:'0x00449480',name:'FUN_00449480',
    evidence:
      'docs/native-main/pseudocode/00449480.c; indexed resource access and ' +
      'final layer/text presentation remain host adapters'
  },
  (
    state:NativeDuelFrameAnimationState,sideValue:number,text:Uint8Array,
    followupValue:number,host:NativeDuelTerrainFrameHost
  ):void=>{
    if(readFrameI32(state.bytes,0)===0)return;
    const selected=sideValue!==0?1:0;
    const side=animationSide(state,selected);
    side.bytes[0x0c]=selected;
    const source=host.call(
      '47fa40','4aab80',(side.bytes[0x0d]!)*0x6300+0x4800,0,4
    );
    const expanded=host.call('47fa40','4ae4c8',0x37800,0,4);
    const frame=host.call('47fa40','4ae4c8',0,0,4);
    if(
      !(source instanceof Uint8Array)
      ||!(expanded instanceof Uint8Array)
      ||!(frame instanceof Uint8Array)
    ){
      throw new RangeError('Native duel terrain frame buffer is missing');
    }
    nativeBlendTerrainEdges(
      source,expanded,0x30,0x30,host.terrainTables
    );
    host.call('47d1f1',4,0x12,0);
    for(let strength=0x10;strength!==0;strength--){
      nativeCopyBytes(expanded,frame,0x2400);
      for(let offset=0;offset<0x2400;offset++){
        frame[offset]=nativeFlashColorPixel(
          frame[offset]!,strength-1,host.flashPalette,host.flashLookup
        )&0xff;
      }
      host.call('41e5db');
      host.call(
        '443c1d',state,readFrameI32(side.bytes,0x20),
        readFrameI32(state.bytes,0x80),0x60,0x60,frame,side
      );
      host.call('41e5f6');
      tick(host,1);
    }
    tick(host,5);
    const followup=followupValue&0xff;
    if(followup!==0){
      nativeDispatchDuelFrame448524(
        state,selected,followup,host
      );
    }
    nativePresentDuelText4431af(
      selected,text,1,host.textHost
    );
  }
);
