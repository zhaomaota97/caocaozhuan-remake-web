import {NATIVE_SOUND_NONE,type NativeSoundHost} from '../native/functions/sound';

export class BrowserNativeSoundHost implements NativeSoundHost {
  private context?:AudioContext;
  private buffers=new Map<number,AudioBuffer>();
  private source?:AudioBufferSourceNode;
  private activeId=NATIVE_SOUND_NONE;

  resume(){
    this.context??=new AudioContext();
    void this.context.resume();
  }

  async prepare(ids:number[]){
    this.context??=new AudioContext();
    await Promise.all(ids.map(id=>this.load(id)));
  }

  stop():void{
    this.source?.stop();
    this.source=undefined;
    this.activeId=NATIVE_SOUND_NONE;
  }

  playNoStop(id:number):boolean{
    if(this.activeId===id&&this.source)return false;
    return this.start(id);
  }

  play(id:number):boolean{
    this.stop();
    return this.start(id);
  }

  wait(_ticks:number):void{}

  private start(id:number):boolean{
    const context=this.context;
    if(!context)return false;
    const buffer=this.buffers.get(id);
    if(!buffer){void this.load(id);return false;}
    this.stop();
    const source=context.createBufferSource();
    source.buffer=buffer;
    source.connect(context.destination);
    source.onended=()=>{if(this.source===source)this.source=undefined;};
    this.source=source;
    this.activeId=id;
    source.start();
    return true;
  }

  private async load(id:number){
    const context=this.context;
    if(!context)return;
    const response=await fetch(`/assets/audio/native/se${String(id).padStart(2,'0')}.wav`);
    if(!response.ok)return;
    this.buffers.set(id,await context.decodeAudioData(await response.arrayBuffer()));
  }
}

