import {describe,expect,it} from 'vitest';
import {
  nativeHideNameTooltip,nativeNameTooltipLayout,
  nativeSelectHoveredTerrain,type NativeNameTooltipState
} from '../../src/native/functions/nameTooltip';

describe('native NamePut terrain tooltip',()=>{
  it('selects the last rendered active unit inside the 48x64 native box',()=>{
    const selection=nativeSelectHoveredTerrain([
      {
        slot:0,anchorX:100,anchorY:100,status:0x8001,type:0x1000,
        terrain:1,label:'plain'
      },
      {
        slot:1,anchorX:108,anchorY:104,status:0x8001,type:0x1001,
        terrain:2,label:'grass'
      }
    ],120,120);
    expect(selection).toEqual({
      slot:1,terrain:2,label:'grass',anchorX:108,anchorY:104
    });
  });

  it('keeps the inclusive lower and right edges and skips type 0x3000',()=>{
    expect(nativeSelectHoveredTerrain([
      {
        slot:4,anchorX:40,anchorY:56,status:0x8001,type:0x1000,
        terrain:3,label:'forest'
      }
    ],88,120)).toMatchObject({slot:4,terrain:3});
    expect(nativeSelectHoveredTerrain([
      {
        slot:5,anchorX:40,anchorY:56,status:0x8001,type:0x3000,
        terrain:3,label:'forest'
      }
    ],50,60)).toBeUndefined();
  });

  it('uses the native byte-length width and window offsets',()=>{
    const state:NativeNameTooltipState={
      visible:false,text:'',anchorX:0,anchorY:0
    };
    expect(nativeNameTooltipLayout(
      state,true,'forest',4,100,100,200,200
    )).toEqual({visible:true,x:132,y:68,width:48,height:20});
    expect(nativeNameTooltipLayout(
      state,true,'forest',4,140,100,200,200
    )).toEqual({visible:true,x:84,y:68,width:48,height:20});
  });

  it('applies the native top clamp and hide conditions',()=>{
    const state:NativeNameTooltipState={
      visible:false,text:'',anchorX:0,anchorY:0
    };
    expect(nativeNameTooltipLayout(
      state,true,'plain',4,20,50,200,200
    )).toEqual({visible:true,x:52,y:40,width:48,height:20});
    expect(nativeNameTooltipLayout(
      state,false,'plain',4,20,50,200,200
    )).toEqual({visible:false,x:0,y:0,width:0,height:0});
    expect(state).toEqual({visible:false,text:'',anchorX:20,anchorY:72});
    nativeHideNameTooltip(state);
    expect(state.text).toBe('');
  });
});
