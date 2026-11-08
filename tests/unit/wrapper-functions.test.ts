import {expect,it} from 'vitest';
import {
  nativeCloseAndDeleteFile,nativeCopyBattleMessageBlock,
  nativeCopyStrategyMessageBlock,nativeReadInterpreterWord,
  nativeReadResourceWord426bb6,nativeSetRuntimeModeByte,
  nativeUpdateInterpreterRow,nativeInitializeObjectIdentity,
  nativeQueryObjectClass,nativeFormatObjectUnitName,
  nativeReadActorResource,nativeReadCharacterContainerResource,
  nativeCharacterAttackTargetShape,nativeWriteProgressBar,
  nativeInitializeFourObjectFields,nativeClearCharacterStatusByte,
  nativeDestroyImageList,nativeDestroyGlobalImageList,
  nativeDestroyImageListSequence40b5c2,
  nativeDestroyResourceSequence40b583,nativeLoadIconImageList,
  nativeLoadIconLibrary,nativeLoadIconLibraryRecord,
  nativeLoadMgcIconList,nativeLoadMaskedMgcIconList,
  nativeLoadItemIconList,nativeLoadMaskedItemIconList,
  nativeLoadCommandIconList,nativeDestroyPalette,
  nativeCreatePalette40b3ac,nativeSelectPalette40b540,
  nativeLoadIconImageListRecord40b127,nativeGetIcon40b38b,
  nativeDrawStoredIcon40b75f,nativeGetIconSize40b7eb,
  nativeGetRecordIcon40b80c,nativeInitializeMgcMaskedIcons40b60e,
  nativeInitializeItemIcons40b65a,nativeInitializeItemMaskedIcons40b6a6,
  nativeInitializeCommandIcons40b6f2,nativeDestroyPalette40b8e0
} from '../../src/native/functions/wrapperFunctions';

it('sets the fixed runtime-mode byte and reads resource words',()=>{
  const runtime={bytes:new Uint8Array(4)};
  nativeSetRuntimeModeByte(runtime,3);
  expect(runtime.bytes[0]).toBe(3);
  expect(nativeReadResourceWord426bb6(0x10002,{
    resourceWord:offset=>{expect(offset).toBe(2);return 0x12345;}
  })).toBe(0x2345);
});

it('selects only valid 200-byte message blocks and offsets',()=>{
  const calls:string[]=[];
  const host={messageBlock:(index:number)=>{
    calls.push(`block:${index}`);return new Uint8Array(200).fill(index&255);
  }};
  const output=new Uint8Array(201);
  nativeCopyBattleMessageBlock(output,1,host);
  expect(calls).toEqual(['block:251']);
  expect(output[200]).toBe(0);
  calls.length=0;
  nativeCopyBattleMessageBlock(output,0x3b,host);
  nativeCopyStrategyMessageBlock(output,0x1a,host);
  expect(calls).toEqual([]);
  nativeCopyStrategyMessageBlock(output,1,host);
  expect(calls).toEqual(['block:651']);
});

it('preserves interpreter row and little-endian byte-pair reads',()=>{
  const record={bytes:new Uint8Array(0x50)};
  const view=new DataView(record.bytes.buffer);
  view.setInt32(4,1,true);
  view.setInt32(0x20,0x400030,true);
  view.setInt32(0x30,4,true);
  view.setInt32(0x38,77,true);
  view.setInt32(0x0c,0x400040,true);
  record.bytes[0x40]=0x34;record.bytes[0x41]=0x12;
  expect(nativeReadInterpreterWord(record,0)).toBe(0x1234);
  nativeUpdateInterpreterRow(record);
  expect(view.getInt32(8,true)).toBe(0);
  expect(view.getInt32(0x0c,true)).toBe(0x400030+77);
});

it('closes the handle before deleting the file',()=>{
  const calls:string[]=[];
  nativeCloseAndDeleteFile({handle:7},0x1234,{
    closeHandle:(handle)=>{calls.push(`close:${handle}`);return true;},
    deleteFile:(path)=>calls.push(`delete:${path.toString(16)}`)
  });
  expect(calls).toEqual(['close:7','delete:1234']);
});

it('initializes object identity and resolves character records',()=>{
  const calls:number[]=[];
  expect(nativeInitializeObjectIdentity(0x1000,address=>{
    calls.push(address);return address;
  })).toBe(0x1000);
  expect(calls).toEqual([0x1019]);
  const character={bytes:new Uint8Array(0x48)};
  character.bytes.set([0x41,0x42,0x43,0x44],8);
  character.bytes[0x2b]=9;
  const object={bytes:Uint8Array.of(3,0,0,0)};
  const host={characterRecord:(index:number)=>{
    expect(index).toBe(3);return character;
  }};
  nativeQueryObjectClass(object,host);
  expect([...nativeFormatObjectUnitName(object,host)])
    .toEqual([0x41,0x42,0x43,0x44]);
  expect([...character.bytes.slice(0x37,0x3b)])
    .toEqual([0x41,0x42,0x43,0x44]);
});

it('rejects actor resource indexes at 0x73 and forwards lower indexes',()=>{
  const source=new Uint8Array(0x11d);
  source[0x10]=0x41;
  const header=0x110;
  source[header]=0;source[header+1]=0;source[header+2]=0;source[header+3]=1;
  source[header+4]=0;source[header+5]=0;source[header+6]=0;source[header+7]=1;
  source[header+8]=0;source[header+9]=0;source[header+10]=1;source[header+11]=0x1c;
  source[0x11c]=0x41;
  const container={bytes:source,dictionary:source.slice(0x10,0x110)};
  const destination=new Uint8Array(1);
  expect(nativeReadActorResource(container,0x73,destination)).toBe(0);
  expect(destination[0]).toBe(0);
  expect(nativeReadCharacterContainerResource(container,0,destination)).toBe(1);
  expect(destination[0]).toBe(0x41);
});

it('preserves attack-shape and character status wrappers',()=>{
  const object={bytes:Uint8Array.of(3,0,0,0)};
  const character={bytes:new Uint8Array(0x48)};
  character.bytes[0x2b]=0x10;
  const host={
    characterRecord:()=>character,
    hasPlusEquipment:()=>true,
    plusValue:()=>5
  };
  expect(nativeCharacterAttackTargetShape(object,host)).toBe(1);
  character.bytes[0x2b]=0x20;
  expect(nativeCharacterAttackTargetShape(object,host)).toBe(5);
  character.bytes[0x2a]=7;
  expect(nativeClearCharacterStatusByte(object,host)).toBe(0xff);
  expect(character.bytes[0x2a]).toBe(0xff);
  expect(nativeClearCharacterStatusByte(object,host)).toBe(0xff);
});

it('writes progress and initializes four object identity fields',()=>{
  const progress:string[]=[];
  nativeWriteProgressBar(
    {bytes:Uint8Array.of(0,0,4,10)},
    {setProgress:(current,maximum)=>progress.push(`${current}:${maximum}`)}
  );
  expect(progress).toEqual(['5:10']);
  const identities:number[]=[];
  expect(nativeInitializeFourObjectFields(0x1000,address=>{
    identities.push(address);return address;
  })).toBe(0x1000);
  expect(identities).toEqual([0x1044,0x1046,0x1054,0x2b86]);
});

it('destroys only nonzero image-list handles',()=>{
  const destroyed:number[]=[];
  const host={destroyImageList:(handle:number)=>destroyed.push(handle)};
  nativeDestroyImageList({bytes:Uint8Array.of(0,0,0,0)},host);
  expect(destroyed).toEqual([]);
  nativeDestroyImageList({bytes:Uint8Array.of(7,0,0,0)},host);
  expect(destroyed).toEqual([7]);
});

it('preserves fixed global image/resource teardown order',()=>{
  const calls:string[]=[];
  const records=new Map<number,{bytes:Uint8Array}>([
    [0x492e0c,{bytes:Uint8Array.of(9,0,0,0)}]
  ]);
  const host={
    record:(address:number)=>records.get(address)!,
    destroyImageList:(handle:number)=>calls.push(`destroy:${handle}`),
    invoke:(address:string)=>{calls.push(`invoke:${address}`);return 0;}
  };
  nativeDestroyGlobalImageList(host);
  nativeDestroyImageListSequence40b5c2(host);
  nativeDestroyResourceSequence40b583(host);
  expect(calls).toEqual([
    'destroy:9','invoke:40b5d1','invoke:40b5ed',
    'invoke:40b592','invoke:40b5a1'
  ]);
});

function iconHost(events:string[]){
  const records=new Map<number,{bytes:Uint8Array}>([
    [0x492e0c,{bytes:new Uint8Array(4)}],
    [0x492e10,{bytes:new Uint8Array(4)}],
    [0x492e14,{bytes:new Uint8Array(4)}],
    [0x492e18,{bytes:new Uint8Array(4)}],
    [0x492e1c,{bytes:new Uint8Array(4)}]
  ]);
  return{
    resolveLibraryName:(pointer:number)=>{
      events.push(`name:${pointer.toString(16)}`);return `lib-${pointer.toString(16)}`;
    },
    loadLibrary:(name:string)=>{events.push(`load:${name}`);return 7;},
    freeLibrary:(handle:number)=>events.push(`free:${handle}`),
    createImageList:(record:any,size:number,mask:number,count:number)=>{
      events.push(`create:${size}:${mask}:${count}`);return 9;
    },
    destroyImageList:(handle:number)=>events.push(`destroy:${handle}`),
    addImage:(handle:number,_library:number,id:number,mask:number,size:number)=>
      events.push(`add:${handle}:${id}:${mask}:${size}`),
    reportImageListFailure:()=>events.push('failure'),
    record:(address:number)=>records.get(address)!,
    call:(address:string)=>{
      events.push(`call:${address}`);return 0;
    },
    appendCallback:(callback:number)=>{
      events.push(`callback:${callback.toString(16)}`);return true;
    }
  };
}

it('implements the 0x40B19E icon resource id formulas',()=>{
  const events:string[]=[];
  nativeLoadIconImageList(
    {bytes:new Uint8Array(4)},7,3,1,0,100,iconHost(events)
  );
  expect(events).toEqual([
    'create:16:1:3','add:9:100:1:16','add:9:102:1:16','add:9:104:1:16'
  ]);
  events.length=0;
  nativeLoadIconImageList(
    {bytes:new Uint8Array(4)},7,2,1,0x10,0x10,iconHost(events)
  );
  expect(events.slice(1)).toEqual(['add:9:16:1:16','add:9:17:1:16']);
});

it('loads the five fixed DLL ImageList resources in order',()=>{
  const cases:[((host:any)=>void),string,number,number,number,number][]=[
    [nativeLoadMgcIconList,'48b1b0',0x1f,0,0,0],
    [nativeLoadMaskedMgcIconList,'48b1bc',0x1f,1,1,1],
    [nativeLoadItemIconList,'48b1c8',0x69,1,0,1],
    [nativeLoadMaskedItemIconList,'48b1d8',0x69,1,1,1],
    [nativeLoadCommandIconList,'48b1e8',4,1,0x10,0x10]
  ];
  for(const [run,address,count,mask,size,start] of cases){
    const events:string[]=[];const host=iconHost(events);
    const record={bytes:new Uint8Array(4)};
    nativeLoadIconLibraryRecord(record,parseInt(address,16),count,mask,size,start,host);
    expect(events[0]).toBe(`name:${address}`);
    expect(events[1]).toBe(`load:lib-${address}`);
    expect(events).toContain('free:7');
    run(host);
  }
});

it('returns the native receiver from 0x40B127',()=>{
  const events:string[]=[];
  const record={bytes:new Uint8Array(4)};
  expect(nativeLoadIconImageListRecord40b127(
    record,7,2,1,0,100,iconHost(events)
  )).toBe(record);
  expect(events).toEqual([
    'create:16:1:2','add:9:100:1:16','add:9:102:1:16'
  ]);
});

it('preserves 0x40B38B/75F/7EB/80C ImageList accessors',()=>{
  const events:string[]=[];
  const host={
    getIcon:(list:number,index:number,flags:number)=>
      events.push(`icon:${list}:${index}:${flags}`),
    drawIcon:(
      list:number,index:number,dc:unknown,x:number,y:number,flags:number
    )=>events.push(`draw:${list}:${index}:${String(dc)}:${x}:${y}:${flags}`),
    getIconSize:(list:number)=>{
      events.push(`size:${list}`);return {width:17,height:19};
    }
  };
  nativeGetIcon40b38b({imageList:9},3,6,host);
  nativeDrawStoredIcon40b75f({imageList:9,index:4},'dc',7,8,host);
  const output={width:0,height:0};
  nativeGetIconSize40b7eb({imageList:9},output,host);
  nativeGetRecordIcon40b80c({imageList:9,index:5},host);
  expect(events).toEqual([
    'icon:9:3:6','draw:9:4:dc:7:8:0','size:9','icon:9:5:0'
  ]);
  expect(output).toEqual({width:17,height:19});
});

it('preserves the four 0x40B60E/65A/6A6/6F2 wrapper call orders',()=>{
  const cases:[((host:any)=>void),string,string][]=[
    [nativeInitializeMgcMaskedIcons40b60e,'48b1bc','40b64b'],
    [nativeInitializeItemIcons40b65a,'48b1c8','40b697'],
    [nativeInitializeItemMaskedIcons40b6a6,'48b1d8','40b6e3'],
    [nativeInitializeCommandIcons40b6f2,'48b1e8','40b72f']
  ];
  for(const [run,address,target] of cases){
    const events:string[]=[];
    run(iconHost(events));
    expect(events[0]).toBe(`name:${address}`);
    expect(events.at(-1)).toBe(`callback:${target}`);
  }
});

it('destroys and clears nonzero palette handles',()=>{
  const record={bytes:Uint8Array.of(7,0,0,0)};
  const destroyed:number[]=[];
  nativeDestroyPalette(record,{
    destroyPalette:handle=>destroyed.push(handle),
    colorDepth:()=>8,paletteBytes:()=>[],createPalette:()=>0,
    selectPalette:()=>{},realizePalette:()=>{}
  });
  expect(destroyed).toEqual([7]);
  expect([...record.bytes]).toEqual([0,0,0,0]);
});

it('routes 0x40B8E0 through the native palette destroyer',()=>{
  const record={bytes:Uint8Array.of(7,0,0,0)};
  const destroyed:number[]=[];
  nativeDestroyPalette40b8e0(record,{
    destroyPalette:handle=>destroyed.push(handle),
    colorDepth:()=>8,paletteBytes:()=>[],createPalette:()=>0,
    selectPalette:()=>{},realizePalette:()=>{}
  });
  expect(destroyed).toEqual([7]);
  expect([...record.bytes]).toEqual([0,0,0,0]);
});

it('builds both native palette branches and selects in order',()=>{
  const events:string[]=[];let depth=8;
  const host={
    destroyPalette:(handle:number)=>events.push(`destroy:${handle}`),
    colorDepth:()=>depth,
    paletteBytes:()=>Uint8Array.from({length:768},(_,index)=>index%16),
    createPalette:(entries:Uint8Array,version:number,count:number)=>{
      events.push(`create:${version}:${count}:${entries[4]}:${entries[5]}:${entries[6]}:${entries[7]}`);
      return 11;
    },
    selectPalette:(dc:number,handle:number,background:number)=>
      events.push(`select:${dc}:${handle}:${background}`),
    realizePalette:(dc:number)=>events.push(`realize:${dc}`)
  };
  const record={bytes:new Uint8Array(4)};
  expect(nativeCreatePalette40b3ac(record,host)).toBe(11);
  expect(events[0]).toBe('create:768:256:1:0:0:2');
  depth=16;events.length=0;
  nativeSelectPalette40b540(record,3,1,host);
  expect(events).toEqual(['select:3:11:1','realize:3']);
  events.length=0;record.bytes.fill(0);
  nativeSelectPalette40b540(record,4,0,host);
  expect(events[0]).toBe('create:768:256:48:64:80:0');
  expect(events.slice(-2)).toEqual(['select:4:11:0','realize:4']);
});
