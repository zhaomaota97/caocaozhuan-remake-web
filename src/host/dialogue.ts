import type {NativeDialogueSegment} from '../native/script/dialogue';

export class DialogueHost {
  private readonly root:HTMLElement;
  private readonly speaker:HTMLElement;
  private readonly text:HTMLElement;
  private readonly next:HTMLButtonElement;

  constructor(){
    const root=document.querySelector<HTMLElement>('#dialogue');
    const speaker=document.querySelector<HTMLElement>('#dialogue-speaker');
    const text=document.querySelector<HTMLElement>('#dialogue-text');
    const next=document.querySelector<HTMLButtonElement>('#dialogue-next');
    if(!root||!speaker||!text||!next)throw new Error('Dialogue host markup is missing');
    this.root=root;this.speaker=speaker;this.text=text;this.next=next;
  }

  show(line:NativeDialogueSegment){
    return new Promise<void>(resolve=>{
      this.speaker.textContent=line.speakerToken??(line.speakerId===undefined?'':`单位 ${line.speakerId}`);
      this.text.textContent=line.text;
      this.root.hidden=false;
      const close=()=>{
        this.next.removeEventListener('click',close);
        this.root.hidden=true;
        resolve();
      };
      this.next.addEventListener('click',close);
    });
  }
}

