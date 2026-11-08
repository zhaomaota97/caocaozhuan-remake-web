import {defineNativeFunction} from '../registry';
import {
  nativeDialogDword14,nativeDialogDword18,nativeDialogDword3c,
  nativeDialogDword40,nativeDialogDword04b,nativeDialogDword08b,
  nativeDialogSetByte04,nativeConfigByte04,nativeActorByte2c,
  nativeWindowDword14,
  type NativeRecord
} from './recordFields';
import {
  nativeActorIndexedByte11,nativeReadFirstDwordActor
} from './miscNativeFunctions';
import {
  nativeSetRecordDwords00_04,nativeSetRecordDwords00_04_08,
  nativeFormatUnitName,type NativeLeafRecord
} from './recordLeaves';
import {nativeOpenMenuDialog} from './menuDialog';
import {
  nativeAdvanceMapPosition,nativeMapOccupancyAt
} from './movement';
import {
  nativeHasEquipmentCategory
} from './equipment';
import {
  nativeInstallStrategyListColumns,nativeLayoutStrategyPopup,
  type NativeStrategyPopupGeometryInput,type NativeStrategyPopupLayout,
  type NativeStrategyPopupLayoutInput
} from './effectTable';
import {nativeCharacterMaxMp} from './growth';
import {
  nativeFormatObjectUnitName,nativeQueryObjectClass
} from './wrapperFunctions';
import type {NativeItemAttribute} from './attributes';
import {
  nativeChangeToolbarBitmap,nativeSetSelectedCommand,
  type NativeCommandSelectionState,type NativeToolbarStateHost
} from './toolbarControl';
import commandTable from '../../../data/mappings/native-effect-learning-table.json';

const NATIVE_COMMAND_TABLE=Uint8Array.from(
  globalThis.atob(commandTable.bytesBase64),
  value=>value.charCodeAt(0)
);
const NATIVE_COMMAND_RECORD_SIZE=commandTable.recordSize;

function nativeCommandRequirement(command:number,classId:number):number{
  const offset=(command&0xff)*NATIVE_COMMAND_RECORD_SIZE;
  return nativeActorIndexedByte11(
    {bytes:NATIVE_COMMAND_TABLE.subarray(offset)},classId
  );
}

export interface NativeActionMenuBytes {
  bytes:Uint8Array;
}

export interface NativeActionMenuFrame extends NativeActionMenuBytes {}

export interface NativeActionMenuCloseDependencies {
  endDialog(dialog:number,result:number):void;
}

export interface NativeActionMenuUpdateDependencies extends NativeActionMenuCloseDependencies {
  initializeDialog(frame:NativeActionMenuFrame,dialogParameter:number):void;
  positionDialog(frame:NativeActionMenuFrame):void;
  setControlEnabled(controlId:number,enabled:boolean):void;
}

export interface NativeActionMenuCommandDependencies extends NativeActionMenuCloseDependencies {
  invokeBase(message:number,command:number,third:number):void;
}

export interface NativeActionMenuPositionDependencies {
  windowRect(dialog:number):{left:number;top:number;right:number;bottom:number};
  parentClientToScreen(x:number,y:number):{x:number;y:number};
  setWindowPosition(x:number,y:number):void;
}

export interface NativeActionMenuResourceState {
  bytes:Uint8Array;
}

export interface NativeActionMenuDialogHost {
  openDialog(
    controller:NativeActionMenuBytes,resource:number,parent:unknown
  ):number;
}

/** Original 0x45BC05 action menu resource-0x117 modal wrapper. */
export const nativeOpenActionMenuDialog=defineNativeFunction(
  {
    address:'0x0045BC05',
    name:'FUN_0045bc05',
    evidence:'docs/native-main/pseudocode/0045bc05.c'
  },
  (
    controller:NativeActionMenuBytes,parent:unknown,
    host:NativeActionMenuDialogHost
  ):number=>nativeOpenMenuDialog(0x117,parent,{
    dialogBox:(resource,parentWindow)=>
      host.openDialog(controller,resource,parentWindow)
  })
);

export interface NativeActionMenuFlowHost extends NativeActionMenuDialogHost {
  configRecord():NativeActionMenuBytes;
}

/**
 * Original 0x45E69A action-menu completion tail: open resource 0x117 through
 * 0x45BC05, then read global configuration byte +0x04.
 */
export const nativeRunActionMenuDialog=defineNativeFunction(
  {
    address:'0x0045E69A',
    name:'FUN_0045e69a',
    evidence:'docs/native-main/pseudocode/0045e69a.c'
  },
  (
    controller:NativeActionMenuBytes,parent:unknown,
    host:NativeActionMenuFlowHost
  ):number=>{
    const result=nativeOpenActionMenuDialog(controller,parent,host);
    nativeConfigByte04(host.configRecord());
    return result;
  }
);

export interface NativeActionMenuDrawParameters {
  resource:number;
  controlIndex:number;
}

export interface NativeActionMenuPaintDependencies {
  controlId(window:unknown):number;
  nativeDrawWindowFrame471981(
    context:unknown,window:unknown,value:number,
    parameters:NativeActionMenuDrawParameters|undefined
  ):void;
}

/**
 * Original 0x45BBA0 action-menu state reset. It clears all four availability
 * flags, writes the null dialog handle and 0xFF result in the embedded
 * 0x24-byte menu record, then applies the native cell position.
 */
export const nativeResetActionMenu=defineNativeFunction(
  {
    address:'0x0045BBA0',
    name:'FUN_0045bba0',
    evidence:'docs/native-main/pseudocode/0045bba0.c'
  },
  (
    frame:NativeActionMenuFrame,x:number,y:number,
    view:NativeActionMenuBytes
  ):void=>{
    if(frame.bytes.length<0x44)throw new RangeError('Native action-menu frame is truncated');
    writeU32(frame,0x34,0);
    writeU32(frame,0x38,0);
    writeU32(frame,0x3c,0);
    writeU32(frame,0x40,0);
    writeU32(frame,0x24,0);
    frame.bytes[0x28]=0xff;
    nativeSetActionMenuCellPosition(menuRecord(frame),x,y,view);
  }
);

/**
 * Original 0x45BD05 action-menu owner-draw dispatch. Known controls map in
 * native ID order; control 2 delegates directly to the common button painter.
 */
export const nativePaintActionMenuControl=defineNativeFunction(
  {
    address:'0x0045BD05',name:'FUN_0045bd05',
    evidence:'docs/native-main/pseudocode/0045bd05.c'
  },
  (
    state:NativeActionMenuResourceState,context:unknown,window:unknown,
    dependencies:NativeActionMenuPaintDependencies
  ):void=>{
    const controlId=dependencies.controlId(window);
    if(controlId===2){
      dependencies.nativeDrawWindowFrame471981(
        context,window,1,undefined
      );
      return;
    }
    let controlIndex:number;
    if(controlId===0x507)controlIndex=0;
    else if(controlId===0x508)controlIndex=1;
    else if(controlId===0x509)controlIndex=2;
    else if(controlId===0x50b)controlIndex=3;
    else throw new RangeError(`Unsupported native action-menu control ${controlId}`);
    const parameterRecord={bytes:new Uint8Array(8)} as NativeLeafRecord;
    nativeSetRecordDwords00_04(
      parameterRecord,nativeReadFirstDwordActor({bytes:state.bytes}),controlIndex
    );
    const parameters:NativeActionMenuDrawParameters={
      resource:readU32(parameterRecord,0),
      controlIndex:readU32(parameterRecord,4)
    };
    dependencies.nativeDrawWindowFrame471981(context,window,1,parameters);
  }
);

function readU32(record:NativeActionMenuBytes,offset:number):number{
  if(offset+3>=record.bytes.length){
    throw new RangeError(`Native action-menu dword +0x${offset.toString(16)} is missing`);
  }
  const bytes=record.bytes;
  return (bytes[offset]|(bytes[offset+1]<<8)|(bytes[offset+2]<<16)|(bytes[offset+3]<<24))>>>0;
}

function writeU32(record:NativeActionMenuBytes,offset:number,value:number):number{
  if(offset+3>=record.bytes.length){
    throw new RangeError(`Native action-menu dword +0x${offset.toString(16)} is missing`);
  }
  for(let index=0;index<4;index++)record.bytes[offset+index]=value>>>(index*8);
  return value>>>0;
}

function menuRecord(frame:NativeActionMenuFrame):NativeActionMenuBytes{
  if(frame.bytes.length<0x24)throw new RangeError('Native action-menu frame is truncated');
  return {bytes:frame.bytes.subarray(0x24)};
}

/** Original 0x45BAB4 result write followed by EndDialog(dialog,0). */
export const nativeCloseActionMenu=defineNativeFunction(
  {
    address:'0x0045BAB4',
    name:'FUN_0045bab4',
    evidence:'docs/native-main/pseudocode/0045bab4.c'
  },
  (menu:NativeActionMenuBytes,result:number,dependencies:NativeActionMenuCloseDependencies):void=>{
    nativeDialogSetByte04(menu,result);
    dependencies.endDialog(readU32(menu,0),0);
  }
);

/** Original 0x45B930 cell position using the native 0x30-pixel grid. */
export const nativeSetActionMenuCellPosition=defineNativeFunction(
  {
    address:'0x0045B930',
    name:'FUN_0045b930',
    evidence:'docs/native-main/pseudocode/0045b930.c'
  },
  (menu:NativeActionMenuBytes,x:number,y:number,view:NativeActionMenuBytes):void=>{
    if((x&255)===0xff){
      writeU32(menu,8,0x30);
      writeU32(menu,0x0c,0x30);
      return;
    }
    const gridX=(
      nativeDialogDword3c(view)+((x&255)*0x30)-nativeDialogDword04b(view)
    )>>>0;
    const gridY=(
      nativeDialogDword40(view)+((y&255)*0x30)-nativeDialogDword08b(view)
    )>>>0;
    writeU32(menu,8,gridX);
    writeU32(menu,0x0c,gridY);
  }
);

/** Original 0x45B9BB action-dialog screen placement and viewport clamp. */
export const nativePositionActionMenu=defineNativeFunction(
  {
    address:'0x0045B9BB',
    name:'FUN_0045b9bb',
    evidence:'docs/native-main/pseudocode/0045b9bb.c'
  },
  (
    menu:NativeActionMenuBytes,view:NativeActionMenuBytes,
    dependencies:NativeActionMenuPositionDependencies
  ):void=>{
    const rect=dependencies.windowRect(readU32(menu,0));
    const width=rect.right-rect.left,height=rect.bottom-rect.top;
    let x=readU32(menu,8)|0,y=readU32(menu,0x0c)|0;
    if(x<Math.trunc(nativeDialogDword14(view)/2))x=(x+0x40)|0;
    else x=(x-((rect.right+0x10)-rect.left))|0;
    y=(y-Math.trunc((height-0x30)/2))|0;
    if(nativeDialogDword18(view)<(y+height))y=nativeDialogDword18(view)-height;
    if(y<0)y=0;
    const screen=dependencies.parentClientToScreen(x,y);
    dependencies.setWindowPosition(screen.x,screen.y);
  }
);

/**
 * Original 0x45BADB. The browser host supplies dialog initialization,
 * positioning and control enabling while the native flag offsets, write order
 * and control-id order remain in the port.
 */
export const nativeUpdateActionMenuControls=defineNativeFunction(
  {
    address:'0x0045BADB',
    name:'FUN_0045badb',
    evidence:'docs/native-main/pseudocode/0045badb.c'
  },
  (frame:NativeActionMenuFrame,dialogParameter:number,dependencies:NativeActionMenuUpdateDependencies):void=>{
    dependencies.initializeDialog(frame,dialogParameter);
    dependencies.positionDialog(frame);
    writeU32(frame,0x40,1);
    const controls:[number,number][]=[
      [0x507,0x34],
      [0x508,0x38],
      [0x509,0x3c],
      [0x50b,0x40]
    ];
    for(const [controlId,offset] of controls){
      dependencies.setControlEnabled(controlId,readU32(frame,offset)!==0);
    }
  }
);

/** Original 0x45BC23 action-dialog command mapping and base dispatch. */
export const nativeDispatchActionMenuCommand=defineNativeFunction(
  {
    address:'0x0045BC23',
    name:'FUN_0045bc23',
    evidence:'docs/native-main/pseudocode/0045bc23.c'
  },
  (
    frame:NativeActionMenuFrame,message:number,command:number,third:number,
    dependencies:NativeActionMenuCommandDependencies
  ):void=>{
    const menu=menuRecord(frame);
    if(message===0x111){
      const controlId=command&0xffff;
      if(controlId===0x507)nativeCloseActionMenu(menu,1,dependencies);
      else if(controlId===0x508)nativeCloseActionMenu(menu,2,dependencies);
      else if(controlId===0x509)nativeCloseActionMenu(menu,3,dependencies);
      else if(controlId===0x50b)nativeCloseActionMenu(menu,4,dependencies);
    }
    dependencies.invokeBase(message,command,third);
  }
);

/** Original 0x45BCD0 refresh using the dword stored at frame +0x04. */
export const nativeRefreshActionMenuControls=defineNativeFunction(
  {
    address:'0x0045BCD0',
    name:'FUN_0045bcd0',
    evidence:'docs/native-main/pseudocode/0045bcd0.c'
  },
  (
    frame:NativeActionMenuFrame,dependencies:NativeActionMenuUpdateDependencies
  ):void=>{
    nativeUpdateActionMenuControls(frame,readU32(frame,4),dependencies);
  }
);

/** Original 0x45BCEA cancel command writes result 0xFF and closes the dialog. */
export const nativeCancelActionMenu=defineNativeFunction(
  {
    address:'0x0045BCEA',
    name:'FUN_0045bcea',
    evidence:'docs/native-main/pseudocode/0045bcea.c'
  },
  (frame:NativeActionMenuFrame,dependencies:NativeActionMenuCloseDependencies):void=>{
    nativeCloseActionMenu(menuRecord(frame),0xff,dependencies);
  }
);

export interface NativeStrategyCommandHost {
  actor:NativeRecord;
  character:NativeRecord;
  battleRecords:readonly NativeRecord[];
  occupancy:ArrayLike<number>;
  width:number;
  height:number;
  items:readonly NativeItemAttribute[];
  characterRecord(unitId:number):NativeRecord;
  nativeInstallStrategyListColumns4654e1(types:readonly number[]):void;
  resetCommands():void;
  selectFirstCommand():void;
  setName(name:string):void;
  updateDetails(values:readonly number[]):void;
  layoutPopup(
    input:NativeStrategyPopupLayoutInput
  ):NativeStrategyPopupLayout;
  positionControls(layout:NativeStrategyPopupLayout):void;
}

/**
 * Original 0x465A40 battle strategy/action popup command refresh.
 *
 * The native 68-command table is evaluated for adjacent units selected by
 * equipment category 0x33, then for the current character. Eligible commands
 * are appended through 0x463D83 in numeric order, followed by first-row
 * selection, name/MP detail writes and 0x465FF9 popup layout. The native list
 * count is queried only after those append calls, so the layout row count is
 * the generated command count rather than caller-supplied input.
 */
export const nativeRefreshStrategyCommands=defineNativeFunction(
  {
    address:'0x00465A40',
    name:'FUN_00465a40',
    evidence:
      'docs/native-main/pseudocode/00465a40.c; registered calls 0x407A09, ' +
      '0x4359F5, 0x435884, 0x463D83, 0x464D2B and 0x465FF9'
  },
  (
    input:{
      dialogMode:number;
      detailRecord:NativeRecord;
      selection:NativeCommandSelectionState;
      toolbar:NativeToolbarStateHost;
      columnTypes:readonly number[];
      popup:NativeStrategyPopupGeometryInput;
    },
    host:NativeStrategyCommandHost
  ):{available:boolean[];commands:number[]}=>{
    if(input.dialogMode===0){
      host.nativeInstallStrategyListColumns4654e1(input.columnTypes);
    }else{
      host.resetCommands();
    }
    const currentClass=nativeQueryObjectClass(host.actor,host)>>>0;
    const available=Array.from({length:0x44},()=>false);
    const slots=Array.from({length:3},(_,slot)=>({
      slot,
      itemId:host.character.bytes[0x2e+slot*3]??0xff,
      byte1:host.character.bytes[0x2f+slot*3]??0
    }));
    if(nativeHasEquipmentCategory(slots,host.items,0x33)){
      const mapState={initialized:true,x:0,y:0};
      const position={
        x:host.actor.bytes[6]??0xff,
        y:host.actor.bytes[7]??0xff
      };
      for(let direction=0;direction<4;direction++){
        const adjacent=nativeAdvanceMapPosition(
          mapState,position,direction,host.width,host.height,
          {initialize:()=>{}}
        );
        const slot=nativeMapOccupancyAt(
          adjacent.x,adjacent.y,host.width,host.height,host.occupancy
        );
        if(slot===0xff)continue;
        const adjacentActor=host.battleRecords[slot];
        if(!adjacentActor)continue;
        const adjacentClass=nativeQueryObjectClass(adjacentActor,host)>>>0;
        const adjacentLevel=nativeActorByte2c(
          host.characterRecord(nativeReadFirstDwordActor(adjacentActor))
        );
        for(let command=0;command<0x44;command++){
          const required=nativeCommandRequirement(command,adjacentClass);
          if(required!==0&&required<=adjacentLevel)available[command]=true;
        }
      }
    }
    const currentLevel=nativeActorByte2c(host.character);
    const commands:number[]=[];
    for(let command=0;command<0x44;command++){
      const required=nativeCommandRequirement(command,currentClass);
      if(required!==0&&required<=currentLevel)available[command]=true;
      if(available[command])commands.push(command);
    }
    commands.forEach((command,index)=>{
      nativeChangeToolbarBitmap(input.toolbar,index,command);
    });
    nativeSetSelectedCommand(
      input.selection,0,false,()=>host.selectFirstCommand()
    );
    host.setName(
      new TextDecoder('gbk').decode(
        nativeFormatObjectUnitName(host.actor,host)
      )
    );
    const currentMp=nativeWindowDword14(host.actor)>>>0;
    const currentMpRepeat=nativeWindowDword14(host.actor)>>>0;
    const maximumMp=nativeCharacterMaxMp(host.character,{items:host.items});
    nativeSetRecordDwords00_04_08(
      input.detailRecord,currentMp,currentMpRepeat,maximumMp
    );
    host.updateDetails([currentMp,currentMpRepeat,maximumMp]);
    host.positionControls(nativeLayoutStrategyPopup({
      ...input.popup,rowCount:commands.length
    }));
    return {available,commands};
  }
);
