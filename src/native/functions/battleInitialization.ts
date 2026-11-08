import {defineNativeFunction} from '../registry';
import type {NativeRecord} from './recordFields';
import {nativeFindBattleCoordinates44c38b}
  from './battleTurn';

export interface NativeBattleProjectState {
  bytes:Uint8Array;
  actors:readonly NativeRecord[];
  view:unknown;
}

export interface NativeBattleProjectHost {
  mainWindow:unknown;
  isWindowVisible(window:unknown):boolean;
  clientRect(window:unknown):{
    left:number;top:number;right:number;bottom:number;
  };
  updateWindow(window:unknown):void;
  setActiveWindow(window:unknown):void;
  setGlobalFlags(value:number):void;
  buffer(address:string,offset:number,size:number):Uint8Array;
  setGlobalPair(value:number):void;
  commonWord():number;
  currentScene():number;
  globalByte11():number;
  globalByte04():number;
  runASaveStateMachine(
    state:NativeBattleProjectState,mode:number
  ):number;
  beginResource():void;
  openResource(name:string):void;
  readResource(index:number,output:unknown):void;
  closeResource():void;
  endResource():void;
  call(address:string,...args:unknown[]):number;
}

function findCoordinates(
  state:NativeBattleProjectState,mode:number,
  host:NativeBattleProjectHost
):{x:number;y:number}{
  const indices=new Map<NativeRecord,number>();
  state.actors.forEach((actor,index)=>indices.set(actor,index));
  const output=new Uint8Array(2);
  nativeFindBattleCoordinates44c38b(output,mode,{
    actor:slot=>state.actors[slot],
    readWord:slot=>{
      const actor=state.actors[slot];
      if(!actor)throw new RangeError(`Native actor slot ${slot} is missing`);
      return actor.bytes[6]!|(actor.bytes[7]!<<8);
    },
    call:(address,...args)=>{
      if(address==='418c90'){
        return (args[0] as NativeRecord).bytes[0x0c]??0;
      }
      if(address==='403360'){
        return indices.get(args[0] as NativeRecord)??0xffff;
      }
      return host.call(address,...args);
    }
  });
  return {x:output[0]!,y:output[1]!};
}

function stateByte(state:NativeBattleProjectState,offset:number):number{
  const value=state.bytes[offset];
  if(value===undefined)throw new RangeError(
    'Native battle project state is truncated'
  );
  return value;
}

function setStateBytes(
  state:NativeBattleProjectState,values:readonly [number,number][]
):void{
  for(const [offset,value] of values){
    if(offset>=state.bytes.length)throw new RangeError(
      'Native battle project state is truncated'
    );
    state.bytes[offset]=value&0xff;
  }
}

/**
 * Original 0x44D092 alternate battle initialization path.
 */
export const nativeInitializeBattleAlternate44d092=defineNativeFunction(
  {
    address:'0x0044D092',name:'FUN_0044d092',
    evidence:
      'docs/native-main/pseudocode/0044d092.c; resources, windows, actor table ' +
      'and map surfaces remain host adapters'
  },
  (
    state:NativeBattleProjectState,host:NativeBattleProjectHost
  ):number=>{
    host.beginResource();
    state.bytes[1]=0;
    host.call('449de6',0);
    host.call('42b81b',0x0e);
    host.call('474619',0x004b69b8);
    host.call('474652',0x004b69b0);
    host.call('4746ca',0x004b69b0,4);
    host.call('479bd9');
    host.call('449e52',state);
    host.setGlobalFlags(0);
    setStateBytes(state,[[0x10,0],[0x500,0],[0x501,0],[0x502,0],[0x503,0]]);
    host.call('47d340');
    host.call('41e050',stateByte(state,0),1);
    host.openResource('LOGO.E5');
    const logo=host.call('47fa40','4aab68',0,0,4);
    host.readResource(4,logo);
    host.closeResource();
    host.call(
      '47e09b',0,0x38,0x280,400,
      host.call('47fa40','4aab68',0,0,4)
    );
    host.call('40ed36',0x00492f38,4);
    const rect={...host.clientRect(host.mainWindow)};
    rect.top+=0x38;
    host.call(
      '41ecf8',rect.left,rect.top,rect.right,rect.bottom,
      0x40,2,0x18,'44f8f0',1
    );
    host.call(
      '41ecf8',rect.left,rect.top,rect.right,rect.bottom,
      0x40,1,0x15,'44f8f0',1
    );
    host.call('40ec84',0x00492f38,0x12);
    host.call(
      '41e9b4',rect.left,0x20,0x40,'44f8f0',1,0,0
    );
    host.call('41e405');
    if(stateByte(state,0)!==(host.currentScene()&0xff)){
      host.call('44c2e3',state,stateByte(state,0));
    }
    host.call('44c36b');
    host.call('44c188',state);
    host.call('41e5c2');
    host.call('451ab5',state.view,0,0x38,0x270,0x180);
    host.call('47bb9f');
    if((host.commonWord()&0x4000)!==0)host.call('47bc6b');
    host.setGlobalFlags(0);
    for(let slot=0;slot<0x73;slot++){
      const actor=state.actors[slot];
      if(actor&&host.call('418c90',actor)!==0)host.call('43fe2c',actor);
    }
    host.call('41e5db');
    host.call('4759bc',0);
    const pair=findCoordinates(state,1,host);
    host.call('45503f',state.view,pair.x,pair.y);
    host.call('455719',state.view);
    host.call('453b13',state.view);
    host.call('41e5f6');
    host.call('41e405');
    host.call('42c557');
    host.call('474652',0x004b69b0);
    const sound=host.call('41c2b0',0x004b0770)&0xff;
    host.call('4745fe',0x004b69b8,sound);
    host.call('403340',0x004b1b18,5);
    host.call('42c4e0');
    host.call('42b81b',0);
    host.setActiveWindow(host.mainWindow);
    host.updateWindow(host.mainWindow);
    host.endResource();
    return 0;
  }
);

/**
 * Original 0x44D427 primary battle setup path.
 */
export const nativeInitializeBattlePrimary44d427=defineNativeFunction(
  {
    address:'0x0044D427',name:'FUN_0044d427',
    evidence:
      'docs/native-main/pseudocode/0044d427.c; map resources, actor setup and ' +
      'window presentation remain host adapters'
  },
  (
    state:NativeBattleProjectState,host:NativeBattleProjectHost
  ):void=>{
    host.beginResource();
    host.call('449de6',0);
    host.call('42b81b',0x0e);
    host.call('474619',0x004b69b8);
    host.call('474652',0x004b69b0);
    host.call('4746ca',0x004b69b0,4);
    if(host.isWindowVisible(0x004b5ff0)){
      host.call('460b9e',0x004b6028);
    }
    host.call('479bd9');
    host.call('42c410',0x004b0770,stateByte(state,0));
    host.call('449e52',state);
    host.setGlobalFlags(0);
    setStateBytes(state,[
      [5,0],[1,0],[2,0],[0x10,0],[8,0],[9,0],[10,0],[0xb,0],
      [0xc,0],[0xd,0],[0xe,0],[0xf,0],
      [0x4fc,0],[0x4fd,0],[0x4fe,0],[0x4ff,0]
    ]);
    state.bytes[0x11]=host.globalByte11()&0xff;
    state.bytes[4]=host.globalByte04()&0xff;
    state.bytes[3]=host.call('44f900',0x00492f90)&0xff;
    setStateBytes(state,[[0x500,0],[0x501,0],[0x502,0],[0x503,0]]);
    host.setGlobalPair(0xffff);
    host.call('47d340');
    host.call('41e050',stateByte(state,0),1);
    host.openResource('LOGO.E5');
    host.readResource(4,host.call('47fa40','4aab68',0,0,4));
    host.closeResource();
    host.call(
      '47e09b',0,0x38,0x280,400,
      host.call('47fa40','4aab68',0,0,4)
    );
    host.call('40ed36',0x00492f38,4);
    const rect={...host.clientRect(host.mainWindow)};
    rect.top+=0x38;
    host.call(
      '41ecf8',rect.left,rect.top,rect.right,rect.bottom,
      0x40,2,0x18,'44f8f0',1
    );
    host.call(
      '41ecf8',rect.left,rect.top,rect.right,rect.bottom,
      0x40,1,0x15,'44f8f0',1
    );
    host.call('40ec84',0x00492f38,0x12);
    host.call('41e9b4',rect.left,0x20,0x40,'44f8f0',1,0,0);
    host.call('41e405');
    host.call('44c2e3',state,stateByte(state,0));
    state.bytes.fill(0xff,0x19,0x19+0xfa*5);
    host.call('44c188',state);
    host.call('455fdf',0x004b5df0);
    host.buffer('4aeb38',0xc80,0x640).fill(0xff);
    for(let slot=0;slot<0x73;slot++){
      const actor=state.actors[slot];
      if(actor)host.call('442613',actor,slot);
    }
    host.call('44c36b');
    host.call('403340',0x004b1b18,0x1e);
    host.call('42c4e0');
    host.call('41e5c2');
    host.call('451ab5',state.view,0,0x38,0x270,0x180);
    host.call('47bb9f');
    if((host.commonWord()&0x4000)!==0)host.call('47bc6b');
    host.setGlobalFlags(0);
    host.call('41e5db');
    host.call('4759bc',0);
    host.call('44cc85');
    for(let slot=0;slot<0x73;slot++){
      const actor=state.actors[slot];
      if(!actor)continue;
      host.call('406690',actor,0x80);
      host.call('418da0',actor,0x1e);
      if(
        slot<0x23
        &&host.call('418c90',actor)!==0
        &&(host.call('43fc1a',actor)&0xff)===0
      )host.call('442669',actor,7);
    }
    for(let slot=0;slot<0x73;slot++){
      const actor=state.actors[slot];
      if(actor&&host.call('418c90',actor)!==0)host.call('43fe2c',actor);
    }
    const pair=findCoordinates(state,0,host);
    host.call('45503f',state.view,pair.x,pair.y);
    host.call('455719',state.view);
    host.call('453b13',state.view);
    host.call('41e5f6');
    host.call('474652',0x004b69b0);
    host.call('42b81b',0);
    host.updateWindow(host.mainWindow);
    host.call('42c557');
    setStateBytes(state,[
      [0x51c,0],[0x51d,0],[0x51e,0],[0x51f,0]
    ]);
    host.call(
      '455ea3',state.view,host.call('455e44',state.view)
    );
    host.call(
      '455eca',state.view,host.call('455e6b',state.view)
    );
    host.endResource();
  }
);

/**
 * Original 0x44E0D9 action-selection entry.
 *
 * Ghidra cannot expose the imported AutoDLL `ASave` jump target as a separate
 * function. The jump is recovered in `autodll-asave-state-machine.md`; the
 * continuation from `0x44E1D3` belongs to this registered function even though
 * the browser host runs it one message-loop transaction at a time. The actor
 * scan, map pair setup and jump preparation therefore contain no Web-owned
 * selection decision.
 */
export const nativeBeginBattleAction44e0d9=defineNativeFunction(
  {
    address:'0x0044E0D9',name:'FUN_0044e0d9',
    evidence:
      'docs/native-main/pseudocode/0044e0d9.c; ' +
      'docs/reverse-engineering/autodll-asave.md; ' +
      'docs/reverse-engineering/autodll-asave-state-machine.md'
  },
  (
    state:NativeBattleProjectState,host:NativeBattleProjectHost
  ):void=>{
    if(stateByte(state,1)!==0)return;
    let mode=1;
    for(let slot=0;slot<0x23&&stateByte(state,1)===0;slot++){
      const actor=state.actors[slot];
      if(!actor)continue;
      if(
        host.call('425af0',actor,0x80)===0
        &&host.call('425ad0',actor)===7
        &&host.call('418c90',actor)===2
      )mode=0;
    }
    const pair=findCoordinates(state,1,host);
    host.call('45503f',state.view,pair.x,pair.y);
    state.bytes[5]=0;
    host.call('4759bc',1);
    host.call('42b81b',0);
    host.runASaveStateMachine(state,mode);
  }
);
