import {defineNativeFunction} from '../registry';

export interface NativeResourceView {
  limit:number;
  basePointer:number;
  mode:number;
}

export interface NativeResourceViewDependencies {
  allocate(size:number,alignment:number,mode:number):number;
}

/**
 * Original 0x47FA40 resource-view accessor. Modes 1 and 4 return an offset
 * from the view base; mode 2 delegates the native 0x47F9E2 allocation path.
 */
export const nativeResourceViewPointer=defineNativeFunction(
  {
    address:'0x0047FA40',
    name:'FUN_0047fa40',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0047fa40.c'
  },
  (
    view:NativeResourceView,size:number,alignment:number,mode:number,
    dependencies:NativeResourceViewDependencies
  ):number=>{
    let requested=size>>>0;
    if((view.limit>>>0)<requested)requested=view.limit>>>0;
    const viewMode=view.mode&255;
    if(viewMode===1||viewMode===4){
      return (view.basePointer+requested)>>>0;
    }
    if(viewMode===2){
      return dependencies.allocate(requested,alignment|0,mode|0)>>>0;
    }
    return 0;
  }
);

/** Original 0x47FCFD byte copy into the supplied native destination. */
export const nativeCopyBytes=defineNativeFunction(
  {
    address:'0x0047FCFD',
    name:'FUN_0047fcfd',
    evidence:'docs/native-main/pseudocode/0047fcfd.c'
  },
  (
    source:ArrayLike<number>,destination:Uint8Array,size:number
  ):void=>{
    const count=size>>>0;
    if(count>destination.length||count>source.length){
      throw new RangeError('Native copy range exceeds its source or destination');
    }
    const held=new Uint8Array(count);
    for(let index=0;index<count;index++)held[index]=source[index]!;
    destination.set(held,0);
  }
);

export interface NativeFrameNestingState {
  depth:number;
}

export interface NativeFrameNestingDependencies {
  beginLayer():void;
  endLayer():void;
}

/** Original 0x41E5DB presentation nesting begin. */
export const nativeBeginPresentationFrame=defineNativeFunction(
  {
    address:'0x0041E5DB',
    name:'FUN_0041e5db',
    evidence:'docs/native-main/pseudocode/0041e5db.c'
  },
  (state:NativeFrameNestingState,dependencies:NativeFrameNestingDependencies):void=>{
    state.depth=(state.depth+1)&255;
    dependencies.beginLayer();
  }
);

/** Original 0x41E5F6 presentation nesting end. */
export const nativeEndPresentationFrame=defineNativeFunction(
  {
    address:'0x0041E5F6',
    name:'FUN_0041e5f6',
    evidence:'docs/native-main/pseudocode/0041e5f6.c'
  },
  (state:NativeFrameNestingState,dependencies:NativeFrameNestingDependencies):void=>{
    if((state.depth&255)===0)return;
    dependencies.endLayer();
    state.depth=(state.depth-1)&255;
  }
);
