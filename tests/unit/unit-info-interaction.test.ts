import {expect,it} from 'vitest';
import {
  nativeBeginUnitInfoEquipmentCapture,nativeHitTestUnitInfoEquipment,
  nativeRedrawUnitInfoValues,nativeUpdateUnitInfoEquipmentHover,
  nativeSetUnitInfoScrollRange
} from '../../src/native/functions/unitInfoInteraction';
import {
  nativeDrawUnitInfoGauge476b85
} from '../../src/native/functions/unitInfoWindowProcs';

it('writes 0x476930 scroll range before position and masks native words',()=>{
  const calls:string[]=[];
  nativeSetUnitInfoScrollRange(7,0x12345678,0xabcdef01,0x12345678,{
    dialogItem:(dialog,id)=>{
      calls.push(`item:${String(dialog)}:${id}`);return 'scroll';
    },
    sendMessage:(window,message,wParam,lParam)=>{
      calls.push(`send:${String(window)}:${message}:${wParam}:${lParam}`);
      return 0;
    }
  });
  expect(calls).toEqual([
    'item:7:22136',
    'send:scroll:1025:0:1450704896',
    'send:scroll:1026:61185:0'
  ]);
});

it('redraws 0x476A79 controls in ascending native order',()=>{
  const calls:string[]=[];
  nativeRedrawUnitInfoValues('dialog',{
    dialogItem:(_dialog,id)=>{
      calls.push(`item:${id}`);return id;
    },
    redrawWindow:(window,flags)=>calls.push(`redraw:${String(window)}:${flags}`)
  });
  expect(calls).toEqual([
    'item:1382','redraw:1382:1',
    'item:1383','redraw:1383:1',
    'item:1384','redraw:1384:1',
    'item:1385','redraw:1385:1',
    'item:1386','redraw:1386:1'
  ]);
});

it('joins 0x47733C effect/footer rectangles and returns 0xFF on miss',()=>{
  const calls:string[]=[];
  const host={
    cursorPosition:()=>({x:25,y:25}),
    windowFromPoint:()=> 'child',
    parentWindow:()=> 'dialog',
    dialogItem:(_dialog:unknown,id:number)=>{
      calls.push(`item:${id}`);return id;
    },
    windowRect:(window:number)=>({
      left:window===0x572?20:0,top:window===0x572?20:0,
      right:window===0x578?30:10,bottom:window===0x578?30:10
    }),
    pointInRect:(
      rect:{left:number;top:number;right:number;bottom:number},
      point:{x:number;y:number}
    )=>
      point.x>=rect.left&&point.x<rect.right
      &&point.y>=rect.top&&point.y<rect.bottom
  };
  expect(nativeHitTestUnitInfoEquipment('dialog',host)).toBe(1);
  expect(calls).toEqual([
    'item:1391','item:1401','item:1394','item:1400'
  ]);
  host.cursorPosition=()=>({x:100,y:100});
  expect(nativeHitTestUnitInfoEquipment('dialog',host)).toBe(0xff);
});

it('captures 0x477442 only for a valid equipment hit',()=>{
  const calls:string[]=[];
  const host={
    cursorPosition:()=>({x:1,y:1}),windowFromPoint:()=> 'dialog',
    parentWindow:()=>0,dialogItem:(_dialog:unknown,id:number)=>id,
    windowRect:()=>({left:0,top:0,right:2,bottom:2}),
    pointInRect:()=>true,
    setCapture:(window:unknown)=>calls.push(`capture:${String(window)}`)
  };
  expect(nativeBeginUnitInfoEquipmentCapture('dialog',0,host)).toBe(1);
  expect(nativeBeginUnitInfoEquipmentCapture('dialog',0xffff,host)).toBe(0);
  expect(calls).toEqual(['capture:dialog']);
});

it('redraws old and new 0x47748B hover slots in native order',()=>{
  const calls:string[]=[];
  const slot={value:0};
  const host={
    cursorPosition:()=>({x:25,y:25}),
    windowFromPoint:()=> 'dialog',parentWindow:()=>0,
    dialogItem:(_dialog:unknown,id:number)=>{
      calls.push(`item:${id}`);return id;
    },
    windowRect:(window:number)=>({
      left:window===0x572?20:0,top:window===0x572?20:0,
      right:window===0x578?30:10,bottom:window===0x578?30:10
    }),
    pointInRect:(
      rect:{left:number;top:number;right:number;bottom:number},
      point:{x:number;y:number}
    )=>point.x>=rect.left&&point.x<rect.right
      &&point.y>=rect.top&&point.y<rect.bottom,
    redrawWindow:(window:unknown,flags:number)=>
      calls.push(`redraw:${String(window)}:${flags}`),
    captureWindow:()=> 'dialog',
    releaseCapture:()=>calls.push('release')
  };
  nativeUpdateUnitInfoEquipmentHover('dialog',slot,host);
  expect(slot.value).toBe(1);
  expect(calls).toEqual([
    'item:1391','item:1401','item:1394','item:1400',
    'item:1391','redraw:1391:5','item:1394','redraw:1394:5'
  ]);
});

it('draws 0x476B85 gauges through the native value and colour calls',()=>{
  const calls:string[]=[];
  const maximums:Record<number,number>={0:246,2:163,1:254,3:157,4:159};
  const values:Record<string,number>={
    '43f4fe':295,'43f5e3':163,'43f595':304,'43f631':188,'43f67f':190
  };
  const types:Record<string,number>={
    '41df90':6,'41dfd0':3,'41dfb0':6,'41dff0':6,'41e010':6
  };
  nativeDrawUnitInfoGauge476b85(
    'dc',0x566,{bytes:new Uint8Array(0)},{
      dialogControlId:()=>0x566,
      clientRect:()=>({left:1,top:1,right:94,bottom:11}),
      showWindow:()=>{},setParent:()=>{},
      attributeValue:(_actor,attribute)=>{
        calls.push(`maximum:${attribute}`);
        return maximums[attribute]!;
      },
      call:(address,...args)=>{
        calls.push(`${address}:${args.slice(1).filter(value=>
          typeof value==='number'
        ).join(':')}`);
        if(address==='477adc')return 0;
        if(address in types)return types[address]!;
        if(address in values)return values[address]!;
        return 0;
      }
    }
  );
  expect(calls).toEqual([
    'maximum:0','maximum:2','maximum:1','maximum:3','maximum:4',
    '477adc:',
    '41df90:','41dfd0:','41dfb0:','41dff0:','41e010:',
    '43f4fe:','43f5e3:','43f595:','43f631:','43f67f:',
    '4613f3:0:0:0:38','461448:295:246:400',
    '46146f:0:8'
  ]);
});

it('keeps a mode-3 gauge single-valued instead of manufacturing a denominator',()=>{
  const calls:string[]=[];
  const maximums:Record<number,number>={0:246,2:163,1:254,3:157,4:159};
  const values:Record<string,number>={
    '43f4fe':295,'43f5e3':163,'43f595':304,'43f631':188,'43f67f':190
  };
  const types:Record<string,number>={
    '41df90':6,'41dfd0':3,'41dfb0':6,'41dff0':6,'41e010':6
  };
  nativeDrawUnitInfoGauge476b85(
    'dc',0x567,{bytes:new Uint8Array(0)},{ // Control 0x567 is spirit.
      dialogControlId:()=>0x567,
      clientRect:()=>({left:1,top:1,right:94,bottom:11}),
      showWindow:()=>{},setParent:()=>{},
      attributeValue:(_actor,attribute)=>maximums[attribute]!,
      call:(address,...args)=>{
        if(address==='461448'){
          calls.push(args.slice(1).filter(value=>
            typeof value==='number'
          ).join(':'));
        }
        if(address==='477adc')return 0;
        if(address in types)return types[address]!;
        if(address in values)return values[address]!;
        return 0;
      }
    }
  );
  // 0x476B85 writes maximum=163 and current=0 at +0/+4. This is the exact
  // input that makes 0x46146F choose its single-value text branch.
  expect(calls).toEqual(['163:0:400']);
});
