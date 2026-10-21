import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import manifest from '../../data/mappings/native-save-headers.json';
import {
  nativeDecodeSaveHeader,nativeSaveHeaderTitle,nativeSaveSlotTitle,
  type NativeSaveHeaderManifest
} from '../../src/native/save/header';

const headers=manifest as NativeSaveHeaderManifest;

it('decodes native GBK D-partition save titles',()=>{
  const bytes=new Uint8Array(readFileSync(
    'public/assets/native-extracted/runtime-game/Sv03d.e5s'
  ));
  const battle=new Uint8Array(readFileSync(
    'public/assets/native-extracted/runtime-game/Sv03s.e5s'
  ));
  expect(nativeSaveHeaderTitle(bytes,headers.textRanges.title))
    .toBe('\u6700\u540e\u7684\u6c34\u6218');
  expect(nativeSaveSlotTitle(3,headers)).toBe('\u6700\u540e\u7684\u6c34\u6218');
  expect(nativeSaveSlotTitle(8,headers)).toBe('\u897f\u51c9\u9526\u9a6c\u8d85');
  expect(nativeSaveSlotTitle(0,headers)).toBe('');
  expect(nativeDecodeSaveHeader(bytes,battle,headers.textRanges)).toMatchObject({
    version:5,level:30,mode:4,mapId:255,
    title:'\u6700\u540e\u7684\u6c34\u6218',
    battleName:'\u6fe1\u987b\u53e3\u4e4b\u6218',turn:9
  });
});

it('rejects truncated native save title windows',()=>{
  expect(()=>nativeSaveHeaderTitle(new Uint8Array(8),[5,0x35]))
    .toThrow(RangeError);
});
