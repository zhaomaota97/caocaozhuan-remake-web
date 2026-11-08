import {readFileSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const functionIndex=JSON.parse(readFileSync(
  join(root,'data/native/function-index.json'),'utf8'
));
const entries=functionIndex.functions
  .filter(entry=>entry.name.startsWith('Unwind@'))
  .map(entry=>({
    address:entry.address,
    target:entry.callees?.[0]
  }));
if(entries.some(entry=>!entry.target)){
  throw new Error('Native unwind entry is missing a cleanup target');
}

function parseOffset(text){
  return text.startsWith('-0x')
    ?-Number.parseInt(text.slice(3),16)
    :Number.parseInt(text,10);
}

function parseArgument(text){
  const value=text.trim();
  if(!value)return[];
  let match;
  match=/^(?:\([^)]*\))?\(unaff_EBP \+ (-0x[0-9a-fA-F]+|-?[0-9]+)\)$/.exec(value);
  if(match)return[{kind:'frame-address',offset:parseOffset(match[1])}];
  match=/^unaff_EBP \+ (-0x[0-9a-fA-F]+|-?[0-9]+)$/.exec(value);
  if(match)return[{kind:'frame-address',offset:parseOffset(match[1])}];
  match=/^\*\([^)]*\)+\(unaff_EBP \+ (-0x[0-9a-fA-F]+|-?[0-9]+)\)$/.exec(value);
  if(match)return[{kind:'frame-dword',offset:parseOffset(match[1]),add:0}];
  match=/^(?:\([^)]*\))?\(\*\(int \*\)\(unaff_EBP \+ (-0x[0-9a-fA-F]+|-?[0-9]+)\) \+ (0x[0-9a-fA-F]+|[0-9]+)\)$/.exec(value);
  if(match)return[{
    kind:'frame-dword',offset:parseOffset(match[1]),
    add:Number.parseInt(match[2],match[2].startsWith('0x')?16:10)
  }];
  match=/^\*\(int \*\)\(unaff_EBP \+ (-0x[0-9a-fA-F]+|-?[0-9]+)\) \+ (0x[0-9a-fA-F]+|[0-9]+)$/.exec(value);
  if(match)return[{
    kind:'frame-dword',offset:parseOffset(match[1]),
    add:Number.parseInt(match[2],match[2].startsWith('0x')?16:10)
  }];
  throw new Error(`Unrecognized native unwind argument: ${value}`);
}

const output=entries.map(entry=>{
  const file=join(
    root,'docs/native-main/pseudocode',`${entry.address.slice(2).toLowerCase()}.c`
  );
  const text=readFileSync(file,'utf8');
  let argument='';
  const call=/FUN_[0-9a-fA-F]+\(([^;]*)\);/.exec(text);
  if(call)argument=call[1];
  else{
    const destructor=/(?:what|CMiniDockFrameWnd::~CMiniDockFrameWnd|~<>)\s*\(([^;]*)\);/.exec(text);
    if(!destructor)throw new Error(`Missing native unwind call at ${entry.address}`);
    argument=destructor[1];
  }
  return{
    address:entry.address.toLowerCase(),
    target:entry.target.toLowerCase(),
    args:parseArgument(argument),
    evidence:`docs/native-main/pseudocode/${entry.address.slice(2).toLowerCase()}.c`
  };
});

writeFileSync(
  join(root,'data/native/seh-unwind-arguments.json'),
  `${JSON.stringify({
    source:'docs/native-main/pseudocode/00485*.c',
    count:output.length,
    entries:output
  },null,2)}\n`
);
console.log(`Native unwind table: ${output.length}/${entries.length}.`);
