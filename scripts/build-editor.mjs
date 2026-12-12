import {mkdir,writeFile,copyFile,readFile,mkdtemp,rename} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {publicCollections} from './public-collections.mjs';

export async function buildEditor(root) {
  const out=path.join(root,'dist');
  const artifacts=path.join(root,'artifacts');
  await mkdir(artifacts,{recursive:true});
  // Build from an allowlist in a fresh directory. Never publish old output.
  const stage=await mkdtemp(path.join(artifacts,'build-stage-'));
  await mkdir(path.join(stage,'editor'));
  for(const file of ['index.html','style.css','app.js','document.js','calendar.js'])
    await copyFile(path.join(root,'editor',file),path.join(stage,'editor',file));
  const assets=path.join(root,'assets/covers/infantil');
  const manifest=JSON.parse(await readFile(path.join(assets,'manifest.json'),'utf8'));
  await mkdir(path.join(stage,'assets/covers/infantil'),{recursive:true});
  for(const file of ['manifest.json',...manifest.covers.flatMap(c=>[c.normal,c.focus])]) {
    if(!/^[a-z0-9.-]+$/.test(file) || file==='.' || file==='..') throw new Error('Caminho de asset inválido');
    await copyFile(path.join(assets,file),path.join(stage,'assets/covers/infantil',file));
  }
  await mkdir(path.join(stage,'descobrir'));
  await copyFile(path.join(root,'descobrir/index.html'),path.join(stage,'descobrir/index.html'));
  const linhas='assets/covers/linhas';
  await mkdir(path.join(stage,linhas),{recursive:true});
  const discovery=['recentes','em-alta','aclamados'];
  const stills=['aventura','cinema-tv','drama','familia','guerra','indicados','infantil',
    'misterio','musica','noticias','novelas','reality','romance','talk-shows','vencedores'];
  const files=[...discovery.flatMap(id=>[id+'.png',id+'.gif']),...stills.map(id=>id+'.png')];
  for(const file of files)
    await copyFile(path.join(root,linhas,file),path.join(stage,linhas,file));
  await writeFile(path.join(stage,'Kazuji.json'), JSON.stringify(publicCollections, null, 2) + '\n');
  // Preserve any previous output, including unexpected user files, outside dist.
  const backup=await mkdtemp(path.join(artifacts,'build-backup-'));
  let archived=false;
  try {await rename(out,path.join(backup,'dist'));archived=true;}
  catch(error) {if(error.code!=='ENOENT') throw error;}
  try {await rename(stage,out);}
  catch(error) {if(archived) await rename(path.join(backup,'dist'),out);throw error;}
  return {out,backup:archived?path.join(backup,'dist'):null};
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const result=await buildEditor(fileURLToPath(new URL('../',import.meta.url)));
  console.log('Build estático: dist/editor/index.html e dist/descobrir/index.html.');
  if(result.backup) console.log('Saída anterior preservada fora do pacote:',result.backup);
}
