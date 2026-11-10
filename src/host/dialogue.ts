import type {NativeDialogueSegment} from '../native/script/dialogue';

export interface NativeDialoguePresentation {
  show(speaker:string,text:string,speakerId?:number):void;
  choose(
    options:string[],defaultChoice:number
  ):Array<{x:number;y:number;width:number;height:number}>|undefined;
  selectChoice?(index:number):Promise<void>|void;
  hoverChoice?(index:number|undefined):void;
  hide():void;
}

/**
 * Native 0x42DE12 receives a one-based default row and returns its zero-based
 * selection; 0x411DB9 then writes `selection + 1`. Invalid or absent defaults
 * select the first row. The non-blocking path must therefore preserve 1..3
 * and normalize every other value to 1 without changing the raw default
 * passed to the native panel renderer.
 */
export function nativeSkippedChoiceResult(
  defaultChoice:number,choiceOverride?:number,optionCount=3
):number{
  if(
    Number.isInteger(choiceOverride)
    &&choiceOverride!>=1
    &&choiceOverride!<=optionCount
  )return choiceOverride!;
  return defaultChoice>=1&&defaultChoice<=3?defaultChoice:1;
}

/** Automation-only ordered choice injection. The game itself never takes this path. */
export function nativeSkippedChoiceSequenceResult(
  defaultChoice:number,choiceSequence:readonly number[]|undefined,callIndex:number,
  optionCount=3
):number{
  return nativeSkippedChoiceResult(
    defaultChoice,choiceSequence?.[callIndex],optionCount
  );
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
  private pendingChoice?:{
    resolve:(choice:number)=>void;defaultChoice:number;optionCount:number;
  };
  private readonly presentation?:NativeDialoguePresentation;
  private readonly skippedChoiceOverride?:number;
  private readonly skippedChoiceSequence?:readonly number[];
  private skippedChoiceCallIndex=0;

  constructor(options:{
    skipPresentation?:boolean;
    presentation?:NativeDialoguePresentation;
    skippedChoiceOverride?:number;
    skippedChoiceSequence?:readonly number[];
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
    this.skippedChoiceOverride=options.skippedChoiceOverride;
    this.skippedChoiceSequence=options.skippedChoiceSequence;
    window.addEventListener('resize',()=>{
      if(!this.root.hidden)this.position();
    });
  }

  private skippedChoice(defaultChoice:number,optionCount:number):number{
    const sequenceChoice=this.skippedChoiceSequence?.[this.skippedChoiceCallIndex];
    this.skippedChoiceCallIndex+=1;
    return nativeSkippedChoiceResult(
      defaultChoice,sequenceChoice??this.skippedChoiceOverride,optionCount
    );
  }

  private position(){
    const rect=this.canvas.getBoundingClientRect();
    this.choices.style.removeProperty('left');
    this.choices.style.removeProperty('top');
    this.choices.style.removeProperty('width');
    this.choices.style.removeProperty('height');
    this.root.style.left=`${rect.left}px`;
    this.root.style.top=`${rect.top+rect.height-80}px`;
    this.root.style.width=`${rect.width}px`;
    this.root.style.height='80px';
    this.root.style.transform='none';
    this.root.style.bottom='auto';
    this.choices.style.left='0px';
    this.choices.style.top='0px';
    this.choices.style.width='100%';
    this.choices.style.height='100%';
  }

  private positionChoices(
    rows:Array<{x:number;y:number;width:number;height:number}>
  ){
    const rect=this.canvas.getBoundingClientRect();
    this.root.style.left=`${rect.left}px`;
    this.root.style.top=`${rect.top}px`;
    this.root.style.width=`${rect.width}px`;
    this.root.style.height=`${rect.height}px`;
    this.root.style.transform='none';
    this.root.style.bottom='auto';
    const scaleX=rect.width/this.canvas.width;
    const scaleY=rect.height/this.canvas.height;
    const buttons=[...this.choices.querySelectorAll<HTMLButtonElement>('button')];
    for(let index=0;index<buttons.length;index++){
      const row=rows[index];
      if(!row)continue;
      const button=buttons[index]!;
      button.style.position='absolute';
      button.style.margin='0';
      button.style.left=`${row.x*scaleX}px`;
      button.style.top=`${row.y*scaleY}px`;
      button.style.width=`${row.width*scaleX}px`;
      button.style.height=`${row.height*scaleY}px`;
    }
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
    if(pendingChoice)pendingChoice.resolve(
      this.skippedChoice(pendingChoice.defaultChoice,pendingChoice.optionCount)
    );
  }

  skipsPresentation(){return this.skipPresentation;}

  /**
   * The native owner-draw dialogue is painted in the battle canvas rather
   * than the DOM fallback. A canvas click must close the same pending promise
   * as the fallback Continue button.
   */
  advancePresentation():boolean{
    if(!this.pendingClose)return false;
    this.pendingClose();
    return true;
  }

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
        this.speaker.textContent??'',line.text,line.speakerId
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
    const options=text.split(/\r?\n/).filter(Boolean);
    if(this.skipPresentation){
      this.root.hidden=true;
      this.presentation?.hide();
      return Promise.resolve(this.skippedChoice(defaultChoice,options.length));
    }
    return new Promise<number>(resolve=>{
      this.speaker.textContent='';
      this.text.textContent='请选择';
      this.next.hidden=true;
      this.choices.replaceChildren(...options.map((label,index)=>{
        const button=document.createElement('button');
        button.type='button';
        button.textContent=`${index+1}. ${label}`;
        if(defaultChoice===index+1)button.dataset.default='true';
        button.addEventListener('click',async()=>{
          if(this.pendingChoice?.resolve===resolve)this.pendingChoice=undefined;
          this.choices.replaceChildren();
          this.next.hidden=false;
          await this.presentation?.selectChoice?.(index);
          this.root.hidden=true;
          this.presentation?.hide();
          resolve(index+1);
        },{once:true});
        button.addEventListener('pointerenter',()=>{
          this.presentation?.hoverChoice?.(index);
        });
        button.addEventListener('pointerleave',()=>{
          this.presentation?.hoverChoice?.(undefined);
        });
        return button;
      }));
      this.pendingChoice={resolve,defaultChoice,optionCount:options.length};
      this.position();
      this.root.hidden=false;
      const rows=this.presentation?.choose(options,defaultChoice);
      if(rows?.length)this.positionChoices(rows);
    });
  }
}

