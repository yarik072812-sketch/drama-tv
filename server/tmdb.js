/**
 * TMDB Proxy — сервер получает данные из TMDB и отдаёт клиенту.
 * Это решает проблему CORS и позволяет работать с любого хостинга.
 */

import fetch from 'node-fetch';

const TMDB_BASE = 'https://api.themoviedb.org/3';
const TMDB_IMG = 'https://image.tmdb.org/t/p/w500';
const TMDB_KEY = '2dca580c2a14b55200e784d157207b4d';

// Кэш для постеров (чтобы не дёргать TMDB каждый раз)
const cache = new Map();
const CACHE_TTL = 1000 * 60 * 60 * 24; // 24 часа

// Получить постер и данные из TMDB по названию
export async function getTmdbData(title) {
  const cached = cache.get(title);
  if (cached && Date.now() - cached.time < CACHE_TTL) {
    return cached.data;
  }

  try {
    const resp = await fetch(
      `${TMDB_BASE}/search/tv?api_key=${TMDB_KEY}&language=ru-RU&query=${encodeURIComponent(title)}&page=1`
    );
    const data = await resp.json();
    const results = data.results || [];

    if (results.length > 0) {
      const item = results[0];
      const result = {
        title: item.name || item.title,
        originalTitle: item.original_name || item.original_title,
        description: item.overview || '',
        poster: item.poster_path ? `${TMDB_IMG}${item.poster_path}` : null,
        backdrop: item.backdrop_path ? `${TMDB_IMG}${item.backdrop_path}` : null,
        rating: item.vote_average || null,
        year: item.first_air_date ? item.first_air_date.substring(0, 4) : '',
      };
      cache.set(title, { data: result, time: Date.now() });
      return result;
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
