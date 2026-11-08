import {describe,expect,it} from 'vitest';
import {
  nativeEexPartySelectionCommand,nativeSelectParty,type NativePartyRecord
} from '../../src/native/script/partySelectionCommand';

const chooseFirst:Parameters<typeof nativeSelectParty>[4]=
  (candidates,_required,limit)=>candidates.slice(0,limit);

function identityWriter(words:number[]):(offset:number,value:number)=>void{
  return (offset,value)=>{
    const index=offset>>>2;
    words[index]=value>>>0;
  };
}

function records(available:number[]):NativePartyRecord[]{
  return Array.from({length:512},(_,identity)=>({
    identity,available:available.includes(identity)
  }));
}

describe('native party selection and opcode 74',()=>{
  it('matches the native forced/excluded/availability matrix',()=>{
    const cases=[
      {name:'Cao-only-automatic',available:[0,1,2,3],forced:[],excluded:[],limit:1,selected:[0],dialog:false},
      {name:'choose-more',available:[0,1,2,3],forced:[],excluded:[],limit:3,selected:[0,1,2],dialog:true},
      {name:'exclude-Cao',available:[0,1,2,3],forced:[],excluded:[0],limit:2,selected:[1,2],dialog:true},
      {name:'forced-and-unavailable',available:[0,1,2,3],forced:[2,4],excluded:[],limit:3,selected:[0,2,1],dialog:true},
      {name:'forced-overrides-excluded',available:[0,1,2,3],forced:[2],excluded:[2],limit:3,selected:[0,2,1],dialog:true},
      {name:'raise-small-limit',available:[0,1,2,3],forced:[2,3],excluded:[],limit:1,selected:[0,2,3],dialog:false},
      {name:'duplicate-forced',available:[0,1,2,3],forced:[2,2],excluded:[],limit:1,selected:[0,2,2],dialog:false},
      {name:'implicit-Cao-availability',available:[1,2],forced:[],excluded:[],limit:1,selected:[0],dialog:false},
      {name:'empty-after-exclusions',available:[0],forced:[],excluded:[0],limit:1,selected:[],dialog:true}
    ];
    for(const row of cases){
      const padded=(values:number[])=>[
        ...values,...Array.from({length:5-values.length},()=>65535)
      ];
      const result=nativeSelectParty(
        padded(row.forced),padded(row.excluded),row.limit,
        records(row.available),chooseFirst,()=>{}
      );
      expect(result.selected,row.name).toEqual(row.selected);
      expect(result.requiredChoice,row.name).toBe(row.dialog);
    }
  });

  it('preserves opcode-74 parameter reads and forced list ordering',()=>{
    const input=[0,65535,65535,65535,65535,65535,65535,65535,65535,65535,65535];
    const forced:number[]=[],excluded:number[]=[];
    expect(nativeEexPartySelectionCommand(
      input,1,records([0,1]),chooseFirst,()=>{},
      identityWriter(forced),identityWriter(excluded)
    )).toMatchObject({
      status:1,selection:{selected:[0],limit:1,requiredChoice:false}
    });
    expect(forced).toEqual(Array(5).fill(0xffff));
    expect(excluded).toEqual(Array(5).fill(0xffff));
    expect(nativeEexPartySelectionCommand(
      [0x80000000],1,records([0]),chooseFirst,()=>{}
    )).toEqual({status:5});
  });

  it('writes the 0x48B350 identity table and terminal FFFF',()=>{
    const words:number[]=[];
    nativeSelectParty(
      [2,65535,65535,65535,65535],[65535,65535,65535,65535,65535],
      1,records([0,1,2]),chooseFirst,identityWriter(words)
    );
    expect(words).toEqual([0,2,0xffff]);
    words.length=0;
    nativeSelectParty(
      [65535,65535,65535,65535,65535],
      [0,65535,65535,65535,65535],
      1,records([]),chooseFirst,identityWriter(words)
    );
    expect(words).toEqual([0xffff]);
  });

  it('leaves the identity table untouched while the native dialog blocks',()=>{
    const writes:Array<[number,number]>=[];
    const result=nativeEexPartySelectionCommand(
      [0,65535,65535,65535,65535,65535,65535,65535,65535,65535,65535],
      3,records([0,1,2]),()=>undefined,
      (offset,value)=>writes.push([offset,value])
    );
    expect(result.status).toBe(1);
    expect(result.selection).toMatchObject({
      requiredChoice:true,pending:true,selected:[],candidates:[0,1,2]
    });
    expect(writes).toEqual([]);
  });
});
