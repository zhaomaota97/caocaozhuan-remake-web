import {describe,expect,it} from 'vitest';
import {nativeEexCameraCommand} from '../../src/native/script/cameraCommands';

describe('native camera rectangle commands',()=>{
  it('clips S07/S09 rectangles and preserves native center rounding',()=>{
    expect(nativeEexCameraCommand([31,12,31,16,0xffff],20,20)).toEqual({
      left:19,top:12,right:19,bottom:16,mode:0xffff,centerX:19,centerY:14
    });
    expect(nativeEexCameraCommand([16,0,19,0,0xffff],20,20)).toEqual({
      left:16,top:0,right:19,bottom:0,mode:0xffff,centerX:18,centerY:0
    });
    expect(nativeEexCameraCommand([5,5,4,8,0],20,20)).toBeUndefined();
  });
});
