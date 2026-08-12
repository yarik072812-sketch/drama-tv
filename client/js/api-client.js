/**
 * API Client for Drama TV
 * Работает полностью локально — без внешних зависимостей!
 * Все дорамы загружаются с нашего сервера.
 */

const API_BASE = window.location.origin;

const apiClient = {
  // Каталог из TMDB с фильтрами и постранично
  async getDiscover({ country = null, genre = null, page = 1, pageSize = 40, query = null, sort = null } = {}) {
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (country) params.set('country', country);
    if (genre && genre !== 'all') params.set('genre', genre);
    if (query) params.set('query', query);
    if (sort) params.set('sort', sort);
    const resp = await fetch(`${API_BASE}/api/dramas?${params}`);
    const data = await resp.json();
    return {
      items: (data.items || []).map(normalizeDrama),
      total: data.total || 0,
      totalPages: data.total_pages || 1,
      page: data.page || 1,
      source: data.source || 'tmdb'
    };
  },

  // Популярные дорамы со всех стран (главная)
  async getPopular(page = 1) {
    const resp = await fetch(`${API_BASE}/api/dramas/popular?page=${page}`);
    const data = await resp.json();
    return {
      items: (data.items || []).map(normalizeDrama),
      totalPages: data.total_pages || 1,
      page: data.page || 1
    };
  },

  // Поиск (ищет в TMDB)
  async search(query) {
    const result = await this.getDiscover({ query, page: 1 });
    return result.items;
  },

  // Фильтр по жанру
  async getByGenre(genre, page = 1) {
    const result = await this.getDiscover({ genre, page });
    return result.items;
  },

  // Фильтр по стране
  async getByCountry(country, page = 1) {
    const result = await this.getDiscover({ country, page });
    return result.items;
  },

  // Получить все жанры и страны для фильтров
  async getFilters() {
    const resp = await fetch(`${API_BASE}/api/dramas/filters`);
    return resp.json();
  },

  // Получить дораму по TMDB-ид
  async getById(id) {
    const num = String(id).replace(/^tmdb:/, '');
    const resp = await fetch(`${API_BASE}/api/tmdb/${num}`);
    const d = await resp.json();
    if (!d || d.title === undefined) return null;
    return {
      id: `tmdb:${num}`,
      tmdbId: Number(num),
      title: d.title,
      originalTitle: d.originalTitle || '',
      description: d.description || 'Описание недоступно',
      poster: d.poster,
      backdrop: d.backdrop,
      rating: d.rating,
      year: String(d.year || ''),
      country: d.country || '',
      genres: d.genres || [],
      source: 'tmdb'
    };
  },

  // Поиск дорамы по ВСЕМ источникам сразу (для редких дорам)
  async searchSources(query) {
    const resp = await fetch(`${API_BASE}/api/player/search?q=${encodeURIComponent(query)}`);
    const data = await resp.json();
    return data.results || [];
  },

  // --- Player links ---
  // Резолв дорамы → точная страница на источнике (для встраивания в iframe)
  async resolvePlayer(show) {
    const params = new URLSearchParams();
    if (show.title) params.set('title', show.title);
    if (show.originalTitle) params.set('originalTitle', show.originalTitle);
    if (show.year) params.set('year', show.year);
    try {
      const resp = await fetch(`${API_BASE}/api/player/resolve?${params}`);
      return resp.json();
    } catch {
      return { sources: [], best: null };
    }
  },

  // Фолбэк-ссылки: поиск на сайтах по названию (если резолв не нашёл)
  getPlayerLinks(show) {
    const title = show.originalTitle || show.title || '';
    const encodedTitle = encodeURIComponent(title);
    const links = [];

    // Rezka (лучший источник дорам с русской озвучкой)
    links.push({
      name: '🔍 Rezka — поиск',
      url: `https://rezka.ag/search/?do=search&subaction=search&q=${encodedTitle}`,
      type: 'rezka'
    });

    // HDRezka
    links.push({
      name: '🔍 HDRezka — поиск',
      url: `https://hdrezka.sh/search/?do=search&subaction=search&q=${encodedTitle}`,
      type: 'hdrezka'
    });

    // KinoGo
    links.push({
      name: '🔍 KinoGo — поиск',
      url: `https://kinogo.fm/search/${encodedTitle}`,
      type: 'kinogo'
    });

    // IVI (российский стриминг)
    links.push({
      name: '▶ IVI',
      url: `https://www.ivi.ru/search/?q=${encodedTitle}`,
      type: 'ivi'
    });

    // Okko
    links.push({
      name: '🎞 Okko',
      url: `https://okko.tv/search/${encodedTitle}`,
      type: 'okko'
    });

    // YouTube (трейлеры и серии)
    links.push({
      name: '▶ YouTube',
      url: `https://www.youtube.com/results?search_query=${encodedTitle}+дорама+русская+озвучка`,
      type: 'youtube'
    });

    return links;
  }
};

// Нормализация данных дорамы
function normalizeDrama(d) {
  return {
    id: d.id,
    tmdbId: d.tmdbId || null,
    title: d.title,
    originalTitle: d.originalTitle || d.titleEn || '',
    description: d.description || 'Описание недоступно',
    poster: d.poster || null,
    backdrop: d.backdrop || null,
    rating: d.rating || null,
    year: String(d.year || ''),
    country: d.country || '',
    genres: d.genres || [],
    source: d.source || 'local',
    playerUrl: d.playerUrl || null,
    isLocal: (d.source || 'local') === 'local',
  };
}

// Генерируем красивый URL для постера (цветной градиент с названием)
function generatePosterUrl(drama) {
  // Используем placeholder с названием — будет показываться если нет картинки
  return null; // Вместо этого используем CSS градиенты в карточках
}

window.apiClient = apiClient;
