import {
  nativeDispatchMenuObjectMessage,nativeMenuDialogWindowProc,
  type NativeMenuController
} from '../native/functions/menuDialog';
import {
  nativeInitializeItemDetail,type NativeItemDetailHost
} from '../native/functions/itemDetail';
import {
  nativeCancelItemDialog,nativeConstructor472960,
  nativeDestroyComposite4729c0
} from '../native/functions/itemObjectState';
import {
  nativePositionModalNearCursor
} from '../native/functions/modalDialog';
import {
  nativeCloseTreasureDialog470036,
  type NativeTreasureDialogState
} from '../native/functions/treasureWindowProcs';
import {
  nativeDestroyMenuOwnerController,nativeDragMenuOwner,
  type NativeMenuDragState
} from '../native/functions/menuOwner';
import {
  nativeRefreshTemporarySurface
} from '../native/functions/uiDrawingWrappers';
import type {
  NativeWindowControllerRegistry
} from '../native/functions/windowSubclass';

const DIALOG_WINDOW=1;
const MAIN_WINDOW=0x004b6a68;
const HITAREA_WINDOW=0x61;
const EFFAREA_WINDOW=0x62;
const ORIGINAL_WINDOW_PROC=0x00465053;

export interface NativeItemDetailDialogSnapshot {
  messages:readonly number[];
  events:readonly string[];
  origin:{x:number;y:number};
  controllerBound:boolean;
  endDialogResult?:number;
  destroyed:boolean;
  finalized:boolean;
  vtable:number;
  imageVtable:number;
  registryEntries:number;
}

export interface NativeItemDetailDialogOptions {
  cursor:{x:number;y:number};
  screenWidth:number;
  screenHeight:number;
  windowWidth:number;
  windowHeight:number;
  onDraw():void;
  onClosed():void;
}

/**
 * Browser host for resource 285's native modal lifecycle. Gameplay and
 * controller transitions stay in the registered functions; this bridge only
 * supplies HWND, drawing, cursor and window-management sinks.
 */
export class NativeItemDetailDialogBridge {
  readonly controller:{bytes:Uint8Array}={bytes:new Uint8Array(0x2060)};
  readonly global:{
    count:number;
    registry?:NativeWindowControllerRegistry;
  }={count:0};

  private readonly options:NativeItemDetailDialogOptions;
  private readonly messages:number[]=[];
  private readonly events:string[]=[];
  private readonly dragState:NativeMenuDragState={
    cursor:undefined,offsetX:0,offsetY:0
  };
  private readonly areaVisible=new Map<number,boolean>();
  private origin:{x:number;y:number};
  private opened=false;
  private controllerBound=false;
  private endDialogResult:number|undefined;
  private destroyed=false;
  private finalized=false;
  private capture=0;

  constructor(options:NativeItemDetailDialogOptions){
    this.options=options;
    this.origin={
      x:Math.trunc((options.screenWidth-options.windowWidth)/2),
      y:Math.trunc((options.screenHeight-options.windowHeight)/2)
    };
    nativeConstructor472960(
      this.controller,this.global,this.descriptorHost()
    );
  }

  initialize(detailHost:NativeItemDetailHost):boolean{
    if(this.finalized)return false;
    if(this.opened)return true;
    this.messages.push(0x110);
    nativeMenuDialogWindowProc(
      DIALOG_WINDOW,0x110,DIALOG_WINDOW,0,this.controller,
      this.windowHost(detailHost)
    );
    this.opened=true;
    return true;
  }

  close():NativeItemDetailDialogSnapshot{
    if(this.finalized)return this.snapshot();
    if(!this.opened){
      this.finalize();
      return this.snapshot();
    }
    this.send(0x111,2,0);
    this.send(2,0,0);
    this.finalize();
    return this.snapshot();
  }

  snapshot():NativeItemDetailDialogSnapshot{
    return{
      messages:[...this.messages],
      events:[...this.events],
      origin:{...this.origin},
      controllerBound:this.controllerBound,
      endDialogResult:this.endDialogResult,
      destroyed:this.destroyed,
      finalized:this.finalized,
      vtable:this.readU32(0),
      imageVtable:this.readU32(0x2028),
      registryEntries:this.global.registry?.head?1:0
    };
  }

  private send(message:number,wParam:number,lParam:number):number{
    this.messages.push(message);
    return nativeMenuDialogWindowProc(
      DIALOG_WINDOW,message,wParam,lParam,this.controller,
      this.windowHost()
    );
  }

  private windowHost(detailHost?:NativeItemDetailHost){
    const objectHost={
      initializeCursor:(current:NativeMenuController)=>{
        this.events.push('initializeCursor');
        nativePositionModalNearCursor(
          current,this.global,this.ownerActivationHost()
        );
      },
      initialize:(current:NativeMenuController)=>{
        this.events.push('initialize');
        if(detailHost){
          nativeInitializeItemDetail(
            current,this.global,this.detailHost(detailHost)
          );
        }
      },
      destroy:(current:NativeMenuController)=>{
        this.events.push('destroy');
        nativeCloseTreasureDialog470036(
          this.closeState(),this.closeHost(current)
        );
        this.destroyed=true;
      },
      endDialog:(current:NativeMenuController)=>{
        this.events.push('endDialog');
        nativeCancelItemDialog(current,{
          invokeCallback:()=>{},
          endDialog:(_window,result)=>{
            this.endDialogResult=result;
          }
        });
      },
      updateBold:()=>this.events.push('updateBold'),
      base:(
        current:NativeMenuController,message:number,
        wParam:number,lParam:number
      )=>nativeDragMenuOwner(
        current,message,wParam,lParam,this.dragState,
        this.dragHost()
      ),
      notify:()=>{
        this.events.push('controlButtonColor');
        this.options.onDraw();
      },
      paint:()=>{
        this.events.push('dialogColor');
        this.options.onDraw();
      },
      ownerDraw:()=>{
        this.events.push('staticColor');
        this.options.onDraw();
      },
      refreshTemporarySurface:(window:unknown)=>{
        this.events.push(`refreshTemporarySurface:${String(window)}`);
        nativeRefreshTemporarySurface(
          {surface:0x15,mainWindow:MAIN_WINDOW},window,{
            setParent:()=>{},
            selectSurface:()=>{},
            setMode:()=>{},
            drawPanel:()=>{}
          }
        );
        this.options.onDraw();
      },
      refresh:(window:unknown)=>{
        this.events.push(`refresh:${String(window)}`);
        this.options.onDraw();
      }
    };
    return{
      ensureController:()=>this.controller,
      initializeController:(
        _controller:NativeMenuController,window:unknown,parameter:unknown
      )=>{
        this.events.push('initializeController');
        this.controllerBound=Number(window)===DIALOG_WINDOW
          &&parameter===this.controller;
      },
      controllerForWindow:()=>this.controller,
      dispatch:(
        current:NativeMenuController,message:number,
        wParam:number,lParam:number
      )=>nativeDispatchMenuObjectMessage(
        current,message,wParam,lParam,objectHost
      )
    };
  }

  private detailHost(detailHost:NativeItemDetailHost):NativeItemDetailHost{
    return{
      ...detailHost,
      showWindow:(window,command)=>{
        this.areaVisible.set(window,command!==0);
        detailHost.showWindow(window,command);
      }
    };
  }

  private ownerActivationHost(){
    return{
      updateCharBold:()=>{},
      parentWindow:(window:number)=>
        window===DIALOG_WINDOW?MAIN_WINDOW:0,
      threadWindows:()=>[],
      ownerParent:()=>MAIN_WINDOW,
      ownerForWindow:()=>undefined,
      ownerClassName:()=>'',
      resolveChild:()=>undefined,
      releaseChild:()=>{},
      isWindowEnabled:()=>true,
      enableWindow:()=>{},
      isWindow:()=>false,
      lookupMenuController:()=>undefined,
      isModalMenuController:()=>false,
      destroyOwnerBase:()=>{},
      freeOwner:()=>{},
      windowStyle:()=>0,
      windowVisible:()=>false,
      currentChild:()=>0,
      allocateOwnerNode:()=>({
        pointer:0,node:{bytes:new Uint8Array(0x18)}
      }),
      initializeOwnerNode:()=>{},
      ownerLifecycleGlobal:()=>this.global,
      scene:this.global,
      removeWindowController:()=>{},
      setWindowProc:()=>ORIGINAL_WINDOW_PROC,
      allocateRegistry:()=>({head:undefined}),
      initializeRegistry:()=>{},
      cursor:()=>undefined,
      setCursor:()=>undefined,
      cursorPosition:()=>({...this.options.cursor}),
      windowRect:()=>({
        left:this.origin.x,top:this.origin.y,
        right:this.origin.x+this.options.windowWidth,
        bottom:this.origin.y+this.options.windowHeight
      }),
      screenMetric:(index:number)=>index===0
        ?this.options.screenWidth:this.options.screenHeight,
      setWindowPosition:(
        _window:unknown,x:number,y:number
      )=>{
        this.origin={x,y};
      }
    } as unknown as Parameters<
      typeof nativePositionModalNearCursor
    >[2];
  }

  private dragHost(){
    return{
      getCapture:()=>this.capture,
      setCapture:(window:number)=>{this.capture=window;},
      releaseCapture:()=>{this.capture=0;},
      cursor:()=>undefined,
      setCursor:(cursor:unknown)=>cursor,
      clientToScreen:(_window:number,x:number,y:number)=>({
        x:this.origin.x+x,y:this.origin.y+y
      }),
      setWindowPosition:(
        _window:number,x:number,y:number
      )=>{
        this.origin={x,y};
        this.options.onDraw();
      },
      sendCommand:(window:number,value:number)=>
        this.send(0x111,value,window)
    };
  }

  private closeState():NativeTreasureDialogState{
    return{
      window:DIALOG_WINDOW,
      firstWindow:HITAREA_WINDOW,
      secondWindow:EFFAREA_WINDOW,
      mainWindow:MAIN_WINDOW,
      bindState:0,
      itemIndex:0,
      itemPointer:0,
      itemExtra:0
    };
  }

  private closeHost(current:NativeMenuController){
    return{
      moduleHandle:0,
      showWindow:(window:number,command:number)=>{
        this.areaVisible.set(window,command!==0);
      },
      setParent:()=>{},
      dialogItem:(_window:unknown,control:number)=>control,
      bindWindow:()=>{},
      moveText:()=>{},
      clientRect:()=>({left:0,top:0,right:0,bottom:0}),
      clientToScreen:()=>{},
      windowRect:()=>({left:0,top:0,right:0,bottom:0}),
      pointInRect:()=>false,
      captureWindow:()=>0,
      setCapture:()=>{},
      releaseCapture:()=>{},
      dispatchBase:()=>0,
      call:(address:string)=>{
        if(address==='46e9db'){
          nativeDestroyMenuOwnerController(
            current,this.global,this.ownerDestroyHost()
          );
        }
        return 0;
      }
    };
  }

  private ownerDestroyHost(){
    return{
      ownerForWindow:()=>undefined,
      ownerClassName:()=>'',
      resolveChild:()=>undefined,
      releaseChild:()=>{},
      isWindowEnabled:()=>true,
      enableWindow:()=>{},
      isWindow:()=>false,
      lookupMenuController:()=>undefined,
      isModalMenuController:()=>false,
      destroyOwnerBase:()=>{},
      freeOwner:()=>{},
      removeWindowController:()=>{},
      setWindowProc:()=>ORIGINAL_WINDOW_PROC,
      allocateRegistry:()=>({head:undefined}),
      initializeRegistry:()=>{},
      setVtable:()=>{},
      releaseExtra:()=>{},
      destroyExtension:()=>{},
      releaseRegistry:()=>{},
      destroyController:()=>{this.controllerBound=false;}
    } as unknown as Parameters<
      typeof nativeDestroyMenuOwnerController
    >[2];
  }

  private descriptorHost(){
    return{
      initializeBase:()=>{},
      initializeImage:()=>{},
      destroyImage:()=>{},
      destroyBase:()=>{}
    };
  }

  private lifecycleHost(){
    return{
      ...this.descriptorHost(),
      setVtable:()=>{},
      releaseExtra:()=>{},
      destroyExtension:()=>{},
      setWindowProc:()=>ORIGINAL_WINDOW_PROC,
      releaseRegistry:()=>{}
    };
  }

  private finalize(){
    if(this.finalized)return;
    this.finalized=true;
    nativeDestroyComposite4729c0(
      this.controller,this.global,this.lifecycleHost()
    );
    this.controller.bytes.fill(0);
    this.options.onClosed();
  }

  private readU32(offset:number):number{
    return new DataView(
      this.controller.bytes.buffer,
      this.controller.bytes.byteOffset,
      this.controller.bytes.byteLength
    ).getUint32(offset,true);
  }
}
