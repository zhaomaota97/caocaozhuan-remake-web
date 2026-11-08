import {expect,it} from 'vitest';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import combo from '../../data/mappings/native-shop-combo.json';
import dropdown from '../../docs/reverse-engineering/native-live-ui-states-20261025/shop-combo/manifest.json';
import ownerDraw from '../../docs/reverse-engineering/native-live-ui-states-20261025/shop-combo-owner-draw/manifest.json';

it('uses the owner-draw shop ComboBox drop-button capture',()=>{
  expect(combo.controlStyle).toBe('CBS_OWNERDRAWFIXED 0x50210023');
  expect(combo.comboRect).toEqual([380,9,150,24]);
  expect(combo.buttonRect).toEqual([131,0,150,24]);
  expect(Object.keys(combo.captures).sort()).toEqual(['327','328']);
  expect(combo.captures['327'].url).toBe(
    '/assets/ui/native-shop-combo-button-327.png'
  );
  expect(combo.captures['328'].url).toBe(
    '/assets/ui/native-shop-combo-button-328.png'
  );
  expect(Object.keys(combo.fields).sort()).toEqual(['327','328']);
  expect(combo.fields['327'].url).toBe(
    '/assets/ui/native-shop-combo-field-327.png'
  );
  expect(combo.fields['328'].url).toBe(
    '/assets/ui/native-shop-combo-field-328.png'
  );
  expect(Object.keys(combo.disabled).sort()).toEqual(['327','328']);
  expect(combo.disabled['327']).toEqual({
    url:'/assets/ui/native-shop-combo-disabled-327.png',
    sha256:'c88de0e5ca654b5a09098b12658f8563edae05e056e7b39386eb8a190e3ad44a'
  });
  expect(combo.disabled['328'].url).toBe(
    '/assets/ui/native-shop-combo-disabled-328.png'
  );
});

it('copies the live disabled ComboBox captures byte for byte',()=>{
  for(const resource of ['327','328'] as const){
    const native=readFileSync(
      `docs/reverse-engineering/native-live-ui-states-20261025/`
      +`shop-combo/resource-${resource}-combo-disabled.png`
    );
    const web=readFileSync(
      `public/assets/ui/native-shop-combo-disabled-${resource}.png`
    );
    const hash=createHash('sha256').update(native).digest('hex');
    expect(hash).toBe(combo.disabled[resource].sha256);
    expect(web.equals(native),`resource ${resource}`).toBe(true);
  }
});

it('records the native owner-draw ComboLBox row geometry',()=>{
  expect(dropdown.count).toBe(4);
  expect(dropdown.listSize).toEqual([150,66]);
  expect(dropdown.rcItem[3]).toBe(18);
  expect(dropdown.rcButton[2]).toBe(15);
  expect(dropdown.rcButton[3]).toBe(22);
});

it('records native ComboBox text colors, separator and glyph bounds',()=>{
  expect(ownerDraw.count).toBe(3);
  for(const row of ownerDraw.rows){
    expect(row.firstNameWidth).toBe(60);
    expect(row.separatorX).toBe(70);
    expect([row.textBounds?.[1],row.textBounds?.[3]]).toEqual([1, 12]);
  }
  expect(ownerDraw.rows[0].classBounds?.[0]).toBe(77);
  expect(ownerDraw.rows[0].colors).toEqual(expect.arrayContaining([
    [[0, 0, 0], expect.any(Number)]
  ]));
  expect(ownerDraw.rows[1].classColor).toBe(128);
  expect(ownerDraw.rows[1].colors).toEqual(expect.arrayContaining([
    [[128, 0, 0], expect.any(Number)]
  ]));
  const rows=ownerDraw.rows as unknown as Array<{
    width:number;
    textMetrics:{
      height:number;ascent:number;descent:number;
      internalLeading:number;externalLeading:number;
      averageWidth:number;maximumWidth:number;face:string;
    };
    logFont:{height:number;width:number;weight:number;face:string};
    colors:Array<[[number,number,number],number]>;
  }>;
  for(const row of rows){
    expect(row.textMetrics).toMatchObject({
      height:12,ascent:10,descent:2,internalLeading:0,
      externalLeading:2,averageWidth:6,maximumWidth:12,face:'宋体'
    });
    expect(row.logFont).toEqual({
      height:-12,width:0,weight:400,face:'宋体'
    });
    expect(row.colors[0]?.[0]).toEqual([255,255,255]);
    expect(row.colors.some(([color])=>
      color[0]===244&&color[1]===244&&color[2]===244
    )).toBe(false);
    expect(row.colors.some(([color])=>
      color[0]===224&&color[1]===224&&color[2]===224
    )).toBe(false);
  }
});
