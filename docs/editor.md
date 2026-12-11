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

Para restringir os filmes de um diretor, abra **Conteúdo**, selecione a pasta e abra a fonte TMDB da pessoa. Confira o ID e escolha **Usar apenas filmes dirigidos**. A ação usa o ID existente, ajusta o crédito e o tipo de mídia, e pode ser desfeita em um passo. Se a pasta combinar fontes, cada uma contribui separadamente. Consulte os [casos de conferência para Spielberg](fontes-tmdb.md#diretores-de-filmes).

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

## Limitações de validação

Sem export real do usuário e sem E2E nos clientes Nuvio nesta etapa. A prévia simula organização e proporção; não reproduz o motor visual do cliente. Sem curadoria etária nativa, herança infantil ou fontes inventadas. Testes cobrem tokens, roundtrip, campos desconhecidos, Long, rejeições, edição, ordem, backup e limites do calendário. Revisões independentes foram realizadas; o teste com export real e a validação no Nuvio continuam pendentes. A publicação do editor não comprova a aplicação das coleções no cliente.
