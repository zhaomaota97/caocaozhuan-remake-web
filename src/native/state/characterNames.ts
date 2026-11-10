import characterCsv from '../../../data/mappings/characters.csv?raw';

const characterNames=new Map<number,string>();
for(const line of characterCsv.replace(/^\uFEFF/,'').trim().split(/\r?\n/).slice(1)){
  const columns=line.split(',');
  const index=Number.parseInt(columns[0]??'',10);
  const name=columns[1]??'';
  if(Number.isInteger(index)&&name)characterNames.set(index,name);
}

export function nativeCapturedCharacterName(unitId:number):string{
  const id=unitId>>>0;
  if(id>=0x200)return '';
  return characterNames.get(id)??'';
}
