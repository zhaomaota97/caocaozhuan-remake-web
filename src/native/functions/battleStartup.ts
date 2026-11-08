import {defineNativeFunction} from '../registry';
import {
  nativeReinitializeCursorTracker425c48,
  type NativeCursorPositionHost,type NativeCursorTrackerState
} from './cursorTracking';
import {NATIVE_PLAY_AGAIN_FORMAT,nativeMessageTail} from './nativeMessages';

export interface NativeBattleStartupHost {
  call(address:string,...args:unknown[]):number;
}

export interface NativeBattleStartupState {
  interruptFlag:number;
  secondaryFlag:number;
}

/** Original 0x42B7B7 effect-system mode-one teardown wrapper. */
export const nativeTeardownBattleMode42b7b7=defineNativeFunction(
  {
    address:'0x0042B7B7',name:'FUN_0042b7b7',
    evidence:'docs/native-main/pseudocode/0042b7b7.c; exact fatal teardown call'
  },
  (host:NativeBattleStartupHost):void=>{
    host.call('42b5f0',1);
  }
);

/** Original 0x42B941 startup mode transaction. */
export const nativeStartBattleMode42b941=defineNativeFunction(
  {
    address:'0x0042B941',name:'FUN_0042b941',
    evidence:
      'docs/native-main/pseudocode/0042b941.c; exact startup gate, mode loop ' +
      'and fatal teardown order'
  },
  (host:NativeBattleStartupHost):void=>{
    if(host.call('42b95e')!==0)host.call('42bf8a');
    host.call('42b5f0',1);
  }
);

export interface NativeBattleStartupScreenHost
  extends NativeBattleStartupHost,NativeCursorPositionHost {
  screenWidth:number;
  screenHeight:number;
  cursorTracker:NativeCursorTrackerState;
}

/**
 * Original 0x42B95E full startup sequence.
 */
export const nativeInitializeBattleStartup42b95e=defineNativeFunction(
  {
    address:'0x0042B95E',name:'FUN_0042b95e',
    evidence:
      'docs/native-main/pseudocode/0042b95e.c; exact 20-call startup sequence'
  },
  (host:NativeBattleStartupScreenHost):1=>{
    host.call('4759bc',0);
    host.call('40be00',0x004ac63c,0);
    host.call(
      '47ec82',host.screenWidth,host.screenHeight-0x28,1
    );
    host.call('47b4f7');
    host.call('48044d');
    host.call('42c89c');
    host.call('42bac8');
    host.call('41e050',0,2);
    host.call('41e68f');
    host.call('42ba29');
    nativeReinitializeCursorTracker425c48(host.cursorTracker,host);
    host.call('42c858',1);
    host.call('42b81b',0);
    host.call('42bc2b');
    host.call('47fb05',0);
    host.call('475967');
    host.call('4759bc',0);
    host.call('42bf54');
    host.call('42bc5f');
    host.call('42bf1e');
    host.call('42bd60');
    return 1;
  }
);

/**
 * Original 0x42BA29 MARK.E5 0x1C7E0-byte load.
 */
export const nativeLoadBattleMark42ba29=defineNativeFunction(
  {
    address:'0x0042BA29',name:'FUN_0042ba29',
    evidence:
      'docs/native-main/pseudocode/0042ba29.c; exact local resource/file ' +
      'object identity and 0x1C7E0 MARK read/close order'
  },
  (host:NativeBattleStartupHost):void=>{
    const resourceState={};
    const fileState={};
    host.call('4032b0',resourceState);
    host.call('403320',fileState);
    host.call('418f5c',fileState,'MARK.E5',0);
    host.call(
      '419184',fileState,0,host.call('40e090','4aeb50'),0x1c7e0
    );
    host.call('4192c5',fileState);
    host.call('418f49',fileState);
    host.call('4032d0',resourceState);
  }
);

/**
 * Original 0x42BAC8 allocation checks for the seven common battle buffers.
 */
export const nativeAllocateBattleBuffers42bac8=defineNativeFunction(
  {
    address:'0x0042BAC8',name:'FUN_0042bac8',
    evidence:
      'docs/native-main/pseudocode/0042bac8.c; exact seven buffer requests, ' +
      'fatal branches and 0x42BBC0 tail'
  },
  (host:NativeBattleStartupHost):void=>{
    const allocations:[string,number][]=[
      ['4af478',0x12200],
      ['4a1110',0x1400],
      ['4aab68',0x44c00],
      ['4af4a8',0x640],
      ['4ae4c8',0x44c00],
      ['4aeb50',160000],
      ['4af490',0x5000]
    ];
    for(const [address,size] of allocations){
      if(host.call('47f975',address,size,1)===0){
        host.call('42b540');
      }
    }
    nativeAllocateBattleBuffers42bbc0(host);
  }
);

/** Original 0x42BBC0 final three battle-buffer allocation checks. */
export const nativeAllocateBattleBuffers42bbc0=defineNativeFunction(
  {
    address:'0x0042BBC0',name:'FUN_0042bbc0',
    evidence:'docs/native-main/pseudocode/0042bbc0.c'
  },
  (host:NativeBattleStartupHost):void=>{
    for(const [address,size] of [
      ['4ae4a8',0x384000],
      ['4aab80',0x2c7900],
      ['4aeb38',0x19000]
    ] as const){
      if(host.call('47f975',address,size,1)===0){
        host.call('42b540');
      }
    }
  }
);

/** Original 0x42BC2B MMAP/FACE/IMSG container initialization. */
export const nativeOpenBattleResources42bc2b=defineNativeFunction(
  {
    address:'0x0042BC2B',name:'FUN_0042bc2b',
    evidence:'docs/native-main/pseudocode/0042bc2b.c'
  },
  (host:NativeBattleStartupHost):void=>{
    host.call('41fb35',0x004ac640,'MMAP.E5');
    host.call('41fb35',0x004ac538,'FACE.E5');
    host.call('418f5c',0x004ae4bc,'IMSG.E5',0);
  }
);

/**
 * Original 0x42BC5F LOGO.E5 entry 0xC full-screen presentation.
 */
export const nativePresentBattleLogo42bc5f=defineNativeFunction(
  {
    address:'0x0042BC5F',name:'FUN_0042bc5f',
    evidence:
      'docs/native-main/pseudocode/0042bc5f.c; exact shared local object, ' +
      'LOGO entry C and full-screen surface order'
  },
  (host:NativeBattleStartupHost):void=>{
    const state={};
    host.call('4032b0',state);
    host.call('41e050',3,2);
    host.call('41e68f');
    host.call('41e222');
    host.call('41fb35',state,'LOGO.E5');
    host.call(
      '41fc89',state,0xc,host.call('47fa40','4aab68',0,0,4)
    );
    host.call('4192c5',state);
    host.call('47cae3',0);
    host.call('47d1f1',4,0x1f,0);
    host.call('41e5db');
    host.call(
      '47e09b',0,0,0x280,0x1e0,
      host.call('47fa40','4aab68',0,0,4)
    );
    host.call('41e5f6');
    host.call('41e405');
    host.call('42c540',1);
    host.call('41e5c2');
    host.call('41e68f');
    host.call('4032d0',state);
  }
);

/**
 * Original 0x42BD60 LOGO.E5 entries zero through three presentation.
 */
export const nativePresentBattleChapterLogo42bd60=defineNativeFunction(
  {
    address:'0x0042BD60',name:'FUN_0042bd60',
    evidence:
      'docs/native-main/pseudocode/0042bd60.c; exact shared object, LOGO ' +
      'entries zero through three and sprite placement'
  },
  (host:NativeBattleStartupHost):void=>{
    const state={};
    host.call('4032b0',state);
    host.call('41e050',0,2);
    host.call('41e68f');
    host.call('41e222');
    host.call('41fb35',state,'LOGO.E5');
    host.call(
      '41fc89',state,0,host.call('47fa40','4aab68',0,0,4)
    );
    for(let index=0;index<3;index++){
      host.call(
        '41fc89',state,index+1,
        host.call('47fa40','4ae4c8',index<<0xc,0,4)
      );
    }
    host.call('4192c5',state);
    host.call('47cae3',0);
    host.call('47d1f1',4,0x1f,0);
    host.call('41e5db');
    host.call(
      '47e09b',0,0x28,0x280,400,
      host.call('47fa40','4aab68',0,0,4)
    );
    for(let index=0;index<3;index++){
      if(host.call('41a284',index)!==0){
        host.call(
          '47e09b',index*100+0xbc,0x154,0x40,0x40,
          host.call('47fa40','4ae4c8',index<<0xc,0,4)
        );
      }
    }
    host.call('41e5f6');
    host.call('41e405');
    host.call('4032d0',state);
  }
);

export interface NativeBattleStartupFlagHost
  extends NativeBattleStartupHost {
  commonWord:number;
}

/** Original 0x42BF1E optional opening animation frame. */
export const nativePresentBattleIntro42bf1e=defineNativeFunction(
  {
    address:'0x0042BF1E',name:'FUN_0042bf1e',
    evidence:'docs/native-main/pseudocode/0042bf1e.c'
  },
  (host:NativeBattleStartupFlagHost):void=>{
    if((host.commonWord&0x200)===0){
      host.call('4759bc',0);
      host.call('41f862',0,0,1,0,0);
    }
  }
);

/** Original 0x42BF54 optional battle ending animation frame. */
export const nativePresentBattleOutro42bf54=defineNativeFunction(
  {
    address:'0x0042BF54',name:'FUN_0042bf54',
    evidence:'docs/native-main/pseudocode/0042bf54.c'
  },
  (host:NativeBattleStartupFlagHost):void=>{
    if((host.commonWord&0x200)===0){
      host.call('4759bc',0);
      host.call('41f862',3,0,0,0,0x14);
    }
  }
);

export interface NativeBattleModeLoopHost
  extends NativeBattleStartupHost {
  mainWindow:unknown;
}

/**
 * Original 0x42BF8A mode-selection and nested input loop.
 */
export const nativeRunBattleModeLoop42bf8a=defineNativeFunction(
  {
    address:'0x0042BF8A',name:'FUN_0042bf8a',
    evidence:
      'docs/native-main/pseudocode/0042bf8a.c; exact menu, reload, input and ' +
      'mode-seven loop gates'
  },
  (state:NativeBattleStartupState,host:NativeBattleModeLoopHost):void=>{
    while(true){
      host.call('417966',0x00492f90);
      host.call('417980',0x00492f90);
      host.call('4607ff');
      host.call('41023c',0x00492f90);
      const selected=host.call('41bf67')|0;
      state.interruptFlag=0;
      if(selected===0xffff)return;
      host.call('41e5c2');
      host.call('41e68f');
      if(host.call('417ed2')===0)return;
      host.call('SetActiveWindow',host.mainWindow);
      if(selected===0){
        host.call('474619',0x004b69b8);
        host.call('41023c',0x00492f90);
        host.call('40bba8');
      }

      let input=0;
      while(true){
        input=host.call('42c223')>>>0;
        if((input&0x44)!==0||(input&0x20)!==0)break;
        if((input&8)===0)continue;
        if(host.call('417ed2')===0)break;
        host.call('473179',0x004b6930);
      }
      if((input&0x60)===0)return;
      if(host.call('42c0a2')===0)return;
      host.call('42c858',1);
      host.call('4759bc',0);
      host.call('42bd60');
    }
  }
);

export interface NativeBattleModeEntryHost
  extends NativeBattleModeLoopHost {
  activeFlag:()=>boolean;
}

export type NativeBattleModeEntryFrame=
  |{kind:'active-frame'}
  |{kind:'presentation-wait';ticks:number}
  |{kind:'retry-prompt';result:number};

/**
 * Resumable body of 0x42C0A2. Both the synchronous native registration and
 * the browser host consume this sequence, so frame pumping and the blocking
 * retry dialog cannot diverge into separate scene-level implementations.
 */
function* nativeBattleModeEntry42c0a2Steps(
  host:NativeBattleModeEntryHost
):Generator<NativeBattleModeEntryFrame,number,number>{
  const state={};
  host.call('4032b0',state);
  host.call('418d60',0x004b0770,0);
  host.call('42c410',0x004b0770,0);
  host.call('474619',0x004b69b8);
  host.call('474652',0x004b69b0);
  host.call('47467a',0x004b69b0,0x28,1);
  host.call('41e5c2');
  host.call('41e68f');
  host.call('47b4f7');
  host.call('4764b8');
  host.call('42c600');
  host.call('41e050',2,2);
  host.call('41fb35',state,'LOGO.E5');
  host.call(
    '41fc89',state,7,host.call('47fa40','4aab68',0,0,4)
  );
  host.call('4192c5',state);
  host.call('47cae3',0);
  host.call('41e5db');
  host.call(
    '47e09b',0,0x28,0x280,400,
    host.call('47fa40','4aab68',0,0,4)
  );
  while(host.activeFlag()){
    host.call('41e5f6');
    yield {kind:'active-frame'};
  }
  host.call('41e405');
  host.call('403340',0x004b1b18,0x32);
  host.call('42c4e0');
  yield {kind:'presentation-wait',ticks:0x32};
  const result=host.call(
    '42f699',nativeMessageTail(NATIVE_PLAY_AGAIN_FORMAT),1
  );
  const accepted=yield {kind:'retry-prompt',result};
  host.call('41e5c2');
  host.call('41e68f');
  host.call('4032d0',state);
  return accepted|0;
}

export interface NativeBattleModeEntryAsyncHost
  extends NativeBattleModeEntryHost {
  waitActiveFrame():void|Promise<void>;
  waitPresentationTicks(ticks:number):void|Promise<void>;
  retryResult(callResult:number):number|Promise<number>;
}

/**
 * Browser continuation of 0x42C0A2. The native call sequence is shared with
 * the synchronous registration; this consumer only yields host-owned frame
 * pumping and the blocking message-box result.
 */
export async function runNativeBattleModeEntry42c0a2Async(
  host:NativeBattleModeEntryAsyncHost
):Promise<number>{
  const steps=nativeBattleModeEntry42c0a2Steps(host);
  let frame=steps.next();
  while(!frame.done){
    if(frame.value.kind==='active-frame'){
      await host.waitActiveFrame();
      frame=steps.next();
    }else if(frame.value.kind==='presentation-wait'){
      await host.waitPresentationTicks(frame.value.ticks);
      frame=steps.next();
    }else{
      frame=steps.next(await host.retryResult(frame.value.result));
    }
  }
  return frame.value;
}

/**
 * Original 0x42C0A2 mode-entry presentation and mode-seven load.
 */
export const nativeEnterBattleMode42c0a2=defineNativeFunction(
  {
    address:'0x0042C0A2',name:'FUN_0042c0a2',
    evidence:
      'docs/native-main/pseudocode/0042c0a2.c; exact shared object, LOGO ' +
      'entry seven, active-frame loop and mode-result order'
  },
  (host:NativeBattleModeEntryHost):number=>{
    const steps=nativeBattleModeEntry42c0a2Steps(host);
    let frame=steps.next();
    while(!frame.done){
      frame=steps.next(
        frame.value.kind==='retry-prompt'?frame.value.result:0
      );
    }
    return frame.value;
  }
);

export interface NativeBattleModeInputHost
  extends NativeBattleStartupHost {
  tickCount:()=>number;
}

/**
 * Original 0x42C223 mode input dispatcher.
 */
export const nativeDispatchBattleModeInput42c223=defineNativeFunction(
  {
    address:'0x0042C223',name:'FUN_0042c223',
    evidence:
      'docs/native-main/pseudocode/0042c223.c; exact five mode branches, ' +
      'tick modulo and exit-mask loop'
  },
  (
    state:NativeBattleStartupState,host:NativeBattleModeInputHost
  ):number=>{
    let result=0;
    do{
      host.call('42c430',0x004b6930);
      result=0;
      host.call('42b81b',0);
      const mode=host.call('40b8b0',0x004ac63c)|0;
      host.call('4759bc',0);
      if(mode!==3){
        if(host.call('40be40',0x004b6a98)===0){
          host.call('475e67',0x004b6a98,1);
          host.call('476870');
          host.call('476715',host.call('418c30',0x004b0770));
        }
        host.call('476882');
      }
      switch(mode){
        case 0:result=host.call('40bdd7');break;
        case 1:result=host.call('433310',0x004b2b98);break;
        case 2:result=host.call('4298b6')&0xffff;break;
        case 3:{
          state.interruptFlag=0;
          let repeat:boolean;
          do{
            repeat=false;
            host.call(
              '47fb05',host.tickCount()%0x7fffffff
            );
            const modeResult=host.call('44f053',0x004b3d08)&0xff;
            if(modeResult===1){
              repeat=true;
              host.call('40be20',0x004b3d08,0);
            }else if(modeResult===3){
              result|=0x20;
            }else if(modeResult===4){
              result|=0x40;
            }else if(modeResult===5){
              host.call('47b4f7');
              result|=8;
            }else{
              host.call('4759bc',0);
            }
          }while(repeat);
          host.call('417980',0x00492f90);
          break;
        }
        case 4:
          state.interruptFlag=0;
          state.secondaryFlag=0;
          host.call('40bba8');
          break;
      }
    }while((result&0x6c)===0);
    host.call('475e67',0x004b6a98,0);
    return result;
  }
);

/** Original 0x42C4FA timer/mouse-action gate. */
export const nativeWaitBattleFrame42c4fa=defineNativeFunction(
  {
    address:'0x0042C4FA',name:'FUN_0042c4fa',
    evidence:'docs/native-main/pseudocode/0042c4fa.c'
  },
  (host:NativeBattleStartupHost):void=>{
    while(host.call('42f7f0',0x004b1b18)===0){
      if(host.call('425c0d',0x00497fb0)!==0)return;
      host.call('47eac4');
    }
  }
);

/** Original 0x42C5C6 bounded mouse-action wait. */
export const nativeWaitBattleAction42c5c6=defineNativeFunction(
  {
    address:'0x0042C5C6',name:'FUN_0042c5c6',
    evidence:'docs/native-main/pseudocode/0042c5c6.c'
  },
  (countValue:number,host:NativeBattleStartupHost):number=>{
    let count=countValue|0;
    while(count!==0){
      const action=host.call('42c56b');
      if(action!==0)return action;
      host.call('42c522',1);
      count--;
    }
    return 0;
  }
);

/** Original 0x42C615 mouse-action double gate. */
export const nativeWaitBattleAction42c615=defineNativeFunction(
  {
    address:'0x0042C615',name:'FUN_0042c615',
    evidence:'docs/native-main/pseudocode/0042c615.c'
  },
  (host:NativeBattleStartupHost):number=>{
    host.call('42c600');
    let action=0;
    while((action=host.call('42c56b'))===0){
      host.call('47eac4');
    }
    host.call('42c600');
    return action;
  }
);
