import {defineNativeFunction} from '../registry';

export interface NativeNameTooltipState {
  visible:boolean;
  text:string;
  anchorX:number;
  anchorY:number;
}

export interface NativeNameTooltipLayout {
  visible:boolean;
  x:number;
  y:number;
  width:number;
  height:number;
}

export interface NativeHoverUnit {
  slot:number;
  anchorX:number;
  anchorY:number;
  status:number;
  type:number;
  terrain:number;
  label:string;
}

export interface NativeHoveredTerrain {
  slot:number;
  terrain:number;
  label:string;
  anchorX:number;
  anchorY:number;
}

/**
 * Original 0x429D71 hovered-unit terrain selection.
 *
 * The native render list is searched from its final entry backwards. A record
 * only participates when status bit 0x8001 is set and its type is not
 * 0x3000; the pointer must be inside the native 48x64 screen rectangle at
 * +0x1E/+0x20. Reaching this branch also clears the previous NamePut text.
 */
export const nativeSelectHoveredTerrain=defineNativeFunction(
  {
    address:'0x00429D71',
    name:'FUN_00429d71',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00429d71.c'
  },
  (
    units:readonly NativeHoverUnit[],pointerX:number,pointerY:number
  ):NativeHoveredTerrain|undefined=>{
    for(let index=units.length-1;index>=0;index--){
      const unit=units[index]!;
      if((unit.status&0x8001)!==0x8001)continue;
      if((unit.type&0xf000)===0x3000)continue;
      if(unit.anchorX===0xffff||unit.anchorY===0xffff)continue;
      if(pointerX<unit.anchorX||unit.anchorX+0x30<pointerX)continue;
      if(pointerY<unit.anchorY||unit.anchorY+0x40<pointerY)continue;
      if(unit.terrain===0xffff)return undefined;
      return{
        slot:unit.slot,
        terrain:unit.terrain,
        label:unit.label,
        anchorX:unit.anchorX,
        anchorY:unit.anchorY
      };
    }
    return undefined;
  }
);

/**
 * Original 0x460B9E NamePut hide wrapper. The native controller stores an
 * inverted visibility flag at +8; this value object exposes visibility and
 * clears the copied label with the same observable effect.
 */
export const nativeHideNameTooltip=defineNativeFunction(
  {
    address:'0x00460B9E',
    name:'FUN_00460b9e',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00460b9e.c'
  },
  (state:NativeNameTooltipState):void=>{
    state.visible=false;
    state.text='';
  }
);

/**
 * Original 0x460936 NamePut positioning after 0x429D71 has selected the
 * hovered actor and terrain label.
 *
 * `textBytes` is `lstrlenA`: each GBK double-byte character contributes two
 * bytes. The native window is always 0x14 high and `textBytes * 8 + 0x10`
 * wide. Placement checks the client rectangle, flips left when the right edge
 * would overlap the viewport, clamps the vertical anchor to 0x48, then moves
 * the child window to `(anchor + (0x20,-0x20))`.
 */
export const nativeNameTooltipLayout=defineNativeFunction(
  {
    address:'0x00460936',
    name:'FUN_00460936',
    status:'partial',
    evidence:'docs/native-main/pseudocode/00460936.c'
  },
  (
    state:NativeNameTooltipState,
    enabled:boolean,text:string,textBytes:number,
    anchorX:number,anchorY:number,
    viewportWidth:number,viewportHeight:number
  ):NativeNameTooltipLayout=>{
    if(
      textBytes===0
      ||!enabled
      ||anchorY<0x28
      ||anchorX<0
      ||viewportWidth<anchorX
      ||viewportHeight<anchorY
    ){
      nativeHideNameTooltip(state);
      return{visible:false,x:0,y:0,width:0,height:0};
    }
    if(
      state.visible
      &&state.text===text
      &&Math.abs(state.anchorX-anchorX)<=8
      &&Math.abs(state.anchorY-anchorY)<=8
    ){
      return{
        visible:true,
        x:state.anchorX+0x20,
        y:state.anchorY-0x20,
        width:textBytes*8+0x10,
        height:0x14
      };
    }
    nativeHideNameTooltip(state);
    const width=textBytes*8+0x10;
    const height=0x14;
    let x=anchorX;
    let y=anchorY;
    if(viewportWidth-width-0x20<=x)x-=width+0x28;
    if(y-0x20<0x28)y=0x48;
    state.visible=true;
    state.text=text;
    state.anchorX=x;
    state.anchorY=y;
    return{
      visible:true,
      x:x+0x20,
      y:y-0x20,
      width,
      height
    };
  }
);
