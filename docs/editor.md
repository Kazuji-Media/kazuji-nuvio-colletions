# Configurador estático

Entrada: `editor/index.html`. HTML, CSS e ES modules sem dependências de produção. Não há login, telemetria, armazenamento persistente ou chamada ao Nuvio. Importe um export **UTF-8 JSON** do cliente; recarregar fecha a sessão em memória. O exemplo é sintético, com uma pasta sem fontes.

## Executar e verificar

Node 20+:

```sh
npm test
npm run build
```

O build prepara uma pasta nova a cada execução e preserva a saída anterior em `artifacts/build-backup-*/dist`, fora do pacote publicável. Falha durante a cópia mantém o `dist` anterior. Esses backups locais podem ocupar espaço e não integram o artefato da CI. O build copia somente os cinco arquivos do editor, o manifesto infantil e os 16 PNGs referenciados para `dist/`. Sirva o diretório por um servidor estático de desenvolvimento; ES modules não devem ser abertos via `file://`. A entrada do pacote é `/editor/`. O workflow `editor-ci.yml` executa testes/build em PRs, na `main` e por disparo manual. Apenas a `main` prepara o artefato Pages e executa o deploy, depois de todos os testes passarem. O job de testes tem somente `contents: read`; permissões `pages: write` e `id-token: write` ficam exclusivamente no job de deploy, protegido pelo ambiente `github-pages`. Somente `dist/` é publicado; a raiz do repositório, imports e backups locais não entram no pacote. A entrada pública está em **/editor/**. [Abrir o configurador publicado](https://kazuji-media.github.io/kazuji-nuvio-colletions/editor/)

## Fluxo

Importe → selecione coleção/pasta → edite títulos, ordem, formato, URLs e campos das fontes existentes → confira prévia → veja diferenças e backup → escolha TV/celular → baixe. Edição de fontes mantém o provider e IDs das coleções/pastas protegidos. Não há criação, exclusão ou conversão automática de fontes; filtros conhecidos já existentes podem ser editados individualmente. Campos desconhecidos são preservados, não interpretados como conteúdo HTML.

Para restringir os filmes de um diretor, abra **Conteúdo**, selecione a pasta e abra a fonte TMDB da pessoa. Confira o ID e escolha **Usar apenas filmes dirigidos**. A ação usa o ID existente, ajusta o crédito e o tipo de mídia, e pode ser desfeita em um passo. Confira as demais fontes da pasta. Se a mesma pessoa já tiver uma fonte `DIRECTOR` / `MOVIE`, converter também a fonte de séries repetiria a consulta de filmes. [Casos de conferência para Spielberg](fontes-tmdb.md#diretores-de-filmes)

A galeria infantil consulta seu manifesto somente ao abrir. Imagens normais são lazy; foco carrega por hover, teclado ou botão touch. Aplicar o par de artes requer uma hospedagem HTTPS pública, pois o arquivo exportado precisa de URLs utilizáveis pelo cliente. Em ambiente local a galeria é uma prévia. Nenhuma fonte é criada ao aplicar arte, inclusive em “Todos”. Gêneros gerais e artes existentes permanecem intactos.

URLs de artes importadas só são requisitadas após clicar para carregar a prévia. Novas URLs exigem HTTPS sem credenciais, IPs ou nomes locais comuns. A validação estática não resolve DNS nem consegue impedir que um domínio público redirecione para uma rede privada; carregue somente URLs confiáveis. HTTP existente permanece com aviso, sem fetch. Imagens usam `no-referrer`. Fontes desconhecidas permanecem opacas.

## Preservação e contrato

`document.js` usa árvore de tokens limitada a 5 MiB/64 níveis. Números são tokens de texto, inclusive Long, nunca `Number`. Sem edição, o texto UTF-8 exportado coincide byte a byte com a entrada aceita (BOM e codificação inválida são rejeitados). Mudanças de campos substituem apenas spans locais; reordenação recompõe apenas o array afetado a partir dos objetos originais. Whitespace entre objetos desse array pode mudar. Undo restaura o texto anterior; backup sempre devolve o original.

Rejeita chaves repetidas (incluindo escapes equivalentes), chaves perigosas, IDs duplicados e tipos estruturais incorretos. `sources: []` com `catalogSources` preenchido é ambíguo e bloqueia importação. Se os dois arrays existem, o editor bloqueia a edição manual dos campos de fonte. A ação específica de direção aceita a lista legada vazia que o NuvioTV emite. Fontes desconhecidas não garantem aceitação no Nuvio.

TV substitui por ID mantendo posição e mantém coleções ausentes. Celular substitui todo o conjunto e sua ordem. A exportação explica esses efeitos e exige escolha de destino. Não há promessa de reordenação da TV nem sincronização automática.

Contrato de referência fornecido pela pesquisa da tarefa:

- [NuvioTV · c18ef0c](https://github.com/NuvioMedia/NuvioTV/tree/c18ef0c6ea924409bbf91758072fd715185c06fc).
- [NuvioMobile · d0241f2](https://github.com/NuvioMedia/NuvioMobile/tree/d0241f2b5651b0dfd00f497f03a7faa158ba72ca).
- [Issue de acompanhamento #4](https://github.com/Kazuji-Media/kazuji-nuvio-colletions/issues/4).

O calendário trabalha com datas civis em America/Sao_Paulo: quinta–quarta, Natal 01/dez–06/jan, outubro e Páscoa −14/+7 dias inclusivos. É somente simulação; não altera o JSON nem confirma disponibilidade/estreias.

## Validação no cliente

No Nuvio Desktop 0.1.42-alpha para Linux, o caminho para copiar e importar o texto JSON é **Settings → Look → Layout → Collections**. Em um perfil local de teste, o cliente importou o arquivo baixado do editor com duas coleções. A pasta Spielberg abriu e carregou *Jurassic Park* (1993) e *Tubarão* (1975). Ao usar **Copiar** no Nuvio, o JSON de volta manteve a ordem, os IDs, a fonte `DIRECTOR` / `MOVIE` da pessoa 488 e o valor `9223372036854775807` em um campo adicional. O editor reabriu o export do cliente e devolveu o backup byte a byte. [Release do Nuvio Desktop usada na conferência](https://github.com/NuvioMedia/NuvioDesktop/releases/tag/0.1.42-alpha)

A biblioteca pessoal requer o export completo do perfil em uso para identificar suas fontes. O enquadramento de Nolan depende também do layout e do cliente em que aparece o recorte. As artes infantis alteram a aparência da pasta. A seleção por idade e a visibilidade sazonal continuam dependentes das fontes e da integração no cliente.
