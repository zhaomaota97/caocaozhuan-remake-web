import {
  copyFileSync,mkdirSync,statSync
} from 'node:fs';
import {join,resolve} from 'node:path';

const root=resolve(import.meta.dirname,'..');
const source=resolve(root,'../sanguozhi');
const destination=join(
  root,'public/assets/native-extracted/raw'
);
mkdirSync(destination,{recursive:true});

for(const name of ['Hitarea.e5','Effarea.e5']){
  const input=join(source,name);
  const output=join(destination,name);
  copyFileSync(input,output);
  if(statSync(output).size!==statSync(input).size){
    throw new Error(`Native area container ${name} was not copied exactly`);
  }
  console.log(`${name}: ${statSync(output).size} bytes`);
}
