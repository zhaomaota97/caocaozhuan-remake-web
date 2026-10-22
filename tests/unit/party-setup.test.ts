import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {
  NATIVE_PARTY_SETUP_COUNT_FORMAT,NATIVE_PARTY_SETUP_NONE,
  NATIVE_PARTY_SETUP_OFFSETS,
  nativeClearPartySetupClickedCandidate,nativeCreatePartySetupState,
  nativeInitializePartySetup,nativePartySetupCandidateAt,
  nativePartySetupCandidateIdentity,nativePartySetupCandidateState,
  nativePartySetupCandidateX,nativePartySetupCandidateY,
  nativePartySetupClickedCandidate,nativePartySetupConfirmationEnabled,
  nativeApplyPartySetupDialogWindow,
  nativePartySetupDialogProc,
  nativeDrawPartySetupBar,
  nativeRefreshPartySetupCandidates,nativeRefreshPartySetupSelected,
  nativePartySetupSelectedCellX,nativePartySetupSelectedCellY,
  nativeRedrawPartySetupSelectedSlot,
  nativeUpdatePartySetupCount,
  nativeRefreshPartySetupDetails,
  nativePartySetupSelectedAt,nativePartySetupSelectedCandidate,
  nativePartySetupSelectedPosition,nativePartySetupVisiblePosition,
  nativeResetPartySetupSelection,nativeSetPartySetupCandidateState,
  nativeRunPartySetupDialog,nativeTogglePartySetupCandidate,
  nativeUpdatePartySetupClickedCandidate,nativeLayoutPartySetup,
  NATIVE_PARTY_SETUP_LAYOUT,
  type NativePartySetupBarDrawHost,type NativePartySetupRefreshHost,
  type NativePartySetupSelectedRedrawHost,
  type NativePartySetupDialogProcHost,type NativePartySetupMutationHost,
  type NativePartySetupLayoutHost
} from '../../src/native/functions/partySetup';
import {
  nativeUnitMovementArt,nativeUnitMovementSelector
} from '../../src/native/functions/animation';
import {nativeWritePartyIdentityTable} from '../../src/native/script/partySelectionCommand';
import {nativeFormatTextVarargs} from '../../src/native/functions/textFormat';

function mutationHost(calls:string[]):NativePartySetupMutationHost{
  return {
    playSelectionSound:(sound,index)=>calls.push(`sound:${sound}:${index}`),
    redrawSelectedSlot:index=>calls.push(`slot:${index}`),
    redrawCandidate:index=>calls.push(`candidate:${index}`),
    updateDerivedView:()=>calls.push('derived')
  };
}

describe('native 0x45E6B3 party-setup controller',()=>{
  it('writes party details in the original control and bar order',()=>{
    const calls:string[]=[];
    nativeRefreshPartySetupDetails({
      name:'曹操',className:'群雄',portraitIndex:9,level:3,
      attack:42,spirit:38,defense:47,agility:34,luck:35,
      hp:102,mp:30,experience:6,move:6
    },{
      drawPortrait:index=>calls.push(`portrait:${index}`),
      setText:(id,text)=>calls.push(`text:${id}:${text}`),
      setBar:(id,value,minimum,maximum)=>
        calls.push(`bar:${id}:${value}:${minimum}:${maximum}`)
    });
    expect(calls.slice(0,11)).toEqual([
      'portrait:9','text:1139:曹操','text:1141:群雄','text:1017:3',
      'text:1018:42','text:1377:38','text:1009:47','text:1378:34',
      'text:1379:35','text:1022:102','bar:1376:102:0:500'
    ]);
    expect(calls.at(-1)).toBe('text:1008:6');
    expect(calls).toContain('bar:1381:6:0:100');
  });

  it('formats the exact 0x48E460 party count text',()=>{
    expect(new TextDecoder('gbk').decode(nativeFormatTextVarargs(
      NATIVE_PARTY_SETUP_COUNT_FORMAT,[1,15]
    ))).toBe('\u51fa\u9635\u6b66\u5c06  -  1/15');
  });

  it('maps character and class records through 0x406947 to UNIT_MOV banks',()=>{
    const character=(unitId:number,classId:number)=>({
      bytes:Uint8Array.from([unitId&255,unitId>>8,...new Array(0x46).fill(0)])
    });
    const withClass=(unitId:number,classId:number)=>{
      const record=character(unitId,classId);
      record.bytes[0x2b]=classId;
      return record;
    };
    expect(nativeUnitMovementSelector(0,0)).toBe(0x28);
    expect(nativeUnitMovementSelector(1,1)).toBe(0x2c);
    expect(nativeUnitMovementSelector(2,2)).toBe(0x30);
    expect(nativeUnitMovementSelector(3,0)).toBe(0x39);
    expect(nativeUnitMovementSelector(3,1)).toBe(0x4d);
    expect(nativeUnitMovementSelector(0x20,0)).toBe(0x4c);
    expect(nativeUnitMovementSelector(0x20,1)).toBe(0x37);
    expect(nativeUnitMovementArt(withClass(0,99))).toBe(0x28);
    expect(nativeUnitMovementArt(withClass(4,0))).toBe(5);
    expect(nativeUnitMovementArt(withClass(4,0x34))).toBe(0x45);
    expect(nativeUnitMovementArt(withClass(4,0x35))).toBe(0x45);
  });

  it('initializes the exact 0x214-byte visibility and selection layout',()=>{
    const state=nativeCreatePartySetupState();
    nativeInitializePartySetup(state,[10,20,30,40,50,60,70,80,90],3,6);
    expect(state.bytes).toHaveLength(0x214);
    expect(new DataView(state.bytes.buffer).getUint32(
      NATIVE_PARTY_SETUP_OFFSETS.candidateCount,true
    )).toBe(9);
    expect(state.bytes[NATIVE_PARTY_SETUP_OFFSETS.hovered]).toBe(0);
    expect(state.bytes[NATIVE_PARTY_SETUP_OFFSETS.clicked]).toBe(0xff);
    expect([...state.bytes.slice(0x0a,0x0d)]).toEqual([0,1,2]);
    expect([...state.bytes.slice(0x28,0x2b)]).toEqual([0,1,2]);
    expect(new DataView(state.bytes.buffer).getUint32(0x108,true)).toBe(3);
    expect(new DataView(state.bytes.buffer).getUint32(0x10c,true)).toBe(6);
    expect(new DataView(state.bytes.buffer).getUint32(0x110,true)).toBe(3);
    expect(nativePartySetupCandidateState(state,0)).toBe(1);
    expect(nativePartySetupCandidateState(state,2)).toBe(1);
    expect(nativePartySetupCandidateState(state,3)).toBe(0);
  });

  it('preserves candidate and selected-slot lookup and geometry',()=>{
    const state=nativeCreatePartySetupState();
    nativeInitializePartySetup(state,[4,8,15,16,23,42,64,81],2,5);
    expect(nativePartySetupVisiblePosition(state,2)).toBe(2);
    expect(nativePartySetupCandidateX(state,2)).toBe(2*0x38+8);
    expect(nativePartySetupCandidateY(state,2)).toBe(8);
    expect(nativePartySetupCandidateX(state,7)).toBe(8);
    expect(nativePartySetupCandidateY(state,7)).toBe(0x48+8);
    expect(nativePartySetupVisiblePosition(state,99)).toBe(0xff);
    expect(nativePartySetupSelectedPosition(state,1)).toBe(1);
    expect(nativePartySetupSelectedPosition(state,2)).toBe(0xff);
  });

  it('uses the 7x4 and 8x2 native hit-test rectangles',()=>{
    const state=nativeCreatePartySetupState();
    nativeInitializePartySetup(
      state,Array.from({length:30},(_,index)=>index),8,30
    );
    expect(nativePartySetupCandidateAt(state,8,8)).toBe(0);
    expect(nativePartySetupCandidateAt(state,8+6*0x38,8+3*0x48)).toBe(27);
    expect(nativePartySetupCandidateAt(state,8+7*0x38,8)).toBe(0xff);
    expect(nativePartySetupCandidateAt(state,7,8)).toBe(0xff);
    expect(nativePartySetupSelectedAt(state,0,0)).toBe(0);
    expect(nativePartySetupSelectedAt(state,7*0x32,0)).toBe(7);
    expect(nativePartySetupSelectedAt(state,0,0x80)).toBe(0xff);
  });

  it('toggles, deduplicates and compacts selected slots in native order',()=>{
    const calls:string[]=[];
    const host=mutationHost(calls);
    const state=nativeCreatePartySetupState();
    nativeInitializePartySetup(state,[0,1,2,3,4,5],1,4);
    expect(nativeTogglePartySetupCandidate(state,2,host)).toBe(true);
    expect(nativePartySetupSelectedPosition(state,2)).toBe(1);
    expect(nativeTogglePartySetupCandidate(state,3,host)).toBe(true);
    expect(nativePartySetupSelectedPosition(state,3)).toBe(2);
    expect(nativeTogglePartySetupCandidate(state,2,host)).toBe(true);
    expect(nativePartySetupSelectedPosition(state,3)).toBe(1);
    expect(nativePartySetupSelectedCandidate(state,1)).toBe(3);
    expect(nativePartySetupSelectedCandidate(state,2)).toBe(0xff);
    expect(nativePartySetupCandidateState(state,2)).toBe(0);
    expect(calls).toEqual([
      'sound:15:1','slot:1','derived',
      'sound:15:1','slot:2','derived',
      'sound:1:1','slot:1','slot:2','derived'
    ]);
  });

  it('enforces the native limit with integer two-thirds confirmation',()=>{
    const host=mutationHost([]);
    const state=nativeCreatePartySetupState();
    nativeInitializePartySetup(state,[0,1,2],0,2);
    expect(nativeTogglePartySetupCandidate(state,0,host)).toBe(true);
    expect(nativeTogglePartySetupCandidate(state,1,host)).toBe(true);
    expect(nativeTogglePartySetupCandidate(state,2,host)).toBe(false);
    expect(nativePartySetupSelectedCandidate(state,0)).toBe(0);
    expect(nativePartySetupSelectedCandidate(state,1)).toBe(1);

    nativeResetPartySetupSelection(state);
    nativeSetPartySetupCandidateState(state,0,1);
    new DataView(state.bytes.buffer).setUint32(0x108,1,true);
    new DataView(state.bytes.buffer).setUint32(0x10c,2,true);
    expect(nativePartySetupConfirmationEnabled(state)).toBe(true);
    new DataView(state.bytes.buffer).setUint32(0x10c,4,true);
    expect(nativePartySetupConfirmationEnabled(state)).toBe(false);
  });

  it('updates the native confirmation control from clicked and dialog state',()=>{
    const state=nativeCreatePartySetupState();
    nativeInitializePartySetup(state,[0,1,2],1,2);
    const enabled:boolean[]=[];
    nativeUpdatePartySetupClickedCandidate(state,2,{
      enableControl:(id,value)=>{
        expect(id).toBe(1);
        enabled.push(value);
      }
    });
    expect(state.bytes[NATIVE_PARTY_SETUP_OFFSETS.clicked]).toBe(2);
    expect(enabled).toEqual([true]);

    nativeUpdatePartySetupClickedCandidate(state,0xff,{
      enableControl:(_id,value)=>enabled.push(value)
    });
    expect(state.bytes[NATIVE_PARTY_SETUP_OFFSETS.clicked]).toBe(0xff);
    expect(enabled).toEqual([true,false]);

    new DataView(state.bytes.buffer).setUint32(0x108,1,true);
    nativeApplyPartySetupDialogWindow(state,0x1234,{
      enableControl:(id,value)=>{
        expect(id).toBe(1);
        enabled.push(value);
      }
    });
    expect(new DataView(state.bytes.buffer).getUint32(
      NATIVE_PARTY_SETUP_OFFSETS.dialogWindow,true
    )).toBe(0x1234);
    expect(enabled).toEqual([true,false,true]);
  });

  it('dispatches the native party-setup dialog messages in branch order',()=>{
    const state=nativeCreatePartySetupState();
    nativeInitializePartySetup(state,[0,1,2],1,3);
    const calls:string[]=[];
    const host:NativePartySetupDialogProcHost={
      enableControl:(id,enabled)=>calls.push(`enable:${id}:${enabled}`),
      initializeLayout:window=>calls.push(`layout:${window}`),
      prepareCandidateSurfaces:()=>calls.push('prepare'),
      renderCandidates:()=>calls.push('candidates'),
      renderSelectedSlots:()=>calls.push('selected'),
      renderTabs:()=>calls.push('tabs'),
      refreshDetails:()=>calls.push('details'),
      referenceWindow:()=>0x5678,
      centerWindow:(window,reference)=>
        calls.push(`center:${window}:${reference}`),
      drawPanel:window=>calls.push(`panel:${window}`),
      drawFrameExtra:window=>calls.push(`frame-extra:${window}`),
      drawBackground:window=>calls.push(`background:${window}`),
      drawFrame:window=>calls.push(`frame:${window}`),
      drawOwnerItem:(_state,window)=>calls.push(`owner:${window}`),
      refreshTemporarySurface:window=>calls.push(`temporary:${window}`),
      refreshWindow:window=>calls.push(`refresh:${window}`),
      cleanupSurfaces:()=>calls.push('cleanup'),
      finishConfirm:()=>calls.push('confirm'),
      finishCancel:()=>calls.push('cancel'),
      endDialog:(window,result)=>calls.push(`end:${window}:${result}`)
    };
    nativePartySetupDialogProc(state,0x1234,0x110,0,0,host);
    expect(calls).toEqual([
      'layout:4660','prepare','candidates','selected','tabs','details',
      'center:4660:22136'
    ]);
    expect(new DataView(state.bytes.buffer).getUint32(
      NATIVE_PARTY_SETUP_OFFSETS.dialogWindow,true
    )).toBe(0x1234);

    calls.length=0;
    nativePartySetupDialogProc(state,0x1234,0x136,0,0x88,host);
    nativePartySetupDialogProc(state,0x1234,0x138,0,0x99,host);
    expect(calls).toEqual(['background:136','frame:153','owner:153']);

    calls.length=0;
    nativePartySetupDialogProc(state,0x1234,0x111,1,0,host);
    expect(calls).toEqual(['confirm','end:4660:0']);

    calls.length=0;
    nativePartySetupDialogProc(state,0x1234,0x111,2,0,host);
    expect(calls).toEqual([
      'enable:1:false','cancel','cleanup','end:4660:0'
    ]);
    expect(state.bytes[NATIVE_PARTY_SETUP_OFFSETS.clicked])
      .toBe(NATIVE_PARTY_SETUP_NONE);
    expect(new DataView(state.bytes.buffer).getUint32(0x108,true)).toBe(0);
  });

  it('maps all eight native status-bar controls to record offsets and modes',()=>{
    const state=nativeCreatePartySetupState();
    const expected:Array<[number,number,number,number]>=[
      [0x560,0x114,1,0x004b5f5c],
      [0x564,0x134,3,0x004b5f60],
      [0x565,0x154,5,0x004b5f64],
      [0x566,0x174,6,0x004b5f68],
      [0x567,0x194,6,0x004b5f6c],
      [0x568,0x1b4,6,0x004b5f70],
      [0x569,0x1d4,6,0x004b5f74],
      [0x56a,0x1f4,6,0x004b5f78]
    ];
    for(const [controlId,stateOffset,mode,labelAddress] of expected){
      const calls:number[]=[];
      const host:NativePartySetupBarDrawHost={
        clientRect:()=>({left:1,top:2,right:3,bottom:4}),
        controlId:()=>controlId,
        drawBar:(_state,offset,_drawContext,rect,label,actualMode)=>{
          expect(rect).toEqual({left:1,top:2,right:3,bottom:4});
          calls.push(offset,label,actualMode);
        }
      };
      nativeDrawPartySetupBar(state,'dc',7,host);
      expect(calls).toEqual([stateOffset,labelAddress,mode]);
    }
    let calls=0;
    nativeDrawPartySetupBar(state,'dc',7,{
      clientRect:()=>({left:0,top:0,right:0,bottom:0}),
      controlId:()=>0x55f,
      drawBar:()=>{calls++;}
    });
    expect(calls).toBe(0);
  });

  it('runs candidate and selected refresh loops with the native count text',()=>{
    const state=nativeCreatePartySetupState();
    nativeInitializePartySetup(state,[0,1,2,3,4,5],2,6);
    const calls:string[]=[];
    const host:NativePartySetupRefreshHost={
      beginDrawing:()=>calls.push('begin'),
      endDrawing:()=>calls.push('end'),
      selectSurface:index=>calls.push(`surface:${index}`),
      redrawCandidate:index=>calls.push(`candidate:${index}`),
      redrawSelectedSlot:index=>calls.push(`selected:${index}`),
      setControlText:(id,text)=>calls.push(
        `text:${id}:${new TextDecoder('gbk').decode(text)}`
      )
    };
    nativeRefreshPartySetupCandidates(state,host);
    expect(calls).toEqual([
      'begin','candidate:0','candidate:1','candidate:2','candidate:3',
      'candidate:4','candidate:5','surface:7','end','surface:0',
      'text:1388:出阵武将  -  2/ 6'
    ]);
    calls.length=0;
    nativeRefreshPartySetupSelected(state,host);
    expect(calls).toEqual([
      'begin','selected:0','selected:1','end',
      'text:1388:出阵武将  -  2/ 6'
    ]);
    calls.length=0;
    nativeUpdatePartySetupCount(state,host);
    expect(calls).toEqual(['text:1388:出阵武将  -  2/ 6']);
  });

  it('redraws one selected slot with native coordinates and pattern order',()=>{
    const state=nativeCreatePartySetupState();
    nativeInitializePartySetup(state,[0,1,2,3,4,5,6,7,8],1,8);
    expect(Array.from({length:10},(_,slot)=>[
      nativePartySetupSelectedCellX(slot),
      nativePartySetupSelectedCellY(slot)
    ])).toEqual([
      [1,1],[51,1],[101,1],[151,1],[201,1],[251,1],[301,1],[351,1],
      [1,65],[51,65]
    ]);
    const calls:string[]=[];
    const host:NativePartySetupSelectedRedrawHost={
      selectSurface:index=>calls.push(`surface:${index}`),
      beginDrawing:()=>calls.push('begin'),
      selectPattern:index=>calls.push(`pattern:${index}`),
      drawCandidateCache:(slot,x,y)=>
        calls.push(`candidate:${slot}:${x}:${y}`),
      drawSelectedEmblem:(candidate,x,y)=>
        calls.push(`emblem:${candidate}:${x}:${y}`),
      endDrawing:()=>calls.push('end')
    };
    nativeRedrawPartySetupSelectedSlot(state,0,host);
    expect(calls).toEqual([
      'surface:8','begin','pattern:0','candidate:0:1:1',
      'pattern:4','emblem:0:1:1','pattern:0','end'
    ]);
  });

  it('lays out resource 236 and loads U_SELECT entries 3,4,0,1,2',()=>{
    const source=readFileSync(
      'public/assets/native-extracted/runtime-game/U_select.e5'
    );
    const calls:string[]=[];const resources:number[]=[];
    const host:NativePartySetupLayoutHost={
      resourceBuffer:new Uint8Array(128000),
      loadContainer:name=>name==='U_SELECT.E5'?source:undefined,
      closeHandle:()=>{calls.push('close-handle');return true;},
      hideNameWindow:()=>calls.push('hide-name'),
      dialogClientRect:()=>({left:0,top:0,right:599,bottom:455}),
      childClientRect:(control:number)=>control===0x56c
        ?{left:41,top:0,right:169,bottom:14}
        :control===0x43f
          ?{left:6,top:0,right:405,bottom:306}
          :{left:416,top:18,right:476,bottom:104},
      moveWindow:(control,x,y,width,height)=>
        calls.push(`move:${control}:${x}:${y}:${width}:${height}`),
      selectSurface:index=>calls.push(`surface:${index}`),
      setDrawingParameters:(value,first,second)=>
        calls.push(`params:${value}:${first}:${second}`),
      blitCurrentSurface:(x,y,width,height)=>
        calls.push(`blit:${x}:${y}:${width}:${height}`),
      setParent:(kind,parent)=>{calls.push(`parent:${kind}:${parent}`);return true;},
      showWindow:kind=>calls.push(`show:${kind}`),
      setWindowPos:(control,x,y,width,height,flags)=>
        calls.push(`pos:${control}:${x}:${y}:${width}:${height}:${flags}`),
      reportParentFailure:kind=>calls.push(`parent-failure:${kind}`)
    };
    const state=nativeCreatePartySetupState();
    nativeInitializePartySetup(state,[0,1,2,3,4],2,5);
    const originalSet=host.resourceBuffer.set.bind(host.resourceBuffer);
    host.resourceBuffer.set=(array:ArrayLike<number>,offset?:number)=>{
      resources.push(array.length);
      return originalSet(array,offset);
    };
    nativeLayoutPartySetup(state,host);
    expect(NATIVE_PARTY_SETUP_LAYOUT).toMatchObject({
      portraitWidth:400,portraitHeight:296,selectedWidth:400,
      selectedHeight:128,nameWidth:58,nameHeight:84
    });
    expect(resources).toEqual([
      118400,51200,
      ...Array.from({length:5},()=>2500)
    ]);
    expect(calls.slice(0,12)).toEqual([
      'hide-name',
      'move:1087:4:6:402:298',
      'surface:7','params:0:31:0',
      'blit:0:0:400:296',
      'parent:portrait:1087',
      'move:0:0:0:400:296',
      'move:1388:4:304:169:14',
      'move:1089:4:318:402:130',
      'surface:8','params:0:31:0',
      'blit:0:0:400:128'
    ]);
    expect(calls).toContain('blit:0:13:50:50');
    expect(calls).toContain('blit:200:13:50:50');
    expect(calls).toContain('close-handle');
    expect(calls.slice(-8)).toEqual([
      'move:0:0:0:400:128','surface:0','show:portrait','show:selected',
      'parent:name:1076','pos:1076:416:18:60:86:12',
      'move:0:0:0:58:84','show:name'
    ]);
    expect(calls).not.toContain('parent-failure:portrait');
  });

  it('clears only clickable non-required candidates',()=>{
    const state=nativeCreatePartySetupState();
    nativeInitializePartySetup(state,[7,8,9],1,3);
    state.bytes[NATIVE_PARTY_SETUP_OFFSETS.hovered]=0;
    nativeClearPartySetupClickedCandidate(state);
    expect(nativePartySetupClickedCandidate(state)).toBe(NATIVE_PARTY_SETUP_NONE);
    state.bytes[NATIVE_PARTY_SETUP_OFFSETS.hovered]=2;
    nativeClearPartySetupClickedCandidate(state);
    expect(nativePartySetupClickedCandidate(state)).toBe(2);
  });

  it('reads committed identities through the original pointer-array access',()=>{
    const state=nativeCreatePartySetupState();
    nativeInitializePartySetup(state,[500,0xffffffff],1,2);
    expect(nativePartySetupCandidateIdentity(state,0)).toBe(500);
    expect(nativePartySetupCandidateIdentity(state,1)).toBe(0xffffffff);
    expect(()=>nativePartySetupCandidateIdentity(state,2)).toThrow(RangeError);
  });

  it('collects the 31-dword 0x45E6B3 result and writes the 0x41856A tail',()=>{
    const result=nativeRunPartySetupDialog(
      [10,20,30],1,3,{
        runDialog:state=>{
          nativeTogglePartySetupCandidate(
            state,1,mutationHost([])
          );
        }
      }
    );
    expect(result.identities).toHaveLength(31);
    expect(result.identities.slice(0,4)).toEqual([10,20,0,0]);
    const writes:Array<[number,number]>=[];
    nativeWritePartyIdentityTable(result.identities.slice(0,2),(offset,value)=>{
      writes.push([offset,value]);
    });
    expect(writes).toEqual([[0,10],[4,20],[8,0xffff]]);
  });
});
