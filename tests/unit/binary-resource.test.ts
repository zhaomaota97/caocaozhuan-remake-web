import {afterEach,describe,expect,it,vi} from 'vitest';
import {loadBinaryResource} from '../../src/host/binaryResource';

function response(
  bytes:Uint8Array,contentType:string,ok=true
):Response{
  return{
    ok,
    headers:{get:()=>contentType},
    arrayBuffer:async()=>bytes.buffer
  } as unknown as Response;
}

describe('strict binary resource loading',()=>{
  afterEach(()=>vi.unstubAllGlobals());

  it('returns native bytes for a binary response',async()=>{
    vi.stubGlobal('fetch',vi.fn(async()=>response(
      Uint8Array.of(0x45,0x45,0x58,0),'application/octet-stream'
    )));
    await expect(loadBinaryResource('/native.eex')).resolves.toEqual(
      Uint8Array.of(0x45,0x45,0x58,0)
    );
  });

  it('rejects SPA HTML by content type',async()=>{
    vi.stubGlobal('fetch',vi.fn(async()=>response(
      new TextEncoder().encode('<!doctype html>'),'text/html; charset=utf-8'
    )));
    await expect(loadBinaryResource('/missing.eex')).resolves.toBeUndefined();
  });

  it('rejects HTML even when the response type is not declared',async()=>{
    vi.stubGlobal('fetch',vi.fn(async()=>response(
      new TextEncoder().encode('  <html><body>fallback</body></html>'),
      'application/octet-stream'
    )));
    await expect(loadBinaryResource('/missing.bin')).resolves.toBeUndefined();
  });

  it('rejects non-success responses',async()=>{
    vi.stubGlobal('fetch',vi.fn(async()=>response(
      Uint8Array.of(1),'application/octet-stream',false
    )));
    await expect(loadBinaryResource('/missing.bin')).resolves.toBeUndefined();
  });
});
