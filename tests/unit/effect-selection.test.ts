import {describe,expect,it} from 'vitest';
import {
  nativeAdvanceEffectSequence42a361,
  nativeApplyEffectMenuSelection429b81,
  nativeCompareEffectCells429af7,
  nativeCommitEffectSelection4299bd,
  nativeInitializeEffectMap4297ca,
  nativeInitializePmap428857,
  nativePruneEffectMap429c95,
  nativeReleaseEffectMapRecord429d44,
  nativeRefreshEffectSelection429f30,
  nativeResetEffectSelection429ff6,
  nativeRebuildEffectObjects42a054,
  nativeRunEffectSelection4298b6,
  nativeSelectSceneRecord429733,
  nativeStepEffectRecord42a4f5,
  nativeTestEffectClass4290fb,
  type NativeEffectMapState
} from '../../src/native/functions/effectSelection';

function effect():{bytes:Uint8Array;view:DataView}{
  const bytes=new Uint8Array(0x40);
  return {
    bytes,view:new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
  };
}

describe('native effect selection',()=>{
  it('preserves the 0x429733 suppression and mode gates',()=>{
    const globals={suppressionFlag:0,mode:0};
    const scene={bytes:new Uint8Array(0x20)};
    const calls:unknown[][]=[];
    const host={call:(address:string,...args:unknown[])=> {
      calls.push([address,...args]);
      return 0;
    }};
    expect(nativeSelectSceneRecord429733(0,globals,scene,host)).toBe(0);
    nativeSelectSceneRecord429733(1,globals,scene,host,6);
    nativeSelectSceneRecord429733(2,globals,scene,host);
    globals.suppressionFlag=1;
    nativeSelectSceneRecord429733(0,globals,scene,host);
    globals.suppressionFlag=0;
    globals.mode=2;
    nativeSelectSceneRecord429733(1,globals,scene,host);
    expect(calls).toEqual([
      ['4182a4',scene],['4181dd',scene,6]
    ]);
  });

  it('resolves 0x4290FB only live class-four records',()=>{
    const table=Array.from({length:0x80},()=> {
      const record=effect();
      return {bytes:record.bytes};
    });
    const first=effect();
    first.view.setUint16(0x28,0x8000,true);
    first.view.setUint16(0x3a,7,true);
    first.view.setUint16(0x30,4,true);
    table[3]={bytes:first.bytes};
    expect(nativeTestEffectClass4290fb(table,7)).toBe(0);
    first.view.setUint16(0x30,5,true);
    expect(nativeTestEffectClass4290fb(table,7)).toBe(1);
    expect(nativeTestEffectClass4290fb(table,8)).toBe(0xffff);
  });

  it('initializes every 0x4297CA counter, pointer and map byte',()=>{
    const memory=new Uint8Array(0x9c50);
    memory.fill(0xff);
    const state=emptyEffectMap();
    nativeInitializeEffectMap4297ca(
      state,{limit:0x100000,basePointer:0x1000,mode:4},{
        allocate:()=>0,
        memoryAt:(pointer,size)=>{
          expect(pointer).toBe(0x1000+0x9c50);
          return memory.subarray(0,size);
        }
      }
    );
    expect(state.effectRecords.every(value=>value===0)).toBe(true);
    expect(state.mapWords.slice(0,20000).every(value=>value===0)).toBe(true);
    expect({
      field50:state.field50,field54:state.field54,cef0:state.fieldCef0,
      ceb0:state.fieldCeb0,ceb2:state.fieldCeb2,ceb8:state.fieldCeb8,
      ceb6:state.fieldCeb6,ceb4:state.fieldCeb4,ceba:state.fieldCeba
    }).toEqual({
      field50:0,field54:0,cef0:0,
      ceb0:200,ceb2:0x78,ceb8:0x32,ceb6:0x19,ceb4:0x3c,ceba:1
    });
    expect(state.basePointer).toBe(0x1000+0x9c50);
    expect(state.endPointer).toBe(0x1000+0x9c50+0x2788);
    expect([state.cursorPointer,state.secondaryCursorPointer])
      .toEqual([state.endPointer,state.endPointer]);
  });

  it('releases 0x429D44 flag state before resetting the owner word',()=>{
    const record=effect();
    record.view.setUint16(0x3c,5,true);
    const flags={value:0xffffffff};
    nativeReleaseEffectMapRecord429d44(record,flags);
    expect(record.view.getUint16(0x30,true)).toBe(4);
    expect(flags.value).toBe(0xffffffdf);
    expect(record.view.getUint16(0x3c,true)).toBe(0xffff);
  });

  it('does not reclassify equal 0x429AF7 effect cells',()=>{
    const first=effect();
    const second=effect();
    first.view.setUint16(4,8,true);
    first.view.setUint16(6,9,true);
    second.view.setUint16(4,8,true);
    second.view.setUint16(6,9,true);
    first.view.setUint16(0x2e,0x34,true);
    expect(nativeCompareEffectCells429af7(
      {bytes:first.bytes},{bytes:second.bytes}
    )).toBe(0x34);
    expect(first.view.getUint16(0x2e,true)).toBe(0x34);
    second.view.setUint16(4,20,true);
    expect(nativeCompareEffectCells429af7(
      {bytes:first.bytes},{bytes:second.bytes}
    )).toBe(1);
  });

  it('steps 0x42A4F5 through the one-based table and commits success',()=>{
    const record=effect();
    record.view.setUint32(0x34,0x5000,true);
    record.view.setUint16(0x1a,0,true);
    record.view.setUint16(4,10,true);
    record.view.setUint16(6,20,true);
    record.view.setUint16(0x0a,1,true);
    record.view.setUint16(0x0c,0,true);
    const table=Uint8Array.of(2,7,9);
    const events:string[]=[];
    const host={
      memoryAt:(pointer:number,size:number)=> {
        events.push(`table:${pointer}:${size}`);
        return table;
      },
      occupied:()=>false,
      dimension:()=>100
    } as never;
    expect(nativeStepEffectRecord42a4f5(
      {bytes:record.bytes},3,host
    )).toBe(true);
    expect(record.view.getUint16(0x1a,true)).toBe(1);
    expect(record.view.getUint16(0x2a,true)).toBe(9);
    expect(record.view.getUint16(4,true)).toBe(9);
    expect(record.view.getUint16(6,true)).toBe(20);
    expect(record.view.getUint16(0x2e,true)).toBe(3);
    expect(events).toContain('table:20480:256');
  });

  it('advances 0x42A361 frame counts before decoding its byte stream',()=>{
    const state=effect();
    state.view.setUint16(0,3,true);
    state.view.setUint16(2,1,true);
    const stream=new Uint8Array(20);
    stream[9]=0x12;
    stream[10]=0;
    stream[11]=0xef;
    const host=sequenceHost(stream);
    expect(nativeAdvanceEffectSequence42a361(
      {bytes:state.bytes},resourceView(),host
    )).toBe(0);
    expect(state.view.getUint16(2,true)).toBe(2);

    state.view.setUint16(2,3,true);
    state.view.setUint16(0x3c,1,true);
    state.view.setUint16(0x3e,9,true);
    expect(nativeAdvanceEffectSequence42a361(
      {bytes:state.bytes},resourceView(),host
    )).toBe(0);
    expect(state.view.getUint16(2,true)).toBe(0);
    expect(state.view.getUint16(0x2e,true)).toBe(2);
    expect(state.view.getUint16(0x3e,true)).toBe(10);

    state.view.setUint16(2,3,true);
    state.view.setUint16(0x3e,11,true);
    expect(nativeAdvanceEffectSequence42a361(
      {bytes:state.bytes},resourceView(),host
    )).toBe(0xffff);
  });

  it('prunes non-class-two and exhausted class-two 0x429C95 records',()=>{
    const table=Array.from({length:0x80},(_,index)=> {
      const record=effect();
      record.view.setUint16(0x28,index<2?0x8000:0,true);
      record.view.setUint16(0x30,index===0?2:5,true);
      record.view.setUint16(0x3c,index,true);
      return {bytes:record.bytes};
    });
    const stream=new Uint8Array(4000);
    stream[100]=0xef;
    const first=table[0] as {bytes:Uint8Array};
    const firstView=new DataView(first.bytes.buffer);
    firstView.setUint16(0x3e,100,true);
    const host=sequenceHost(stream);
    const flags={value:3};
    nativePruneEffectMap429c95(table,resourceView(),flags,host);
    expect(firstView.getUint16(0x30,true)).toBe(4);
    expect(new DataView(table[1]!.bytes.buffer).getUint16(0x30,true)).toBe(4);
    expect(flags.value).toBe(0);
  });

  it('refreshes 0x429F30 tooltip and cursor branches in native order',()=>{
    const events:string[]=[];
    const common=effect();
    common.view.setUint16(2,1,true);
    const state={
      selectedIndex:0xffff,
      previousIndex:0xffff,
      markerPointer:1,
      commonRecord:{bytes:common.bytes},
      tooltip:{visible:true,text:'old',anchorX:1,anchorY:2}
    };
    const host={
      selectSurface:()=>{},
      setRenderMode:()=>{},
      beginLayer:()=>{},
      moveText:()=>{},
      setTextGreen:()=>{},
      setTextBlue:()=>{},
      drawFormattedText:()=>{},
      drawRectangle:()=>{},
      endLayer:()=>{},
      showWindow:()=>{},
      updateWindow:()=>{},
      moveWindow:()=>{},
      surface:()=>({x:0,y:0,width:48,height:20}),
      menuMouseState:()=>({bytes:new Uint8Array(0x40),window:'main'}),
      pumpOne:()=>{},
      activeWindow:()=> 'main',
      mainWindow:()=> 'main',
      cursorPosition:()=>({x:0,y:0}),
      screenToClient:(_window:unknown,point:{x:number;y:number})=>point,
      clientRect:()=>({left:0,top:0,right:640,bottom:440}),
      beginPresentationFrame:()=>events.push('begin'),
      endPresentationFrame:()=>events.push('end'),
      setCursorMode:(mode:number)=>events.push(`cursor:${mode}`),
      tooltipText:()=> 'name',
      tooltipTextBytes:()=>4,
      tooltipAnchor:()=>({x:100,y:80}),
      viewport:()=>({width:640,height:440})
    };
    nativeRefreshEffectSelection429f30(state,host);
    expect(events).toEqual(['cursor:0']);
    state.selectedIndex=3;
    state.previousIndex=2;
    nativeRefreshEffectSelection429f30(state,host);
    expect(events).toEqual(['cursor:0','begin','cursor:1','end']);
    expect(state.tooltip).toMatchObject({
      visible:true,text:'name',anchorX:1,anchorY:2
    });
    state.markerPointer=0;
    nativeRefreshEffectSelection429f30(state,host);
    expect(state.tooltip.visible).toBe(false);
    state.markerPointer=1;
    state.selectedIndex=4;
    common.view.setUint16(2,0,true);
    nativeRefreshEffectSelection429f30(state,host);
    expect(state.tooltip.visible).toBe(false);
    expect(events.at(-2)).toBe('cursor:0');
  });

  it('resets 0x429FF6 fields, map, projection and cursor in order',()=>{
    const events:string[]=[];
    const projection=new Int16Array(10000);
    const mapMemory=new Uint8Array(0x9c50);
    const state={
      selectedIndex:0,previousIndex:0,markerPointer:0,
      commonRecord:{bytes:new Uint8Array(4)},
      tooltip:{visible:false,text:'',anchorX:0,anchorY:0},
      flags:{value:7},errorState:0,
      effectMap:emptyEffectMap(),
      effectMapView:resourceView(),
      effectMapHost:{
        allocate:()=>0,
        memoryAt:()=>mapMemory
      },
      projectionTable:projection,
      presentationGlobals:{first:1,second:2,third:3}
    };
    nativeResetEffectSelection429ff6(state,{
      loadCursor:(_instance,resource)=>{
        events.push(`load:${resource}`);
        return 'system';
      },
      setCursor:cursor=>{
        events.push(`set:${String(cursor)}`);
        return cursor==='system'?'previous':'bad';
      },
      call:address=>{
        events.push(address);
        return 0;
      }
    });
    expect(events).toEqual([
      'load:32514','set:system','428857','42a054','set:previous'
    ]);
    expect(state.flags.value).toBe(0);
    expect(state.previousIndex).toBe(0xffff);
    expect(state.errorState).toBe(0xff);
    expect(state.presentationGlobals).toEqual({first:0,second:0,third:0});
    expect(projection[0]).toBe(0);
    expect(projection[1]).not.toBe(0);
  });

  it('runs 0x4298B6 only in runtime mode two and honors bit 8',()=>{
    const events:string[]=[];
    let mode=7;
    const host={
      runtimeMode:()=> mode,
      mode:()=>0x4a,
      resetEffectSelection:()=>events.push('reset'),
      runEffectSelection:()=>{
        events.push('run');
        return 0x108;
      },
      hideEffectWindow:()=>{
        events.push('hide');
        return 1;
      }
    };
    expect(nativeRunEffectSelection4298b6(host)).toBe(0x4a);
    expect(events).toEqual([]);
    mode=2;
    expect(nativeRunEffectSelection4298b6(host)).toBe(0x108);
    expect(events).toEqual(['reset','run','hide']);
  });

  it('preserves all 0x429B81 action branches',()=>{
    const common=effect();
    common.view.setUint16(2,1,true);
    const record=effect();
    record.view.setUint16(0x3a,0x0023,true);
    const events:string[]=[];
    const state={
      action:1,selectedIndex:4,previousIndex:3,errorState:0xff,
      commonRecord:{bytes:common.bytes}
    };
    const host={
      synchronizeMenu:(mode:number)=>events.push(`menu:${mode}`),
      record:()=>({bytes:record.bytes}),
      selectRoster:(identity:number)=>events.push(`select:${identity}`)
    };
    expect(nativeApplyEffectMenuSelection429b81(state,host)).toBe(2);
    expect(state.errorState).toBe(0);
    state.action=2;
    expect(nativeApplyEffectMenuSelection429b81(state,host)).toBe(0);
    expect(events).toEqual(['menu:0','select:35']);
    state.action=1;
    state.selectedIndex=0x8001;
    state.previousIndex=0;
    expect(nativeApplyEffectMenuSelection429b81(state,host)).toBe(1);
    expect(events).toEqual(['menu:0','select:35']);
  });

  it('runs the 0x428857 PMAP selection and transaction order',()=>{
    const scene=effect();
    scene.bytes[1]=9;
    const map=new Uint16Array(20000);
    const calls:string[]=[];
    const pointers:number[]=[];
    nativeInitializePmap428857(
      {
        sceneRecord:{bytes:scene.bytes},
        resourceView:resourceView(),
        mapWords:map
      },
      {
        allocate:()=>0,
        beginResource:()=>calls.push('4032b0'),
        openResource:(name:string)=>calls.push(`41fb35:${name}`),
        readResource:(index:number,output:unknown)=>calls.push(
          `41fc89:${index},${String(output)}`
        ),
        closeResource:()=>calls.push('4192c5'),
        endResource:()=>calls.push('4032d0'),
        memoryWord:()=>0,
        writeWord:(pointer,value)=>{
          pointers.push(pointer);
          calls.push(`word:${value}`);
        },
        call:(address:string,...args:unknown[])=>{
          calls.push(`${address}${args.length?`:${args.join(',')}`:''}`);
          return 0;
        }
      }
    );
    expect(calls).toEqual([
      '4032b0','41fb35:PMAP.E5',
      '41fc89:9,4096',
      '4192c5',`word:49`,'40bc37','4032d0'
    ]);
    expect(pointers).toEqual([0x1000]);
    expect([...map.slice(0x13c4,0x13c4+5)]).toEqual([0,1,2,3,4]);
    expect(map[0x13c4+0xc8]).toBe(0x50);
  });

  it('rebuilds 0x42A054 records and lifecycle in native order',()=>{
    const records=Array.from({length:0x80},()=>({
      bytes:new Uint8Array(0x40)
    }));
    const source=new Uint8Array(0x1200);
    const sourceView=new DataView(source.buffer);
    sourceView.setUint16(12*2,0x8000,true);
    sourceView.setUint16(0x11*2,0x1000,true);
    sourceView.setUint16(0x0d*2,0x2c,true);
    sourceView.setUint16(0x0e*2,0x2e,true);
    const calls:string[]=[];
    let messageArgs:unknown[]=[];
    const state={
      rebuildObjects:1,suppressionFlag:1,
      effectTable:records,
      resourceView:resourceView(),
      configRecord:{bytes:new Uint8Array(0x10)},
      objectA:{bytes:new Uint8Array(4)},
      objectB:{bytes:new Uint8Array(4)},
      renderer:{bytes:new Uint8Array(4)}
    };
    nativeRebuildEffectObjects42a054(state,{
      allocate:()=>0,
      memoryAt:(pointer,size)=>{
        expect(pointer).toBe(0x1000+0x2dc);
        expect(size).toBe(0x1200);
        return source;
      },
      call:(address,...args)=>{
        if(address==='42f699')messageArgs=args;
        calls.push(`${address}${args.length?`:${args.length}`:''}`);
        return 0;
      }
    });
    expect(calls.slice(0,4)).toEqual([
      '47fa40:4','47fa40:4','42abf0:1','428eb0:9'
    ]);
    expect(calls.filter(address=>address==='42abf0:1')).toHaveLength(0x80);
    expect(calls.slice(-7)).toEqual([
      '42739b:1','4281b3','41e405','47650f:1',
      '476612:1','42f699:2','419d22:2'
    ]);
    expect(messageArgs).toEqual([{format:state.objectB.bytes,args:[]},2]);
    expect(calls.filter(address=>address==='47fa40:4'))
      .toHaveLength(2);
    expect(state.suppressionFlag).toBe(0);
    expect(state.rebuildObjects).toBe(0);
  });

  it('runs the full 0x4299BD selection commit and direction restore',()=>{
    const records=Array.from({length:0x80},()=>({
      bytes:new Uint8Array(0x40)
    }));
    const selectedView=new DataView(records[0]!.bytes.buffer);
    const previousView=new DataView(records[1]!.bytes.buffer);
    selectedView.setUint16(4,10,true);
    selectedView.setUint16(6,20,true);
    selectedView.setUint16(0x2e,5,true);
    previousView.setUint16(4,11,true);
    previousView.setUint16(6,20,true);
    const common=effect();
    common.view.setUint16(2,1,true);
    const events:string[]=[];
    const rebuildDirections:number[]=[];
    const mapOverlay={
      words:new Uint16Array(4000),
      call:(address:string)=>{
        if(address==='41e5db'){
          rebuildDirections.push(selectedView.getUint16(0x2e,true));
        }
        events.push(address);
        return 0;
      }
    };
    const state={
      action:1,selectedIndex:0,previousIndex:1,
      errorState:0,mouseAction:1,previousMouseAction:0,
      commonRecord:{bytes:common.bytes},
      effectTable:records,
      tooltip:{visible:true,text:'old',anchorX:1,anchorY:1},
      mapOverlay,
      sceneGlobals:{suppressionFlag:0,mode:0},
      sceneRecord:{bytes:new Uint8Array(4)}
    };
    nativeCommitEffectSelection4299bd(state,{
      synchronizeMenu:()=>events.push('menu'),
      record:(index)=>records[index],
      selectRoster:()=>events.push('roster'),
      showWindow:()=>events.push('hide-window'),
      call:(address:string)=>{
        events.push(address);
        return 0;
      }
    });
    expect(state.previousMouseAction).toBe(1);
    expect(state.errorState).toBe(-1);
    expect(rebuildDirections).toEqual([1,5]);
    expect(selectedView.getUint16(0x2e,true)).toBe(5);
    expect(state.tooltip.visible).toBe(false);
    expect(events.filter(address=>address==='41e5db')).toHaveLength(2);
    expect(events.filter(address=>address==='41e5f6')).toHaveLength(2);
    expect(events).toContain('4181dd');
    expect(events.at(-1)).toBe('426ba3');
  });

  it('rejects selected index 0x80 and commits 0x7F',()=>{
    const records=Array.from({length:0x80},()=>({
      bytes:new Uint8Array(0x40)
    }));
    const common=effect();
    common.view.setUint16(2,1,true);
    const events:string[]=[];
    const state={
      action:0,selectedIndex:0x80,previousIndex:0,
      errorState:0,mouseAction:0,previousMouseAction:0,
      commonRecord:{bytes:common.bytes},
      effectTable:records,
      tooltip:{visible:false,text:'',anchorX:0,anchorY:0},
      mapOverlay:{
        words:new Uint16Array(4000),call:()=>0
      },
      sceneGlobals:{suppressionFlag:0,mode:0},
      sceneRecord:{bytes:new Uint8Array(4)}
    };
    const host={
      synchronizeMenu:()=>{},
      record:(index:number)=>records[index],
      selectRoster:()=>{},
      showWindow:()=>{},
      call:(address:string)=>{
        events.push(address);
        return 0;
      }
    };
    nativeCommitEffectSelection4299bd(state,host);
    expect(events).not.toContain('4181dd');
    expect(state.errorState).toBe(0);

    state.selectedIndex=0x7f;
    nativeCommitEffectSelection4299bd(state,host);
    expect(events.filter(address=>address==='4181dd')).toHaveLength(1);
    expect(state.errorState).toBe(-1);
  });
});

function emptyEffectMap():NativeEffectMapState{
  return {
    effectRecords:new Uint8Array(8000),
    field50:1,field54:1,fieldCef0:1,
    fieldCeb0:0,fieldCeb2:0,fieldCeb8:0,fieldCeb6:0,fieldCeb4:0,
    basePointer:0,endPointer:0,cursorPointer:0,secondaryCursorPointer:0,
    fieldCeba:0,mapWords:new Uint16Array(0)
  };
}

function resourceView(){
  return {limit:0x100000,basePointer:0x1000,mode:4};
}

function sequenceHost(stream:Uint8Array){
  return {
    allocate:()=>0,
    memoryAt:(pointer:number)=>stream.subarray(
      Math.max(0,pointer-0x1000)
    ),
    occupied:()=>false,
    dimension:()=>100,
    identityObject:()=>undefined,
    defaultObject:()=>({bytes:new Uint8Array(0x40)}),
    allocateEffectResource:()=>0,
    attachEffectResource:()=>{},
    expandPmapObject:()=>{},
    recordAddress:()=>0,
    showMessage:()=>{},
    record:`docs/native-main/pseudocode/0042a361.c`,
    terrainTable:new Uint8Array()
  } as never;
}
