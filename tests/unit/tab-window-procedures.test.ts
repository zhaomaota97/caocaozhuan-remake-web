import {describe,expect,it} from 'vitest';
import {
  nativeTabWindowProc4195af,nativeTabWindowProc4199cb,
  nativeTabWindowProc419ae8,nativeTabWindowProc419c05
} from '../../src/native/functions/tabWindowProcedures';

describe('native tab window procedures',()=>{
  it('preserves all four resource ids and tab indices',()=>{
    const procedures=[
      [nativeTabWindowProc4195af,0,0x156],
      [nativeTabWindowProc4199cb,1,0x157],
      [nativeTabWindowProc419ae8,2,0x158],
      [nativeTabWindowProc419c05,3,0x155]
    ] as const;
    for(const [procedure,index,resource] of procedures){
      const events:string[]=[];
      const state={
        bytes:new Uint8Array(0x20),
        images:['a','b','c','d'] as [unknown,unknown,unknown,unknown]
      };
      const host={
        getDlgItem:(_dialog:unknown,id:number)=>{
          events.push(`item:${id}`);
          return 'image-window';
        },
        moveWindow:()=>{},
        deleteObject:()=>{},
        setClassLongA:()=>events.push('class-cursor'),
        loadImage:(id:number)=>{
          events.push(`load:${id}`);
          return 'image';
        },
        sendMessage:()=>events.push('set-image'),
        selectTab:(
          _image:unknown,tab:number,selected:number
        )=>events.push(`tab:${tab}:${selected}`),
        systemColor:()=>0,
        drawFrameExtra:()=>{},
        drawFrame:()=>{},
        drawPanel:()=>{},
        drawOwnerControl:()=>{}
      } as never;
      procedure(state,'dialog',7,0x110,0,'dc','window',host);
      expect(events).toEqual([
        'item:1387','class-cursor',`load:${resource}`,'item:1387',
        'set-image'
      ]);
      expect(state.images[index]).toBe('image');
      events.length=0;
      procedure(state,'dialog',9,0x111,0x22,'dc','window',host);
      expect(events).toEqual([`tab:9:${index}`]);
    }
  });

  it('handles the native move and delete size messages',()=>{
    const events:string[]=[];
    const state={
      bytes:new Uint8Array(0x20),
      images:['a','b','c','d'] as [unknown,unknown,unknown,unknown]
    };
    const host={
      getDlgItem:()=> 'child',
      moveWindow:(
        _window:unknown,x:number,y:number,width:number,height:number,
        repaint:number
      )=>
        events.push(`move:${x}:${y}:${width}:${height}:${repaint}`),
      deleteObject:(image:unknown)=>events.push(`delete:${String(image)}`),
      setClassLongA:()=>{},
      loadImage:()=>undefined,
      sendMessage:()=>{},
      selectTab:()=>{},
      systemColor:()=>0,
      drawFrameExtra:()=>{},
      drawFrame:()=>{},
      drawPanel:()=>{},
      drawOwnerControl:()=>{}
    } as never;
    nativeTabWindowProc4195af(
      state,'dialog',0,5,0,'dc','window',host
    );
    nativeTabWindowProc4195af(
      state,'dialog',0,2,0,'dc','window',host
    );
    expect(events).toEqual([
      'move:1:1:48:48:0','delete:a'
    ]);
  });
});
