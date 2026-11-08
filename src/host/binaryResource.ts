/**
 * Load a native binary asset. Vite serves the SPA entry document for missing
 * paths, so HTTP status alone is insufficient proof that bytes are valid.
 */
export async function loadBinaryResource(
  src:string
):Promise<Uint8Array|undefined>{
  const response=await fetch(src);
  if(!response.ok)return undefined;
  const contentType=response.headers.get('content-type')??'';
  if(/text\/html|application\/xhtml\+xml/i.test(contentType))return undefined;
  const bytes=new Uint8Array(await response.arrayBuffer());
  let prefix='';
  for(let index=0;index<Math.min(bytes.length,32);index++){
    prefix+=String.fromCharCode(bytes[index]!);
  }
  if(/^\s*<!doctype\s+html|^\s*<html/i.test(prefix))return undefined;
  return bytes;
}
