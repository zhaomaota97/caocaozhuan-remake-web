import type {NativeDialogueSegment} from '../native/script/dialogue';

export interface NativeDialoguePresentation {
  show(speaker:string,text:string):void;
  choose(options:string[]):void;
  hide():void;
}

export class DialogueHost {
  private readonly root:HTMLElement;
  private readonly speaker:HTMLElement;
  private readonly text:HTMLElement;
  private readonly next:HTMLButtonElement;
  private readonly choices:HTMLElement;
  private readonly canvas:HTMLCanvasElement;
  private skipPresentation:boolean;
  private pendingClose?:()=>void;
  private pendingChoice?:{resolve:(choice:number)=>void;defaultChoice:number};
  private readonly presentation?:NativeDialoguePresentation;

  constructor(options:{
    skipPresentation?:boolean;
    presentation?:NativeDialoguePresentation;
  }={}){
    const root=document.querySelector<HTMLElement>('#dialogue');
    const speaker=document.querySelector<HTMLElement>('#dialogue-speaker');
    const text=document.querySelector<HTMLElement>('#dialogue-text');
    const next=document.querySelector<HTMLButtonElement>('#dialogue-next');
    const choices=document.querySelector<HTMLElement>('#dialogue-choices');
    const canvas=document.querySelector<HTMLCanvasElement>('#battle');
    if(!root||!speaker||!text||!next||!choices||!canvas){
      throw new Error('Dialogue host markup is missing');
    }
    this.root=root;this.speaker=speaker;this.text=text;this.next=next;this.choices=choices;
    this.canvas=canvas;
    this.skipPresentation=options.skipPresentation??false;
    this.presentation=options.presentation;
    window.addEventListener('resize',()=>{
      if(!this.root.hidden)this.position();
    });
  }

  private position(){
    const rect=this.canvas.getBoundingClientRect();
    this.root.style.left=`${rect.left}px`;
    this.root.style.top=`${rect.top+rect.height*0.75}px`;
    this.root.style.width=`${rect.width}px`;
    this.root.style.height=`${rect.height/6}px`;
    this.root.style.transform='none';
    this.root.style.bottom='auto';
  }

  setSkipPresentation(skip:boolean){
    this.skipPresentation=skip;
    if(!skip)return;
    this.root.hidden=true;
    this.presentation?.hide();
    const pendingClose=this.pendingClose;
    this.pendingClose=undefined;
    pendingClose?.();
    const pendingChoice=this.pendingChoice;
    this.pendingChoice=undefined;
    this.choices.replaceChildren();
    pendingChoice?.resolve(
      pendingChoice.defaultChoice!==0xffff?pendingChoice.defaultChoice:1
    );
  }

  skipsPresentation(){return this.skipPresentation;}

  show(line:NativeDialogueSegment){
    if(this.skipPresentation){
      this.root.hidden=true;
      this.presentation?.hide();
      return Promise.resolve();
    }
    return new Promise<void>(resolve=>{
      this.speaker.textContent=line.speakerToken??(line.speakerId===undefined?'':`单位 ${line.speakerId}`);
      this.text.textContent=line.text;
      this.choices.replaceChildren();
      this.next.hidden=false;
      this.position();
      this.root.hidden=false;
      this.presentation?.show(
        this.speaker.textContent??'',line.text
      );
      const close=()=>{
        this.next.removeEventListener('click',close);
        if(this.pendingClose===close)this.pendingClose=undefined;
        this.root.hidden=true;
        this.presentation?.hide();
        resolve();
      };
      this.pendingClose=close;
      this.next.addEventListener('click',close);
    });
  }

  choose(text:string,defaultChoice=0xffff){
    if(this.skipPresentation){
      this.root.hidden=true;
      this.presentation?.hide();
      return Promise.resolve(defaultChoice!==0xffff?defaultChoice:1);
    }
    return new Promise<number>(resolve=>{
      const options=text.split(/\r?\n/).filter(Boolean);
      this.speaker.textContent='';
      this.text.textContent='请选择';
      this.next.hidden=true;
      this.choices.replaceChildren(...options.map((label,index)=>{
        const button=document.createElement('button');
        button.type='button';
        button.textContent=`${index+1}. ${label}`;
        if(defaultChoice===index+1)button.dataset.default='true';
        button.addEventListener('click',()=>{
          if(this.pendingChoice?.resolve===resolve)this.pendingChoice=undefined;
          this.choices.replaceChildren();
          this.next.hidden=false;
          this.root.hidden=true;
          this.presentation?.hide();
          resolve(index+1);
        },{once:true});
        return button;
      }));
      this.pendingChoice={resolve,defaultChoice};
      this.position();
      this.root.hidden=false;
      this.presentation?.choose(options);
    });
  }
}

