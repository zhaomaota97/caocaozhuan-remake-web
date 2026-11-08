import {describe,expect,it} from 'vitest';
import {nativeEexCharacterStateCommand} from '../../src/native/script/characterCommands';

describe('native character-state command',()=>{
  it('preserves the level/class branch order',()=>{
    const calls:string[]=[];
    const host={call:(address:string,...args:number[]):number=>{
      calls.push(`${address}:${args.join(',')}`);
      if(address==='41a190')return 0;
      if(address==='40c14f')return 20;
      if(address==='47fa89')return 22;
      if(address==='406610')return 1;
      return 0;
    },characterRecord:()=>({bytes:new Uint8Array(0x48)})};
    nativeEexCharacterStateCommand(0,0,2,host);
    expect(calls).toEqual([
      '41a190:0','40c14f:','47fa89:20,2,50','41b51e:4766560,0,0',
      '41b606:0,0,0','406610:0','40e010:0,0','4073b8:0,22,0',
      '40dff0:0,2','407fe7:0,0,1','407fe7:0,1,1','40dfb0:0,0'
    ]);
  });

  it('preserves equipment removal and common-table writes',()=>{
    const calls:string[]=[];
    const host={call:(address:string,...args:number[]):number=>{
      calls.push(`${address}:${args.join(',')}`);
      if(address==='41a190')return 1;
      return 0;
    },characterRecord:()=>{
      const bytes=new Uint8Array(0x48);
      bytes.set([0x33,0x22,0x11],0x2e);
      bytes.set([0x33,0x22,0x11],0x31);
      bytes.set([0x33,0x22,0x11],0x34);
      return {bytes};
    }};
    nativeEexCharacterStateCommand(3,0xff,0,host);
    expect(calls).toEqual([
      '41a190:3','407dc4:3,0','407dc4:3,1','407dc4:3,2',
      '40d910:4917104,1122867','40d910:4917104,1122867',
      '40d910:4917104,1122867','40dfb0:3,255'
    ]);
  });
});
