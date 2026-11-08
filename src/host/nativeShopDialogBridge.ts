import {
  nativeEquipmentControllerWindowProc
} from '../native/functions/miscUiControllers';
import {
  nativeEmbeddedItemDialog46cea9,
  nativeEmbeddedShopDialog46ce1c,
  nativeShopDialogProc46aa02,
  nativeShopDialogProc46b7ce,
  type NativeEmbeddedDialogState
} from '../native/functions/shopWindowProcs';
import {nativeSetRecordDword00_45f650}
  from '../native/functions/recordLeaves';
import {
  nativeSaveListDialogProc464a97
} from '../native/functions/uiWindowControllers';
import {
  nativeResetMenuListState
} from '../native/functions/listController';
import {
  nativeSaveListSelection
} from '../native/save/dialog';
import {
  nativeInitializeEquipmentDialog,type NativeEquipmentDialogState
} from '../native/functions/equipmentDialog';
import {
  nativeInitializeAlternateResultList,nativeInitializeResultListController,
  nativeSwitchAlternateEquipmentPage,nativeSwitchEquipmentPage
} from '../native/functions/equipmentWindowStates';
import {
  nativeDispatchCapturedMouseUp,nativeHideAndDetachWindow,
  nativeHitTestCaptureControls,nativeIncrementMfcCaptureCounter,
  nativeMeasureListControl
} from '../native/functions/mfcWindowState';
import {
  nativeDecrementTimer2c,nativeSceneSetDword04
} from '../native/functions/recordFields';
import type {NativeSoundState} from '../native/functions/sound';
import type {NativePopupEnableState}
  from '../native/functions/mfcWindowState';
import {
  nativeMoveEquipmentSelection,nativeUpdateEquipmentSelectionPreview
} from '../native/functions/equipmentSelection';
import {
  nativeSelectedItemAffordable,nativeSelectedItemAffordableAlt
} from '../native/functions/items';
import {
  nativeBeginMenuListMouseCapture
} from '../native/functions/listController';
import {
  nativeDrawEquipmentListItem
} from '../native/functions/ownerDraw';
import type {
  NativeEquipmentClassRecord,NativeItemAttribute
} from '../native/functions/attributes';
import {
  nativeOpenE5Container,type NativeE5Container
} from '../native/functions/e5Container';

export type NativeShopResource=327|328|329;

export interface NativeShopDialogBridgeOptions {
  itemRecordBytes?(itemId:number):Uint8Array;
  partyRecord?(index:number):{bytes:Uint8Array};
  characterRecord?(index:number):{bytes:Uint8Array};
  commonRecord?():{bytes:Uint8Array};
  equipmentItems?:readonly NativeItemAttribute[];
  equipmentClasses?:readonly NativeEquipmentClassRecord[];
  equipmentClassMove?(characterIndex:number):number;
  faceE5Bytes?:Uint8Array;
}

export interface NativeShopDialogSnapshot {
  resourceId:NativeShopResource;
  procedure:
    '0x0046CE1C'|'0x0046CEA9'|'0x0046CF36';
  initialized:boolean;
  controllerBound:boolean;
  closeRequested:boolean;
  closed:boolean;
  page:number;
  selectedRow:number;
  comboEnabled:boolean;
  equipmentCharacterIndex?:number;
  equipmentNotificationCount:number;
  messages:readonly number[];
  nativeCalls:readonly string[];
  controllerCallbacks:readonly NativeShopControllerCallback[];
  equipmentSlotCallbacks:readonly NativeShopEquipmentSlotCallback[];
}

export interface NativeShopControllerCallback {
  offset:number;
  args:readonly unknown[];
}

export interface NativeShopEquipmentSlotCallback {
  slot:0|8|12;
  args:readonly unknown[];
}

interface DialogRecord {
  bytes:Uint8Array;
}

interface EmbeddedDialogController {
  ownerWindow:unknown;
  primaryController:unknown;
  secondaryController:unknown;
  innerController:unknown;
  bytes:Uint8Array;
}

interface ShopListController extends DialogRecord {
  readonly listWindow:unknown;
  readonly imageList:unknown;
  readonly embeddedState:DialogRecord;
}

const WINDOW=0x00510000;
const PRIMARY_LIST=0x005105b1;
const SECONDARY_LIST=0x005103eb;
const TAB_CONTROL=0x00510405;

function readDword(record:DialogRecord,offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native shop dialog controller is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(offset,true);
}

function writeDword(record:DialogRecord,offset:number,value:number):void{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native shop dialog controller is truncated');
  }
  new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).setUint32(offset,value>>>0,true);
}

function createShopListController(
  vtable:number,listWindow:number
):ShopListController{
  const record=createListRecord(vtable);
  writeDword(record,0x10,listWindow);
  return record;
}

function createListRecord(vtable:number):ShopListController{
  const bytes=new Uint8Array(0x80);
  writeDword({bytes},0,vtable);
  return{
    bytes,
    get listWindow(){
      return readDword({bytes},0x10);
    },
    get imageList(){
      return readDword({bytes},0x0c);
    },
    get embeddedState(){
      return{bytes:bytes.subarray(0x40)};
    }
  };
}

function createPlaceholderFaceE5(){
  const size=64*80;
  const bytes=new Uint8Array(0x11c+size);
  const header=new DataView(bytes.buffer);
  header.setUint32(0x110,size,false);
  header.setUint32(0x114,size,false);
  header.setUint32(0x118,0x11c,false);
  return{bytes,dictionary:new Uint8Array(0x100)};
}

function createEquipmentState(
  rootWindow:number,enableWindow:(window:unknown,enabled:boolean)=>void
){
  const sound={
    bytes:new Uint8Array(2),stop:()=>{},play:()=>false,wait:()=>{}
  };
  const characterBytes=new Uint8Array(0x48);
  for(let slot=0;slot<3;slot++){
    characterBytes[0x2e+slot*3]=0xff;
  }
  const equipment={
    bytes:new Uint8Array(0xcc),
    dialog:rootWindow,
    statusWindow:0x00510001,
    character:{bytes:characterBytes},
    items:[],
    classes:Array.from({length:0x100},()=>({
      bytes:new Uint8Array(0x28)
    })),
    classMove:5,
    selectedSlot:0,
    currentItemId:0,
    tables:{
      itemRecord:()=>({bytes:new Uint8Array(0x19)}),
      characterRecord:()=>({bytes:characterBytes}),
      classGrowth:()=>1
    },
    controller:0,
    sound,
    resourceView:{limit:0,basePointer:0, mode:4},
    common:{bytes:new Uint8Array(0x2a8)},
    e5:createPlaceholderFaceE5(),
    graphics:{
      count:1,current:0,handles:[],width:[64],height:[80],
      flip:[0],bases:[0],baseAddress:0
    },
    draw:{
      currentSurface:0,deferred:false,surfaceWidth:[64],
      surfaceHeight:[80],dirty:{x:[0],y:[0],width:[0],height:[0]},
      drawModes:[0],drawMasks:[0],drawValues:[0],
      drawParametersA:[0],drawParametersB:[0]
    },
    blit:{
      currentSurface:0,originX:[0],originY:[0],
      clipRects:[{x:0,y:0,right:0,bottom:0}],
      drawModes:[7],drawValues:[0],strides:[64]
    },
    partyRecord:()=>({bytes:new Uint8Array(0x48)}),
    imageListRecord:{bytes:new Uint8Array(4)},
    popup:{
      bytes:new Uint8Array(0x2a8),statusWindow:0x00510002
    },
    popupHost:{
      dialogItem:(_window:unknown,control:number)=>control,
      clientRectInParent:()=>({
        left:0,top:0,right:0,bottom:0
      }),
      invalidate:()=>{},
      updateWindow:()=>{},
      enableWindow,
      showWindow:()=>{},
      sendMessage:()=>0
    },
    windowSubclass:{}
  };
  return{
    bytes:new Uint8Array(0x1000),
    rootWindow,
    ownerWindow:0,
    extension:{bytes:new Uint8Array(0x14)},
    equipment,
    measurement:{bytes:new Uint8Array(0x14)},
    hideDetach:{window:equipment.statusWindow,parent:0},
    ownerDraw:{
      equipment,
      initialized:true,
      drawItem:()=>({
        bytes:new Uint8Array(0x30),context:0
      }),
      tiles:[
        {bytes:new Uint8Array(0x38)},
        {bytes:new Uint8Array(0x38)}
      ],
      modeRecord:{bytes:new Uint8Array(4)},
      palette:{bytes:new Uint8Array(4)}
    }
  };
}

function createSoundStub():NativeSoundState{
  return{
    currentId:0xffffffff,busy:false,countFlag:0,
    play:()=>false,stop:()=>{},wait:()=>{}
  } as unknown as NativeSoundState;
}

function createPageState(
  enableWindow:(window:unknown,enabled:boolean)=>void
){
  const bytes=new Uint8Array(0x1000);
  return{
    bytes,
    sound:createSoundStub(),
    popup:{
      bytes:new Uint8Array(0x2a8),statusWindow:0x00510002
    } satisfies NativePopupEnableState,
    popupHost:{
      dialogItem:(_window:unknown,control:number)=>control,
      clientRectInParent:()=>({
        left:0,top:0,right:0,bottom:0
      }),
      invalidate:()=>{},
      updateWindow:()=>{},
      enableWindow,
      showWindow:()=>{},
      sendMessage:()=>0
    }
  };
}

/**
 * Browser host bridge for the three native modal procedures around shop
 * resources 327/328/329. Gameplay remains in the registered native code; this
 * host only supplies window handles, message delivery and presentation sinks.
 */
export class NativeShopDialogBridge {
  readonly resourceId:NativeShopResource;
  readonly window=WINDOW;
  private readonly messages:number[]=[];
  private readonly embeddedState:NativeEmbeddedDialogState={controller:0};
  private readonly controller:EmbeddedDialogController={
    ownerWindow:0,
    primaryController:createShopListController(0x00487288,PRIMARY_LIST),
    secondaryController:createShopListController(0x00487348,SECONDARY_LIST),
    innerController:'inner',
    bytes:new Uint8Array(0x2000)
  };
  private readonly equipmentGlobal:{
    controller?:DialogRecord;
  }={};
  private readonly controlEnabled=new Map<number,boolean>();
  private readonly equipmentState=createEquipmentState(
    WINDOW,(window,enabled)=>this.setControlEnabled(window,enabled)
  );
  private readonly pageState=createPageState(
    (window,enabled)=>this.setControlEnabled(window,enabled)
  );
  private controllerBound=false;
  private closeRequested=false;
  private closed=false;
  private page=0;
  private selectedRow=0;
  private readonly listMessages:number[]=[];
  private readonly nativeCalls:string[]=[];
  private readonly controllerCallbacks:NativeShopControllerCallback[]=[];
  private readonly equipmentSlotCallbacks:NativeShopEquipmentSlotCallback[]=[];
  private readonly listRowValues=Uint32Array.from(
    {length:256},(_,index)=>index
  );
  private readonly itemRecordBytes:(itemId:number)=>Uint8Array;
  private readonly equipmentClassMove?:(characterIndex:number)=>number;
  private rowItemIds:number[]=[];
  private money=0;
  private equipmentCaptureWindow:unknown=0;
  private readonly partyCandidates:number[]=[];
  private selectedComboIndex=0;
  private equipmentNotificationCount=0;

  constructor(
    resourceId:NativeShopResource,
    options:NativeShopDialogBridgeOptions={}
  ){
    this.resourceId=resourceId;
    this.itemRecordBytes=options.itemRecordBytes
      ??(()=>new Uint8Array(0x19));
    this.equipmentClassMove=options.equipmentClassMove;
    const equipment=
      this.equipmentState.equipment as unknown as NativeEquipmentDialogState;
    if(options.partyRecord)equipment.partyRecord=options.partyRecord;
    if(options.characterRecord){
      equipment.tables.characterRecord=options.characterRecord;
    }
    if(options.commonRecord)equipment.common=options.commonRecord();
    if(options.equipmentItems)equipment.items=options.equipmentItems;
    if(options.equipmentClasses)equipment.classes=options.equipmentClasses;
    if(options.faceE5Bytes){
      const face={bytes:new Uint8Array(),dictionary:new Uint8Array()};
      nativeOpenE5Container(face,'Face.e5',{
        load:()=>options.faceE5Bytes
      });
      equipment.e5=face;
    }
    this.controller.innerController=this.equipmentState.equipment;
    const data=new DataView(
      this.pageState.bytes.buffer,
      this.pageState.bytes.byteOffset,
      this.pageState.bytes.byteLength
    );
    data.setUint32(0,WINDOW,true);
    data.setUint32(0x1c,0x00510003,true);
    data.setUint32(0xf0,0x00510004,true);
    data.setUint32(0x6b0,0x00510005,true);
  }

  setRows(itemIds:readonly number[],money:number):void{
    this.rowItemIds=[...itemIds];
    this.money=money>>>0;
  }

  private setControlEnabled(window:unknown,enabled:boolean):void{
    this.controlEnabled.set(Number(window)>>>0,enabled);
  }

  isWindowEnabled(window:unknown):boolean{
    return this.controlEnabled.get(Number(window)>>>0)??true;
  }

  nativeRowAffordable(index:number,secondary=false):boolean{
    const row=this.rowItemIds[index];
    if(row===undefined)return false;
    const host=this.itemQueryHost();
    return (secondary
      ?nativeSelectedItemAffordableAlt
      :nativeSelectedItemAffordable)(index,host);
  }

  get procedure():NativeShopDialogSnapshot['procedure']{
    return this.resourceId===327?'0x0046CE1C'
      :this.resourceId===329?'0x0046CEA9':'0x0046CF36';
  }

  open():NativeShopDialogSnapshot{
    if(this.closed)throw new Error('Native shop dialog is already closed');
    if(this.messages.length!==0)return this.snapshot();
    this.send(0x110,0,this.resourceId===328
      ?this.equipmentState
      :this.controller);
    return this.snapshot();
  }

  notifyPage(page:number):number{
    if(this.closed)return 0;
    this.page=page&255;
    return this.send(0x4e,0,{
      hwndFrom:TAB_CONTROL,
      idFrom:0,
      code:-0x227
    });
  }

  notifyListSelection(listControlId:number,index:number):number{
    if(this.closed)return 0;
    const listWindow=listControlId===0x3eb?SECONDARY_LIST:PRIMARY_LIST;
    this.selectedRow=index|0;
    return this.send(0x4e,0,{
      hwndFrom:listWindow,idFrom:listWindow,code:-0x65,item:index|0
    });
  }

  notifyEquipmentNotification(wParam:number,lParam:unknown):number{
    if(this.closed||this.resourceId!==328)return 0;
    return this.send(0x138,wParam,lParam);
  }

  /** Deliver the native CBN_SELCHANGE caused by control 1098. */
  notifyEquipmentCharacter(characterIndex:number):number{
    const position=this.partyCandidates.indexOf(characterIndex);
    if(position<0)return 0;
    this.selectedComboIndex=position;
    this.selectEquipmentCharacter(characterIndex);
    this.equipmentNotificationCount++;
    return this.notifyEquipmentNotification(
      (1<<16)|0x44a,0x44a
    );
  }

  notifyEquipmentMouseButton(message:0x200|0x202|0x205):number{
    if(this.closed||this.resourceId!==328)return 0;
    this.equipmentCaptureWindow=this.window;
    const result=this.send(message,0,0);
    this.equipmentCaptureWindow=0;
    return result;
  }

  close():NativeShopDialogSnapshot{
    if(this.closed)return this.snapshot();
    if(this.messages.length===0)this.open();
    this.closeRequested=true;
    this.send(0x111,2,0);
    if(!this.closed)this.send(2,0,0);
    return this.snapshot();
  }

  snapshot():NativeShopDialogSnapshot{
    return{
      resourceId:this.resourceId,
      procedure:this.procedure,
      initialized:this.messages.includes(0x110),
      controllerBound:this.controllerBound,
      closeRequested:this.closeRequested,
      closed:this.closed,
      page:this.page,
      selectedRow:this.selectedRow,
      comboEnabled:this.isWindowEnabled(1098),
      equipmentCharacterIndex:this.partyCandidates[this.selectedComboIndex],
      equipmentNotificationCount:this.equipmentNotificationCount,
      messages:[...this.messages],
      nativeCalls:[...this.nativeCalls],
      controllerCallbacks:this.controllerCallbacks.map(row=>({
        offset:row.offset,args:[...row.args]
      })),
      equipmentSlotCallbacks:this.equipmentSlotCallbacks.map(row=>({
        slot:row.slot,args:[...row.args]
      }))
    };
  }

  private send(message:number,wParam:number,lParam:unknown):number{
    this.messages.push(message);
    let result:number;
    if(this.resourceId===328){
      result=nativeEquipmentControllerWindowProc(
        this.equipmentGlobal,this.window,message,wParam,
        lParam as number,this.equipmentHost()
      );
    }else{
      const embeddedHost={
        bind:(controller:unknown,window:unknown)=>{
          if(controller){
            nativeSetRecordDword00_45f650(
              controller as DialogRecord,
              Number(window)>>>0
            );
          }
          this.controllerBound=Boolean(controller)
            &&Number(window)!==0;
        },
        call:(address:string,...args:unknown[])=>{
          if(address==='46aa02'){
            return nativeShopDialogProc46aa02(
              args[0] as EmbeddedDialogController,
              args[1],Number(args[2])>>>0,
              Number(args[3])||0,args[4],this.shopDialogHost()
            );
          }
          if(address==='46b7ce'){
            return nativeShopDialogProc46b7ce(
              args[0] as EmbeddedDialogController,
              args[1],Number(args[2])>>>0,
              Number(args[3])||0,args[4],this.shopDialogHost()
            );
          }
          return this.dialogCall(address,...args);
        }
      };
      result=this.resourceId===327
        ?nativeEmbeddedShopDialog46ce1c(
          this.embeddedState,this.window,message,wParam,lParam,embeddedHost
        )
        :nativeEmbeddedItemDialog46cea9(
          this.embeddedState,this.window,message,wParam,lParam,embeddedHost
        );
    }
    if(this.resourceId===328){
      this.controllerBound=this.equipmentGlobal.controller!==undefined
        &&readDword(
          (this.equipmentGlobal.controller as DialogRecord)
            ??{bytes:new Uint8Array(4)},0
        )!==0;
    }
    if(message===2)this.closed=true;
    return result;
  }

  private shopDialogHost(){
    return{
      dispatch:(
        controller:unknown,message:number,
        wParam:unknown,lParam:unknown
      )=>this.dispatchShopList(controller,message,wParam,lParam),
      controllerCallback:(
        _offset:number,..._args:unknown[]
      )=>0,
      captureWindow:()=>this.window,
      releaseCapture:()=>{},
      endDialog:()=>{this.closeRequested=true;},
      sendMessage:(
        _window:unknown,message:number,_wParam:number,_lParam:unknown
      )=>message===0x130b?this.page:0,
      notification:(lParam:unknown)=>{
        const value=lParam as {
          hwndFrom:unknown;code:number;item?:number;
        };
        return value;
      },
      call:(address:string,...args:unknown[])=>
        this.dialogCall(address,...args)
    };
  }

  private dispatchShopList(
    controller:unknown,message:number,wParam:unknown,lParam:unknown
  ):number{
    if(typeof controller!=='object'||controller===null){
      return 0;
    }
    const listController=controller as ShopListController;
    if(!listController.bytes)return 0;
    this.listMessages.push(message);
    const selected=listController.listWindow===SECONDARY_LIST
      ?SECONDARY_LIST:PRIMARY_LIST;
    const host={
      notification:(value:unknown)=>value as {
        hwndFrom:unknown;code:number;item:number;
      },
      getDlgCode:()=>0,
      dialogItem:()=>selected,
      controllerCallback:(offset:number,...args:unknown[])=>{
        this.controllerCallbacks.push({offset,args:[...args]});
        if(offset===0x20){
          return this.nativeRowAffordable(
            Number(args[0]??-1),
            listController.listWindow===SECONDARY_LIST
          )?1:0;
        }
        if(offset===0x10){
          return this.selectedRow;
        }
        if(offset===0x34){
          this.selectedRow=Number(args[0]??-1)|0;
          return 0;
        }
        if(offset===0x38){
          this.selectedRow=-1;
          return 0;
        }
        if(offset===0x30){
          this.selectedRow=Number(args[0]??-1)|0;
          return 0;
        }
        if(offset===0x44){
          nativeResetMenuListState(listController,{free:()=>{}});
          return 0;
        }
        if(offset===0x3c){
          const index=Number(args[0]??0)|0;
          if(index>=0&&index<this.listRowValues.length){
            nativeSaveListSelection(
              listController,index,this.listRowValues,
              (_window,message)=>{
                this.listMessages.push(message);
              }
            );
          }
          return 0;
        }
        // Slot 0x28 and the base-window paint/erase slots (0x40, 8, 0x48,
        // 0x4C, 0x50) are notification/presentation sinks in the original
        // controller vtable and do not mutate selection state.
        return 0;
      },
      onItemSelected:(item:number)=>{this.selectedRow=item|0;},
      sendMessage:(
        _window:unknown,childMessage:number,...args:unknown[]
      )=>{
        if(childMessage===0x102c){
          return Number(args[0])===this.selectedRow?1:0;
        }
        if(childMessage===0x1004)return 0;
        return 0;
      },
      call:(address:string,...args:unknown[])=>{
        if(address==='472880'){
          writeDword(listController,0x0c,Number(args[1])>>>0);
        }else if(address==='4728a0'){
          writeDword(listController,0x10,Number(args[1])>>>0);
        }
        return 0;
      }
    };
    return nativeSaveListDialogProc464a97(
      listController,this.window,message,wParam,lParam,host
    );
  }

  private dialogCall(address:string,..._args:unknown[]):number{
    this.nativeCalls.push(address);
    if(address==='46aeb8'||address==='46b931'){
      const state={
        rootWindow:WINDOW,
        ownerWindow:WINDOW,
        extension:{
          window:0,oldWindowProc:0,controller:this.controller
        },
        windowSubclass:{}
      };
      const config={money:0,byte6:0,byte12:0};
      const host={
        centerWindowHost:()=>({
          windowRect:()=>({
            left:0,top:0,right:486,bottom:360
          }),
          isVisible:()=>true,
          isIconic:()=>false,
          workArea:()=>({
            left:0,top:0,right:640,bottom:480
          }),
          setWindowPosition:()=>{}
        }),
        dialogItem:(_window:unknown,control:number)=>control,
        setDlgItemInt:()=>true,
        allocateRegistry:()=>({head:undefined}),
        initializeRegistry:()=>{},
        setWindowProc:()=>0,
        sendMessage:(
          _window:number,_message:number,_wParam:number,_lParam:number
        )=>0,
        imageList:()=>0,
        columnLabels:()=>[new Uint8Array(),new Uint8Array()],
        setColumn:()=>{},
        childRect:()=>({left:0,top:0,right:100,bottom:100}),
        setItemRect:()=>{},
        dialogBaseUnits:()=>({x:8,y:16}),
        isWindow:()=>true,
        resizeControl:()=>{}
      };
      if(address==='46aeb8'){
        nativeInitializeResultListController(
          state,config,
          host as unknown as Parameters<
            typeof nativeInitializeResultListController
          >[2]
        );
      }else{
        nativeInitializeAlternateResultList(
          state,config,
          host as unknown as Parameters<
            typeof nativeInitializeAlternateResultList
          >[2]
        );
      }
      return 0;
    }
    if(address==='46a7e8'){
      return nativeBeginMenuListMouseCapture(
        this.equipmentState.equipment as Parameters<
          typeof nativeBeginMenuListMouseCapture
        >[0],
        _args[1],
        Number(_args[2]??0),
        this.equipmentHost() as unknown as Parameters<
          typeof nativeBeginMenuListMouseCapture
        >[3]
      );
    }
    if(address==='46a1a3'){
      return nativeDrawEquipmentListItem(
        this.equipmentState.ownerDraw as unknown as Parameters<
          typeof nativeDrawEquipmentListItem
        >[0],
        (
          this.equipmentState.ownerDraw.drawItem as
            (address:number)=>ReturnType<
              typeof this.equipmentState.ownerDraw.drawItem
            >
        )(Number(_args[1])>>>0),
        this.equipmentHost() as unknown as Parameters<
          typeof nativeDrawEquipmentListItem
        >[2]
      );
    }
    if(address==='46a118'){
      return nativeMeasureListControl(
        this.equipmentState.equipment,Number(_args[1])>>>0,
        this.equipmentState.measurement,
        this.equipmentHost() as unknown as Parameters<
          typeof nativeMeasureListControl
        >[3]
      )?1:0;
    }
    if(address==='469adc'){
      nativeMoveEquipmentSelection(
        this.equipmentState.equipment as unknown as Parameters<
          typeof nativeMoveEquipmentSelection
        >[0],
        Number(_args[1])|0,
        this.equipmentHost() as unknown as Parameters<
          typeof nativeMoveEquipmentSelection
        >[2]
      );
      return 0;
    }
    if(address==='469ecb'){
      nativeUpdateEquipmentSelectionPreview(
        this.equipmentState.equipment as unknown as Parameters<
          typeof nativeUpdateEquipmentSelectionPreview
        >[0],
        Number(_args[1])|0,_args[2],
        this.equipmentHost() as unknown as Parameters<
          typeof nativeUpdateEquipmentSelectionPreview
        >[3]
      );
      return 0;
    }
    if(address==='46a852'){
      return nativeDispatchCapturedMouseUp(
        this.equipmentState.equipment,
        this.equipmentHost() as unknown as Parameters<
          typeof nativeDispatchCapturedMouseUp
        >[1]
      );
    }
    if(address==='46a72e'){
      const equipment=this.equipmentState.equipment;
      const counter={
        captureWindow:readDword({bytes:equipment.bytes},4),
        get counter(){
          return readDword({bytes:equipment.bytes},0x2c);
        },
        set counter(value:number){
          writeDword({bytes:equipment.bytes},0x2c,value);
        }
      };
      nativeIncrementMfcCaptureCounter(
        counter,
        this.equipmentHost() as unknown as Parameters<
          typeof nativeIncrementMfcCaptureCounter
        >[1]
      );
      return 0;
    }
    if(address==='469b7e'){
      return nativeHitTestCaptureControls(
        this.equipmentState.equipment,
        this.equipmentHost() as unknown as Parameters<
          typeof nativeHitTestCaptureControls
        >[1]
      );
    }
    if(address==='46a75c'){
      return nativeDecrementTimer2c(this.equipmentState.equipment);
    }
    if(address==='469c60'){
      nativeInitializeEquipmentDialog(
        this.equipmentState.equipment as unknown as Parameters<
          typeof nativeInitializeEquipmentDialog
        >[0],
        this.equipmentHost() as unknown as Parameters<
          typeof nativeInitializeEquipmentDialog
        >[1]
      );
      return 0;
    }
    if(address==='44f960'){
      nativeSceneSetDword04(
        _args[0] as {bytes:Uint8Array},Number(_args[1])>>>0
      );
      return 0;
    }
    if(address==='46af6e'){
      const page=Number(_args[1]??0)&255;
      nativeSwitchEquipmentPage(
        this.pageState as unknown as Parameters<
          typeof nativeSwitchEquipmentPage
        >[0],
        page,
        this.equipmentHost() as unknown as Parameters<
          typeof nativeSwitchEquipmentPage
        >[2]
      );
      this.page=page;
      return 0;
    }
    if(address==='46b9dc'){
      const page=Number(_args[1]??0)&255;
      nativeSwitchAlternateEquipmentPage(
        this.pageState as unknown as Parameters<
          typeof nativeSwitchAlternateEquipmentPage
        >[0],
        page,
        this.equipmentHost() as unknown as Parameters<
          typeof nativeSwitchAlternateEquipmentPage
        >[2]
      );
      this.page=page;
      return 0;
    }
    if(address==='469e77'){
      nativeHideAndDetachWindow(
        this.equipmentState.hideDetach,
        this.equipmentHost() as unknown as Parameters<
          typeof nativeHideAndDetachWindow
        >[1]
      );
      return 0;
    }
    return 0;
  }

  private itemQueryHost(){
    return{
      send:(message:number,_wParam:number,state:Int32Array)=>{
        if(message!==0x1005)return 0;
        state[3]=_wParam;
        return 1;
      },
      resolveEntry:(pointer:number)=>{
        const bytes=new Uint8Array(8);
        const itemId=this.rowItemIds[pointer];
        if(itemId===undefined)return{bytes};
        bytes[0]=itemId&0xff;
        bytes[1]=1;
        new DataView(bytes.buffer).setUint32(4,1,true);
        return{bytes};
      },
      itemRecord:(itemId:number)=>({
        bytes:this.itemRecordBytes(itemId)
      }),
      accountLimit:()=>this.money
    };
  }

  private equipmentHost(){
    const root=this.equipmentState.rootWindow;
    const call=()=>0;
    const host:Record<string,unknown>={
      callBaseProcedure:()=>0,
      invokeEquipmentSlot0:(wParam:number,lParam:number)=>{
        this.equipmentSlotCallbacks.push({
          slot:0,args:[wParam,lParam]
        });
        const notification=lParam as unknown as {
          code?:number;item?:number;
        };
        if(
          notification?.code===-0x65
          &&typeof notification.item==='number'
        )this.selectedRow=notification.item|0;
      },
      invokeEquipmentSlot8:(value:number)=>{
        this.equipmentSlotCallbacks.push({slot:8,args:[value]});
      },
      invokeEquipmentSlot12:(value:number)=>{
        this.equipmentSlotCallbacks.push({slot:12,args:[value]});
      },
      endDialog:()=>{this.closeRequested=true;},
      captureWindow:()=>this.equipmentCaptureWindow,
      releaseCapture:()=>{this.equipmentCaptureWindow=0;},
      focusedWindow:()=>0,
      windowStyle:()=>0,
      parentWindow:()=>0,
      modalOwner:()=>0,
      setCapture:(window:unknown)=>{this.equipmentCaptureWindow=window;},
      invokeCaptureSlot4:()=>{},
      cursorPosition:()=>({x:0,y:0}),
      windowFromPoint:()=>0,
      isWindowEnabled:(window:unknown)=>this.isWindowEnabled(window),
      windowRectPixels:()=>({
        left:0,top:0,right:606,bottom:377
      }),
      pointInRect:()=>false,
      getContext:()=>0,
      releaseContext:()=>{},
      verticalResolution:()=>96,
      refresh:()=>{},
      drawSurfaceFrame:()=>{},
      setInk:()=>{},
      call,
      dialogItem:(_window:unknown,id:number)=>id,
      getInteger:()=>({value:0,success:false}),
      setInteger:()=>false,
      windowText:()=>'',
      textBytes:()=>0,
      textAt:()=>'',
      bytesAt:()=>new Uint8Array(),
      formatText:()=>new Uint8Array(),
      setWindowText:()=>true,
      setWindowTextBytes:()=>true,
      redrawWindow:()=>{},
      enableWindow:(window:unknown,enabled:boolean)=>
        this.setControlEnabled(window,enabled),
      sendMessage:(
        window:unknown,message:number,wParam:number,lParam:unknown
      )=>{
        if(window!==0x44a)return 0;
        if(message===0x143){
          const characterIndex=Number(
            (lParam as {unitIndex?:number}|undefined)?.unitIndex
          );
          if(Number.isInteger(characterIndex)){
            this.partyCandidates.push(characterIndex);
          }
          return Math.max(0,this.partyCandidates.length-1);
        }
        if(message===0x146)return this.partyCandidates.length;
        if(message===0x147)return this.selectedComboIndex;
        if(message===0x148){
          const characterIndex=this.partyCandidates[wParam];
          return characterIndex===undefined
            ?0xffffffff:0x004a1b68+characterIndex*0x48;
        }
        if(message===0x14e){
          this.selectedComboIndex=Math.max(
            0,Math.min(this.partyCandidates.length-1,wParam)
          );
          const characterIndex=this.partyCandidates[this.selectedComboIndex];
          if(characterIndex!==undefined)this.selectEquipmentCharacter(
            characterIndex
          );
          return 0;
        }
        return 0;
      },
      allocate:()=>0,
      writeBytes:()=>{},
      lockSurface:()=>0,
      surfaceBytes:()=>new Uint8Array(),
      surfaceOffset:()=>0,
      flush:()=>{},
      setParent:()=>{},
      setWindowPos:()=>{},
      moveWindow:()=>{},
      getDC:()=>0,
      deviceCaps:()=>96,
      mulDiv:(value:number,numerator:number,denominator:number)=>
        Math.trunc(value*numerator/denominator),
      releaseDC:()=>{},
      showWindow:()=>{},
      isWindowVisible:()=>true,
      invalidateControl:()=>{},
      updateWindow:()=>{},
      allocateRegistry:()=>({}),
      initializeRegistry:()=>{},
      setWindowProc:()=>0,
      allocateNode:()=>undefined,
      iconSize:()=>({width:16,height:18,success:true}),
      clientRect:()=>({left:0,top:0,right:64,bottom:80}),
      parent:()=>root,
      clientToScreen:()=>true,
      screenToClient:()=>true,
      invalidateWindow:()=>{},
      invokeControllerSlot54:()=>{},
      invokeExtensionSlot28:()=>{},
      windowRect:()=>({left:0,top:0,right:606,bottom:377}),
      isIconic:()=>false,
      workArea:()=>({left:0,top:0,right:1920,bottom:1080}),
      centerWindowPosition:()=>{},
      ownerDrawHost:()=>({
        dialogItem:()=>root,
        sendMessage:()=>0,
        cursorPosition:()=>({x:0,y:0}),
        isWindowEnabled:()=>true,
        pointInRect:()=>false
      })
    };
    host.equipmentWindowProcHost=()=>host;
    return host as unknown as Parameters<
      typeof nativeEquipmentControllerWindowProc
    >[5];
  }

  private selectEquipmentCharacter(characterIndex:number):void{
    const equipment=this.equipmentState.equipment as unknown as
      NativeEquipmentDialogState;
    const character=equipment.tables.characterRecord(
      characterIndex
    );
    equipment.character=character;
    equipment.classMove=this.equipmentClassMove?.(characterIndex)??0;
  }
}
