import {
  NATIVE_SOUND_NONE,nativeSoundFile,type NativeMusicHost,type NativeSoundHost
} from '../native/functions/sound';

export class BrowserNativeSoundHost implements NativeSoundHost,NativeMusicHost {
  private readonly hardMuted:boolean;
  private context?:AudioContext;
  private buffers=new Map<number,AudioBuffer>();
  private effectBuffers=new Map<number,AudioBuffer>();
  private source?:AudioBufferSourceNode;
  private effectSource?:AudioBufferSourceNode;
  private music?:HTMLAudioElement;
  private musicPlayRequested=false;
  private musicPausedByHost=false;
  private activeId=NATIVE_SOUND_NONE;
  private effectsEnabled=true;
  private musicEnabled=true;

  constructor(hardMuted=false){
    this.hardMuted=hardMuted;
    this.effectsEnabled=!hardMuted;
    this.musicEnabled=!hardMuted;
  }

  resume(){
    if(this.hardMuted)return;
    this.context??=new AudioContext();
    void this.context.resume();
    if(this.musicPlayRequested&&this.music?.paused){
      void this.music.play().catch(()=>{});
    }
  }

  async prepare(ids:number[]){
    if(this.hardMuted)return;
    this.context??=new AudioContext();
    await Promise.all(ids.map(id=>this.load(id)));
  }

  hasPrepared(id:number){
    return this.buffers.has(id);
  }

  stop():void{
    this.source?.stop();
    this.source=undefined;
    this.effectSource?.stop();
    this.effectSource=undefined;
    this.activeId=NATIVE_SOUND_NONE;
  }

  setEffectsEnabled(enabled:boolean):void{
    this.effectsEnabled=!this.hardMuted&&enabled;
    if(!this.effectsEnabled)this.stop();
  }

  setMusicEnabled(enabled:boolean):void{
    this.musicEnabled=!this.hardMuted&&enabled;
    if(!this.musicEnabled){
      this.musicPlayRequested=false;
      this.musicPausedByHost=false;
      this.music?.pause();
    }
    else if(this.music)void this.music.play().catch(()=>{});
  }

  play(id:number,flags:number):boolean{
    if(this.hardMuted)return false;
    if(!this.effectsEnabled)return false;
    if((flags&0x10)!==0&&this.source)return false;
    if((flags&0x10)===0)this.stop();
    return this.start(id,(flags&8)!==0);
  }

  wait(_ticks:number):void{}

  available():boolean{
    return true;
  }

  isPlaying():boolean{
    return Boolean(this.music&&!this.music.paused);
  }

  stopMusic():void{
    this.musicPlayRequested=false;
    this.musicPausedByHost=false;
    this.music?.pause();
    this.music=undefined;
  }

  /** Host-side CD-audio pause used by native window minimize. */
  pauseMusic():void{
    if(!this.music||this.music.paused)return;
    this.music.pause();
    this.musicPausedByHost=true;
  }

  /** Host-side CD-audio resume used by native window restore. */
  resumeMusic():void{
    if(!this.musicPausedByHost)return;
    this.musicPausedByHost=false;
    if(this.musicEnabled&&this.musicPlayRequested&&this.music){
      void this.music.play().catch(()=>{});
    }
  }

  playTrack(track:number,_mode=1):boolean{
    if(this.hardMuted)return false;
    if(!this.musicEnabled||track<=0||track>=23){
      this.stopMusic();
      return false;
    }
    const url=`/assets/audio/bgm/${String(track).padStart(2,'0')}-AudioTrack ${String(track).padStart(2,'0')}.mp3`;
    if(this.music?.dataset.track!==String(track)){
      this.music?.pause();
      this.music=new Audio(url);
      this.music.dataset.track=String(track);
      this.music.loop=true;
      this.music.volume=0.42;
    }
    this.musicPausedByHost=false;
    this.musicPlayRequested=true;
    void this.music.play().catch(()=>{});
    return true;
  }

  async playMcallSound(index:number):Promise<boolean>{
    if(this.hardMuted)return false;
    // 0x40205E stops the shared sound channel before 0x47467A starts SE_M.
    this.effectSource?.stop();
    this.effectSource=undefined;
    this.context??=new AudioContext();
    let buffer=this.effectBuffers.get(index);
    if(!buffer){
      const response=await fetch(`/assets/audio/Se_m_${String(index).padStart(2,'0')}.wav`);
      if(!response.ok)return false;
      buffer=await this.context.decodeAudioData(await response.arrayBuffer());
      this.effectBuffers.set(index,buffer);
    }
    const source=this.context.createBufferSource();
    source.buffer=buffer;
    source.connect(this.context.destination);
    source.onended=()=>{
      if(this.effectSource===source)this.effectSource=undefined;
    };
    this.effectSource=source;
    source.start();
    return true;
  }

  private start(id:number,loop=false):boolean{
    const context=this.context;
    if(!context)return false;
    const buffer=this.buffers.get(id);
    if(!buffer){void this.load(id);return false;}
    this.stop();
    const source=context.createBufferSource();
    source.buffer=buffer;
    source.loop=loop;
    source.connect(context.destination);
    source.onended=()=>{if(this.source===source)this.source=undefined;};
    this.source=source;
    this.activeId=id;
    source.start();
    return true;
  }

  private async load(id:number){
    try{
      const context=this.context;
      if(!context)return;
      const file=nativeSoundFile(id);
      if(!file)return;
      const response=await fetch(
        `/assets/audio/native/${file.toLowerCase()}`
      );
      if(!response.ok)return;
      this.buffers.set(id,await context.decodeAudioData(await response.arrayBuffer()));
    }catch{
      // A missing or browser-undecodable SE is an audio-host boundary.
    }
  }
}

