import {defineNativeFunction} from '../registry';

export const nativePaletteColorIndex=defineNativeFunction(
  {address:'0x0042FB10',name:'FUN_0042fb10',evidence:'docs/reverse-engineering/actor-status-color.md'},
  (color:ArrayLike<number>,palette:ArrayLike<number>):number=>{
    let dominant=0,maximum=0;
    for(let channel=0;channel<3;channel++)if(color[channel]!>maximum){maximum=color[channel]!;dominant=channel;}
    let result=0,bestMaximum=65535,bestTotal=65535;
    for(let index=10;index<246;index++){
      let differenceMaximum=0,total=0,candidateDominant=0,candidateMaximum=0;
      for(let channel=0;channel<3;channel++){
        const value=palette[index*3+channel],difference=Math.abs(color[channel]!-value);
        differenceMaximum=Math.max(differenceMaximum,difference);total+=difference;
        if(value>candidateMaximum){candidateMaximum=value;candidateDominant=channel;}
      }
      if(differenceMaximum<=bestMaximum&&total<=bestTotal&&dominant===candidateDominant){result=index;bestMaximum=differenceMaximum;bestTotal=total;}
    }
    return result;
  }
);

export const nativeBuildPaletteLookup=defineNativeFunction(
  {address:'0x0042FCC6',name:'FUN_0042fcc6',evidence:'docs/reverse-engineering/actor-status-color.md'},
  (palette:ArrayLike<number>):Uint8Array=>{
    if(palette.length!==768)throw new RangeError('Native palette must contain 768 bytes');
    const lookup=new Uint8Array(4096);
    for(let a=0;a<16;a++)for(let b=0;b<16;b++)for(let c=0;c<16;c++)lookup[a*256+b*16+c]=nativePaletteColorIndex([a,b,c],palette);
    return lookup;
  }
);

export const nativeStatusColorPixel=defineNativeFunction(
  {address:'0x0043053E',name:'FUN_0043053e',evidence:'docs/reverse-engineering/actor-status-color.md'},
  (
    index:number,palette:ArrayLike<number>,lookup:ArrayLike<number>,
    param4=8,param5=4,param6=4
  ):number=>{
    if(index===0)return 0;
    const adjust=(value:number,parameter:number)=>{
      const amount=parameter&255;
      return amount<8?Math.max(0,value-(7-amount)*2)
        :Math.min(15,value+(amount*2-14));
    };
    const a=adjust(palette[index*3]??0,param6);
    const b=adjust(palette[index*3+1]??0,param4);
    const c=adjust(palette[index*3+2]??0,param5);
    return lookup[a*256+b*16+c]!;
  }
);

export const nativeDarkenedColorPixel=defineNativeFunction(
  {address:'0x00430480',name:'FUN_00430480',evidence:'docs/reverse-engineering/acted-darkening.md'},
  (index:number,amount:number,palette:ArrayLike<number>,lookup:ArrayLike<number>):number=>{
    if(index===0)return 0;
    return lookup[Math.max(0,palette[index*3]!-amount)*256+Math.max(0,palette[index*3+1]!-amount)*16+Math.max(0,palette[index*3+2]!-amount)]!;
  }
);

/** Original 0x4303C0 indexed palette flash; transparency is preserved. */
export const nativeFlashColorPixel=defineNativeFunction(
  {
    address:'0x004303C0',name:'FUN_004303c0',
    evidence:'docs/native-main/pseudocode/004303c0.c'
  },
  (index:number,strength:number,palette:ArrayLike<number>,lookup:ArrayLike<number>):number=>{
    if(index===0)return 0;
    const amount=strength&255;
    const a=Math.min(15,(palette[index*3]??0)+amount);
    const b=Math.min(15,(palette[index*3+1]??0)+amount);
    const c=Math.min(15,(palette[index*3+2]??0)+amount);
    return lookup[a*256+b*16+c]!;
  }
);
