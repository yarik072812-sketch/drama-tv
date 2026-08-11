/**
 * TMDB Proxy — сервер получает данные из TMDB и отдаёт клиенту.
 * Решает проблему CORS и позволяет работать с любого хостинга.
 */

import fetch from 'node-fetch';

const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';
const TMDB_KEY = '2dca580c2a14b55200e784d157207b4d';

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
