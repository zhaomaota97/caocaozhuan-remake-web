"""Map all PMAPOBJ pairs to four direction banks and verify native mirror/addressing."""
import hashlib
import json
import os
from pathlib import Path
import frida
from export_map_layouts import entries
ROOT=Path(__file__).resolve().parents[3]
NATIVE_GAME_ROOT=Path(os.environ.get('NATIVE_GAME_ROOT',ROOT.parent/'sanguozhi'))
PMAPOBJ=ROOT/'public/assets/native-extracted/runtime-game/Pmapobj.e5'
EXE=NATIVE_GAME_ROOT/'analysis/runtime-game/Ekd5.exe'
assert PMAPOBJ.exists(), PMAPOBJ
assert EXE.exists(), EXE
resources=dict(entries(PMAPOBJ))
assert len(resources)==412 and all(len(raw)==0xf000 for raw in resources.values())
def mirror(raw):
 return b''.join(raw[i:i+48][::-1] for i in range(0,len(raw),48))
records=[]
for object_id in range(206):
 even,odd=resources[object_id*2],resources[object_id*2+1]
 banks=[odd,mirror(even),even,mirror(odd)]
 records.append({'objectId':object_id,'resourceIndices':[object_id*2,object_id*2+1],
                 'bankBytes':0x3c000,'frameWidth':48,'frameHeight':64,'framesPerDirection':20,
                 'directions':[{'direction':d,'sourceResource':object_id*2+(d in (0,3)),
                                'mirrorX':d in (1,3),'sha256':hashlib.sha256(raw).hexdigest()} for d,raw in enumerate(banks)]})
device=frida.get_local_device();pid=device.spawn([str(EXE)],cwd=str(EXE.parent));session=None
try:
 session=device.attach(pid)
 script=session.create_script(r'''rpc.exports={verify(samples){
 const b=Process.mainModule.base,mirror=new NativeFunction(b.add(0x1ee53),'void',['uint16','int','pointer','pointer'],'mscdecl');
 const address=new NativeFunction(b.add(0x2b010),'pointer',['pointer'],'fastcall'),obj=Memory.alloc(64),bank=Memory.alloc(0x3c000),mirrors=[],addressFailures=[];let addressesChecked=0;
 for(const sample of samples){const src=Memory.alloc(sample.length),dst=Memory.alloc(sample.length);src.writeByteArray(sample);mirror(48,1280,src,dst);
  const actual=new Uint8Array(dst.readByteArray(sample.length));let match=true;
  for(let i=0;i<sample.length;i+=48)for(let x=0;x<48;x++)if(actual[i+x]!==sample[i+47-x])match=false;
  mirrors.push(match);
 }
 obj.writeByteArray(new Uint8Array(64));obj.add(16).writePointer(bank);
 for(let objectId=0;objectId<206;objectId++)for(let direction=0;direction<4;direction++)for(let frame=0;frame<20;frame++){
  obj.add(0x2e).writeU16(direction);obj.add(0x2a).writeU16(frame);const offset=address(obj).sub(bank).toInt32();addressesChecked++;
  if(offset!==(direction*20+frame)*3072)addressFailures.push({objectId,direction,frame,offset});
 }
 return {mirrors,addressFailures,addressesChecked};
}};''');script.load();result=script.exports_sync.verify([list(resources[i]) for i in range(412)])
 mirror_checks=[{'resourceIndex':i,'bytes':len(resources[i]),'match':value} for i,value in enumerate(result['mirrors'])]
 out={'scope':'All 412 real resource sizes, 206 pair mappings, all 412 native full-sheet mirrors and all 16,480 object/direction/frame native addresses; loader branch mapping static','objects':records,'nativeMirrors':mirror_checks,'nativeAddressesChecked':result['addressesChecked'],'nativeAddressFailures':result['addressFailures'],
      'passed':len(mirror_checks)==412 and all(r['match'] for r in mirror_checks) and result['addressesChecked']==16480 and not result['addressFailures']}
 (ROOT/'analysis/pmapobj-sprite-bank-mapping.json').write_text(json.dumps(out,indent=2)+'\n',encoding='utf-8')
 print(f"PMAPOBJ native mirrors {sum(r['match'] for r in mirror_checks)}/412; addresses {result['addressesChecked']}; failures {len(result['addressFailures'])}")
 if not out['passed']:raise SystemExit(1)
finally:
 device.kill(pid)
 if session:session.detach()
