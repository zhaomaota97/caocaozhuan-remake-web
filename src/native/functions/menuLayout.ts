import {defineNativeFunction} from '../registry';

export interface NativeMenuLayoutState {
  bytes:Uint8Array;
  entries:readonly Uint8Array[];
  arrayPointer:unknown;
}

export interface NativeMenuLayoutHost {
  call(address:string,...args:unknown[]):unknown;
}

function entryLength(entry:Uint8Array):number{
  let length=0;
  while(length<entry.length&&entry[length]!==0)length++;
  return length;
}

/**
 * Original 0x42F890 dynamic menu layout record initializer.
 *
 * The native vector storage at record +8 is initialized as 0x18 objects of
 * 0x0C bytes. Entries are measured in bytes, the widest entry width is capped
 * to at least eight columns, and the selected count is clamped to the actual
 * non-null entry count. Twelve caller bytes are copied to +0x128.
 */
export const nativeInitializeMenuLayout42f890=defineNativeFunction(
  {
    address:'0x0042F890',name:'FUN_0042f890',
    evidence:
      'docs/native-main/pseudocode/0042f890.c; vector allocation and callback ' +
      'storage remain a host construction adapter'
  },
  (
    state:NativeMenuLayoutState,entries:readonly Uint8Array[],
    caption:Uint8Array|undefined,widthValue:number,countValue:number,
    host:NativeMenuLayoutHost
  ):NativeMenuLayoutState=>{
    if(state.bytes.length<0x134){
      throw new RangeError('Native menu layout record is truncated');
    }
    host.call(
      '481440',state.bytes.subarray(8),0x18,0x0c,'42fa40'
    );
    state.entries=entries;
    state.arrayPointer=entries;

    let count=0;
    const initialWidth=widthValue&0xff;
    let width=initialWidth;
    while(entries[count]!==undefined){
      const length=entryLength(entries[count]!);
      if(length<width)width=initialWidth;
      else width=length;
      count=(count+1)&0xff;
    }
    const selected=((countValue&0xff)<=count)
      ?countValue&0xff
      :count;
    state.bytes[0]=selected;
    state.bytes[1]=width<9?8:width;
    if(caption===undefined){
      state.bytes.fill(0,0x128,0x134);
    }else{
      if(caption.length<0x0c){
        throw new RangeError('Native menu caption is truncated');
      }
      state.bytes.set(caption.subarray(0,0x0c),0x128);
    }
    return state;
  }
);

export interface NativeMenuSelectionHost {
  call(address:string,...args:unknown[]):number;
}

function stringByteLength(value:Uint8Array):number{
  let length=0;
  while(length<value.length&&value[length]!==0)length++;
  return length;
}

/**
 * Original 0x42E4B9 generic native menu selection controller.
 *
 * The optional 0x80 scroll mode and 0x20 persistent-index mode are preserved,
 * including row-strip hit testing, highlighted-row restore/capture order,
 * scrollbar selection, click/cancel exits and the final `-1` sentinel.
 */
export const nativeSelectMenu42e4b9=defineNativeFunction(
  {
    address:'0x0042E4B9',name:'FUN_0042e4b9',
    evidence:
      'docs/native-main/pseudocode/0042e4b9.c; window messages, indexed ' +
      'surfaces, text rasterization and timers remain host adapters'
  },
  (
    xValue:number,yValue:number,entries:readonly Uint8Array[],
    visibleCountValue:number,flagsValue:number,
    caption:Uint8Array|undefined,initialWidthValue:number,
    persistentIndex:Uint8Array|undefined,host:NativeMenuSelectionHost
  ):number=>{
      host.call('42c557');
    const flags=flagsValue>>>0;
    const scrollMode=(flags&0x80)!==0;
    let initialIndex=persistentIndex&&(flags&0x20)!==0
      ?persistentIndex[0]??0
      :0;
    let count=0;
    let width=initialWidthValue&0xff;
    while(entries[count]!==undefined){
      const length=stringByteLength(entries[count]!);
      if(length<width)width=initialWidthValue&0xff;
      else width=length;
      count=(count+1)&0xff;
    }
    if(width<9)width=8;
    const textWidth=width+(scrollMode?2:0);
    let visibleCount=visibleCountValue&0xff;
    let scrollRows=false;
    if(!scrollMode){
      if(count<=visibleCount)visibleCount=count;
    }else if(visibleCount<count){
      scrollRows=true;
    }else{
      visibleCount=count;
    }

    const record={
      bytes:new Uint8Array(0x134),
      entries,
      arrayPointer:entries
    };
    nativeInitializeMenuLayout42f890(
      record,entries,caption,textWidth,visibleCount,host
    );
    const rowHeight=0x14;
    let height=(
      Math.trunc(
        ((Math.imul(visibleCount,rowHeight)+0x1f)&~0xf)/0x30
      )+1
    )*0x30;
    let x=xValue|0;
    if(x<0x10)x=0x10;
    if(0x277<x+textWidth*8+0x30){
      x=0x278-(textWidth*8+0x30);
    }
    let y=yValue|0;
    if(y<0x30)y=0x30;
    host.call('40b922');
    host.call('42b81b',0);
    const widthCells=Math.trunc((textWidth*8+0x10)/0x30)+1;
    if((flags&0x40)===0){
      host.call(
        '4735bb',0x004b6930,x,y,widthCells*0x30,height,0
      );
      const capture=host.call('47fa40','4ae4c8',0,0,4);
      host.call(
        '47e251',x+8,y+8,textWidth<<3,visibleCount*rowHeight,capture
      );
    }else{
      host.call(
        '473202',x,y,widthCells*0x30,height,0,0
      );
    }
    const rowTop=(
      (((height-0x10)-rowHeight*visibleCount)>>1)+8
    )|0;
    const rightStrip=x+textWidth*8+0x10;
    const view={
      bytes:new Uint8Array(0x18)
    };
    host.call(
      '42f810',view,x>>3,y+rowTop,
      visibleCount*rowHeight,visibleCount,count
    );
    if(scrollRows){
      if(persistentIndex&&(flags&0x20)!==0){
        host.call('473a5b',view,initialIndex);
      }
      host.call('4736ec',view);
    }
    if(!scrollMode){
      host.call(
        '4740e5',record,(x>>3)+1,y+rowTop,rowHeight,0
      );
    }else{
      host.call('40ed36',0x00492f38,4);
      host.call('40ec84',0x00492f38,0xac);
      host.call('40ecbc',0x00492f38,0);
      drawMenuRows(
        x,y,rowTop,textWidth,visibleCount,initialIndex,
        entries,host
      );
    }
    host.call('426066',0x00497fb0);
    host.call('42c600');

    let highlighted=0xfffe;
    let suppressHighlight=false;
    let selectionChanged=false;
    const finish=():number=>{
      host.call('42c600');
      if((flags&0x40)===0)host.call('473623',0x004b6930);
      if(persistentIndex&&(flags&0x20)!==0){
        persistentIndex[0]=initialIndex&0xff;
      }
      const result=highlighted===0xfffe
        ?-1
        :((initialIndex+highlighted)<<24)>>24;
      host.call('42b510');
      host.call('42fa20',record);
      return result;
    };

    while(true){
      host.call('47eac4');
      let selected=highlighted;
      if(!scrollMode){
        host.call('42b81b',0);
        if(host.call('425c0d',0x00497fb0)===1){
          const row=host.call('4741df',record)&0xff;
          if(row!==0xff){
            highlighted=row;
            return finish();
          }
          if(
            host.call('474237',record)===0
            &&(flags&1)===0
          ){
            highlighted=0xfffe;
            return finish();
          }
        }
      }else{
        host.call('425bc2',0x00497fb0);
        let cursorX=host.call('425c26',0x00497fb0)|0;
        let cursorY=host.call('425c37',0x00497fb0)|0;
        let inRow=false;
        if(
          cursorX<x||rightStrip<=cursorX
          ||cursorY<y+rowTop
          ||y+rowTop+visibleCount*rowHeight<=cursorY
        ){
          selected=0xfffe;
          if(
            rightStrip<=cursorX&&cursorX<rightStrip+0x10
            &&y+rowTop<=cursorY
            &&cursorY<y+rowTop+visibleCount*rowHeight
          ){
            inRow=true;
          }
        }else{
          selected=Math.trunc(
            ((cursorY-y)-rowTop)/rowHeight
          );
        }
        if(highlighted!==selected){
          if(highlighted!==0xfffe){
            if(suppressHighlight){
              suppressHighlight=false;
            }else{
              host.call('47cae3',0);
              const restore=host.call('40e090','4af490');
              host.call(
                '47e09b',x+8,y+highlighted*rowHeight+rowTop,
                textWidth<<3,rowHeight,restore
              );
            }
          }
          if(selected!==0xfffe){
            const capture=host.call('40e090','4af490');
            host.call(
              '47e251',x+8,y+selected*rowHeight+rowTop,
              textWidth<<3,rowHeight,capture
            );
            host.call(
              '41e6a3',x+0xc,y+selected*rowHeight+rowTop,
              textWidth*8-8,rowHeight,1,0x3a
            );
          }
          host.call('426066',0x00497fb0);
          highlighted=selected;
        }
        if(host.call('425c0d',0x00497fb0)===1){
          suppressHighlight=false;
          if(scrollRows){
            const next=host.call('47371d',view)&0xff;
            if(next!==initialIndex){
              selectionChanged=true;
              initialIndex=next;
            }
          }
          host.call('425bc2',0x00497fb0);
          cursorX=host.call('425c26',0x00497fb0)|0;
          cursorY=host.call('425c37',0x00497fb0)|0;
          if(
            cursorX<x||rightStrip<=cursorX
            ||cursorY<y+rowTop
            ||y+rowTop+visibleCount*rowHeight<=cursorY
          ){
            selected=0xff;
          }
          if(selectionChanged){
            suppressHighlight=true;
            highlighted=0xff;
            selected=0xff;
            host.call('41e5db');
            const base=host.call('47fa40','4ae4c8',0,0,4);
            host.call(
              '47e09b',x+8,y+rowTop,
              textWidth<<3,visibleCount*rowHeight,base
            );
            host.call('40ec84',0x00492f38,0xac);
            drawMenuRows(
              x,y,rowTop,textWidth,visibleCount,initialIndex,
              entries,host
            );
            host.call('41e5f6');
            host.call('426066',0x00497fb0);
            selectionChanged=false;
            host.call('42c600');
          }
          if(
            (
              selected!==0xfffe
              &&selected!==0xff
              &&!suppressHighlight
            )||!inRow
          ){
            highlighted=selected;
            return finish();
          }
        }
      }
      if(
        host.call('425c0d',0x00497fb0)===2
        &&(flags&1)===0
      ){
        highlighted=0xfffe;
        return finish();
      }
    }
  }
);

function drawMenuRows(
  x:number,y:number,rowTop:number,textWidth:number,
  visibleCount:number,initialIndex:number,
  entries:readonly Uint8Array[],host:NativeMenuSelectionHost
):void{
  for(let row=0;row<visibleCount;row++){
    const entry=entries[(row+initialIndex)&0xff];
    if(!entry)break;
    const length=host.call('47fc5a',entry);
    host.call(
      'MoveToXY',0x00492f38,
      (x>>3)+1+((textWidth-length)>>1),
      y+row*0x14+2+rowTop
    );
    host.call('40faa0',entry);
  }
}
