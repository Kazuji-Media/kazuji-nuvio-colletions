import {Document,at,val,safeUrl,MAX_BYTES,directorMovieOption} from './document.js';
import {calendar,saoPauloDate} from './calendar.js';
const $=id=>document.getElementById(id);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const button=(text,action)=>{const b=el('button',text);b.type='button';b.onclick=()=>guard(action);return b;};
const guard=fn=>{try{const r=fn();if(r?.catch)r.catch(report);}catch(e){report(e);}};
const report=e=>{$('message').textContent=e.message;};
let doc,ci=0,fi=0,images=false,synthetic=false;
const cp=()=>[ci],fp=()=>[ci,'folders',fi];
const collection=()=>doc&&at(doc.root,cp()),folder=()=>doc&&at(doc.root,fp());
function change(fn,preserveForm=false){try{fn();}catch(e){if(!preserveForm)render();throw e;}images=false;$('message').textContent='Alteração aplicada somente nesta aba.';if(preserveForm){
 for(const [name,nodes] of [['Coleção',doc.root.children],['Pasta',collection().children.folders.children]]){const select=document.querySelector(`[data-selector="${name}"]`);if(select)nodes.forEach((n,i)=>{select.options[i].textContent=`${i+1}. ${val(n,'title')}`;});}
 const undo=$('undo-edit');if(undo)undo.disabled=!doc.history.length;
 if(folder())$('art-target').textContent=`Destino: ${val(collection(),'title')} → ${val(folder(),'title')}`;
 document.querySelectorAll('[data-source-path]').forEach(pre=>{const source=at(doc.root,JSON.parse(pre.dataset.sourcePath));pre.textContent=doc.text.slice(source.start,source.end);});
 renderPreview();renderExport();
 }else render();}
function field(parent,path,key,label,{choices,kind='string',source}={}){
  const node=at(doc.root,[...path,key]); const l=el('label',label);let input;
  if(choices){input=el('select');const current=node?.value;if(current && !choices.includes(current))choices=[current,...choices];for(const v of choices){const names={FOLLOW_LAYOUT:'Seguir layout do cliente',TABBED_GRID:'Grade com abas',ROWS:'Linhas',LANDSCAPE:'Paisagem · 16:9',POSTER:'Retrato · 2:3',SQUARE:'Quadrado'};const o=el('option',names[v]||v);o.value=v;input.append(o);}input.value=current??choices[0];}
  else {input=el('input');input.type='text';input.value=node?.type==='null'?'':node?.value??'';}
  if(kind==='boolean'){input=el('select');for(const [v,t] of [['','Padrão do cliente'],['true','Sim'],['false','Não']]){const o=el('option',t);o.value=v;input.append(o);}input.value=node?.type==='null'?'':node?.value??'';}
  if (source && !source.nested.length) input.dataset.sourceField = key;
  input.onchange = () => guard(() => {
    const previous = at(doc.root, [...path, key]);
    const details = source && input.closest('.source');
    try {
      change(() => {
        if (kind === 'boolean' && !input.value) throw new Error('Para remover um campo, restaure o arquivo original.');
        const options = {raw: kind === 'number' || kind === 'boolean'};
        if (source) doc.editSource(fp(), source.key, source.index, [...source.nested, key], input.value, options);
        else doc.set([...path, key], input.value, options);
      }, true);
      if (details) delete details.dataset.editError;
    } catch (error) {
      input.value = previous?.type === 'null' ? '' : previous?.value ?? '';
      if (details) details.dataset.editError = error.message;
      throw error;
    }
  });
  l.append(input);parent.append(l);
}
function selector(parent,label,nodes,current,onchange){const l=el('label',label),s=el('select');s.dataset.selector=label;nodes.forEach((n,i)=>{const o=el('option',`${i+1}. ${val(n,'title')}`);o.value=i;s.append(o);});s.value=current;s.onchange=()=>onchange(Number(s.value));l.append(s);parent.append(l);}
function order(parent,path,index,length){const row=el('div',undefined,'row');for(const [d,t]of[[-1,'↑ Mover antes'],[1,'↓ Mover depois']]){const b=button(t,()=>{change(()=>doc.reorder(path,index,d));if(path.length===0)ci+=d;else fi+=d;render();});b.disabled=index+d<0||index+d>=length;row.append(b);}parent.append(row);}
function render(){
 const root=$('editor');root.replaceChildren();
 if(!doc){root.append(el('p','Importe seu export atual ou explore um exemplo sintético. Nenhuma coleção real será criada.','empty'));renderPreview();renderExport();return;}
 const collections=doc.root.children;ci=Math.min(ci,collections.length-1);selector(root,'Coleção',collections,ci,n=>{ci=n;fi=0;images=false;render();});
 field(root,cp(),'title','Título da coleção');order(root,[],ci,collections.length);
 const cf=el('div',undefined,'fields');field(cf,cp(),'viewMode','Organização',{choices:['FOLLOW_LAYOUT','TABBED_GRID','ROWS']});field(cf,cp(),'pinToTop','Fixar no topo',{kind:'boolean'});root.append(cf);
 const folders=collection().children.folders.children;fi=Math.max(0,Math.min(fi,folders.length-1));
 if(folders.length){selector(root,'Pasta',folders,fi,n=>{fi=n;images=false;render();});field(root,fp(),'title','Título da pasta');order(root,[ci,'folders'],fi,folders.length);
 const fields=el('div',undefined,'fields');field(fields,fp(),'tileShape','Formato',{choices:['LANDSCAPE','POSTER','SQUARE']});field(fields,fp(),'hideTitle','Ocultar título',{kind:'boolean'});field(fields,fp(),'coverImageUrl','URL da capa (HTTPS)');field(fields,fp(),'focusGifUrl','URL da arte em foco (HTTPS)');field(fields,fp(),'focusGifEnabled','Ativar arte em foco',{kind:'boolean'});root.append(fields);
 const f=folder();root.append(el('h3','Fontes de conteúdo'));
 if(!f.children.sources?.children.length&&!f.children.catalogSources?.children.length)root.append(el('p','Esta pasta não tem fonte de conteúdo. A arte não cria um catálogo.'));
 for(const key of ['sources','catalogSources']) (f.children[key]?.children||[]).forEach((s,index)=>renderSource(root,s,key,index));
 $('art-target').textContent=`Destino: ${val(collection(),'title')} → ${val(f,'title')}`;
 }else {root.append(el('p','Esta coleção não tem pastas.'));$('art-target').textContent='Selecione uma coleção com pasta.';}
 const undo=button('Desfazer última alteração',()=>{doc.undo();images=false;render();});undo.id='undo-edit';undo.disabled=!doc.history.length;root.append(undo);renderPreview();renderExport();
}
const filterKeys=['withGenres','withoutGenres','releaseDateGte','releaseDateLte','voteAverageGte','voteAverageLte','voteCountGte','withOriginalLanguage','withOriginCountry','withKeywords','withoutKeywords','withCompanies','withoutCompanies','withNetworks','year','watchRegion','withWatchProviders','withoutWatchProviders'];
function addDirectorMovieControl(details, index) {
  const note = el('p');
  note.tabIndex = -1;
  const apply = button('Usar apenas filmes dirigidos', () => {
    // A click can blur a field, reject its pending edit and restore the old person ID.
    if (details.dataset.editError) {
      $('message').textContent = details.dataset.editError + ' O valor anterior foi restaurado. Confira a fonte.';
      delete details.dataset.editError;
      return;
    }
    change(() => doc.restrictTmdbSourceToDirectedMovies(fp(), index), true);
    const source = folder().children.sources.children[index];
    for (const input of details.querySelectorAll('[data-source-field]')) {
      const key = input.dataset.sourceField;
      if (key === 'tmdbSourceType' || key === 'mediaType') input.value = val(source, key);
    }
    refresh();
    note.focus();
  });
  function refresh() {
    const option = directorMovieOption(folder(), index);
    note.hidden = !option;
    apply.hidden = !option || !!option.error || (option.director && option.movie);
    if (!option) return;
    if (option.error) {
      note.textContent = option.error;
      return;
    }
    const configured = option.director && option.movie;
    const scope = folder().children.sources.children.length > 1
      ? ' As outras fontes continuam contribuindo para esta pasta.' : '';
    note.textContent = (configured
      ? `Esta fonte traz apenas filmes dirigidos pela pessoa de ID ${option.id} no TMDB.`
      : `Pessoa de ID ${option.id} no TMDB.`) + scope;
  }
  details.append(note, apply);
  details.addEventListener('change', refresh);
  refresh();
}

function renderSource(parent, source, key, index) {
  const details = el('details', undefined, 'source');
  const provider = key === 'catalogSources' ? 'addon' : val(source, 'provider');
  const path = [...fp(), key, index];
  details.append(el('summary', `Fonte ${index + 1} · ${provider} (${key})`));

  const bothArrays = folder().children.sources && folder().children.catalogSources;
  if (bothArrays) {
    details.append(el('p', 'Edição manual bloqueada porque a pasta contém as duas listas de fontes.'));
  } else if (!['addon', 'tmdb', 'trakt'].includes(provider)) {
    details.append(el('p', 'Edição manual indisponível para esta fonte.'));
  } else {
    const fields = el('div', undefined, 'fields');
    const keys = {
      addon: ['addonId', 'type', 'catalogId', 'genre'],
      tmdb: ['tmdbSourceType', 'tmdbId', 'mediaType', 'sortBy'],
      trakt: ['traktListId', 'title', 'mediaType', 'sortBy', 'sortHow'],
    };
    for (const name of keys[provider]) {
      field(fields, path, name, name, {
        kind: ['tmdbId','traktListId'].includes(name) ? 'number' : 'string',
        source: {key, index, nested: []},
      });
    }
    details.append(fields);
    if (provider === 'tmdb' && source.children.filters?.type === 'object') {
      const filters = el('div', undefined, 'fields');
      for (const name of filterKeys) {
        const node = source.children.filters.children[name];
        if (!node || !['string','number','boolean'].includes(node.type)) continue;
        field(filters, [...path, 'filters'], name, name, {
          kind: node.type, source: {key, index, nested: ['filters']},
        });
      }
      if (filters.childElementCount) {
        details.append(el('p', 'Mantenha as vírgulas e barras dos filtros que contêm vários IDs.'), filters);
      }
    }
  }
  if (key === 'sources' && provider.toLowerCase() === 'tmdb') addDirectorMovieControl(details, index);
  const raw = el('details');
  const sourceText = el('pre', doc.text.slice(source.start, source.end));
  sourceText.dataset.sourcePath = JSON.stringify(path);
  raw.append(el('summary','Ver objeto original / atual'), sourceText);
  details.append(raw);
  parent.append(details);
}
function renderPreview(){const p=$('preview');p.replaceChildren();if(!doc){p.append(el('p','Sua organização aparecerá aqui.','muted'));return;}
 for(const c of doc.root.children){p.append(el('h3',val(c,'title')));for(const f of c.children.folders.children){const tile=el('div',undefined,`preview-tile ${val(f,'tileShape')||'LANDSCAPE'}`);tile.setAttribute('aria-label',val(f,'title'));const focus=$('preview-state').value==='focus'&&val(f,'focusGifEnabled')!=='false';const art=(focus&&val(f,'focusGifUrl'))||val(f,'coverImageUrl');if(images&&art){try{const img=el('img');img.alt=val(f,'title');img.loading='lazy';img.referrerPolicy='no-referrer';img.src=safeUrl(art);img.onerror=()=>{img.replaceWith(el('small','Não foi possível carregar esta arte.'));};tile.append(img);}catch {tile.append(el('small','Arte preservada; carregamento bloqueado.'));}}if(val(f,'hideTitle')!=='true')tile.append(el('strong',val(f,'title')));tile.append(el('p',`${(f.children.sources?.children||f.children.catalogSources?.children||[]).length} fonte(s)`));p.append(tile);}}
}
function download(name,text){const a=el('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);}
function renderExport(){const p=$('export-body');p.replaceChildren();if(!doc){p.append(el('p','Importe um arquivo para conferir o resultado.'));return;}
 p.append(el('p',synthetic?'EXEMPLO SINTÉTICO — não é uma coleção real.':'O backup contém exatamente o arquivo importado.'));
 const warnings=el('div');for(const w of doc.warnings)warnings.append(el('p',w,'note'));p.append(warnings);
 p.append(el('h3',`${doc.history.length} alteração(ões)`));const list=el('ul');doc.history.forEach(h=>list.append(el('li',h.summary)));if(!doc.history.length)list.append(el('li','Sem alterações: saída idêntica ao original, byte a byte.'));p.append(list);if(doc.history.length){const technical=el('details');technical.append(el('summary','Detalhes técnicos das alterações'),el('pre',doc.history.map(h=>h.label).join('\n')));p.append(technical);}
 for(const [title,text]of[['Antes · backup original',doc.backup()],['Depois · JSON para exportação',doc.text]]){const d=el('details');d.append(el('summary',title),el('pre',text));p.append(d);}
 const target=el('select');for(const [v,t]of[['','Escolha onde importar'],['tv','Nuvio TV'],['mobile','Nuvio celular']]){const o=el('option',t);o.value=v;target.append(o);}const label=el('label','Destino');label.append(target);p.append(label);const effect=el('p',undefined,'note');p.append(effect);
 const confirmed=el('input');confirmed.type='checkbox';const confirmLabel=el('label','Conferi o resumo, o destino e baixei meu backup.');confirmLabel.append(confirmed);p.append(confirmLabel);
 const out=button('Baixar JSON editado',()=>download(synthetic?'exemplo-sintetico.json':'colecoes-editadas.json',doc.text));out.disabled=true;
 const update=()=>{effect.textContent=target.value==='tv'?`Ao importar este arquivo na TV, serão consideradas ${doc.root.children.length} coleção(ões). IDs já existentes serão substituídos mantendo sua posição; coleções ausentes deste arquivo permanecem. Reordenar aqui não garante mudar a ordem na TV.`:target.value==='mobile'?`Celular: este arquivo substituirá todo o conjunto e sua ordem por ${doc.root.children.length} coleção(ões). Coleções ausentes serão removidas do conjunto importado.`:'Selecione o destino antes de baixar.';out.disabled=!target.value||!confirmed.checked;};target.onchange=update;confirmed.onchange=update;update();p.append(button('1. Baixar backup original',()=>download('colecoes-backup-original.json',doc.backup())),out);
 p.append(el('p','Campos desconhecidos foram preservados; isso não garante aceitação pelo cliente. Nenhum dado é enviado ao Nuvio.','muted'));
}
async function loadFile(file){if(!file)return;if(file.size>MAX_BYTES)throw new Error('Arquivo maior que 5 MiB');const text=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(await file.arrayBuffer());const next=new Document(text);doc=next;ci=fi=0;images=false;synthetic=false;$('origin').textContent=file.name;$('message').textContent='Arquivo importado somente nesta aba.';render();}
$('import').onchange=e=>guard(()=>loadFile(e.target.files[0]));
$('example').onclick=()=>guard(()=>{doc=new Document('[\n  {"id":"exemplo-sintetico","title":"EXEMPLO SINTÉTICO","folders":[{"id":"pasta-exemplo","title":"Pasta sem catálogo real","tileShape":"LANDSCAPE","sources":[]}]}\n]\n');ci=fi=0;images=false;synthetic=true;$('origin').textContent='EXEMPLO SINTÉTICO';$('message').textContent='Exemplo sem catálogo, para explorar o editor.';render();});
document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{document.querySelectorAll('.panel').forEach(p=>p.hidden=p.id!==b.dataset.tab);document.querySelectorAll('[data-tab]').forEach(n=>n.removeAttribute('aria-current'));b.setAttribute('aria-current','page');});
$('preview-state').onchange=renderPreview;
$('screen').onchange=e=>{$('preview').className=`preview ${e.target.value}`;};$('load-images').onclick=()=>{images=true;renderPreview();};
$('date').value=saoPauloDate();function showCalendar(){const c=calendar($('date').value),p=$('calendar-result');p.replaceChildren(el('h3',c.seasons.join(' + ')||'Sem campanha sazonal'),el('p',`Semana: ${c.weekStart} a ${c.weekEnd} · quinta a quarta`),el('p',`Páscoa: ${c.easterStart} a ${c.easterEnd} (data: ${c.easter})`),el('p','Natal: 1/dez a 6/jan · Halloween: outubro inteiro'));}$('date').onchange=()=>guard(showCalendar);showCalendar();
$('gallery-load').onclick=()=>guard(async()=>{const response=await fetch('../assets/covers/infantil/manifest.json');if(!response.ok)throw new Error('Não foi possível abrir o manifesto');const manifest=await response.json();$('gallery').replaceChildren();for(const cover of manifest.covers){const card=el('article',undefined,'art-card'),img=el('img');img.alt=cover.label;img.loading='lazy';img.src=`../assets/covers/infantil/${cover.normal}`;const view=button('Mostrar foco',()=>{locked=!locked;view.textContent=locked?'Mostrar normal':'Mostrar foco';state(locked);});let locked=false;const state=focus=>{img.src=`../assets/covers/infantil/${focus?cover.focus:cover.normal}`;};card.onmouseenter=()=>state(true);card.onmouseleave=()=>state(locked);view.onfocus=()=>state(true);view.onblur=()=>state(locked);card.append(el('h3',cover.label),img,view,button('Aplicar nesta pasta',()=>{if(!folder())throw new Error('Importe um arquivo e selecione uma pasta primeiro.');const base=new URL('../assets/covers/infantil/',location.href);if(base.protocol!=='https:')throw new Error('Para aplicar URLs públicas, abra a versão HTTPS publicada. A galeria local é apenas prévia.');const before=doc.history.length;try{doc.set([...fp(),'coverImageUrl'],new URL(cover.normal,base).href);doc.set([...fp(),'focusGifUrl'],new URL(cover.focus,base).href);doc.set([...fp(),'focusGifEnabled'],true);doc.set([...fp(),'tileShape'],'LANDSCAPE');}catch(e){while(doc.history.length>before)doc.undo();throw e;}images=false;render();$('message').textContent=`Arte ${cover.label} aplicada a ${val(folder(),'title')}. As fontes não foram alteradas.`;}));$('gallery').append(card);}$('gallery-load').hidden=true;});render();
