import manifest from '../../data/mappings/native-opening-children.json';
import {
  nativeInitializeFourDialogs419d22,
  nativeMoveFloatingWindow419f22,
  type NativeFourDialogState
} from '../native/functions/resourcePresentation';

interface NativeOpeningChild {
  resourceId:number;
  asset:string;
}

interface NativeOpeningWindowDefinition {
  index:number;
  resourceId:number;
  procedure:string;
  offsetX:number;
}

interface NativeFloatingWindowDefinition {
  dialogResource:number;
  windowSize:number[];
  childControl:number;
  windowOrder:NativeOpeningWindowDefinition[];
  children:NativeOpeningChild[];
}

const definition=manifest as NativeFloatingWindowDefinition;

export interface NativeFloatingWindowView {
  index:number;
  resourceId:number;
  procedure:string;
  visible:boolean;
  x:number;
  y:number;
  width:number;
  height:number;
  asset:string;
}

/**
 * Browser presentation adapter for `0x419D22`.
 *
 * The four 50x50 resource-297 windows, callback order and owner-draw resource
 * mapping are native. Window creation, ShowWindow/RedrawWindow and bitmap
 * painting are the permitted host portion.
 */
export class NativeFloatingWindows {
  private readonly handles = definition.windowOrder.map(()=>({}));
  private readonly images = new Map<number,HTMLImageElement>();
  private readonly visible = new Set<number>();
  private x=0;
  private y=0;
  private initialized=false;
  private readonly state:NativeFourDialogState={
    windows:this.handles,
    flag14:0,
    flag18:0,
    flag1c:0,
    flag10:0
  };

  async load():Promise<void>{
    await Promise.all(definition.children.map(async child=>{
      const image=new Image();
      image.src=child.asset;
      await new Promise<void>((resolve,reject)=>{
        image.onload=()=>resolve();
        image.onerror=()=>reject(new Error(`Failed to load ${child.asset}`));
      });
      this.images.set(child.resourceId,image);
    }));
  }

  initialize():void{
    if(this.initialized)return;
    nativeInitializeFourDialogs419d22(this.state,0,{
      call:()=>0,
      createDialog:()=>({}),
      moveWindow:()=>{},
      // Object-system initialization creates the native dialog handles before
      // the application has entered a campaign scene. The resource-297 host is
      // realized only by showAt(), which corresponds to the campaign EEX path
      // that actually owns these child windows.
      showWindow:()=>{},
      redrawWindow:()=>{}
    });
    this.initialized=true;
  }

  moveAt(x:number,y:number):void{
    this.initialize();
    this.x=Math.trunc(x);
    this.y=Math.trunc(y);
    for(let index=0;index<4;index++){
      nativeMoveFloatingWindow419f22(
        this.handles,this.x,this.y,index,{
          moveWindow:()=>{}
        }
      );
    }
  }

  /** Re-show the four native resource-297 windows after a saved-scene reset. */
  showAt(x:number,y:number):void{
    this.initialize();
    for(let index=0;index<4;index++)this.visible.add(index);
    this.moveAt(x,y);
  }

  hide():void{
    this.visible.clear();
    this.state.flag10=0;
  }

  draw(context:CanvasRenderingContext2D):void{
    if(!this.initialized||this.visible.size===0)return;
    const [width,height]=definition.windowSize;
    for(const window of definition.windowOrder){
      const image=this.images.get(window.resourceId);
      if(!image)continue;
      const x=this.x+window.offsetX;
      const y=this.y-width;
      // 0x41973C paints a 50x50 child window with a one-pixel dark outer
      // border, a 48x48 client face, and a two-pixel bitmap inset. The
      // bitmap's final row/column sit under the native right/bottom bevel.
      context.fillStyle='#646464';
      context.fillRect(x,y,width,height);
      context.fillStyle='#f0f0f0';
      context.fillRect(x+1,y+1,width-2,height-2);
      context.drawImage(image,x+2,y+2,48,48);
      context.fillStyle='#a0a0a0';
      context.fillRect(x+width-2,y+3,1,height-4);
      context.fillRect(x+3,y+height-2,width-5,1);
      context.fillStyle='#e3e3e3';
      context.fillRect(x+3,y+3,width-5,1);
      context.fillRect(x+3,y+4,1,height-6);
      context.fillStyle='#ffffff';
      context.fillRect(x+2,y+2,width-3,1);
      context.fillRect(x+2,y+3,1,height-4);
      context.fillStyle='#f0f0f0';
      context.fillRect(x+1,y+1,width-2,1);
      context.fillRect(x+1,y+2,1,height-3);
      context.fillStyle='#646464';
      context.fillRect(x,y,width,1);
      context.fillRect(x,y+height-1,width,1);
      context.fillRect(x,y,1,height);
      context.fillRect(x+width-1,y,1,height);
    }
  }

  snapshot(){
    return{
      initialized:this.initialized,
      x:this.x,
      y:this.y,
      flags:{
        flag14:this.state.flag14,
        flag18:this.state.flag18,
        flag1c:this.state.flag1c,
        flag10:this.state.flag10
      },
      windows:definition.windowOrder.map((window):NativeFloatingWindowView=>({
        index:window.index,
        resourceId:window.resourceId,
        procedure:window.procedure,
        visible:this.visible.has(window.index),
        x:this.x+window.offsetX,
        y:this.y-definition.windowSize[0],
        width:definition.windowSize[0],
        height:definition.windowSize[1],
        asset:definition.children.find(
          child=>child.resourceId===window.resourceId
        )?.asset??''
      }))
    };
  }
}
