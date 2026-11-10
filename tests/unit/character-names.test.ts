import {describe,expect,it} from 'vitest';
import {nativeCapturedCharacterName}
  from '../../src/native/state/characterNames';

describe('captured character names',()=>{
  it('preserves the native 0x200 character-id bound',()=>{
    expect(nativeCapturedCharacterName(0)).not.toBe('');
    expect(nativeCapturedCharacterName(0x1ff)).not.toBe('');
    expect(nativeCapturedCharacterName(0x200)).toBe('');
    expect(nativeCapturedCharacterName(0xffff)).toBe('');
  });
});
