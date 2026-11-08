import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {describe,expect,it} from 'vitest';
import {nativeBlendIndexedPixels} from '../../src/native/functions/palette';

const fixture=JSON.parse(readFileSync(
  'tests/fixtures/native-portrait-dissolve.json','utf8'
)) as {
  width:number;height:number;invert:boolean;sampleOpacity:number;
  sourceBase64:string;destinationBase64:string;
  sourcePaletteBase64:string;destinationPaletteBase64:string;
  lookupBase64:string;
  frames:Array<{frame:number;pixelsBase64:string;sha256:string}>;
};

describe('native portrait dissolve',()=>{
  it('matches all fifteen 0x42FD5A frames byte-for-byte',()=>{
    const source=Buffer.from(fixture.sourceBase64,'base64');
    const destination=Buffer.from(fixture.destinationBase64,'base64');
    const sourcePalette=Buffer.from(fixture.sourcePaletteBase64,'base64');
    const destinationPalette=Buffer.from(
      fixture.destinationPaletteBase64,'base64'
    );
    const lookup=Buffer.from(fixture.lookupBase64,'base64');
    expect(fixture.frames.map(row=>row.frame))
      .toEqual(Array.from({length:15},(_,index)=>15-index));
    expect(new Set(fixture.frames.map(row=>row.sha256)).size).toBe(15);
    for(const row of fixture.frames){
      const output=new Uint8Array(fixture.width*fixture.height);
      nativeBlendIndexedPixels({
        width:fixture.width,height:fixture.height,
        source,destination,output,palette:sourcePalette,
        destinationPalette,lookup,
        opacity:row.frame,sampleOpacity:fixture.sampleOpacity,
        invert:fixture.invert
      });
      const expected=Buffer.from(row.pixelsBase64,'base64');
      const actual=Buffer.from(output);
      const differences:Array<{index:number;actual:number;expected:number}>= [];
      for(let index=0;index<expected.length;index++){
        if(actual[index]!==expected[index])differences.push({
          index,actual:actual[index]!,expected:expected[index]!
        });
      }
      expect(differences.slice(0,4),`frame ${row.frame}`).toEqual([]);
      expect(differences.length,`frame ${row.frame} mismatch count`).toBe(0);
      expect(createHash('sha256').update(output).digest('hex'))
        .toBe(row.sha256);
    }
  });
});
