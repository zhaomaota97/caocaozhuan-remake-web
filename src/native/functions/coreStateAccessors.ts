import {defineNativeFunction} from '../registry';

function view(state:{bytes:Uint8Array}):DataView{
  return new DataView(
    state.bytes.buffer,state.bytes.byteOffset,state.bytes.byteLength
  );
}

/** Original 0x402544 advance one dword and return base plus old value. */
export const nativeAdvanceCoreCounter402544=defineNativeFunction(
  {
    address:'0x00402544',name:'FUN_00402544',
    evidence:'docs/native-main/pseudocode/00402544.c'
  },
  (state:{bytes:Uint8Array},delta:number):number=>{
    if(state.bytes.length<0x1c){
      throw new RangeError('Native core counter state is truncated');
    }
    const data=view(state);
    const old=data.getInt32(0x18,true);
    data.setInt32(0x18,(old+(delta|0))|0,true);
    return (data.getInt32(0x10,true)+old)|0;
  }
);

/** Original 0x403262 scenario-state truth predicate. */
export const nativeCoreStatePredicate403262=defineNativeFunction(
  {
    address:'0x00403262',name:'FUN_00403262',
    evidence:'docs/native-main/pseudocode/00403262.c'
  },
  (state:{bytes:Uint8Array}):0|1=>{
    const byte40=state.bytes[0x40];
    const byte58=state.bytes[0x58];
    if(byte40===undefined||byte58===undefined){
      throw new RangeError('Native core predicate state is truncated');
    }
    return ((byte58===0&&byte40!==2)||byte40===3)?1:0;
  }
);

/**
 * Original 0x403380 callback repetition. The callback receives the current
 * pointer through ECX; after each call the pointer advances by the stride.
 */
export const nativeRepeatCoreCallback403380=defineNativeFunction(
  {
    address:'0x00403380',name:'FUN_00403380',
    evidence:'docs/native-main/pseudocode/00403380.c'
  },
  (
    first:number,stride:number,count:number,
    callback:(address:number)=>void
  ):void=>{
    let address=first;
    for(let remaining=count|0;remaining>0;remaining--){
      callback(address);
      address=(address+stride)|0;
    }
  }
);

/** Original 0x403420 core state initializer. */
export const nativeInitializeCoreState403420=defineNativeFunction(
  {
    address:'0x00403420',name:'FUN_00403420',
    evidence:'docs/native-main/pseudocode/00403420.c'
  },
  <T extends {bytes:Uint8Array}>(state:T):T=>{
    if(state.bytes.length<0x11){
      throw new RangeError('Native core state is truncated');
    }
    state.bytes.fill(0,0,0x11);
    view(state).setUint32(4,0x32,true);
    return state;
  }
);

/** Original 0x403600 core state alternate initializer. */
export const nativeInitializeCoreState403600=defineNativeFunction(
  {
    address:'0x00403600',name:'FUN_00403600',
    evidence:'docs/native-main/pseudocode/00403600.c'
  },
  <T extends {bytes:Uint8Array}>(state:T):T=>{
    if(state.bytes.length<0x11){
      throw new RangeError('Native core state is truncated');
    }
    state.bytes.fill(0,0,0x11);
    state.bytes[0]=0xff;
    state.bytes[1]=0xff;
    state.bytes[2]=0x10;
    state.bytes[3]=0x10;
    return state;
  }
);

const CORE_SELECTOR_OFFSETS:readonly number[]=[
  0x15,0x16,0x17,0x18,0x19,-1,0x1c,0x20
];

/** Original 0x406D87 indexed core-field accessor. */
export const nativeCoreSelector406d87=defineNativeFunction(
  {
    address:'0x00406D87',name:'FUN_00406d87',
    evidence:'docs/native-main/pseudocode/00406d87.c'
  },
  (state:{bytes:Uint8Array},selector:number):number=>{
    const index=selector&0xff;
    if(index===5){
      if(state.bytes.length<0x20){
        throw new RangeError('Native core state is truncated');
      }
      return view(state).getUint32(0x1c,true);
    }
    const offset=CORE_SELECTOR_OFFSETS[index];
    if(offset===undefined||offset<0)return 0;
    const value=state.bytes[offset];
    if(value===undefined){
      throw new RangeError('Native core state is truncated');
    }
    return value;
  }
);

/** Original 0x406F54 indexed core byte/word setter with native clamps. */
export const nativeSetCoreSelector406f54=defineNativeFunction(
  {
    address:'0x00406F54',
    name:'FUN_00406f54',
    evidence:'docs/native-main/pseudocode/00406f54.c'
  },
  (state:{bytes:Uint8Array},selectorValue:number,valueValue:number):void=>{
    const selector=selectorValue&0xff;
    const value=valueValue>>>0;
    if(selector<=4){
      const offset=0x15+selector;
      if(offset>=state.bytes.length){
        throw new RangeError('Native core selector state is truncated');
      }
      state.bytes[offset]=(value>0xfe?0xff:value)&0xff;
      return;
    }
    if(selector===5){
      if(state.bytes.length<0x20){
        throw new RangeError('Native core selector state is truncated');
      }
      view(state).setUint32(0x1c,Math.min(value,500),true);
      return;
    }
    if(selector===6){
      if(state.bytes.length<0x21){
        throw new RangeError('Native core selector state is truncated');
      }
      state.bytes[0x20]=(value>0xf9?0xfa:value)&0xff;
    }
  }
);

/**
 * Original 0x44F8A0 animation/core initializer. The native callback sequence
 * touches only the +0x19 five-byte range through 0x403380 and the +0x508
 * identity call, then clears +0x14 and +0x520.
 */
export const nativeInitializeCoreAnimation44f8a0=defineNativeFunction(
  {
    address:'0x0044F8A0',
    name:'FUN_0044f8a0',
    evidence:'docs/native-main/pseudocode/0044f8a0.c'
  },
  <T extends {bytes:Uint8Array}>(state:T):T=>{
    if(state.bytes.length<0x524){
      throw new RangeError('Native animation state is truncated');
    }
    nativeRepeatCoreCallback403380(0x19,5,0xfa,()=>{});
    view(state).setUint32(0x520,0,true);
    view(state).setUint32(0x14,0,true);
    return state;
  }
);
