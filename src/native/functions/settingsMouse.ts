import {defineNativeFunction} from '../registry';

export interface NativeSettingsPoint {
  x:number;
  y:number;
}

export interface NativeSettingsRect {
  left:number;
  top:number;
  right:number;
  bottom:number;
}

/** Original 0x45DF3C two-row settings hit test. */
export const nativeHitTestSettingsRows=defineNativeFunction(
  {
    address:'0x0045DF3C',
    name:'FUN_0045df3c',
    evidence:'docs/native-main/pseudocode/0045df3c.c'
  },
  (
    point:NativeSettingsPoint,rectangles:readonly NativeSettingsRect[]
  ):number=>{
    for(let index=0;index<2;index++){
      const rect=rectangles[index];
      if(rect&&point.x>=rect.left&&point.x<rect.right
        &&point.y>=rect.top&&point.y<rect.bottom)return index;
    }
    return 0xff;
  }
);

export interface NativeSettingsMouseHost {
  getCapture():unknown;
  settingsWindow():unknown;
  setCapture(window:unknown):void;
  releaseCapture():void;
  updateBold():void;
  render():void;
}

/** Original 0x45DFA6 settings row mouse-down capture. */
export const nativePressSettingsRow=defineNativeFunction(
  {
    address:'0x0045DFA6',
    name:'FUN_0045dfa6',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045dfa6.c'
  },
  (
    record:{bytes:Uint8Array},point:NativeSettingsPoint,
    rectangles:readonly NativeSettingsRect[],host:NativeSettingsMouseHost
  ):number=>{
    if(record.bytes.length<=0x104){
      throw new RangeError('Native settings mouse state is truncated');
    }
    const row=nativeHitTestSettingsRows(point,rectangles);
    if(row<2){
      host.setCapture(host.settingsWindow());
      record.bytes[0x104]=row;
      host.updateBold();
      host.render();
    }
    return row;
  }
);

/** Original 0x45E002 settings hover/capture update. */
export const nativeUpdateSettingsHover=defineNativeFunction(
  {
    address:'0x0045E002',
    name:'FUN_0045e002',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045e002.c'
  },
  (
    record:{bytes:Uint8Array},point:NativeSettingsPoint,
    rectangles:readonly NativeSettingsRect[],host:NativeSettingsMouseHost
  ):number=>{
    if(record.bytes.length<=0x104){
      throw new RangeError('Native settings hover state is truncated');
    }
    const row=host.getCapture()===host.settingsWindow()
      ?nativeHitTestSettingsRows(point,rectangles):0xff;
    if(record.bytes[0x104]!==row){
      record.bytes[0x104]=row;
      host.render();
    }
    return row;
  }
);

export interface NativeSettingsReleaseHost extends NativeSettingsMouseHost {
  currentSpeed():number;
  setCurrentSpeed(speed:number):void;
  setSecondarySpeed(speed:number):void;
  speedValue(row:number):number;
  applySpeed(speed:number):void;
  refreshList():void;
}

/** Original 0x45E063 settings mouse-up selection and speed cycling. */
export const nativeReleaseSettingsRow=defineNativeFunction(
  {
    address:'0x0045E063',
    name:'FUN_0045e063',
    status:'partial',
    evidence:'docs/native-main/pseudocode/0045e063.c'
  },
  (
    record:{bytes:Uint8Array},point:NativeSettingsPoint,
    rectangles:readonly NativeSettingsRect[],
    host:NativeSettingsReleaseHost
  ):number=>{
    if(record.bytes.length<=0x104){
      throw new RangeError('Native settings release state is truncated');
    }
    let row=0xff;
    if(host.getCapture()===host.settingsWindow()){
      row=nativeHitTestSettingsRows(point,rectangles);
      host.releaseCapture();
    }
    if(row<2){
      record.bytes[0x104]=0xff;
      if(row===1){
        const current=host.currentSpeed();
        if(current>1&&current<6){
          let next=current+1;
          if(next>5)next=2;
          host.setCurrentSpeed(next);
          host.setSecondarySpeed(next);
        }
      }
      const speed=host.speedValue(row);
      host.setCurrentSpeed(speed);
      host.applySpeed(speed);
      host.refreshList();
      host.render();
    }else if(record.bytes[0x104]<2){
      record.bytes[0x104]=0xff;
      host.render();
    }
    return row;
  }
);
