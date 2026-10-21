import {defineNativeFunction} from '../registry';

/** Original 0x47FAE7 state advance. */
export const nativeRngNext=defineNativeFunction(
  {address:'0x0047FAE7',name:'FUN_0047FAE7',evidence:'tests/fixtures/native-rng.json'},
  (state:number)=>(Math.imul(state>>>0,0x41c64e6d)+0x3039)>>>0
);

/** Original 0x47FB13 / 0x47FB32 public draws. */
export class NativeGameRng {
  state:number;
  constructor(seed:number){this.state=seed>>>0;}
  draw():number{
    this.state=nativeRngNext(this.state);
    return (this.state>>>16)&0x7fff;
  }
  bounded(bound:number):number{return bound>1?this.draw()%bound:0;}
  chance(percent:number):boolean{return this.bounded(100)<percent;}
}

/** Original 0x47FB13 bounded draw; bounds of zero or one return zero. */
export const nativeRandomBounded=defineNativeFunction(
  {
    address:'0x0047FB13',
    name:'FUN_0047fb13',
    evidence:'docs/native-main/pseudocode/0047fb13.c'
  },
  (rng:NativeGameRng,bound:number):number=>rng.bounded(bound>>>0)
);

/** Original 0x47FB32 percentage draw. */
export const nativeRandomChance=defineNativeFunction(
  {
    address:'0x0047FB32',
    name:'FUN_0047fb32',
    evidence:'docs/native-main/pseudocode/0047fb32.c'
  },
  (rng:NativeGameRng,percent:number):boolean=>
    nativeRandomBounded(rng,100)<(percent>>>0)
);

