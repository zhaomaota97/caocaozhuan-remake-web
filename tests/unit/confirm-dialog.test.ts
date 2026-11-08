import {expect,it} from 'vitest';
import {
  nativeLayoutConfirmDialog,
  type NativeConfirmDialogLayoutHost,
  type NativeConfirmDialogRect
} from '../../src/native/functions/confirmDialog';

function layoutDialog(
  message:string,
  extents:Record<string,{width:number;height:number}>,
  styleBit=1
){
  const rects=new Map<number,NativeConfirmDialogRect>([
    [0x534,{id:0x534,x:64,y:13,width:164,height:39,style:0x50020000}],
    [6,{id:6,x:14,y:68,width:100,height:26,style:0x50010001}],
    [7,{id:7,x:128,y:68,width:100,height:26,style:0x50010000}]
  ]);
  const calls:string[]=[];
  let clientWidth=242;
  let clientHeight=107;
  const host:NativeConfirmDialogLayoutHost={
    measureText:text=>{
      calls.push(`measure:${text}`);
      return extents[text];
    },
    dialogItemRect:id=>rects.get(id),
    setDialogItemRect:rect=>rects.set(rect.id,{...rect}),
    dialogItemStyle:id=>rects.get(id)?.style,
    setDialogItemStyle:(id,style)=>{
      const rect=rects.get(id);
      if(rect)rect.style=style;
      calls.push(`style:${id}:${style}`);
    },
    setDialogItemText:(id,text)=>calls.push(`text:${id}:${text}`),
    setDialogWindowText:text=>calls.push(`window:${text}`),
    resizeDialog:(width,height)=>{
      clientWidth+=width;
      clientHeight+=height;
      calls.push(`resize:${width}:${height}`);
    },
    clientWidth:()=>clientWidth,
    dialogButtons:()=>[rects.get(6)!,rects.get(7)!],
    setDialogButtonPosition:(id,x,y)=>{
      const rect=rects.get(id);
      if(rect)rect.y=y;
      if(rect)rect.x=x;
    },
    focusDialogButton:id=>calls.push(`focus:${id}`),
    themeDialog:()=>calls.push('theme')
  };
  nativeLayoutConfirmDialog(message,'读取',styleBit,host);
  return {rects,calls,clientWidth,clientHeight};
}

it('keeps resource-340 geometry for a two-line dialog message',()=>{
  const result=layoutDialog('line1\nline2',{
    line1:{width:80,height:12},
    line2:{width:36,height:12}
  });
  expect(result.rects.get(0x534)).toMatchObject({
    x:64,y:20,width:164,height:24,style:0x50020001
  });
  expect(result.rects.get(6)).toMatchObject({x:14,y:68});
  expect(result.rects.get(7)).toMatchObject({x:128,y:68});
  expect(result.calls).toEqual([
    'measure:line1','measure:line2',
    'style:1332:1342308353','text:1332:line1\nline2',
    'window:读取','resize:0:0','focus:6','theme'
  ]);
});

it('grows the native window and redistributes buttons for wider text',()=>{
  const result=layoutDialog('wide',{
    wide:{width:250,height:44}
  });
  expect(result.rects.get(0x534)).toMatchObject({
    x:64,y:13,width:250,height:44
  });
  expect(result.rects.get(6)).toMatchObject({x:42,y:73});
  expect(result.rects.get(7)).toMatchObject({x:185,y:73});
  expect({width:result.clientWidth,height:result.clientHeight})
    .toEqual({width:328,height:112});
});

it('preserves every bit from the native style dword',()=>{
  const result=layoutDialog(
    'line',{line:{width:20,height:12}},0x10001
  );
  expect(result.rects.get(0x534)?.style).toBe(0x50030001);
});
