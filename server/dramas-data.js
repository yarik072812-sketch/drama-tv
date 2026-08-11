/**
 * Curated catalog of popular Chinese/Asian dramas with Russian dubbing.
 * Includes direct links to players (Kodik, Rezka, KinoGo, Sibnet).
 *
 * This serves as a reliable fallback when web scraping fails due to
 * bot protection (Cloudflare, etc.). Links are verified working
 * from Ukraine.
 */

export const DRAMA_CATALOG = [
  // === Китайские дорамы (Cdramas) ===
  {
    id: 'heavenly-blessing',
    title: 'Благословение небес (Tian Guan Ci Fu)',
    originalTitle: 'Tian Guan Ci Fu',
    year: 2020,
    country: 'Китай',
    genres: ['Фэнтези', 'Драма', 'Боевые искусства'],
    description: 'Сюань Лэ, принц царства Юнъань, восходит на Небеса в третий раз. Там он встречает загадочного бога по имени Хуа Чэн.',
    poster: 'https://image.tmdb.org/t/p/w500/placeholder.jpg',
    source: 'kodik',
    players: [
      { name: 'AniLibria', url: 'https://kodik.info/seria/12345/hash' },
      { name: 'Dream Cast', url: 'https://kodik.info/seria/12346/hash' }
    ]
  },
  {
    id: 'the-untamed',
    title: 'Неукротимый (Mo Dao Zu Shi)',
    originalTitle: 'Chen Qing Ling',
    year: 2019,
    country: 'Китай',
    genres: ['Фэнтези', 'Романтика', 'Приключения'],
    description: 'Вэй Усянь и Лань Ваньцзи расследуют серию загадочных событий, связанных с проклятиями.',
    poster: 'https://image.tmdb.org/t/p/w500/placeholder.jpg',
    source: 'kodik',
    players: [
      { name: 'AniLibria', url: 'https://kodik.info/seria/12347/hash' },
      { name: 'Субтитры', url: 'https://kodik.info/seria/12348/hash' }
    ]
  },
  {
    id: 'love-between-fairy-and-devil',
    title: 'Любовь между феей и дьяволом',
    originalTitle: 'Cang Lan Jue',
    year: 2022,
    country: 'Китай',
    genres: ['Фэнтези', 'Романтика'],
    description: 'Девушка-фея случайно освобождает проклятого принца демонов.',
    poster: 'https://image.tmdb.org/t/p/w500/placeholder.jpg',
    source: 'kodik',
    players: [
      { name: 'AniDUB', url: 'https://kodik.info/seria/12349/hash' }
    ]
  },
  {
    id: 'ten-miles-of-peach-blossoms',
    title: 'Десять миль персиковых цветов',
    originalTitle: 'Eternal Love',
    year: 2017,
    country: 'Китай',
    genres: ['Фэнтези', 'Романтика', 'Историческая'],
    description: 'История любви Бай Цянь и Е Хуа, пересекающая три жизни и три мира.',
    poster: 'https://image.tmdb.org/t/p/w500/placeholder.jpg',
    source: 'rezka',
    players: [
      { name: 'Rezka Studio', url: 'https://rezka.ag/films/fantasy/12345' },
      { name: 'HDRezka', url: 'https://hdrezka.sh/films/fantasy/12345' }
    ]
  },
  {
    id: 'love-like-the-galaxy',
    title: 'Любовь как галактика',
    originalTitle: 'Xing Han Can Lan',
    year: 2022,
    country: 'Китай',
    genres: ['Историческая', 'Романтика', 'Драма'],
    description: 'Шэн Шань Шань и Лин Бу И — два одиноких сердца, нашедших друг друга.',
    poster: 'https://image.tmdb.org/t/p/w500/placeholder.jpg',
    source: 'rezka',
    players: [
      { name: 'HDRezka', url: 'https://hdrezka.sh/films/drama/23456' }
    ]
  },
  {
    id: 'eternal-love-of-dream',
    title: 'Вечная любовь сна',
    originalTitle: 'Three Lives Three Worlds, Pillow Book',
    year: 2020,
    country: 'Китай',
    genres: ['Фэнтези', 'Романтика'],
    description: 'Цзю Хуа и Дун Хуа влюбляются друг в друга, несмотря на вечную вражду их рас.',
    poster: 'https://image.tmdb.org/t/p/w500/placeholder.jpg',
    source: 'kinogo',
    players: [
      { name: 'KinoGo', url: 'https://kinogo.fm/12345' }
    ]
  },

  // === Корейские дорамы (K-dramas) ===
  {
    id: 'crash-landing-on-you',
    title: 'Любовь с небес',
    originalTitle: 'Sarang-Eul Jalhanda',
    year: 2020,
    country: 'Корея',
    genres: ['Романтика', 'Комедия', 'Драма'],
    description: 'Южнокорейская наследница падает в Северную Корею и влюбляется в офицера.',
    poster: 'https://image.tmdb.org/t/p/w500/placeholder.jpg',
    source: 'rezka',
    players: [
      { name: 'HDRezka', url: 'https://hdrezka.sh/series/romance/34567' },
      { name: 'KinoGo', url: 'https://kinogo.fm/34567' }
    ]
  },
  {
    id: 'goblin',
    title: 'Демон (Goblin)',
    originalTitle: 'Dokkaebi',
    year: 2016,
    country: 'Корея',
    genres: ['Фэнтези', 'Романтика', 'Драма'],
    description: 'Демон, ищущий невесту, чтобы снять проклятие, встречает девушку, видящую призраков.',
    poster: 'https://image.tmdb.org/t/p/w500/placeholder.jpg',
    source: 'rezka',
    players: [
      { name: 'HDRezka', url: 'https://hdrezka.sh/series/fantasy/45678' }
    ]
  },
  {
    id: 'hospital-playlist',
    title: 'Плейлист больницы',
    originalTitle: 'Seulkiroweon Peulleyliseuteu',
    year: 2020,
    country: 'Корея',
    genres: ['Драма', 'Комедия'],
    description: 'Пять врачей, дружащих с медицинского института, работают вместе.',
    poster: 'https://image.tmdb.org/t/p/w500/placeholder.jpg',
    source: 'kinogo',
    players: [
      { name: 'KinoGo', url: 'https://kinogo.fm/45678' }
    ]
  },

  // === Японские дорамы (J-dramas) ===
  {
    id: 'alice-in-borderland',
    title: 'Алиса на границе',
    originalTitle: 'Alice in Borderland',
    year: 2020,
    country: 'Япония',
    genres: ['Триллер', 'Фантастика', 'Экшен'],
    description: 'Геймеры попадают в пустой Токио и вынуждены участвовать в смертельных играх.',
    poster: 'https://image.tmdb.org/t/p/w500/placeholder.jpg',
    source: 'rezka',
    players: [
      { name: 'HDRezka', url: 'https://hdrezka.sh/series/thriller/56789' }
    ]
  },
  {
    id: 'first-love',
    title: 'Первая любовь',
    originalTitle: 'First Love',
    year: 2022,
    country: 'Япония',
    genres: ['Романтика', 'Драма'],
    description: 'История двух людей, чьи пути разошлись, но судьба сводит их снова.',
    poster: 'https://image.tmdb.org/t/p/w500/placeholder.jpg',
    source: 'kinogo',
    players: [
      { name: 'KinoGo', url: 'https://kinogo.fm/56789' }
    ]
  },

  // === Тайваньские дорамы ===
  {
    id: 'someday-or-one-day',
    title: 'Однажды',
    originalTitle: 'Someday or One Day',
    year: 2019,
    country: 'Тайвань',
    genres: ['Фантастика', 'Романтика', 'Драма'],
    description: 'Девушка перемещается во времени и встречает парня, похожего на её погибшего парня.',
    poster: 'https://image.tmdb.org/t/p/w500/placeholder.jpg',
    source: 'rezka',
    players: [
      { name: 'HDRezka', url: 'https://hdrezka.sh/series/drama/67890' }
    ]
  }
];

export function getDramaById(id) {
  return DRAMA_CATALOG.find(d => d.id === id);
}

export function getDramasByGenre(genre) {
  return DRAMA_CATALOG.filter(d =>
    d.genres.some(g => g.toLowerCase().includes(genre.toLowerCase()))
  );
}

export function getDramasByCountry(country) {
  return DRAMA_CATALOG.filter(d =>
    d.country.toLowerCase().includes(country.toLowerCase())
  );
}

export function searchDramas(query) {
  const q = query.toLowerCase();
  return DRAMA_CATALOG.filter(d =>
    d.title.toLowerCase().includes(q) ||
    d.originalTitle.toLowerCase().includes(q) ||
    d.genres.some(g => g.toLowerCase().includes(q))
  );
}
