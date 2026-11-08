import {defineNativeFunction} from '../registry';
import {
  nativeInitializeResourceHandle,nativeCloseResourceHandle,
  nativeCopyBytes
} from '../functions/frameResource';
import {
  nativeOpenE5Container,nativeReadE5Resource,
  type NativeE5Container
} from '../functions/e5Container';
import {nativeCenterCameraOnTile} from '../functions/camera';
import {
  nativeDrawBattlefieldView,
  type NativeBattleViewState,type NativeBattlefieldDrawHost
} from '../functions/battleView';
import {
  nativeDialogDword04,nativeDialogDword08
} from '../functions/recordFields';
import {
  nativePlaySoundWrapper,type NativeSoundState
} from '../functions/sound';
import {nativePointerWord00} from '../functions/miscNativeFunctions';
import {nativePositionsEqual} from '../functions/recordLeaves';
import {nativeClampDifference} from './scenarioConfigCommand';

export type NativeTerrainCommand =
  | {kind:'set';x:number;y:number;token:number;replacement:number}
  | {kind:'restore';x:number;y:number;token:number};

export interface NativeTerrainOverlayHost {
  overlayRecords:Uint8Array;
  overlayMap:Uint8Array;
  tokenMap:Uint8Array;
  view:NativeBattleViewState;
  width:number;
  height:number;
  mapWidth:number;
  mapHeight:number;
  mapTile(index:number):Uint8Array;
  loadGateContainer(name:string):Uint8Array|undefined;
  closeHandle(handle:number):boolean;
  sound:NativeSoundState;
  inputFlags:{bytes:Uint8Array};
  draw:NativeBattlefieldDrawHost;
  waitTicks(ticks:number):void;
}

function overlayEntry(
  records:Uint8Array,index:number
):Uint8Array{
  const offset=index*5;
  if(offset+5>records.length){
    throw new RangeError('Native terrain overlay table is truncated');
  }
  return records.subarray(offset,offset+5);
}

function findOverlaySlot(
  host:NativeTerrainOverlayHost,x:number,y:number,token?:number
):number{
  const point={bytes:Uint8Array.of(x&255,y&255)};
  for(let index=0;index<0xfa;index++){
    const entry=overlayEntry(host.overlayRecords,index);
    if(nativePositionsEqual({bytes:entry},point)===1&&(
      token===undefined||entry[4]===token
    ))return index;
    if(entry[4]===0xff&&token===undefined)return index;
  }
  return 0xff;
}

function overlayCellIndex(host:NativeTerrainOverlayHost,x:number,y:number):number{
  if(x<0||y<0||x>=host.width||y>=host.height){
    throw new RangeError('Native terrain overlay cell is outside the map');
  }
  return y*host.width+x;
}

function hasAdjacentToken(
  host:NativeTerrainOverlayHost,x:number,y:number,token:number
):boolean{
  for(const offset of [-2,2]){
    const horizontal=x+offset;
    if(horizontal>=0&&horizontal<host.width
      &&host.overlayMap[overlayCellIndex(host,horizontal,y)]===token)return true;
    const vertical=y+offset;
    if(vertical>=0&&vertical<host.height
      &&host.overlayMap[overlayCellIndex(host,x,vertical)]===token)return true;
  }
  return false;
}

function centerOverlayCamera(
  host:NativeTerrainOverlayHost,x:number,y:number
):void{
  nativeCenterCameraOnTile({
    record:host.view,x,y,
    mapWidth:host.mapWidth,mapHeight:host.mapHeight
  });
}

function decodeGate(
  host:NativeTerrainOverlayHost,index:number
):Uint8Array{
  const container:NativeE5Container&{handle:number}={
    bytes:new Uint8Array(0),dictionary:new Uint8Array(0),handle:0
  };
  nativeInitializeResourceHandle(container);
  if(!nativeOpenE5Container(
    container,'GATE.E5',
    {load:name=>host.loadGateContainer(name)}
  ))throw new RangeError('Native GATE.E5 container is unavailable');
  const decoded=nativeReadE5Resource(container,index&0xffff);
  nativeCloseResourceHandle(container,host);
  if(!decoded.output){
    throw new RangeError('Native GATE.E5 resource payload is missing');
  }
  return decoded.output;
}

function composeGateNeighborhood(
  host:NativeTerrainOverlayHost,x:number,y:number,
  resource:Uint8Array
):void{
  let cursor=0;
  for(let dy=-1;dy<=1;dy++){
    for(let dx=-1;dx<=1;dx++){
      const cellX=x+dx,cellY=y+dy;
      if(cellX>=0&&cellY>=0&&cellX<host.width&&cellY<host.height){
        const destination=host.mapTile(cellY*host.width+cellX);
        if(destination.length<0x900){
          throw new RangeError('Native GATE map tile is truncated');
        }
        if(resource.length<cursor+0x900){
          throw new RangeError('Native GATE resource is truncated');
        }
        nativeCopyBytes(
          resource.subarray(cursor,cursor+0x900),
          destination,0x900
        );
      }
      cursor=(cursor+0x240)>>>0;
    }
  }
}

function playOverlaySound(
  host:NativeTerrainOverlayHost,replacement:number,adjacent:boolean
):void{
  if(replacement===0x0c)nativePlaySoundWrapper(host.sound,0x10,0);
  else if(replacement===0x0f)nativePlaySoundWrapper(host.sound,0x0f,0);
  else if(replacement===0x11&&!adjacent){
    nativePlaySoundWrapper(host.sound,0x12,0);
    if((nativePointerWord00(host.inputFlags)&0x1000)!==0){
      host.waitTicks(0x1e);
    }
  }
}

function prepareOverlay(
  x:number,y:number,variant:number,tokenValue:number
):{
  token:number;replacement:number;
  command:Extract<NativeTerrainCommand,{kind:'set'}>;
}{
  const token=tokenValue&255;
  const replacement=token===0?0x1a:token<3?0x1b:variant&255;
  return{
    token,replacement,
    command:{kind:'set',x:x&255,y:y&255,token,replacement}
  };
}

/** Original 0x456140 terrain-overlay creation. */
export const nativeTerrainOverlaySet=defineNativeFunction(
  {
    address:'0x00456140',
    name:'FUN_00456140',
    evidence:
      'docs/native-main/pseudocode/00456140.c; E5/resource storage, audio, ' +
      'camera commits and surface output are host sinks'
  },
  (
    xValue:number,yValue:number,variant:number,tokenValue:number,
    center:number,quiet:number,host:NativeTerrainOverlayHost
  ):NativeTerrainCommand=>{
    const x=xValue&255,y=yValue&255;
    const {token,replacement,command}=prepareOverlay(
      x,y,variant,tokenValue
    );
    const index=findOverlaySlot(host,x,y);
    if(index===0xff)return command;
    const entry=overlayEntry(host.overlayRecords,index);
    const cell=overlayCellIndex(host,x,y);
    entry[0]=x;
    entry[1]=y;
    entry[2]=replacement;
    entry[3]=host.overlayMap[cell]!;
    entry[4]=token;
    host.overlayMap[cell]=replacement;
    const adjacent=replacement===0x11&&hasAdjacentToken(
      host,x,y,0x11
    );
    if(center!==0&&quiet===0)centerOverlayCamera(host,x,y);
    const screen={
      x:(x-Math.trunc(nativeDialogDword04(host.view)/0x30))&255,
      y:(y-Math.trunc(nativeDialogDword08(host.view)/0x30))&255
    };
    if(token<4){
      if((token===0||token===2)&&quiet===0){
        nativePlaySoundWrapper(host.sound,0x13,0);
      }
      host.tokenMap[cell]=token;
      nativeDrawBattlefieldView(
        host.view,screen.x,screen.y,1,1,host.draw
      );
      if(quiet===0)host.waitTicks(1);
    }else{
      const resource=decodeGate(host,token*2-8);
      composeGateNeighborhood(host,x,y,resource);
      if(quiet===0)playOverlaySound(host,replacement,adjacent);
      nativeDrawBattlefieldView(
        host.view,
        nativeClampDifference(screen.x,1),
        nativeClampDifference(screen.y,1),3,3,host.draw
      );
      if(
        quiet===0&&replacement===0x11&&adjacent
        &&(nativePointerWord00(host.inputFlags)&0x1000)!==0
      )host.waitTicks(0x32);
    }
    return command;
  }
);

/** Original 0x4567C1 terrain-overlay restoration. */
export const nativeTerrainOverlayRestore=defineNativeFunction(
  {
    address:'0x004567C1',
    name:'FUN_004567c1',
    evidence:
      'docs/native-main/pseudocode/004567c1.c; E5/resource storage, audio, ' +
      'camera commits and surface output are host sinks'
  },
  (
    xValue:number,yValue:number,tokenValue:number,
    center:number,host:NativeTerrainOverlayHost
  ):NativeTerrainCommand=>{
    const x=xValue&255,y=yValue&255,token=tokenValue&255;
    const command:{kind:'restore';x:number;y:number;token:number}={
      kind:'restore',x,y,token
    };
    const index=findOverlaySlot(host,x,y,token);
    if(index===0xff)return command;
    const entry=overlayEntry(host.overlayRecords,index);
    if(center!==0)centerOverlayCamera(host,x,y);
    const screen={
      x:(x-Math.trunc(nativeDialogDword04(host.view)/0x30))&255,
      y:(y-Math.trunc(nativeDialogDword08(host.view)/0x30))&255
    };
    if(token<4){
      host.overlayMap[overlayCellIndex(host,x,y)]=0xff;
      nativeDrawBattlefieldView(
        host.view,screen.x,screen.y,1,1,host.draw
      );
    }else{
      const resource=decodeGate(host,token*2-7);
      composeGateNeighborhood(host,x,y,resource);
      if(entry[2]===0x11){
        const adjacent=hasAdjacentToken(host,x,y,0x11);
        if(adjacent){
          nativePlaySoundWrapper(host.sound,0x12,0);
          if((nativePointerWord00(host.inputFlags)&0x1000)!==0){
            host.waitTicks(0x1e);
          }
        }
      }
      nativeDrawBattlefieldView(
        host.view,
        nativeClampDifference(screen.x,1),
        nativeClampDifference(screen.y,1),3,3,host.draw
      );
      if(
        entry[2]===0x11&&!hasAdjacentToken(host,x,y,0x11)
        &&(nativePointerWord00(host.inputFlags)&0x1000)!==0
      )host.waitTicks(0x32);
    }
    host.overlayMap[overlayCellIndex(host,x,y)]=entry[3]!;
    entry.fill(0xff);
    return command;
  }
);

function nativeTerrainOverlayCommandSet(
  x:number,y:number,variant:number,token:number
):Extract<NativeTerrainCommand,{kind:'set'}>{
  return prepareOverlay(x,y,variant,token).command;
}

function nativeTerrainOverlayCommandRestore(
  x:number,y:number,token:number
):Extract<NativeTerrainCommand,{kind:'restore'}>{
  return{kind:'restore',x:x&255,y:y&255,token:token&255};
}

export function nativeEexTerrainCommand(
  values:readonly number[]
):NativeTerrainCommand{
  const [token,action,variant,x,y]=values;
  return (action&255)===0
    ?nativeTerrainOverlayCommandSet(x,y,variant,token)
    :nativeTerrainOverlayCommandRestore(x,y,token);
}
