import {expect,it} from 'vitest';
import {
  NATIVE_TERRAIN_COLUMN_LABELS,nativePaintTerrainRow,
  nativeInitializeTerrainOverview46c53b,
  nativeTerrainColumnWidth,type NativeTerrainPaintHost
} from '../../src/native/functions/terrainOverview';

function movementRecords(
  costs:readonly number[]
):NativeTerrainPaintHost['movementRecord']{
  const records=new Map<number,{bytes:Uint8Array}>();
  for(let type=0;type<13;type++){
    const bytes=new Uint8Array(0x3c);
    bytes.fill(costs[type]??0xff,0x1e);
    bytes[2]=9;
    records.set(type,{bytes});
  }
  return type=>records.get(type)!;
}

function effectRecords():NativeTerrainPaintHost['effectRecord']{
  const addresses=[0x004af4c0,0x004af61e,0x004af8da,0x004af77c];
  return address=>({
    bytes:Uint8Array.from(
      {length:0x46},
      (_,index)=>index===0x10?addresses.indexOf(address):0
    )
  });
}

it('keeps the native terrain column labels and width rules',()=>{
  expect(NATIVE_TERRAIN_COLUMN_LABELS).toEqual([
    '\u5730\u5f62','\u541b\u4e3b','\u6b65\u5175','\u5f13\u5175',
    '\u9a91\u5175','\u5f13\u9a91','\u70ae\u8f66','\u6b66\u672f',
    '\u8d3c\u5175','\u7b56\u58eb','\u98ce\u6c34','\u9053\u58eb',
    '\u9a91\u7b56','\u821e\u5a18'
  ]);
  expect(nativeTerrainColumnWidth(0,()=>10)).toBe(105);
  expect(nativeTerrainColumnWidth(1,()=>10)).toBe(20);
});

it('paints the terrain icon, name and adaptation symbols',()=>{
  const cells:Array<{column:number;text:string;left:number}>=[];
  const icons:Array<{id:number;left:number;top:number}>=[];
  const host:NativeTerrainPaintHost={
    rowRect:()=>({left:0,top:0,right:1000,bottom:48}),
    beginRow:()=>{},
    columnWidth:()=>40,
    columnFormat:()=>0,
    columnType:column=>column-1,
    movementRecord:movementRecords([
      2,1,1,2,2,2,1,1,1,2,2,2,1
    ]),
    effectRecord:effectRecords(),
    drawTerrainIcon:(id,rect)=>icons.push({
      id,left:rect.left,top:rect.top
    }),
    drawTerrainMarker:()=>{},
    drawCell:(column,text,rect)=>{
      cells.push({column,text,left:rect.left});
    }
  };
  nativePaintTerrainRow({
    terrainId:2,name:'\u6811\u6797'
  },host);
  expect(icons).toEqual([{id:2,left:1,top:0}]);
  expect(cells[0]).toEqual({column:0,text:'\u6811\u6797',left:53});
  expect(cells.slice(1).map(cell=>cell.text)).toEqual(Array(13).fill('\u25b3'));
  expect(cells.slice(1).map(cell=>cell.left)).toEqual(
    Array.from({length:13},(_,index)=>45+index*40)
  );
});

it('formats impassable terrain as the native double dash',()=>{
  const cells:Array<{
    text:string;color:number|undefined;font:unknown
  }>=[];
  nativePaintTerrainRow({
    terrainId:5,name:'\u5ca9\u5c71'
  },{
    rowRect:()=>({left:0,top:0,right:1000,bottom:48}),
    beginRow:()=>{},
    columnWidth:()=>40,
    columnFormat:()=>0,
    columnType:column=>column-1,
    movementRecord:movementRecords(Array(13).fill(255)),
    effectRecord:effectRecords(),
    drawTerrainIcon:()=>{},
    drawTerrainMarker:()=>{},
    drawCell:(_column,text,_rect,style)=>cells.push({
      text,color:style.color,font:style.font
    })
  });
  expect(cells.slice(1).map(cell=>cell.text)).toEqual(Array(13).fill('--'));
  expect(cells[1]).toEqual({
    text:'--',color:0x100001e,
    font:{pointSize:9,weight:700,charSet:0x86,face:'\u5b8b\u4f53'}
  });
});

it('draws native terrain markers in predicate and 17-pixel step order',()=>{
  const markers:Array<{index:number;left:number;top:number}>=[];
  nativePaintTerrainRow({
    terrainId:8,name:'\u6cbc\u6cfd'
  },{
    rowRect:()=>({left:0,top:0,right:1000,bottom:48}),
    beginRow:()=>{},
    columnWidth:()=>40,
    columnFormat:()=>0,
    columnType:column=>column-1,
    movementRecord:movementRecords(Array(13).fill(1)),
    effectRecord:effectRecords(),
    drawTerrainIcon:()=>{},
    drawTerrainMarker:(index,rect)=>markers.push({
      index,left:rect.left,top:rect.top
    }),
    drawCell:()=>{}
  });
  expect(markers).toEqual([
    {index:0,left:50,top:32},
    {index:1,left:67,top:32},
    {index:3,left:84,top:32}
  ]);
});

it('initializes 0x46C53B columns, MapAtr icons and item scan',()=>{
  const calls:unknown[][]=[];
  const state={
    listWindow:'list',columnCount:14,
    imageList:null as unknown,imageListReferenceCount:0
  };
  nativeInitializeTerrainOverview46c53b(state,{
    configureColumns:(
      _state:unknown,count:number,columns:readonly number[]
    )=>calls.push(['columns',count,[...columns]]),
    columnLabel:(index:number)=>Uint8Array.of(0x30+index,0),
    columnType:(index:number)=>index,
    sendMessage:(
      _window:unknown,message:number,wParam:number,lParam:unknown
    )=>{
      calls.push(['send',message,wParam,lParam]);return 0;
    },
    createImageList:()=> 'images',
    loadMapLibrary:()=> 'library',
    createBitmap:(_library:unknown,id:number)=>`bitmap-${id}`,
    addImage:(_images:unknown,bitmap:unknown,_mask:unknown)=>{
      calls.push(['add',bitmap]);return 0;
    },
    destroyBitmap:(bitmap:unknown)=>calls.push(['destroy',bitmap]),
    freeLibrary:(library:unknown)=>calls.push(['free',library]),
    currentItemCount:()=>3,
    call:(address:string,...args:unknown[])=>{
      calls.push([address,...args]);return 0;
    }
  });
  expect(calls[0]).toEqual([
    'columns',14,Array.from({length:14},(_,index)=>index-1)
  ]);
  expect(calls.filter(([type])=>type==='add')).toHaveLength(28);
  expect(calls).toContainEqual(['free','library']);
  expect(calls).toContainEqual(['send',0x1003,1,'images']);
  expect(calls.filter(([address])=>address==='463d83')).toHaveLength(28);
  expect(calls.at(-1)).toEqual(['4640cd',state]);
});
