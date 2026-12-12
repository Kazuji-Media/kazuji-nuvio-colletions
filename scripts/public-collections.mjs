// Public definitions only. Never read a profile export to build the Pages package.
const covers = 'https://kazuji-media.github.io/kazuji-nuvio-colletions/assets/covers/linhas';

function source(mediaType, sortBy, filters = {}) {
  return {
    provider: 'tmdb', tmdbSourceType: 'DISCOVER', mediaType,
    title: mediaType === 'MOVIE' ? 'Filmes' : 'Séries', sortBy, filters
  };
}

function folder(slug, title, sources) {
  return {
    id: 'kazuji-' + slug, title, tileShape: 'LANDSCAPE', hideTitle: true,
    coverImageUrl: covers + '/' + slug + '.png', sources, catalogSources: []
  };
}

function discovery(slug, title, movies, series = movies, filters = {}) {
  return {
    ...folder(slug, title, [source('MOVIE', movies, filters), source('TV', series, filters)]),
    focusGifEnabled: true, focusGifUrl: covers + '/' + slug + '.gif'
  };
}

function genre(slug, title, movieId, tvId) {
  const sources = [];
  if (movieId) sources.push(source('MOVIE', 'popularity.desc', {withGenres: String(movieId)}));
  if (tvId) sources.push(source('TV', 'popularity.desc', {withGenres: String(tvId)}));
  return folder(slug, title, sources);
}

function collection(slug, title, folders) {
  return {id: 'kazuji-' + slug, title, viewMode: 'ROWS', showAllTab: false, folders};
}

export const publicCollections = [
  collection('descobrir', 'Descobrir', [
    discovery('recentes', 'Recentes', 'primary_release_date.desc', 'first_air_date.desc'),
    discovery('em-alta', 'Em alta', 'popularity.desc'),
    discovery('aclamados', 'Aclamados', 'vote_average.desc', 'vote_average.desc',
      {voteCountGte: 500, voteAverageGte: 8})
  ]),
  collection('generos', 'Gêneros', [
    genre('aventura', 'Aventura', 12, 10759),
    genre('drama', 'Drama', 18, 18),
    genre('familia', 'Família', 10751, 10751),
    genre('guerra', 'Guerra', 10752, 10768),
    genre('misterio', 'Mistério', 9648, 9648),
    genre('musica', 'Música', 10402),
    genre('romance', 'Romance', 10749),
    genre('cinema-tv', 'Cinema TV', 10770),
    genre('infantil', 'Infantil', null, 10762),
    genre('noticias', 'Notícias', null, 10763),
    genre('reality', 'Reality', null, 10764),
    genre('novelas', 'Novelas', null, 10766),
    genre('talk-shows', 'Talk shows', null, 10767)
  ])
];
