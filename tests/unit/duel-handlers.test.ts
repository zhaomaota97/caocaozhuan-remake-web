import {describe,expect,it} from 'vitest';
import {
  nativeDuelBegin,nativeDuelControl,nativeDuelEnd,nativeDuelFlush,nativeDuelLine,
  nativeDuelPose,nativeDuelSelect,nativeDuelStep,nativeDuelText
} from '../../src/native/script/duelHandlers';

describe('native duel presentation handlers',()=>{
  it('preserves duel setup and presentation commands',()=>{
    const line=Uint8Array.from([0x41,0x42,0x0a,0x26,0x43,0]);
    expect(nativeDuelBegin(1,124)).toEqual({
      status:1,command:{kind:'begin',first:1,second:124}
    });
    expect(nativeDuelBegin(1,1)).toEqual({status:0});
    expect(nativeDuelLine(0,line,9)).toEqual({
      status:1,command:{kind:'line',pane:0,text:Uint8Array.from([0x41,0x42]),mode:9}
    });
    expect(nativeDuelText(1,Uint8Array.from([0x42,0]),1)).toEqual({
      status:1,command:{kind:'line',pane:1,text:Uint8Array.from([0x42,0]),mode:1}
    });
    expect(nativeDuelFlush()).toEqual({status:1,command:{kind:'flush'}});
    expect(nativeDuelSelect(0)).toEqual({status:1,command:{kind:'select',pane:0}});
    expect(nativeDuelStep(0,2)).toEqual({status:1,command:{kind:'step',pane:0,mode:2}});
    expect(nativeDuelPose(1,3,0)).toEqual({
      status:1,command:{kind:'pose',pane:1,value:3,mode:0}
    });
    expect(nativeDuelControl(1,3,4)).toEqual({
      status:1,command:{kind:'control',pane:1,value:3,mode:4}
    });
    expect(nativeDuelEnd()).toEqual({status:1,command:{kind:'end'}});
  });

  it('preserves native parameter-read failures',()=>{
    expect(nativeDuelBegin(0x8000,1)).toEqual({status:5});
    expect(nativeDuelLine(0,0x80000000,1)).toEqual({status:5});
    expect(nativeDuelText(0x8000,Uint8Array.from([0x41,0]),1)).toEqual({status:5});
    expect(nativeDuelSelect(0x8000)).toEqual({status:5});
    expect(nativeDuelStep(0,0x8000)).toEqual({status:5});
    expect(nativeDuelPose(0,0x8000,1)).toEqual({status:5});
    expect(nativeDuelControl(0,1,0x8000)).toEqual({status:5});
  });
});
