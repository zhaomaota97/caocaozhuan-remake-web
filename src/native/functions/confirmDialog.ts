import {defineNativeFunction} from '../registry';

export interface NativeConfirmDialogRect {
  id:number;
  x:number;
  y:number;
  width:number;
  height:number;
  style:number;
}

export interface NativeConfirmDialogMeasure {
  width:number;
  height:number;
}

export interface NativeConfirmDialogLayoutHost {
  measureText(text:string):NativeConfirmDialogMeasure;
  dialogItemRect(id:number):NativeConfirmDialogRect|undefined;
  setDialogItemRect(rect:NativeConfirmDialogRect):void;
  dialogItemStyle(id:number):number|undefined;
  setDialogItemStyle(id:number,style:number):void;
  setDialogItemText(id:number,text:string):void;
  setDialogWindowText(text:string|null):void;
  resizeDialog(extraWidth:number,extraHeight:number):void;
  clientWidth():number;
  dialogButtons():readonly NativeConfirmDialogRect[];
  setDialogButtonPosition(id:number,x:number,y:number):void;
  focusDialogButton(id:number):void;
  themeDialog():void;
}

/**
 * Original 0x46F335 message-dialog sizing and button layout.
 *
 * The native routine creates a 9-point GB2312 SimSun font, measures each
 * newline-delimited line, grows the 0x534 message control and enclosing
 * window, then redistributes the sorted buttons across the new client width.
 * GDI font creation, child-window enumeration and common-control theming are
 * represented by the host adapter.
 */
export const nativeLayoutConfirmDialog=defineNativeFunction(
  {
    address:'0x0046F335',
    name:'FUN_0046f335',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0046f335.c'
  },
  (
    message:string,
    title:string|null,
    styleBit:number,
    host:NativeConfirmDialogLayoutHost
  ):void=>{
    let textWidth=0;
    let textHeight=0;
    let lineStart=0;
    for(let index=0;index<=message.length;index++){
      const terminator=index===message.length||message[index]==='\n';
      if(!terminator)continue;
      const line=message.slice(lineStart,index)||'I';
      const extent=host.measureText(line);
      textWidth=Math.max(textWidth,extent.width);
      textHeight+=extent.height;
      lineStart=index+1;
      if(index===message.length)break;
    }
    const initial=host.dialogItemRect(0x534);
    if(!initial)throw new Error('Native confirm message control 0x534 is missing');
    const messageWidth=Math.max(initial.width,textWidth);
    const messageHeight=textHeight;
    const verticalOffset=messageHeight<initial.height
      ?Math.trunc((initial.height-messageHeight)/2):0;
    host.setDialogItemRect({
      ...initial,
      y:initial.y+verticalOffset,
      width:messageWidth,
      height:messageHeight
    });

    const extraWidth=Math.max(0,messageWidth-initial.width);
    const extraHeight=Math.max(0,messageHeight-initial.height);
    const currentStyle=host.dialogItemStyle(0x534);
    if(currentStyle===undefined){
      throw new Error('Native confirm message control 0x534 has no style');
    }
    host.setDialogItemStyle(0x534,(currentStyle&-2)|(styleBit&1));
    host.setDialogItemText(0x534,message);
    if(title!==null)host.setDialogWindowText(title);
    host.resizeDialog(extraWidth,extraHeight);

    const availableWidth=host.clientWidth();
    const buttons=[...host.dialogButtons()];
    for(let index=1;index<buttons.length;index++){
      const button=buttons[index]!;
      let insertion=index;
      while(insertion>0&&button.x<buttons[insertion-1]!.x){
        buttons[insertion]=buttons[insertion-1]!;
        insertion--;
      }
      buttons[insertion]=button;
    }
    const buttonWidth=buttons.reduce((total,button)=>total+button.width,0);
    const remaining=availableWidth-buttonWidth;
    let cursor=0;
    for(let index=0;index<buttons.length;index++){
      const button=buttons[index]!;
      const x=cursor+Math.trunc(remaining*(index+1)/(buttons.length+1));
      host.setDialogButtonPosition(button.id,x,button.y+extraHeight);
      cursor+=button.width;
      if((button.style&1)===1)host.focusDialogButton(button.id);
    }
    host.themeDialog();
  }
);
