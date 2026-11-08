"""Run the original target-list probe with native windows forced hidden.

The original probe spawns Ekd5.exe through Frida. This wrapper injects a
ShowWindow/ShowWindowAsync interceptor into the generated agent before the
probe is resumed, so probing does not take focus or display a foreground game
window. Gameplay logic and the original probe's output are unchanged.
"""
from __future__ import annotations

import os
import sys
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
ORIGINAL_GAME=ROOT.parent/'sanguozhi'
PROBE=ORIGINAL_GAME/'tools'/'verify_native_target_candidates.py'

HOOK='''
 for(const exportName of ['ShowWindow','ShowWindowAsync']){
  try{
   const fn=Module.getGlobalExportByName(exportName);
   Interceptor.attach(fn,{onEnter(args){args[1]=ptr(0);}});
  }catch(_){}
 }
'''

def main() -> None:
    if not PROBE.exists():
        raise SystemExit(f'Original target probe not found: {PROBE}')
    source=PROBE.read_text(encoding='utf-8')
    if os.environ.get('TARGET_SUPPRESS_OVERLAY')=='1':
        marker='generate(a,a.add(6),shape,flags,0);'
        count=source.count(marker)
        if count!=2:
            raise SystemExit(
                'Target generate call markers changed; expected 2, '
                f'found {count}.'
            )
        source=source.replace(
            marker,
            'generate(a,a.add(6),shape,flags|0x80,0);'
        )
    marker='Process.setExceptionHandler(e=>{send({exception:e.type,pc:e.context.pc.toString()});return false;});'
    if marker not in source:
        raise SystemExit('Target probe callback marker changed; review before running.')
    patched=source.replace(marker,marker+HOOK,1)
    sys.path.insert(0,str(PROBE.parent))
    namespace={
        '__name__':'__main__',
        '__file__':str(PROBE),
        '__package__':None,
    }
    exec(compile(patched,str(PROBE),'exec'),namespace)

if __name__=='__main__':
    main()
