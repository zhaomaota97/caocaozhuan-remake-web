import {defineNativeFunction} from '../registry';
import {nativeActorClassByte5Empty} from './ai';
import {
  nativeFormatUnitName,nativeStringLength
} from './recordLeaves';
import {
  nativePresentationSetDword34,type NativeRecord
} from './recordFields';
import {
  nativeBlitSurface,type NativeSurfaceBlitHost,type NativeSurfaceBlitState
} from './surfaceBlit';
import {
  nativeTextMoveToXY,nativeTextSetBlue,nativeTextSetGreen,
  nativeTextSetRed,type NativeTextState
} from './textState';

export type NativeDuelTeardownArgument=unknown;

export interface NativeDuelTeardownState {
  bytes:Uint8Array;
  dwords:unknown[];
  view:unknown;
  music:unknown;
}

export interface NativeDuelTeardownHost {
  call(address:string,...args:NativeDuelTeardownArgument[]):number;
}

export interface NativeDuelPanelState {
  left:number;
  top:number;
  right:number;
  bottom:number;
}

export interface NativeDuelPanelHost {
  call(address:string,...args:NativeDuelTeardownArgument[]):number;
}

export interface NativeDuelBackdropState {
  left:number;
  top:number;
  right:number;
  bottom:number;
  firstLayer:unknown;
  secondLayer:unknown;
  source:Uint8Array;
  blit:NativeSurfaceBlitState;
}

export interface NativeDuelBackdropHost extends NativeSurfaceBlitHost {
  beginResource():void;
  endResource():void;
  openResource(name:string):void;
  readResource(index:number,output:unknown):void;
  closeResource():void;
  composeLayer(layer:unknown,argument:number):void;
  call(address:string,...args:NativeDuelTeardownArgument[]):number;
}

export interface NativeDuelInitState {
  bytes:Uint8Array;
  actorA?:NativeRecord;
  actorB?:NativeRecord;
}

export interface NativeDuelInitHost {
  unitRecord(index:number):NativeRecord|undefined;
  unitActorSlot(unit:NativeRecord):number;
  actorRecord(slot:number):NativeRecord|undefined;
  viewWidth():number;
  viewHeight():number;
  actorMask8(actor:NativeRecord):boolean;
}

export interface NativeDuelFrameState {
  bytes:Uint8Array;
  actorA?:NativeRecord;
  actorB?:NativeRecord;
}

export interface NativeDuelFrameHost {
  text:NativeTextState;
  beginResource():void;
  endResource():void;
  openResource(name:string):void;
  readResource(index:number,output:unknown):void;
  closeResource():void;
  composeLayer(layer:unknown,argument:number):void;
  call(address:string,...args:unknown[]):unknown;
  pointer?(
    state:NativeDuelFrameState,offset:number,delta?:number
  ):unknown;
}

export interface NativeDuelGrayMapHost {
  channel(paletteIndex:number):number;
  mappedIndex(average:number):number;
}

function readSignedDword(bytes:Uint8Array,offset:number):number{
  if(offset+4>bytes.length){
    throw new RangeError(`Missing native duel dword +0x${offset.toString(16)}`);
  }
  return new DataView(
    bytes.buffer,bytes.byteOffset+offset,4
  ).getInt32(0,true);
}

function writeSignedDword(
  bytes:Uint8Array,offset:number,value:number
):void{
  if(offset+4>bytes.length){
    throw new RangeError(`Missing native duel dword +0x${offset.toString(16)}`);
  }
  new DataView(
    bytes.buffer,bytes.byteOffset+offset,4
  ).setInt32(0,value|0,true);
}

function writeByte(bytes:Uint8Array,offset:number,value:number):void{
  if(offset>=bytes.length){
    throw new RangeError(`Missing native duel byte +0x${offset.toString(16)}`);
  }
  bytes[offset]=value&0xff;
}

function duelActor(
  state:NativeDuelFrameState,sideValue:number
):NativeRecord{
  const side=sideValue!==0?1:0;
  const actor=side===0?state.actorA:state.actorB;
  if(!actor)throw new RangeError('Native duel actor is missing');
  return actor;
}

function duelSideBase(sideValue:number):number{
  return sideValue!==0?0x30:4;
}

/**
 * Original 0x43087A three-channel grayscale palette remap.
 *
 * Nonzero source pixels are averaged through the original 256x3 byte table,
 * then replaced by the native 16x16x16 RGB grayscale index table.
 */
export const nativeRemapDuelGrayscale43087a=defineNativeFunction(
  {
    address:'0x0043087A',name:'FUN_0043087a',
    evidence:'docs/native-main/pseudocode/0043087a.c'
  },
  (
    pixels:Uint8Array,widthValue:number,heightValue:number,
    host:NativeDuelGrayMapHost
  ):void=>{
    const count=(Math.imul(widthValue|0,heightValue|0))>>>0;
    if(count>pixels.length){
      throw new RangeError('Native duel grayscale buffer is truncated');
    }
    for(let offset=0;offset<count;offset++){
      const index=pixels[offset]!;
      if(index===0)continue;
      let sum=0;
      for(let channel=0;channel<3;channel++){
        sum=(sum+host.channel(index*3+channel))&0xff;
      }
      pixels[offset]=host.mappedIndex(Math.trunc(sum/3)&0xff)&0xff;
    }
  }
);

/**
 * Original 0x443534 duel center panel.
 */
export const nativeDrawDuelCenterPanel443534=defineNativeFunction(
  {
    address:'0x00443534',name:'FUN_00443534',
    evidence:
      'docs/native-main/pseudocode/00443534.c; panel and border rasterization ' +
      'remain host drawing adapters'
  },
  (state:NativeDuelFrameState,host:NativeDuelFrameHost):void=>{
    const left=readSignedDword(state.bytes,0x68);
    const right=readSignedDword(state.bytes,0x6c);
    const top=readSignedDword(state.bytes,0x70);
    const bottom=readSignedDword(state.bytes,0x74);
    const x=(left-0x20+(((right-left)>>>0)>>>1))|0;
    const x2=(x+0x40)|0;
    const y=(top-0x20+(((bottom-top)>>>0)>>>1))|0;
    const y2=(y+0x40)|0;
    host.call('41e5db');
    host.call('41ecf8',x,y,x2,y2,0x40,3,0x1f,'48e0ec',0);
    host.call('41ecf8',x,y,x2,y2,0x40,2,0x18,'48e0ec',0);
    host.call('41ecf8',x,y,x2,y2,0x40,1,0x15,'48e0ec',0);
    host.call('47d239',4,0x12,0);
    host.call('41e9b4',x,0x20,0x40,'48e0f0',0,1,0);
    host.call('41e5f6');
  }
);

/**
 * Original 0x443A0D duel unit portrait draw and optional grayscale pass.
 */
export const nativeDrawDuelPortrait443a0d=defineNativeFunction(
  {
    address:'0x00443A0D',name:'FUN_00443a0d',
    evidence:
      'docs/native-main/pseudocode/00443a0d.c; indexed portrait capture, ' +
      'grayscale buffers and blits remain host adapters'
  },
  (
    state:NativeDuelFrameState,sideValue:number,darkenValue:number,
    host:NativeDuelFrameHost,grayHost:NativeDuelGrayMapHost
  ):void=>{
    const side=sideValue!==0?1:0;
    const base=duelSideBase(side);
    const actor=duelActor(state,side);
    const x=readSignedDword(state.bytes,base+0x10);
    const y=readSignedDword(state.bytes,base+0x14);
    host.call('47d1f1',4,0x1f,0);
    host.call('41e5db');
    const portraitIndex=Number(host.call('4075a7',actor))>>>0;
    host.call('41e8e1',x,y,portraitIndex);
    if(darkenValue!==0){
      const first=host.call('47fa40','4ae4c8',0x14000,0,4);
      host.call('47e251',x,y,0x40,0x50,first);
      const pixels=host.call('47fa40','4ae4c8',0x14000,0,4);
      if(!(pixels instanceof Uint8Array)){
        throw new RangeError('Native duel grayscale surface is missing');
      }
      nativeRemapDuelGrayscale43087a(pixels,0x40,0x50,grayHost);
      const target=host.call('47fa40','4ae4c8',0x14000,0,4);
      host.call('47e09b',x,y,0x40,0x50,target);
    }
    host.call('41e5f6');
  }
);

/**
 * Original 0x443773 duel actor-name frame or text-state setup.
 */
export const nativeLayoutDuelActorName443773=defineNativeFunction(
  {
    address:'0x00443773',name:'FUN_00443773',
    evidence:
      'docs/native-main/pseudocode/00443773.c; text rasterization, drawing ' +
      'states and actor name selection remain host adapters'
  },
  (
    state:NativeDuelFrameState,sideValue:number,modeValue:number,
    host:NativeDuelFrameHost
  ):void=>{
    const side=sideValue!==0?1:0;
    const base=duelSideBase(side);
    const actor=duelActor(state,side);
    const mode=modeValue!==0;
    if(!mode){
      const name=nativeFormatUnitName(actor);
      const nameLength=nativeStringLength(name);
      const left=side===0
        ?readSignedDword(state.bytes,base+0x18)
        :(
          readSignedDword(state.bytes,base+0x0c)-nameLength*0x20-0x20
        );
      const right=left+nameLength*0x20;
      const top=readSignedDword(state.bytes,base+0x1c);
      const bottom=top+0x40;
      host.call('41e5db');
      host.call(
        '41ecf8',left,top,right,bottom,0x40,7,0x18,name,0
      );
      host.call(
        '41ecf8',left,top,right,bottom,0x40,6,0x18,name,0
      );
      host.call(
        '41ecf8',left,top,right,bottom,0x40,2,side===0?0xac:0x9a,name,0
      );
      host.call(
        '41ecf8',left,top,right,bottom,0x40,1,side===0?0x3c:0x2a,name,0
      );
      host.call('47d239',4,side===0?0x3c:0x2a,0);
      host.call(
        '41e9b4',left,0x20,0x40,name,0,1,0
      );
      host.call('41e5f6');
      return;
    }

    const name=nativeFormatUnitName(actor);
    const x=readSignedDword(state.bytes,base+0x0c);
    const nameLength=nativeStringLength(name);
    const y=side===0
      ?readSignedDword(state.bytes,base+0x14)+0x58
      :readSignedDword(state.bytes,base+0x14)-0x18;
    nativeTextSetRed(host.text,4);
    nativeTextSetGreen(host.text,0x12);
    nativeTextSetBlue(host.text,0);
    nativeTextMoveToXY(
      host.text,Math.trunc((x+0x20)>>>3)-(nameLength>>>1),y
    );
    host.call('4403aa',actor,0);
    nativePresentationSetDword34(host.text,0);
  }
);

export interface NativeDuelBackgroundState extends NativeDuelFrameState {}

export interface NativeDuelBackgroundHost extends NativeDuelFrameHost {
  pointer(
    state:NativeDuelFrameState,offset:number,delta?:number
  ):unknown;
}

function readBackgroundDword(
  state:NativeDuelBackgroundState,offset:number
):number{
  return readSignedDword(state.bytes,offset);
}

/**
 * Original 0x4490DA duel background and balance-gauge draw.
 *
 * Side zero uses the +0x50/+0x54 portrait source and 0x4000x0x1C000 staging
 * buffers; side one uses +0x24/+0x28 and a 0x20000 buffer. Both paths run the
 * grayscale palette transform before compositing. The second side updates the
 * +0x84 bar width from native actor byte-five values and doubles it when the
 * current turn belongs to the first duel actor.
 */
export const nativeDrawDuelBackground4490da=defineNativeFunction(
  {
    address:'0x004490DA',name:'FUN_004490da',
    evidence:
      'docs/native-main/pseudocode/004490da.c; buffers, grayscale table, ' +
      'surface compositing and timing are host adapters'
  },
  (
    state:NativeDuelBackgroundState,sideValue:number,
    host:NativeDuelBackgroundHost,grayHost:NativeDuelGrayMapHost
  ):void=>{
    const side=sideValue!==0?1:0;
    const left=readBackgroundDword(state,0x68);
    const top=readBackgroundDword(state,0x70);
    host.call('403340','4b1b18',0x14);
    host.call('42c4e0');
    host.call('41e5db');
    if(side===0){
      const stride=readBackgroundDword(state,0x54);
      const sourceOffset=stride===0x60?0:-0x10;
      const source=host.pointer(state,0x50,sourceOffset);
      const sourceY=host.pointer(state,0x80,sourceOffset);
      const first=host.call('47fa40','4ae4c8',0x18000,0,4);
      const second=host.call('47fa40','4ae4c8',0x1c000,0,4);
      host.call('47fcfd',second,first,0x4000);
      const pixels=host.call('47fa40','4ae4c8',0x18000,0,4);
      if(!(pixels instanceof Uint8Array)){
        throw new RangeError('Native duel background grayscale surface is missing');
      }
      nativeRemapDuelGrayscale43087a(
        pixels,stride&0xff,stride&0xff,grayHost
      );
      host.call(
        '47e09b',left,top,0x270,0x180,
        host.call('47fa40','4aab68',0,0,4)
      );
      nativeDrawDuelPortrait443a0d(state,1,1,host,grayHost);
      host.composeLayer(host.pointer(state,4),1);
      host.call(
        '443c1d',state,source,sourceY,stride,stride,
        host.call('47fa40','4ae4c8',0x18000,0,4),
        host.pointer(state,0x30)
      );
    }else{
      const stride=readBackgroundDword(state,0x28);
      const sourceOffset=stride===0x60?0:-0x10;
      const source=host.pointer(state,0x24,sourceOffset);
      const sourceY=host.pointer(state,0x80,sourceOffset);
      const first=host.call('47fa40','4ae4c8',0x18000,0,4);
      const second=host.call('47fa40','4ae4c8',0x20000,0,4);
      host.call('47fcfd',second,first,0x4000);
      const pixels=host.call('47fa40','4ae4c8',0x18000,0,4);
      if(!(pixels instanceof Uint8Array)){
        throw new RangeError('Native duel background grayscale surface is missing');
      }
      nativeRemapDuelGrayscale43087a(
        pixels,stride&0xff,stride&0xff,grayHost
      );
      host.call(
        '47e09b',left,top,0x270,0x180,
        host.call('47fa40','4aab68',0,0,4)
      );
      nativeDrawDuelPortrait443a0d(state,0,1,host,grayHost);
      host.composeLayer(host.pointer(state,0x30),1);
      host.call(
        '443c1d',state,source,sourceY,stride,stride,
        host.call('47fa40','4ae4c8',0x18000,0,4),
        host.pointer(state,4)
      );
      if(nativeActorClassByte5Empty(duelActor(state,1))){
        const firstClass=Number(host.call(
          '4065d0',duelActor(state,1)
        ))>>>0;
        const secondClass=Number(host.call(
          '4065d0',duelActor(state,0)
        ))>>>0;
        let width:number;
        if(firstClass<secondClass){
          width=Math.min(0xc8,(secondClass-firstClass)*8+0x20);
        }else{
          width=Math.max(10,32-(firstClass-secondClass)*4);
        }
        writeSignedDword(state.bytes,0x84,width);
        const current=Number(host.call('406630','492f90'))>>>0;
        if(
          readBackgroundDword(state,0x0c)===current
        ){
          writeSignedDword(
            state.bytes,0x84,width*2
          );
        }
      }
    }
    host.call('41e5f6');
    host.call('403340','4b1b18',0x14);
    host.call('42c4e0');
  }
);

function paintDuelBorder(
  state:NativeDuelFrameState,host:NativeDuelFrameHost,
  brightPhase:boolean
):void{
  const left=readSignedDword(state.bytes,0x68);
  const right=readSignedDword(state.bytes,0x6c);
  const top=readSignedDword(state.bytes,0x70);
  const bottom=readSignedDword(state.bytes,0x74);
  for(let index=0;index<0x0c;index++){
    host.call(
      '47d1f1',4,(brightPhase?0x1f:0x19)-Math.trunc(index/2),0
    );
    host.call(
      '47d4be',left,bottom-0x0c+index,right-1,bottom-0x0c+index,0xffff
    );
    host.call(
      '47d4be',right-0x0c+index,top,right-0x0c+index,bottom-1,0xffff
    );
  }
  for(let index=0;index<8;index++){
    if(index<3){
      host.call('47d1f1',4,0x13,0);
    }else if(index<5){
      host.call('47d1f1',4,index+0x11,0);
    }else{
      host.call(
        '47d1f1',4,
        brightPhase?(index-5)*3+0x16:index+0x11,0
      );
    }
    host.call(
      '47d4be',left+index,top+index,
      right-1+(index>=4?(index-4)*-3:0),
      top+index,0xffff
    );
    host.call(
      '47d4be',left+index,top+index,left+index,
      bottom-1+(index>=4?(index-4)*-3:0),0xffff
    );
  }
}

/**
 * Original 0x4486F4 duel opening presentation.
 *
 * The function paints the initial bordered frame, stores the current runtime
 * byte at +0x64, starts music 10, draws both portraits and names with timed
 * pauses, inserts the center panel, loads LOGO.E5 entry five for the closing
 * fade, draws the final text state and captures both the full and lower
 * 0x270x0x80 strips.
 */
export const nativePresentDuelOpening4486f4=defineNativeFunction(
  {
    address:'0x004486F4',name:'FUN_004486f4',
    evidence:
      'docs/native-main/pseudocode/004486f4.c; surface primitives, text ' +
      'rasterization, resource loading, timing and message pumping are host adapters'
  },
  (
    state:NativeDuelFrameState,host:NativeDuelFrameHost
  ):void=>{
    host.beginResource();
    host.call('41e5db');
    host.call(
      '473202',readSignedDword(state.bytes,0x68),
      readSignedDword(state.bytes,0x70),0x270,0x180,1,0
    );
    paintDuelBorder(state,host,false);
    host.call('41e5f6');
    writeByte(state.bytes,0x64,Number(host.call('41c2b0','4b0770'))&0xff);
    host.call('4745fe','4b69b8',10);
    host.call('403340','4b1b18',10);
    host.call('42c4e0');
    host.call('41e5db');
    nativeDrawDuelPortrait443a0d(state,0,0,host,{
      channel:()=>0,mappedIndex:value=>value
    });
    nativeLayoutDuelActorName443773(state,0,0,host);
    host.call('41e5f6');
    host.call('403340','4b1b18',0x14);
    host.call('42c4e0');
    nativeDrawDuelCenterPanel443534(state,host);
    host.call('403340','4b1b18',0x14);
    host.call('42c4e0');
    host.call('41e5db');
    nativeDrawDuelPortrait443a0d(state,1,0,host,{
      channel:()=>0,mappedIndex:value=>value
    });
    nativeLayoutDuelActorName443773(state,1,0,host);
    host.call('41e5f6');
    host.call('403340','4b1b18',0x4b);
    host.call('42c4e0');

    host.call('41e5db');
    host.openResource('LOGO.E5');
    host.readResource(5,host.call('47fa40','4aab68',0,0,4));
    host.closeResource();
    host.call(
      '47e09b',readSignedDword(state.bytes,0x68),
      readSignedDword(state.bytes,0x70),0x270,0x180,
      host.call('47fa40','4aab68',0,0,4)
    );
    paintDuelBorder(state,host,true);
    nativeDrawDuelPortrait443a0d(state,0,0,host,{
      channel:()=>0,mappedIndex:value=>value
    });
    nativeDrawDuelPortrait443a0d(state,1,0,host,{
      channel:()=>0,mappedIndex:value=>value
    });
    nativeLayoutDuelActorName443773(state,0,1,host);
    nativeLayoutDuelActorName443773(state,1,1,host);
    host.call('41e5f6');
    host.call(
      '47e251',readSignedDword(state.bytes,0x68),
      readSignedDword(state.bytes,0x70),0x270,0x180,
      host.call('47fa40','4aab68',0,0,4)
    );
    host.call(
      '47e251',readSignedDword(state.bytes,0x78),
      readSignedDword(state.bytes,0x80)-0x10,0x270,0x80,
      host.call('47fa40','4ae4c8',0x24000,0,4)
    );
    host.endResource();
  }
);

export interface NativeDuelPairHost extends NativeDuelInitHost {
  text:NativeTextState;
  beginResource():void;
  endResource():void;
  openResource(name:string):void;
  readResource(index:number,output:unknown):void;
  closeResource():void;
  composeLayer(layer:unknown,argument:number):void;
  call(address:string,...args:unknown[]):unknown;
}

/**
 * Original 0x44999F duel pair selection and presentation start.
 *
 * Two unavailable units preserve caller order unless the first unit's actor
 * belongs to the enemy side (actor byte +4 >= 0x23), in which case the pair is
 * swapped. A single unavailable first unit also swaps. 0x4495F8 computes the
 * layout; only its successful result starts 0x4486F4 and both class layers.
 */
export const nativeBeginDuelPresentation44999f=defineNativeFunction(
  {
    address:'0x0044999F',name:'FUN_0044999f',
    evidence:
      'docs/native-main/pseudocode/0044999f.c; actor table, class-layer sinks ' +
      'and the full 0x4486F4 presentation remain typed host boundaries'
  },
  (
    state:NativeDuelInitState,firstUnitValue:number,
    secondUnitValue:number,host:NativeDuelPairHost
  ):void=>{
    const first=firstUnitValue|0;
    const second=secondUnitValue|0;
    const firstRecord=host.unitRecord(first);
    const secondRecord=host.unitRecord(second);
    if(!firstRecord||!secondRecord){
      throw new RangeError('Missing native duel unit pair');
    }
    const firstAvailable=(firstRecord.bytes[0x2a]??0xff)===0;
    const secondAvailable=(secondRecord.bytes[0x2a]??0xff)===0;
    let left=first,right=second;
    if(!firstAvailable){
      if(!secondAvailable){
        const actorSlot=host.unitActorSlot(firstRecord)&0xff;
        const actor=host.actorRecord(actorSlot);
        if(!actor){
          throw new RangeError('Missing native duel first actor');
        }
        if((actor.bytes[4]??0xff)<0x23){
          left=second;
          right=first;
        }
      }
    }else{
      left=second;
      right=first;
    }
    writeSignedDword(state.bytes,0x0c,left);
    writeSignedDword(state.bytes,0x38,right);
    const result=nativeInitializeDuel4495f8(state,host);
    writeSignedDword(state.bytes,0,result);
    if(result===0)return;
    nativePresentDuelOpening4486f4(state,host);
    writeByte(state.bytes,0x12,1);
    writeByte(state.bytes,0x3e,3);
    if(!state.actorA||!state.actorB){
      throw new RangeError('Native duel actors were not initialized');
    }
    host.call('43fd34',state.actorA,1);
    host.call('43fd34',state.actorB,0);
  }
);

/**
 * Original 0x4495F8 duel-window initialization and layout.
 *
 * Unit indices at +0x0C/+0x38 resolve through 0x477ADC. Invalid actor slots
 * return zero after writing bytes +0x10/+0x3C to 0xFF. The successful path
 * writes every native viewport, portrait, gauge and source rectangle in
 * sequence, initializes both actor flag bytes and clears the damage amount.
 */
export const nativeInitializeDuel4495f8=defineNativeFunction(
  {
    address:'0x004495F8',name:'FUN_004495f8',
    evidence:'docs/native-main/pseudocode/004495f8.c'
  },
  (
    state:NativeDuelInitState,host:NativeDuelInitHost
  ):0|1=>{
    writeByte(state.bytes,0x10,0xff);
    writeByte(state.bytes,0x3c,0xff);
    const unitA=host.unitRecord(readSignedDword(state.bytes,0x0c));
    const unitB=host.unitRecord(readSignedDword(state.bytes,0x38));
    if(!unitA||!unitB){
      throw new RangeError('Missing native duel unit record');
    }
    const slotA=host.unitActorSlot(unitA)&0xff;
    const slotB=host.unitActorSlot(unitB)&0xff;
    writeByte(state.bytes,0x11,slotA);
    writeByte(state.bytes,0x3d,slotB);
    if(slotA===0xff||slotB===0xff)return 0;

    const actorA=host.actorRecord(slotA);
    const actorB=host.actorRecord(slotB);
    if(!actorA||!actorB){
      throw new RangeError('Missing native duel actor record');
    }
    state.actorA=actorA;
    state.actorB=actorB;

    const width=host.viewWidth()|0;
    const height=host.viewHeight()|0;
    writeByte(state.bytes,0x5c,Math.trunc(width/0x30));
    writeByte(state.bytes,0x5d,Math.trunc(height/0x30));
    writeByte(state.bytes,0x62,0x0d);
    writeByte(state.bytes,0x63,8);
    writeByte(state.bytes,0x5e,Math.trunc((width-0x0d)/2));
    writeByte(state.bytes,0x5f,Math.trunc((height-8)/2));
    writeByte(
      state.bytes,0x60,
      (state.bytes[0x5e]??0)+(state.bytes[0x62]??0)
    );
    writeByte(
      state.bytes,0x61,
      (state.bytes[0x5f]??0)+(state.bytes[0x63]??0)
    );

    const panelLeft=Math.trunc(width/2)-0x138;
    const panelTop=Math.trunc(height/2)-0x88;
    writeSignedDword(state.bytes,0x68,panelLeft);
    writeSignedDword(state.bytes,0x6c,panelLeft+0x270);
    writeSignedDword(state.bytes,0x70,panelTop);
    writeSignedDword(state.bytes,0x74,panelTop+0x180);
    writeSignedDword(state.bytes,0x78,panelLeft);
    writeSignedDword(state.bytes,0x7c,panelLeft+0x270);

    const leftPortrait=panelLeft+0x18;
    const topPortrait=panelTop+0x18;
    const rightPortrait=panelLeft+0x270-0x58;
    const bottomPortrait=panelTop+0x180-0x68;
    writeSignedDword(state.bytes,0x14,leftPortrait);
    writeSignedDword(state.bytes,0x18,topPortrait);
    writeSignedDword(state.bytes,0x40,rightPortrait);
    writeSignedDword(state.bytes,0x44,bottomPortrait);
    writeSignedDword(state.bytes,0x1c,leftPortrait+0x60);
    writeSignedDword(state.bytes,0x20,topPortrait+8);
    writeSignedDword(state.bytes,0x48,rightPortrait-0x160);
    writeSignedDword(state.bytes,0x4c,bottomPortrait+8);

    const leftBody=panelLeft-0x90+(
      ((panelLeft+0x270-panelLeft)>>>0)>>>1
    );
    writeSignedDword(state.bytes,0x24,leftBody);
    writeSignedDword(state.bytes,0x50,leftBody+0xc0);
    writeSignedDword(state.bytes,0x28,0x60);
    writeSignedDword(state.bytes,0x54,0x60);
    writeSignedDword(
      state.bytes,0x80,
      panelTop-0x30+(((panelTop+0x180-panelTop)>>>0)>>>1)
    );
    writeSignedDword(
      state.bytes,0x2c,host.actorMask8(actorA)?1:0
    );
    writeSignedDword(
      state.bytes,0x58,host.actorMask8(actorB)?1:0
    );
    writeSignedDword(state.bytes,0x84,0);
    return 1;
  }
);

/**
 * Original 0x443653 centered duel panel.
 *
 * The rectangle is centered inside the four native span fields, expanded to
 * 0xF0x0x60, painted through three 0x60-pixel border passes, and finished by
 * the native 0x30x0x60 panel-blit helper.
 */
export const nativeDrawDuelPanel443653=defineNativeFunction(
  {
    address:'0x00443653',name:'FUN_00443653',
    evidence:
      'docs/native-main/pseudocode/00443653.c; panel blits and border ' +
      'rasterization remain host drawing adapters'
  },
  (state:NativeDuelPanelState,host:NativeDuelPanelHost):void=>{
    const left=(
      state.left-0x78+(((state.right-state.left)>>>0)>>>1)
    )|0;
    const right=(left+0xf0)|0;
    const top=(
      state.top-0x30+(((state.bottom-state.top)>>>0)>>>1)
    )|0;
    const bottom=(top+0x60)|0;
    host.call('41e5db');
    host.call(
      '41ecf8',left,top,right,bottom,0x60,3,0x1f,'48e0f4',0
    );
    host.call(
      '41ecf8',left,top,right,bottom,0x60,2,0x18,'48e0f4',0
    );
    host.call(
      '41ecf8',left,top,right,bottom,0x60,1,0x15,'48e0f4',0
    );
    host.call('47d239',4,0x12,0);
    host.call('41e9b4',left,0x30,0x60,'48e0f4',0,1,0);
    host.call('41e5f6');
  }
);

function requireByte(state:NativeDuelTeardownState,offset:number):number{
  const value=state.bytes[offset];
  if(value===undefined){
    throw new RangeError(`Missing native duel byte +0x${offset.toString(16)}`);
  }
  return value;
}

function requireDword(state:NativeDuelTeardownState,index:number):unknown{
  if(index<0||index>=state.dwords.length){
    throw new RangeError(`Missing native duel dword +0x${(index*4).toString(16)}`);
  }
  return state.dwords[index];
}

/**
 * Original 0x448FF5 duel backdrop presentation.
 *
 * The native source surface is copied into the active render target, both
 * duel layers are redrawn, the 0x443653 panel is overlaid, and the same layer
 * refresh is repeated after a second 0x14-tick interval.
 */
export const nativePresentDuelBackdrop448ff5=defineNativeFunction(
  {
    address:'0x00448FF5',name:'FUN_00448ff5',
    evidence:
      'docs/native-main/pseudocode/00448ff5.c; ' +
      'indexed surfaces, layer drawing, message pumping and timing are host adapters'
  },
  (state:NativeDuelBackdropState,host:NativeDuelBackdropHost):void=>{
    host.call('403340','4b1b18',0x14);
    host.call('42c4e0');
    host.call('41e5db');
    host.call('47d1f1',4,0x1f,0);
    nativeBlitSurface(
      state.blit,state.left,state.top,0x270,0x180,state.source,host
    );
    host.composeLayer(state.secondLayer,1);
    host.composeLayer(state.firstLayer,0);
    host.call('41e5f6');
    nativeDrawDuelPanel443653(state,host);
    host.call('403340','4b1b18',0x14);
    host.call('42c4e0');
    host.call('41e5db');
    host.composeLayer(state.secondLayer,1);
    host.composeLayer(state.firstLayer,0);
    host.call('41e5f6');
    host.call('403340','4b1b18',10);
    host.call('42c4e0');
  }
);

/**
 * Original 0x4498E0 duel presentation teardown.
 *
 * Native record dwords +0x08/+0x2C and +0x34/+0x58 hold the two class-refresh
 * arguments. The function clears dword zero, waits 30 frames, redraws the
 * battlefield, restores music from byte +0x64, then performs the conditional
 * damage display and unit experience / roster refresh.
 */
export const nativeTeardownDuelPresentation4498e0=defineNativeFunction(
  {
    address:'0x004498E0',name:'FUN_004498e0',
    evidence:
      'docs/native-main/pseudocode/004498e0.c; ' +
      'class drawing, frame pacing, music, battlefield redraw, damage display ' +
      'and roster refresh remain explicit host calls'
  },
  (
    state:NativeDuelTeardownState,host:NativeDuelTeardownHost
  ):void=>{
    host.call('43fd34',requireDword(state,2),requireDword(state,0x0b));
    host.call('43fd34',requireDword(state,0x0d),requireDword(state,0x16));
    state.dwords[0]=0;
    host.call('42c646',0x1e);
    host.call('453b13',state.view);
    host.call('4745fe',state.music,requireByte(state,0x64));

    const actor=requireDword(state,0x0d) as NativeRecord;
    if(!nativeActorClassByte5Empty(actor))return;
    host.call(
      '450984',requireByte(state,0x3d),requireByte(state,0x11),
      0,0,requireDword(state,0x21),0,0,1
    );
    const experience=Number(host.call('406650',requireDword(state,0x0c)));
    host.call(
      '408950',requireDword(state,0x0c),
      (experience+Number(requireDword(state,0x21)))>>>0,1
    );
  }
);
