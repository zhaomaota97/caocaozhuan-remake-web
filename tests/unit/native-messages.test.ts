import {describe,expect,it} from 'vitest';
import {
  NATIVE_ACTION_BLOCKED_BY_UNIT_FORMAT,NATIVE_ALREADY_ACTED_FORMAT,
  NATIVE_ALLY_UNIT_FORMAT,NATIVE_CONFUSED_FORMAT,NATIVE_SEALED_FORMAT,
  NATIVE_ENEMY_UNIT_FORMAT,NATIVE_END_ALL_COMMANDS_FORMAT,
  NATIVE_ERROR_MESSAGE_FLAGS,NATIVE_ERROR_MESSAGE_TITLE,
  NATIVE_CANNOT_ATTACK_ALLY_FORMAT,NATIVE_NO_ALLY_IN_RANGE_FORMAT,
  NATIVE_NO_ENEMY_IN_RANGE_FORMAT,NATIVE_NOT_MOVEMENT_RANGE_FORMAT,
  NATIVE_OUTSIDE_RANGE_FORMAT,NATIVE_STRATEGY_ENEMY_UNIT_FORMAT,
  NATIVE_ARMOR_LEVEL_UP_FORMAT,NATIVE_WEAPON_LEVEL_UP_FORMAT,
  NATIVE_CLASS_PROMOTION_FORMAT,NATIVE_LEARNED_STRATEGY_FORMAT,
  NATIVE_ALL_ITEMS_OBTAINED_FORMAT,NATIVE_BATTLE_TIMEOUT_RETREAT_FORMAT,
  NATIVE_FILE_OPEN_ERROR_FORMAT,NATIVE_GOLD_10000_FORMAT,
  NATIVE_GOLD_2000_FORMAT,NATIVE_GOLD_30000_FORMAT,NATIVE_GOLD_4000_FORMAT,
  NATIVE_ITEM_OBTAINED_FORMAT,NATIVE_NO_ACTIONABLE_UNIT_FORMAT,
  NATIVE_PLAY_AGAIN_FORMAT,NATIVE_SAVE_PROGRESS_FORMAT,
  NATIVE_STRATEGY_NAME_FORMAT,nativeMessageTail,
  nativeShowErrorMessage,nativeShowResourceConfirm,
  nativeShowResourceNotice,nativeShowFormattedNativeMessage,
  nativeShowFixedResourceConfirm,nativeShowFixedResourceNotice
} from '../../src/native/functions/nativeMessages';
import {createNativeTextState} from '../../src/native/functions/textState';

describe('native message and confirmation wrappers',()=>{
  it('pins the PE 0x48E120 terminal confirmation format bytes',()=>{
    expect([...NATIVE_END_ALL_COMMANDS_FORMAT]).toEqual([
      0xbd,0xe1,0xca,0xf8,0xcb,0xf9,0xd3,0xd0,0xb2,0xbf,0xb6,0xd3,
      0xb5,0xc4,0xc3,0xfc,0xc1,0xee,0xc2,0xf0,0xa3,0xbf,0
    ]);
    expect(new TextDecoder('gbk').decode(
      NATIVE_END_ALL_COMMANDS_FORMAT.subarray(0,-1)
    )).toBe('结束所有部队的命令吗？');
  });

  it('decodes PE action-state and strategy-target formats',()=>{
    const rows=[
      [NATIVE_ACTION_BLOCKED_BY_UNIT_FORMAT,'因为有其他部队，所以不能移动。'],
      [NATIVE_NOT_MOVEMENT_RANGE_FORMAT,'不是移动范围。'],
      [NATIVE_ENEMY_UNIT_FORMAT,'这是敌军部队。'],
      [NATIVE_ALLY_UNIT_FORMAT,'这是友军部队。'],
      [NATIVE_CONFUSED_FORMAT,'正处于混乱状态。'],
      [NATIVE_ALREADY_ACTED_FORMAT,'已经行动完毕。'],
      [NATIVE_SEALED_FORMAT,'正处于禁咒状态。'],
      [NATIVE_NO_ALLY_IN_RANGE_FORMAT,'范围内没有我军部队。'],
      [NATIVE_NO_ENEMY_IN_RANGE_FORMAT,'范围内没有敌军部队。'],
      [NATIVE_STRATEGY_ENEMY_UNIT_FORMAT,'这是敌军部队。'],
      [NATIVE_CANNOT_ATTACK_ALLY_FORMAT,'不能攻击我军部队。'],
      [NATIVE_OUTSIDE_RANGE_FORMAT,'不在范围之内。'],
      [NATIVE_WEAPON_LEVEL_UP_FORMAT,'武器等级上升！'],
      [NATIVE_ARMOR_LEVEL_UP_FORMAT,'护具等级上升！'],
      [NATIVE_CLASS_PROMOTION_FORMAT,'%s的兵种提升为%s！'],
      [NATIVE_LEARNED_STRATEGY_FORMAT,'学会了「%s」策略！']
    ] as const;
    for(const [bytes,text] of rows){
      expect(new TextDecoder('gbk').decode(bytes.subarray(0,-1))).toBe(text);
    }
  });

  it('decodes the remaining disassembled 0x42F699 formats',()=>{
    const rows=[
      [NATIVE_NO_ACTIONABLE_UNIT_FORMAT,'\u6ca1\u6709\u53ef\u4ee5\u884c\u52a8\u7684\u90e8\u961f\u3002'],
      [NATIVE_SAVE_PROGRESS_FORMAT,'\u4fdd\u5b58\u8fdb\u5ea6\u5417\uff1f'],
      [NATIVE_BATTLE_TIMEOUT_RETREAT_FORMAT,'\u56e0\u4e3a\u6218\u6597\u65f6\u95f4\u8fc7\u957f\uff0c\u64a4\u9000\u3002'],
      [NATIVE_PLAY_AGAIN_FORMAT,'\u518d\u73a9\u4e00\u6b21\u5417\uff1f'],
      [NATIVE_STRATEGY_NAME_FORMAT,'%s'],
      [NATIVE_ITEM_OBTAINED_FORMAT,'\u5f97\u5230\u4e86%s\uff01'],
      [NATIVE_ALL_ITEMS_OBTAINED_FORMAT,'\u5f97\u5230\u4e86\u6240\u6709\u5b9d\u7269\uff01'],
      [NATIVE_GOLD_30000_FORMAT,'\u5f97\u5230\u4e86\u9ec4\u91d130000\uff01'],
      [NATIVE_GOLD_2000_FORMAT,'\u5f97\u5230\u4e86\u9ec4\u91d12000\uff01'],
      [NATIVE_GOLD_4000_FORMAT,'\u5f97\u5230\u4e86\u9ec4\u91d14000\uff01'],
      [NATIVE_GOLD_10000_FORMAT,'\u5f97\u5230\u4e86\u9ec4\u91d110000\uff01'],
      [NATIVE_FILE_OPEN_ERROR_FORMAT,'File%sOpenErr']
    ] as const;
    for(const [bytes,text] of rows){
      expect(new TextDecoder('gbk').decode(bytes.subarray(0,-1))).toBe(text);
    }
    const args=[Uint8Array.of(1,2,3)];
    const tail=nativeMessageTail(NATIVE_STRATEGY_NAME_FORMAT,args);
    expect(tail.format).toBe(NATIVE_STRATEGY_NAME_FORMAT);
    expect(tail.args).toBe(args);
  });

  it('formats 0x474BD7 text with the native title and flags',()=>{
    const calls:string[]=[];
    expect(nativeShowErrorMessage(
      new TextEncoder().encode('Unable to load %s (%d)'),
      [new TextEncoder().encode('SV08D.E5S'),8],
      {
        mainWindow:()=>'main',
        showMessageBox:(window,text,title,flags)=>{
          calls.push(`${String(window)}:${text}:${title}:${flags}`);
          return 1;
        }
      }
    )).toBe(1);
    expect(calls).toEqual([
      `main:Unable to load SV08D. (8):${NATIVE_ERROR_MESSAGE_TITLE}:${NATIVE_ERROR_MESSAGE_FLAGS}`
    ]);
  });

  it('preserves resource 0x154/0x153 confirmation calls',()=>{
    const calls:string[]=[];
    const host={
      prepare:()=>{calls.push('prepare');return 'state';},
      showConfirm:(
        state:unknown,parent:unknown,param2:unknown,
        text:unknown,resource:number,param4:unknown
      )=>{
        calls.push(
          `${String(state)}:${String(parent)}:${String(param2)}:${String(text)}:${resource}:${String(param4)}`
        );
        return resource===0x154?6:2;
      }
    };
    expect(nativeShowResourceConfirm(
      'parent','param2',undefined,'param4',host
    )).toBe(true);
    nativeShowResourceNotice(
      'parent','param2','text','param4',host
    );
    expect(calls).toEqual([
      'prepare',
      'state:parent:param2:4778056:340:param4',
      'prepare',
      'state:parent:param2:text:339:param4'
    ]);
  });

  it('preserves the 0x474AF0/474B59 fixed confirmation parent',()=>{
    const calls:string[]=[];
    const host={
      confirmParent:()=>{calls.push('parent');return 'fixed';},
      prepare:()=>{calls.push('prepare');return 'state';},
      showConfirm:(
        state:unknown,parent:unknown,param2:unknown,
        text:unknown,resource:number,param4:unknown
      )=>{
        calls.push(
          `${String(state)}:${String(parent)}:${String(param2)}:${String(text)}:${resource}:${String(param4)}`
        );
        return resource===0x154?6:2;
      }
    };
    expect(nativeShowFixedResourceConfirm('p1','p2','p3',host)).toBe(true);
    nativeShowFixedResourceNotice('p1','p2','p3',host);
    expect(calls).toEqual([
      'parent','prepare',
      'state:fixed:p1:p2:340:p3',
      'parent','prepare',
      'state:fixed:p1:p2:339:p3'
    ]);
  });

  it('preserves 0x42F699 formatting, message pump and confirmation order',()=>{
    const calls:string[]=[];
    const host={
      drainMessages:()=>calls.push('drain'),
      flushMessages:()=>calls.push('flush'),
      showNotice:(text:Uint8Array,param2:number,param3:number)=>{
        calls.push(`notice:${text[0]}:${param2}:${param3}`);
      },
      showConfirm:(text:Uint8Array,param2:number,param3:number)=>{
        calls.push(`confirm:${text[0]}:${param2}:${param3}`);
        return false;
      },
      showCentered:(text:Uint8Array)=>{
        calls.push(`centered:${text[0]}`);
      },
      sendLeftButtonUp:()=>calls.push('left-up')
    };
    const state=createNativeTextState(0x400);
    expect(nativeShowFormattedNativeMessage(
      1,state,new TextEncoder().encode('%u'),[7],host
    )).toBe(0);
    expect(calls).toEqual([
      'drain','flush','confirm:55:0:1','left-up'
    ]);
  });
});
