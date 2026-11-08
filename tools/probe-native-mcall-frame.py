'''Capture native 0x43030E constant-blend frame 20 for Mcall05.e5.'''
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

import frida


ROOT=Path(__file__).resolve().parents[1]
TOOL_SOURCES=ROOT/'docs'/'reverse-engineering'/'tool-sources'
sys.path.insert(0,str(TOOL_SOURCES))
from extract_e5 import decode

DEFAULT_EXE=ROOT.parent/'sanguozhi'/'analysis'/'runtime-game'/'Ekd5.exe'
DEFAULT_MCALL=ROOT/'public'/'assets'/'native-extracted'/'runtime-game'/'Mcall05.e5'
DEFAULT_SPALET=ROOT/'public'/'assets'/'native-extracted'/'runtime-game'/'Spalet.e5'
DEFAULT_LAYOUT=ROOT/'data'/'mappings'/'mcall-layouts.json'
DEFAULT_OUTPUT=ROOT/'docs'/'reverse-engineering'/'native-mcall-frame.json'

FRIDA_SCRIPT=r'''
const keep=[];
function replace(rva,ret,args,abi,callback){
  const value=new NativeCallback(callback,ret,args,abi);
  keep.push(value);Interceptor.replace(Process.mainModule.base.add(rva),value);
}
function hash(memory,length){
  const bytes=new Uint8Array(memory.readByteArray(length));
  let value=2166136261;
  for(const byte of bytes)value=Math.imul(value^byte,16777619);
  return value>>>0;
}
function rgbHash(memory,length,palette){
  const indices=new Uint8Array(memory.readByteArray(length));
  let value=2166136261;
  for(const index of indices){
    for(const channel of [palette[index*3+1]*16,palette[index*3+2]*16,palette[index*3]*16]){
      value=Math.imul(value^channel,16777619);
    }
  }
  return value>>>0;
}
rpc.exports={
  capture(sourceBytes,backgroundBytes,paletteBytes,width,height,opacity,invert,strength){
    const base=Process.mainModule.base;
    const palette=Memory.alloc(paletteBytes.length);
    palette.writeByteArray(Uint8Array.from(paletteBytes));
    base.add(0x97770).writeByteArray(Uint8Array.from(paletteBytes));
    const build=new NativeFunction(base.add(0x2fcc6),'void',['pointer'],'mscdecl');
    build(base.add(0x97770));
    replace(0x7d1f1,'void',['uint32','uint32','uint32'],'mscdecl',()=>{});
    replace(0x7e09b,'void',['pointer','pointer','uint32','int','pointer'],
      'mscdecl',()=>{});
    Interceptor.flush();
    const source=Memory.alloc(sourceBytes.length);
    const background=Memory.alloc(backgroundBytes.length);
    const output=Memory.alloc(width*height);
    source.writeByteArray(Uint8Array.from(sourceBytes));
    background.writeByteArray(Uint8Array.from(backgroundBytes));
    const blend=new NativeFunction(base.add(0x3030e),'void',
      ['pointer','pointer','uint32','int','pointer','pointer','pointer',
       'uint32','uint8','int','pointer','uint8'],'mscdecl');
    blend(ptr(100),ptr(200),width,height,source,background,output,4,
      opacity,invert,palette,strength);
    return {
      sourceHash:hash(source,width*height),
      backgroundHash:hash(background,width*height),
      lookupHash:hash(base.add(0xb1b28),4096),
      outputHash:hash(output,width*height),
      outputRgbHash:rgbHash(output,width*height,Uint8Array.from(paletteBytes))
    };
  }
};
'''


def e5_entry(path:Path,wanted:int)->bytes:
    data=path.read_bytes()
    if data[:4]!=b'Ls12':
        raise ValueError(f'{path.name}: invalid Ls12 magic')
    first=int.from_bytes(data[0x118:0x11c],'big')
    for index in range((first-0x110)//12):
        offset=0x110+index*12
        compressed=int.from_bytes(data[offset:offset+4],'big')
        size=int.from_bytes(data[offset+4:offset+8],'big')
        source=int.from_bytes(data[offset+8:offset+12],'big')
        if index==wanted:
            return decode(data,source,compressed,size)
    raise IndexError(f'{path.name}: resource {wanted} is missing')


def fnv(data:bytes)->int:
    value=2166136261
    for byte in data:
        value=((value^byte)*16777619)&0xffffffff
    return value


def rgb_hash(indices:bytes,palette:list[int])->int:
    output=bytearray()
    for index in indices:
        output.extend((
            palette[index*3+1]*16,
            palette[index*3+2]*16,
            palette[index*3]*16
        ))
    return fnv(bytes(output))


def main()->int:
    parser=argparse.ArgumentParser()
    parser.add_argument('--exe',type=Path,default=DEFAULT_EXE)
    parser.add_argument('--mcall',type=Path,default=DEFAULT_MCALL)
    parser.add_argument('--spalet',type=Path,default=DEFAULT_SPALET)
    parser.add_argument('--layout',type=Path,default=DEFAULT_LAYOUT)
    parser.add_argument('--frame',type=int,default=20)
    parser.add_argument('--palette-entry',type=int,default=31)
    parser.add_argument('--output',type=Path,default=DEFAULT_OUTPUT)
    args=parser.parse_args()
    exe=args.exe.resolve()
    if not exe.is_file():
        raise FileNotFoundError(exe)
    raw=args.mcall.resolve().read_bytes()
    layouts=json.loads(args.layout.resolve().read_text(encoding='utf-8'))
    layout=next(row for row in layouts if row['file']==args.mcall.name)
    event=layout['timeline'][args.frame]
    width,height=layout['width'],layout['height']
    pixel_count=width*height
    image_offset=layout['image_offsets'][event['image']]
    source=raw[image_offset:image_offset+pixel_count]
    if len(source)!=pixel_count:
        raise ValueError('native MCall source frame is truncated')
    previous=e5_entry(args.spalet.resolve(),args.palette_entry)
    palette=[value>>4 for value in previous.ljust(768,b'\0')[:768]]
    background=bytes((index*13+61)&255 for index in range(pixel_count))

    device=frida.get_local_device()
    pid=device.spawn([str(exe)],cwd=str(exe.parent))
    session=None
    try:
        session=device.attach(pid)
        script=session.create_script(FRIDA_SCRIPT)
        script.load()
        capture=script.exports_sync.capture(
            list(source),list(background),palette,width,height,
            event['mask_or_blend'],0,event['strength']
        )
        failures=[]
        if capture['sourceHash']!=fnv(source):
            failures.append('source buffer hash differs')
        if capture['backgroundHash']!=fnv(background):
            failures.append('background buffer hash differs')
        report={
            'nativeEntry':'0x43030E',
            'nativeBlend':'0x42FD5A',
            'resource':{
                'file':args.mcall.name,'frame':args.frame,
                'image':event['image'],'palette':event['palette'],
                'opacity':event['mask_or_blend'],'invert':0,
                'strength':event['strength'],'maskMode':event['mask_mode'],
                'width':width,'height':height,
                'spaletEntry':args.palette_entry,
            },
            'palette':palette,
            'backgroundFormula':'(index * 13 + 61) & 255',
            'capture':capture,
            'failures':failures,
        }
        args.output.parent.mkdir(parents=True,exist_ok=True)
        args.output.write_text(json.dumps(report,indent=2)+'\n',encoding='utf-8')
        indexed_hash=capture['outputHash']
        rgb_output_hash=capture['outputRgbHash']
        print(f'Native MCall frame {args.frame}: '
            f'indexed={indexed_hash} rgb={rgb_output_hash} '
            f'{len(failures)} failures')
        return 1 if failures else 0
    finally:
        if session is not None:
            session.detach()
        device.kill(pid)


if __name__=='__main__':
    raise SystemExit(main())
