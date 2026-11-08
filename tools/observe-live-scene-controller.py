"""Observe scene-controller and render-entry hits in a live Ekd5 process."""

from __future__ import annotations

import argparse
import ctypes
from ctypes import wintypes
import json
from pathlib import Path
import threading
import time

import frida


ROOT = Path(__file__).resolve().parents[1]
ADDRESSES = {
    '410077': 0x10077,
    "40b913": 0x0B913,
    "4298b6": 0x298B6,
    "429908": 0x29908,
    "4299bd": 0x299BD,
    "429d71": 0x29D71,
    "42896a": 0x2896A,
    "42ae90": 0x2AE90,
    "41a0a4": 0x1A0A4,
    "42c56b": 0x2C56B,
    "4181dd": 0x181DD,
    "4182a4": 0x182A4,
    "429733": 0x29733,
    "427ff2": 0x27FF2,
    "427a94": 0x27A94,
    "428160": 0x28160,
    "4281b3": 0x281B3,
    "427f8e": 0x27F8E,
}


SCRIPT = r"""
const base = Process.mainModule.base;
const counts = {};
const samples = [];
const sceneCalls = [];
const hoverEvents = [];
const hoverProbeEvents = [];
const storyRowEvents = [];
const hooks = __HOOKS__;
const firstBacktraces = {};
const MAX_TRACE_EVENTS = 512;
const MAX_HOVER_EVENTS = 256;
const MAX_SCENE_CALLS = 512;
function pushCapped(array, value, limit) {
 if (array.length < limit) array.push(value);
}
let pendingIdentity = null;
let pendingSelectedIdentity = null;
let pendingSelectedIndex = null;
 let pendingSelectedAtStoryOffset = null;
 let pendingStoryRowIdentity = null;
 let pendingStoryRowAtOffset = null;
 let pendingSelectedIndexSequence = [];
 let clickCursorScreen = null;
 let clickCursorHwnd = null;
 let clickOverrideUntil = 0;
 let clickGateUntil = 0;
 let clickGateHits = 0;
 let clickExpectedIndex = -1;
 let clickActionArmed = false;
 let clickActionForced = false;
 let lastActionValue = null;
 let selectedDialogObject = null;
 function clickOverrideActive() {
  return clickCursorHwnd !== null && Date.now() <= clickOverrideUntil;
 }
for (const [name, rva] of Object.entries(hooks)) {
 counts[name] = 0;
 try {
  Interceptor.attach(base.add(rva), {
   onEnter(args) {
    if(name === '410077') {
     try {
      const interpreter=this.context.ecx;
      const rowIndex=args[0].toUInt32();
      const source=args[1];
      const table=interpreter.add(0x1c).readPointer();
      const row=table.add(4).readPointer();
      this.rowWrite={interpreter:interpreter.toString(),rowIndex,
       sourceValue:source.readU32()>>>0,rowPointer:row.toString(),
       rowBefore:row.readU32()>>>0,commonBefore:base.add(0xb0770).readU16(),
       caller:this.returnAddress.sub(base).toString()};
     } catch(error) {this.rowWrite={error:String(error)};}
    }
    if(name === '4181dd') {
     try {
      const interpreter=this.context.ecx;
      const table=interpreter.add(0x1c).readPointer();
      const row1=table.add(4).readPointer();
      this.storyRowWrite={
       identity:args[0].toUInt32()&0xfff,
       interpreter:interpreter.toString(),
       row1Pointer:row1.toString(),
       row1Before:row1.readU32()>>>0,
       commonBefore:base.add(0xb0770).readU16(),
       caller:this.returnAddress.sub(base).toString()
      };
     } catch(error) {
      this.storyRowWrite={error:String(error)};
     }
    }
    if(name === "42896a") this.hoverIdentity=args[0].toInt32()&0xffff;
    if (name === "4299bd" && pendingSelectedIdentity !== null) {
     const identity = pendingSelectedIdentity;
     pendingSelectedIdentity = null;
     let selected = 0xffff;
     for (let index = 0; index < 0x81; index++) {
      const record = base.add(0x9cf68).add(index * 0x40);
      if ((record.add(0x28).readU16() & 0x8000) !== 0
          && record.add(0x3a).readU16() === (identity & 0xffff)) {
       selected = index;
       break;
      }
     }
     if (selected !== 0xffff) {
      base.add(0x98078).writeU16(selected);
      base.add(0x9cee4).writeU16(0);
      base.add(0x9cee0).writeU32(0);
      base.add(0xaf4bc).writeU32(0);
      base.add(0xabf98).writeU32(0);
     }
     send({kind:"scene-controller-selected",identity:identity & 0xfff,
      selected});
    }
    if (name === "4299bd" && pendingSelectedIndex === null
        && pendingSelectedIndexSequence.length > 0) {
      pendingSelectedIndex = pendingSelectedIndexSequence.shift();
      pendingSelectedAtStoryOffset = null;
    }
    if (name === "4299bd" && pendingSelectedIndex !== null) {
      const holder=base.add(0x92f90);
      const buffer=holder.add(0x20).readPointer();
      const cursor=holder.add(0xc).readPointer();
      const storyOffset=cursor.sub(buffer).toInt32();
      if (pendingSelectedAtStoryOffset === null
          || storyOffset >= pendingSelectedAtStoryOffset) {
       const selected = pendingSelectedIndex;
       pendingSelectedIndex = null;
       pendingSelectedAtStoryOffset = null;
       base.add(0x98078).writeU16(selected & 0xffff);
       base.add(0x9cee4).writeU16(0);
       base.add(0x9cee0).writeU32(0);
       base.add(0xaf4bc).writeU32(0);
       base.add(0xabf98).writeU32(0);
       send({kind:"scene-controller-selected-index",selected,storyOffset});
      }
    }
    if (name === "429733" && pendingIdentity !== null) {
     const identity = pendingIdentity;
     pendingIdentity = null;
     args[0] = ptr(1);
     args[1] = ptr(identity & 0xfff);
     send({kind:"scene-controller-force",name,identity:identity & 0xfff});
    }
    if (name === "429733") {
     const sceneCall = {
      selector:args[0].toUInt32() & 0xffff,
      identity:args[1].toUInt32() & 0xffff,
      returnAddress:this.returnAddress.sub(base).toString(),
      monotonicMs:Date.now()
     };
     pushCapped(sceneCalls, sceneCall, MAX_SCENE_CALLS);
     this.sceneCallForLeave=sceneCall;
     try {
      const table=base.add(0x92f90).add(0x1c).readPointer();
      const row1=table.add(4).readPointer();
      this.row1Before=row1.readU32()>>>0;
      this.row1Pointer=row1.toString();
     } catch(error) {
      this.row1Error=String(error);
     }
     send({kind:"scene-controller-call",sceneCall});
    }
    counts[name]++;
    if (firstBacktraces[name] === undefined) {
     firstBacktraces[name] = Thread.backtrace(
      this.context, Backtracer.ACCURATE
     ).slice(0, 10).map(address => address.sub(base).toString());
    }
    if (samples.length < 128) {
     let backtrace;
     if (counts[name] <= 4) {
      backtrace = Thread.backtrace(
       this.context, Backtracer.ACCURATE
      ).slice(0, 8).map(address => address.sub(base).toString());
     }
     const sample = {
      name, sequence:counts[name], monotonicMs:Date.now(),
      runtimeMode:base.add(0xac63c).readU8(),
      mode:base.add(0xabf9c).readU16(),
      suppression:base.add(0x9efa8).readU16(),
      selectedIndex:base.add(0x98078).readU16(),
      previousIndex:base.add(0x9cee4).readU16(),
      errorState:base.add(0x9cee0).readS32(),
      commonWord:base.add(0xb0770).readU16(),
      commonActionWord:base.add(0xb0770).add(2).readU16(),
      backtrace
     };
     samples.push(sample);
     send({kind:"scene-controller-hit",sample});
    }
   },
   onLeave(ret) {
    if(name === '410077' && this.rowWrite) {
     const event={kind:'story-row-writer',...this.rowWrite,
      rowAfter:(()=>{try{return base.add(0x92f90).add(0x1c)
       .readPointer().add(4).readPointer().readU32()>>>0;}
       catch(_){return null;}})(),
      commonAfter:base.add(0xb0770).readU16(),
      monotonicMs:Date.now()};
     send({kind:'scene-controller-story-row-writer',event});
    }
    if(name === '429733' && this.sceneCallForLeave
        && this.sceneCallForLeave.selector === 1) {
     const event={kind:'scene-selector-commit',...this.sceneCallForLeave,
      row1Before:this.row1Before,row1Pointer:this.row1Pointer,
      row1After:(()=>{try{return base.add(0x92f90).add(0x1c)
       .readPointer().add(4).readPointer().readU32()>>>0;}
       catch(_){return null;}})(),
      commonAfter:base.add(0xb0770).readU16(),
      row1Error:this.row1Error,monotonicMs:Date.now()};
     send({kind:'scene-controller-selector-commit',event});
    }
    if(name === '4181dd' && this.storyRowWrite) {
     const event={kind:'story-row-write',...this.storyRowWrite,
      row1After:(()=>{try{return base.add(0x92f90).add(0x1c)
       .readPointer().add(4).readPointer().readU32()>>>0;}
       catch(_){return null;}})(),
      commonAfter:base.add(0xb0770).readU16(),
      monotonicMs:Date.now()};
     pushCapped(storyRowEvents,event,MAX_TRACE_EVENTS);
     send({kind:'scene-controller-story-row-write',event});
    }
    if(name === "429d71") {
     const record4=base.add(0x9cf68).add(4*0x40);
     const event={selectedIndex:base.add(0x98078).readU16(),
      errorState:base.add(0x9cee0).readS32(),
      previousIndex:base.add(0x9cee4).readU16(),
      hoverHead:base.add(0x98074).readU16(),
      inputX:base.add(0x97fb0).add(0x18).readS32(),
      inputY:base.add(0x97fb0).add(0x1c).readS32(),
      record4:{flags:record4.add(0x28).readU16(),
       identity:record4.add(0x3a).readU16(),
       screenX:record4.add(0x1e).readU16(),
        screenY:record4.add(0x20).readU16()},
       expectedIndex:clickExpectedIndex,
      monotonicMs:Date.now()};
     pushCapped(hoverEvents,event,MAX_HOVER_EVENTS);
     if(clickOverrideActive() && clickExpectedIndex >= 0
         && event.selectedIndex === clickExpectedIndex
         && !clickActionForced) {
      clickActionArmed = true;
      const armed={kind:'click-action-armed',
       selectedIndex:event.selectedIndex,monotonicMs:Date.now()};
      pushCapped(hoverProbeEvents,armed,MAX_TRACE_EVENTS);
      send({kind:'scene-controller-hover-probe',event:armed});
     }
     send({kind:"scene-controller-hover",event});
    }
    if(name === "42896a") {
     const event={identity:this.hoverIdentity,renderIndex:ret.toUInt32()&0xffff,
      monotonicMs:Date.now()};
     hoverProbeEvents.push({kind:"render-index",...event});
     send({kind:"scene-controller-hover-probe",event:{kind:"render-index",...event}});
    }
    if(name === "41a0a4") {
     const forced=clickOverrideActive() && Date.now() <= clickGateUntil
      && clickGateHits < 16;
     if(forced) {
      ret.replace(ptr(0));
      clickGateHits++;
     }
     if(!forced) return;
     const event={inactive:ret.toUInt32()&0xff,forced,
      monotonicMs:Date.now()};
     hoverProbeEvents.push({kind:"gate",...event});
     send({kind:"scene-controller-hover-probe",event:{kind:"gate",...event}});
    }
    if(name === "42c56b") {
     const forced=clickOverrideActive() && clickActionArmed && !clickActionForced;
     if(!forced) return;
     ret.replace(ptr(1));
     clickActionArmed=false;
     clickActionForced=true;
     const event={kind:"input-action",action:ret.toUInt32()&0xffffffff,
      monotonicMs:Date.now()};
     hoverProbeEvents.push(event);
     send({kind:"scene-controller-hover-probe",event});
    }
   }
  });
 } catch (error) {
  samples.push({name, installError:String(error)});
 }
}
try {
 Interceptor.attach(base.add(0x2ae90), {
  onEnter(args) {
   const record=this.context.ecx;
   const event={identity:record.add(0x3a).readU16(),
    flags:record.add(0x28).readU16(),
    screenX:record.add(0x1e).readU16(),
    screenY:record.add(0x20).readU16(),
    output1:args[0],output2:args[1],monotonicMs:Date.now()};
   hoverProbeEvents.push({kind:"candidate",...event});
   send({kind:"scene-controller-hover-probe",event:{kind:"candidate",...event}});
  }
 });
} catch(error) {send({kind:"scene-controller-hover-probe-error",error:String(error)});}
try {
 Interceptor.attach(base.add(0x35829), {
  onEnter(args) {
   const sourceSlot=args[0].toInt32()&0xff;
   const targetSlot=args[1].toInt32()&0xff;
   const source=base.add(0xb2c50).add(sourceSlot*0x24);
   this.facingTail={
    sourceSlot,targetSlot,
    sourceBeforeDirection:source.add(0x0f).readU8(),
    sourceBeforeFlags:source.add(0x0d).readU8()
   };
  },
  onLeave() {
   const sample=this.facingTail;
   if(!sample)return;
   const source=base.add(0xb2c50).add(sample.sourceSlot*0x24);
   send({kind:"actor-facing-tail",...sample,
    sourceAfterDirection:source.add(0x0f).readU8(),
    sourceAfterFlags:source.add(0x0d).readU8()});
  }
 });
} catch(error) {send({kind:"actor-facing-tail-hook-error",error:String(error)});}
Interceptor.attach(base.add(0x109ef), {
 onEnter() {
  if (pendingStoryRowIdentity === null) return;
  try {
   const holder=this.context.ecx;
   const buffer=holder.add(0x20).readPointer();
   const cursor=holder.add(0xc).readPointer();
   const storyOffset=cursor.sub(buffer).toInt32();
   if (storyOffset < pendingStoryRowAtOffset) return;
   const identity=pendingStoryRowIdentity;
   pendingStoryRowIdentity=null;
   pendingStoryRowAtOffset=null;
   const table=holder.add(0x1c).readPointer();
   const row1=table.add(4).readPointer();
   const row1Before=row1.readU32()>>>0;
   const value=Memory.alloc(4);
   value.writeU32(identity & 0xfff);
   base.add(0x9efa8).writeU16(0);
   base.add(0xabf9c).writeU32(0);
   const common=base.add(0xb0770);
   common.writeU16(common.readU16() | 0x20);
   const writeRow=new NativeFunction(
    base.add(0x10077),"void",["pointer","int","pointer","uint"],"thiscall"
   );
   writeRow(base.add(0x92f90),1,value,4);
   send({kind:"story-row-writer",identity:identity & 0xfff,storyOffset,
    row1Before,row1After:row1.readU32()>>>0});
  } catch (error) {
   send({kind:"story-row-writer-error",error:String(error)});
  }
 }
});
try {
 Interceptor.attach(base.add(0x64e1f), {
  onEnter() {
   selectedDialogObject=this.context.ecx;
   send({kind:'scene-controller-dialog-row-selection',object:selectedDialogObject.toString()});
  }
 });
} catch(error) {
 send({kind:'dialog-row-selection-hook-error',error:String(error)});
}
try {
 const introSkip=new NativeCallback(()=>1,'uint',
  ['pointer','pointer','uint','int','int','int','pointer','int'],'thiscall');
 Interceptor.replace(base.add(0x1f4bd),introSkip);
 Interceptor.flush();
 send({kind:'scene-controller-intro-skip-installed'});
} catch(error) {
 send({kind:'scene-controller-intro-skip-error',error:String(error)});
}
rpc.exports = {openLoadDialog() {
 const user32=Process.getModuleByName('user32.dll');
 const post=new NativeFunction(
  user32.getExportByName('PostMessageW'),'int',
  ['pointer','uint','uint','int'],'stdcall'
 );
 const hwnd=base.add(0xb6a68).readPointer();
 const queued=post(hwnd,0x111,1028,0);
 return {hwnd:hwnd.toString(),command:1028,queued:queued};
},primeLoadDialog(slot) {
 const dialog=base.add(0x2cfc20);
 const select=new NativeFunction(
  base.add(0x64e1f),'void',['pointer','int'],'thiscall'
 );
 select(dialog,slot & 0xff);
 return {object:dialog.toString(),slot:slot & 0xff,
  current:dialog.add(0x1c).readS32(),
  window:dialog.add(0xc).readPointer().toString()};
},completeLoad(slot) {
 if(selectedDialogObject === null) return {error:'dialog object not observed'};
 const complete=new NativeFunction(
  base.add(0x1ac86),'void',['pointer','uint'],'thiscall'
 );
 complete(selectedDialogObject,slot & 0xff);
 return {object:selectedDialogObject.toString(),slot:slot & 0xff,
  window:selectedDialogObject.add(0xc).readPointer().toString()};
},sceneState() {
 const objects = [];
 for (let index = 0; index < 0x81; index++) {
  const record = base.add(0x9cf68).add(index * 0x40);
  if ((record.add(0x28).readU16() & 0x8000) === 0) continue;
  objects.push({
   index,
   identity:record.add(0x3a).readU16(),
   screenX:record.add(0x1e).readU16(),
   screenY:record.add(0x20).readU16(),
   x:record.add(4).readU16(),
   y:record.add(6).readU16()
  });
 }
 return {
  mode:base.add(0xb3d08).readU8(),
  mainWindow:base.add(0xb6a68).readPointer().toUInt32(),
  storyOffset:(() => {try {
   const holder=base.add(0x92f90);
   return holder.add(0xc).readPointer()
    .sub(holder.add(0x20).readPointer()).toInt32();
  } catch(_) {return -1;}})(),
  hoverListActive:base.add(0x96f38).readU32()>>>0,
  hoverHead:base.add(0x98074).readU16(),
  inputX:base.add(0x97fb0).add(0x18).readS32(),
  inputY:base.add(0x97fb0).add(0x1c).readS32(),
  objects
 };
},selectStoryIdentity(identity) {
 const table = base.add(0x92f90).add(0x1c).readPointer();
 const row1 = table.add(4).readPointer();
 const value = Memory.alloc(4);
 value.writeU32(identity & 0xfff);
 const writeRow = new NativeFunction(
  base.add(0x10077), "void", ["pointer", "int", "pointer", "uint"],
  "thiscall"
 );
 const common = base.add(0xb0770);
 const commonBefore = common.readU16();
 const row1Before = row1.readU32() >>> 0;
 base.add(0x9efa8).writeU16(0);
 base.add(0xabf9c).writeU32(0);
 common.writeU16(commonBefore | 0x20);
 writeRow(base.add(0x92f90), 1, value, 4);
 return {
  identity:identity & 0xfff,
  row1Before,
  row1After:row1.readU32() >>> 0,
  commonBefore,commonAfter:common.readU16()
 };
},clickScene(x, y, expectedIndex) {
 const user32 = Process.getModuleByName("user32.dll");
 const post = new NativeFunction(
  user32.getExportByName("PostMessageW"), "int",
  ["pointer", "uint", "uint", "int"], "stdcall"
 );
 const send = new NativeFunction(
  user32.getExportByName("SendMessageW"), "int",
  ["pointer", "uint", "uint", "int"], "stdcall"
 );
 const clientToScreen = new NativeFunction(
  user32.getExportByName("ClientToScreen"), "int",
  ["pointer", "pointer"], "stdcall"
 );
 const getClientRect = new NativeFunction(
  user32.getExportByName("GetClientRect"), "int",
  ["pointer", "pointer"], "stdcall"
 );
 const setCursorPos = new NativeFunction(
  user32.getExportByName("SetCursorPos"), "int",
  ["int", "int"], "stdcall"
 );
 const setActiveWindow = new NativeFunction(
  user32.getExportByName("SetActiveWindow"), "pointer",
  ["pointer"], "stdcall"
 );
 const setFocus = new NativeFunction(
  user32.getExportByName("SetFocus"), "pointer",
  ["pointer"], "stdcall"
 );
 const hwnd = base.add(0xb6a68).readPointer();
 const clientRect = Memory.alloc(16);
 getClientRect(hwnd, clientRect);
 const clientWidth = clientRect.add(8).readS32()
  - clientRect.readS32();
 const clientHeight = clientRect.add(12).readS32()
  - clientRect.add(4).readS32();
 const clientX = Math.trunc((clientWidth - 640) / 2) + x;
 const clientY = y;
 const screen = Memory.alloc(8);
 screen.writeS32(clientX);
 screen.add(4).writeS32(clientY);
 const converted = clientToScreen(hwnd, screen);
 const screenX = screen.readS32();
 const screenY = screen.add(4).readS32();
 clickCursorScreen = {x:screenX,y:screenY};
 clickCursorHwnd = hwnd;
  clickOverrideUntil = Date.now() + 2000;
  clickGateUntil = Date.now() + 1500;
  clickGateHits = 0;
  clickExpectedIndex = expectedIndex === undefined ? -1 : expectedIndex | 0;
  clickActionArmed = false;
  clickActionForced = false;
 const cursorMoved = setCursorPos(screenX, screenY);
 const active = setActiveWindow(hwnd);
 const focused = setFocus(hwnd);
 const lparam = ((clientY & 0xffff) << 16) | (clientX & 0xffff);
 const record = base.add(0x97fb0);
 record.add(0x18).writeS32(clientX);
 record.add(0x1c).writeS32(clientY);
 record.add(0x20).writeS32(clientX);
 record.add(0x24).writeS32(clientY);
 record.add(0x28).writeS32(1);
 record.add(0x2c).writeS32(0);
 // 0x41A0A4 gates 0x429D71 on DAT_00496F38 being nonzero. Background
 // desktop input clears this host-owned gate between observation and click.
 base.add(0x96f38).writeU32(1);
 const posted = [
  post(hwnd, 0x0200, 0, lparam),
  post(hwnd, 0x0201, 1, lparam),
  post(hwnd, 0x0202, 0, lparam)
 ];
 const sent = posted.some(Boolean) ? [] : [
  send(hwnd, 0x0200, 0, lparam),
  send(hwnd, 0x0201, 1, lparam),
  send(hwnd, 0x0202, 0, lparam)
 ];
 return {
  hwnd:hwnd.toString(), sourceX:x, sourceY:y,
  clientX, clientY, clientSize:[clientWidth,clientHeight], posted, sent,
   expectedIndex:clickExpectedIndex,
   override:{activeUntil:clickOverrideUntil,gateUntil:clickGateUntil,
    gateHits:clickGateHits,actionArmed:clickActionArmed,
    actionForced:clickActionForced},
  cursor:{converted:Boolean(converted),moved:Boolean(cursorMoved),
   screenX,screenY,active:active.toString(),focused:focused.toString()},
  record:{x:record.add(0x18).readS32(),y:record.add(0x1c).readS32(),
   primaryCurrent:record.add(0x28).readS32(),
   primaryPrevious:record.add(0x2c).readS32()}
 };
},queueStoryIdentity(identity) {
 base.add(0x9efa8).writeU16(0);
 base.add(0xabf9c).writeU32(0);
 pendingIdentity = identity & 0xfff;
 return {identity:pendingIdentity};
},queueSelectedIdentity(identity) {
 pendingSelectedIdentity = identity & 0xfff;
 return {identity:pendingSelectedIdentity};
},queueSelectedIndex(index) {
 pendingSelectedIndex = index & 0xffff;
 pendingSelectedAtStoryOffset = null;
 return {index:pendingSelectedIndex};
},queueSelectedIndexAtStory(index, storyOffset) {
 pendingSelectedIndex = index & 0xffff;
 pendingSelectedAtStoryOffset = storyOffset | 0;
 return {index:pendingSelectedIndex,storyOffset:pendingSelectedAtStoryOffset};
},queueSelectedIndexSequence(indices) {
 pendingSelectedIndexSequence = indices.map(value=>value & 0xffff);
 return {indices:[...pendingSelectedIndexSequence]};
},queueRowIdentityAtStory(identity, storyOffset) {
 pendingStoryRowIdentity = identity & 0xfff;
 pendingStoryRowAtOffset = storyOffset | 0;
 return {
  identity:pendingStoryRowIdentity,storyOffset:pendingStoryRowAtOffset
 };
},overrideSceneObjectIdentity(index, identity) {
 const record = base.add(0x9cf68).add((index & 0xff) * 0x40);
 const flagsBefore = record.add(0x28).readU16();
 const identityBefore = record.add(0x3a).readU16();
 record.add(0x3a).writeU16(identity & 0xffff);
 return {
  index:index & 0xff,flagsBefore,identityBefore,
  identityAfter:record.add(0x3a).readU16()
 };
},overrideSceneObjectFlags(index, flags) {
 const record = base.add(0x9cf68).add((index & 0xff) * 0x40);
 const flagsBefore = record.add(0x28).readU16();
 record.add(0x28).writeU16(flags & 0xffff);
 return {
  index:index & 0xff,flagsBefore,flagsAfter:record.add(0x28).readU16()
 };
}};
try {
 const user32=Process.getModuleByName("user32.dll");
 const getCursorPos=user32.getExportByName("GetCursorPos");
 const getActiveWindow=user32.getExportByName("GetActiveWindow");
 Interceptor.attach(getCursorPos,{
  onEnter(args) {this.outputPoint=args[0];},
  onLeave() {
    if(!clickOverrideActive()||!clickCursorScreen||!this.outputPoint)return;
   this.outputPoint.writeS32(clickCursorScreen.x);
   this.outputPoint.add(4).writeS32(clickCursorScreen.y);
  }
 });
 Interceptor.attach(getActiveWindow,{
   onLeave(ret) {if(clickOverrideActive())ret.replace(clickCursorHwnd);}
 });
} catch(error) {
 send({kind:"scene-controller-cursor-hook-error",error:String(error)});
}
"""


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--pid", type=int, required=True)
    parser.add_argument("--seconds", type=int, default=15)
    parser.add_argument("--click-object", action="store_true")
    parser.add_argument(
        "--probe-scene", action="store_true",
        help="capture sceneState without selecting or clicking an object",
    )
    parser.add_argument(
        "--click-identity", type=lambda value:int(value, 0), default=0x1014,
        help="visible scene-object identity clicked by --click-object",
    )
    parser.add_argument(
        "--click-story-offset", type=int,
        help="wait for this EEX cursor offset before clicking the object",
    )
    parser.add_argument(
        "--click-index", type=int,
        help="click this visible scene-object index instead of click-identity",
    )
    parser.add_argument(
        "--expected-selected-index", type=int,
        help="native 0x42896A index expected by the click, defaulting to click-index",
    )
    parser.add_argument(
        "--override-object-identity", metavar="INDEX:IDENTITY",
        help="override one visible scene object identity before pointer input",
    )
    parser.add_argument(
        "--override-object-flags", metavar="INDEX:FLAGS",
        help="override one visible scene object flags before pointer input",
    )
    parser.add_argument("--select-identity", type=lambda value:int(value, 0))
    parser.add_argument("--queue-identity", type=lambda value:int(value, 0))
    parser.add_argument(
        "--queue-object", metavar="INDEX:IDENTITY",
        help="override one visible scene object identity, then select its index",
    )
    parser.add_argument(
        "--queue-object-flags", metavar="INDEX:FLAGS:IDENTITY",
        help="override object flags/identity, then select its index",
    )
    parser.add_argument(
        "--queue-selected-identity", type=lambda value:int(value, 0)
    )
    parser.add_argument(
        "--queue-selected-identity-at-story",
        metavar="IDENTITY:OFFSET",
        help="select a visible scene object after the EEX cursor reaches OFFSET",
    )
    parser.add_argument(
        "--queue-row-identity-at-story",
        metavar="IDENTITY:OFFSET",
        help="write native interpreter row 1 when the EEX cursor reaches OFFSET",
    )
    parser.add_argument(
        "--queue-selected-index-sequence",
        help="comma-separated visible scene object indices consumed one per 4299BD",
    )
    parser.add_argument("--load-wait", type=float, default=35)
    parser.add_argument(
        "--output", type=Path,
        default=ROOT / "analysis" / "live-scene-controller-observation.json",
    )
    parser.add_argument('--load-slot',type=int,choices=range(10))
    parser.add_argument('--complete-load-slot',type=int,choices=range(10))
    args = parser.parse_args()
    device = frida.get_local_device()
    session = device.attach(args.pid)
    try:
        script = session.create_script(SCRIPT.replace(
            "__HOOKS__", json.dumps(ADDRESSES)
        ))
        script.load()
        detached = threading.Event()
        messages: list[dict] = []
        scene_calls: list[dict] = []
        hover_events: list[dict] = []
        hover_probe_events: list[dict] = []
        force_events: list[dict] = []
        facing_events: list[dict] = []
        def on_message(message, _data):
            if message.get("type") != "send":
                return
            payload = message.get("payload") or {}
            if payload.get("kind") == "scene-controller-hit":
                messages.append(payload["sample"])
            elif payload.get("kind") == "story-row-writer":
                force_events.append(payload)
            elif payload.get("kind") == "scene-controller-call":
                scene_calls.append(payload["sceneCall"])
            elif payload.get("kind") == "scene-controller-hover":
                hover_events.append(payload["event"])
            elif payload.get("kind") == "scene-controller-hover-probe":
                hover_probe_events.append(payload["event"])
            elif payload.get("kind") == "actor-facing-tail":
                facing_events.append(payload)
            elif str(payload.get("kind", "")).startswith(
                    "scene-controller-"):
                force_events.append(payload)
        def on_detached(*_args):
            detached.set()
        script.on("message", on_message)
        session.on("detached", on_detached)
        click_result = None
        selection_result = None
        queue_result = None
        selected_queue_result = None
        override_result = None
        override_flags_result = None
        complete_load_result = None
        if args.load_slot is not None:
            try:
                opened = script.exports_sync.open_load_dialog()
                force_events.append({
                    'kind':'scene-controller-open-load-dialog',
                    **opened,
                })
                time.sleep(2.5)
                primed = script.exports_sync.prime_load_dialog(
                    args.load_slot
                )
                force_events.append({
                    'kind':'scene-controller-prime-load-dialog',
                    **primed,
                })
                time.sleep(.25)
                completed = script.exports_sync.complete_load(args.load_slot)
                force_events.append({
                    'kind':'scene-controller-complete-load',
                    **completed,
                })
            except Exception as exc:
                force_events.append({
                    'kind':'scene-controller-load-error',
                    'error':repr(exc),
                })
        if args.complete_load_slot is not None:
            complete_deadline = time.monotonic() + max(1, args.load_wait)
            while not detached.is_set() and time.monotonic() < complete_deadline:
                try:
                    complete_load_result = script.exports_sync.complete_load(
                        args.complete_load_slot
                    )
                except Exception as exc:
                    complete_load_result = {'error':repr(exc)}
                if complete_load_result.get('error') is None:
                    force_events.append({
                        'kind':'scene-controller-complete-load',
                        **complete_load_result,
                    })
                    break
                time.sleep(.25)
        if (args.click_object or args.select_identity is not None
                or args.probe_scene
                or args.queue_identity is not None
                or args.queue_object is not None
                or args.queue_object_flags is not None
                or args.queue_selected_identity_at_story is not None
                or args.queue_row_identity_at_story is not None
                or args.queue_selected_index_sequence is not None
                or args.queue_selected_identity is not None
                or args.override_object_identity is not None
                or args.override_object_flags is not None):
            user = ctypes.windll.user32
            windows: list[tuple[int, int, str]] = []
            callback_type = ctypes.WINFUNCTYPE(
                wintypes.BOOL, wintypes.HWND, wintypes.LPARAM
            )
            def collect_window(hwnd, _parameter):
                owner = wintypes.DWORD()
                user.GetWindowThreadProcessId(hwnd, ctypes.byref(owner))
                if owner.value != args.pid:
                    return True
                title = ctypes.create_unicode_buffer(256)
                user.GetWindowTextW(hwnd, title, 256)
                rect = wintypes.RECT()
                user.GetWindowRect(hwnd, ctypes.byref(rect))
                windows.append((
                    hwnd, (rect.right - rect.left) * (rect.bottom - rect.top),
                    title.value
                ))
                return True
            user.EnumWindows(callback_type(collect_window), 0)
            target_window = max(windows, default=(0, 0, ""), key=lambda row: row[1])
            if args.queue_identity is not None:
                queue_result = script.exports_sync.queue_story_identity(
                    args.queue_identity
                )
            if args.queue_row_identity_at_story is not None:
                identity_text,offset_text=args.queue_row_identity_at_story.split(
                    ":",1
                )
                queue_result = script.exports_sync.queue_row_identity_at_story(
                    int(identity_text,0),int(offset_text,0)
                )
            load_deadline = time.monotonic() + args.load_wait
            if args.queue_selected_identity_at_story is not None:
                wanted_identity=int(
                    args.queue_selected_identity_at_story.split(":",1)[0],0
                )
            else:
                wanted_identity = (
                    args.queue_selected_identity
                    if args.queue_selected_identity is not None
                    else args.click_identity
                )
            scene_state = None
            if (args.queue_object is not None
                    or args.queue_object_flags is not None
                    or args.queue_row_identity_at_story is not None
                    or args.probe_scene):
                try:
                    scene_state = script.exports_sync.scene_state()
                except Exception:
                    scene_state = None
            elif args.queue_selected_index_sequence is not None:
                while not detached.is_set() and time.monotonic() < load_deadline:
                    try:
                        scene_state = script.exports_sync.scene_state()
                    except Exception:
                        break
                    if len(scene_state.get("objects") or []) >= 7:
                        break
                    time.sleep(0.1)
            else:
                while not detached.is_set() and time.monotonic() < load_deadline:
                    try:
                        scene_state = script.exports_sync.scene_state()
                    except Exception:
                        break
                    objects = scene_state.get("objects") or []
                    target = next(
                        (row for row in objects
                         if row.get("index") == args.click_index),
                        None,
                    ) if args.click_index is not None else next(
                        (row for row in objects
                         if row["identity"] == wanted_identity),
                        None,
                    )
                    if target and (
                        0 < int(target.get("screenX", 0)) < 640
                        and 0 < int(target.get("screenY", 0)) < 440
                    ):
                        if (args.click_story_offset is None
                                or int(scene_state.get("storyOffset", -1))
                                >= args.click_story_offset):
                            break
                    time.sleep(0.25)
            objects = (scene_state or {}).get("objects") or []
            if args.override_object_flags is not None:
                index_text,flags_text=args.override_object_flags.split(":",1)
                override_flags_result=(
                    script.exports_sync.override_scene_object_flags(
                        int(index_text,0),int(flags_text,0)
                    )
                )
            if args.override_object_identity is not None:
                index_text,identity_text=args.override_object_identity.split(
                    ":",1
                )
                index=int(index_text,0)
                identity=int(identity_text,0)
                override_result=(
                    script.exports_sync.override_scene_object_identity(
                        index,identity
                    )
                )
                scene_state=script.exports_sync.scene_state()
                objects=(scene_state or {}).get("objects") or []
            if args.queue_selected_index_sequence is not None:
                if len(objects) < 7:
                    selected_queue_result={"error":"scene objects not ready"}
                else:
                    indices=[
                        int(value,0) for value in
                        args.queue_selected_index_sequence.split(",")
                    ]
                    queue_result=script.exports_sync.queue_selected_index_sequence(
                        indices
                    )
            if args.queue_selected_identity_at_story is not None:
                identity_text,offset_text=args.queue_selected_identity_at_story.split(
                    ":",1
                )
                identity=int(identity_text,0)
                story_offset=int(offset_text,0)
                target=next(
                    (row for row in objects if row.get("identity") == identity),
                    None,
                )
                selected_queue_result = (
                    script.exports_sync.queue_selected_index_at_story(
                        target["index"],story_offset
                    ) if target is not None else {"error":"target not found"}
                )
            elif args.queue_object_flags is not None:
                index_text,flags_text,identity_text=(
                    args.queue_object_flags.split(":",2)
                )
                index=int(index_text,0)
                flags=int(flags_text,0)
                identity=int(identity_text,0)
                target=next(
                    (row for row in objects if row.get("index") == index),None
                )
                if target is not None:
                    override_result=script.exports_sync.override_scene_object_identity(
                        index,identity
                    )
                    override_flags_result=script.exports_sync.override_scene_object_flags(
                        index,flags
                    )
                    selected_queue_result=script.exports_sync.queue_selected_index(
                        index
                    )
                else:
                    selected_queue_result={"error":"object index not found"}
            elif args.queue_object is not None:
                index_text,identity_text = args.queue_object.split(":",1)
                index = int(index_text,0)
                identity = int(identity_text,0)
                target = next(
                    (row for row in objects if row.get("index") == index),
                    None,
                )
                if target is not None:
                    override_result = script.exports_sync.override_scene_object_identity(
                        index,identity
                    )
                    selected_queue_result = script.exports_sync.queue_selected_index(
                        index
                    )
                else:
                    selected_queue_result = {"error":"object index not found"}
            elif args.queue_selected_identity is not None:
                target = next(
                    (row for row in objects
                     if row.get("identity") == args.queue_selected_identity),
                    None,
                )
                selected_queue_result = (
                    script.exports_sync.queue_selected_index(target["index"])
                    if target is not None else {"error":"target not found"}
                )
            if args.select_identity is not None:
                selection_result = script.exports_sync.select_story_identity(
                    args.select_identity
                )
            native_window = int((scene_state or {}).get("mainWindow") or 0)
            if not target_window[0] and native_window:
                target_window = (native_window, 1, "native-main")
            if objects and not target_window[0]:
                windows.clear()
                user.EnumWindows(callback_type(collect_window), 0)
                target_window = max(
                    windows, default=(0, 0, ""), key=lambda row: row[1]
                )
            target = next(
                (row for row in objects
                 if args.click_index is not None
                 and row["index"] == args.click_index)
                if args.click_index is not None else
                (row for row in objects
                 if row["identity"] == args.click_identity),
                objects[0] if objects else None,
            )
            if args.click_object and target and target_window[0]:
                x = int(target["screenX"]) + 24
                y = int(target["screenY"]) + 32
                delivery = script.exports_sync.click_scene(
                    x, y,
                    args.expected_selected_index
                    if args.expected_selected_index is not None
                    else int(target.get('index')),
                )
                click_result = {
                    "hwnd": target_window[0], "title": target_window[2],
                    "clientX": x, "clientY": y, "target": target,
                    "delivery": delivery,
                }
            else:
                click_result = {
                    "targetWindow": target_window,
                    "sceneState": scene_state,
                    "error": "no target object or game window",
                }
        deadline = time.monotonic() + max(1, args.seconds)
        while not detached.is_set() and time.monotonic() < deadline:
            time.sleep(0.1)
        counts: dict[str, int] = {name: 0 for name in ADDRESSES}
        first_backtraces: dict[str, list[str]] = {}
        for sample in messages:
            name = sample["name"]
            counts[name] += 1
            first_backtraces.setdefault(name, sample.get("backtrace") or [])
        result = {
            "counts": counts,
            "firstBacktraces": first_backtraces,
            "samples": messages,
            "sceneCalls": scene_calls,
            "hoverEvents": hover_events,
            "hoverProbeEvents": hover_probe_events,
            "detached": detached.is_set(),
            "pid": args.pid,
            "seconds": args.seconds,
            "clickResult": click_result,
            "selectionResult": selection_result,
            "queueResult": queue_result,
            "selectedQueueResult": selected_queue_result,
            "overrideResult": override_result,
            "overrideFlagsResult": override_flags_result,
            "forceEvents": force_events,
            "actorFacingEvents": facing_events,
        }
        args.output.parent.mkdir(parents=True, exist_ok=True)
        args.output.write_text(
            json.dumps(result, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        print(json.dumps(result["counts"], sort_keys=True))
        print(f"evidence={args.output}")
    finally:
        session.detach()


if __name__ == "__main__":
    main()
