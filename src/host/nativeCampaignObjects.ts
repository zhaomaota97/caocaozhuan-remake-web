import {
  nativeClearUiWord28,nativeUiWord04,nativeUiWord06,nativeUiWord08,
  nativeUiWord0a,nativeUiWord0c,nativeUiWord0e,nativeUiWord2c,
  nativeUiWord2e,nativeUiWord3a,type NativeRecord
} from '../native/functions/recordFields';
import {
  nativeSpawnEffect428eb0,type NativeEffectObject,
  type NativeEffectSpawnHost,type NativeEffectSpawnState
} from '../native/functions/effectSpawn';
import {nativeInitializeEffectRecord}
  from '../native/functions/effectDispatch';
import {nativeCollectRosterRecords427e77} from '../native/functions/rosterScan';
import {nativeSortEffectRecords427c37} from '../native/functions/effectRecordOps';
import {nativeBuildProjectionTable427b5c}
  from '../native/functions/mapProjection';
import {nativeDrawBattleActors427a94}
  from '../native/functions/battleActorRender';
import {NativeGameRng} from '../native/functions/rng';
import type {NativeMemory} from '../native/memory';
import {nativeEffectFallbackRecords}
  from './nativeEffectFallbackObjects';
import {NATIVE_CHARACTER_BASE,NATIVE_CHARACTER_SIZE}
  from '../native/state/s00';
import type {NativeSurfaceBlitState}
  from '../native/functions/surfaceBlit';
import type {NativeGraphicsSurfaceState}
  from '../native/functions/windowSurfaceState';
import type {NativeSurfaceDrawState}
  from '../native/functions/windowDrawingState';

const EFFECT_OBJECT_BASE=0x0049cf68;
const EFFECT_OBJECT_SIZE=0x40;
const EFFECT_RESOURCE_SIZE=0x3c000;
const EFFECT_CACHE_COUNT=0x0f;
const MAP_STRIDE=100;

export interface NativeCampaignObjectInput {
  effectTable:NativeRecord[];
  memory:NativeMemory;
  pmap:Uint8Array;
  pmapObject:Uint8Array;
  palette:Uint8Array;
  rng:NativeGameRng;
  presentPaletteFade41e405:()=>Promise<void>;
  originX?:number;
  originY?:number;
  /** 0x426824/0x42A054 object-table reconstruction for a new map load. */
  resetObjects?:boolean;
  /** DAT_0049CEE4 before 0x428C1E runs for this object rebuild. */
  previousEffectIndex?:number;
  /** Resident 0x426EFE/0x426C6A cache state shared by scene refreshes. */
  runtime?:NativeCampaignObjectRuntime;
}

export interface NativeCampaignObjectRuntime {
  cacheTypes:Uint8Array;
  cacheTimers:Uint8Array;
  cacheWorkspaces:Uint8Array[];
  resources:Map<number,Uint8Array>;
}

export interface NativeCampaignObjectResult {
  canvas:HTMLCanvasElement;
  requested:number;
  count:number;
  drawnPixels:number;
  sourceReads:number;
  sourceBytes:number;
  boundResources:number;
  missingSources:number;
  runtime:NativeCampaignObjectRuntime;
  /** DAT_0049CEE4 after the 0x428C1E initialization calls. */
  previousEffectIndex:number;
  spawnResults:Array<{identity:number;index:number;facing:number}>;
  records:Array<{
    index:number;identity:number;x:number;y:number;depth:number;
    facing:number;type:number;screenX:number;screenY:number;
  }>;
}

export async function composeNativeCampaignObjects(
  input:NativeCampaignObjectInput
):Promise<NativeCampaignObjectResult>{
  // resetObjects is the 0x426824/0x42A054 rebuild boundary. Ordinary scene
  // refreshes are draw-only: 0x427A94 reads 0x49CF68 and must not clear or
  // re-spawn an already-live object table.
  // Snapshot the memory-backed records into a scratch table so an in-flight
  // EEX command cannot observe a temporarily cleared table and have its write
  // overwritten by this pass.
  const objectOffset=EFFECT_OBJECT_BASE-input.memory.base;
  const objects:NativeEffectObject[]=Array.from(
    {length:0x81},(_,index)=>{
      const bytes=index<0x80
        ?new Uint8Array(input.memory.bytes.subarray(
          objectOffset+index*EFFECT_OBJECT_SIZE,
          objectOffset+(index+1)*EFFECT_OBJECT_SIZE
        ))
        :new Uint8Array(EFFECT_OBJECT_SIZE);
      return {bytes};
    }
  );
  nativeInitializeEffectRecord(objects[0x80]!);
  const effectTable=objects.slice(0,0x80).map(object=>({
    bytes:object.bytes
  }));
  const activeDescriptors:Array<{
    identity:number;first:number;second:number;third:number;fourth:number;
    fifth:number;sixth:number;seventh:number;eighth:number;
  }>=[];
  if(input.resetObjects){
    for(const record of effectTable){
      const active=(record.bytes[0x28]??0)|((record.bytes[0x29]??0)<<8);
      if((active&0x8000)===0)continue;
      activeDescriptors.push({
        identity:nativeUiWord3a(record)&0xffff,
        first:nativeUiWord04(record),second:nativeUiWord06(record),
        third:nativeUiWord08(record),fourth:nativeUiWord0a(record),
        fifth:nativeUiWord0c(record),sixth:nativeUiWord0e(record),
        seventh:nativeUiWord2e(record),eighth:nativeUiWord2c(record)
      });
    }
    for(const record of effectTable)nativeClearUiWord28(record);
  }

  const runtime=input.runtime??createNativeCampaignObjectRuntime();
  const {cacheWorkspaces,resources}=runtime;
  const spawnResults:Array<{identity:number;index:number;facing:number}>=[];
  const state:NativeEffectSpawnState={
    effectTable,objectSlots:objects,
    cacheTypes:runtime.cacheTypes,
    cacheTimers:runtime.cacheTimers,
    currentRosterIndex:0,rosterIndex:{value:0xffff},
    effectSelection:{
      effectIndex:(input.previousEffectIndex??0)&0xffff
    },rng:input.rng,
    fallbackObjects:nativeEffectFallbackRecords(input.memory)
  };
  const pmapView=new DataView(
    input.pmap.buffer,input.pmap.byteOffset,input.pmap.byteLength
  );
  const host:NativeEffectSpawnHost={
    identityObject:(identity:number)=>{
      const unit=identity&0x0fff;
      if(unit>=0x200)return undefined;
      const address=NATIVE_CHARACTER_BASE+unit*NATIVE_CHARACTER_SIZE;
      const offset=address-input.memory.base;
      return {bytes:input.memory.bytes.subarray(
        offset,offset+NATIVE_CHARACTER_SIZE
      )};
    },
    defaultObject:()=>objects[0x80]!,
    effectWorkspace:(cacheSlot:number)=>cacheWorkspaces[cacheSlot&0xff]!,
    attachEffectResource:(object,resource)=>{
      object.resource=resource;
    },
    loadPmapObjectContainer:()=>input.pmapObject,
    closeHandle:()=>true,
    setEffectMarker:()=>{},
    recordAddress:(record)=>{
      const index=objects.findIndex(object=>object.bytes===record.bytes);
      if(index<0)throw new RangeError('Native campaign object record is missing');
      return EFFECT_OBJECT_BASE+index*EFFECT_OBJECT_SIZE;
    },
    terrainTable:new Uint8Array(0x100),
    occupancyWord:(x,y,layer)=>{
      const width=pmapView.getUint16(2,true),height=pmapView.getUint16(4,true);
      if(x<0||x>=width||y<0||y>=height||layer>=pmapView.getUint16(6,true)){
        return 0xf000;
      }
      return pmapView.getUint16(0x10+((layer*width*height+y*width+x)*2),true);
    },
    dimension:(kind)=>{
      if(kind===2)return pmapView.getUint16(2,true);
      if(kind===4)return pmapView.getUint16(4,true);
      if(kind===6)return pmapView.getUint16(6,true);
      return 100;
    },
    showMessage:()=>{},
    presentPaletteFade41e405:input.presentPaletteFade41e405
  };

  if(input.resetObjects){
    for(const descriptor of activeDescriptors){
      const index=await nativeSpawnEffect428eb0(
        descriptor.identity,descriptor.first,descriptor.second,
        descriptor.third,descriptor.fourth,descriptor.fifth,
        descriptor.sixth,descriptor.seventh,descriptor.eighth,
        state,host
      );
      spawnResults.push({
        identity:descriptor.identity,index,facing:descriptor.seventh
      });
      if(index>=0x80)continue;
      const object=objects[index];
      if(!object)continue;
      const base=new DataView(
        object.bytes.buffer,object.bytes.byteOffset,object.bytes.byteLength
      ).getUint32(0x10,true)>>>0;
      if(object.resource instanceof Uint8Array)resources.set(base,object.resource);
    }
  }
  const selected={count:0,records:[] as number[]};
  nativeCollectRosterRecords427e77(selected,{
    record:(pointer)=>{
      const index=Math.trunc((pointer-EFFECT_OBJECT_BASE)/EFFECT_OBJECT_SIZE);
      const object=objects[index];
      if(!object)throw new RangeError('Native campaign object pointer is invalid');
      return object as NativeRecord;
    }
  });
  const ordered=selected.records.map(pointer=>objects[
    Math.trunc((pointer-EFFECT_OBJECT_BASE)/EFFECT_OBJECT_SIZE)
  ]! as NativeRecord);
  const projection=new Int16Array(MAP_STRIDE*MAP_STRIDE);
  nativeBuildProjectionTable427b5c(projection);
  nativeSortEffectRecords427c37({records:ordered,projection});
  selected.records=ordered.map(record=>{
    const index=objects.indexOf(record as NativeEffectObject);
    if(index<0)throw new RangeError('Native campaign object ordering escaped object table');
    return EFFECT_OBJECT_BASE+index*EFFECT_OBJECT_SIZE;
  });

  const pixels=new Uint8Array(640*440);
  const graphics:NativeGraphicsSurfaceState={
    count:1,current:1,handles:['campaign'],width:[640],height:[440],
    flip:[-1],bases:[0],baseAddress:0
  };
  const drawing:NativeSurfaceDrawState={
    currentSurface:0,deferred:false,surfaceWidth:[640],surfaceHeight:[440],
    dirty:{x:[0],y:[0],width:[0],height:[0]},
    drawModes:[7],drawMasks:[0],drawValues:[0],
    drawParametersA:[0],drawParametersB:[0]
  };
  const blit:NativeSurfaceBlitState={
    currentSurface:0,originX:[0],originY:[0],
    clipRects:[{x:0,y:0,right:639,bottom:439}],
    drawModes:[7],drawValues:[4],strides:[640]
  };
  let sourceReads=0;
  let sourceBytes=0;
  let missingSources=0;
  nativeDrawBattleActors427a94(
    selected,{graphics,drawing,blit},projection,
    {originX:input.originX??0,originY:input.originY??0},{
      allocate:()=>0,
      dimension:(kind)=>kind===8?pmapView.getUint16(8,true):host.dimension(kind),
      mapWord:(pointer)=>handleMapWord(input.pmap,pointer),
      lockSurface:()=>1,
      record:(pointer)=>{
        const index=Math.trunc((pointer-EFFECT_OBJECT_BASE)/EFFECT_OBJECT_SIZE);
        const object=objects[index];
        if(!object)throw new RangeError('Native campaign draw pointer is invalid');
        return object as NativeRecord;
      },
      source:(offset)=>{
        sourceReads++;
        const base=Math.floor(offset/EFFECT_RESOURCE_SIZE)*EFFECT_RESOURCE_SIZE;
        const resource=resources.get(base);
        if(!resource){
          missingSources++;
          return new Uint8Array(0x30*0x40);
        }
        const source=resource.subarray(offset-base);
        for(const value of source.subarray(0,0x30*0x40))if(value!==0)sourceBytes++;
        return source;
      },
      surfaceBytes:()=>pixels,
      surfaceOffset:(_surface,x,y)=>y*640+x,
      flush:()=>{}
    }
  );

  // 0x427C37 writes the projected sort depth to +0x26. During each
  // 0x427A94/0x4272C5/0x42A2C4 draw, 0x42B040 first copies the previous
  // screen origin (+0x1E/+0x20) to (+0x22/+0x24), then 0x42AE60 writes the new
  // origin. The host uses a snapshot, so all six presentation fields must be
  // published back to the live record without replacing it.
  for(const record of ordered){
    const index=objects.indexOf(record as NativeEffectObject);
    if(index<0||index>=0x80)continue;
    const liveOffset=objectOffset+index*EFFECT_OBJECT_SIZE;
    input.memory.bytes[liveOffset+0x10]=record.bytes[0x10]!;
    input.memory.bytes[liveOffset+0x11]=record.bytes[0x11]!;
    input.memory.bytes[liveOffset+0x12]=record.bytes[0x12]!;
    input.memory.bytes[liveOffset+0x13]=record.bytes[0x13]!;
    input.memory.bytes[liveOffset+0x1e]=record.bytes[0x1e]!;
    input.memory.bytes[liveOffset+0x1f]=record.bytes[0x1f]!;
    input.memory.bytes[liveOffset+0x20]=record.bytes[0x20]!;
    input.memory.bytes[liveOffset+0x21]=record.bytes[0x21]!;
    input.memory.bytes[liveOffset+0x22]=record.bytes[0x22]!;
    input.memory.bytes[liveOffset+0x23]=record.bytes[0x23]!;
    input.memory.bytes[liveOffset+0x24]=record.bytes[0x24]!;
    input.memory.bytes[liveOffset+0x25]=record.bytes[0x25]!;
    input.memory.bytes[liveOffset+0x26]=record.bytes[0x26]!;
    input.memory.bytes[liveOffset+0x27]=record.bytes[0x27]!;
  }

  let drawnPixels=0;
  for(const pixel of pixels)if(pixel!==0)drawnPixels++;

  const canvas=document.createElement('canvas');
  canvas.width=640;
  canvas.height=440;
  const context=canvas.getContext('2d');
  if(!context)throw new Error('Canvas 2D is unavailable');
  const image=context.createImageData(640,440);
  for(let pixel=0;pixel<pixels.length;pixel++){
    const index=pixels[pixel]??0;
    const output=pixel*4;
    image.data[output]=(input.palette[index*3+1]??0)&0xf0;
    image.data[output+1]=(input.palette[index*3+2]??0)&0xf0;
    image.data[output+2]=(input.palette[index*3]??0)&0xf0;
    image.data[output+3]=index===0?0:255;
  }
  context.putImageData(image,0,0);
  const records=ordered.map(record=>{
    const index=objects.indexOf(record as NativeEffectObject);
    const identity=nativeUiWord3a(record)&0xffff;
    const unit=identity&0x0fff;
    const characterAddress=NATIVE_CHARACTER_BASE+unit*NATIVE_CHARACTER_SIZE;
    return {
      index:Math.max(0,index),identity,
      x:nativeUiWord04(record),y:nativeUiWord06(record),
      depth:nativeUiWord08(record),facing:nativeUiWord2e(record),
      type:input.memory.readU8(characterAddress+2),
      screenX:thisWord(record.bytes,0x1e),screenY:thisWord(record.bytes,0x20)
    };
  });
  return {
    // 0x427E77 scans the live object roster. `activeDescriptors` only covers
    // records spawned during this pass, so it cannot represent existing scene
    // objects after a runtime opcode-48 addition.
    canvas,requested:records.length,count:records.length,drawnPixels,
    sourceReads,sourceBytes,boundResources:resources.size,missingSources,
    runtime,
    previousEffectIndex:state.effectSelection.effectIndex&0xffff,
    spawnResults,records
  };
}

export function createNativeCampaignObjectRuntime():NativeCampaignObjectRuntime{
  return{
    cacheTypes:new Uint8Array(EFFECT_CACHE_COUNT).fill(0xff),
    cacheTimers:new Uint8Array(EFFECT_CACHE_COUNT).fill(0xff),
    cacheWorkspaces:Array.from(
      {length:EFFECT_CACHE_COUNT},()=>new Uint8Array(EFFECT_RESOURCE_SIZE)
    ),
    resources:new Map<number,Uint8Array>()
  };
}

function thisWord(bytes:Uint8Array,offset:number):number{
  return (bytes[offset]??0)|((bytes[offset+1]??0)<<8);
}

function setWord(bytes:Uint8Array,offset:number,value:number):void{
  bytes[offset]=value&0xff;bytes[offset+1]=value>>>8;
}

function handleMapWord(pmap:Uint8Array,pointer:number):number{
  const offset=Math.max(0,Math.min(pmap.length-2,pointer));
  return new DataView(pmap.buffer,pmap.byteOffset,pmap.byteLength)
    .getUint16(offset,true);
}
