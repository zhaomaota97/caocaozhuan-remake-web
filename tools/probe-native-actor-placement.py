"""Probe native 0x43F040 with the shipped S_01 terrain."""
from __future__ import annotations
import json, subprocess, sys, time
from argparse import ArgumentParser
from pathlib import Path
import frida

ROOT=Path(__file__).resolve().parents[1]
NATIVE_ROOT=ROOT.parent/'sanguozhi'
RUNTIME=NATIVE_ROOT/'analysis'/'runtime-game'
sys.path.insert(0,str(ROOT/'docs'/'reverse-engineering'/'tool-sources'))
from export_map_layouts import entries  # noqa: E402

SCRIPT=r'''
rpc.exports={run(terrain,movementTable,queries,width,height){
 const b=Process.mainModule.base,stride=width*height;
 const total=0x3000;const pixels=Memory.alloc(total);
 pixels.add(0x640).writeByteArray(terrain);
 pixels.add(0xC80).writeByteArray(new Uint8Array(stride).fill(255));
 const view=b.add(0xAEB38);
 view.add(4).writeU32(total);view.add(12).writePointer(pixels);view.add(16).writeU8(1);
 b.add(0xAE4E0).writeByteArray(movementTable);
 b.add(0xB422C).writeU8(width);b.add(0xB422D).writeU8(height);
 b.add(0xB2C48).writeU32(1);b.add(0xB3D08).writeU8(1);
 const find=new NativeFunction(b.add(0x3F040),'pointer',
   ['pointer','uint','uint'],'mscdecl');
 const rows=[];
 for(const query of queries){
   const output=Memory.alloc(2);
   const result=find(output,query.x|(query.y<<8),query.movementType);
   const x=result.readU8(),y=result.add(1).readU8();
   rows.push({...query,outX:x,outY:y});
   if(x!==0xff&&y!==0xff&&query.claimSlot!==undefined)
     pixels.add(0xC80+y*width+x).writeU8(query.claimSlot&255);
 }
 return rows;
}};
'''

def main():
 parser=ArgumentParser(description=__doc__);parser.add_argument('--json',action='store_true')
 parser.add_argument('--matrix',action='store_true');args=parser.parse_args()
 terrain=json.loads((ROOT/'data/scenarios/native-terrain-index.json').read_text(encoding='utf-8-sig'))['1']
 tables=dict(entries(NATIVE_ROOT/'Data.e5'))
 queries=[
  {'slot':0,'x':7,'y':0,'movementType':0,'claimSlot':0},
  {'slot':1,'x':0,'y':0,'movementType':3,'claimSlot':1},
  {'slot':2,'x':0,'y':0,'movementType':3,'claimSlot':2},
  {'slot':3,'x':0,'y':0,'movementType':4,'claimSlot':3},
  {'slot':4,'x':0,'y':0,'movementType':1,'claimSlot':4},
  {'slot':5,'x':0,'y':0,'movementType':1,'claimSlot':5},
  {'slot':6,'x':0,'y':0,'movementType':1,'claimSlot':6},
 ]
 if args.matrix:
  queries=[{'slot':movementType,'x':x,'y':y,'movementType':movementType}
   for x,y in ((7,0),(0,0)) for movementType in range(0x40)]
 device=frida.get_local_device();pid=device.spawn([str(RUNTIME/'Ekd5.exe')],cwd=str(RUNTIME))
 mute=subprocess.Popen(['powershell','-NoProfile','-NonInteractive','-ExecutionPolicy','Bypass','-File',
  str(ROOT/'tools/mute-windows-process-audio.ps1'),'-ProcessId',str(pid),'-IncludeProcessTree',
  '-LogPath',str(ROOT/'analysis/native-placement-audio-mute.log')],stdin=subprocess.DEVNULL,
  stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
 session=None
 try:
  session=device.attach(pid);script=session.create_script(SCRIPT);script.load()
  rows=script.exports_sync.run(list(terrain['terrain']['value']),list(tables[4]),queries,terrain['width'],terrain['height'])
  if args.json:print(json.dumps(rows))
  else:
   for row in rows:print(f"slot {row['slot']} ({row['x']},{row['y']}) move {row['movementType']} -> ({row['outX']},{row['outY']})")
 finally:
  if session:session.detach()
  try:device.kill(pid)
  except Exception:pass
  try:mute.terminate()
  except Exception:pass

if __name__=='__main__':main()
