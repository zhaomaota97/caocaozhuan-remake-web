import {defineNativeFunction} from '../registry';
import {
  nativeAllocateFlagBit4284c5
} from './bitmapIndexOps';
import {
  nativeClassifyDirection42855f
} from './rosterScan';
import {
  nativeResolveEffectIndex
} from './effectDispatch';
import {
  nativeSetUiTerrainPointer,nativeUiSetWord3c,nativeUiSetWord3e
} from './recordFields';
import {nativeAdjustEffectBounds4281c7} from './effectRecordOps';
import {
  nativeTestEffectFootprint4271c7,
  nativeValidateEffectPosition42830a,
  type NativeEffectSpawnHost,
  type NativeEffectSpawnState
} from './effectSpawn';
import type {NativeRecord} from './recordFields';

export interface NativeEffectTargetState extends NativeEffectSpawnState {
  directionFlags:{value:number};
  globalHeading:number;
  reservedPathIndex:number;
  mapWidth:number;
  targetX:number;
  targetY:number;
  /** DAT_004AAB68 workspace left populated by 0x429266. */
  distances?:Uint16Array;
}

export interface NativeEffectTargetHost extends NativeEffectSpawnHost {
  mapCost(x:number,y:number):number;
  /** DAT_004AE4C8 slice at the native `bit << 10` byte offset. */
  allocatePath(offset:number):Uint8Array;
}

function readWord(record:{bytes:Uint8Array},offset:number):number{
  if(offset+2>record.bytes.length){
    throw new RangeError(`Native effect word +0x${offset.toString(16)} is missing`);
  }
  return record.bytes[offset]!|(record.bytes[offset+1]!<<8);
}

function writeWord(record:{bytes:Uint8Array},offset:number,value:number):void{
  if(offset+2>record.bytes.length){
    throw new RangeError(`Native effect word +0x${offset.toString(16)} is missing`);
  }
  record.bytes[offset]=(value&0xff);
  record.bytes[offset+1]=((value>>>8)&0xff);
}

/**
 * Original 0x42836E lowest-cost neighbouring direction.
 */
export const nativeSelectEffectDirection42836e=defineNativeFunction(
  {
    address:'0x0042836E',name:'FUN_0042836e',
    evidence:'docs/native-main/pseudocode/0042836e.c'
  },
  (
    xValue:number,yValue:number,width:number,height:number,
    state:NativeEffectTargetState,host:NativeEffectTargetHost
  ):number=>{
    const x=xValue&0xffff,y=yValue&0xffff;
    const baseCost=host.mapCost(x,y)>>>0;
    if(baseCost===0)return 0xffff;
    let best=0xffff;
    let minimum=baseCost;
    for(let turn=0;turn<4;turn++){
      const direction=(state.globalHeading+turn)&3;
      const position={x,y};
      if(nativeValidateEffectPosition42830a(
        position,width,height,direction,host
      )===0xffff)continue;
      const cost=host.mapCost(position.x,position.y)>>>0;
      if(cost<minimum){
        minimum=cost;
        best=direction;
      }
    }
    return best;
  }
);

/**
 * Original 0x4295A6 effect-cell reachability with nearby active records.
 */
export const nativeTestEffectCell4295a6=defineNativeFunction(
  {
    address:'0x004295A6',name:'FUN_004295a6',
    evidence:'docs/native-main/pseudocode/004295a6.c'
  },
  (
    xValue:number,yValue:number,width:number,height:number,
    checkEffectsValue:number,state:NativeEffectTargetState,
    host:NativeEffectTargetHost
  ):1|0xffff=>{
    const x=xValue&0xffff,y=yValue&0xffff;
    if(nativeTestEffectFootprint4271c7(
      x,y,0,width,height,1,host
    )!==0)return 0xffff;
    if(checkEffectsValue===0)return 1;
    for(let index=0;index<0x80;index++){
      if(
        index===state.effectSelection.effectIndex
        ||index===state.reservedPathIndex
      )continue;
      const record=state.effectTable[index];
      if(!record)continue;
      if(((record.bytes[1]??0)&0x80)===0)continue;
      const effectX=readWord(record,4);
      const effectY=readWord(record,6);
      if(
        effectX<0x5b&&effectX>7
        &&effectY<0x5b&&effectY>7
        &&effectX-1<=x&&x<effectX+2
        &&effectY-1<=y&&y<effectY+2
      )return 0xffff;
    }
    return 1;
  }
);

/**
 * Original 0x429266 four-direction reachability search.
 */
export const nativeFindEffectPath429266=defineNativeFunction(
  {
    address:'0x00429266',name:'FUN_00429266',
    evidence:'docs/native-main/pseudocode/00429266.c'
  },
  (
    targetXValue:number,targetYValue:number,width:number,height:number,
    startXValue:number,startYValue:number,matchStartValue:number,
    startIndex:number,state:NativeEffectTargetState,
    host:NativeEffectTargetHost
  ):0|1=>{
    const targetX=targetXValue&0xffff,targetY=targetYValue&0xffff;
    const startX=startXValue&0xffff,startY=startYValue&0xffff;
    state.targetX=startX;
    state.targetY=startY;
    const widthMap=host.dimension(2)&0xffff;
    const workspace=new Uint16Array(30000);
    const distances=workspace.subarray(0,20000);
    state.distances=distances;
    distances.fill(0xfefe);
    const startIndexValue=(startY*widthMap+startX)&0xffff;
    distances[startIndexValue]=0;
    const head=20000,tailLimit=head+10000;
    let read=head,tail=head+1;
    workspace[head]=startIndexValue;
    if(
      (matchStartValue&1)!==0
      &&startX===targetX&&startY===targetY
    )return 1;
    while(read!==tail){
      const currentIndex=workspace[read]!;
      const currentDistance=distances[currentIndex]!;
      read++;
      if(read===tailLimit)read=head;
      const x=currentIndex%widthMap;
      const y=Math.trunc(currentIndex/widthMap);
      for(let direction=0;direction<4;direction++){
        const position={x,y};
        if(nativeAdjustEffectBounds4281c7(
          position,width,height,direction,host
        )===0)continue;
        if(
          (matchStartValue&1)!==0
          &&position.x===targetX&&position.y===targetY
        )return 1;
        const nextIndex=(position.y*widthMap+position.x)&0xffff;
        if(distances[nextIndex]!==0xfefe)continue;
        const reachable=nativeTestEffectCell4295a6(
          position.x,position.y,width,height,
          startIndex,state,host
        );
        if(reachable===0xffff){
          distances[nextIndex]=(distances[nextIndex]!+1)&0xffff;
          continue;
        }
        const distance=(currentDistance+1)&0xffff;
        distances[nextIndex]=distance;
        let insert=tail;
        while(insert!==read){
          let previous=insert-1;
          if(previous<head)previous=tailLimit-1;
          if(
            (distances[workspace[previous]!]??0xffff)<=distance
          )break;
          workspace[insert]=workspace[previous]!;
          insert=previous;
        }
        workspace[insert]=nextIndex;
        tail++;
        if(tail===tailLimit)tail=head;
      }
    }
    return 0;
  }
);

/**
 * Original 0x42869C effect path writer.
 */
export const nativeWriteEffectPath42869c=defineNativeFunction(
  {
    address:'0x0042869C',name:'FUN_0042869c',
    evidence:
      'docs/native-main/pseudocode/0042869c.c; path storage is a host buffer'
  },
  (
    record:NativeRecord,trailingValue:number,limitValue:number,
    state:NativeEffectTargetState,host:NativeEffectTargetHost
  ):0|0xffff=>{
    const position={x:readWord(record,4),y:readWord(record,6)};
    const direction=nativeAllocateFlagBit4284c5(
      state.directionFlags
    );
    if((direction&0xffff)===0xffff)return 0xffff;
    const pathSize=(direction&0xffff)<<10;
    nativeUiSetWord3c(record,direction);
    nativeUiSetWord3e(record,pathSize);
    const path=host.allocatePath(pathSize&0xffff);
    const width=readWord(record,0x0a);
    const height=readWord(record,0x0c);
    state.globalHeading=nativeClassifyDirection42855f(
      position.x,position.y,
      state.targetX,state.targetY
    )&0xffff;
    let count=0;
    while(count<path.length){
      const next=nativeSelectEffectDirection42836e(
        position.x,position.y,width,height,state,host
      );
      if(next===0xffff)break;
      state.globalHeading=next;
      path[count++]=next&0xff;
      nativeAdjustEffectBounds4281c7(
        position,width,height,next,host
      );
    }
    if(trailingValue===-1){
      if((limitValue&0xffff)!==0){
        const limit=Math.min(count,limitValue&0xffff);
        count=limit;
      }
    }else if(count<path.length){
      path[count++]=(trailingValue&0xff)|0x10;
    }
    if(count<path.length)path[count++]=0xef;
    return 0;
  }
);

/**
 * Original 0x429159 EEX opcode-50 effect target.
 */
export const nativeExecuteEffectTarget429159=defineNativeFunction(
  {
    address:'0x00429159',name:'FUN_00429159',
    evidence:
      'docs/native-main/pseudocode/00429159.c'
  },
  (
    identity:number,targetXValue:number,targetYValue:number,
    trailingValue:number,state:NativeEffectTargetState,
    host:NativeEffectTargetHost
  ):0|0xffff=>{
    const subtype=(trailingValue&0xffff)>3?0:trailingValue&0xffff;
    const index=nativeResolveEffectIndex(
      state.effectTable,identity
    );
    if(index>=0x80)return 0xffff;
    const record=state.effectTable[index];
    if(!record)return 0xffff;
    if(readWord(record,0x30)!==4)return 0xffff;
    const targetX=readWord(record,4);
    const targetY=readWord(record,6);
    const width=readWord(record,0x0a);
    const height=readWord(record,0x0c);
    const found=nativeFindEffectPath429266(
      targetX,targetY,width,height,
      targetXValue&0xffff,targetYValue&0xffff,1,0,state,host
    );
    if(found!==1)return 0xffff;
    if(nativeWriteEffectPath42869c(
      record,subtype,0,state,host
    )!==0)return 0xffff;
    writeWord(record,0x30,2);
    writeWord(record,0x2c,0);
    nativeSetUiTerrainPointer(record,0,host.terrainTable);
    writeWord(record,0,0);
    return 0;
  }
);
