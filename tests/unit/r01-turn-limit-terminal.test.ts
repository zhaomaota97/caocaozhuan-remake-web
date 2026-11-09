import {expect,it} from 'vitest';
import {readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';

it('pins the native R_01 turn-limit terminal instead of a turn-21 state',()=>{
  const directory='analysis/live-startup-20261109-080827';
  const states=readdirSync(directory)
    .filter(file=>/^post-player-(?:followup-)?(?:\d+-)?command-109-state\.bin$/.test(file))
    .filter(file=>!file.includes('-snapshot-'))
    .map(file=>{
      const bytes=readFileSync(join(directory,file));
      return{
        file,state:bytes[1]!,turnIndex:bytes[2]!,turnLimit:bytes[3]!
      };
    })
    .sort((first,second)=>first.turnIndex-second.turnIndex);
  expect(states.map(row=>row.turnIndex)).toEqual(
    Array.from({length:20},(_,index)=>index+1)
  );
  expect(states.slice(0,-1).every(row=>row.state===0)).toBe(true);
  expect(states.at(-1)).toMatchObject({
    file:'post-player-followup-19-command-109-state.bin',
    state:3,turnIndex:20,turnLimit:20
  });
  expect(states.every(row=>row.turnLimit===20)).toBe(true);
});
