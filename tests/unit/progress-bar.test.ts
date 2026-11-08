import {describe,expect,it} from 'vitest';
import {
  nativeDrawProgressBar,nativeDrawSimpleProgressBar,nativePaintProgressControl
} from '../../src/native/functions/progressBar';

function progressState(){
  const progress={bytes:new Uint8Array(0x20)};
  const data=new DataView(progress.bytes.buffer);
  data.setInt32(0,5,true);
  data.setInt32(4,10,true);
  data.setInt32(8,20,true);
  data.setInt32(0x0c,0x25,true);
  return progress;
}

describe('native progress bar',()=>{
  it('preserves the 0x476715 thresholds and 200-unit bar geometry',()=>{
    for(const value of [0,15,16,84,85]){
      const calls:unknown[][]=[];
      const host={
        runtimeModeIsThree:()=>false,
        call:(address:string,...args:unknown[])=>{
          calls.push([address,...args]);
          return address==='47fa40'?Number(args[1]):0;
        }
      };
      nativeDrawSimpleProgressBar(value,host);
      const end=value===0?1:value*2;
      expect(calls.find(([address])=>address==='47dbc3'))
        .toEqual(['47dbc3',0,0,end-1,7,2]);
      expect(calls.some(([,,arg2])=>arg2===(value<0x10?0x40:0)))
        .toBe(true);
      expect(calls.at(-1)).toEqual(['475fc7',0x004b6a98,2]);
    }

    const calls:unknown[][]=[];
    nativeDrawSimpleProgressBar(50,{
      runtimeModeIsThree:()=>true,
      call:(address:string,...args:unknown[])=>{
        calls.push([address,...args]);
        return 0;
      }
    });
    expect(calls).toEqual([]);
  });

  it('preserves 0x46146F mode-8 fills and three text passes',()=>{
    const calls:string[]=[];
    const host={
      systemColor:(index:number)=>{
        calls.push(`sys:${index}`);return index===8?7:0xffffff;
      },
      fillSolid:(rect:{left:number;top:number;right:number;bottom:number},color:number)=>
        calls.push(`solid:${rect.left}:${rect.top}:${rect.right}:${rect.bottom}:${color}`),
      createClip:()=>{calls.push('clip-create');return 'r';},
      selectClip:(_region:unknown,rect:{left:number;top:number;right:number;bottom:number})=>
        calls.push(`clip:${rect.left}:${rect.top}:${rect.right}:${rect.bottom}`),
      resetClip:()=>calls.push('clip-reset'),
      deleteClip:()=>calls.push('clip-delete'),
      beginPattern:()=>calls.push('pattern-begin'),
      selectPattern:(_source:Uint8Array,width:number,height:number)=>
        calls.push(`pattern:${width}:${height}`),
      fillPattern:(rect:{left:number;top:number;right:number;bottom:number})=>
        calls.push(`fill:${rect.left}:${rect.top}:${rect.right}:${rect.bottom}`),
      endPattern:()=>calls.push('pattern-end'),
      resource:(offset:number)=>{
        calls.push(`resource:${offset.toString(16)}`);
        return Uint8Array.of(offset&255);
      },
      drawText:(
        text:Uint8Array,_rect:unknown,_flags:number,color:number
      )=>calls.push(`text:${new TextDecoder().decode(text)}:${color}`)
    };
    nativeDrawProgressBar(
      progressState(),{left:0,top:0,right:100,bottom:10},
      undefined,8,host
    );
    expect(calls.slice(0,9)).toEqual([
      'sys:15','solid:0:0:100:10:16777215',
      'clip-create','clip:0:0:100:10',
      'pattern-begin','resource:100','pattern:8:8',
      'fill:0:0:50:10','resource:c0'
    ]);
    expect(calls).toContain('fill:0:0:25:10');
    expect(calls.filter(call=>call.startsWith('text:'))).toEqual([
      'text:  5/ 10 :7',
      'text:  5/ 10 :33554560',
      'text:  5/ 10 :33619967'
    ]);
    expect(calls.slice(-2)).toEqual(['clip-delete','pattern-end']);
  });

  it('uses the native single-value text branch when record +4 is zero',()=>{
    const texts:string[]=[];
    const progress={bytes:new Uint8Array(0x20)};
    const data=new DataView(progress.bytes.buffer);
    data.setInt32(0,163,true);
    data.setInt32(4,0,true);
    data.setInt32(8,400,true);
    data.setInt32(0x0c,0x25,true);
    nativeDrawProgressBar(
      progress,{left:0,top:0,right:100,bottom:10},undefined,6,{
        systemColor:()=>0,
        fillSolid:()=>{},createClip:()=>0,selectClip:()=>{},
        resetClip:()=>{},deleteClip:()=>{},beginPattern:()=>{},
        selectPattern:()=>{},fillPattern:()=>{},endPattern:()=>{},
        resource:()=>new Uint8Array(1),
        drawText:text=>texts.push(new TextDecoder().decode(text))
      }
    );
    // 0x46146F draws the same single-value text through each of its three
    // clipped colour passes.
    expect(texts).toEqual(['163 ','163 ','163 ']);
  });

  it('preserves 0x4663F9 control identity and mode-9 dispatch',()=>{
    const state={bytes:new Uint8Array(0x80)};
    state.bytes[0x54]=1;
    const progress={bytes:new Uint8Array(0x20)};
    let paints=0;
    const host={
      rootWindow:()=> 'root',
      dialogItem:()=> 'progress',
      clientRect:()=>({left:1,top:2,right:30,bottom:8}),
      progressRecord:()=>progress,
      systemColor:()=>0,
      fillSolid:()=>{},
      createClip:()=>0,
      selectClip:()=>{},
      resetClip:()=>{},
      deleteClip:()=>{},
      beginPattern:()=>{},
      selectPattern:()=>{},
      fillPattern:()=>{paints++;},
      endPattern:()=>{},
      resource:()=>new Uint8Array(1),
      drawText:()=>{}
    };
    expect(nativePaintProgressControl(state,'dc','other',host)).toBe(0);
    expect(paints).toBe(0);
    expect(nativePaintProgressControl(state,'dc','progress',host)).toBe(0);
    expect(paints).toBe(2);
  });
});
