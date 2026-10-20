import {defineNativeFunction} from '../registry';

export interface NativeConfigState {
  money:number;
  byte6:number;
  byte12:number;
}

export interface NativeConfigGaugeAction {
  direction:'increase'|'decrease';
  steps:number[];
  final:number;
}

export interface NativeConfigCommandResult {
  status:0|1|5;
  state:NativeConfigState;
  gauge?:NativeConfigGaugeAction;
}

/** Original 0x40E1D0 config money getter at +0x0C. */
export const nativeConfigMoney=defineNativeFunction(
  {address:'0x0040E1D0',name:'FUN_0040e1d0',evidence:'docs/native-main/pseudocode/0040e1d0.c'},
  (state:NativeConfigState):number=>state.money>>>0
);

/** Original 0x40E1A0 config money setter with native 999999 cap. */
export const nativeConfigSetMoney=defineNativeFunction(
  {address:'0x0040E1A0',name:'FUN_0040e1a0',evidence:'docs/native-main/pseudocode/0040e1a0.c'},
  (state:NativeConfigState,value:number):NativeConfigState=>{
    state.money=(value>>>0)<1000000?value>>>0:999999;
    return state;
  }
);

/** Original 0x47FA89 clamp-add helper. */
export const nativeClampAdd=defineNativeFunction(
  {address:'0x0047FA89',name:'FUN_0047fa89',evidence:'docs/native-main/pseudocode/0047fa89.c'},
  (current:number,value:number,limit:number):number=>
    value+current<=limit?value+current:limit
);

/** Original 0x47FAD0 clamp-difference helper. */
export const nativeClampDifference=defineNativeFunction(
  {address:'0x0047FAD0',name:'FUN_0047fad0',evidence:'docs/native-main/pseudocode/0047fad0.c'},
  (high:number,low:number):number=>low<high?high-low:0
);

/** Original 0x40DBED config money add. */
export const nativeConfigAddMoney=defineNativeFunction(
  {address:'0x0040DBED',name:'FUN_0040dbed',evidence:'docs/native-main/pseudocode/0040dbed.c'},
  (state:NativeConfigState,value:number):NativeConfigState=>
    nativeConfigSetMoney(
      state,nativeClampAdd(nativeConfigMoney(state),(value|0),999999)
    )
);

/** Original 0x40DC23 config money subtraction. */
export const nativeConfigSubtractMoney=defineNativeFunction(
  {address:'0x0040DC23',name:'FUN_0040dc23',evidence:'docs/native-main/pseudocode/0040dc23.c'},
  (state:NativeConfigState,value:number):NativeConfigState=>{
    const amount=value>>>0;
    return nativeConfigSetMoney(
      state,nativeConfigMoney(state)<amount?0:nativeConfigMoney(state)-amount
    );
  }
);

/** Original 0x418C70 config byte +0x06 setter. */
export const nativeConfigSetByte6=defineNativeFunction(
  {address:'0x00418C70',name:'FUN_00418c70',evidence:'docs/native-main/pseudocode/00418c70.c'},
  (state:NativeConfigState,value:number):NativeConfigState=>{
    state.byte6=value&255;
    return state;
  }
);

/** Original 0x418D00 config byte +0x12 setter. */
export const nativeConfigSetByte12=defineNativeFunction(
  {address:'0x00418D00',name:'FUN_00418d00',evidence:'docs/native-main/pseudocode/00418d00.c'},
  (state:NativeConfigState,value:number):NativeConfigState=>{
    state.byte12=value&255;
    return state;
  }
);

/** Original 0x40D2A9 config gauge increase and five-step presentation. */
export const nativeConfigIncreaseGauge=defineNativeFunction(
  {address:'0x0040D2A9',name:'FUN_0040d2a9',evidence:'docs/native-main/pseudocode/0040d2a9.c'},
  (state:NativeConfigState,value:number):NativeConfigGaugeAction=>{
    let amount=value&255;
    if(state.byte12+amount>100)amount=nativeClampDifference(100,state.byte12)&255;
    const start=state.byte12;
    const steps=Array.from({length:5},(_,index)=>
      (start+index*Math.trunc(amount/5))&255
    );
    state.byte12=(start+amount)&255;
    return {direction:'increase',steps,final:state.byte12};
  }
);

/** Original 0x40D3AE config gauge decrease and five-step presentation. */
export const nativeConfigDecreaseGauge=defineNativeFunction(
  {address:'0x0040D3AE',name:'FUN_0040d3ae',evidence:'docs/native-main/pseudocode/0040d3ae.c'},
  (state:NativeConfigState,value:number):NativeConfigGaugeAction=>{
    let amount=value&255;
    if(state.byte12-amount<0)amount=state.byte12;
    const start=state.byte12;
    const steps=Array.from({length:5},(_,index)=>
      (start-index*Math.trunc(amount/5))&255
    );
    state.byte12=(start-amount)&255;
    return {direction:'decrease',steps,final:state.byte12};
  }
);

/**
 * Original 0x4149F7 opcode 58.
 *
 * Mode 0 writes the config money field. Mode 1 writes config +6. Mode 2
 * directly writes +0x12 or runs its native five-step increase/decrease
 * presentation.
 */
export const nativeEexScenarioConfigCommand=defineNativeFunction(
  {address:'0x004149F7',name:'FUN_004149f7',evidence:'docs/native-main/pseudocode/004149f7.c'},
  (modeValue:number,operationValue:number,value:number,
    initial:NativeConfigState):NativeConfigCommandResult=>{
    const state={...initial};
    if((modeValue&0xffff)===0x8000
      ||(operationValue&0xffff)===0x8000
      ||(value>>>0)===0x80000000){
      return {status:5,state};
    }

    const mode=modeValue&0xffff;
    const operation=operationValue&0xffff;
    if(mode===0){
      if(operation===0)nativeConfigSetMoney(state,value);
      else if(operation===1)nativeConfigAddMoney(state,value);
      else if(operation===2)nativeConfigSubtractMoney(state,value);
      else return {status:5,state};
    }else if(mode===1){
      nativeConfigSetByte6(state,value);
    }else if(mode===2){
      if(operation===0){
        if((value&255)<0x65)nativeConfigSetByte12(state,value);
      }else if(operation===1){
        return {status:1,state,gauge:nativeConfigIncreaseGauge(state,value)};
      }else if(operation===2){
        return {status:1,state,gauge:nativeConfigDecreaseGauge(state,value)};
      }
    }
    return {status:1,state};
  }
);
