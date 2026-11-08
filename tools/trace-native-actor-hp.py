import argparse
import json
import time

import frida


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--pid',type=int,required=True)
    parser.add_argument('--slot',type=int,required=True)
    parser.add_argument('--seconds',type=float,default=600)
    args=parser.parse_args()
    session=frida.attach(args.pid)
    source='''
const base=Process.mainModule.base;
const actorBase=base.add(0xb2c50);
const targetSlot=%d;
Interceptor.attach(base.add(0x3f6cd),{
  onEnter(args){
    try{
      const record=this.context.ecx;
      const actorEnd=actorBase.add(0x73*0x24);
      if(record.compare(actorBase)<0||record.compare(actorEnd)>=0)return;
      const slot=Math.trunc(record.sub(actorBase).toInt32()/0x24);
      if(slot!==targetSlot)return;
      this.record=record;
      this.before=record.add(0x10).readU32();
      this.requested=args[0].toUInt32();
      this.caller='0x'+this.returnAddress.sub(base).toUInt32().toString(16);
    }catch(error){send({event:'native-actor-hp-write-error',phase:'enter',error:String(error)});}
  },
  onLeave(){
    try{
      if(!this.record)return;
      send({event:'native-actor-hp-write',slot:targetSlot,before:this.before,
        requested:this.requested,after:this.record.add(0x10).readU32(),
        caller:this.caller,rng:base.add(0x8ecd4).readU32()});
    }catch(error){send({event:'native-actor-hp-write-error',phase:'leave',error:String(error)});}
  }
});
''' % args.slot
    script=session.create_script(source)
    script.on('message',lambda message,data:print(json.dumps(message,ensure_ascii=False),flush=True))
    script.load()
    try:
        time.sleep(max(0,args.seconds))
    finally:
        session.detach()


if __name__=='__main__':
    main()
