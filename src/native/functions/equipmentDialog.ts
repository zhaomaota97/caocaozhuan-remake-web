import {defineNativeFunction} from '../registry';
import {
  nativeUpdateEquipmentSelectionPreview,
  type NativeEquipmentSelectionHost,type NativeEquipmentSelectionState
} from './equipmentSelection';
import {
  nativeBindWindowController,
  type NativeWindowControllerRegistry,type NativeWindowSubclassGlobal,
  type NativeWindowSubclassState
} from './windowSubclass';
import {
  nativeSetImageList,type NativeImageControlHost
} from './imageControl';
import {
  nativeReadFirstDwordActor
} from './miscNativeFunctions';
import {nativePartyAvailable} from '../script/partySelectionCommand';
import {
  nativeCenterWindow,nativeChildClientRect,
  type NativeCenterWindowHost,type NativeChildRectHost,type NativeRectValue
} from './toolbarControl';
import {
  nativeSetRecordDword0c,nativeSetRecordDword10,type NativeLeafRecord
} from './recordLeaves';
import {nativeSceneSetDword04} from './recordFields';

export interface NativeEquipmentDialogState
  extends NativeEquipmentSelectionState {
  partyRecord(index:number):NativeLeafRecord;
  imageListRecord:NativeLeafRecord;
  windowSubclass:NativeWindowSubclassGlobal;
}

export interface NativeEquipmentDialogHost
  extends NativeEquipmentSelectionHost {
  setParent(window:unknown,parent:unknown):void;
  setWindowPos(
    window:unknown,insertAfter:unknown,x:number,y:number,
    width:number,height:number,flags:number
  ):void;
  moveWindow(
    window:unknown,x:number,y:number,
    width:number,height:number,repaint:boolean
  ):void;
  getDC(window:unknown):unknown;
  deviceCaps(dc:unknown,index:number):number;
  mulDiv(value:number,numerator:number,denominator:number):number;
  releaseDC(window:unknown,dc:unknown):void;
  allocateRegistry():NativeWindowControllerRegistry;
  initializeRegistry(registry:NativeWindowControllerRegistry):void;
  setWindowProc(window:number,procedure:number):number;
  bind?(
    registry:NativeWindowControllerRegistry,window:number,controller:unknown
  ):void;
}

function readDword(record:{bytes:Uint8Array},offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native equipment image record is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(offset,true);
}

function writeDword(
  record:{bytes:Uint8Array},offset:number,value:number
):void{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native equipment image record is truncated');
  }
  new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).setUint32(offset,value>>>0,true);
}

function imageSubclassState(
  record:{bytes:Uint8Array}
):NativeWindowSubclassState{
  return {
    get window(){return readDword(record,8);},
    set window(value:number){writeDword(record,8,value);},
    get oldWindowProc(){return readDword(record,4);},
    set oldWindowProc(value:number){writeDword(record,4,value);},
    controller:record
  };
}

const equipmentImageControls=[0x582,0x583,0x584] as const;

/**
 * Original 0x469C60 equipment-dialog initialization. Three image controls
 * are subclassed and assigned the shared image list, the portrait status
 * window is centered at 64x80, all available party records are inserted in
 * native order, then row selection/height refresh runs.
 */
export const nativeInitializeEquipmentDialog=defineNativeFunction(
  {
    address:'0x00469C60',name:'FUN_00469c60',
    evidence:'docs/native-main/pseudocode/00469c60.c'
  },
  (
    state:NativeEquipmentDialogState,host:NativeEquipmentDialogHost
  ):void=>{
    if(state.bytes.length<0xcc){
      throw new RangeError('Native equipment-dialog state is truncated');
    }
    const imageList=nativeReadFirstDwordActor(state.imageListRecord);
    const imageHost:NativeImageControlHost={
      iconSize:host.iconSize,
      setWindowPosition:host.setWindowPosition,
      isWindowVisible:host.isWindowVisible,
      invalidateRect:host.invalidateControl,
      updateWindow:window=>host.updateWindow(window)
    };
    for(let slot=0;slot<3;slot++){
      const record={
        bytes:state.bytes.subarray(
          0x90+slot*0x14,0x90+(slot+1)*0x14
        )
      };
      const control=host.dialogItem(
        state.dialog,equipmentImageControls[slot]!
      ) as number;
      nativeBindWindowController(
        state.windowSubclass,imageSubclassState(record),control,host
      );
      nativeSetImageList(record,imageList,imageHost);
    }
    const portraitParent=host.dialogItem(state.dialog,0x434) as number;
    host.setParent(state.statusWindow,portraitParent);
    const rect=nativeChildClientRect(
      portraitParent,host as NativeChildRectHost
    );
    const x=Math.trunc(
      ((rect.rect.left-2+rect.rect.right)-64)/2
    );
    const y=Math.trunc(
      ((rect.rect.top-2+rect.rect.bottom)-80)/2
    );
    host.setWindowPos(
      portraitParent,0,x,y,66,82,0x0c
    );
    host.moveWindow(state.statusWindow,0,0,64,80,false);
    host.showWindow(state.statusWindow,5);
    const list=host.dialogItem(state.dialog,0x44a);
    for(let index=0;index<0xae;index++){
      const party=state.partyRecord(index);
      if(nativePartyAvailable({byte2a:party.bytes[0x2a]??0})){
        host.sendMessage(list,0x143,0,{
          unitIndex:index,address:0x004a1b68+index*0x48
        });
      }
    }
    host.sendMessage(list,0x14e,0,0);
    nativeUpdateEquipmentSelectionPreview(state,9,undefined,host);
    const dc=host.getDC(list);
    const height=host.mulDiv(
      9,host.deviceCaps(dc,0x5a),0x48
    )+2;
    host.sendMessage(list,0x153,0xffffffff,height);
    host.releaseDC(list,dc);
  }
);

export interface NativeEquipmentDialogControllerState {
  rootWindow:number;
  ownerWindow:number;
  extension:NativeLeafRecord;
  equipment:NativeEquipmentDialogState;
}

export interface NativeEquipmentDialogControllerHost
  extends NativeEquipmentDialogHost {
  invokeExtensionSlot28(extension:NativeLeafRecord):void;
  windowRect(window:number):NativeRectValue;
  isIconic(window:number):boolean;
  workArea():NativeRectValue;
  centerWindowPosition(
    window:number,x:number,y:number,flags:number
  ):void;
}

/**
 * Original 0x46C43A equipment dialog controller initialization. The embedded
 * extension receives the dialog and control 0x5B1 before its +0x28 virtual
 * call; the equipment state then receives the dialog, initializes and centers
 * the root window against its owner.
 */
export const nativeInitializeEquipmentDialogController=defineNativeFunction(
  {
    address:'0x0046C43A',name:'FUN_0046c43a',
    evidence:'docs/native-main/pseudocode/0046c43a.c'
  },
  (
    state:NativeEquipmentDialogControllerState,
    host:NativeEquipmentDialogControllerHost
  ):void=>{
    nativeSetRecordDword0c(state.extension,state.rootWindow);
    const control=host.dialogItem(state.rootWindow,0x5b1);
    nativeSetRecordDword10(
      state.extension,Number(control)>>>0
    );
    host.invokeExtensionSlot28(state.extension);
    nativeSceneSetDword04(
      {bytes:state.equipment.bytes},state.rootWindow
    );
    nativeInitializeEquipmentDialog(state.equipment,host);
    const centerHost:NativeCenterWindowHost={
      windowRect:host.windowRect,
      isVisible:host.isWindowVisible,
      isIconic:host.isIconic,
      workArea:host.workArea,
      setWindowPosition:host.centerWindowPosition
    };
    nativeCenterWindow(
      state.rootWindow,state.ownerWindow,centerHost
    );
  }
);
