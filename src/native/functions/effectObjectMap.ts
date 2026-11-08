import {defineNativeFunction} from '../registry';
import {
  nativeInitializeEffectRecord428c1e,
  type NativeEffectRecordHost,type NativeEffectSelection
} from './effectRecordOps';
import {
  nativeResolveEffectObject426db2,
  type NativeEffectObject,type NativeEffectSpawnHost,
  type NativeEffectSpawnState
} from './effectSpawn';
import {
  nativeMapCellWord4270d3,nativeProjectMapPosition4272c5,
  type NativeMapProjectionHost,type NativeMapProjectionState
} from './mapProjection';
import {
  type NativeResourceView
} from './frameResource';
import {
  nativeSetMaskedWord00
} from './recordLeaves';
import {
  nativeUiSetWord02,nativeUiSetWord04,nativeUiSetWord06,
  nativeUiSetWord08,nativeUiSetWord0a,nativeUiSetWord0c,
  nativeUiWord00,type NativeRecord
} from './recordFields';

export interface NativeEffectObjectMapState {
  /** The eight 14-byte records at DAT_0049CEF8 (0x70 bytes total). */
  mapObjects:NativeRecord[];
  spawn:NativeEffectSpawnState;
  selection:NativeEffectSelection;
  projection:NativeMapProjectionState;
  mapView:NativeResourceView;
}

export interface NativeEffectObjectMapHost
  extends NativeEffectSpawnHost,NativeMapProjectionHost,
    NativeEffectRecordHost {
  randomRange(limit:number):number;
}

const TERRAIN_OBJECT_FLAGS=Uint16Array.from([
  0xf100,0xf200,0xf300,0xf400,
  0xf500,0xf600,0xf700,0xf800
]);

/**
 * Original 0x42739B map-effect object generation.
 *
 * The random 6/4/2 loop dimensions are sampled at every loop condition.
 * Map words in 0xF1xx..0xF8xx create one of the four native 14-byte records;
 * 0xF9xx marks the cell without creating one. In mode one, each valid low
 * byte resolves a 0x3000 object and initializes its complete effect record
 * before the small map record receives projected coordinates.
 */
export const nativeGenerateEffectMapObjects42739b=defineNativeFunction(
  {
    address:'0x0042739B',
    name:'FUN_0042739b',
    evidence:
      'docs/native-main/pseudocode/0042739b.c; checked against original ' +
      'disassembly for the 0xF9xx branch and native call arguments'
  },
  (
    mode:number,state:NativeEffectObjectMapState,
    host:NativeEffectObjectMapHost
  ):void=>{
    if(state.mapObjects.length<8){
      throw new RangeError('Native effect-map object records are truncated');
    }
    for(const record of state.mapObjects.slice(0,8)){
      record.bytes.fill(0);
      if(record.bytes.length<0xe){
        throw new RangeError('Native effect-map object record is truncated');
      }
    }

    let z=0;
    while(z<host.randomRange(6)){
      let y=0;
      while(y<host.randomRange(4)){
        let x=0;
        while(x<host.randomRange(2)){
          const word=nativeMapCellWord4270d3(
            x,y,z,state.mapView,host
          );
          const low=word&0xff;
          if((mode&0xffff)===1&&low!==0xff){
            const object=nativeResolveEffectObject426db2(
              0x3000,low,state.spawn,host
            );
            const fallback=state.spawn.objectSlots[0x80];
            if(object===fallback)return;
            nativeInitializeEffectRecord428c1e(
              0x3000,x,y,z,0,0,0,0,0,
              object,state.selection,host
            );
          }

          const terrainClass=word&0xff00;
          if(
            terrainClass>=0xf100
            &&terrainClass<=0xf800
            &&TERRAIN_OBJECT_FLAGS.includes(terrainClass)
          ){
            const index=(terrainClass-0xf100)>>8;
            const record=state.mapObjects[index];
            if(!record)throw new RangeError(
              `Missing native effect-map object record ${index}`
            );
            nativeSetMaskedWord00(record,0x8000,0x8000);
            nativeUiSetWord02(record,x);
            nativeUiSetWord04(record,y);
            const projectedX={x:x+4,y:0};
            const projectedY={x:0,y:y+4};
            nativeProjectMapPosition4272c5(
              projectedX,projectedY,z+9,state.projection,host
            );
            nativeUiSetWord06(record,projectedX.x-0x18);
            nativeUiSetWord08(record,projectedY.y+0x28);
            nativeUiSetWord0a(record,0x50);
            nativeUiSetWord0c(record,0x48);
          }
          x++;
        }
        y++;
      }
      z++;
    }

    for(let index=0;index<4;index++){
      if((nativeUiWord00(state.mapObjects[index]!)&0x8000)!==0)return;
    }
  }
);
