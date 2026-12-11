import {mkdir,copyFile,readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const out=path.join(root,'dist');
await mkdir(path.join(out,'editor'),{recursive:true});
for(const file of ['index.html','style.css','app.js','document.js','calendar.js'])await copyFile(path.join(root,'editor',file),path.join(out,'editor',file));
const assets=path.join(root,'assets/covers/infantil');
const manifest=JSON.parse(await readFile(path.join(assets,'manifest.json'),'utf8'));
await mkdir(path.join(out,'assets/covers/infantil'),{recursive:true});
for(const file of ['manifest.json',...manifest.covers.flatMap(c=>[c.normal,c.focus])]){
 if(!/^[a-z0-9.-]+$/.test(file))throw new Error('Caminho de asset inválido');
 await copyFile(path.join(assets,file),path.join(out,'assets/covers/infantil',file));
}
console.log('Build estático: dist/editor/index.html (somente editor e galeria infantil).');
