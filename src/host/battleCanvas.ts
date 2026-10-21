import type {S00State,S00UnitView} from '../native/state/s00';
import {nativeMovementFrames,NATIVE_DIRECTIONS} from '../native/functions/movement';
import {nativeDeadline} from '../native/functions/clock';
import {
  nativeCameraFollowActor,nativeCameraSetPosition,nativeCameraStepTo
} from '../native/functions/camera';
import {selectPortraitPalette} from './portraitPalette';

const TILE=48;
const TOP=52;
const VIEW_W=960;
const VIEW_H=640;

interface PortraitBank {
  width:number;height:number;
  faces:Array<{index:number;pixelsBase64:string}>;
  palettes:Array<{file:string;index:number;nativeBgrBase64:string}>;
}

interface StoryActorSprite {
  slot:number;unitId:number;x:number;y:number;image:HTMLCanvasElement;
}

function decodeBase64Bytes(value:string):Uint8Array{
  const binary=atob(value);
  return Uint8Array.from(binary,character=>character.charCodeAt(0));
}

function loadImage(src:string):Promise<HTMLImageElement>{
  return new Promise((resolve,reject)=>{
    const image=new Image();
    image.onload=()=>resolve(image);
    image.onerror=()=>reject(new Error(`Failed to load ${src}`));
    image.src=src;
  });
}

export class BattleCanvas {
  private readonly context:CanvasRenderingContext2D;
  private map?:HTMLImageElement;
  private readonly unitImages=new Map<number,HTMLImageElement>();
  private readonly mcallImages=new Map<number,HTMLImageElement>();
  private readonly attackImages=new Map<number,HTMLImageElement>();
  private preparedMcall?:number;
  private cameraY=0;
  private cameraX=0;
  private selected?:S00UnitView;
  private reach?:number[];
  private animating=false;
  private battleText?:{unit:S00UnitView;text:string};
  private portraitBank?:PortraitBank;
  private readonly portraitImages=new Map<number,HTMLCanvasElement>();
  private readonly storyActors=new Map<number,StoryActorSprite>();
  private storyTextLines:string[]=[];
  private headerTitle='S_00';
  private headerSubtitle='原生内存 + 函数级运行时';

  constructor(
    private readonly canvas:HTMLCanvasElement,
    private readonly state:S00State,
    private readonly onTile:(x:number,y:number)=>void
  ){
    const context=canvas.getContext('2d');
    if(!context)throw new Error('Canvas 2D is unavailable');
    this.context=context;
    context.imageSmoothingEnabled=false;
    canvas.addEventListener('pointerdown',event=>this.handlePointer(event));
    canvas.addEventListener('wheel',event=>{
      event.preventDefault();
      this.cameraY=Math.max(0,Math.min(this.state.height*TILE-VIEW_H+TOP,this.cameraY+event.deltaY));
      this.draw();
    },{passive:false});
  }

  async load(){
    this.map=await loadImage(
      `/assets/maps/battle-${String(this.state.mapId).padStart(2,'0')}.png`
    );
    const arts=[...new Set(this.state.units.map(unit=>unit.art))];
    await Promise.all(arts.map(async art=>{
      this.unitImages.set(art,await loadImage(`/assets/animations/movement/mov-${String(art).padStart(3,'0')}.png`));
    }));
    const portraitResponse=await fetch('/assets/portraits/bank.json');
    if(portraitResponse.ok)this.portraitBank=await portraitResponse.json() as PortraitBank;
    this.draw();
  }

  setSelection(unit?:S00UnitView,reach?:number[]){
    this.selected=unit;
    this.reach=reach;
    this.draw();
  }

  setHeader(title:string,subtitle:string){
    this.headerTitle=title;
    this.headerSubtitle=subtitle;
    this.draw();
  }

  portraitDataUrl(index:number):string|undefined{
    return this.portraitImage(index)?.toDataURL('image/png');
  }

  refresh(){this.draw();}

  tileClientPoint(x:number,y:number){
    const rect=this.canvas.getBoundingClientRect();
    return {
      x:rect.left+(x*TILE-this.cameraX+TILE/2)*rect.width/VIEW_W,
      y:rect.top+(TOP+y*TILE-this.cameraY+TILE/2)*rect.height/VIEW_H
    };
  }

  async showBattleText(unit:S00UnitView,text:string){
    this.battleText={unit,text};
    this.draw();
    await waitUntil(nativeDeadline(performance.now(),24));
    if(this.battleText?.unit===unit&&this.battleText.text===text)this.battleText=undefined;
    this.draw();
  }

  setStoryActor(slot:number,unitId:number,portraitIndex:number,x:number,y:number):boolean{
    const image=this.portraitImage(portraitIndex);
    if(!image)return false;
    this.storyActors.set(slot,{slot,unitId,x,y,image});
    this.draw();
    return true;
  }

  async animateStoryActor(steps:Array<{slot:number;x:number;y:number}>):Promise<boolean>{
    if(!steps.length)return false;
    let previous=performance.now();
    for(const step of steps){
      const actor=this.storyActors.get(step.slot);
      if(!actor)continue;
      actor.x=step.x;
      actor.y=step.y;
      this.draw();
      previous=nativeDeadline(previous,1);
      await waitUntil(previous);
    }
    return true;
  }

  showStoryText(text:string,first:number,second:number):void{
    if(first===0)this.storyTextLines=[];
    if(second!==0)this.storyTextLines.push('');
    const lines=text.split(/\r?\n/);
    this.storyTextLines.push(...lines);
    this.draw();
  }

  async playAttack(unit:S00UnitView,direction:number){
    let image=this.attackImages.get(unit.art);
    if(!image){
      image=await loadImage(`/assets/animations/atk/atk-${String(unit.art).padStart(3,'0')}.png`);
      this.attackImages.set(unit.art,image);
    }
    const row=direction&3;
    for(let frame=0;frame<3;frame++){
      this.draw();
      this.context.drawImage(
        image,frame*TILE,row*TILE,TILE,TILE,
        unit.x*TILE-this.cameraX,TOP+unit.y*TILE-this.cameraY,TILE,TILE
      );
      await waitUntil(nativeDeadline(performance.now(),1));
    }
    this.draw();
  }

  async resetBattlefield(){
    this.draw();
    await waitUntil(nativeDeadline(performance.now(),30));
    this.draw();
  }

  async prepareMcall(index:number){
    if(index<0||index>8)return false;
    this.mcallImages.set(index,await loadImage(`/assets/effects/Mcall${String(index).padStart(2,'0')}.gif`));
    this.preparedMcall=index;
    return true;
  }

  async playPreparedMcall(x:number,y:number,focus:boolean){
    if(this.preparedMcall===undefined)return false;
    const image=this.mcallImages.get(this.preparedMcall);
    if(!image)return false;
    if(focus)await this.focusCell(x,y);
    const centerX=x*TILE-this.cameraX+TILE/2;
    const centerY=TOP+y*TILE-this.cameraY+TILE/2;
    for(let frame=0;frame<30;frame++){
      this.draw();
      this.context.drawImage(image,centerX-image.width/2,centerY-image.height/2);
      await waitUntil(nativeDeadline(performance.now(),1));
    }
    this.draw();
    return true;
  }

  async focusCell(x:number,y:number){
    const camera={x:this.cameraX,y:this.cameraY,width:VIEW_W,height:VIEW_H};
    let previous=performance.now();
    const commits:Array<{camera:typeof camera;step:{x:number;y:number}}>=[];
    nativeCameraStepTo(camera,x,y,(_camera,step)=>commits.push({camera:{...camera},step}));
    for(const commit of commits){
      this.cameraX=commit.camera.x;
      this.cameraY=commit.camera.y;
      this.draw();
      previous=nativeDeadline(previous,1);
      await waitUntil(previous);
    }
  }

  async followActor(x:number,y:number){
    const camera={x:this.cameraX,y:this.cameraY,width:VIEW_W,height:VIEW_H};
    let previous=performance.now();
    const commits:Array<{camera:typeof camera;step:{x:number;y:number}}>=[];
    nativeCameraFollowActor(
      camera,x,y,this.state.width,this.state.height,
      (_camera,step)=>commits.push({camera:{...camera},step})
    );
    for(const commit of commits){
      this.cameraX=commit.camera.x;
      this.cameraY=commit.camera.y;
      this.draw();
      previous=nativeDeadline(previous,1);
      await waitUntil(previous);
    }
  }

  async animatePath(unit:S00UnitView,directions:number[],onStep:(x:number,y:number,direction:number)=>void){
    if(this.animating)return false;
    this.animating=true;
    try{
      for(const direction of directions){
        const [dx,dy]=NATIVE_DIRECTIONS[direction];
        const startX=unit.x,startY=unit.y;
        const setting=this.state.memory.readU8(0x004b0778);
        for(const sample of nativeMovementFrames(unit.classId,direction,setting)){
          this.drawUnitAt(unit,startX*TILE+dx*sample.progress,startY*TILE+dy*sample.progress,sample.frame);
          await waitUntil(nativeDeadline(performance.now(),1));
        }
        unit.x+=dx;unit.y+=dy;
        onStep(unit.x,unit.y,direction);
        this.ensureVisible(unit);
        this.draw();
      }
      return true;
    }finally{
      this.animating=false;
      this.draw();
    }
  }

  draw(){
    const c=this.context;
    c.fillStyle='#000';
    c.fillRect(0,0,VIEW_W,VIEW_H);
    if(this.map)c.drawImage(this.map,-this.cameraX,TOP-this.cameraY);
    if(this.reach){
      this.context.fillStyle='rgba(70,175,145,0.38)';
      for(let index=0;index<this.reach.length;index++){
        if(this.reach[index]===255||this.reach[index]===0)continue;
        const x=index%this.state.width,y=Math.floor(index/this.state.width);
        this.context.fillRect(
          x*TILE-this.cameraX,TOP+y*TILE-this.cameraY,TILE,TILE
        );
      }
    }
    for(const unit of this.state.units){
      if(unit.hidden||unit.hp<=0)continue;
      const image=this.unitImages.get(unit.art);
      if(!image)continue;
      const bank=[1,2,0,2][unit.direction]??2;
      const frame=bank*2;
      c.drawImage(
        image,frame*TILE,0,TILE,TILE,
        unit.x*TILE-this.cameraX,TOP+unit.y*TILE-this.cameraY,TILE,TILE
      );
      if(unit===this.selected){
        c.strokeStyle='#f4dc79';c.lineWidth=2;
        c.strokeRect(
          unit.x*TILE-this.cameraX+1,TOP+unit.y*TILE-this.cameraY+1,TILE-2,TILE-2
        );
      }
    }
    for(const actor of this.storyActors.values()){
      c.drawImage(actor.image,actor.x,actor.y);
    }
    this.drawStoryText();
    if(this.battleText)this.drawBattleText(this.battleText.unit,this.battleText.text);
    c.fillStyle='#17232d';
    c.fillRect(0,0,VIEW_W,TOP);
    c.fillStyle='#edf2f5';
    c.font='18px SimSun';
    c.fillText('S_00  颍川黄巾战',18,24);
    c.font='14px SimSun';
    c.fillStyle='#d8c78d';
    c.fillText('原生内存 + 函数级运行时',18,43);
    this.drawHeader();
  }

  private drawHeader(){
    const c=this.context;
    c.fillStyle='#17232d';
    c.fillRect(0,0,VIEW_W,TOP);
    c.fillStyle='#edf2f5';
    c.font='18px SimSun';
    c.fillText(this.headerTitle,18,24);
    c.font='14px SimSun';
    c.fillStyle='#d8c78d';
    c.fillText(this.headerSubtitle,18,43);
  }

  private handlePointer(event:PointerEvent){
    const rect=this.canvas.getBoundingClientRect();
    const x=Math.floor(((event.clientX-rect.left)*VIEW_W/rect.width+this.cameraX)/TILE);
    const y=Math.floor(((event.clientY-rect.top)*VIEW_H/rect.height-TOP+this.cameraY)/TILE);
    this.onTile(x,y);
  }

  private drawUnitAt(unit:S00UnitView,pixelX:number,pixelY:number,frame:number){
    const c=this.context;
    c.fillStyle='#000';
    c.fillRect(0,TOP,VIEW_W,VIEW_H-TOP);
    if(this.map)c.drawImage(this.map,-this.cameraX,TOP-this.cameraY);
    if(this.reach){
      c.fillStyle='rgba(70,175,145,0.38)';
      for(let index=0;index<this.reach.length;index++){
        if(this.reach[index]===255||this.reach[index]===0)continue;
        const x=index%this.state.width,y=Math.floor(index/this.state.width);
        c.fillRect(x*TILE-this.cameraX,TOP+y*TILE-this.cameraY,TILE,TILE);
      }
    }
    for(const other of this.state.units){
      if(other.hidden||other.hp<=0||other===unit)continue;
      const image=this.unitImages.get(other.art);
      const bank=[1,2,0,2][other.direction]??2;
      if(image)c.drawImage(
        image,bank*2*TILE,0,TILE,TILE,
        other.x*TILE-this.cameraX,TOP+other.y*TILE-this.cameraY,TILE,TILE
      );
    }
    const image=this.unitImages.get(unit.art);
    if(image)c.drawImage(
      image,frame*TILE,0,TILE,TILE,
      pixelX-this.cameraX,TOP+pixelY-this.cameraY,TILE,TILE
    );
    this.drawHeader();
  }

  private drawLegacyHeader(){
    const c=this.context;
    c.fillStyle='#17232d';
    c.fillRect(0,0,VIEW_W,TOP);
    c.fillStyle='#edf2f5';
    c.font='18px SimSun';
    c.fillText('S_00  颍川黄巾战',18,24);
    c.font='14px SimSun';
    c.fillStyle='#d8c78d';
    c.fillText('原生内存 + 函数级运行时',18,43);
  }

  private drawBattleText(unit:S00UnitView,text:string){
    const c=this.context;
    const lines=text.split('\n');
    c.font='16px SimSun,serif';
    const width=Math.max(...lines.map(line=>c.measureText(line).width))+22;
    const height=lines.length*24+16;
    const x=Math.max(6,Math.min(
      VIEW_W-width-6,unit.x*TILE-this.cameraX+TILE/2-width/2
    ));
    const y=Math.max(TOP+4,unit.y*TILE+TOP-this.cameraY-height-8);
    c.fillStyle='rgba(199,199,189,0.96)';
    c.fillRect(x,y,width,height);
    c.strokeStyle='#f0ead0';
    c.lineWidth=2;
    c.strokeRect(x+1,y+1,width-2,height-2);
    c.fillStyle='#181818';
    lines.forEach((line,index)=>c.fillText(line,x+11,y+24+index*24));
  }

  private drawStoryText(){
    if(!this.storyTextLines.length)return;
    const c=this.context;
    c.font='16px SimSun,serif';
    c.fillStyle='#f4f0df';
    c.textBaseline='top';
    this.storyTextLines.forEach((line,index)=>{
      c.fillText(line,8,368+index*24);
    });
    c.textBaseline='alphabetic';
  }

  private portraitImage(index:number):HTMLCanvasElement|undefined{
    const cached=this.portraitImages.get(index);
    if(cached)return cached;
    const bank=this.portraitBank;
    if(!bank)return undefined;
    const face=bank.faces.find(row=>row.index===index);
    const palette=selectPortraitPalette(bank.palettes,this.state.mapId);
    if(!face||!palette)return undefined;
    const pixels=decodeBase64Bytes(face.pixelsBase64);
    const colors=decodeBase64Bytes(palette.nativeBgrBase64);
    const canvas=document.createElement('canvas');
    canvas.width=bank.width;canvas.height=bank.height;
    const context=canvas.getContext('2d');
    if(!context)return undefined;
    const image=context.createImageData(bank.width,bank.height);
    for(let pixel=0;pixel<pixels.length;pixel++){
      const color=pixels[pixel]*3;
      const target=pixel*4;
      image.data[target]=colors[color+1];
      image.data[target+1]=colors[color+2];
      image.data[target+2]=colors[color];
      image.data[target+3]=255;
    }
    context.putImageData(image,0,0);
    this.portraitImages.set(index,canvas);
    return canvas;
  }

  private ensureVisible(unit:S00UnitView){
    const camera={x:this.cameraX,y:this.cameraY,width:VIEW_W,height:VIEW_H};
    nativeCameraFollowActor(
      camera,unit.x,unit.y,this.state.width,this.state.height,()=>{}
    );
    this.cameraX=camera.x;
    this.cameraY=camera.y;
    this.cameraX=Math.max(0,Math.min(this.state.width*TILE-VIEW_W,this.cameraX));
    this.cameraY=Math.max(0,Math.min(this.state.height*TILE-VIEW_H+TOP,this.cameraY));
  }

}

function waitUntil(deadline:number){
  return new Promise<void>(resolve=>setTimeout(resolve,Math.max(0,deadline-performance.now())));
}

