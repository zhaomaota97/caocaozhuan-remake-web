import {defineNativeFunction} from '../registry';
import {
  nativeInitializeEffectRecord428c1e,
  nativeAdjustEffectBounds4281c7,
  type NativeEffectRecordHost,
  type NativeEffectSelection
} from './effectRecordOps';
import {
  nativeResolveEffectIndex,NATIVE_EFFECT_RECORD_COUNT
} from './effectDispatch';
import {
  nativeCurrentRosterRecord,nativeIdentityRecordPointer,nativePointerWord00
} from './miscNativeFunctions';
import {
  nativeClearUiWord28,nativeUiRecordByte02,nativeUiSetWord3a
} from './recordFields';
import {nativeSetRecordDword10} from './recordLeaves';
import type {NativeRecord} from './recordFields';
import {
  nativeSelectOldestClass427040,nativeUpdateClassAges426f52
} from './rosterScan';
import {nativeSetMaskedWord28} from './recordLeaves';
import {NativeGameRng,nativeRandomBounded} from './rng';
import {
  nativeOpenE5Container,nativeReadE5Resource,
  type NativeE5Container
} from './e5Container';
import {
  nativeInitializeResourceHandle,nativeCloseResourceHandle,
  nativeMirrorIndexedRows
} from './frameResource';

export interface NativeEffectObject {
  bytes:Uint8Array;
  resource?:unknown;
}

export interface NativeEffectSpawnState {
  fallbackObjects?:readonly NativeRecord[];
  effectTable:NativeRecord[];
  objectSlots:Array<NativeEffectObject|undefined>;
  cacheTypes:Uint8Array;
  cacheTimers:Uint8Array;
  currentRosterIndex:number;
  rosterIndex:{value:number};
  effectSelection:NativeEffectSelection;
  rng:NativeGameRng;
}

export interface NativeEffectSpawnHost extends NativeEffectRecordHost {
  identityObject(identity:number):NativeEffectObject|undefined;
  defaultObject():NativeEffectObject;
  effectWorkspace(cacheSlot:number):Uint8Array;
  attachEffectResource(object:NativeEffectObject,resource:unknown):void;
  loadPmapObjectContainer(name:string):Uint8Array|undefined;
  closeHandle(handle:number):boolean;
  setEffectMarker(value:number):void;
  recordAddress(record:NativeRecord):number;
  occupancyWord(x:number,y:number,layer:number):number;
  dimension(kind:number):number;
  showMessage(message:Uint8Array):void;
  /** Browser adapter for the blocking 0x41E405 palette/message-pump chain. */
  presentPaletteFade41e405():Promise<void>;
}

function requireObject(
  state:NativeEffectSpawnState,index:number
):NativeEffectObject{
  const object=state.objectSlots[index];
  if(!object)throw new RangeError(`Native effect object slot ${index} is missing`);
  return object;
}

/** Original 0x426EFE cache-type lookup. */
export const nativeFindEffectCacheType426efe=defineNativeFunction(
  {
    address:'0x00426EFE',name:'FUN_00426efe',
    evidence:'docs/native-main/pseudocode/00426efe.c'
  },
  (state:NativeEffectSpawnState,type:number):number=>{
    const expected=type&0xffff;
    for(let index=0;index<0xf;index++){
      if((state.cacheTypes[index]??-1)===expected)return index;
    }
    return 0xf;
  }
);

/** Original 0x42702E cache-slot helper. */
export const nativeFindEffectTypeSlot42702e=defineNativeFunction(
  {
    address:'0x0042702E',name:'FUN_0042702e',
    evidence:'docs/native-main/pseudocode/0042702e.c'
  },
  (state:NativeEffectSpawnState):number=>
    nativeFindEffectCacheType426efe(state,0xff)
);

/**
 * Original 0x426FF1 effect cache-type assignment.
 */
export const nativeAssignEffectCacheType426ff1=defineNativeFunction(
  {
    address:'0x00426FF1',name:'FUN_00426ff1',
    evidence:'docs/native-main/pseudocode/00426ff1.c'
  },
  (
    state:NativeEffectSpawnState,type:number,
    _host:NativeEffectSpawnHost
  ):number=>{
    let slot=nativeFindEffectTypeSlot42702e(state);
    if(slot===0xf){
      // 0x426FF1 calls 0x427040 when 0x42702E finds no 0xFF cache class.
      // Eviction is native state, not a host allocator decision.
      slot=nativeSelectOldestClass427040({
        classes:state.cacheTypes,ages:state.cacheTimers,
        rosterIndex:state.rosterIndex
      });
    }
    if(slot<0||slot>=0xf){
      throw new RangeError('Native effect cache is full');
    }
    state.cacheTypes[slot]=type&0xff;
    return slot;
  }
);

/**
 * Original 0x426C6A PMAPOBJ.E5 resource expansion.
 */
export const nativeLoadPmapObject426c6a=defineNativeFunction(
  {
    address:'0x00426C6A',name:'FUN_00426c6a',
    evidence:
      'docs/native-main/pseudocode/00426c6a.c; resource storage is a host sink'
  },
  (
    identity:number,cacheSlot:number,
    host:NativeEffectSpawnHost
  ):void=>{
    const container:NativeE5Container&{handle:number}={
      bytes:new Uint8Array(0),dictionary:new Uint8Array(0),handle:0
    };
    nativeInitializeResourceHandle(container);
    const resourceIndex=(identity&0xffff)<<1;
    host.setEffectMarker(0xffff);
    const workspace=host.effectWorkspace(cacheSlot&0xff);
    if(workspace.length<0x3c000){
      throw new RangeError('Native PMAPOBJ effect workspace is truncated');
    }
    if(!nativeOpenE5Container(
      container,'PMAPOBJ.E5',
      {load:name=>host.loadPmapObjectContainer(name)}
    ))return;
    const first=nativeReadE5Resource(container,resourceIndex&0xffff);
    const second=nativeReadE5Resource(
      container,(resourceIndex+1)&0xffff
    );
    nativeCloseResourceHandle(container,host);
    if(!first.output||!second.output){
      throw new RangeError('Native PMAPOBJ resource is missing payload');
    }
    workspace.set(second.output.subarray(0,0x1e000),0);
    workspace.set(first.output.subarray(0,0x1e000),0x1e000);
    nativeMirrorIndexedRows(
      workspace,workspace,0,0x2d000,0x30,0x500
    );
    nativeMirrorIndexedRows(
      workspace,workspace,0x1e000,0xf000,0x30,0x500
    );
  }
);

/**
 * Original 0x426DB2 effect object/resource lookup.
 */
export const nativeResolveEffectObject426db2=defineNativeFunction(
  {
    address:'0x00426DB2',name:'FUN_00426db2',
    evidence:
      'docs/native-main/pseudocode/00426db2.c; PMAPOBJ resource allocation ' +
      'and binding remain host adapters'
  },
  (
    identity:number,typeValue:number,state:NativeEffectSpawnState,
    host:NativeEffectSpawnHost
  ):NativeEffectObject=>{
    const type=typeValue&0xffff;
    if(type>=0xce)return requireObject(state,0x80);
    let slot=0;
    while(slot<0x80){
      const candidate=requireObject(state,slot);
      const flags=(candidate.bytes[0x28]??0)|((candidate.bytes[0x29]??0)<<8);
      if((flags&0x8000)===0)break;
      slot++;
    }
    if(slot===0x80)return requireObject(state,0x80);
    const object=requireObject(state,slot);
    nativeUiSetWord3a(object,identity);
    nativeClearUiWord28(object);
    nativeSetMaskedWord28(object,0x8000,0x8000);
    let cache=nativeFindEffectCacheType426efe(state,type);
    if(cache===0xf){
      cache=nativeAssignEffectCacheType426ff1(
        state,type,host
      );
      nativeLoadPmapObject426c6a(type,cache,host);
    }
    nativeUpdateClassAges426f52({
      classes:state.cacheTypes,ages:state.cacheTimers,
      rosterIndex:state.rosterIndex
    },cache);
    const size=0x3c000;
    const workspace=host.effectWorkspace(cache);
    if(workspace.length<size){
      throw new RangeError('Native effect resource workspace is truncated');
    }
    host.attachEffectResource(object,workspace.subarray(0,size));
    nativeSetRecordDword10(object,(cache&0xffff)*size);
    return object;
  }
);

/**
 * Original 0x4271C7 footprint occupancy search.
 */
export const nativeTestEffectFootprint4271c7=defineNativeFunction(
  {
    address:'0x004271C7',name:'FUN_004271c7',
    evidence:'docs/native-main/pseudocode/004271c7.c'
  },
  (
    xValue:number,yValue:number,layerValue:number,
    packedSize:number,heightValue:number,spanValue:number,
    host:Pick<NativeEffectSpawnHost,'occupancyWord'|'dimension'>
  ):number=>{
    const x=xValue&0xffff,y=yValue&0xffff;
    let layer=layerValue&0xffff;
    const height=heightValue&0xffff;
    const width=packedSize&0xffff;
    const span=spanValue&0xffff;
    const end=(layer+span)&0xffff;
    while(true){
      if(end<=layer)return end&0xffff0000;
      let yy=(y-height)&0xffff;
      while(true){
        yy=(yy+1)&0xffff;
        if(yy>=y+1)break;
        for(let xx=x;xx<x+width;xx++){
          if(
            layer>=host.dimension(6)
            ||yy>=host.dimension(4)
            ||xx>=host.dimension(2)
          )return 0xffff;
          if((host.occupancyWord(xx,yy,layer)&0xff00)===0xf000){
            return 0xffff;
          }
        }
      }
      layer=(layer+1)&0xffff;
    }
  }
);

/**
 * Original 0x42830A bounds and footprint validation.
 */
export const nativeValidateEffectPosition42830a=defineNativeFunction(
  {
    address:'0x0042830A',name:'FUN_0042830a',
    evidence:'docs/native-main/pseudocode/0042830a.c'
  },
  (
    position:{x:number;y:number},width:number,height:number,
    layer:number,host:NativeEffectSpawnHost
  ):number=>{
    if(nativeAdjustEffectBounds4281c7(
      position,width,height,layer,host
    )===0)return 0xffff;
    const result=nativeTestEffectFootprint4271c7(
      position.x,position.y,0,width,height,1,host
    );
    return (result&0xffff)===0?0:0xffff;
  }
);

/**
 * Original 0x428DAB random effect-position fallback.
 */
export const nativeFindRandomEffectPosition428dab=defineNativeFunction(
  {
    address:'0x00428DAB',name:'FUN_00428dab',
    evidence:'docs/native-main/pseudocode/00428dab.c'
  },
  (
    position:{x:number;y:number},mode:number,
    state:NativeEffectSpawnState,host:NativeEffectSpawnHost
  ):void=>{
    while(true){
      do{
        position.x=nativeRandomBounded(state.rng,100)&0xffff;
        position.y=nativeRandomBounded(state.rng,100)&0xffff;
      }while(nativeValidateEffectPosition42830a(
        position,3,3,4,host
      )===0xffff);
      if((mode&0xffff)!==1)return;
      let found=0;
      while(found<0x80){
        const object=state.objectSlots[found];
        if(
          object
          &&(((object.bytes[0x28]??0)|((object.bytes[0x29]??0)<<8))
            &0x8000)!==0
          &&position.x==((object.bytes[4]??0)|
            ((object.bytes[5]??0)<<8))
          &&position.y==((object.bytes[6]??0)|
            ((object.bytes[7]??0)<<8))
        )break;
        found++;
      }
      if(found===0x80)return;
    }
  }
);

/** Original 0x429017 fallback coordinate from active effect records 4..7. */
export const nativeFindEffectCoordinates429017=defineNativeFunction(
  {
    address:'0x00429017',name:'FUN_00429017',
    evidence:
      'docs/native-main/pseudocode/00429017.c; 0x41E405, 0x426ABD and ' +
      'the four-record coordinate scan'
  },
  async (
    position:{x:number;y:number},state:NativeEffectSpawnState,
    host:NativeEffectSpawnHost
  ):Promise<0|1>=>{
    await host.presentPaletteFade41e405();
    nativeCurrentRosterRecord(state.rosterIndex);
    const records=state.fallbackObjects;
    if(!records||records.length<4){
      throw new RangeError(
        'Native effect coordinate fallback records are missing'
      );
    }
    for(let index=0;index<4;index++){
      const record=records[index];
      if(!record)throw new RangeError(`Native fallback record ${index} is missing`);
      if(((record.bytes[1]??0)&0x80)!==0){
        position.x=(record.bytes[2]??0)|((record.bytes[3]??0)<<8);
        position.y=(record.bytes[4]??0)|((record.bytes[5]??0)<<8);
        return 1;
      }
    }
    return 0;
  }
);

/**
 * Original 0x428EB0 effect-object spawn and placement.
 */
export const nativeSpawnEffect428eb0=defineNativeFunction(
  {
    address:'0x00428EB0',name:'FUN_00428eb0',
    evidence:
      'docs/native-main/pseudocode/00428eb0.c; object resources remain host adapters'
  },
  async (
    identity:number,xValue:number,yValue:number,fourth:number,
    fifth:number,sixth:number,seventh:number,eighth:number,ninth:number,
    state:NativeEffectSpawnState,host:NativeEffectSpawnHost
  ):Promise<number>=>{
    const index=nativeResolveEffectIndex(
      state.effectTable,identity
    );
    if(index<0x80)return 0x80;
    // 0x4268CC substitutes DAT_004A1100 when the high nibble is not 0x1000.
    // 0x4267E5 initializes that default object with word 0x3000, so this path
    // must not fall through to a character record supplied by the host.
    if((identity&0xf000)!==0x1000)return 0xffffffff;
    const source=host.identityObject(identity);
    if(!source)return 0xffffffff;
    const word=nativePointerWord00({bytes:source.bytes});
    if((word&0xf000)!==0x1000)return 0xffffffff;
    const type=nativeUiRecordByte02({bytes:source.bytes});
    const effectObject=nativeResolveEffectObject426db2(
      word,type,state,host
    );
    if(effectObject===host.defaultObject())return 0x80;
    const position={x:xValue&0xffff,y:yValue&0xffff};
    let result=nativeValidateEffectPosition42830a(
      position,3,3,4,host
    );
    if((result&0xffff)===0xffff){
      if((identity&0xfff)!==0){
        nativeFindRandomEffectPosition428dab(
          position,1,state,host
        );
      }else if(await nativeFindEffectCoordinates429017(
        position,state,host
      )===0){
        nativeFindRandomEffectPosition428dab(
          position,1,state,host
        );
      }
    }
    return nativeInitializeEffectRecord428c1e(
      // 0x428EB0 clears param_4 after the active-table lookup and before
      // object resolution, so the final record always receives zero here.
      identity,position.x,position.y,0,fifth,sixth,seventh,
      eighth,ninth,{bytes:effectObject.bytes},
      state.effectSelection,host
    );
  }
);

/**
 * Original EEX opcode-48 effect target 0x42909D.
 */
export const nativeEexSpawnEffect42909d=defineNativeFunction(
  {
    address:'0x0042909D',name:'FUN_0042909d',
    evidence:'docs/native-main/pseudocode/0042909d.c'
  },
  async (
    identity:number,x:number,y:number,fourth:number,
    facing:number,subtypeValue:number,
    state:NativeEffectSpawnState,host:NativeEffectSpawnHost
  ):Promise<0xffff>=>{
    const subtype=(subtypeValue&0xffff)>0x12
      ?0
      :subtypeValue&0xffff;
    await nativeSpawnEffect428eb0(
      (identity&0xffff)|0x1000,x,y,fourth,
      3,3,1,facing&3,subtype,state,host
    );
    return 0xffff;
  }
);
