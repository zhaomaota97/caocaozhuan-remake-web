import {defineNativeFunction} from '../registry';
import {NATIVE_DIRECTIONS} from './movement';
import {nativeStopsExpansion,type CostActor} from './costs';
import type {ItemCategory} from './equipment';

/** Original 0x437E2E: descend costs N/E/S/W, then reverse and rotate. */
export const nativeMovementPath=defineNativeFunction(
  {address:'0x00437E2E',name:'FUN_00437E2E',evidence:'tests/fixtures/native-movement-paths.json'},
  (width:number,height:number,costs:number[],actors:CostActor[],actor:CostActor,x:number,y:number,items:ItemCategory[]):number[]=>{
    if(costs[y*width+x]===255)return [];
    const reverse:number[]=[];
    for(let count=0;count<width*height&&(x!==actor.x||y!==actor.y);count++){
      let best=costs[y*width+x],chosen=-1;
      for(let direction=0;direction<4;direction++){
        const [dx,dy]=NATIVE_DIRECTIONS[direction],nx=x+dx,ny=y+dy;
        if(nx<0||ny<0||nx>=width||ny>=height)continue;
        const origin=nx===actor.x&&ny===actor.y;
        if(!origin&&nativeStopsExpansion(width,height,actors,actor,ny*width+nx,items))continue;
        if(costs[ny*width+nx]<best){best=costs[ny*width+nx];chosen=direction;}
      }
      if(chosen<0)return [];
      reverse.push((chosen+2)&3);
      x+=NATIVE_DIRECTIONS[chosen][0];y+=NATIVE_DIRECTIONS[chosen][1];
    }
    return reverse.reverse();
  }
);

