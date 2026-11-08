import {defineNativeFunction} from '../registry';
import {nativeCopyBytes,nativeMirrorIndexedRows} from './frameResource';
import {nativeMapTerrainAt} from './movement';
import {nativeBattleByte0f,nativeConfigByte05} from './recordFields';
import {
  nativeBlitBattleLayer,type NativeBattleLayerHost,
  type NativeBattleLayerState
} from './surfaceBlit';

/**
 * Original 0x430A07 conditional mask writer. Row-major destination pixels are
 * replaced with the requested ink only where the source byte differs.
 */
export const nativeWriteUnitTerrainMask=defineNativeFunction(
  {
    address:'0x00430A07',
    name:'FUN_00430a07',
    evidence:'docs/native-main/pseudocode/00430a07.c'
  },
  (
    destination:Uint8Array,source:Uint8Array,
    width:number,height:number,value:number
  ):void=>{
    const pixels=(width>>>0)*(height>>>0);
    if(destination.length<pixels||source.length<pixels){
      throw new RangeError('Native terrain mask surface is truncated');
    }
    const ink=value&255;
    for(let y=0;y<height>>>0;y++){
      for(let x=0;x<width>>>0;x++){
        const offset=y*(width>>>0)+x;
        if(source[offset]!==ink)destination[offset]=ink;
      }
    }
  }
);

/** Native 0x45137C terrain-to-MARK offsets for 48/64-pixel draws. */
export function nativeUnitTerrainMaskOffset(
  terrain:number,size:number
):number|undefined{
  if(size===0x40){
    if(terrain===9||terrain===10)return 0x4bc0;
    if(terrain===2)return 0x5bc0;
    if(terrain===1)return 0x6bc0;
    if(terrain===7)return 0x7bc0;
  }else{
    if(terrain===9||terrain===10)return 0x27c0;
    if(terrain===2)return 0x30c0;
    if(terrain===1)return 0x39c0;
    if(terrain===7)return 0x42c0;
  }
  return undefined;
}

export interface NativeUnitTerrainDrawHost {
  actorRecord(slot:number):{bytes:Uint8Array};
  width:number;
  height:number;
  terrain:ArrayLike<number>;
  animationRecord():{bytes:Uint8Array};
  resource(offset:number,size:number):Uint8Array;
  battleLayer():{
    state:NativeBattleLayerState;
    host:NativeBattleLayerHost;
  };
}

function nativeTerrain13Offset(
  state:number,size:number,phase:number
):number{
  const phaseOffset=size*size*(phase&1);
  if(state===0)return (
    (size===0x40?0:0xffffbc00)+0x14dc0+phaseOffset
  )>>>0;
  if(state===1||state===3)return (
    (size===0x40?0:0xffffae00)+0x16dc0+phaseOffset
  )>>>0;
  if(state===2)return (
    (size===0x40?0:0xffffca00)+0x12dc0+phaseOffset
  )>>>0;
  return 0xffffffff;
}

function nativeTerrain13OverlayOffset(
  state:number,phase:number
):number{
  const phaseOffset=0x900*(phase&1);
  if(state===0)return 0xd3c0+phaseOffset;
  if(state===1||state===3)return 0xe5c0+phaseOffset;
  if(state===2)return 0xc1c0+phaseOffset;
  return 0xffffffff;
}

/**
 * Original 0x45137C unit terrain mask and terrain-13 overlay draw.
 */
export const nativeDrawUnitTerrain45137c=defineNativeFunction(
  {
    address:'0x0045137C',
    name:'FUN_0045137c',
    evidence:
      'docs/native-main/pseudocode/0045137c.c; resource storage and the ' +
      'battle-layer blit are host sinks'
  },
  (
    screenX:number,screenY:number,width:number,height:number,
    actorSlot:number,source:Uint8Array,host:NativeUnitTerrainDrawHost
  ):void=>{
    const pixelCount=(width>>>0)*(height>>>0);
    if(source.length<pixelCount){
      throw new RangeError('Native unit terrain source is truncated');
    }
    // local_1008 is a fixed 0x1000-byte stack surface. Terrain 13 overwrites
    // the centered 0x30x0x30 second layer even when the first draw is smaller.
    const masked=new Uint8Array(Math.max(pixelCount,0x900));
    nativeCopyBytes(source,masked,pixelCount);
    const actor=host.actorRecord(actorSlot&0xff);
    const terrain=nativeMapTerrainAt(
      actor.bytes[6]??0xff,actor.bytes[7]??0xff,
      host.width,host.height,host.terrain
    );
    const maskOffset=nativeUnitTerrainMaskOffset(terrain,width);
    if(maskOffset!==undefined){
      const mask=host.resource(maskOffset,pixelCount);
      if(mask.length<pixelCount){
        throw new RangeError('Native unit terrain mask is truncated');
      }
      nativeWriteUnitTerrainMask(masked,mask,width,height,0);
    }
    const state=nativeBattleByte0f(actor);
    const phase=nativeConfigByte05(host.animationRecord());
    if(terrain===13&&state>=4){
      throw new RangeError(
        'Native terrain-13 state uses an uninitialized stack overlay'
      );
    }
    const hasTerrain13=terrain===13&&state<4;
    if(hasTerrain13){
      const overlay=new Uint8Array(pixelCount);
      const offset=nativeTerrain13Offset(state,width,phase);
      const image=host.resource(offset,pixelCount);
      if(state===1||state===3){
        nativeMirrorIndexedRows(
          image,overlay,0,0,width,height
        );
      }else{
        nativeCopyBytes(image,overlay,pixelCount);
      }
      nativeWriteUnitTerrainMask(masked,overlay,width,height,0);
    }
    const layer=host.battleLayer();
    nativeBlitBattleLayer(
      layer.state,screenX,screenY,width,height,masked,4,layer.host
    );
    if(hasTerrain13){
      const overlayOffset=nativeTerrain13OverlayOffset(state,phase);
      const overlay=host.resource(overlayOffset,0x900);
      if(state===1||state===3){
        nativeMirrorIndexedRows(
          overlay,masked,0,0,0x30,0x30
        );
      }else{
        nativeCopyBytes(overlay,masked,0x900);
      }
      nativeBlitBattleLayer(
        layer.state,screenX+((width-0x30)>>1),
        screenY+((height-0x30)>>1),0x30,0x30,masked,4,layer.host
      );
    }
  }
);
