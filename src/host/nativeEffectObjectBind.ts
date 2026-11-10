import type {NativeMemory} from '../native/memory';
import {NATIVE_CHARACTER_BASE,NATIVE_CHARACTER_SIZE}
  from '../native/state/s00';
import {
  nativeClearUiWord28,nativeUiWord04,nativeUiWord06,nativeUiWord08,
  nativeUiWord0a,nativeUiWord0c,nativeUiWord0e,nativeUiWord2c,
  nativeUiWord2e,nativeUiWord3a,type NativeRecord
} from '../native/functions/recordFields';
import {
  nativeEexSpawnEffect42909d,nativeSpawnEffect428eb0,type NativeEffectObject,
  type NativeEffectSpawnHost,type NativeEffectSpawnState
} from '../native/functions/effectSpawn';
import {
  NATIVE_EFFECT_RESOURCE_DEFINITIONS,nativeResolveEffectIndex
} from '../native/functions/effectDispatch';
import {
  nativeExecuteEffectTarget429159,type NativeEffectTargetState
} from '../native/functions/effectTargeting';
import {
  nativeAdvanceEffectSequence42a361,
  nativeReleaseEffectMapRecord429d44,
  type NativeEffectSequenceHost
} from '../native/functions/effectSelection';
import {nativeUiWord3c} from '../native/functions/recordFields';
import {NativeGameRng} from '../native/functions/rng';
import {nativeEffectFallbackRecords}
  from './nativeEffectFallbackObjects';

const EFFECT_OBJECT_BASE=0x0049cf68;
const EFFECT_OBJECT_SIZE=0x40;
const EFFECT_RESOURCE_SIZE=0x3c000;
const EFFECT_CACHE_COUNT=0x0f;

export interface NativeEffectObjectRuntimeInput {
  effectTable:NativeRecord[];
  memory:NativeMemory;
  pmapObject:Uint8Array;
  width:number;
  height:number;
  rng:NativeGameRng;
  layerCount?:number;
  presentPaletteFade41e405?:()=>Promise<void>;
  /** PMAP resource dimensions consumed by registered 0x4270D3. */
  pmapWidth?:number;
  pmapHeight?:number;
  pmapLayerCount?:number;
  occupancyWord?:(x:number,y:number,layer:number)=>number;
  /** Resident 0x426EFE cache shared by successive 0x428EB0 spawns. */
  cache?:NativeEffectObjectCache;
}

export interface NativeEffectObjectCache {
  cacheTypes:Uint8Array;
  cacheTimers:Uint8Array;
  cacheWorkspaces:Uint8Array[];
}

export interface NativeEffectObjectBindInput
  extends NativeEffectObjectRuntimeInput {
  includeRecord?:(record:NativeRecord,index:number)=>boolean;
}

export interface NativeEffectObjectSpawnInput
  extends NativeEffectObjectRuntimeInput {
  identity:number;
  x:number;
  y:number;
  fourth:number;
  facing:number;
  subtype:number;
}

export interface NativeEffectObjectSpawnResult {
  index:number;
  identity:number;
  allocated:boolean;
  sourcePointer:number;
  resource?:Uint8Array;
}

export interface NativeEffectTargetInput
  extends NativeEffectObjectRuntimeInput {
  identity:number;
  x:number;
  y:number;
  trailing:number;
  directionFlags:{value:number};
}

export interface NativeEffectTargetResult {
  status:0|0xffff;
  recordIndex:number;
  path?:Uint8Array;
  distances?:Uint16Array;
}

export interface NativeEffectSequenceInput
  extends NativeEffectObjectRuntimeInput {
  pathArena:Uint8Array;
  directionFlags:{value:number};
  includeRecord?:(record:NativeRecord,index:number)=>boolean;
}

export interface NativeEffectSequenceResult {
  index:number;
  status:number;
  released:boolean;
  pathBit:number;
}

export interface NativeEffectObjectBindResult {
  requested:number;
  spawnResults:Array<{identity:number;index:number;facing:number}>;
  resources:Map<number,Uint8Array>;
  /** Current records cleared before native spawn, including failed spawns. */
  clearIndexes:number[];
  /** Successful scratch-to-live commits; failed identities are omitted. */
  writebacks:Array<{
    sourceIndex:number;index:number;bytes:Uint8Array;
  }>;
  records:Array<{
    index:number;identity:number;x:number;y:number;depth:number;
    facing:number;sourcePointer:number;
  }>;
}

export async function bindNativeEffectObjectSources(
  input:NativeEffectObjectBindInput
):Promise<NativeEffectObjectBindResult>{
  // Binding is a host render-resource step. The registered spawn helpers need
  // a scratch active-table view, but the live 0x49CF68 gameplay records must
  // remain intact even if a source identity is unsupported.
  const effectTable=input.effectTable.map(record=>({
    bytes:new Uint8Array(record.bytes)
  }));
  const runtime=createNativeEffectObjectRuntime({...input,effectTable});
  const {objects,state,host,resources}=runtime;
  const activeDescriptors:Array<{
    tableIndex:number;identity:number;first:number;second:number;third:number;fourth:number;
    fifth:number;sixth:number;seventh:number;eighth:number;
  }>= [];
  for(let tableIndex=0;tableIndex<effectTable.length;tableIndex++){
    const record=effectTable[tableIndex]!;
    const active=(record.bytes[0x28]??0)|((record.bytes[0x29]??0)<<8);
    if((active&0x8000)===0)continue;
    if(input.includeRecord&&!input.includeRecord(record,tableIndex))continue;
    activeDescriptors.push({
      tableIndex,
      identity:nativeUiWord3a(record)&0xffff,
      first:nativeUiWord04(record),second:nativeUiWord06(record),
      third:nativeUiWord08(record),fourth:nativeUiWord0a(record),
      fifth:nativeUiWord0c(record),sixth:nativeUiWord0e(record),
      seventh:nativeUiWord2e(record),eighth:nativeUiWord2c(record)
    });
  }
  for(const descriptor of activeDescriptors){
    nativeClearUiWord28(effectTable[descriptor.tableIndex]!);
  }
  const spawnResults:Array<{identity:number;index:number;facing:number}>= [];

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

  return {
    requested:activeDescriptors.length,
    spawnResults,resources,
    clearIndexes:activeDescriptors.map(descriptor=>descriptor.tableIndex),
    writebacks:activeDescriptors.flatMap((descriptor,position)=>{
      const spawned=spawnResults[position]!;
      if(spawned.index<0||spawned.index>=0x80)return [];
      const record=effectTable[spawned.index];
      return record?[{
        sourceIndex:descriptor.tableIndex,index:spawned.index,
        bytes:new Uint8Array(record.bytes)
      }]:[];
    }),
    records:activeDescriptors.map((descriptor,position)=>{
      const spawned=spawnResults[position]!;
      const index=spawned.index;
      const record=effectTable[index];
      return {
        index,identity:descriptor.identity,
        x:record?nativeUiWord04(record):descriptor.first,
        y:record?nativeUiWord06(record):descriptor.second,
        depth:record?nativeUiWord08(record):descriptor.third,
        facing:descriptor.seventh,
        sourcePointer:record
          ?new DataView(
            record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
          ).getInt32(0x10,true)
          :0
      };
    })
  };
}

/** Original EEX opcode-48 effect entry through 0x42909D and 0x428EB0. */
export async function spawnNativeEffectObject(
  input:NativeEffectObjectSpawnInput
):Promise<NativeEffectObjectSpawnResult>{
  const runtime=createNativeEffectObjectRuntime(input);
  const identity=(input.identity&0xffff)|0x1000;
  const existing=nativeResolveEffectIndex(input.effectTable,identity);
  await nativeEexSpawnEffect42909d(
    identity,input.x,input.y,input.fourth,input.facing,input.subtype,
    runtime.state,runtime.host
  );
  const index=nativeResolveEffectIndex(input.effectTable,identity);
  if(index>=0x80){
    throw new RangeError(
      `Native opcode-48 effect source did not allocate identity 0x${
        identity.toString(16)
      }`
    );
  }
  if(existing<0x80){
    const record=input.effectTable[index]!;
    const sourcePointer=new DataView(
      record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
    ).getUint32(0x10,true)>>>0;
    return {
      index,identity,allocated:false,sourcePointer,
      resource:runtime.resources.get(sourcePointer)
    };
  }
  const record=input.effectTable[index]!;
  const base=new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(0x10,true)>>>0;
  const object=runtime.objects[index];
  const resource=object?.resource instanceof Uint8Array
    ?object.resource:undefined;
  if(resource)runtime.resources.set(base,resource);
  return {index,identity,allocated:true,sourcePointer:base,resource};
}

/** Original EEX opcode-50 eligible type-4 object target through 0x429159. */
export function executeNativeEffectObjectTarget(
  input:NativeEffectTargetInput
):NativeEffectTargetResult{
  const runtime=createNativeEffectObjectRuntime(input);
  const state:NativeEffectTargetState={
    ...runtime.state,directionFlags:input.directionFlags,
    globalHeading:0,reservedPathIndex:0xffff,
    mapWidth:input.pmapWidth??input.width,targetX:0,targetY:0
  };
  let path:Uint8Array|undefined;
  const host={
    ...runtime.host,
    mapCost:(x:number,y:number):number=>
      state.distances?.[
        (y&0xffff)*state.mapWidth+(x&0xffff)
      ]??0,
    allocatePath:(_offset:number):Uint8Array=>{
      path=new Uint8Array(0x400);
      return path;
    }
  };
  const status=nativeExecuteEffectTarget429159(
    input.identity,input.x,input.y,input.trailing,state,host
  );
  return {
    status,
    recordIndex:nativeResolveEffectIndex(input.effectTable,input.identity),
    path,
    distances:state.distances
  };
}

/** Advance active class-two effect records through native 0x42A361. */
export function advanceNativeEffectSequences(
  input:NativeEffectSequenceInput
):NativeEffectSequenceResult[]{
  const runtime=createNativeEffectObjectRuntime(input);
  const view={limit:input.pathArena.length,basePointer:0,mode:4};
  const host:NativeEffectSequenceHost={
    ...runtime.host,
    allocate:()=>0,
    memoryAt:(pointer:number,size:number)=>{
      const address=pointer>>>0;
      if(address>=0x0048b920&&address<0x0048b920+0x100){
        const offset=address-0x0048b920;
        return runtime.host.terrainTable.subarray(offset,offset+size);
      }
      if(address+size>input.pathArena.length){
        throw new RangeError('Native effect path arena is truncated');
      }
      return input.pathArena.subarray(address,address+size);
    }
  };
  const results:NativeEffectSequenceResult[]=[];
  for(let index=0;index<input.effectTable.length;index++){
    const record=input.effectTable[index];
    if(!record)continue;
    const active=(record.bytes[0x28]!|(record.bytes[0x29]!<<8))&0x8000;
    const state=record.bytes[0x30]!|(record.bytes[0x31]!<<8);
    if(active===0)continue;
    if(input.includeRecord&&!input.includeRecord(record,index))continue;
    // 0x429C95 has one advance branch and one immediate-release branch.
    // Only live state-2 records enter 0x42A361; every other live state is
    // passed directly to 0x429D44. Skipping that second branch leaves stale
    // active records resident in the shared 0x49CF68 render table.
    const pathBit=nativeUiWord3c(record)&0xffff;
    if(state!==2){
      nativeReleaseEffectMapRecord429d44(record,input.directionFlags);
      results.push({index,status:0,released:true,pathBit});
      continue;
    }
    const status=nativeAdvanceEffectSequence42a361(record,view,host);
    const released=(status&0xffff)===0xffff;
    if(released)nativeReleaseEffectMapRecord429d44(
      record,input.directionFlags
    );
    results.push({index,status:status&0xffff,released,pathBit});
  }
  return results;
}

export interface NativeEffectObjectRuntime {
  objects:NativeEffectObject[];
  state:NativeEffectSpawnState;
  host:NativeEffectSpawnHost;
  resources:Map<number,Uint8Array>;
}

export function createNativeEffectObjectRuntime(
  input:NativeEffectObjectRuntimeInput
):NativeEffectObjectRuntime{
  const objects:NativeEffectObject[]=input.effectTable.map(record=>({
    bytes:record.bytes
  }));
  objects.push({bytes:new Uint8Array(EFFECT_OBJECT_SIZE)});
  const cacheTypes=input.cache?.cacheTypes??new Uint8Array(
    EFFECT_CACHE_COUNT
  ).fill(0xff);
  const cacheTimers=input.cache?.cacheTimers??new Uint8Array(
    EFFECT_CACHE_COUNT
  ).fill(0xff);
  const cacheWorkspaces=input.cache?.cacheWorkspaces??Array.from(
    {length:EFFECT_CACHE_COUNT},()=>new Uint8Array(EFFECT_RESOURCE_SIZE)
  );
  const resources=new Map<number,Uint8Array>();
  const state:NativeEffectSpawnState={
    effectTable:input.effectTable,objectSlots:objects,
    cacheTypes,
    cacheTimers,
    currentRosterIndex:0,rosterIndex:{value:0xffff},
    effectSelection:{effectIndex:0},rng:input.rng,
    fallbackObjects:nativeEffectFallbackRecords(input.memory)
  };
  const host:NativeEffectSpawnHost={
    identityObject:(identity:number)=>{
      const unit=identity&0x0fff;
      if(unit>=0x200)return undefined;
      const address=NATIVE_CHARACTER_BASE+unit*NATIVE_CHARACTER_SIZE;
      const offset=address-input.memory.base;
      if(offset<0||offset+NATIVE_CHARACTER_SIZE>input.memory.bytes.length){
        return undefined;
      }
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
      if(index<0)throw new RangeError('Native effect object record is missing');
      return EFFECT_OBJECT_BASE+index*EFFECT_OBJECT_SIZE;
    },
    terrainTable:NATIVE_EFFECT_RESOURCE_DEFINITIONS,
    occupancyWord:(x,y,layer)=>{
      if(
        x<0||x>=(input.pmapWidth??input.width)
        ||y<0||y>=(input.pmapHeight??input.height)
        ||layer>=(input.pmapLayerCount??input.layerCount??4)
      ){
        return 0xf000;
      }
      return input.occupancyWord?.(x,y,layer)??0;
    },
    dimension:(kind)=>{
      if(kind===2)return input.pmapWidth??input.width;
      if(kind===4)return input.pmapHeight??input.height;
      if(kind===6)return input.pmapLayerCount??input.layerCount??4;
      return 100;
    },
    showMessage:()=>{},
    presentPaletteFade41e405:input.presentPaletteFade41e405??(async()=>{})
  };
  return {objects,state,host,resources};
}

function word(bytes:Uint8Array,offset:number):number{
  return (bytes[offset]??0)|((bytes[offset+1]??0)<<8);
}

function setWord(bytes:Uint8Array,offset:number,value:number):void{
  bytes[offset]=value&0xff;bytes[offset+1]=value>>>8;
}
