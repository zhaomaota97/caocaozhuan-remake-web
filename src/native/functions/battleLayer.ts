import {defineNativeFunction} from '../registry';
import {nativeCopyBytes} from './frameResource';
import {
  nativeCloseResourceHandle,nativeCloseResourceHandleWrapper4032,
  nativeInitializeResourceHandle,type NativeHandleDependencies,
  type NativeHandleRecord
} from './frameResource';
import {
  nativeOpenE5Container,nativeReadE5Resource,type NativeE5Container,
  type NativeE5ContainerHost
} from './e5Container';

export interface NativeBattleLayerState {
  objects:Uint8Array;
  mapWidth:number;
  mapHeight:number;
}

export interface NativeBattleLayerHost
  extends NativeE5ContainerHost,NativeHandleDependencies {
  call(address:string,...args:unknown[]):unknown;
  view?(buffer:Uint8Array,offset:number,length:number):Uint8Array;
}

function requireBuffer(
  value:unknown,label:string
):Uint8Array{
  if(!(value instanceof Uint8Array)){
    throw new RangeError(`Native ${label} buffer is missing`);
  }
  return value;
}

function bufferAt(
  host:NativeBattleLayerHost,base:Uint8Array,offset:number,length:number
):Uint8Array{
  const view=host.view?.(base,offset,length);
  if(view instanceof Uint8Array)return view;
  if(offset<0||offset+length>base.length){
    throw new RangeError('Native battle-layer frame offset is out of range');
  }
  return base.subarray(offset,offset+length);
}

/**
 * Original 0x456DE6 battle-layer reconstruction.
 *
 * Each of the 0xFA native object records contributes a packed coordinate,
 * terrain byte and type byte. Types below four write only the type and terrain;
 * larger types load GATE.E5 and copy the clipped 3x3 0x900-byte tile surfaces
 * into the 0x60x0x60 layer buffer before writing the terrain byte.
 */
export const nativeBuildBattleLayer456de6=defineNativeFunction(
  {
    address:'0x00456DE6',name:'FUN_00456de6',
    evidence:
      'docs/native-main/pseudocode/00456de6.c; GATE.E5, tile maps and layer ' +
      'buffers are supplied by the host'
  },
  (
    state:NativeBattleLayerState,host:NativeBattleLayerHost
  ):void=>{
    if(state.objects.length<0xfa*5){
      throw new RangeError('Native battle-layer object table is truncated');
    }
    const width=state.mapWidth>>>0;
    const height=state.mapHeight>>>0;
    for(let object=0;object<0xfa;object++){
      const record=object*5;
      // 0x456DE6 reads DAT_004B3D21/+0x19 directly: x, y, terrain, field3,
      // appearance. The fourth byte is not an object index and is not read.
      const x=state.objects[record]??0;
      const y=state.objects[record+1]??0;
      const terrain=state.objects[record+2]??0;
      const type=state.objects[record+4]??0xff;
      if(type===0xff)continue;
      if(type<4){
        const layer=requireBuffer(
          host.call('47fa40','4aeb38',0,0,4),'battle layer'
        );
        layer[8000+x+y*width]=type;
      }else{
        const handle:NativeHandleRecord={handle:0};
        nativeInitializeResourceHandle(handle);
        const container:NativeE5Container={
          bytes:new Uint8Array(0),dictionary:new Uint8Array(0)
        };
        nativeOpenE5Container(container,'GATE.E5',host);
        const gate=requireBuffer(
          host.call('47fa40','4ae4c8',0,0,4),'GATE destination'
        );
        const decoded=nativeReadE5Resource(
          container,(type*2-8)&0xffff
        ).output;
        if(!decoded)throw new RangeError('Native GATE resource is missing');
        nativeCopyBytes(decoded,gate,decoded.length);
        nativeCloseResourceHandle(handle,host);
        let tile=0;
        for(let deltaY=-1;deltaY<2;deltaY++){
          for(let deltaX=-1;deltaX<2;deltaX++){
            const targetX=x+deltaX;
            const targetY=y+deltaY;
            if(
              targetX>=0&&targetX<width
              &&targetY>=0&&targetY<height
            ){
              const source=bufferAt(
                host,gate,tile*0x900,0x900
              );
              const target=requireBuffer(
                host.call(
                  '47fa40','4ae4a8',
                  (targetY*width+targetX)*0x900,0,4
                ),'map tile'
              );
              nativeCopyBytes(source,target,0x900);
            }
            tile++;
          }
        }
        nativeCloseResourceHandleWrapper4032(handle,host);
      }
      const layer=requireBuffer(
        host.call('47fa40','4aeb38',0,0,4),'battle layer'
      );
      layer[0x640+x+y*width]=terrain;
    }
  }
);
