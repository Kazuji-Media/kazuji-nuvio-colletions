import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdir,mkdtemp,writeFile,readFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildEditor} from '../scripts/build-editor.mjs';
const artifacts=fileURLToPath(new URL('../artifacts/',import.meta.url));
async function fixture() {
 await mkdir(artifacts,{recursive:true});const root=await mkdtemp(path.join(artifacts,'test-build-'));
 await mkdir(path.join(root,'editor'));
 for(const file of ['index.html','style.css','app.js','document.js','calendar.js']) await writeFile(path.join(root,'editor',file),'fixture');
 const assets=path.join(root,'assets/covers/infantil');await mkdir(assets,{recursive:true});
 const covers=Array.from({length:8},(_,i)=>({normal:`${i}-normal.png`,focus:`${i}-focus.png`}));
 await writeFile(path.join(assets,'manifest.json'),JSON.stringify({covers}));
 for(const c of covers) for(const file of [c.normal,c.focus]) await writeFile(path.join(assets,file),'synthetic PNG placeholder');
 return {root,covers};
}
async function files(root,prefix='') {
 const list=[];for(const e of await readdir(root,{withFileTypes:true})) {
  const rel=path.join(prefix,e.name);if(e.isDirectory())list.push(...await files(path.join(root,e.name),rel));else list.push(rel);
 }return list.sort();
}
test('build em filesystem real exclui resíduos do pacote e preserva saída antiga fora dele',async()=>{
 const {root,covers}=await fixture();await mkdir(path.join(root,'dist/private'),{recursive:true});
 await writeFile(path.join(root,'dist/private/export.json'),'private sentinel');
 const result=await buildEditor(root);
 const expected=['editor/index.html','editor/style.css','editor/app.js','editor/document.js','editor/calendar.js','assets/covers/infantil/manifest.json',...covers.flatMap(c=>[c.normal,c.focus].map(f=>`assets/covers/infantil/${f}`))].sort();
 assert.deepEqual(await files(result.out),expected);assert.equal(expected.length,22);
 assert.equal(await readFile(path.join(result.backup,'private/export.json'),'utf8'),'private sentinel');
 await writeFile(path.join(root,'dist/stale.json'),'new sentinel');await buildEditor(root);
 assert.deepEqual(await files(result.out),expected);
});
test('falha na cópia não substitui último pacote válido',async()=>{
 const {root}=await fixture();await mkdir(path.join(root,'dist'));await writeFile(path.join(root,'dist/old.txt'),'last good');
 await writeFile(path.join(root,'assets/covers/infantil/manifest.json'),JSON.stringify({covers:[{normal:'missing.png',focus:'missing.png'}]}));
 await assert.rejects(buildEditor(root));assert.equal(await readFile(path.join(root,'dist/old.txt'),'utf8'),'last good');
});
