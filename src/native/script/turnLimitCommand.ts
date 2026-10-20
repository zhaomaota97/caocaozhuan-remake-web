import {defineNativeFunction} from '../registry';

/** Original 0x417068 turn-limit controller. */
export const nativeEexTurnLimitCommand=defineNativeFunction(
  {
    address:'0x00417068',
    name:'FUN_00417068',
    evidence:'docs/native-main/pseudocode/00417068.c'
  },
  (modeValue:number,value:number,currentTurn:number,currentLimit:number):
    {supported:boolean;limit:number}=>{
    const mode=modeValue&0xffff;
    if(mode===0xffff||mode===2)return {supported:false,limit:currentLimit};
    if(mode===0){
      if((value&0xff)<=(currentTurn&255)+1)return {supported:false,limit:currentLimit};
      return {supported:true,limit:value&0xff};
    }
    if(mode===1){
      return {supported:true,limit:(currentLimit+(value&255))&255};
    }
    return {supported:false,limit:currentLimit};
  }
);
