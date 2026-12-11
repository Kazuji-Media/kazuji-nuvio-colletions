// Token tree: numbers are never converted to IEEE-754; untouched spans remain verbatim.
export const MAX_BYTES = 5 * 1024 * 1024;
const fail = (path, message) => { throw new Error(`${path}: ${message}`); };
export function parse(text) {
  if (new TextEncoder().encode(text).length > MAX_BYTES) fail('$', 'arquivo maior que 5 MiB');
  let i = 0;
  const ws = () => { while (/[\x20\t\r\n]/.test(text[i] || 'x')) i++; };
  function value(path, depth) {
    if (depth > 64) fail(path, 'profundidade maior que 64');
    ws(); const start = i; let node;
    if (text[i] === '{' || text[i] === '[') {
      const object = text[i++] === '{', end = object ? '}' : ']';
      node = {type: object ? 'object' : 'array', children: object ? Object.create(null) : []}; ws();
      if (text[i] !== end) while (true) {
        let key = node.children.length;
        if (object) {
          const k = value(path, depth + 1); if (k.type !== 'string') fail(path, 'chave deve ser texto'); key = k.value;
          if (['__proto__','prototype','constructor'].includes(key)) fail(`${path}.${key}`, 'chave perigosa');
          if (Object.hasOwn(node.children, key)) fail(`${path}.${key}`, 'chave repetida');
          ws(); if (text[i++] !== ':') fail(path, 'esperado :');
        }
        node.children[key] = value(`${path}.${key}`, depth + 1); ws();
        if (text[i] === end) break;
        if (text[i++] !== ',') fail(path, 'esperada vírgula');
      }
      i++;
    } else if (text[i] === '"') {
      i++; let escaped = false;
      while (i < text.length) { const c = text[i++]; if (!escaped && c === '"') break; if (!escaped && c === '\\') escaped = true; else escaped = false; }
      try { node = {type:'string', value:JSON.parse(text.slice(start,i))}; } catch { fail(path, 'texto JSON inválido'); }
    } else {
      const m = /^(?:-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null)/.exec(text.slice(i));
      if (!m) fail(path,'valor JSON inválido'); i += m[0].length;
      node = {type: /^(true|false)$/.test(m[0]) ? 'boolean' : m[0] === 'null' ? 'null' : 'number', value:m[0]};
    }
    return {...node,start,end:i};
  }
  const root = value('$',0); ws(); if (i !== text.length) fail('$','conteúdo após o JSON'); return root;
}
export const at = (node,path) => path.reduce((n,k)=>n?.children?.[k],node);
export const val = (node,key) => node.children?.[key]?.value;
export function validate(root) {
  const warnings=[];
  const type=(n,t,p)=> { if(n?.type !== t) fail(p,`esperado ${t}`); };
  const field=(n,k,t,p,required=false,nullable=false)=> { if(nullable && n.children[k]?.type==='null') return; if(required || n.children[k]) type(n.children[k],t,`${p}.${k}`); };
  const nullableStrings=new Set(['backdropImageUrl','coverImageUrl','focusGifUrl','coverEmoji','heroBackdropUrl','heroVideoUrl','titleLogoUrl','genre','title','mediaType','sortBy','sortHow']);
  type(root,'array','$'); if (!root.children.length) fail('$','inclua pelo menos uma coleção');
  function ids(nodes,p) { const seen=new Set(); nodes.forEach((n,i)=>{type(n,'object',`${p}.${i}`); field(n,'id','string',`${p}.${i}`,true);const id=val(n,'id');if(!id || seen.has(id)) fail(`${p}.${i}.id`,'ID vazio ou duplicado');seen.add(id);}); }
  function common(n,p,strings,booleans) { strings.forEach(k=>field(n,k,'string',p,false,nullableStrings.has(k)));booleans.forEach(k=>field(n,k,'boolean',p)); }
  ids(root.children,'$');
  root.children.forEach((c,ci)=>{
    const p=`$.${ci}`;field(c,'title','string',p,true);if(!val(c,'title').trim()) fail(`${p}.title`,'título vazio');field(c,'folders','array',p,true);
    common(c,p,['backdropImageUrl','viewMode'],['pinToTop','focusGlowEnabled','showAllTab']);
    if(val(c,'viewMode') && !['TABBED_GRID','ROWS','FOLLOW_LAYOUT'].includes(val(c,'viewMode'))) warnings.push(`${p}.viewMode: valor desconhecido preservado`);
    ids(c.children.folders.children,`${p}.folders`);
    c.children.folders.children.forEach((f,fi)=>{
      const q=`${p}.folders.${fi}`;field(f,'title','string',q,true);if(!val(f,'title').trim()) fail(`${q}.title`,'título vazio');
      common(f,q,['coverImageUrl','focusGifUrl','coverEmoji','heroBackdropUrl','heroVideoUrl','titleLogoUrl','tileShape'],['focusGifEnabled','hideTitle']);
      if(val(f,'tileShape') && !['POSTER','LANDSCAPE','SQUARE'].includes(val(f,'tileShape'))) warnings.push(`${q}.tileShape: valor desconhecido preservado`);
      for(const key of ['sources','catalogSources']) field(f,key,'array',q);
      const sources=f.children.sources?.children, legacy=f.children.catalogSources?.children;
      if(sources?.length===0 && legacy?.length) fail(q,'sources vazio com catalogSources preenchido: TV e celular divergem');
      for(const key of ['sources','catalogSources']) (f.children[key]?.children||[]).forEach((s,si)=>{
        const r=`${q}.${key}.${si}`; type(s,'object',r);const provider=key==='catalogSources'?'addon':val(s,'provider');
        if(key==='sources') field(s,'provider','string',r,true);
        if(!['addon','tmdb','trakt'].includes(provider)) {warnings.push(`${r}: fonte desconhecida preservada, edição bloqueada`);return;}
        const required=provider==='addon'?['addonId','type','catalogId']:provider==='tmdb'?['tmdbSourceType']:[];
        required.forEach(k=>field(s,k,'string',r,true));
        common(s,r,['genre','title','mediaType','sortBy','sortHow'],[]);
        for(const k of ['tmdbId','traktListId']) if(s.children[k] && s.children[k].type!=='null') {type(s.children[k],'number',`${r}.${k}`);if(!/^-?\d+$/.test(val(s,k))) fail(`${r}.${k}`,'esperado inteiro');}
        if(provider==='trakt') field(s,'traktListId','number',r,true);
        if(s.children.filters && s.children.filters.type!=='null') {
          const filters=s.children.filters; type(filters,'object',`${r}.filters`);
          const stringFilters=['withGenres','withoutGenres','releaseDateGte','releaseDateLte','withOriginalLanguage','withOriginCountry','withKeywords','withoutKeywords','withCompanies','withoutCompanies','withNetworks','watchRegion','withWatchProviders','withoutWatchProviders'];
          for(const k of stringFilters) field(filters,k,'string',`${r}.filters`,false,true);
          for(const k of ['voteAverageGte','voteAverageLte','voteCountGte','year']) {
            const n=filters.children[k]; if(!n || n.type==='null') continue;
            type(n,'number',`${r}.filters.${k}`);
            if(!Number.isFinite(Number(n.value))) fail(`${r}.filters.${k}`,'esperado número finito');
            if(['voteCountGte','year'].includes(k) && (!/^-?\d+$/.test(n.value) || BigInt(n.value)<-2147483648n || BigInt(n.value)>2147483647n)) fail(`${r}.filters.${k}`,'esperado inteiro de 32 bits');
          }
        }
      });
    });
  });
  function walk(n,p) {if(n.type==='object') for(const [k,v] of Object.entries(n.children)){if(/Url$/.test(k)&&v.type==='string'&&/^http:/.test(v.value)) warnings.push(`${p}.${k}: HTTP preservado; imagem não carregada`);walk(v,`${p}.${k}`);}else if(n.type==='array') n.children.forEach((v,i)=>walk(v,`${p}.${i}`));}
  walk(root,'$');return warnings;
}
export function safeUrl(value) {
  let u;try {u=new URL(value);}catch {throw new Error('Use uma URL HTTPS completa');}
  const host=u.hostname.toLowerCase();
  if(u.protocol!=='https:' || u.username || u.password || !host.includes('.') || /(^localhost$|\.localhost$|\.local$|\.internal$|\.test$)/.test(host) || /^[\d.]+$/.test(host) || host.includes(':')) throw new Error('Use HTTPS público, sem credenciais ou endereço local');
  return value;
}
export class Document {
  constructor(text){this.original=text;this.text=text;this.root=parse(text);this.warnings=validate(this.root);this.history=[];}
  commit(text,label,summary=label){const root=parse(text),warnings=validate(root);this.history.push({text:this.text,label,summary});this.text=text;this.root=root;this.warnings=warnings;}
  set(path,value,{raw=false}={}) {
    const parent=at(this.root,path.slice(0,-1)),key=path.at(-1),node=parent?.children?.[key];
    if(parent?.type!=='object') fail(path.join('.'),'destino inválido');
    if(['__proto__','prototype','constructor','provider','id'].includes(key)) fail(path.join('.'),'campo protegido');
    if(/Url$/.test(key)) safeUrl(value);
    const token=raw?value:JSON.stringify(value);parse(token);
    if(key==='tmdbId' && (!/^\d+$/.test(token)||BigInt(token)<=0n||BigInt(token)>2147483647n)) fail(path.join('.'),'ID deve ser inteiro positivo de 32 bits');
    const enums={tileShape:['POSTER','LANDSCAPE','SQUARE'],viewMode:['TABBED_GRID','ROWS','FOLLOW_LAYOUT'],tmdbSourceType:['LIST','COLLECTION','COMPANY','NETWORK','DISCOVER','PERSON','DIRECTOR'],mediaType:['MOVIE','TV']};
    if(enums[key]&&!enums[key].includes(value)) fail(path.join('.'),'opção não reconhecida para nova edição');
    if(key==='tmdbSourceType' && value!=='DISCOVER' && !/^[1-9]\d*$/.test(val(parent,'tmdbId')||'')) fail(path.join('.'),'informe primeiro um tmdbId positivo');
    if(key==='traktListId' && (!/^-?\d+$/.test(token) || BigInt(token)<=0n || BigInt(token)>9223372036854775807n)) fail(path.join('.'),'esperado ID positivo de 64 bits');
    if(node && (this.text.slice(node.start,node.end)===token || (!raw && node.type==='string' && node.value===value))) return;
    const names={title:'Título',tileShape:'Formato',viewMode:'Organização',hideTitle:'Visibilidade do título',coverImageUrl:'Capa',focusGifUrl:'Arte em foco',focusGifEnabled:'Uso da arte em foco',pinToTop:'Fixação no topo'};
    const collection=at(this.root,[path[0]]),folder=path[1]==='folders'?at(this.root,path.slice(0,3)):null;
    const target=[val(collection,'title'),folder&&val(folder,'title')].filter(Boolean).join(' → ');
    const summary=`${target}: alteração em ${names[key]||'Configuração da fonte'}.`;
    const next=node?this.text.slice(0,node.start)+token+this.text.slice(node.end):this.text.slice(0,parent.end-1)+(Object.keys(parent.children).length?',':'')+JSON.stringify(key)+':'+token+this.text.slice(parent.end-1);
    this.commit(next,`${path.join('.')}: ${node ? this.text.slice(node.start,node.end) : '(ausente)'} → ${token}`,summary);
  }
  editSource(folderPath,key,index,field,value,options) {
    const folder=at(this.root,folderPath),source=folder.children[key]?.children[index];
    const provider=key==='catalogSources'?'addon':val(source,'provider');
    if(!['addon','tmdb','trakt'].includes(provider)) throw new Error('Fonte desconhecida: preservada sem edição');
    if(folder.children.sources && folder.children.catalogSources) throw new Error('Dois arrays de fontes: edição bloqueada para evitar divergência. Revise o arquivo de origem.');
    this.set([...folderPath,key,index,...field],value,options);
  }
  restrictTmdbSourceToDirectedMovies(folderPath,key,index) {
    const folder=at(this.root,folderPath),source=folder?.children?.[key]?.children?.[index];
    if(!folder || folder.type!=='object' || !source) throw new Error('Fonte selecionada não encontrada.');
    const provider=key==='catalogSources'?'addon':val(source,'provider'),normalizedProvider=typeof provider==='string'?provider.toLowerCase():'';
    if(normalizedProvider==='addon' || normalizedProvider==='trakt') throw new Error('A ação vale somente para uma fonte TMDB de pessoa/diretor.');
    if(normalizedProvider!=='tmdb') throw new Error('Fonte desconhecida: preservada sem edição.');
    const type=val(source,'tmdbSourceType'),normalizedType=typeof type==='string'?type.toUpperCase():'';
    if(!['PERSON','DIRECTOR'].includes(normalizedType)) throw new Error('A ação vale somente para uma fonte TMDB de pessoa/diretor.');
    const id=source.children.tmdbId;
    if(id?.type!=='number' || id.value.length>10 || !/^[1-9]\d*$/.test(id.value) || BigInt(id.value)>2147483647n) throw new Error('A fonte precisa ter um ID de pessoa inteiro positivo de 32 bits.');
    const current=folder.children.sources?.children?.length||0,legacy=folder.children.catalogSources?.children?.length||0;
    if(current && legacy) throw new Error('Duas listas de fontes preenchidas: ação bloqueada para evitar divergência. Revise o arquivo de origem.');

    const changes=[];
    const sourceType=source.children.tmdbSourceType;
    if(normalizedType!=='DIRECTOR') changes.push({start:sourceType.start,end:sourceType.end,text:'"DIRECTOR"'});
    const mediaType=source.children.mediaType;
    if(mediaType) {
      if(mediaType.type!=='string' || typeof mediaType.value!=='string' || mediaType.value.toUpperCase()!=='MOVIE') changes.push({start:mediaType.start,end:mediaType.end,text:'"MOVIE"'});
    } else {
      changes.push({start:source.end-1,end:source.end-1,text:`${Object.keys(source.children).length?',':''}"mediaType":"MOVIE"`});
    }
    if(!changes.length) return false;
    let next=this.text;
    for(const edit of changes.sort((a,b)=>b.start-a.start)) next=next.slice(0,edit.start)+edit.text+next.slice(edit.end);
    const collection=at(this.root,[folderPath[0]]);
    const target=[val(collection,'title'),val(folder,'title')].filter(Boolean).join(' → ');
    const summary=`${target}: somente a Fonte ${index+1} desta pasta passa a trazer filmes dirigidos pela pessoa (ID ${id.value}). As demais fontes não foram alteradas.`;
    this.commit(next,`${folderPath.join('.')}.${key}.${index}: restringida a créditos de direção para filmes (ID ${id.value})`,summary);
    return true;
  }
  reorder(path,index,delta) {
    const n=at(this.root,path);if(n?.type!=='array') throw new Error('Lista inválida');const target=index+delta;
    if(target<0||target>=n.children.length)return;
    const parts=n.children.map(c=>this.text.slice(c.start,c.end));[parts[index],parts[target]]=[parts[target],parts[index]];
    this.commit(this.text.slice(0,n.start)+'['+parts.join(',')+']'+this.text.slice(n.end),`${path.join('.')||'Coleções'}: ordem alterada`,path.length?`${val(at(this.root,[path[0]]),'title')}: ordem das pastas alterada.`:'Ordem das coleções alterada.');
  }
  undo(){const h=this.history.pop();if(h){this.text=h.text;this.root=parse(this.text);this.warnings=validate(this.root);}}
  backup(){return this.original;}
}
