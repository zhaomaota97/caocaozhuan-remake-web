import {describe,expect,it} from 'vitest';
import {
  nativeRunEffectSelection429908
} from '../../src/native/functions/effectSelectionLoop';

describe('native effect-selection loop',()=>{
  it('runs 0x429908 normal and early-exit branches in native order',()=>{
    const harness=createLoopHarness([0x01,0x6e],1);
    const {events,state,host}=harness;
    expect(nativeRunEffectSelection429908(state,host)).toBe(0x6e);
    expect(events.slice(0,2)).toEqual(['426ba3','pump']);
    expect(events.indexOf('mouse')).toBeLessThan(events.indexOf('cursor:0'));
    expect(events.filter(event=>event==='mouse')).toHaveLength(2);
    expect(events.indexOf('cursor:0')).toBeLessThan(events.lastIndexOf('mouse'));
    expect(events.filter(event=>event==='426ba3')).toHaveLength(1);
    expect(events.filter(event=>event==='begin')).toHaveLength(1);
    expect(events.filter(event=>event==='end')).toHaveLength(1);
    expect(events.at(-2)).toBe('mouse');
    expect(events.at(-1)).toBe('cursor:0');
  });

  it('applies every 0x429908 break mask after its scheduled iterations',()=>{
    const cases=[
      {modes:[0x02],waitTicks:0},
      {modes:[0x6e],waitTicks:1},
      {modes:[0x01,0x20],waitTicks:2},
      {modes:[0,0,0x08],waitTicks:5},
      {modes:[0x10,0x04],waitTicks:16},
      {modes:[0,0x08],waitTicks:255}
    ];
    for(const row of cases){
      const harness=createLoopHarness(row.modes,row.waitTicks);
      expect(nativeRunEffectSelection429908(
        harness.state,harness.host
      )).toBe(row.modes.at(-1));
      expect(harness.events.filter(event=>event==='mouse'))
        .toHaveLength(row.modes.length);
      expect(harness.waitWrites).toHaveLength(row.modes.length);
      expect(harness.events.filter(event=>event==='begin'))
        .toHaveLength(Math.max(0,row.modes.length-1));
      expect(harness.events.filter(event=>event==='end'))
        .toHaveLength(Math.max(0,row.modes.length-1));
      expect(harness.events.filter(event=>event==='426ba3')).toHaveLength(1);
    }
  });

  it('shares the 429D71 render index with 429F30 and 4299BD',()=>{
    const unit={
      slot:7,name:'render-target',anchorX:0,anchorY:0,status:0x8001,
      type:0x1000,renderIndex:42
    };
    const hit=createLoopHarness([0x02],0,[unit]);
    hit.state.tooltip.commonRecord.bytes[2]=1;
    hit.state.commit.commonRecord.bytes[2]=1;
    hit.state.commit.errorState=0;
    expect(nativeRunEffectSelection429908(hit.state,hit.host)).toBe(2);
    expect(hit.state.tooltip.selectedIndex).toBe(42);
    expect(hit.state.commit.selectedIndex).toBe(42);
    expect(hit.state.commit.errorState).toBe(-1);

    const miss=createLoopHarness([0x02],0);
    miss.state.commit.selectedIndex=37;
    miss.state.tooltip.commonRecord.bytes[2]=1;
    miss.state.commit.commonRecord.bytes[2]=1;
    miss.state.commit.errorState=0;
    expect(nativeRunEffectSelection429908(miss.state,miss.host)).toBe(2);
    expect(miss.state.tooltip.selectedIndex).toBe(0xffff);
    expect(miss.state.commit.selectedIndex).toBe(0xffff);
    expect(miss.state.commit.errorState).toBe(0);
  });
});

function createLoopHarness(
  modeSequence:number[],waitTicks:number,
  hoveredUnits:Array<{
    slot:number;name:string;anchorX:number;anchorY:number;
    status:number;type:number;renderIndex:number;
  }>=[]
){
  const events:string[]=[];
  const waitWrites:number[]=[];
  const records=Array.from({length:0x80},()=>({
    bytes:new Uint8Array(0x40)
  }));
  const sceneGlobals={suppressionFlag:0,mode:0};
  const timer=new Proxy({value:0},{
    set(target,property,value){
      if(property==='value')waitWrites.push(Number(value));
      return Reflect.set(target,property,value);
    }
  });
  const tooltip={
    selectedIndex:0xffff,previousIndex:0xffff,markerPointer:0,
    commonRecord:{bytes:new Uint8Array(4)},
    tooltip:{visible:false,text:'',anchorX:0,anchorY:0}
  };
  const mapOverlay={words:new Uint16Array(4000),call:()=>0};
  const state={
    configRecord:{bytes:new Uint8Array(0x20)},
    timer,
    mouseState:{bytes:new Uint8Array(0x40),window:'main'},
    mouseAction:0,tooltip,hoveredUnits,
    hoverSelection:{
      enabled:true,lastIndex:0,slot:0xffff,name:'',renderIndex:0xffff
    },
    sceneGlobals,
    sceneRecord:{bytes:new Uint8Array(0x20)},
    effectTable:records,
    effectMapView:{limit:0x100000,basePointer:0x1000,mode:4},
    effectFlags:{value:0},
    effectMap:emptyEffectMap(),
    mapWords:new Uint16Array(4000),
    tileIndices:new Uint16Array(10000),
    rowStride:200,startX:0x28,
    commit:{
      action:0,selectedIndex:0xffff,previousIndex:0xffff,
      errorState:0xff,mouseAction:0,previousMouseAction:0,
      commonRecord:{bytes:new Uint8Array(4)},
      effectTable:records,tooltip:tooltip.tooltip,mapOverlay,
      sceneGlobals,sceneRecord:{bytes:new Uint8Array(4)}
    }
  };
  state.configRecord.bytes[8]=waitTicks;
  let now=0;
  let mouseCalls=0;
  const host={
    call:(address:string)=>{events.push(address);return 0;},
    nowMs:()=>now+=100,
    pumpOne:()=>events.push('pump'),
    activeWindow:()=> 'main',mainWindow:()=> 'main',
    cursorPosition:()=>({x:0,y:0}),
    screenToClient:(_window:unknown,point:{x:number;y:number})=>point,
    clientRect:()=>({left:0,top:0,right:640,bottom:440}),
    beginPresentationFrame:()=>events.push('begin'),
    endPresentationFrame:()=>events.push('end'),
    setCursorMode:(mode:number)=>events.push(`cursor:${mode}`),
    tooltipText:()=> '',tooltipTextBytes:()=>0,
    tooltipAnchor:()=>({x:0,y:0}),
    viewport:()=>({width:640,height:440}),
    mouseAction:()=>{
      const mode=modeSequence[mouseCalls]??0;
      mouseCalls++;
      state.sceneGlobals.mode=mode;
      events.push('mouse');
      return 0;
    },
    record:(index:number)=>records[index],
    allocate:()=>0,memoryAt:()=>new Uint8Array(1),
    words:state.mapWords,tileIndices:state.tileIndices,
    rowStride:state.rowStride,startX:state.startX,
    occupied:()=>false,dimension:()=>100,
    identityObject:()=>undefined,
    defaultObject:()=>({bytes:new Uint8Array(0x40)}),
    allocateEffectResource:()=>0,attachEffectResource:()=>{},
    expandPmapObject:()=>{},recordAddress:()=>0,
    showMessage:()=>{},terrainTable:new Uint8Array()
  } as never;
  return {events,waitWrites,state,host};
}

function emptyEffectMap(){
  return {
    effectRecords:new Uint8Array(8000),
    field50:0,field54:0,fieldCef0:0,
    fieldCeb0:0,fieldCeb2:0,fieldCeb8:0,fieldCeb6:0,fieldCeb4:0,
    basePointer:0,endPointer:0,cursorPointer:0,secondaryCursorPointer:0,
    fieldCeba:0,mapWords:new Uint16Array(20000)
  };
}
