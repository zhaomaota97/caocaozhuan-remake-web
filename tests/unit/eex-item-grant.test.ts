import {describe,expect,it} from 'vitest';
import {nativeEexItemGrantHandler}
  from '../../src/native/script/handlers';
import {nativeEexVictoryRewardHandler}
  from '../../src/native/script/handlers';
import {runEexProgram} from '../../src/native/script/runner';
import {nullEexHost} from '../helpers/nullEexHost';

function host(itemCategory:number,level=40,discovered=0){
  const characters=Array.from({length:26},()=>({
    bytes:Uint8Array.of(...Array(0x2a).fill(0),0,0,level,0)
  }));
  const item={bytes:new Uint8Array(0x19)};
  item.bytes[0x11]=itemCategory;
  item.bytes[0x18]=discovered;
  return{
    characterDefinition:(index:number)=>characters[index]!,
    itemDefinition:()=>item
  };
}

describe('native EEX item grant',()=>{
  it('forwards the tag-2 target selector and selects the inventory branch',()=>{
    expect(nativeEexItemGrantHandler(
      17,7,9,88,false,host(0)
    )).toEqual({
      status:1,
      grant:{itemId:17,quantity:7,parameter:9,targetSelector:88},
      branch:'inventory'
    });
  });

  it('selects the runtime controller branch and marks a discovered item',()=>{
    expect(nativeEexItemGrantHandler(
      17,7,9,88,true,host(0,40,1)
    )).toEqual({
      status:1,
      grant:{itemId:17,quantity:7,parameter:9,targetSelector:88},
      branch:'battle-runtime',
      discoveredIndex:20
    });
  });

  it('derives the native default quantity from average level and item type',()=>{
    expect(nativeEexItemGrantHandler(
      17,0xffff,0xffff,0,false,host(1)
    )).toEqual({
      status:1,
      grant:{itemId:17,quantity:9,parameter:0,targetSelector:0},
      branch:'inventory'
    });
    expect(nativeEexItemGrantHandler(
      17,0xffff,0xffff,0,false,host(0)
    )).toEqual({
      status:1,
      grant:{itemId:17,quantity:3,parameter:0,targetSelector:0},
      branch:'inventory'
    });
  });

  it('preserves missing and invalid item statuses',()=>{
    expect(nativeEexItemGrantHandler(
      0x8000,0,0,0,false,host(0)
    )).toEqual({status:5});
    expect(nativeEexItemGrantHandler(
      0xffff,0,0,0,false,host(0)
    )).toEqual({status:0});
    expect(nativeEexItemGrantHandler(
      17,7,9,0x8000,true,host(0)
    )).toEqual({status:5});
  });

  it('executes inventory/runtime side effects in native order',async()=>{
    const item={bytes:new Uint8Array(0x19)};
    item.bytes[0x18]=1;
    const command={
      offset:0,opcode:61,
      parameters:[
        {tag:23,value:17},{tag:73,value:7},
        {tag:38,value:9},{tag:2,value:88}
      ]
    };

    const inventoryEvents:string[]=[];
    const inventory=await runEexProgram([command,{offset:10,opcode:0,parameters:[]}],{
      ...nullEexHost(),
      characterDefinition:()=>({bytes:new Uint8Array(0x48)}),
      itemDefinition:()=>item,
      runtimeModeIsThree:()=>false,
      grantItem:(itemId,quantity,parameter)=>
        inventoryEvents.push(`inventory:${itemId}:${quantity}:${parameter}`),
      useItem:()=>{throw new Error('inventory branch used the runtime controller');},
      markItemDiscovered:index=>inventoryEvents.push(`discovered:${index}`)
    });
    expect(inventory).toEqual({unsupported:[],completed:true});
    expect(inventoryEvents).toEqual(['inventory:17:7:9','discovered:20']);

    const runtimeEvents:string[]=[];
    const runtime=await runEexProgram([command,{offset:10,opcode:0,parameters:[]}],{
      ...nullEexHost(),
      characterDefinition:()=>({bytes:new Uint8Array(0x48)}),
      itemDefinition:()=>item,
      runtimeModeIsThree:()=>true,
      grantItem:()=>{throw new Error('runtime branch used inventory insertion');},
      useItem:(itemId,quantity,parameter,targetSelector)=>
        runtimeEvents.push(`runtime:${itemId}:${quantity}:${parameter}:${targetSelector}`),
      markItemDiscovered:index=>runtimeEvents.push(`discovered:${index}`)
    });
    expect(runtime).toEqual({unsupported:[],completed:true});
    expect(runtimeEvents).toEqual(['runtime:17:7:9:88','discovered:20']);
  });

  it('parses all victory ids, quantities and leader-level defaults in order',()=>{
    const items=[
      {bytes:new Uint8Array(0x19)},
      {bytes:new Uint8Array(0x19)}
    ];
    items[0].bytes[0x11]=1;
    items[1].bytes[0x11]=0;
    items[0].bytes[0x18]=1;
    items[1].bytes[0x18]=1;
    const events:string[]=[];
    expect(nativeEexVictoryRewardHandler([
      0,17,0,18,2,0xffff,0xffff,1
    ],{
      leaderLevel:()=>40,
      itemDefinition:index=>items[index-17]!,
      presentReward:(amount,itemIds,allowDrops)=>
        events.push(`present:${amount}:${itemIds.join(',')}:${allowDrops}`),
      addMoney:amount=>events.push(`money:${amount}`),
      useItem:(itemId,quantity)=>events.push(`item:${itemId}:${quantity}`),
      markItemDiscovered:index=>events.push(`discovered:${index}`)
    })).toEqual({
      status:1,
      reward:{
        amount:4700,
        items:[{itemId:17,quantity:9},{itemId:18,quantity:2}],
        itemIds:[17,18,0xff],
        allowDrops:true
      }
    });
    expect(events).toEqual([
      'present:4700:17,18,255:true','money:4700',
      'item:17:9','discovered:20','item:18:2','discovered:21'
    ]);
  });
});
