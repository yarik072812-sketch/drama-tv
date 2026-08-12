/**
 * TMDB Proxy — сервер получает данные из TMDB и отдаёт клиенту.
 * Решает проблему CORS и позволяет работать с любого хостинга.
 */

import fetch from 'node-fetch';

const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';
const TMDB_KEY = '2dca580c2a14b55200e784d157207b4d';

// ISO-код страны → русское название (клиент рисует по русским ключам)
const COUNTRY_MAP = { KR: 'Корея', CN: 'Китай', JP: 'Япония', TW: 'Тайвань', TH: 'Таиланд' };
const COUNTRY_BY_RU = Object.fromEntries(Object.entries(COUNTRY_MAP).map(([k, v]) => [v, k]));

// TMDB TV-жанры (id → русское имя). Используется и для фильтров, и для имён в карточках.
const GENRES = {
  18: 'Драма', 35: 'Комедия', 10765: 'Фэнтези', 10749: 'Мелодрама',
  10759: 'Боевик', 9648: 'Триллер', 80: 'Криминал', 36: 'Историческая',
  10768: 'Военные', 16: 'Аниме', 10751: 'Семейный', 10762: 'Детский',
  99: 'Документальный', 10766: 'Мыло', 10764: 'Реалити', 10767: 'Ток-шоу',
  10763: 'Новости', 10770: 'ТВ-фильм', 37: 'Вестерн'
};
const GENRE_BY_RU = Object.fromEntries(Object.entries(GENRES).map(([k, v]) => [v.toLowerCase(), k]));

// Псевдонимы жанров (значения кнопок фильтров на клиенте → TMDB id)
const GENRE_ALIAS = {
  romance: 10749, melodrama: 10749, love: 10749,
  fantasy: 10765, action: 10759, drama: 18, comedy: 35,
  historical: 36, history: 36, thriller: 9648, mystery: 9648,
  crime: 80, war: 10768, anime: 16, animation: 16, animated: 16,
  family: 10751, documentary: 99, adventure: 10759
};

// Кэш для постеров
const cache = new Map();
const CACHE_TTL = 1000 * 60 * 60 * 24; // 24 часа

// Получить постер и данные из TMDB
// Ищет сначала по английскому названию, потом по русскому
export async function getTmdbData(title, englishTitle = null) {
  const cacheKey = `tmdb:${title}:${englishTitle}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.time < CACHE_TTL) {
    return cached.data;
  }

  // Сначала пробуем по английскому названию (более точно для TMDB)
  if (englishTitle) {
    const result = await searchTmdb(englishTitle);
    if (result) {
      cache.set(cacheKey, { data: result, time: Date.now() });
      return result;
    }
  }

  // Потом по русскому
  const result = await searchTmdb(title);
  cache.set(cacheKey, { data: result, time: Date.now() });
  return result;
}

async function searchTmdb(query) {
  try {
    const resp = await fetch(
      `${TMDB_BASE}/search/tv?api_key=${TMDB_KEY}&language=ru-RU&query=${encodeURIComponent(query)}&page=1`
    );
    const data = await resp.json();
    const results = data.results || [];

    if (results.length > 0) {
      // Берём первый результат с постером
      const item = results.find(r => r.poster_path) || results[0];
      return {
        title: item.name || item.title,
        originalTitle: item.original_name || item.original_title,
        description: item.overview || '',
        poster: item.poster_path ? `${TMDB_IMG}${item.poster_path}` : null,
        backdrop: item.backdrop_path ? `${TMDB_IMG}${item.backdrop_path}` : null,
        rating: item.vote_average || null,
        year: item.first_air_date ? item.first_air_date.substring(0, 4) : '',
      };
    }
  } catch (err) {
    console.error('TMDB error:', err.message);
  }

  return null;
}

// --- TMDB Discover: постраничный каталог реальных дорам ---

// Кэш Discover-страниц (key = countries|genre|page|sort|query)
const discoverCache = new Map();
const DISCOVER_TTL = 1000 * 60 * 30; // 30 минут

const ALL_ASIAN_COUNTRIES = ['KR', 'CN', 'JP', 'TW', 'TH'];

/**
 * Вернуть страницу реальных дорам из TMDB Discover.
 * items уже в формате клиента (id, title, originalTitle, poster, backdrop, rating, year, country рус., genres рус.).
 */
export async function discoverTmdb({ countries = [], genre = null, page = 1, pageSize = 20, sortBy = 'popularity.desc', query = null } = {}) {
  const countryCodes = countries.length > 0
    ? countries.map(c => COUNTRY_BY_RU[c] || c)
    : ALL_ASIAN_COUNTRIES;

  // Поиск идёт через отдельный эндпоинт search/tv
  if (query) {
    return searchTmdbCatalog(query, countryCodes, page, pageSize);
  }

  const genreId = genre
    ? (GENRE_BY_RU[genre.toLowerCase()]
      || GENRE_ALIAS[genre.toLowerCase()]
      || (/^\d+$/.test(genre) ? Number(genre) : null)
      || null)
    : null;

  const cacheKey = `${countryCodes.join(',')}|${genreId}|${page}|${pageSize}|${sortBy}`;
  const cached = discoverCache.get(cacheKey);
  if (cached && Date.now() - cached.time < DISCOVER_TTL) return cached.data;

  // pageSize может быть больше 20 — тянем несколько страниц TMDB
  const perPage = 20;
  const pagesNeeded = Math.ceil(pageSize / perPage);
  const tmdbStart = (page - 1) * pagesNeeded + 1;

  const baseParams = {
    api_key: TMDB_KEY,
    language: 'ru-RU',
    sort_by: sortBy,
    with_origin_country: countryCodes.join('|'),
    include_adult: 'false'
  };
  if (genreId) baseParams.with_genres = String(genreId);

  try {
    const allItems = [];
    let total = 0;

    for (let i = 0; i < pagesNeeded; i++) {
      const params = new URLSearchParams({ ...baseParams, page: String(tmdbStart + i) });
      const resp = await fetch(`${TMDB_BASE}/discover/tv?${params}`);
      const data = await resp.json();
      total = data.total_results || total;
      allItems.push(...((data.results || []).map(show => mapTmdbShow(show))));
    }

    const result = {
      items: allItems.slice(0, pageSize),
      total,
      total_pages: total > 0 ? Math.ceil(total / pageSize) : 0,
      page: Number(page),
      source: 'tmdb'
    };
    discoverCache.set(cacheKey, { data: result, time: Date.now() });
    return result;
  } catch (err) {
    console.error('TMDB discover error:', err.message);
    return { items: [], total: 0, total_pages: 0, page: Number(page), source: 'tmdb', error: err.message };
  }
}

async function searchTmdbCatalog(query, countryCodes, page, pageSize = 20) {
  const cacheKey = `search:${query}|${countryCodes.join(',')}|${page}|${pageSize}`;
  const cached = discoverCache.get(cacheKey);
  if (cached && Date.now() - cached.time < DISCOVER_TTL) return cached.data;

  const perPage = 20;
  const pagesNeeded = Math.ceil(pageSize / perPage);
  const tmdbStart = (page - 1) * pagesNeeded + 1;

  try {
    const allShows = [];
    let total = 0;

    for (let i = 0; i < pagesNeeded; i++) {
      const params = new URLSearchParams({
        api_key: TMDB_KEY,
        language: 'ru-RU',
        query,
        page: String(tmdbStart + i),
        include_adult: 'false'
      });
      const resp = await fetch(`${TMDB_BASE}/search/tv?${params}`);
      const data = await resp.json();
      total = data.total_results || total;

      // Отфильтровываем по азиатским странам (search не умеет with_origin_country)
      let shows = data.results || [];
      if (countryCodes && countryCodes.length > 0) {
        shows = shows.filter(s => (s.origin_country || []).some(c => countryCodes.includes(c)));
      }
      allShows.push(...shows);
    }

    const result = {
      items: allShows.slice(0, pageSize).map(show => mapTmdbShow(show)),
      total,
      total_pages: total > 0 ? Math.ceil(total / pageSize) : 0,
      page: Number(page),
      source: 'tmdb'
    };
    discoverCache.set(cacheKey, { data: result, time: Date.now() });
    return result;
  } catch (err) {
    console.error('TMDB search error:', err.message);
    return { items: [], total: 0, total_pages: 0, page: Number(page), source: 'tmdb', error: err.message };
  }
}

// TMDB show → формат клиента
function mapTmdbShow(show) {
  const tmdbId = show.id;
  const countryCode = (show.origin_country || [])[0] || '';
  const genres = (show.genre_ids || []).map(g => GENRES[g]).filter(Boolean);

  return {
    id: `tmdb:${tmdbId}`,
    tmdbId,
    title: show.name || show.original_name || '',
    originalTitle: show.original_name || show.name || '',
    description: show.overview || 'Описание недоступно',
    poster: show.poster_path ? `${TMDB_IMG}${show.poster_path}` : null,
    backdrop: show.backdrop_path ? `${TMDB_IMG.replace('/w500', '/w1280')}${show.backdrop_path}` : null,
    rating: show.vote_average || null,
    year: show.first_air_date ? show.first_air_date.substring(0, 4) : '',
    country: COUNTRY_MAP[countryCode] || '',
    genres,
    source: 'tmdb',
    playerUrl: null
  };
}

// Справочники для фильтров
export function getTmdbCountries() {
  return Object.values(COUNTRY_MAP);
}

export function getTmdbGenres() {
  return Array.from(new Set(Object.values(GENRES))).sort((a, b) => a.localeCompare(b, 'ru'));
}

// Получить постер по ID шоу
export async function getTmdbById(tmdbId) {
  const cacheKey = `id:${tmdbId}`;
  const cached = cache.get(cacheKey);
  if (cached && Date.now() - cached.time < CACHE_TTL) {
    return cached.data;
  }

  try {
    const resp = await fetch(
      `${TMDB_BASE}/tv/${tmdbId}?api_key=${TMDB_KEY}&language=ru-RU`
    );
    const item = await resp.json();

    const result = {
      title: item.name || item.title,
      originalTitle: item.original_name || item.original_title,
      description: item.overview || '',
      poster: item.poster_path ? `${TMDB_IMG}${item.poster_path}` : null,
      backdrop: item.backdrop_path ? `${TMDB_IMG}${item.backdrop_path}` : null,
      rating: item.vote_average || null,
      year: item.first_air_date ? item.first_air_date.substring(0, 4) : '',
      genres: item.genres?.map(g => g.name) || [],
      numberOfSeasons: item.number_of_seasons || null,
    };

    cache.set(cacheKey, { data: result, time: Date.now() });
    return result;
  } catch (err) {
    console.error('TMDB error:', err.message);
    return null;
  }
}
