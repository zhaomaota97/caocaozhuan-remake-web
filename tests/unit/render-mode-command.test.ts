import {describe,expect,it} from 'vitest';
import {nativeEexRenderModeCommand} from '../../src/native/script/renderModeCommand';

describe('native render-mode command',()=>{
  it('preserves native high/low bit groups',()=>{
    expect(nativeEexRenderModeCommand(5,0xa3)).toBe(0xa5);
    expect(nativeEexRenderModeCommand(0xff,0xa3)).toBe(0xa0);
  });
});
