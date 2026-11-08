import {describe,expect,it} from 'vitest';
import {BrowserNativeSoundHost} from '../../src/host/audio';

describe('browser native audio hard mute',()=>{
  it('cannot be re-enabled by native settings or direct playback calls',async()=>{
    const audio=new BrowserNativeSoundHost(true);
    audio.setEffectsEnabled(true);
    audio.setMusicEnabled(true);
    audio.resume();

    expect(audio.play(1,0)).toBe(false);
    expect(audio.playTrack(1)).toBe(false);
    expect(await audio.playMcallSound(1)).toBe(false);
    expect(audio.isPlaying()).toBe(false);
  });
});
