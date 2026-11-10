import {defineNativeFunction} from '../registry';
import {nativeStringLength} from './recordLeaves';
import {
  nativeConfigByte10,nativeDialogDword14,nativeDialogDword18,
  type NativeRecord
} from './recordFields';
import {nativePointerWord00} from './miscNativeFunctions';

export interface NativeLegacyTextRendererHost {
  runtimeModeIsThree():boolean;
  windowWidth():number;
  windowHeight():number;
  call(address:string,...args:unknown[]):number;
}

function drawLegacyTextLine(
  text:Uint8Array,
  color:number,
  finalFlag:number,
  host:NativeLegacyTextRendererHost
):void{
  if(host.runtimeModeIsThree())return;

  const width=host.windowWidth()|0;
  const height=host.windowHeight()|0;
  const textLength=nativeStringLength(text);
  host.call('47cae3',color);
  host.call('41e5db');
  host.call('47d1ca',7);
  const buffer=host.call('47fa40',0x004aeb50,0x1b4c0,0,4);
  host.call('47d38d',8,0x12,buffer);
  host.call('47dbc3',0,0,width-1,height-1,2);
  host.call('47d1f1',4,0x1f,0);
  host.call('40ed36',0x00492f38,4);
  host.call(
    'MoveToXY',0x00492f38,
    (((width>>3)-textLength)>>>0)>>>1,
    1
  );
  host.call('40ec84',0x00492f38,color);
  host.call('40ecbc',0x00492f38,0);
  host.call('40faa0',text);
  host.call('41e5f6');
  host.call('47cae3',0);
  host.call('475fc7',0x004b6a98,finalFlag);
}

/**
 * Original 0x47650F. Color 0x12 and final flag 0 are used for the first
 * story text buffer.
 */
export const nativeDrawLegacyTextLine=defineNativeFunction(
  {
    address:'0x0047650F',
    name:'FUN_0047650f',
    evidence:
      'docs/native-main/pseudocode/0047650f.c; ' +
      'individual GDI/memory subcalls remain host boundaries'
  },
  (text:Uint8Array,host:NativeLegacyTextRendererHost):void=>
    drawLegacyTextLine(text,0x12,0,host)
);

/**
 * Original 0x476612. Color 0x13 and final flag 1 are used for the second
 * story text buffer.
 */
export const nativeDrawLegacyTextLineAlternate=defineNativeFunction(
  {
    address:'0x00476612',
    name:'FUN_00476612',
    evidence:
      'docs/native-main/pseudocode/00476612.c; ' +
      'individual GDI/memory subcalls remain host boundaries'
  },
  (text:Uint8Array,host:NativeLegacyTextRendererHost):void=>
    drawLegacyTextLine(text,0x13,1,host)
);

/** Original 0x476870 redraw of the first legacy text buffer. */
export const nativeRedrawLegacyTextBufferOne=defineNativeFunction(
  {
    address:'0x00476870',
    name:'FUN_00476870',
    evidence:
      'docs/native-main/pseudocode/00476870.c; ' +
      '0x47650F remains partial because its GDI subcalls are host sinks'
  },
  (
    text:Uint8Array,host:NativeLegacyTextRendererHost
  ):void=>nativeDrawLegacyTextLine(text,host)
);

/** Original 0x476882 redraw of the second legacy text buffer. */
export const nativeRedrawLegacyTextBufferTwo=defineNativeFunction(
  {
    address:'0x00476882',
    name:'FUN_00476882',
    evidence:'docs/native-main/pseudocode/00476882.c'
  },
  (
    text:Uint8Array,host:NativeLegacyTextRendererHost
  ):void=>nativeDrawLegacyTextLineAlternate(text,host)
);

export interface NativeAnimatedMessageHost {
  mainWindow:unknown;
  call(address:string,...args:unknown[]):number;
}

/** Original 0x41F862 animated-message frame wrapper. */
export const nativeDrawAnimatedMessageFrame=defineNativeFunction(
  {
    address:'0x0041F862',
    name:'FUN_0041f862',
    evidence:
      'docs/native-main/pseudocode/0041f862.c; ' +
      '0x41F4BD text renderer remains a host call'
  },
  (
    mode:number,first:number,second:number,third:number,fourth:number,
    host:NativeAnimatedMessageHost
  ):void=>{
    host.call(
      '41f4bd',0x00497a78,host.mainWindow,
      mode&0xffff,first,second,third,0,fourth
    );
  }
);

export interface NativeBattleTextPanelHost
  extends NativeLegacyTextRendererHost {
  uiRecord:NativeRecord;
  configRecord:NativeRecord;
  keyRecord:NativeRecord;
  handlerPointer:number;
  lastTextRecord:number;
  paneFlag:number;
  iconBuffer:Uint8Array;
  textRecord(unitId:number):{record:NativeRecord;handle:number}|undefined;
  effectPosition(record:NativeRecord):{x:number;y:number}|undefined;
  effectType(record:NativeRecord):number;
  portraitIndex(record:NativeRecord):number;
}

function signedDivide8(value:number):number{
  return (value+((value>>31)&7))>>3;
}

export interface NativeLegacyBattleTextLayout {
  captureX:number;
  captureY:number;
  orientation:number;
}

/**
 * Captured caller-stack values for the 0x42CF48 non-actor/default branch.
 * The native routine reads these locals without assigning them, so they must
 * come from a live caller capture rather than a fabricated zero layout.
 */
export const NATIVE_LEGACY_BATTLE_TEXT_STACK_LAYOUT={
  captureX:0x30,captureY:0x40,orientation:0
} as const;

export interface NativeLegacyBattleText42cb6dHost
  extends NativeAnimatedMessageHost {
  configRecord:NativeRecord;
  keyRecord:NativeRecord;
  lastTextRecord:unknown;
  paneFlag:number;
  captureBuffer:Uint8Array;
  unitRecord(index:number):NativeRecord|undefined;
  recordIdentity?(record:NativeRecord):unknown;
  readWord(address:number):number;
  defaultStackLayout():NativeLegacyBattleTextLayout|undefined;
  layoutSink?(layout:{
    panelX:number;panelY:number;captureX:number;captureY:number;
    horizontal:number;
    orientation:number;isActor:boolean;
  }):void;
}

/**
 * Original 0x42CB6D runtime-mode-three battle text panel.
 *
 * The actor branch preserves the native edge/middle origin formulas, pane
 * toggle, portrait orientation resources, four-pixel header capture, three
 * text rows and 15/10/20/3 speed selection. The original non-actor branch
 * consumes three uninitialized stack locals; callers must supply their live
 * captured values through `defaultStackLayout`, otherwise this explicit
 * unsupported boundary is reported instead of inventing coordinates.
 */
export const nativePresentLegacyBattleText42cb6d=defineNativeFunction(
  {
    address:'0x0042CB6D',
    name:'FUN_0042cb6d',
    evidence:
      'docs/native-main/pseudocode/0042cb6d.c; non-actor stack locals are ' +
      'explicit captured inputs'
  },
  (
    text:Uint8Array,unitIdValue:number,flags:number,
    host:NativeLegacyBattleText42cb6dHost
  ):number=>{
    const unitId=unitIdValue>>>0;
    const subject=unitId<0x200?host.unitRecord(unitId):undefined;
    const worldWidth=host.call('455e44',0x004b4250)|0;
    const worldHeight=host.call('455e6b',0x004b4250)|0;
    const columns=(worldWidth/0x30)&0xff;
    const rows=(worldHeight/0x30)&0xff;
    const halfColumns=Math.trunc(columns/2)&0xff;
    const halfRows=Math.trunc(rows/2)&0xff;
    const centerX=halfColumns*0x30;
    const centerY=halfRows*0x30;

    const actorSlot=subject
      ?(host.call('477adc',subject)|0)&0xff
      :0xff;
    const actorClass=subject&&actorSlot!==0xff
      ?host.call('418c90',subject)|0
      :0;
    const isActor=subject!==undefined
      &&actorSlot!==0xff
      &&actorClass===2;

    let panelX:number;
    let panelY:number;
    let captureX:number;
    let captureY:number;
    let orientation:number;
    if(!isActor){
      panelX=centerX-0xd8;
      panelY=centerY-0x30;
      const captured=host.defaultStackLayout();
      if(!captured){
        throw new RangeError(
          'Native 0x42CB6D non-actor caller stack layout is not captured'
        );
      }
      captureX=captured.captureX;
      captureY=captured.captureY;
      orientation=captured.orientation;
    }else{
      const coordinates=host.call('403360',subject);
      const packed=host.readWord(Number(coordinates));
      const actorX=packed&0xff;
      const actorY=(packed>>>8)&0xff;
      const viewX=host.call('451a93',0x004b4250)|0;
      const viewY=host.call('451aa4',0x004b4250)|0;
      const deltaX=(actorX-(Math.trunc(viewX/0x30)&0xff))&0xff;
      const deltaY=(actorY-(Math.trunc(viewY/0x30)&0xff))&0xff;

      if(deltaX<2||columns-2<=deltaX){
        if(deltaX<2){
          captureX=(deltaX+1)*0x30;
          panelX=captureX+0x10;
          orientation=3;
        }else{
          panelX=deltaX*0x30-0x1c0;
          captureX=deltaX*0x30-0x10;
          orientation=1;
        }
        if(deltaY<halfRows){
          panelY=deltaY*0x30+8;
        }else{
          panelY=(deltaY+1)*0x30-0x68;
        }
        captureY=deltaY*0x30+0x10;
      }else{
        if(deltaX*0x30<200){
          panelX=(deltaX-1)*0x30+8;
        }else if((deltaX+1)*0x30+200<worldWidth){
          panelX=deltaX*0x30-0xb8;
        }else{
          panelX=(columns-1)*0x30-0x1b8;
        }
        captureX=deltaX*0x30+0x10;
        if(deltaY<halfRows){
          captureY=(deltaY+1)*0x30;
          panelY=captureY+0x10;
          orientation=0;
        }else{
          panelY=deltaY*0x30-0x70;
          captureY=deltaY*0x30-0x10;
          orientation=2;
        }
      }
      panelX+=host.call('451a4f',0x004b4250)|0;
      panelY+=host.call('451a60',0x004b4250)|0;
      captureX+=host.call('451a4f',0x004b4250)|0;
      captureY+=host.call('451a60',0x004b4250)|0;
    }

    const paced=(flags&0x10)!==0;
    host.call('42c557');
    host.call('41e5db');
    host.call('40ed36',0x00492f38,4);
    host.call('40ecbc',0x00492f38,0);
    const subjectIdentity=subject
      ?host.recordIdentity?.(subject)??subject
      :null;
    if(host.lastTextRecord!==subjectIdentity){
      host.paneFlag=host.paneFlag===0?1:0;
      host.lastTextRecord=subjectIdentity;
    }
    if(unitId===0)host.paneFlag=1;
    const horizontal=host.paneFlag!==0?0x50:0;
    host.layoutSink?.({
      panelX,panelY,captureX,captureY,horizontal,orientation,isActor
    });

    host.call('47e251',captureX,captureY,0x10,0x10,host.captureBuffer);
    host.call(
      '4735bb',0x004b6930,panelX,panelY,0x1b0,0x60,0
    );
    host.call('47d1f1',4,0x1f,0);

    if(isActor){
      const icon=new Uint8Array(0x100);
      if(orientation===0){
        host.call(
          '47fcfd',host.call('47fa40',0x004aeb50,0x197c0,0,4),
          icon,0x100
        );
        host.call('41ed5c',icon,0x10,0x10);
      }else if(orientation===1){
        host.call(
          '41ee53',0x10,0x10,
          host.call('47fa40',0x004aeb50,0x196c0,0,4),icon
        );
      }else if(orientation===2){
        host.call(
          '47fcfd',host.call('47fa40',0x004aeb50,0x197c0,0,4),
          icon,0x100
        );
      }else{
        host.call(
          '47fcfd',host.call('47fa40',0x004aeb50,0x196c0,0,4),
          icon,0x100
        );
      }
      host.call('47e09b',captureX,captureY,0x10,0x10,icon);
    }

    const portrait=host.call('4075a7',subject);
    host.call(
      '41e8e1',panelX+horizontal+0x168,panelY+8,portrait
    );
    host.call('40ec84',0x00492f38,0x3a);
    host.call(
      'MoveToXY',0x00492f38,
      signedDivide8(panelX+horizontal+0x10),panelY+6
    );
    host.call('40faa0',host.call('407757',subject));
    host.call(
      '41e6a3',panelX+horizontal+0x20,panelY+0x1a,
      0x120,0x40,0,0x12
    );
    host.call('47d1f1',4,0x1f,0);
    host.call(
      '47e09b',panelX+horizontal+0x150,panelY+0x3c,
      0x10,0x10,
      host.call(
        '47fa40',0x004aeb50,horizontal===0?0x199c0:0x198c0,0,4
      )
    );
    host.call(
      '47e09b',panelX+horizontal+0x10,panelY+0x1a,
      0x10,0x40,host.call('47fa40',0x004aeb50,0x19ac0,0,4)
    );
    host.call(
      '47e09b',panelX+horizontal+0x140,panelY+0x1a,
      0x10,0x40,host.call('47fa40',0x004aeb50,0x19ec0,0,4)
    );
    host.call('41e5f6');

    let cursor=0;
    let first=true;
    const configuredSpeed=nativeConfigByte10(host.configRecord);
    const textPacing=configuredSpeed!==0;
    let speed=configuredSpeed;
    if((nativePointerWord00(host.keyRecord)&0x800)!==0)speed=3;
    while((text[cursor]??0)!==0){
      let rowY=0x1e;
      if(!first){
        host.call('41e5db');
        host.call(
          '41e6a3',panelX+horizontal+0x20,panelY+0x1a,
          0x120,0x40,0,0x12
        );
        host.call('41e5f6');
      }
      host.call('SendMessageA',host.mainWindow,0x202,0,0);
      host.call('40ec84',0x00492f38,0x1f);
      for(let line=0;line<3&&(text[cursor]??0)!==0;line++){
        const consumed=host.call(
          '42c8b0',
          signedDivide8(panelX+horizontal+0x20),
          panelY+rowY,text.subarray(cursor),textPacing?1:0
        );
        cursor+=Math.max(0,consumed|0);
        rowY+=0x14;
      }
      host.call('426066',0x00497fb0);
      host.call('SendMessageA',host.mainWindow,0x202,0,0);
      if(speed===0)host.call('42c646',0x0f);
      else if(speed===1)host.call('42c646',10);
      else if(speed===2)host.call('42c646',0x14);
      else host.call('42c733');
      first=false;
    }
    host.call('426066',0x00497fb0);
    host.call('473623',0x004b6930);
    if(isActor){
      host.call(
        '47e09b',captureX,captureY,0x10,0x10,host.captureBuffer
      );
    }
    return 1;
  }
);

/**
 * Original 0x42D5F1 battle text/message panel controller. Runtime mode three
 * and ids below 0x200 take the 0x42CB6D alternate path. The main path toggles
 * the native pane side, computes the record/icon and free-text layouts, then
 * consumes up to four lines per row with the original 0x1E/0x14 row spacing.
 */
export const nativePresentBattleText=defineNativeFunction(
  {
    address:'0x0042D5F1',
    name:'FUN_0042d5f1',
    evidence:
      'docs/native-main/pseudocode/0042d5f1.c; ' +
      'GDI, resource and message-window operations remain host sinks'
  },
  (
    text:Uint8Array,
    unitId:number,
    flags:number,
    host:NativeBattleTextPanelHost
  ):number=>{
    if(host.runtimeModeIsThree()&&(unitId>>>0)<0x200){
      return host.call('42cb6d',text,unitId,flags);
    }

    const active=host.textRecord(unitId>>>0);
    if(host.lastTextRecord!==(active?.handle??0)){
      host.paneFlag=host.paneFlag===0?1:0;
      host.lastTextRecord=active?.handle??0;
    }
    if(unitId===0)host.paneFlag=1;

    const recordMode=Boolean(active);
    const width=nativeDialogDword14(host.uiRecord)>>>0;
    const height=nativeDialogDword18(host.uiRecord)>>>0;
    const effectPosition=active
      ?(host.effectPosition(active.record)??{x:0,y:0})
      :{x:0,y:0};
    let panelX:number;
    let panelY:number;
    if(!active){
      panelX=(width>>1)-0xa0;
      panelY=((height-0x5a)>>>1)-0x10;
    }else{
      panelX=host.paneFlag!==0?0x10:width-0x1c0;
      if(((height-0x28)>>>1)<effectPosition.y)panelY=0x38;
      else if((host.handlerPointer>>>0)===0)panelY=height-0xa2;
      else panelY=height-0x70;
    }

    const horizontal=(host.paneFlag!==0?0x50:0)>>>0;
    const mode=(flags&0xc0)>>>6;
    void mode;
    let iconX=0xffffffff;
    let iconSaved=false;

    host.call('42c557');
    host.call('41e5db');
    host.call('40ed36',0x00492f38,4);
    host.call('40ecbc',0x00492f38,0);

    if(!active){
      host.call('4735bb',0x004b6930,panelX,panelY,0x150,0x90,0);
    }else{
      if(!recordMode)throw new Error('Native text record branch cannot be empty');
      const effectType=host.effectType(active.record);
      if(effectType!==0xff){
        host.call('47d1f1',4,0x1f,0);
        iconX=effectType===3?effectPosition.x-0x10:effectPosition.x+0x28;
        iconSaved=true;
        host.call(
          '47e251',iconX,effectPosition.y-0x10,0x18,0x18,host.iconBuffer
        );
        const resource=host.call('47fa40',0x004aeb50,0x840,0,4);
        host.call(
          '47e09b',iconX,effectPosition.y-0x10,0x18,0x18,
          resource+(effectType!==1?0x240:0)
        );
      }

      host.call('4735bb',0x004b6930,panelX,panelY,0x1b0,0x60,0);
      host.call('47d1f1',4,0x1f,0);
      const portrait=host.portraitIndex(active.record);
      // 0x42D5F1 applies mask 0xFFFFFEA0 to the portrait branch: the
      // left-owned pane places its 64x80 portrait at +8, not at +0x1B8.
      const portraitX=host.paneFlag!==0?panelX+0x08:panelX+0x168;
      host.call(
        '41e8e1',portraitX,panelY+8,portrait
      );
      host.call('40ec84',0x00492f38,0x3a);
      const cursorX=panelX+horizontal+0x10;
      host.call(
        'MoveToXY',0x00492f38,signedDivide8(cursorX),panelY+6
      );
      host.call('40faa0',host.call('407757',active.record));
      host.call(
        '41e6a3',panelX+horizontal+0x20,panelY+0x1a,
        0x120,0x40,0,0x12
      );
      host.call('47d1f1',4,0x1f,0);
      const iconResource=host.call(
        '47fa40',0x004aeb50,horizontal===0?0x199c0:0x198c0,0,4
      );
      const pointerX=host.paneFlag!==0?panelX+0x50:panelX+0x150;
      host.call(
        '47e09b',pointerX,panelY+0x3c,
        0x10,0x10,iconResource
      );
      const leftFrame=host.call('47fa40',0x004aeb50,0x19ac0,0,4);
      host.call(
        '47e09b',panelX+horizontal+0x10,panelY+0x1a,
        0x10,0x40,leftFrame
      );
      const rightFrame=host.call('47fa40',0x004aeb50,0x19ec0,0,4);
      host.call(
        '47e09b',panelX+horizontal+0x140,panelY+0x1a,
        0x10,0x40,rightFrame
      );
    }
    host.call('41e5f6');

    let cursor=0;
    let firstRow=true;
    let speed=nativeConfigByte10(host.configRecord);
    const menuPaced=speed!==0;
    if((nativePointerWord00(host.keyRecord)&0x800)!==0)speed=3;
    const maxRows=active?3:4;
    const xBase=active
      ?signedDivide8(panelX+horizontal+0x20)
      :signedDivide8(panelX+0x18);

    while((text[cursor]??0)!==0){
      let rowY=(active?10:0)+0x14;
      if(!firstRow){
        host.call('41e5db');
        if(active){
          host.call(
            '41e6a3',panelX+horizontal+0x20,panelY+0x1a,
            0x120,0x40,0,0x12
          );
        }else{
          host.call('473202',panelX,panelY,0x150,0x90,0,0);
        }
        host.call('41e5f6');
      }

      host.call('SendMessageA',0x202,0,0);
      host.call('40ec84',0x00492f38,active?0x1f:0xac);
      let line=0;
      while((text[cursor]??0)!==0&&line<maxRows){
        const consumed=host.call(
          '42c8b0',xBase,panelY+rowY,text.subarray(cursor),menuPaced?1:0
        );
        cursor+=Math.max(0,consumed|0);
        rowY+=active?0x14:0x1e;
        line++;
      }

      host.call('426066',0x00497fb0);
      host.call('SendMessageA',0x202,0,0);
      if(speed===0)host.call('42c646',0x0f);
      else if(speed===1)host.call('42c646',10);
      else if(speed===2)host.call('42c646',0x14);
      else host.call('42c733');
      firstRow=false;
    }

    host.call('426066',0x00497fb0);
    host.call('473623',0x004b6930);
    if(iconSaved){
      host.call(
        '47e09b',iconX,effectPosition.y-0x10,0x18,0x18,host.iconBuffer
      );
    }
    return 1;
  }
);

export interface NativeChoicePanelHost {
  mainWindow:unknown;
  windowWidth():number;
  windowHeight():number;
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x42DE12 three-row dialogue choice panel. The native panel is
 * centered from the client dimensions, draws fifteen portrait blend stages,
 * lays out up to three rows through 0x42C8B0, then hit-tests the native
 * cursor against the 0x120x0x12 row rectangles.
 */
export const nativePresentChoicePanel42de12=defineNativeFunction(
  {
    address:'0x0042DE12',
    name:'FUN_0042de12',
    evidence:
      'docs/native-main/pseudocode/0042de12.c; ' +
      'resource and drawing operations remain explicit host calls'
  },
  (
    text:Uint8Array,choiceIndex:number,host:NativeChoicePanelHost
  ):number=>{
    const halfWidth=Math.trunc(host.windowWidth()/2);
    const halfHeight=Math.trunc(host.windowHeight()/2);
    host.call('42c557');
    host.call('40ed36',0x00492f38,4);
    host.call('40ecbc',0x00492f38,0);
    host.call('41e5db');
    host.call(
      '4735bb',0x004b6930,halfWidth-0xd8,halfHeight-0x30,
      0x1b0,0x60,1
    );
    host.call('41e5f6');
    host.call('47d1f1',4,0x1f,0);
    const portrait=host.call('47fa40',0x004ae4c8,0xb100,0,4);
    host.call(
      '41fc89',0x004ac538,
      host.call('4075a7',0x004a1b68+choiceIndex*0x48),
      portrait
    );
    const destination=host.call('47fa40',0x004ae4c8,0xc500,0,4);
    host.call(
      '47e251',halfWidth-0xd0,halfHeight-0x28,0x40,0x50,destination
    );
    for(let stage=0x0f;stage!==0;stage--){
      host.call('41e5db');
      const output=host.call('47fa40',0x004ae4c8,0xd900,0,4);
      const source=host.call('47fa40',0x004ae4c8,0xc500,0,4);
      const portraitSource=host.call('47fa40',0x004ae4c8,0xb100,0,4);
      host.call(
        '42fd5a',0x40,0x50,portraitSource,source,output,
        stage,1,0,0
      );
      host.call(
        '47e09b',halfWidth-0xd0,halfHeight-0x28,0x40,0x50,
        host.call('47fa40',0x004ae4c8,0xd900,0,4)
      );
      host.call('41e5f6');
      host.call('403340',0x004b1b18,1);
      host.call('42c4e0');
    }
    host.call('47d1f1',4,0x1f,0);
    host.call('41e5db');
    host.call(
      '41e6a3',halfWidth-0x68,halfHeight-0x16,0x120,0x40,0,0x12
    );
    host.call('47d1f1',4,0x1f,0);
    host.call(
      '47e09b',halfWidth-0x88,halfHeight+0x0c,0x10,0x10,
      host.call('47fa40',0x004aeb50,0x198c0,0,4)
    );
    host.call(
      '47e09b',halfWidth-0x78,halfHeight-0x16,0x10,0x40,
      host.call('47fa40',0x004aeb50,0x19ac0,0,4)
    );
    host.call(
      '47e09b',halfWidth+0xb8,halfHeight-0x16,0x10,0x40,
      host.call('47fa40',0x004aeb50,0x19ec0,0,4)
    );

    let cursor=0;
    const textCellX=Math.trunc((halfWidth-0x68)/8);
    const rowPositions=[0,0,0];
    let rowBytes=0;
    let rowY=0x1e;
    host.call('SendMessageA',host.mainWindow,0x202,0,0);
    host.call('40ec84',0x00492f38,0x1f);
    while((text[cursor]??0)!==0&&rowBytes<3){
      if(rowBytes!==0)host.call('41e5db');
      const consumed=host.call(
        '42c8b0',textCellX,halfHeight-0x30+rowY,
        text.subarray(cursor),0
      );
      cursor+=Math.max(0,consumed|0);
      rowPositions[rowBytes]=halfHeight-0x31+rowY;
      rowY+=0x14;
      host.call('41e5f6');
      host.call('403340',0x004b1b18,10);
      host.call('42c4e0');
      rowBytes++;
    }
    host.call('426066',0x00497fb0);
    host.call('SendMessageA',host.mainWindow,0x202,0,0);
    const alignedX=(textCellX<<3);
    const rowStride=0x1440;
    host.call(
      '47e251',alignedX,rowPositions[0],0x120,0x40,
      host.call('47fa40',0x004ae4c8,0x6900,0,4)
    );
    for(let row=0;row<rowBytes;row++){
      host.call(
        '47e251',alignedX,rowPositions[row],0x120,0x12,
        host.call('47fa40',0x004ae4c8,row*rowStride,0,4)
      );
      host.call(
        '42e42b',
        host.call('47fa40',0x004ae4c8,row*rowStride,0,4),
        0x120,0x12,0
      );
    }
    host.call('47d1f1',4,0x1f,0);
    while(true){
      host.call('47eac4');
      const cursorX=host.call('425c26',0x00497fb0);
      const cursorY=host.call('425c37',0x00497fb0);
      let selected=0xff;
      host.call('41e5db');
      host.call(
        '47e09b',alignedX,rowPositions[0],0x120,0x40,
        host.call('47fa40',0x004ae4c8,0x6900,0,4)
      );
      if(alignedX<=cursorX&&cursorX<alignedX+0x120){
        for(let row=0;row<rowBytes;row++){
          if(
            rowPositions[row]!<=cursorY
            &&cursorY<rowPositions[row]!+0x12
          ){
            host.call(
              '47e09b',alignedX,rowPositions[row],0x120,0x12,
              host.call('47fa40',0x004ae4c8,row*rowStride,0,4)
            );
            selected=row;
            break;
          }
        }
      }
      host.call('41e5f6');
      if(selected!==0xff&&host.call('42c56b')===1){
        host.call(
          '42e42b',
          host.call('47fa40',0x004ae4c8,selected*rowStride,0,4),
          0x120,0x12,1
        );
        host.call(
          '47e09b',alignedX,rowPositions[selected],0x120,0x12,
          host.call('47fa40',0x004ae4c8,selected*rowStride,0,4)
        );
        host.call('403340',0x004b1b18,2);
        host.call('42c4e0');
        host.call('426066',0x00497fb0);
        host.call('473623',0x004b6930);
        return selected;
      }
    }
  }
);

export interface NativeActorTextPresentationHost {
  actors:readonly {bytes:Uint8Array}[];
  call(address:string,...args:unknown[]):number;
  readWord(address:number):number;
}

/**
 * Original 0x459777 actor-aware battle text presentation. It first searches
 * the requested unit, then the fallback unit; class-2 actors center the camera
 * and optionally refresh their acted state around 0x42D5F1.
 */
export const nativePresentActorText459777=defineNativeFunction(
  {
    address:'0x00459777',
    name:'FUN_00459777',
    evidence:
      'docs/native-main/pseudocode/00459777.c; ' +
      'text, camera and actor presentation leaves remain host calls'
  },
  (
    text:Uint8Array,unitId:number,fallbackUnitId:number,
    host:NativeActorTextPresentationHost
  ):void=>{
    let actor:{bytes:Uint8Array}|undefined;
    for(let index=0;index<0x73;index++){
      const candidate=host.actors[index];
      if(candidate&&host.call('45f670',candidate)===unitId){
        actor=candidate;
        break;
      }
    }
    if(!actor||host.call('418c90',actor)!==2){
      for(let index=0;index<0x73;index++){
        const candidate=host.actors[index];
        if(candidate&&host.call('45f670',candidate)===fallbackUnitId){
          actor=candidate;
          break;
        }
      }
    }
    if(!actor||host.call('418c90',actor)!==2){
      host.call('42c557');
      host.call('42d5f1',text,fallbackUnitId,0);
      return;
    }

    const coordinates=host.call('403360',actor);
    const packed=host.readWord(coordinates);
    host.call(
      '45503f',0x004b4250,packed&0xff,(packed>>>8)&0xff
    );
    if(
      host.call('425af0',actor,2)===0
      ||host.call('425af0',actor,4)===0
    ){
      host.call('42c557');
      const id=host.call('45f670',actor);
      host.call('42d5f1',text,id,0);
    }else{
      host.call('406690',actor,6);
      host.call('43fcc9',actor);
      host.call('42c557');
      const id=host.call('45f670',actor);
      host.call('42d5f1',text,id,0);
      host.call('442718',actor,6);
      host.call('43fcc9',actor);
    }
  }
);

export interface NativeCenteredBannerHost {
  mainWindow:unknown;
  clientRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  call(address:string,...args:unknown[]):number;
}

/**
 * Original 0x40B940 centered two-stage banner. Style indices below five use
 * a fixed resource table; the first resource and then the supplied text each
 * receive the same 0x20x0x40 centered draw with 0x14/0x28 waits.
 */
export const nativePresentCenteredBanner40b940=defineNativeFunction(
  {
    address:'0x0040B940',name:'FUN_0040b940',
    evidence:
      'docs/native-main/pseudocode/0040b940.c; ' +
      'GDI text panels and presentation waits remain host calls'
  },
  (
    style:number,text:unknown,host:NativeCenteredBannerHost
  ):void=>{
    if(style>=5)return;
    const resources=[0x0048b204,0x0048b20c,0x0048b214,0x0048b21c];
    if(host.call('40be40',0x004b6a98)!==0){
      host.call('476870');
      host.call('476882');
    }
    host.call('40ed36',0x00492f38,4);
    host.call('40ed0a',0x00492f38,0);
    host.call('40ecbc',0x00492f38,0);
    const rect=host.clientRect(host.mainWindow);
    rect.top+=0x28;
    const draw=(resource:unknown,delay:number):void=>{
      host.call('47d340');
      host.call(
        '41ecf8',rect.left,rect.top,rect.right,rect.bottom,
        0x40,2,0x18,resource,1
      );
      host.call(
        '41ecf8',rect.left,rect.top,rect.right,rect.bottom,
        0x40,1,0x15,resource,1
      );
      host.call('40ec84',0x00492f38,0x12);
      host.call(
        '41e9b4',rect.left,0x20,0x40,resource,1,0,0
      );
      host.call('41e405');
      host.call('403340',0x004b1b18,0x14);
      host.call('42c646',delay);
      host.call('41e5c2');
    };
    draw(resources[style],0x14);
    draw(text,0x28);
  }
);
