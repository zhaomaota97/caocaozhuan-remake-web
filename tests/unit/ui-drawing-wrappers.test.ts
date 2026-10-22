import {describe,expect,it} from 'vitest';
import {
  nativeDrawSystemBackground,nativeDrawSystemFrame,
  nativeDrawSystemFrameExtra,nativeDrawSystemPanel,
  nativeRefreshTemporarySurface
} from '../../src/native/functions/uiDrawingWrappers';

describe('native UI drawing wrappers',()=>{
  it('preserves system color lookup and wrapper argument order',()=>{
    const calls:string[]=[];
    const host={
      systemColor:(index:number)=>{
        calls.push(`color:${index}`);
        return 0x100+index;
      },
      drawBackground:(
        dc:unknown,window:unknown,color:number,mode:number,rect:unknown
      )=>calls.push(`background:${String(dc)}:${String(window)}:${color}:${mode}:${String(rect)}`),
      drawFrame:(
        dc:unknown,window:unknown,background:number,
        foreground:number,mode:number,rect:unknown
      )=>calls.push(`frame:${String(dc)}:${String(window)}:${background}:${foreground}:${mode}:${String(rect)}`),
      drawFrameExtra:(
        dc:unknown,window:unknown,background:number,
        foreground:number,mode:number,extra:unknown,rect:unknown
      )=>calls.push(`extra:${String(dc)}:${String(window)}:${background}:${foreground}:${mode}:${String(extra)}:${String(rect)}`),
      drawPanel:(
        context:unknown,color:number,mode:number,rect:unknown
      )=>calls.push(`panel:${String(context)}:${color}:${mode}:${String(rect)}`)
    };
    nativeDrawSystemBackground('dc','window',3,'rect',host);
    nativeDrawSystemFrame('dc','window',4,'rect',host);
    nativeDrawSystemFrameExtra('dc','window',5,'extra','rect',host);
    nativeDrawSystemPanel('context',6,'rect',host);
    expect(calls).toEqual([
      'color:15','background:dc:window:271:3:rect',
      'color:8','color:15','frame:dc:window:271:264:4:rect',
      'color:8','color:15',
      'extra:dc:window:271:264:5:extra:rect',
      'color:15','panel:context:271:6:rect'
    ]);
  });

  it('preserves temporary surface 21 parent and mode restoration',()=>{
    const calls:string[]=[];
    nativeRefreshTemporarySurface(
      {surface:'surface',mainWindow:'main'},'dialog',{
        setParent:(window,parent)=>
          calls.push(`parent:${String(window)}:${String(parent)}`),
        selectSurface:index=>calls.push(`surface:${index}`),
        setMode:mode=>calls.push(`mode:${mode}`),
        drawPanel:(x,y)=>calls.push(`draw:${x}:${y}`)
      }
    );
    expect(calls).toEqual([
      'parent:surface:dialog','surface:21','mode:7','draw:0:0',
      'parent:surface:main','surface:0'
    ]);
  });
});
