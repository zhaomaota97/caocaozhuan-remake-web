import {defineNativeFunction} from '../registry';
import {
  nativeReadFirstDwordActor,nativeTripleByte2e,nativeTripleByte30,
  type NativeIndexedRecord
} from './miscNativeFunctions';
import {
  nativeActorByte2c,nativeActorByte2d,nativeDialogDword3c,nativeDialogDword40,
  nativePresentationSetDword20,nativePresentationSetDword34,
  nativeWindowDword10,nativeWindowDword14,type NativeRecord
} from './recordFields';
import {
  nativeTextMoveToXY,nativeTextSetGreen,nativeTextSetRed,
  type NativeTextState
} from './textState';
import {
  nativeProjectBattleViewportCoordinate,
  nativeRefreshPendingBattleView,
  type NativeBattleViewRefreshHost,type NativeBattleViewState
} from './battleView';
import type {NativeBattleActorRecord}
  from './battleActorUtility';

export interface NativeBattleUnitDetailHost {
  battleRecords:readonly NativeBattleActorRecord[];
  characterRecord(unitId:number):NativeRecord;
  objectRecord(unitId:number):NativeBattleActorRecord;
  className(classId:number):unknown;
  view:NativeBattleViewState;
  refreshViewHost:NativeBattleViewRefreshHost;
  resourcePointer(offset:number):number;
  text:NativeTextState;
  waitUntil(ticks:number):void;
  call(address:string,...args:unknown[]):number;
}

export interface NativeBattleUnitDetailValues450036 {
  item0Visible:boolean;
  item1Visible:boolean;
  hpChange:number;
  mpChange:number;
  statusChange:number;
  itemGrowth0:number;
  itemGrowth1:number;
}

/**
 * 0x450036's argument preparation before the first draw.
 *
 * Status is clamped by character level; each item growth argument is clamped
 * by that slot's live `+0x30` value and forced to zero when slot `+0x2E` or
 * growth value is `0xFF`. HP/MP changes are intentionally not clamped here.
 */
export function nativePrepareBattleUnitDetailValues450036(
  character:{bytes:Uint8Array},hpChange:number,mpChange:number,
  statusChangeValue:number,itemGrowth0Value:number,itemGrowth1Value:number
):NativeBattleUnitDetailValues450036{
  const item0Visible=nativeTripleByte2e(character,0)!==0xff;
  const item1Visible=nativeTripleByte2e(character,1)!==0xff;
  let itemGrowth0=itemGrowth0Value>>>0;
  let itemGrowth1=itemGrowth1Value>>>0;
  const level=nativeActorByte2d(character)&0xff;
  let statusChange=statusChangeValue>>>0;
  if(level===0xff)statusChange=0;
  else if(100<(statusChange+level)>>>0)statusChange=100-level;

  if(!item0Visible){
    itemGrowth0=0;
  }else{
    const value=nativeTripleByte30(character,0)&0xff;
    if(value===0xff)itemGrowth0=0;
    else if(100<(itemGrowth0+value)>>>0)itemGrowth0=100-value;
  }
  if(!item1Visible){
    itemGrowth1=0;
  }else{
    const value=nativeTripleByte30(character,1)&0xff;
    if(value===0xff)itemGrowth1=0;
    else if(100<(itemGrowth1+value)>>>0)itemGrowth1=100-value;
  }
  return{
    item0Visible,item1Visible,
    hpChange:hpChange|0,mpChange:mpChange|0,
    statusChange,itemGrowth0,itemGrowth1
  };
}

/**
 * Original 0x450036 battle unit detail panel.
 *
 * The actor is projected to a four-by-three cell panel. Item slots 0/1 clamp
 * their displayed growth values, the static panel draws name/class/level,
 * three 24x24 command icons, optional 16x16 item icons, HP/MP/status gauges and
 * the three live values. Damage/stat values then animate five and four frames
 * before the original four/eight-tick close and pending-view refresh.
 */
export const nativePresentBattleUnitDetail450036=defineNativeFunction(
  {
    address:'0x00450036',
    name:'FUN_00450036',
    evidence:
      'docs/native-main/pseudocode/00450036.c; Ekd5.exe:0x450036; ' +
      'exact +8 panel origin, icon tail argument and animation call order'
  },
  (
    slotValue:number,objectId:number,hpChangeValue:number,
    mpChangeValue:number,statusChangeValue:number,
    itemGrowth0Value:number,itemGrowth1Value:number,
    finalFlag:number,host:NativeBattleUnitDetailHost
  ):void=>{
    const slot=slotValue&0xff;
    const actor=host.battleRecords[slot];
    if(!actor)return;
    const unitId=nativeReadFirstDwordActor(actor)>>>0;
    const character=host.characterRecord(unitId);
    const packed=actor.bytes[6]!|(actor.bytes[7]!<<8);
    const relative=nativeProjectBattleViewportCoordinate(
      packed,4,3,objectId,host.view,{
        objectRecord:(id:number)=>host.objectRecord(id)
      }
    );
    const pixelX=nativeDialogDword3c(host.view)
      +(relative&0xff)*0x30;
    const textX=((pixelX+((pixelX>>31)&7))>>3)+1;
    const panelY=nativeDialogDword40(host.view)
      +((relative>>>8)&0xff)*0x30+8;

    const prepared=nativePrepareBattleUnitDetailValues450036(
      character,hpChangeValue,mpChangeValue,statusChangeValue,
      itemGrowth0Value,itemGrowth1Value
    );
    const item0=prepared.item0Visible;
    const item1=prepared.item1Visible;
    let item0Hidden=0,item1Hidden=0;
    const itemGrowth0=prepared.itemGrowth0;
    const itemGrowth1=prepared.itemGrowth1;
    const statusChange=prepared.statusChange;

    if(!item0){
      item0Hidden=1;
    }else if((nativeTripleByte30(character,0)&0xff)===0xff)item0Hidden=1;
    if(!item1){
      item1Hidden=1;
    }else if((nativeTripleByte30(character,1)&0xff)===0xff)item1Hidden=1;

    host.call('41e5db');
    host.call(
      '453c17',host.view,relative&0xff,(relative>>>8)&0xff,4,3
    );
    host.call('453e81',host.view,1);
    host.call('4544d3',host.view,{bytes:Uint8Array.of(
      relative&0xff,(relative>>>8)&0xff
    )});
    nativeTextSetRed(host.text,4);
    nativePresentationSetDword34(host.text,1);
    nativeTextSetGreen(host.text,0x12);
    nativePresentationSetDword20(host.text,0x2a);
    nativeTextMoveToXY(host.text,textX,panelY);
    host.call(
      '40faa0','48e274',host.call('4430e0',actor)
    );
    nativePresentationSetDword34(host.text,0);
    nativePresentationSetDword20(host.text,0x1f);
    nativeTextMoveToXY(host.text,textX+9,panelY);
    host.call('40faa0','48e278',nativeActorByte2c(character));
    nativeTextMoveToXY(host.text,textX+0x0e,panelY);
    const classId=Number(host.call('41df70',actor))&0xff;
    host.call('40faa0','48e280',host.className(classId));

    host.call(
      '451913',textX*8+8,panelY+0x20,0x18,0x18,
      host.resourcePointer(0x180),4
    );
    host.call(
      '451913',textX*8+8,panelY+0x38,0x18,0x18,
      host.resourcePointer(0x3c0),4
    );
    host.call(
      '451913',textX*8+8,panelY+0x50,0x18,0x18,
      host.resourcePointer(0x600),4
    );
    if(item0)host.call(
      '451913',textX*8+0x10,panelY+0x70,0x10,0x10,
      host.resourcePointer(0x1a9c0),4
    );
    if(item1)host.call(
      '451913',textX*8+0x68,panelY+0x70,0x10,0x10,
      host.resourcePointer(0x1aac0),4
    );

    const panel=host.resourcePointer(0x6900);
    host.call(
      '47e251',textX*8+0x28,panelY+0x20,0x98,0x68,panel
    );
    host.call(
      '45119f',0,textX*8+0x28,panelY+0x20,character,
      nativeWindowDword10(actor)
    );
    host.call(
      '45119f',1,textX*8+0x28,panelY+0x38,character,
      nativeWindowDword14(actor)
    );
    host.call(
      '45119f',2,textX*8+0x28,panelY+0x50,character,
      nativeActorByte2d(character)
    );
    nativePresentationSetDword34(host.text,0);
    nativePresentationSetDword20(host.text,0x1f);
    if(item0){
      nativeTextMoveToXY(host.text,textX+5,panelY+0x70);
      if(item0Hidden===0){
        host.call('40faa0','48e288',host.call('409680',character,0));
      }else{
        host.call('40faa0','48e284');
      }
    }
    if(item1){
      nativeTextMoveToXY(host.text,textX+0x10,panelY+0x70);
      if(item1Hidden===0){
        host.call('40faa0','48e290',host.call('409680',character,1));
      }else{
        host.call('40faa0','48e28c');
      }
    }
    host.call('41e5f6');

    if(hpChangeValue!==0||mpChangeValue!==0||statusChange!==0){
      for(let frame=4;frame>=0;frame--){
        host.waitUntil(1);
        host.call('42c4e0');
        host.call('41e5db');
        const panelFrame=host.resourcePointer(0x6900);
        host.call(
          '47e09b',textX*8+0x28,panelY+0x20,0x98,0x48,panelFrame
        );
        const hp=(nativeWindowDword10(actor)-hpChangeValue)>>>0;
        const mp=(nativeWindowDword14(actor)-mpChangeValue)>>>0;
        host.call(
          '45119f',0,textX*8+0x28,panelY+0x20,character,
          (hp+Math.trunc(hpChangeValue/4)*frame)>>>0
        );
        host.call(
          '45119f',1,textX*8+0x28,panelY+0x38,character,
          (mp+Math.trunc(mpChangeValue/4)*frame)>>>0
        );
        host.call(
          '45119f',2,textX*8+0x28,panelY+0x50,character,
          (nativeActorByte2d(character)+statusChange
            -Math.trunc(statusChange/4)*frame)&0xff
        );
        host.call('41e5f6');
      }
      host.waitUntil(4);
      host.call('42c4e0');
    }

    if(itemGrowth0!==0||itemGrowth1!==0){
      for(let frame=3;frame>=0;frame--){
        host.waitUntil(1);
        host.call('42c4e0');
        host.call('41e5db');
        const source=host.resourcePointer(0x6900);
        host.call(
          '47e09b',textX*8+0x28,panelY+0x68,0x98,0x20,
          source+0x2ac0
        );
        if(item0){
          nativeTextMoveToXY(host.text,textX+5,panelY+0x70);
          if(item0Hidden===0){
            host.call('40faa0','48e288',host.call('409680',character,0));
          }else{
            host.call('40faa0','48e284');
          }
        }
        if(item1){
          nativeTextMoveToXY(host.text,textX+0x10,panelY+0x70);
          if(item1Hidden===0){
            host.call('40faa0','48e290',host.call('409680',character,1));
          }else{
            host.call('40faa0','48e28c');
          }
        }
        host.call('41e5f6');
      }
    }
    nativePresentationSetDword34(host.text,0);
    nativePresentationSetDword20(host.text,0x1f);
    host.waitUntil(finalFlag!==0?8:4);
    host.call('42c4e0');
    host.call('45461c',host.view);
    nativeRefreshPendingBattleView(host.view,host.refreshViewHost);
  }
);
