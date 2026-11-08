import {defineNativeFunction} from '../registry';

export interface NativePartyRecord {
  identity:number;
  available:boolean;
}

export interface NativePartySelection {
  status:boolean;
  limit:number;
  required:number;
  candidates:number[];
  selected:number[];
  requiredChoice:boolean;
  /** The native dialog is still blocking; 0x48B350 has not been written. */
  pending:boolean;
}

export type NativePartyChooser=(
  candidates:readonly number[],required:number,limit:number
)=>readonly number[]|undefined;

/** Tail writeback shared by 0x41856A after 0x45E6B3 returns. */
export function nativeWritePartyIdentityTable(
  identities:readonly number[],
  writeDword:(offset:number,value:number)=>void
):void{
  identities.forEach((identity,index)=>writeDword(index*4,identity>>>0));
  writeDword(identities.length*4,0xffff);
}

/** Original 0x409500 roster identity stored in the low 12 bits. */
export const nativePartyIdentity=defineNativeFunction(
  {address:'0x00409500',name:'FUN_00409500',evidence:'docs/native-main/pseudocode/00409500.c'},
  (firstWord:number):number=>firstWord&0xfff
);

/** Original 0x41A190 available-character predicate at record +0x2A. */
export const nativePartyAvailable=defineNativeFunction(
  {address:'0x0041A190',name:'FUN_0041a190',evidence:'docs/native-main/pseudocode/0041a190.c'},
  (record:{byte2a:number}):boolean=>record.byte2a===0
);

/**
 * Original 0x41856A party filtering and candidate construction.
 *
 * The interactive 0x45E6B3 dialog is replaced only at the returned-choice
 * boundary. Forced entries, the implicit character 0 branch, exclusion
 * ordering, availability checks, candidate ordering, and limit growth remain
 * native.
 */
export const nativeSelectParty=defineNativeFunction(
  {
    address:'0x0041856A',
    name:'FUN_0041856a',
    evidence:'docs/native-main/pseudocode/0041856a.c; docs/reverse-engineering/tool-sources/verify_native_party_selection.py'
  },
  (forced:readonly number[],excluded:readonly number[],currentLimit:number,
    records:readonly (NativePartyRecord|undefined)[],choose:NativePartyChooser,
    writeIdentity:(offset:number,value:number)=>void):NativePartySelection=>{
    const required:number[]=[];
    let slot=0;
    while(slot<5&&(excluded[slot]??0)!==0)slot++;
    if(slot===5)required.push(0);

    for(let index=0;index<5;index++){
      const value=forced[index]??65535;
      if(value===0||value===65535)continue;
      const record=records[value];
      if(record?.available)required.push(record.identity);
    }

    let limit=currentLimit;
    if(limit<required.length)limit=required.length;
    if(limit===required.length){
      nativeWritePartyIdentityTable(required,writeIdentity);
      return {
        status:required.length!==0,limit,required:required.length,
        candidates:[...required],selected:[...required],requiredChoice:false,
        pending:false
      };
    }

    const candidates=[...required];
    const seen=new Set(candidates);
    for(let identity=0;identity<512;identity++){
      const record=records[identity];
      if(!record?.available||seen.has(record.identity))continue;
      if((excluded.slice(0,5)).includes(record.identity))continue;
      candidates.push(record.identity);
    }
    const chosen=choose(candidates,required.length,limit);
    if(chosen===undefined){
      return {
        status:true,limit,required:required.length,candidates,
        selected:[],requiredChoice:true,pending:true
      };
    }
    const selected=Array.from(chosen);
    nativeWritePartyIdentityTable(selected,writeIdentity);
    return {
      status:selected.length!==0,limit,required:required.length,
      candidates,selected,requiredChoice:true,pending:false
    };
  }
);

/**
 * Original 0x415D92 opcode 74. Parameter-read status 5 is returned when the
 * leading dword is absent; the ten list words are stored as-is by the native
 * handler.
 */
export const nativeEexPartySelectionCommand=defineNativeFunction(
  {address:'0x00415D92',name:'FUN_00415d92',evidence:'docs/native-main/pseudocode/00415d92.c'},
  (values:readonly number[],currentLimit:number,
    records:readonly (NativePartyRecord|undefined)[],
    choose:NativePartyChooser,
    writeIdentity:(offset:number,value:number)=>void,
    writeForced:(offset:number,value:number)=>void=()=>{},
    writeExcluded:(offset:number,value:number)=>void=()=>{}):
    {status:1|5;selection?:NativePartySelection}=>{
    if((values[0]>>>0)===0x80000000)return {status:5};
    const forced=Array.from({length:5},(_,index)=>Number(values[index+1]??0xffff));
    const excluded=Array.from({length:5},(_,index)=>Number(values[index+6]??0xffff));
    // 0x415D92 stores the ten tag-0x38/0x39 words before entering 0x41856A.
    // These 16-bit values occupy the low halves of the two five-dword lists
    // at 0x4B09F0 and 0x4B0A04.
    for(let index=0;index<5;index++)writeForced(index*4,forced[index]!);
    for(let index=0;index<5;index++)writeExcluded(index*4,excluded[index]!);
    return {
      status:1,
      selection:nativeSelectParty(
        forced,excluded,currentLimit,records,choose,writeIdentity
      )
    };
  }
);
