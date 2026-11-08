import {defineNativeFunction} from '../registry';
import {
  nativeConfigBit10Clear,nativeQueryCommonWord02,
  type NativeIndexedRecord
} from './miscNativeFunctions';
import {
  nativeRosterRecordHighBit426af3,type NativeRosterFlagHost,
  type NativeRosterFlagState
} from './resourceIndex';
import {
  nativeCharacterDword04,type NativeRecord
} from './recordFields';
import {
  nativeLookupUnitName406760
} from './sceneSelectionCommands';

export interface NativeUnitTabState extends NativeIndexedRecord {
  selection:NativeRosterFlagState;
  renderer:NativeIndexedRecord;
  configRecord:NativeRecord;
  commonRecord:NativeRecord;
  rowFlags:[number,number,number,number];
  runtimeFlag:number;
}

export interface NativeUnitTabHost extends NativeRosterFlagHost {
  record(pointer:number):NativeRecord;
  lookupUnitName(index:number):number;
  setTabText(
    role:'message'|'value',text:string,value?:number
  ):void;
  openTab(index:0|1|2):void;
  partySelection():number;
  hidePartyWindow():void;
  resetCommonMode():void;
  setEventFlag():void;
  setRuntimeFlag(value:number):void;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x41973C unit-information tab activation.
 *
 * The notification id 0x56B with a zero high word is required. Tabs 0..2
 * consume their separate pending flags, build the sell/buy/warehouse message
 * from the selected row record, update both text controls, and open the
 * matching child dialog. Tab 3 invokes party selection and, on success, hides
 * the party window and sets the runtime flag. A non-success tab result clears
 * the shared active flag and restores menu mode from the common word.
 */
export const nativeActivateUnitTab41973c=defineNativeFunction(
  {
    address:'0x0041973C',
    name:'FUN_0041973c',
    evidence:
      'docs/native-main/pseudocode/0041973c.c; dialog text and party-selection ' +
      'sinks remain explicit host adapters'
  },
  (
    state:NativeUnitTabState,tabIndex:number,notification:number,
    host:NativeUnitTabHost
  ):void=>{
    const rosterSelected=nativeRosterRecordHighBit426af3(
      state.selection,host
    )!==0;
    if(
      (notification&0xffff)!==0x56b
      ||((notification>>>16)&0xffff)!==0
      ||!nativeConfigBit10Clear(state.renderer,tabIndex)
    )return;

    let accepted=false;
    host.call('4759bc',0);
    host.call('41a0c0',state.renderer);
    host.call('41e5f6');
    if(tabIndex===0){
      if(state.rowFlags[0]!==0&&rosterSelected){
        const index=(state.configRecord.bytes[7]??0)>>>1;
        const row=host.record(0x004aeb68+index*0x28);
        const value=nativeCharacterDword04(row);
        const name=host.lookupUnitName(value);
        host.setTabText(
          'message','%s\uff0c\u5356\u6389\u7269\u8d44\uff01',name
        );
        host.setTabText('value','\u662f\uff01',value);
        state.rowFlags[0]=0;
      }
      host.openTab(0);
    }else if(tabIndex===1){
      if(state.rowFlags[1]!==0&&rosterSelected){
        const index=(state.configRecord.bytes[7]??0)>>>1;
        const row=host.record(0x004aeb68+index*0x28);
        const value=nativeCharacterDword04(row);
        const name=host.lookupUnitName(value);
        host.setTabText(
          'message','%s\uff0c\u4e70\u8fdb\u7269\u8d44\uff01',name
        );
        host.setTabText('value','\u662f\uff01',value);
        state.rowFlags[1]=0;
      }
      host.openTab(1);
    }else if(tabIndex===2){
      if(state.rowFlags[2]!==0&&rosterSelected){
        const index=(state.configRecord.bytes[7]??0)>>>1;
        const row=host.record(0x004aeb68+index*0x28);
        const value=readDword(row,0);
        const name=host.lookupUnitName(value);
        host.setTabText(
          'message','%s\uff0c\u6253\u5f00\u4ed3\u5e93\uff01',name
        );
        host.setTabText('value','\u662f\uff01',value);
        state.rowFlags[2]=0;
      }
      host.openTab(2);
    }else if(tabIndex===3){
      accepted=host.partySelection()!==0;
      if(accepted){
        host.hidePartyWindow();
        host.resetCommonMode();
        host.setEventFlag();
        host.setRuntimeFlag(0);
        state.runtimeFlag=1;
      }
    }
    if(!accepted){
      state.runtimeFlag=0;
      host.call('4759bc',nativeQueryCommonWord02(state.commonRecord));
    }
  }
);

function readDword(record:NativeRecord,offset:number):number{
  if(offset+4>record.bytes.length){
    throw new RangeError('Native unit-tab row record is truncated');
  }
  return new DataView(
    record.bytes.buffer,record.bytes.byteOffset,record.bytes.byteLength
  ).getUint32(offset,true);
}
