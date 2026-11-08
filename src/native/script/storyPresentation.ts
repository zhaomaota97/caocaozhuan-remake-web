import {defineNativeFunction} from '../registry';
import type {NativeMemory} from '../memory';
import type {NativeRecord} from '../functions/recordFields';
import {nativeCopyNullTerminated} from '../functions/recordLeaves';
import {
  nativeBlitSurface,nativeReadSurface,
  type NativeSurfaceBlitHost,type NativeSurfaceBlitState,
  type NativeSurfaceReadHost,type NativeSurfaceReadState
} from '../functions/surfaceBlit';
import {
  nativeBeginPresentationFrame,nativeEndPresentationFrame,
  type NativeFrameNestingState
} from '../functions/frameResource';
import {nativePortraitIndex} from '../functions/portraits';
import {nativeBlendIndexedPixels} from '../functions/palette';
import {nativeMessageTail} from '../functions/nativeMessages';

export const NATIVE_STORY_ACTOR_BASE=0x004b2b98;
export const NATIVE_STORY_ACTOR_COUNT=8;
export const NATIVE_STORY_ACTOR_SIZE=0x0c;

/** Dwords at 0x48C930: decoded 64x80 FACE surfaces for the eight slots. */
export const NATIVE_STORY_PORTRAIT_RESOURCE_OFFSETS=Uint32Array.of(
  0xc800,0xdc00,0xf000,0x10400,
  0x11800,0x12c00,0x14000,0x15400
);

/** Dwords at 0x48C950: captured scene surfaces beneath the eight portraits. */
export const NATIVE_STORY_CAPTURE_RESOURCE_OFFSETS=Uint32Array.of(
  0x16800,0x17c00,0x19000,0x1a400,
  0x1b800,0x1cc00,0x1e000,0x1f400
);

function readDword(record:NativeRecord,offset:number):number{
  return (
    record.bytes[offset]|(record.bytes[offset+1]<<8)
    |(record.bytes[offset+2]<<16)|(record.bytes[offset+3]<<24)
  )>>>0;
}

function writeDword(record:NativeRecord,offset:number,value:number):void{
  for(let index=0;index<4;index++)record.bytes[offset+index]=value>>>(index*8);
}

export function nativeStoryActorRecords(memory:NativeMemory):NativeRecord[]{
  const base=NATIVE_STORY_ACTOR_BASE-memory.base;
  return Array.from({length:NATIVE_STORY_ACTOR_COUNT},(_,index)=>({
    bytes:memory.bytes.subarray(
      base+index*NATIVE_STORY_ACTOR_SIZE,
      base+(index+1)*NATIVE_STORY_ACTOR_SIZE
    )
  }));
}

export function initializeNativeStoryActorTable(memory:NativeMemory):void{
  for(const record of nativeStoryActorRecords(memory))writeDword(record,0,0xffff);
}

/** Original 0x432AA1: find a story actor by native unit id. */
export const nativeFindStoryActorSlot=defineNativeFunction(
  {
    address:'0x00432AA1',
    name:'FUN_00432aa1',
    evidence:'docs/native-main/pseudocode/00432aa1.c'
  },
  (records:NativeRecord[],unitId:number):number=>{
    for(let index=0;index<NATIVE_STORY_ACTOR_COUNT;index++){
      if(readDword(records[index],0)===(unitId>>>0))return index;
    }
    return 0xff;
  }
);

export interface NativeStoryActorCreateHost {
  palette:ArrayLike<number>;
  presentStoryPortrait(
    slot:number,readBack:number,animate:number
  ):void|Promise<void>;
}

/** Original 0x4331BE: allocate, write and present a story actor record. */
export const nativeCreateStoryActor=defineNativeFunction(
  {
    address:'0x004331BE',
    name:'FUN_004331be',
    evidence:'docs/native-main/pseudocode/004331be.c'
  },
  async(
    records:NativeRecord[],unitId:number,x:number,y:number,
    host?:NativeStoryActorCreateHost
  ):Promise<number>=>{
    const slot=nativeFindStoryActorSlot(records,0xffff);
    if(slot===0xff)return slot;
    const record=records[slot];
    writeDword(record,0,unitId&0xffff);
    writeDword(record,4,x&0xffff);
    writeDword(record,8,(y&0xffff)+0x28);
    if(host){
      const staticPortrait=
        (host.palette[0x3a*3]??0)===0
        &&(host.palette[0x3a*3+1]??0)===0
        &&(host.palette[0x3a*3+2]??0)===0;
      await host.presentStoryPortrait(slot,1,staticPortrait?0:1);
    }
    return slot;
  }
);

export interface NativeStoryActorStep {slot:number;x:number;y:number;}

export interface NativeStoryActorMoveHost {
  presentStep(step:NativeStoryActorStep):void|Promise<void>;
}

/** Original 0x432AF4: derive the native per-tick story actor movement. */
export const nativeMoveStoryActor=defineNativeFunction(
  {
    address:'0x00432AF4',
    name:'FUN_00432af4',
    evidence:'docs/native-main/pseudocode/00432af4.c'
  },
  async(
    records:NativeRecord[],unitId:number,targetX:number,targetY:number,
    host?:NativeStoryActorMoveHost
  ):Promise<NativeStoryActorStep[]>=>{
    const slot=nativeFindStoryActorSlot(records,unitId);
    if(slot===0xff)return [];
    const record=records[slot];
    let x=readDword(record,4)|0;
    let y=readDword(record,8)|0;
    const destinationY=(targetY|0)+0x28;
    const absX=Math.abs(Math.trunc((destinationX(targetX)-x)/4));
    const absY=Math.abs(Math.trunc((destinationY-y)/4));
    const divisor=Math.min(absX,absY);
    let stepX=divisor===0?0:Math.trunc((destinationX(targetX)-x)/divisor);
    let stepY=divisor===0?0:Math.trunc((destinationY-y)/divisor);
    if(stepX===0)stepX=x<=destinationX(targetX)?1:-1;
    if(stepY===0)stepY=y<=destinationY?1:-1;
    const steps:NativeStoryActorStep[]=[];
    for(let guard=0;guard<0x10000;guard++){
      if(Math.abs(destinationX(targetX)-x)<Math.abs(stepX)){
        stepX=destinationX(targetX)-x;
      }
      if(Math.abs(destinationY-y)<Math.abs(stepY))stepY=destinationY-y;
      x=(x+stepX)|0;
      y=(y+stepY)|0;
      writeDword(record,4,x);
      writeDword(record,8,y);
      const step={slot,x,y};
      steps.push(step);
      await host?.presentStep(step);
      if(x===destinationX(targetX)&&y===destinationY)return steps;
    }
    throw new RangeError('Native story actor movement did not converge');
  }
);

function destinationX(targetX:number):number{return targetX|0;}

export interface NativeStoryPortraitHost {
  loadResource(resourceOffset:number):Uint8Array;
  blitSurface(slot:number):{
    state:NativeSurfaceBlitState;
    host:NativeSurfaceBlitHost;
  };
  readSurface(slot:number):{
    state:NativeSurfaceReadState;
    host:NativeSurfaceReadHost;
  };
}

/**
 * Original 0x432E21 story-portrait blit. Resource offset table 0x48C950 is
 * indexed by the slot byte, then the loaded 64x80 portrait is written through
 * 0x47E09B into the slot's native surface.
 */
export const nativeBlitStoryPortraitSlot=defineNativeFunction(
  {
    address:'0x00432E21',
    name:'FUN_00432e21',
    evidence:'docs/native-main/pseudocode/00432e21.c'
  },
  (
    records:readonly NativeRecord[],index:number,
    resourceOffsets:ArrayLike<number>,
    host:NativeStoryPortraitHost
  ):void=>{
    const slot=index&255;
    const record=records[slot];
    if(!record)throw new RangeError('Native story-portrait record is missing');
    if(slot>=resourceOffsets.length){
      throw new RangeError('Native story-portrait resource offset is missing');
    }
    const resourceOffset=resourceOffsets[slot]>>>0;
    const source=host.loadResource(resourceOffset);
    const surface=host.blitSurface(slot);
    nativeBlitSurface(
      surface.state,readDword(record,4),readDword(record,8),
      0x40,0x50,source,surface.host
    );
  }
);

export interface NativeDismissStoryPortraitHost
  extends NativeStoryPortraitHost {
  portraitResourceOffsets:ArrayLike<number>;
  frameResourceOffsets:ArrayLike<number>;
  frame:NativeFrameNestingState;
  palette:ArrayLike<number>;
  lookup:ArrayLike<number>;
  beginPresentation():void;
  endPresentation():void;
  waitTicks(ticks:number):void|Promise<void>;
}

/**
 * Original 0x433070 story-portrait dismissal.
 *
 * The selected unit id is resolved to one of the eight 0x0C-byte story actor
 * records. Sixteen frames blend the 0x48C930 frame resource over the 0x48C950
 * portrait into the fixed 0x20800 work buffer, blit the result at record
 * +0x04/+0x08, end the presentation stage and wait one native tick. The final
 * portrait is then blitted through 0x432E21 and the record is cleared.
 */
export const nativeDismissStoryPortrait433070=defineNativeFunction(
  {
    address:'0x00433070',
    name:'FUN_00433070',
    evidence:
      'docs/native-main/pseudocode/00433070.c; Ekd5.exe:0x433070; ' +
      'resource storage, surface flush and message pumping are host sinks'
  },
  async(
    records:NativeRecord[],unitId:number,
    host:NativeDismissStoryPortraitHost
  ):Promise<void>=>{
    const slot=nativeFindStoryActorSlot(records,unitId);
    if(slot===0xff)return;
    if(
      slot>=host.portraitResourceOffsets.length
      ||slot>=host.frameResourceOffsets.length
    ){
      throw new RangeError('Native story-portrait resource offset is missing');
    }
    const record=records[slot]!;

    for(let frame=0;frame<0x10;frame++){
      nativeBeginPresentationFrame(host.frame,{
        beginLayer:()=>host.beginPresentation(),
        endLayer:()=>host.endPresentation()
      });
      const output=host.loadResource(0x20800);
      const portrait=host.loadResource(
        host.portraitResourceOffsets[slot]!>>>0
      );
      const framePixels=host.loadResource(
        host.frameResourceOffsets[slot]!>>>0
      );
      nativeBlendIndexedPixels({
        width:0x40,height:0x50,
        source:framePixels,destination:portrait,output,
        opacity:frame,invert:true,
        palette:host.palette,lookup:host.lookup
      });
      const rendered=host.loadResource(0x20800);
      const surface=host.blitSurface(slot);
      nativeBlitSurface(
        surface.state,readDword(record,4),readDword(record,8),
        0x40,0x50,rendered,surface.host
      );
      nativeEndPresentationFrame(host.frame,{
        beginLayer:()=>host.beginPresentation(),
        endLayer:()=>host.endPresentation()
      });
      await host.waitTicks(1);
    }

    nativeBeginPresentationFrame(host.frame,{
      beginLayer:()=>host.beginPresentation(),
      endLayer:()=>host.endPresentation()
    });
    nativeBlitStoryPortraitSlot(
      records,slot,host.frameResourceOffsets,host
    );
    nativeEndPresentationFrame(host.frame,{
      beginLayer:()=>host.beginPresentation(),
      endLayer:()=>host.endPresentation()
    });
    writeDword(record,0,0xffff);
    writeDword(record,4,0);
    writeDword(record,8,0);
  }
);

/**
 * Original 0x432E7D story-portrait read. The same 0x48C950 resource offset is
 * selected, and 0x47E251 copies the slot surface back into that buffer.
 */
export const nativeReadStoryPortraitSlot=defineNativeFunction(
  {
    address:'0x00432E7D',
    name:'FUN_00432e7d',
    evidence:'docs/native-main/pseudocode/00432e7d.c'
  },
  (
    records:readonly NativeRecord[],index:number,
    resourceOffsets:ArrayLike<number>,
    host:NativeStoryPortraitHost
  ):void=>{
    const slot=index&255;
    if(!records[slot]){
      throw new RangeError('Native story-portrait record is missing');
    }
    if(slot>=resourceOffsets.length){
      throw new RangeError('Native story-portrait resource offset is missing');
    }
    const destination=host.loadResource(resourceOffsets[slot]>>>0);
    const surface=host.readSurface(slot);
    nativeReadSurface(
      surface.state,0,0,0x40,0x50,destination,surface.host
    );
  }
);

export interface NativeStoryPortraitPresentationHost
  extends NativeStoryPortraitHost {
  portraitResourceOffsets:ArrayLike<number>;
  surfaceResourceOffsets:ArrayLike<number>;
  frame:NativeFrameNestingState;
  palette:ArrayLike<number>;
  lookup:ArrayLike<number>;
  beginPresentation():void;
  endPresentation():void;
  characterRecord(unitId:number):NativeRecord;
  commonRecord:NativeRecord;
  call(address:string,...args:unknown[]):number;
  waitTicks(ticks:number):void|Promise<void>;
}

function storyActorDword(record:NativeRecord,offset:number):number{
  return (
    record.bytes[offset]|(record.bytes[offset+1]<<8)
    |(record.bytes[offset+2]<<16)|(record.bytes[offset+3]<<24)
  )>>>0;
}

/**
 * Original 0x432ED9 story-portrait presentation. The optional read-back and
 * resource decode precede fifteen portrait frames, then the final static
 * portrait draw runs after the stage wrapper has closed.
 */
export const nativePresentStoryPortrait=defineNativeFunction(
  {
    address:'0x00432ED9',
    name:'FUN_00432ed9',
    evidence:
      'docs/native-main/pseudocode/00432ed9.c; ' +
      'resource storage, indexed-resource reads and surface flush are host sinks'
  },
  async(
    records:NativeRecord[],
    _parameter:number,
    slotValue:number,
    readBack:number,
    animate:number,
    host:NativeStoryPortraitPresentationHost
  ):Promise<void>=>{
    const slot=slotValue&255;
    const record=records[slot];
    if(!record)throw new RangeError(`Native story portrait slot ${slot} is missing`);
    if(
      slot>=host.portraitResourceOffsets.length
      ||slot>=host.surfaceResourceOffsets.length
    ){
      throw new RangeError('Native story portrait resource offset is missing');
    }
    const portraitOffset=host.portraitResourceOffsets[slot]>>>0;
    const surfaceOffset=host.surfaceResourceOffsets[slot]>>>0;

    if(readBack!==0){
      nativeReadStoryPortraitSlot(
        records,slot,host.surfaceResourceOffsets,host
      );
      const decoded=host.call(
        '47fa40',0x004ae4c8,portraitOffset,0,4
      );
      const portrait=nativePortraitIndex(
        host.characterRecord(storyActorDword(record,0)),
        host.commonRecord
      );
      host.call('41fc89',0x004ac538,portrait,decoded);

      if(animate!==0){
        for(let frame=0xf;frame!==0;frame--){
          nativeBeginPresentationFrame(host.frame,{
            beginLayer:()=>host.beginPresentation(),
            endLayer:()=>host.endPresentation()
          });
          const strip=host.loadResource(0x20800);
          const surface=host.loadResource(surfaceOffset);
          const portraitFrame=host.loadResource(portraitOffset);
          nativeBlendIndexedPixels({
            width:0x40,height:0x50,
            source:portraitFrame,destination:surface,output:strip,
            opacity:frame,invert:true,
            palette:host.palette,lookup:host.lookup
          });
          const output=host.loadResource(0x20800);
          const blit=host.blitSurface(slot);
          nativeBlitSurface(
            blit.state,storyActorDword(record,4),storyActorDword(record,8),
            0x40,0x50,output,blit.host
          );
          nativeEndPresentationFrame(host.frame,{
            beginLayer:()=>host.beginPresentation(),
            endLayer:()=>host.endPresentation()
          });
          await host.waitTicks(1);
        }
      }
    }

    nativeBeginPresentationFrame(host.frame,{
      beginLayer:()=>host.beginPresentation(),
      endLayer:()=>host.endPresentation()
    });
    const portrait=host.loadResource(portraitOffset);
    const blit=host.blitSurface(slot);
    nativeBlitSurface(
      blit.state,storyActorDword(record,4),storyActorDword(record,8),
      0x40,0x50,portrait,blit.host
    );
    nativeEndPresentationFrame(host.frame,{
      beginLayer:()=>host.beginPresentation(),
      endLayer:()=>host.endPresentation()
    });
  }
);

export interface NativeStoryTextWrapperHost {
  bufferOne:NativeRecord;
  bufferTwo:NativeRecord;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x40BB48. It copies into DAT_004A1128, runs the 0x47650F text
 * presenter and then the 0x42F699 message dispatcher with mode 2.
 */
export const nativeShowStoryTextBufferOne=defineNativeFunction(
  {
    address:'0x0040BB48',
    name:'FUN_0040bb48',
    evidence:'docs/native-main/pseudocode/0040bb48.c'
  },
  (text:Uint8Array,host:NativeStoryTextWrapperHost):void=>{
    nativeCopyNullTerminated(host.bufferOne.bytes,text);
    host.call('47650f',text);
    host.call('42f699',nativeMessageTail(text),2);
  }
);

/**
 * Original 0x40BB78. It uses the parallel DAT_004B0758 buffer and the
 * 0x476612 text presenter before the same message-dispatch call.
 */
export const nativeShowStoryTextBufferTwo=defineNativeFunction(
  {
    address:'0x0040BB78',
    name:'FUN_0040bb78',
    evidence:'docs/native-main/pseudocode/0040bb78.c'
  },
  (text:Uint8Array,host:NativeStoryTextWrapperHost):void=>{
    nativeCopyNullTerminated(host.bufferTwo.bytes,text);
    host.call('476612',text);
    host.call('42f699',nativeMessageTail(text),2);
  }
);

