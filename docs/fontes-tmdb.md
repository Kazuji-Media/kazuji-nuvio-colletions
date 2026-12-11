# Fontes TMDB para avaliar

As coleções do perfil já usam fontes TMDB. No editor do Nuvio, as opções disponíveis incluem descoberta personalizada de filmes e séries (Popular, Mais bem avaliados ou Recentes), listas públicas, companhias produtoras, redes, coleções de filmes, créditos de pessoas e créditos de diretores. A descoberta personalizada também aceita gênero, período, nota, votos, idioma, país, palavras-chave, empresa, rede, região e provedores de streaming.

## Catálogos do TMDB

| Ideia | Filmes | Séries |
|---|---|---|
| Populares | [Filmes populares](https://www.themoviedb.org/movie) | [Séries populares](https://www.themoviedb.org/tv) |
| Mais bem avaliados | [Filmes mais bem avaliados](https://www.themoviedb.org/movie/top-rated) | [Séries mais bem avaliadas](https://www.themoviedb.org/tv/top-rated) |
| Em cartaz / no ar | [Em cartaz](https://www.themoviedb.org/movie/now-playing) | [No ar hoje](https://www.themoviedb.org/tv/airing-today) |
| Próximos / em exibição | [Próximos filmes](https://www.themoviedb.org/movie/upcoming) | [Séries em exibição](https://www.themoviedb.org/tv/on-the-air) |
| Descoberta com filtros | [Descobrir filmes](https://www.themoviedb.org/discover/movie) | [Descobrir séries](https://www.themoviedb.org/discover/tv) |

A documentação oficial da API também descreve [descoberta de filmes](https://developer.themoviedb.org/reference/discover-movie) e [descoberta de séries](https://developer.themoviedb.org/reference/discover-tv).

## Diretores de filmes

Nas fontes TMDB do Nuvio, `tmdbId` identifica a pessoa. Com `tmdbSourceType: "DIRECTOR"` e `mediaType: "MOVIE"`, o cliente consulta os créditos combinados, seleciona a equipe com a função `Director` e filtra por filme. A fonte `PERSON` consulta o elenco. Uma pasta pode somar várias fontes, então vale conferir cada uma se um título inesperado continuar aparecendo. [Implementação na TV](https://github.com/NuvioMedia/NuvioTV/blob/c18ef0c6ea924409bbf91758072fd715185c06fc/app/src/main/java/com/nuvio/tv/core/tmdb/TmdbCollectionSourceResolver.kt#L210) · [Implementação no celular](https://github.com/NuvioMedia/NuvioMobile/blob/d0241f2b5651b0dfd00f497f03a7faa158ba72ca/composeApp/src/commonMain/kotlin/com/nuvio/app/features/collection/TmdbCollectionSourceResolver.kt#L251)

Use estes dois títulos para conferir a fonte de Steven Spielberg (TMDB 488) no cliente.

| Filme | Crédito de Spielberg | Resultado esperado nessa fonte |
| --- | --- | --- |
| *Jurassic Park* (1993) | Direção | Entra. [Ficha da Amblin](https://amblin.com/movie/jurassic-park/) |
| *De Volta para o Futuro* (1985) | Produção executiva. Robert Zemeckis dirigiu o filme. | Fica de fora. [Notas oficiais de produção](https://www.backtothefuture.com/movies/production-notes-1985) |

## Oscar e edição da cerimônia

O TMDB identifica cada cerimônia pelo número da edição na URL:

`https://www.themoviedb.org/award/1-academy-awards/ceremony/{numero}`

- [97ª cerimônia (2025)](https://www.themoviedb.org/award/1-academy-awards/ceremony/97)
- [98ª cerimônia (2026)](https://www.themoviedb.org/award/1-academy-awards/ceremony/98)
- Para a 99ª, o mesmo formato termina em `/ceremony/99`; a página depende de o TMDB publicar os dados daquela edição.

No editor atual do Nuvio não existe um tipo de fonte “cerimônia de premiação”. A URL do Oscar é uma página útil para consultar a edição, mas não vira sozinha um feed de filmes dentro da coleção. A coleção comunitária [Kaptain's Awards Collection](https://nuvio.tv/community-collections/kaptain-s-awards-collection-easy-install) reúne vencedores por categoria e inclui listas mantidas até 2025; ela não troca automaticamente para a cerimônia seguinte.

Para uma coleção anual realmente dinâmica dentro do Nuvio, será preciso um tipo de fonte TMDB para cerimônias (ou uma lista pública que seja atualizada). Até essa opção existir, as fontes de descoberta por ano mostram lançamentos daquele ano, não indicados ou vencedores de uma premiação.
