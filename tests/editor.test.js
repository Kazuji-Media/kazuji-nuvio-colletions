import test from 'node:test';
import assert from 'node:assert/strict';
import {Document,parse,at,val,safeUrl,MAX_BYTES} from '../editor/document.js';
import {calendar,easter,saoPauloDate} from '../editor/calendar.js';
const fixture='[\r\n {"id":"c","title":"Coleção","unknown":{"deep":[9223372036854775807,{"n":1e999}]},"folders":[{"id":"f","title":"Pasta","sources":[{"provider":"trakt","traktListId":9223372036854775807,"custom":{"a":true}}]}]}\r\n]\r\n';
test('roundtrip sem edição preserva todos os bytes e backup imutável',()=>{const d=new Document(fixture);assert.equal(d.text,fixture);d.set([0,'title'],'Nova');assert.equal(d.backup(),fixture);assert.match(d.text,/9223372036854775807/);assert.match(d.text,/1e999/);assert.match(d.text,/"custom":\{"a":true\}/);d.undo();assert.equal(d.text,fixture);});
test('edição local preserva campos aninhados desconhecidos e Long',()=>{const d=new Document(fixture);d.editSource([0,'folders',0],'sources',0,['title'],'Minha lista');assert.equal(val(at(d.root,[0,'folders',0,'sources',0]),'traktListId'),'9223372036854775807');assert.ok(d.text.includes('"custom":{"a":true}'));assert.ok(d.text.includes('"unknown":{"deep":[9223372036854775807,{"n":1e999}]}'));});
test('parser rejeita repetidas, escapadas, perigosas e sintaxe inválida',()=>{for(const s of ['{"a":1,"a":2}','{"a":1,"\\u0061":2}','{"__proto__":{}}','{"a":{"constructor":1}}','[1,]','{"x":1,}','[01]','[NaN]','"bad\n"','true false'])assert.throws(()=>parse(s));});
test('limites de tamanho e profundidade',()=>{assert.throws(()=>parse(' '.repeat(MAX_BYTES+1)),/5 MiB/);assert.throws(()=>parse('['.repeat(66)+'0'+']'.repeat(66)),/profundidade/);});
test('IDs duplicados nunca são deduplicados',()=>{assert.throws(()=>new Document('[{"id":"c","title":"a","folders":[]},{"id":"c","title":"b","folders":[]}]'),/duplicado/);assert.throws(()=>new Document('[{"id":"c","title":"a","folders":[{"id":"f","title":"a"},{"id":"f","title":"b"}]}]'),/duplicado/);});
test('arrays, raiz e tipos são validados por caminho',()=>{for(const s of ['[]','{}','[{"id":1,"title":"c","folders":[]}]','[{"id":"c","title":"c","folders":{}}]','[{"id":"c","title":"c","folders":[{"id":"f","title":"f","sources":{}}]}]'])assert.throws(()=>new Document(s),/\$/);});
test('sources vazio versus legacy preenchido é importação ambígua',()=>{assert.throws(()=>new Document('[{"id":"c","title":"c","folders":[{"id":"f","title":"f","sources":[],"catalogSources":[{"addonId":"a","type":"movie","catalogId":"b"}]}]}]'),/divergem/);});
test('dois arrays bloqueiam edição e fonte desconhecida é opaca',()=>{const base='[{"id":"c","title":"c","folders":[{"id":"f","title":"f","sources":[{"provider":"addon","addonId":"a","type":"movie","catalogId":"b"}],"catalogSources":[]}]}]';const d=new Document(base);assert.throws(()=>d.editSource([0,'folders',0],'sources',0,['genre'],'Ação'),/Dois arrays/);const unknown=new Document(base.replace('"addon"','"futuro"').replace(',"catalogSources":[]',''));assert.throws(()=>unknown.editSource([0,'folders',0],'sources',0,['genre'],'Ação'),/desconhecida/);assert.equal(unknown.text,unknown.original);});
test('reordenação mantém tokens e restaura backup',()=>{const d=new Document('[{"id":"a","title":"A","folders":[],"n":9223372036854775807},{"id":"b","title":"B","folders":[]}]');d.reorder([],0,1);assert.equal(val(d.root.children[0],'id'),'b');assert.match(d.text,/9223372036854775807/);d.undo();assert.equal(d.text,d.backup());});
test('URLs novas restringem esquemas e endereços locais',()=>{assert.equal(safeUrl('https://example.org/a.png'),'https://example.org/a.png');for(const u of ['http://example.org','javascript:alert(1)','data:image/png,x','https://localhost/a','https://192.168.1.1/a','https://[::1]/a','https://host.local/a','https://u:p@example.org'])assert.throws(()=>safeUrl(u));});
test('edição inválida é transacional e provider é protegido',()=>{const d=new Document(fixture);assert.throws(()=>d.set([0,'folders',0,'sources',0,'provider'],'tmdb'),/protegido/);assert.throws(()=>d.set([0,'title'],42),/string/);assert.equal(d.text,fixture);assert.equal(d.history.length,0);});
test('calendário: limites Natal e Halloween incluindo virada',()=>{for(const date of ['2025-12-01','2025-12-31','2026-01-01','2026-01-06'])assert.ok(calendar(date).seasons.includes('Natal'));for(const date of ['2025-11-30','2026-01-07'])assert.ok(!calendar(date).seasons.includes('Natal'));for(const date of ['2026-10-01','2026-10-31'])assert.ok(calendar(date).seasons.includes('Halloween'));for(const date of ['2026-09-30','2026-11-01'])assert.ok(!calendar(date).seasons.includes('Halloween'));});
test('Páscoa móvel e janelas inclusivas em ano bissexto',()=>{assert.equal(easter(2024).toISOString().slice(0,10),'2024-03-31');for(const date of ['2024-03-17','2024-04-07'])assert.ok(calendar(date).seasons.includes('Páscoa'));for(const date of ['2024-03-16','2024-04-08'])assert.ok(!calendar(date).seasons.includes('Páscoa'));assert.equal(calendar('2024-02-29').weekStart,'2024-02-29');assert.equal(calendar('2024-02-29').weekEnd,'2024-03-06');assert.throws(()=>calendar('2025-02-29'));});
test('semana quinta–quarta cruza ano e respeita fuso SP',()=>{assert.equal(calendar('2026-01-01').weekStart,'2026-01-01');assert.equal(calendar('2025-12-31').weekStart,'2025-12-25');assert.equal(saoPauloDate(new Date('2026-01-01T01:00:00Z')),'2025-12-31');});
test('edição de filtros preserva separadores e extensões',()=>{const d=new Document('[{"id":"c","title":"C","folders":[{"id":"f","title":"F","sources":[{"provider":"tmdb","tmdbSourceType":"DISCOVER","mediaType":"MOVIE","filters":{"withGenres":"16,35|12","extension":{"x":9223372036854775807}}}]}]}]');d.editSource([0,'folders',0],'sources',0,['filters','withGenres'],'16|35,12');assert.match(d.text,/"withGenres":"16\|35,12"/);assert.match(d.text,/"extension":\{"x":9223372036854775807\}/);assert.throws(()=>d.editSource([0,'folders',0],'sources',0,['tmdbSourceType'],'DIRECTOR'),/tmdbId/);d.editSource([0,'folders',0],'sources',0,['tmdbId'],'123',{raw:true});d.editSource([0,'folders',0],'sources',0,['tmdbSourceType'],'DIRECTOR');assert.throws(()=>d.editSource([0,'folders',0],'sources',0,['tmdbId'],'0',{raw:true}),/positivo/);});
test('Long editado continua exato e rejeita estouro',()=>{const d=new Document(fixture);d.editSource([0,'folders',0],'sources',0,['traktListId'],'9223372036854775806',{raw:true});assert.match(d.text,/"traktListId":9223372036854775806/);assert.throws(()=>d.editSource([0,'folders',0],'sources',0,['traktListId'],'9223372036854775808',{raw:true}),/64 bits/);});
test('HTTP existente é preservado com aviso e nunca normalizado',()=>{const text='[{"id":"c","title":"C","folders":[{"id":"f","title":"F","coverImageUrl":"http://example.org/a","sources":[]}]}]';const d=new Document(text);assert.equal(d.text,text);assert.match(d.warnings.join(' '),/HTTP preservado/);});

test('campos opcionais null preservados sem exigir mediaType em fonte TMDB',()=>{
 const text='[{"id":"c","title":"C","backdropImageUrl":null,"folders":[{"id":"f","title":"F","coverImageUrl":null,"focusGifUrl":null,"sources":[{"provider":"tmdb","tmdbSourceType":"DISCOVER","tmdbId":null,"title":null,"sortBy":null,"filters":null},{"provider":"addon","addonId":"a","type":"movie","catalogId":"c","genre":null}]}]}]';
 const d=new Document(text);assert.equal(d.text,text);d.set([0,'title'],'Nova');assert.match(d.text,/"filters":null/);assert.match(d.text,/"genre":null/);
});
test('títulos vazios e novos IDs Trakt não positivos são rejeitados',()=>{
 const d=new Document(fixture);assert.throws(()=>d.set([0,'title'],'  '),/título vazio/);
 for(const id of ['0','-1'])assert.throws(()=>d.editSource([0,'folders',0],'sources',0,['traktListId'],id,{raw:true}),/positivo/);
 assert.equal(d.text,fixture);
});

test('tipos dos filtros conhecidos rejeitam edições inválidas sem modificar documento',()=>{
 const text='[{"id":"c","title":"C","folders":[{"id":"f","title":"F","sources":[{"provider":"tmdb","tmdbSourceType":"DISCOVER","filters":{"voteCountGte":100,"voteAverageGte":7.5,"year":2026,"withGenres":"16|35","voteAverageLte":null,"extension":{"value":true}}}]}]}]';
 const d=new Document(text);
 for(const key of ['voteCountGte','voteAverageGte','year']) for(const bad of ['{}','[]','true','"abc"','1e999']) {
  assert.throws(()=>d.editSource([0,'folders',0],'sources',0,['filters',key],bad,{raw:true}));
  assert.equal(d.text,text);assert.equal(d.history.length,0);
 }
 for(const bad of ['1.5','2147483648']) assert.throws(()=>d.editSource([0,'folders',0],'sources',0,['filters','voteCountGte'],bad,{raw:true}),/32 bits/);
 assert.throws(()=>d.editSource([0,'folders',0],'sources',0,['filters','withGenres'],'{}',{raw:true}),/string/);
 d.editSource([0,'folders',0],'sources',0,['filters','voteAverageGte'],'8.25',{raw:true});
 assert.match(d.text,/"voteAverageGte":8.25/);assert.match(d.text,/"extension":\{"value":true\}/);
});

test('resumo usa nomes legíveis e edição sem efeito não gera histórico',()=>{
 const d=new Document(fixture);d.set([0,'title'],'Coleção');assert.equal(d.history.length,0);
 d.set([0,'folders',0,'tileShape'],'LANDSCAPE');assert.equal(d.history[0].summary,'Coleção → Pasta: alteração em Formato.');
 d.set([0,'folders',0,'tileShape'],'LANDSCAPE');assert.equal(d.history.length,1);
 assert.match(d.history[0].label,/0.folders.0.tileShape/);
});

const selectedFolder = [0, 'folders', 0];
const spielberg = {provider: 'tmdb', tmdbSourceType: 'PERSON', tmdbId: 488};

function exportWithSources(sources, extraFolderFields = {}) {
  const folders = [{id: 'f', title: 'Spielberg', sources, ...extraFolderFields}];
  return JSON.stringify([{id: 'c', title: 'Diretores', folders}], null, 2);
}

test('restringe uma única fonte de pessoa e desfaz os dois campos juntos', () => {
  const text = exportWithSources([
    {...spielberg, mediaType: 'TV', sortBy: 'popularity.desc', filters: {withGenres: '16,35|12'}},
    {provider: 'trakt', traktListId: 5715},
  ], {catalogSources: [], extra: {id: 5715}}).replaceAll('5715', '9223372036854775807');
  const doc = new Document(text);
  assert.throws(() => doc.editSource(selectedFolder, 'sources', 0, ['mediaType'], 'MOVIE'), /Dois arrays/);
  assert.ok(doc.restrictTmdbSourceToDirectedMovies(selectedFolder, 0));
  assert.equal(doc.text, text.replace('"PERSON"', '"DIRECTOR"').replace('"TV"', '"MOVIE"'));
  assert.match(doc.history[0].summary, /Fonte 1.*488/);
  assert.equal(doc.restrictTmdbSourceToDirectedMovies(selectedFolder, 0), false);
  assert.equal(doc.history.length, 1);
  assert.equal(doc.backup(), text);
  doc.undo();
  assert.equal(doc.text, text);
});

test('campo de mídia ausente ou nulo e grafias aceitas pelos clientes', () => {
  for (const media of [{}, {mediaType: null}]) {
    const doc = new Document(exportWithSources([{...spielberg, ...media}]));
    assert.ok(doc.restrictTmdbSourceToDirectedMovies(selectedFolder, 0));
    assert.equal(val(at(doc.root, [...selectedFolder, 'sources', 0]), 'mediaType'), 'MOVIE');
    doc.undo();
    assert.equal(doc.text, doc.original);
  }
  const text = exportWithSources([{...spielberg, provider: 'TMDB', tmdbSourceType: 'person',
    tmdbId: 2147483647, mediaType: 'movie'}]);
  const doc = new Document(text);
  assert.ok(doc.restrictTmdbSourceToDirectedMovies(selectedFolder, 0));
  assert.equal(doc.text, text.replace('"person"', '"DIRECTOR"'));
  const alreadySet = new Document(text.replace('"person"', '"director"'));
  assert.equal(alreadySet.restrictTmdbSourceToDirectedMovies(selectedFolder, 0), false);
  assert.equal(alreadySet.text, alreadySet.original);
  assert.equal(alreadySet.history.length, 0);
});

test('fontes incompatíveis, IDs inválidos e duas listas preenchidas preservam o original', () => {
  const inputs = [
    exportWithSources([spielberg], {catalogSources: [{addonId: 'a', type: 'movie', catalogId: 'b'}]}),
    exportWithSources([{provider: 'addon', addonId: 'a', type: 'movie', catalogId: 'b'}]),
    exportWithSources([{provider: 'trakt', traktListId: 1}]),
    exportWithSources([{provider: 'future', untouched: true}]),
    exportWithSources([{...spielberg, provider: 'TMDB', mediaType: {extension: true}}]),
    ...['COMPANY','DISCOVER','NETWORK','LIST','COLLECTION'].map(tmdbSourceType =>
      exportWithSources([{...spielberg, tmdbSourceType}])),
    ...[undefined,null,0,-1,2147483648].map(tmdbId => exportWithSources([{...spielberg, tmdbId}])),
    exportWithSources([spielberg]).replace('488', '9'.repeat(1000)),
  ];
  for (const text of inputs) {
    const doc = new Document(text);
    assert.throws(() => doc.restrictTmdbSourceToDirectedMovies(selectedFolder, 0));
    assert.equal(doc.text, text);
    assert.equal(doc.history.length, 0);
  }
});
