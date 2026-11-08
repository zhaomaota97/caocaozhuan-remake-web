# Execute native post-map opening bodies from controlled map fixtures.
from __future__ import annotations

import argparse
import json
from pathlib import Path
import struct
import subprocess
import sys
import time

import frida


ROOT = Path(__file__).resolve().parents[1]
NATIVE_ROOT = ROOT.parent / 'sanguozhi'
RUNTIME = NATIVE_ROOT / 'analysis' / 'runtime-game'
TOOL_SOURCES = NATIVE_ROOT / 'analysis'
sys.path.insert(0, str(ROOT / 'docs' / 'reverse-engineering' / 'tool-sources'))

from export_eex_bodies import encode_block  # noqa: E402
from export_map_layouts import entries  # noqa: E402


SCRIPT = r'''
rpc.exports={capture(data,snapshot,terrain,mapSize,mapId,eventFile,placementInput,movementBudget){
  const b=Process.mainModule.base,keep=[],calls=[];let currentDispatch=null;
  // The capture executes only the native story/state body. Native windows are
  // still created by startup, so substitute SW_HIDE for every ShowWindow call.
  // This keeps the image/audio-free observation run out of the interactive
  // desktop without changing the intercepted controller state.
  const showWindowAddress=Process.getModuleByName('user32.dll')
   .getExportByName('ShowWindow');
  const showWindowNative=new NativeFunction(
   showWindowAddress,'int',['pointer','int'],'stdcall'
  );
  const hideWindowCallback=new NativeCallback(
   (window,_command)=>{showWindowNative(window,0);return 0;},
   'int',['pointer','int'],'stdcall'
  );
  keep.push(hideWindowCallback);
  Interceptor.replace(showWindowAddress,hideWindowCallback);
 const placementCalls=[],placementSurfaces=[],placementOutputs=[];
 const placementCopies=[],placementTiles=[];
 let capturePlacement=false,inPlacementDraw=false;
 function buffer(bytes){const p=Memory.alloc(bytes.length);p.writeByteArray(bytes);return p;}
 const source=buffer(data[0]);
 const placementResource=placementInput?.resource
  ?buffer(placementInput.resource):null;
 let placementMark=null;
 if(placementInput?.masks){
  const markLength=placementInput.masks.reduce(
   (maximum,row)=>Math.max(maximum,row.offset+row.blocked.length),0
  );
  placementMark=Memory.alloc(markLength);
  placementMark.writeByteArray(new Uint8Array(markLength));
  for(const row of placementInput.masks){
   placementMark.add(row.offset).writeByteArray(
    Uint8Array.from(row.blocked,value=>value?1:0)
   );
  }
 }
 let placementSurfaceIndex=0;
 function replace(rva,ret,args,abi,fn){const cb=new NativeCallback(fn,ret,args,abi);keep.push(cb);Interceptor.replace(b.add(rva),cb);}
 function textBytes(p){const out=[];for(let i=0;i<2048;i++){const x=p.add(i).readU8();if(!x)break;out.push(x);}return out;}
 replace(0x81100,'int',['pointer'],'mscdecl',()=>0);
 replace(0x0E090,'pointer',['pointer'],'fastcall',()=>source);
 replace(0x1B51E,'uint',['pointer','int','pointer'],'mscdecl',()=>1);
 replace(0x5503F,'void',['pointer','uint8','uint8'],'thiscall',()=>{if(capturePlacement)placementCalls.push(['45503f']);});
 replace(0x7467A,'void',['pointer','uint','int'],'thiscall',()=>{if(capturePlacement)placementCalls.push(['47467a']);});
 replace(0x4A88A,'void',['int'],'fastcall',()=>{if(capturePlacement)placementCalls.push(['44a88a']);});
 replace(0x03340,'void',['pointer','int'],'thiscall',()=>{if(capturePlacement)placementCalls.push(['403340']);});
 replace(0x2C4E0,'void',[],'mscdecl',()=>{if(capturePlacement)placementCalls.push(['42c4e0']);});
 replace(0x79A01,'void',['uint'],'mscdecl',()=>{if(capturePlacement)placementCalls.push(['479a01']);});
 if(placementInput){
  replace(0x7FCFD,'void',['pointer','pointer','uint'],'mscdecl',(sourcePtr,destinationPtr,size)=>{
   const length=Number(size)>>>0;
   if(capturePlacement)placementCalls.push(['47fcfd']);
   if(capturePlacement&&inPlacementDraw)placementCopies.push({
    source:String(sourcePtr),destination:String(destinationPtr),
    size:length
   });
   if(!placementInput.nativeDraw||!inPlacementDraw)return;
   const source=typeof sourcePtr==='number'?ptr(sourcePtr):sourcePtr;
   const destination=typeof destinationPtr==='number'?ptr(destinationPtr):destinationPtr;
   destination.writeByteArray(new Uint8Array(source.readByteArray(length)));
  });
  replace(0x7FD13,'void',['pointer','uint','uint8'],'mscdecl',()=>{if(capturePlacement)placementCalls.push(['47fd13']);});
  replace(0x192C5,'int',['pointer'],'fastcall',()=>{if(capturePlacement)placementCalls.push(['4192c5']);return 1;});
  replace(0x1E5DB,'void',[],'mscdecl',()=>{if(capturePlacement)placementCalls.push(['41e5db']);});
  replace(0x1E5F6,'void',[],'mscdecl',()=>{if(capturePlacement)placementCalls.push(['41e5f6']);});
  replace(0x036F9,'void',['int','int'],'mscdecl',()=>{if(capturePlacement)placementCalls.push(['4036f9']);});
  const placementDraw=(client,surfaceSource,width,height,actorSlot,surface)=>{
   if(!capturePlacement)return;
   placementCalls.push(['45137c']);
   const surfaceRow={};
   placementSurfaces.push(surfaceRow);
   try{
    surfaceRow.clientPointer=String(client);
    surfaceRow.surfaceSourcePointer=String(surfaceSource);
    surfaceRow.argc=arguments.length;
    const surfacePtr=typeof surface==='number'?ptr(surface):surface;
    if(placementResource){
     const slice=Math.min(0x30,(placementSurfaceIndex+1)*4);
     const frameOffset=(placementInput.resourceFrame??0)*0x900;
     const resourceBytes=new Uint8Array(
      placementResource.readByteArray(frameOffset+slice*0x30)
     );
     surfacePtr.writeByteArray(new Uint8Array(0x900));
     surfacePtr.add((0x30-slice)*0x30).writeByteArray(
      resourceBytes.subarray(frameOffset,frameOffset+slice*0x30)
     );
     placementSurfaceIndex++;
    }
    surfaceRow.width=Number(width);surfaceRow.height=Number(height);
    surfaceRow.pointer=String(surfacePtr);
    const bytes=Array.from(new Uint8Array(surfacePtr.readByteArray(0x900)));
    surfaceRow.bytes=bytes;
    surfaceRow.nonzero=bytes.reduce(
     (count,value)=>count+(value!==0?1:0),0
    );
   }catch(error){surfaceRow.error=String(error);}
  };
  if(placementInput.nativeDraw){
   Interceptor.attach(b.add(0x5137C),{
    onEnter(args){
     placementDraw(args[0],args[1],args[2],args[3],args[4],args[5]);
     inPlacementDraw=capturePlacement;
    },
    onLeave(){inPlacementDraw=false;}
   });
   Interceptor.attach(b.add(0x51913),{onEnter(args){
    if(!capturePlacement)return;
    try{
     const sourcePtr=args[4];
     const bytes=Array.from(new Uint8Array(sourcePtr.readByteArray(0x900)));
     const row={
      width:args[2].toInt32(),height:args[3].toInt32(),bytes,
      nonzero:bytes.reduce((count,value)=>count+(value!==0?1:0),0),
      pointers:[String(args[0]),String(args[1]),String(args[2]),
       String(args[3]),String(args[4]),String(args[5])]
     };
     if(inPlacementDraw)placementOutputs.push(row);
     else placementTiles.push(row);
    }catch(error){
     const row={error:String(error)};
     if(inPlacementDraw)placementOutputs.push(row);
     else placementTiles.push(row);
    }
   }});
  }else{
   replace(0x5137C,'void',['pointer','pointer','uint','uint','uint','pointer'],'mscdecl',placementDraw);
  }
 }
 replace(0x5965D,'void',['pointer','uint'],'mscdecl',(text,speaker)=>calls.push({kind:'dialogue',speaker,bytes:textBytes(text)}));
 replace(0x2D5F1,'void',['pointer','uint','uint'],'mscdecl',(text,speaker,style)=>calls.push({kind:'plain',speaker,style,bytes:textBytes(text)}));
 Interceptor.attach(b.add(0x57428),{onEnter(args){calls.push({kind:'orient',actor:args[0].toInt32(),target:args[1].toInt32(),direction:args[2].toInt32(),options:[args[3].toInt32(),args[4].toInt32(),args[5].toInt32()]});}});
 Interceptor.attach(b.add(0x59487),{onEnter(args){calls.push({kind:'move-request',dispatch:currentDispatch,actor:args[0].toInt32(),x:args[1].toInt32()&255,y:args[2].toInt32()&255,direction:args[3].toInt32()});}});
 const terrainCommands=[];
 const actorPositionCommands=[];
 const actorPlacements=[];
 Interceptor.attach(b.add(0x591A1),{
  onEnter(args){
   this.row={unitId:args[0].toInt32()>>>0,x:args[1].toInt32()&255,
    y:args[2].toInt32()&255,direction:args[3].toInt32()&255};
   actorPlacements.push(this.row);
  },
  onLeave(retval){this.row.result=retval.toInt32();}
 });
  const actorFlagWrites=[];
  function actorFlagRow(address,operation,value,offset=0x0d){
  const actor=ptr(address);
  const slot=Math.trunc(actor.sub(b.add(0xB2C50)).toInt32()/0x24);
  return {operation,value:value&0xff,slot,
    offset,before:actor.add(offset).readU8(),unitId:actor.readU32(),
    at:calls.length};
 }
 Interceptor.attach(b.add(0x42718),{
   onEnter(args){const row=actorFlagRow(this.context.ecx,'set',args[0].toInt32());this.actor=ptr(this.context.ecx);this.offset=0x0d;this.row=row;actorFlagWrites.push(row);},
   onLeave(){this.row.after=this.actor.add(this.offset).readU8();}
 });
 Interceptor.attach(b.add(0x06690),{
   onEnter(args){const row=actorFlagRow(this.context.ecx,'clear',args[0].toInt32());this.actor=ptr(this.context.ecx);this.offset=0x0d;this.row=row;actorFlagWrites.push(row);},
   onLeave(){this.row.after=this.actor.add(this.offset).readU8();}
 });
 Interceptor.attach(b.add(0x43140),{
   onEnter(args){const row=actorFlagRow(this.context.ecx,'write',args[0].toInt32(),0x08);this.actor=ptr(this.context.ecx);this.offset=0x08;this.row=row;actorFlagWrites.push(row);},
   onLeave(){this.row.after=this.actor.add(this.offset).readU8();}
 });
 Interceptor.attach(b.add(0x42B03),{
  onEnter(args){const actor=this.context.ecx;const row={unitId:actor.readU32(),x:args[0].toInt32()&255,y:args[1].toInt32()&255,flags:args[2].toInt32(),mode:args[3].toInt32(),beforeStatus:actor.add(12).readU8(),beforePosition:[actor.add(6).readU8(),actor.add(7).readU8()]};this.row=row;this.actor=actor;actorPositionCommands.push(row);},
  onLeave(){this.row.afterStatus=this.actor.add(12).readU8();this.row.afterPosition=[this.actor.add(6).readU8(),this.actor.add(7).readU8()];}
 });
 function terrainByte(x,y){return b.add(0xAEB38).add(12).readPointer().add(0x640+x+y*mapSize[0]).readU8();}
 Interceptor.attach(b.add(0x56140),{
  onEnter(args){const x=args[0].toInt32()&255,y=args[1].toInt32()&255;const row={kind:'set',x,y,variant:args[2].toInt32()&255,token:args[3].toInt32()&255,center:args[4].toInt32(),quiet:args[5].toInt32(),before:terrainByte(x,y)};this.row=row;terrainCommands.push(row);},
  onLeave(){this.row.after=terrainByte(this.row.x,this.row.y);}
 });
 Interceptor.attach(b.add(0x567c1),{
  onEnter(args){const x=args[0].toInt32()&255,y=args[1].toInt32()&255;const row={kind:'restore',x,y,token:args[2].toInt32()&255,center:args[3].toInt32(),before:terrainByte(x,y)};this.row=row;terrainCommands.push(row);},
  onLeave(){this.row.after=terrainByte(this.row.x,this.row.y);}
 });
 replace(0x5778F,'void',['uint','int8','int','int'],'mscdecl',(unit,action,before,after)=>{calls.push({kind:'actor-action',unit,action,before,after});});
  const choiceSequence=__CHOICE_SEQUENCE__;
  let choiceCallIndex=0;
  replace(0x2DE12,'uint',['pointer','uint'],'mscdecl',(_text,defaultChoice)=>{
   const callIndex=choiceCallIndex++;
   const normalizedDefault=defaultChoice&0xffff;
    const text=textBytes(_text);
    let optionCount=0,lineHasByte=false;
    for(let i=0;i<text.length;i++){
     const byte=text[i];
     if(byte===10){
      if(text[i+1]===0x26)break;
      if(lineHasByte){optionCount++;lineHasByte=false;}
     }else lineHasByte=true;
    }
    if(lineHasByte)optionCount++;
    optionCount=Math.min(optionCount,3);
    const requestedOverride=
     callIndex<choiceSequence.length?choiceSequence[callIndex]:null;
    const override=requestedOverride!==null
     &&requestedOverride>=1&&requestedOverride<=optionCount
      ?requestedOverride:null;
   const choice=override===null?normalizedDefault:override;
   const selected=choice>=1&&choice<=3?choice-1:0;
   calls.push({
    kind:'choice',callIndex,defaultChoice:normalizedDefault,
     requestedOverride,override,optionCount,selectedChoice:selected+1,text
   });
   return selected;
 });
 replace(0x29159,'int',['int16','uint16','uint16','uint16'],'mscdecl',(identity,x,y,mode)=>{calls.push({kind:'map-effect',identity,x,y,mode});return -1;});
 replace(0x48FF5,'void',['pointer'],'fastcall',()=>{});
 replace(0x48524,'void',['pointer','int','uint8'],'thiscall',(view,choice,mode)=>{calls.push({kind:'scene-choice',choice,mode});});
 replace(0x431AF,'void',['pointer','int','pointer','int'],'thiscall',()=>{});
 replace(0x498E0,'void',['pointer'],'fastcall',()=>{});
 replace(0x48394,'void',['pointer','int','uint8','int'],'thiscall',()=>{});
 const search=new NativeFunction(b.add(0x38308),'uint8',['pointer','pointer','uint','uint','uint','uint','int'],'thiscall');
 const advance=new NativeFunction(b.add(0x3A956),'void',['pointer'],'fastcall');
 const nativePaths=[];
 replace(0x4201B,'void',['pointer','uint8'],'thiscall',(slot,direction)=>{
  nativePaths.push({actor:slot.readU32(),from:[slot.add(6).readU8(),slot.add(7).readU8()],direction});
 });
 replace(0x3AD1C,'void',['pointer'],'fastcall',(slot)=>{
  const start=nativePaths.length,x=slot.add(9).readU8(),y=slot.add(10).readU8();
  const status=search(slot,slot.add(6),255,2,x,y,1);
  b.add(0xB2C20).writeByteArray([x,y]);
  if(status===1)advance(slot);
  calls.push({kind:'native-path',actor:slot.readU32(),search:status,target:[x,y],position:[slot.add(6).readU8(),slot.add(7).readU8()],steps:nativePaths.slice(start)});
 });
 replace(0x5A0CE,'void',['int'],'mscdecl',()=>{});
 replace(0x49ECA,'void',['int'],'mscdecl',()=>{});
 replace(0x4049E,'void',['pointer'],'fastcall',()=>{});
 replace(0x53B48,'void',['pointer','uint8','uint8','uint8','uint8'],'thiscall',()=>{});
 replace(0x53A40,'void',['pointer','uint8'],'thiscall',()=>{});
 replace(0x53E32,'void',['pointer'],'fastcall',()=>{});
 replace(0x2F699,'int',['int'],'mscdecl',()=>1);
 replace(0x1FB35,'uint',['pointer','pointer'],'thiscall',()=>{if(capturePlacement)placementCalls.push(['41fb35']);return 1;});
 replace(0x1FC89,'uint',['pointer','int','pointer'],'thiscall',()=>{if(capturePlacement)placementCalls.push(['41fc89']);return 0;});
 const applyPosition=new NativeFunction(b.add(0x42B03),'uint',['pointer','uint8','uint8','int','int'],'thiscall');
 replace(0x570EE,'int',['int'],'mscdecl',(unitId)=>{
  let actor=null;
  for(let slot=0;slot<115;slot++){
   const candidate=b.add(0xB2C50+slot*36);
   if(candidate.readU32()===unitId){actor=candidate;break;}
  }
  if(!actor||actor.add(12).readU8()!==1)return -1;
  const config=b.add(0x92F90+0x2044);
  let record=null;
  for(let slot=0;slot<115;slot++){
   const candidate=config.add(slot*0x40);
   if(candidate.readU32()===unitId){record=candidate;break;}
  }
  if(!record)return -1;
  const pair=record.add(4).readU32();
  const flag=record.add(8).readU32()&8;
  applyPosition(actor,pair&255,(pair>>>8)&255,flag,0);
  calls.push({kind:'show-actor',unitId,pair,flag,status:actor.add(12).readU8(),position:[actor.add(6).readU8(),actor.add(7).readU8()]});
  return 1;
 });
 replace(0x5AA5C,'void',['uint','uint8','uint8','int'],'mscdecl',(unitId,kind,value,enabled)=>{
  calls.push({kind:'actor-effect',unitId,effectKind:kind,value,enabled});
  if(!enabled||unitId>=0x201)return;
  let actor=null;
  for(let slot=0;slot<115;slot++){
   const candidate=b.add(0xB2C50+slot*36);
   if(candidate.readU32()===unitId&&candidate.add(12).readU8()===2){actor=candidate;break;}
  }
  if(!actor)return;
  if(kind<6){actor.add(0x18+kind).writeU8(value);return;}
  if(kind===6){actor.add(0x1e).writeU8(value&0x80?actor.add(0x1e).readU8()&~value:actor.add(0x1e).readU8()|value);return;}
  if(kind===7){
   const current=actor.add(0x10).readU32(),floor=Math.min(current,value);
   const next=current-floor<2?1:current-floor;actor.add(0x10).writeU32(next);return;
  }
  if(kind===8){
   const current=actor.add(0x14).readU32(),floor=Math.min(current,value);
   const next=current-floor<2?1:current-floor;actor.add(0x14).writeU32(next);
  }
 });
 const set=new NativeFunction(b.add(0x42718),'void',['pointer','uint8'],'thiscall');
 const clear=new NativeFunction(b.add(0x06690),'void',['pointer','uint8'],'thiscall');
 replace(0x41744,'void',['pointer','int','int'],'thiscall',(actor,param1,param2)=>{
  if(actor.add(12).readU8()!==2)return;
   const x=actor.add(6).readU8(),y=actor.add(7).readU8(),side=actor.add(4).readU8();
  const occupancy=view.add(12).readPointer().add(0xC80);
  const index=x+y*mapSize[0];
  if(occupancy.add(index).readU8()===side)occupancy.add(index).writeU8(255);
  actor.add(12).writeU8(3);actor.add(30).writeU8(0);
  clear(actor,8);
   // 0x441744 compares candidate +0x08 against the retiring actor's +0x04.
   // It is not a same-side scan; +0x08 is the native mirror/pending-slot byte.
   for(let slot=0;slot<115;slot++){
    const candidate=b.add(0xB2C50+slot*36);
    if(candidate.add(8).readU8()!==side)continue;
    const mode=candidate.add(14).readU8();
    if(mode===0||mode===4){
     candidate.add(8).writeU8(0xff);
     candidate.add(14).writeU8(1);
    }
   }
  calls.push({kind:'retire',unitId:actor.readU32(),param1,param2,x,y,side});
 });
 replace(0x3FD34,'void',['pointer','int'],'thiscall',(slot,flip)=>{if(flip)set(slot,8);else clear(slot,8);});
 replace(0x3FCC9,'void',['int'],'fastcall',()=>{});
 const links=[];
 const scriptedMoves=[];
 const facingCalls=[];
 Interceptor.attach(b.add(0x59D8B),{onEnter(args){
  this.unitId=args[0].toInt32();this.mode=args[1].toInt32()&255;
 },onLeave(retval){
  const matches=[];
  for(let slot=0;slot<115;slot++){
   const p=b.add(0xB2C50+slot*36);
   if(p.readU32()===this.unitId){
    matches.push({slot,status:p.add(12).readU8(),mode:p.add(14).readU8()});
   }
  }
  links.push({unitId:this.unitId,linkMode:this.mode,result:retval.toInt32(),matches});
 }});
 Interceptor.attach(b.add(0x351DA),{onEnter(args){
  this.source=args[0].toInt32()&255;this.target=args[1].toInt32()&255;
  this.diagonal=args[2].toInt32();this.writeSource=args[3].toInt32();this.writeTarget=args[4].toInt32();
  this.position=slots=>slots.map(slot=>({slot,x:b.add(0xB2C50+slot*36+6).readU8(),y:b.add(0xB2C50+slot*36+7).readU8(),direction:b.add(0xB2C50+slot*36+15).readU8()}));
  this.before=this.position([this.source,this.target]);
 },onLeave(retval){
  facingCalls.push({source:this.source,target:this.target,diagonal:this.diagonal,writeSource:this.writeSource,writeTarget:this.writeTarget,before:this.before,after:this.position([this.source,this.target]),result:retval.toInt32()&255});
 }});
 Interceptor.flush();
 const expand=new NativeFunction(b.add(0x08BE3),'pointer',['pointer','uint16','pointer','int'],'thiscall');
 const loadItem=new NativeFunction(b.add(0x0C537),'pointer',['pointer','pointer'],'thiscall');
 const loadClass=new NativeFunction(b.add(0x093EF),'pointer',['pointer','pointer'],'thiscall');
 for(let i=0;i<512;i++)expand(b.add(0xA1B68+i*72),i,source.add(i*32),0);
 const items=buffer(data[1]);for(let i=0;i<104;i++)loadItem(b.add(0xA1140+i*25),items.add(i*25));
 let classes=buffer(data[3]);for(let i=0;i<53;i++)classes=loadClass(b.add(0xABFA0+i*27),classes);
 b.add(0xAE4E0).writeByteArray(data[4]);
 const pixels=Memory.alloc(0x3000);pixels.writeByteArray(new Uint8Array(0x3000));
 pixels.add(0x640).writeByteArray(terrain);pixels.add(0xC80).writeByteArray(new Uint8Array(mapSize[0]*mapSize[1]).fill(255));
 const view=b.add(0xAEB38);view.add(4).writeU32(0x3000);view.add(12).writePointer(pixels);view.add(16).writeU8(1);
 if(placementMark){
  const markView=b.add(0xAEB50);
  markView.add(4).writeU32(
   placementInput.masks.reduce(
    (maximum,row)=>Math.max(maximum,row.offset+row.blocked.length),0
   )
  );
  markView.add(12).writePointer(placementMark);markView.add(16).writeU8(1);
 }
 const cost=Memory.alloc(0x3000);cost.writeByteArray(new Uint8Array(0x3000));
 const costView=b.add(0xAAB68);costView.add(4).writeU32(0x3000);costView.add(12).writePointer(cost);costView.add(16).writeU8(1);
 const gate=Memory.alloc(9*0x900);gate.writeByteArray(new Uint8Array(9*0x900));
 const gateView=b.add(0xAE4C8);gateView.add(4).writeU32(9*0x900);gateView.add(12).writePointer(gate);gateView.add(16).writeU8(1);
 const tileBytes=mapSize[0]*mapSize[1]*0x900;
 const tiles=Memory.alloc(tileBytes);tiles.writeByteArray(new Uint8Array(tileBytes));
 const tileView=b.add(0xAE4A8);tileView.add(4).writeU32(tileBytes);tileView.add(12).writePointer(tiles);tileView.add(16).writeU8(1);
 b.add(0xB422C).writeU8(mapSize[0]);b.add(0xB422D).writeU8(mapSize[1]);b.add(0xB2C48).writeU32(1);
 b.add(0xB3D08).writeU8(mapId);
 b.add(0xB3D21).writeByteArray(new Uint8Array(0xFA*5).fill(0xff));
 b.add(0x92F90).writeByteArray(snapshot);
 const sceneBytes=Memory.alloc(0x20);sceneBytes.writeByteArray(new Uint8Array(0x20));
 b.add(0x92F90+0xC).writePointer(sceneBytes);
 b.add(0xAC63C).writeU8(3);b.add(0xB3D0A).writeU8(0);b.add(0xB3D18).writeU8(2);
 const initialize=new NativeFunction(b.add(0x42613),'void',['pointer','uint8'],'thiscall');
 for(let i=0;i<115;i++)initialize(b.add(0xB2C50+i*36),i);
 new NativeFunction(b.add(0x4CC85),'void',[],'mscdecl')();
 let lastOpcode=null;
 Interceptor.attach(b.add(0x109EF),{onEnter(){lastOpcode=this.context.ecx.add(12).readPointer().readU16();}});
 const input=buffer(eventFile),obj=Memory.alloc(0x2040);
 const continued=new Uint8Array(0x2040),initial=new Uint8Array(snapshot);
 continued.set(initial.subarray(0,Math.min(initial.length,continued.length)));
 obj.writeByteArray(continued);
 obj.writePointer(b.add(0x86610));obj.add(16).writeU16(65535);obj.add(20).writeS32(-1);
 obj.add(32).writePointer(input);obj.add(40).writeU32(1);obj.add(48).writeU32(10);
 const dispatches=[];
 Interceptor.attach(b.add(0x109EF),{onEnter(){
  const cursor=this.context.ecx.add(12).readPointer();
  const opcode=cursor.readU16();
  const actor0=b.add(0xB2C50);
  currentDispatch={opcode,offset:cursor.sub(input).toInt32(),runtimeMode:b.add(0xAC63C).readU8(),actor0Status:actor0.add(12).readU8(),actor0Position:[actor0.add(6).readU8(),actor0.add(7).readU8()]};
  dispatches.push(currentDispatch);
 }});
 const select=new NativeFunction(b.add(0x100A1),'uint',['pointer'],'fastcall');
 const execute=new NativeFunction(b.add(0x1084E),'int',['pointer','int','int'],'thiscall');
 const placeUnit=new NativeFunction(
   b.add(0x591A1),'int',['uint','uint8','uint8','uint8'],'mscdecl'
 );
 const initialActors=[];
 for(let i=0;i<115;i++){
  const p=b.add(0xB2C50+i*36);
  initialActors.push(Array.from(new Uint8Array(p.readByteArray(36))).map(x=>x.toString(16).padStart(2,'0')).join(''));
 }
 const selected=select(obj);let result=null,error=null,placement=null;
 const executions=[];
 try{
  if(selected){
   for(let index=0;index<1024;index++){
    result=execute(obj,1,0);
    executions.push({result,lastOpcode});
    if(result===4||result===3||result===5)break;
   }
  }
  if(placementInput){
   const slot=placementInput.slot&255;
   const actor=b.add(0xB2C50+slot*36);
   const config=b.add(0x92F90+0x2044+slot*0x40);
   const occupancyPointer=view.add(12).readPointer().add(0xC80);
   const beforeOccupancy=Array.from(
    new Uint8Array(occupancyPointer.readByteArray(mapSize[0]*mapSize[1]))
   );
   const beforeStatus=actor.add(12).readU8();
   actor.add(12).writeU8(3);
   const beforeConfig=Array.from(new Uint8Array(config.readByteArray(12)));
   capturePlacement=true;
   const placementResult=placeUnit(
    placementInput.unitId,placementInput.x,placementInput.y,
    placementInput.direction
   );
   capturePlacement=false;
   placement={
    slot,unitId:placementInput.unitId,x:placementInput.x,
    y:placementInput.y,direction:placementInput.direction,
    resourceFrame:placementInput.resourceFrame??0,
    beforeStatus,beforeConfig,beforeOccupancy,result:placementResult,
    afterStatus:actor.add(12).readU8(),
    actor:Array.from(new Uint8Array(actor.readByteArray(36))),
    afterConfig:Array.from(new Uint8Array(config.readByteArray(12)))
   };
  }
 }catch(e){error=String(e)+' lastOpcode='+lastOpcode;}
 const actors=[];
 const characters={};
 const characterRecords={};
 for(let i=0;i<115;i++){
  const p=b.add(0xB2C50+i*36);
  actors.push(Array.from(new Uint8Array(p.readByteArray(36))).map(x=>x.toString(16).padStart(2,'0')).join(''));
  const unitId=p.readU32();
  if(unitId!==0xffff&&unitId<512){
   characters[unitId]=b.add(0xA1B68+unitId*72+0x2a).readU8();
   characterRecords[unitId]=Array.from(new Uint8Array(
    b.add(0xA1B68+unitId*72).readByteArray(72)
   ));
  }
 }
 const movementStops=[];
 if(movementBudget>0){
  const stride=mapSize[0]*mapSize[1];
  const stops=new NativeFunction(
   b.add(0x37D59),'uint',['pointer','pointer'],'thiscall'
  );
  const coordinate=Memory.alloc(2);
  for(let slot=0;slot<115;slot++){
   const actor=b.add(0xB2C50+slot*36);
   const unitId=actor.readU32();
   if(unitId===0xffff||unitId>=512||actor.add(12).readU8()!==2)continue;
   const blocked=[];
   for(let index=0;index<stride;index++){
    coordinate.writeU8(index%mapSize[0]);
    coordinate.add(1).writeU8(Math.floor(index/mapSize[0]));
    if(stops(actor,coordinate)!==0)blocked.push(index);
   }
   movementStops.push({slot,unitId,blocked});
  }
 }
 const occupancyPtr=view.add(12).readPointer().add(0xC80);
 const terrainPtr=view.add(12).readPointer().add(0x640);
 const overlayRecords=Array.from(new Uint8Array(b.add(0xB3D21).readByteArray(0xFA*5)));
 const presentationTable=[];
 for(let i=0;i<7;i++)presentationTable.push(b.add(0x8E380+i*4).readU32());
 return {selected,result,error,lastOpcode,executions,dispatches,calls,links,scriptedMoves,facingCalls,presentationTable,terrainCommands,actorPositionCommands,actorPlacements,actorFlagWrites,placement,placementCalls,placementSurfaces,placementOutputs,placementTiles,placementCopies,initialActors,
  mapId:b.add(0xB3D08).readU8(),mode:b.add(0xB3D08+1).readU8(),
  actors,characters,characterRecords,
  occupancy:Array.from(new Uint8Array(occupancyPtr.readByteArray(mapSize[0]*mapSize[1]))),
  terrain:Array.from(new Uint8Array(terrainPtr.readByteArray(mapSize[0]*mapSize[1]))),
  overlayRecords,movementStops,
  stateHex:Array.from(new Uint8Array(b.add(0x92F90).readByteArray(0x4000))).map(x=>x.toString(16).padStart(2,'0')).join('')};
}};
'''


def make_event_body(nodes:list[dict]) -> bytes:
    body=encode_block({'nodes':nodes})
    predicate=struct.pack('<HH',2,5)+b'\0'+b'\0\0'
    payload=predicate+struct.pack('<H',len(body))+body
    return (
        b'EEX\0\1\2\0\0\0\0'+struct.pack('<I',14)
        +struct.pack('<HH',1,len(payload))+payload
    )


def load_scenario(number:int):
    name=f'S_{number:02d}'
    prefix=json.loads(
        (ROOT/f'data/scenarios/native-prefixes/{name}.json').read_text(
            encoding='utf-8'
        )
    )
    map_document=json.loads(
        (ROOT/'data/scenarios/native-terrain-index.json').read_text(
            encoding='utf-8-sig'
        )
    )
    native_map=map_document[str(prefix['mapId'])]
    branches=json.loads(
        (TOOL_SOURCES/f'eex-bodies/{name}.json').read_text(encoding='utf-8')
    )
    root=branches[0]
    scene_index=next(
        (index for index,node in enumerate(root['nodes'])
         if node['opcode']==39),None
    )
    if scene_index is None:raise ValueError(f'{name} has no map-scene node')
    return prefix,native_map,make_event_body(root['nodes'][scene_index+1:])


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--scenario',type=int,action='append')
    choice_group=parser.add_mutually_exclusive_group()
    choice_group.add_argument('--choice',type=int,choices=(1,2,3))
    choice_group.add_argument(
        '--choice-sequence',type=lambda value:[
            int(choice) for choice in value.split(',') if choice
        ],metavar='N,N,...'
    )
    parser.add_argument(
        '--output',type=Path,default=ROOT/'analysis/native-scenario-entry'
    )
    parser.add_argument('--placement-unit',type=int)
    parser.add_argument('--placement-slot',type=int,default=0)
    parser.add_argument('--placement-x',type=int,default=0)
    parser.add_argument('--placement-y',type=int,default=0)
    parser.add_argument('--placement-direction',type=int,default=0)
    parser.add_argument('--placement-resource',type=Path)
    parser.add_argument('--placement-resource-frame',type=int,default=0)
    parser.add_argument('--placement-native-draw',action='store_true')
    parser.add_argument('--movement-matrix',action='store_true')
    parser.add_argument('--movement-budget',type=int,default=12)
    parser.add_argument(
        '--placement-mask',type=Path,
        default=ROOT/'data/mappings/unit-terrain-masks.json'
    )
    args=parser.parse_args()
    if args.choice_sequence is not None and (
            not args.choice_sequence
            or any(choice not in (1,2,3) for choice in args.choice_sequence)):
        parser.error('--choice-sequence must contain one or more values in 1,2,3')
    choice_sequence=(
        args.choice_sequence if args.choice_sequence is not None
        else ([] if args.choice is None else [args.choice])
    )
    numbers=args.scenario or list(range(1,58))
    args.output.mkdir(parents=True,exist_ok=True)
    tables=dict(entries(NATIVE_ROOT/'Data.e5'))
    data={str(key):list(tables[key]) for key in (0,1,3,4)}
    device=frida.get_local_device()
    result_rows=[]
    for number in numbers:
        prefix,native_map,event_file=load_scenario(number)
        placement_input=None
        if args.placement_unit is not None:
            placement_input={
                'unitId':args.placement_unit,
                'slot':args.placement_slot,
                'x':args.placement_x,
                'y':args.placement_y,
                'direction':args.placement_direction,
                'resourceFrame':args.placement_resource_frame,
                'nativeDraw':args.placement_native_draw,
            }
            if args.placement_resource is not None:
                placement_input['resource']=list(
                    args.placement_resource.read_bytes()
                )
            if args.placement_native_draw:
                mask_document=json.loads(
                    args.placement_mask.read_text(encoding='utf-8')
                )
                placement_input['masks']=[
                    {
                        'offset':row['offset'],
                        'size':row['size'],
                        'blocked':row['blocked'],
                    }
                    for row in mask_document['rows']
                ]
        name=f'S_{number:02d}'
        pid=device.spawn([str(RUNTIME/'Ekd5.exe')],cwd=str(RUNTIME))
        mute=subprocess.Popen([
            'powershell','-NoProfile','-ExecutionPolicy','Bypass','-File',
            str(ROOT/'tools/mute-windows-process-audio.ps1'),
            '-ProcessId',str(pid),'-DurationSeconds','60','-LogPath',
            str(args.output/f'{name}-audio-mute.log')
        ],creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        session=None
        try:
            session=device.attach(pid)
            script=session.create_script(SCRIPT.replace(
                '__CHOICE_SEQUENCE__',json.dumps(choice_sequence)
            ))
            script.load()
            row=script.exports_sync.capture(
                data,list(bytes.fromhex(prefix['stateHex'])),
                list(native_map['terrain']['value']),
                [native_map['width'],native_map['height']],prefix['mapId'],
                list(event_file),placement_input,
                args.movement_budget if args.movement_matrix else 0
            )
            row.update(
                scenario=number,script=f'{name}.eex',
                mapWidth=native_map['width'],mapHeight=native_map['height'],
                namespace='controlled-native-post-map-opening',
                scope=(
                    'original post-map opening body and native interpreter/handlers; '
                    'native prefix snapshot, DATA tables and actual map supplied; '
                    'presentation, waits, UI and move application suppressed; '
                    'default campaign state cannot stand in for player progression'
                ),
                choiceSequence=choice_sequence
            )
            (args.output/f'{name}.json').write_text(
                json.dumps(row,ensure_ascii=False,indent=2)+'\n',
                encoding='utf-8'
            )
            result_rows.append({
                key:row[key] for key in
                ('scenario','script','selected','result','error','lastOpcode',
                 'mapId','mode')
            })
            print(json.dumps(result_rows[-1],ensure_ascii=False),flush=True)
        finally:
            if session:
                try:session.detach()
                except frida.InvalidOperationError:pass
            device.kill(pid)
            time.sleep(0.2)
            if mute.poll() is None:mute.terminate()
    (args.output/'summary.json').write_text(
        json.dumps({'rows':result_rows},indent=2)+'\n',encoding='utf-8'
    )


if __name__=='__main__':
    main()
