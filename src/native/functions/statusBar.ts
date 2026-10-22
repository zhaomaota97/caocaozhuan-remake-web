import {defineNativeFunction} from '../registry';

export interface NativeStatusBarRatioHost {
  maximum(kind:0|1):number;
}

/**
 * Original 0x45111C status-bar ratio. Kinds zero and one query their
 * respective native maximum accessors; kind two maps 0xFF to full scale.
 */
export const nativeStatusBarRatio=defineNativeFunction(
  {
    address:'0x0045111C',
    name:'FUN_0045111c',
    evidence:'docs/native-main/pseudocode/0045111c.c'
  },
  (kind:number,value:number,host:NativeStatusBarRatioHost):number=>{
    let maximum:number;
    let current=value>>>0;
    if(kind===0||kind===1){
      maximum=host.maximum(kind);
    }else{
      maximum=100;
      if(kind===2&&(current&0xff)===0xff)current=100;
    }
    if(maximum===0)throw new RangeError('Native status-bar maximum is zero');
    const percentage=Math.trunc((current*100)/maximum);
    return Math.trunc((percentage*0x80)/100);
  }
);
