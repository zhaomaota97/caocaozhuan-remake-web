import {describe,expect,it} from 'vitest';
import {nativeDrawListRow4646af} from '../../src/native/functions/listRowDrawer';

describe('native list row owner draw',()=>{
  it('projects the row, fills the selected brush and draws separators',()=>{
    const events:string[]=[];
    const white={kind:'white'};
    const separator={kind:'separator'};
    const previous={kind:'previous'};
    const host={
      brushesInitialized:false,
      initializeBrushes:()=>events.push('brushes'),
      rootWindow:()=>'root',
      clientToScreen:()=>({x:10,y:20}),
      screenToClient:(_window:unknown,point:{x:number;y:number})=>point,
      rowRectangle:()=>({left:0,top:0,right:100,bottom:20}),
      selectedIndex:()=>2,
      paintBrush:(brush:number)=> {
        events.push(`brush:${brush}`);
        return false;
      },
      fillRectangle:(_hdc:unknown,rect:{top:number;bottom:number},color:number)=>
        events.push(`fill:${rect.top}:${rect.bottom}:${color}`),
      createPen:(color:number)=>{
        events.push(`pen:${color.toString(16)}`);
        return color===0xffffff?white:separator;
      },
      selectObject:(_hdc:unknown,object:unknown)=>{
        events.push(`select:${(object as {kind:string}).kind}`);
        return previous;
      },
      moveTo:(_hdc:unknown,x:number,y:number)=>events.push(`move:${x}:${y}`),
      lineTo:(_hdc:unknown,x:number,y:number)=>events.push(`line:${x}:${y}`),
      columnWidth:(_window:unknown,index:number)=>[40,30,20][index]!,
      deleteObject:(object:unknown)=>events.push(`delete:${(object as {kind:string}).kind}`)
    };
    nativeDrawListRow4646af({
      window:'list',selectionColorA:1,selectionColorB:2,columnCount:3
    },{},3,0x1000015,host);
    expect(events.slice(0,4)).toEqual([
      'brushes','brush:3',`fill:20:40:${0x1000015}`,
      'pen:ffffff'
    ]);
    expect(events).toContain('pen:a4a0a0');
    expect(events.filter(event=>event.startsWith('move:'))).toHaveLength(6);
    expect(events.filter(event=>event.startsWith('line:'))).toHaveLength(6);
    expect(events.slice(-3)).toEqual([
      'select:previous','delete:white','delete:separator'
    ]);
    expect(host.brushesInitialized).toBe(true);
  });

  it('uses brush handlers without solid filling when painting succeeds',()=>{
    const events:string[]=[];
    const host={
      brushesInitialized:true,
      initializeBrushes:()=>events.push('brushes'),
      rootWindow:()=>'root',
      clientToScreen:()=>({x:0,y:0}),
      screenToClient:(_window:unknown,point:{x:number;y:number})=>point,
      rowRectangle:()=>({left:0,top:0,right:1,bottom:1}),
      selectedIndex:()=>0,
      paintBrush:(brush:number)=> {
        events.push(`brush:${brush}`);
        return true;
      },
      fillRectangle:()=>events.push('fill'),
      createPen:()=>0,
      selectObject:()=>0,
      moveTo:()=>{},
      lineTo:()=>{},
      columnWidth:()=>1,
      deleteObject:()=>{}
    };
    nativeDrawListRow4646af({
      window:'list',selectionColorA:10,selectionColorB:20,columnCount:0
    },{},0,10,host);
    expect(events).toEqual(['brush:0']);
  });

});
