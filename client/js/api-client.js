/**
 * API Client for Drama TV
 * Работает полностью локально — без внешних зависимостей!
 * Все дорамы загружаются с нашего сервера.
 */

const API_BASE = window.location.origin;

const apiClient = {
  // Получить ВСЕ дорамы из локального каталога (быстро, без интернета)
  async getAllDramas() {
    const resp = await fetch(`${API_BASE}/api/dramas`);
    const data = await resp.json();
    return (data.items || []).map(normalizeDrama);
  },

  // Поиск по локальному каталогу
  async search(query) {
    const resp = await fetch(`${API_BASE}/api/dramas?query=${encodeURIComponent(query)}`);
    const data = await resp.json();
    return (data.items || []).map(normalizeDrama);
  },

  // Фильтр по жанру
  async getByGenre(genre) {
    const resp = await fetch(`${API_BASE}/api/dramas?genre=${encodeURIComponent(genre)}`);
    const data = await resp.json();
    return (data.items || []).map(normalizeDrama);
  },

  // Фильтр по стране
  async getByCountry(country) {
    const resp = await fetch(`${API_BASE}/api/dramas?country=${encodeURIComponent(country)}`);
    const data = await resp.json();
    return (data.items || []).map(normalizeDrama);
  },

  // Получить все жанры и страны для фильтров
  async getFilters() {
    const resp = await fetch(`${API_BASE}/api/dramas/filters`);
    return resp.json();
  },

  // Получить дораму по ID
  async getById(id) {
    const all = await this.getAllDramas();
    return all.find(d => d.id === id) || null;
  },

  // --- Player links ---
  // Получить ссылки на русские источники с озвучкой
  getPlayerLinks(show) {
    const title = show.title || '';
    const encodedTitle = encodeURIComponent(title);
    const links = [];

    // Rezka (лучший источник дорам с русской озвучкой)
    links.push({
      name: '📺 Rezka',
      url: `https://rezka.ag/search/?do=search&subaction=search&q=${encodedTitle}`,
      type: 'rezka'
    });

    // HDRezka
    links.push({
      name: '📹 HDRezka',
      url: `https://hdrezka.sh/search/?do=search&subaction=search&q=${encodedTitle}`,
      type: 'hdrezka'
    });

    // KinoGo
    links.push({
      name: '🎥 KinoGo',
      url: `https://kinogo.fm/search/${encodedTitle}`,
      type: 'kinogo'
    });

    // Kodik (плеер-агрегатор)
    links.push({
      name: '🎬 Kodik',
      url: `https://kodik.info/search/${encodedTitle}`,
      type: 'kodik'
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
    title: d.title,
    originalTitle: d.titleEn || '',
    description: d.description || 'Описание недоступно',
    poster: d.poster || generatePosterUrl(d),
    backdrop: null,
    rating: d.rating || null,
    year: String(d.year || ''),
    country: d.country || '',
    genres: d.genres || [],
    source: d.source || 'local',
    playerUrl: d.playerUrl || null,
    isLocal: true,
  };
}

// Генерируем красивый URL для постера (цветной градиент с названием)
function generatePosterUrl(drama) {
  // Используем placeholder с названием — будет показываться если нет картинки
  return null; // Вместо этого используем CSS градиенты в карточках
}

window.apiClient = apiClient;
