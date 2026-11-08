import {defineNativeFunction} from '../registry';
import {nativePortraitIndex} from './portraits';
import {
  nativeFormatUnitName,nativeStringLength
} from './recordLeaves';
import {
  nativeUnitByte27,nativeUnitByte29,
  nativePresentationSetDword20,nativePresentationSetDword34,
  type NativeRecord
} from './recordFields';
import {nativeActorByte2c} from './recordFields';
import {nativeUnitByte2b} from './accessors';
import {nativePartyAvailable} from '../script/partySelectionCommand';
import {
  nativeTextMoveToXY,nativeTextSetBlue,nativeTextSetGreen,
  nativeTextSetRed,type NativeTextState
} from './textState';
import {nativeCopyMessageBlock} from './unitInfo';

export interface NativeOpeningState {
  characterIds:number[];
  textCursor:number;
}

export interface NativeOpeningHost {
  characterRecord(id:number):NativeRecord;
  text:NativeTextState;
  commonRecord:NativeRecord;
  messageBlock(index:number):Uint8Array|undefined;
  className(classId:number):unknown;
  call(address:string,...args:unknown[]):unknown;
  beginDrawing():void;
  endDrawing():void;
  waitTicks(ticks:number):void;
}

/** Original 0x4326AC opening character ordering. */
export const nativeOrderOpeningCharacters4326ac=defineNativeFunction(
  {
    address:'0x004326AC',name:'FUN_004326ac',
    evidence:'docs/native-main/pseudocode/004326ac.c'
  },
  (state:NativeOpeningState,host:NativeOpeningHost):void=>{
    for(let index=0;index<0x19;index++)state.characterIds[index]=index+1;
    for(let pass=0;pass<0x19;pass++){
      for(let index=0;index<0x18;index++){
        const first=host.characterRecord(state.characterIds[index]!);
        const second=host.characterRecord(state.characterIds[index+1]!);
        if(nativeUnitByte27(first)<nativeUnitByte27(second)){
          const swap=state.characterIds[index]!;
          state.characterIds[index]=state.characterIds[index+1]!;
          state.characterIds[index+1]=swap;
        }
      }
    }
    state.textCursor=0;
  }
);

function isComment(block:Uint8Array):boolean{
  return block[0]===0x2f&&block[1]===0x2f;
}

function introRecord(host:NativeOpeningHost,index:number):Uint8Array{
  const output=new Uint8Array(201);
  nativeCopyMessageBlock(output,index,host);
  return output;
}

/** Original 0x431504 opening narration layout. */
export const nativePaintOpeningNarration431504=defineNativeFunction(
  {
    address:'0x00431504',name:'FUN_00431504',
    evidence:
      'docs/native-main/pseudocode/00431504.c; exact 800-byte block scan, ' +
      'line metrics, percent copy and glyph draw order'
  },
  (state:NativeOpeningState,host:NativeOpeningHost):void=>{
    let cursor=state.textCursor;
    let chars=0,percents=0,afterPercent=0,otherAfter=0;
    while(true){
      const block=introRecord(host,cursor++);
      if(block[0]===0x3b)break;
      if(isComment(block))continue;
      if(block[0]===0x25){
        if(percents!==0&&block[1]!==0x20)afterPercent++;
        percents++;
      }else{
        if(chars!==0||percents!==0)otherAfter++;
        chars++;
      }
    }
    const end=cursor;
    const total=chars*0x40+percents*0x20+otherAfter*0x10+afterPercent*0x20;
    let y=0xf0-(total>>>1);
    chars=0;percents=0;
    host.beginDrawing();
    host.call('47e09b',0,0x28,0x280,400,host.call('47fa40','4aab68',0,0,4));
    while(state.textCursor<end){
      const sourceBlock=introRecord(host,state.textCursor);
      if(sourceBlock[0]===0x3b){
        state.textCursor++;
        break;
      }
      if(!isComment(sourceBlock)){
        if(sourceBlock[0]===0x25){
          const block=sourceBlock.slice();
          if(percents!==0&&block[1]!==0x20)y+=0x20;
          block.copyWithin(0,1);
          block[block.length-1]=0;
          const length=nativeStringLength(block);
          host.call('47d239',4,0x15,0);
          host.call('41e9b4',0xd0,y,length*0x10,0x20,block,0,1,0);
          host.call('47d239',4,0x12,0);
          host.call('41e9b4',0xd0,y+1,length*0x10,0x20,block,0,1,0);
          percents++;
          y+=0x20;
        }else{
          if(chars!==0||percents!==0)y+=0x10;
          const length=nativeStringLength(sourceBlock);
          host.call('47d239',4,0x18,0);
          host.call(
            '41e9b4',0xf0,y+1,length*0x20,0x40,sourceBlock,0,1,0
          );
          host.call('47d239',4,0x15,0);
          host.call(
            '41e9b4',0xef,y,length*0x20,0x40,sourceBlock,0,1,0
          );
          host.call('47d239',4,0x12,0);
          host.call(
            '41e9b4',0xf0,y,length*0x20,0x40,sourceBlock,0,1,0
          );
          y+=0x40;
        }
      }
      state.textCursor++;
    }
    host.endDrawing();
  }
);

/** Original 0x432385 opening title panel. */
export const nativePaintOpeningTitle432385=defineNativeFunction(
  {
    address:'0x00432385',name:'FUN_00432385',
    evidence:
      'docs/native-main/pseudocode/00432385.c; exact two-panel rectangle and ' +
      'fixed text draw order'
  },
  (host:NativeOpeningHost):void=>{
    host.beginDrawing();
    host.call('47e09b',0,0x28,0x280,400,host.call('47fa40','4aab68',0,0,4));
    host.call('41ecf8',0x80,100,0x200,0xa4,0x40,1,0x15,'48c8d8',0);
    host.call('47d239',4,0x12,0);
    host.call('41e9b4',0x80,100,0x20,0x40,'48c8d8',0,1,0);
    host.call('41e5f6');
    host.call('41e405');
    host.waitTicks(0x14);
    host.beginDrawing();
    host.call('41ecf8',0xb0,0xdc,0x1d0,0x11c,0x40,3,0xac,'48c8e8',0);
    host.call('41ecf8',0xb0,0xdc,0x1d0,0x11c,0x40,2,0x3a,'48c8e8',0);
    host.call('41ecf8',0xb0,0xdc,0x1d0,0x11c,0x40,1,0x35,'48c8e8',0);
    host.call('47d239',4,0x12,0);
    host.call('41e9b4',0xb0,0xdc,0x20,0x40,'48c8e8',0,1,0);
    host.call('41e5f6');
  }
);

/** Original 0x432546 opening credits panels. */
export const nativePaintOpeningCredits432546=defineNativeFunction(
  {
    address:'0x00432546',name:'FUN_00432546',
    evidence:
      'docs/native-main/pseudocode/00432546.c; exact three fixed text panels ' +
      'and waits'
  },
  (host:NativeOpeningHost):void=>{
    host.beginDrawing();
    host.call('47e09b',0,0x28,0x280,400,host.call('47fa40','4aab68',0,0,4));
    host.call('47d239',4,0x12,0);
    host.call('41e9b4',100,0x82,0x10,0x20,'48c8f4',0,1,0);
    host.call('41e5f6');
    host.waitTicks(0x14);
    host.beginDrawing();
    host.call('47d239',4,0x12,0);
    host.call('41e9b4',0x2e,0xc3,0x20,0x40,'48c900',0,1,0);
    host.call('41e5f6');
    host.beginDrawing();
    host.call('47d239',4,0x12,0);
    host.call('41e9b4',0x2e,0x104,0x20,0x40,'48c914',0,1,0);
    host.call('41e5f6');
    host.waitTicks(0x50);
  }
);

/** Original 0x431A3E opening logo credits. */
export const nativePaintOpeningLogo431a3e=defineNativeFunction(
  {
    address:'0x00431A3E',name:'FUN_00431a3e',
    evidence:
      'docs/native-main/pseudocode/00431a3e.c; exact local object, optional ' +
      'LOGO entry decode and fixed glyph composition'
  },
  (param:number,host:NativeOpeningHost):void=>{
    const state={};
    host.call('4032b0',state);
    host.waitTicks(10);
    if(param<3){
      host.call('41fb35',state,'LOGO.E5');
      host.call(
        '41fc89',state,param+1,
        host.call('47fa40','4ae4c8',0x6900,0,4)
      );
      host.call('4192c5',state);
    }
    host.call('41e5c2');
    host.beginDrawing();
    host.call('41e68f');
    host.call('47d239',4,0x15,0);
    host.call('41e9b4',0x3f,0xa0,0x10,0x20,'48c838',0,1,0);
    host.call('47d239',4,0x12,0);
    host.call('41e9b4',0x40,0xa0,0x10,0x20,'48c838',0,1,0);
    host.call('47d239',4,0x18,0);
    host.call('41e9b4',0x80,0xd1,0x20,0x40,'48c840',0,1,0);
    host.call('47d239',4,0x15,0);
    host.call('41e9b4',0x7f,0xd0,0x20,0x40,'48c840',0,1,0);
    host.call('47d239',4,0x12,0);
    host.call('41e9b4',0x80,0xd0,0x20,0x40,'48c840',0,1,0);
    if(param<3)host.call(
      '47e09b',0x120,0x154,0x40,0x40,
      host.call('47fa40','4ae4c8',0x6900,0,4)
    );
    host.endDrawing();
    host.waitTicks(10);
    host.call('41e405');
    host.waitTicks(0xa0);
    host.call('41e5c2');
    host.waitTicks(10);
    host.call('4032d0',state);
  }
);

/** Original 0x431E13 opening character card. */
export const nativePaintOpeningCharacter431e13=defineNativeFunction(
  {
    address:'0x00431E13',name:'FUN_00431e13',status:'ported',
    evidence:
      'docs/native-main/pseudocode/00431e13.c; Ekd5.exe:0x431E13; ' +
      'captured GBK format strings at 0x48C858..0x48C8D4'
  },
  (
    indexValue:number,state:NativeOpeningState,host:NativeOpeningHost
  ):void=>{
    const index=indexValue>>>0;
    if(index>=0x1a)return;
    const character=host.characterRecord(state.characterIds[index]!);
    host.call('47e251',0,0,0xd0,0x1b8,host.call('47fa40','4ae4c8',0,0,4));
    const portrait=nativePortraitIndex(character,host.commonRecord);
    host.call('41fc89','4ac538',portrait,'4ad0a8');
    let special=false;
    if(!nativePartyAvailable({
      byte2a:character.bytes[0x2a]??0xff
    })){
      if(state.characterIds[index]===3){
        host.call('47fd13','4ad0a8',0x1400,0x1f);
        special=true;
      }else{
        host.call('43087a','4ad0a8',0x40,0x50);
      }
    }
    for(let x=-0x48;x<0x11;x+=8){
      host.beginDrawing();
      host.call('47e09b',0,0x50,0xd0,0x50,host.call('47fa40','4ae4c8',0x4100,0,4));
      host.call('47e09b',x,0x50,0x40,0x50,'4ad0a8');
      host.endDrawing();
      host.waitTicks(1);
    }
    nativeTextSetRed(host.text,4);
    nativePresentationSetDword34(host.text,0);
    nativeTextSetGreen(host.text,0x12);
    nativePresentationSetDword20(host.text,0x2a);
    nativeTextSetBlue(host.text,0);
    const name=special?Uint8Array.of(0x3f,0x3f,0x3f,0x3f)
      :nativeFormatUnitName(character);
    const nameLength=nativeStringLength(name);
    nativeTextMoveToXY(host.text,Math.trunc((8-nameLength)/2)+2,0xb0);
    host.call(
      '40faa0',special?'48c850':'48c858',
      ...(special?[]:[name])
    );
    host.waitTicks(0x14);
    host.beginDrawing();
    nativeTextMoveToXY(host.text,2,0xd8);
    nativePresentationSetDword34(host.text,1);
    nativePresentationSetDword20(host.text,0x3a);
    host.call('40faa0','48c860');
    nativeTextMoveToXY(host.text,2,0xf8);
    nativePresentationSetDword34(host.text,0);
    if(special){
      host.call('40faa0','48c86c');
    }else{
      const latestLevel=nativeUnitByte27(character);
      const initialLevel=nativeUnitByte29(character);
      host.call(
        '40faa0','48c888',initialLevel,latestLevel
      );
    }
    nativeTextMoveToXY(host.text,2,0x120);
    nativePresentationSetDword34(host.text,1);
    host.call('40faa0','48c8a4');
    nativeTextMoveToXY(host.text,2,0x140);
    nativePresentationSetDword34(host.text,0);
    if(special){
      host.call('40faa0','48c8b0');
    }else{
      host.call('40faa0','48c8b8',nativeActorByte2c(character));
    }
    nativeTextMoveToXY(host.text,2,0x168);
    nativePresentationSetDword34(host.text,1);
    host.call('40faa0','48c8c0');
    nativeTextMoveToXY(host.text,2,0x188);
    nativePresentationSetDword34(host.text,0);
    if(special){
      host.call('40faa0','48c8d0','48c850');
    }else{
      const classId=nativeUnitByte2b(character);
      host.call('40faa0','48c8d4',host.className(classId));
    }
    host.endDrawing();
    host.waitTicks(index===0x19?0x78:100);
    host.beginDrawing();
    host.call('47e09b',0,0,0xd0,0x1b8,host.call('47fa40','4ae4c8',0,0,4));
    host.call('47e251',0x10,0x50,0x40,0x50,'4aab98');
    host.call('47e09b',0x10,0x50,0x40,0x50,'4ad0a8');
    host.endDrawing();
    for(let stage=0;stage<0x10;stage++){
      host.beginDrawing();
      host.call('47fcfd','4ad0a8',host.call('47fa40','4ae4c8',0x16580,0,4),0x1400);
      host.call(
        '42fd5a',0x40,0x50,'4ad0a8','4aab98',
        host.call('47fa40','4ae4c8',0x16580,0,4),stage,0,0,0
      );
      host.call('47e09b',0x10,0x50,0x40,0x50,'4aab98');
      host.call(
        '47e09b',0x10,0x50,0x40,0x50,
        host.call('47fa40','4ae4c8',0x16580,0,4)
      );
      host.endDrawing();
      host.waitTicks(1);
    }
    host.call('47e09b',0x10,0x50,0x40,0x50,'4aab98');
  }
);

/** Original 0x431290 opening presentation controller. */
export const nativePresentOpening431290=defineNativeFunction(
  {
    address:'0x00431290',name:'FUN_00431290',
    evidence:
      'docs/native-main/pseudocode/00431290.c; exact shared file/resource ' +
      'objects, 24-card sequence and timed teardown'
  },
  (
    modeValue:number,state:NativeOpeningState,host:NativeOpeningHost
  ):void=>{
    const resourceState={};
    const fileState={};
    host.call('4032b0',resourceState);
    host.call('403320',fileState);
    host.call('474652','4b69b0');
    host.call('474619','4b69b8');
    host.call('4745fe','4b69b8',0x10);
    nativeOrderOpeningCharacters4326ac(state,host);
    host.call('41e050',0,2);
    host.call('41e68f');
    host.call('41e222');
    host.call('41fb35',fileState,'LOGO.E5');
    host.call(
      '41fc89',fileState,4,host.call('47fa40','4aab68',0,0,4)
    );
    host.call('4192c5',fileState);
    host.call('47cae3',0);
    host.call('47d1f1',4,0x1f,0);
    nativePaintOpeningTitle432385(host);
    host.waitTicks(0x78);
    for(let index=0;index<0x18;index++){
      if(index===0x16){
        host.waitTicks(10);
        nativePaintOpeningNarration431504(state,host);
        nativePaintOpeningCharacter431e13(0x16,state,host);
        host.waitTicks(10);
        nativePaintOpeningCredits432546(host);
      }else{
        host.waitTicks(10);
        nativePaintOpeningNarration431504(state,host);
        nativePaintOpeningCharacter431e13(index,state,host);
      }
    }
    nativePaintOpeningLogo431a3e(modeValue&0xff,host);
    host.call('41e050',1,2);
    host.call('41fb35',fileState,'LOGO.E5');
    host.call(
      '41fc89',fileState,6,host.call('47fa40','4aab68',0,0,4)
    );
    host.call('4192c5',fileState);
    host.beginDrawing();
    host.call('47cae3',0);
    host.call('41e68f');
    host.call('47e09b',0,0x28,0x280,400,host.call('47fa40','4aab68',0,0,4));
    host.endDrawing();
    host.call('41e405');
    host.waitTicks(100);
    host.call('42c646',200);
    host.call('474619','4b69b8');
    host.call('418f49',fileState);
    host.call('4032d0',resourceState);
  }
);
