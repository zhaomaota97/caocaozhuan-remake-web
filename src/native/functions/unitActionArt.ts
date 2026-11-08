export interface NativeUnitActionFrameSpec {
  kind:'spc'|'mov'|'atk';
  frame:number;
  mirrored?:boolean;
}

/**
 * Resource-frame sink for native 0x45137C calls emitted by 0x45778F.
 * Offsets, row-mirrored compositions and frame identities are evidenced by
 * analysis/live-startup-20261102-045258 source-buffer FNV hashes and the
 * action-10 native crop. The mirrored flag describes 0x41EE53 output, not an
 * additional facing transform.
 */
export function nativeUnitActionFrameSpec(
  action:number,surfaceOffset:number,callIndex=0,direction=0
):NativeUnitActionFrameSpec|undefined{
  const actionByte=action&0xff,offset=surfaceOffset>>>0;
  if(actionByte===1)return{kind:'spc',frame:4};
  if(actionByte===2){
    // 0x45778F case 2; live slots 0/directions 0..3 matched [1,2,0,2],
    // with 0x41EE53 applied only to direction 1.
    return{
      kind:'spc',frame:[1,2,0,2][direction&3]!,
      mirrored:(direction&3)===1
    };
  }
  if(actionByte===3)return{kind:'spc',frame:3};
  if(actionByte===4)return{kind:'mov',frame:9};
  if(actionByte===5&&offset===0)return{kind:'atk',frame:0};
  if((actionByte===6||actionByte===7)&&offset%0x1000===0){
    const frame=Math.trunc(offset/0x1000);
    return frame<4?{kind:'atk',frame}:undefined;
  }
  if(actionByte===8){
    const firstPass={
      0:{kind:'mov',frame:4,mirrored:true},
      0x900:{kind:'mov',frame:5,mirrored:true},
      0x1200:{kind:'mov',frame:4,mirrored:false},
      0x1b00:{kind:'mov',frame:5,mirrored:false}
    } as const;
    const secondPass={
      0:{kind:'mov',frame:2,mirrored:false},
      0x900:{kind:'mov',frame:3,mirrored:false},
      0x1200:{kind:'mov',frame:0,mirrored:false},
      0x1b00:{kind:'mov',frame:1,mirrored:false}
    } as const;
    const pass=(callIndex>>>0)>=8?secondPass:firstPass;
    return pass[offset as keyof typeof pass];
  }
  if(actionByte===9){
    if(offset===0x4000)return{kind:'mov',frame:9};
    if(offset===0x4900)return{kind:'mov',frame:10};
  }
  if(actionByte===10)return{kind:'spc',frame:3};
  if(actionByte===11){
    const spec={
      0:{kind:'mov',frame:6,mirrored:false},
      0x1000:{kind:'mov',frame:8,mirrored:false},
      0x2000:{kind:'mov',frame:7,mirrored:false},
      0x3000:{kind:'mov',frame:8,mirrored:true},
      0x4000:{kind:'spc',frame:4,mirrored:false}
    } as const;
    return spec[offset as keyof typeof spec];
  }
  if(actionByte===12){
    const spec={
      0:{kind:'mov',frame:6,mirrored:false},
      0x1000:{kind:'mov',frame:8,mirrored:false},
      0x2000:{kind:'mov',frame:7,mirrored:false},
      0x3000:{kind:'mov',frame:8,mirrored:true}
    } as const;
    return spec[offset as keyof typeof spec];
  }
  return undefined;
}
