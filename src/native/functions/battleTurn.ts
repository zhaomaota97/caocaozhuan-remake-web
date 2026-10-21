import {defineNativeFunction} from '../registry';

export interface NativeTurnMarkerHost {
  occupancyWidth:number;
  resolveSceneCell(packedPosition:number):{x:number;y:number};
  setOccupancyCell(x:number,y:number,value:number):void;
  refreshSceneCell(x:number,y:number,width:number,height:number):void;
}

function writeTurnMarker(
  packedPosition:number,
  value:number,
  host:NativeTurnMarkerHost
):void{
  const cell=host.resolveSceneCell(packedPosition);
  const x=packedPosition&0xff;
  const y=(packedPosition>>>8)&0xff;
  host.setOccupancyCell(x,y,value);
  host.refreshSceneCell(cell.x,cell.y,1,1);
}

/** Original 0x433726: mark the active turn cell as occupied. */
export const nativeSetActiveTurnMarker=defineNativeFunction(
  {
    address:'0x00433726',
    name:'FUN_00433726',
    evidence:'docs/native-main/pseudocode/00433726.c'
  },
  (packedPosition:number,host:NativeTurnMarkerHost):void=>
    writeTurnMarker(packedPosition,3,host)
);

/** Original 0x43378D: clear the active turn cell marker. */
export const nativeClearActiveTurnMarker=defineNativeFunction(
  {
    address:'0x0043378D',
    name:'FUN_0043378d',
    evidence:'docs/native-main/pseudocode/0043378d.c'
  },
  (packedPosition:number,host:NativeTurnMarkerHost):void=>
    writeTurnMarker(packedPosition,0xff,host)
);
