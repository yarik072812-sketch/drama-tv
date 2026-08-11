/**
 * Drama TV — Main Application
 * Работает полностью локально — все дорамы с нашего сервера!
 * Нет зависимости от внешних сайтов.
 */

class DramaApp {
  constructor() {
    this.currentScreen = 'home';
    this.currentDrama = null;
    this.currentPlayer = null;
    this.cache = new Map();
    this.dramas = []; // Все дорамы
    this.init();
  }

  async init() {
    this.bindNavigation();
    this.bindSearch();
    this.bindFilters();
    this.bindBackButtons();
    this.bindPlayerControls();

    // Load initial data
    await this.loadHome();
  }

  // --- Navigation ---
  bindNavigation() {
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const screen = btn.dataset.screen;
        this.switchScreen(screen);
      });
    });

    document.getElementById('hero-catalog')?.addEventListener('click', () => {
      this.switchScreen('chinese');
    });
  }

  switchScreen(screenName) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const target = document.getElementById(`screen-${screenName}`);
    if (target) target.classList.add('active');

    document.querySelectorAll('.nav-btn').forEach(b => {
      b.classList.toggle('active', b.dataset.screen === screenName);
    });

    this.currentScreen = screenName;

    // Load screen-specific data
    if (screenName === 'chinese') this.loadChinese();
    else if (screenName === 'korean') this.loadKorean();
    else if (screenName === 'japanese') this.loadJapanese();
    else if (screenName === 'search' && !this.cache.has('search-loaded')) {
      this.cache.set('search-loaded', true);
    }

    setTimeout(() => window.tvNav.setInitialFocus(), 150);
  }

  // --- Load Home Data ---
  async loadHome() {
    try {
      // Загружаем ВСЕ дорамы из локального каталога (быстро, без интернета)
      this.dramas = await apiClient.getAllDramas();

      if (this.dramas.length > 0) {
        // Популярные (все)
        this.cache.set('home-popular', this.dramas);
        this.renderCardRow('home-popular', this.dramas.slice(0, 20));

        // Китайские
        const chinese = this.dramas.filter(d => d.country === 'Китай');
        this.cache.set('home-chinese', chinese);
        this.renderCardRow('home-chinese', chinese.slice(0, 15));
      }
    } catch (err) {
      console.error('Home load error:', err);
      this.showFallbackData();
    }
  }

  // --- Load Chinese Dramas ---
  async loadChinese(filter = 'all') {
    const container = document.getElementById('chinese-grid');
    if (!container) return;
    container.innerHTML = '<div class="loading">Загрузка китайских дорам...</div>';

    let dramas = this.dramas.filter(d => d.country === 'Китай');

    if (filter !== 'all') {
      dramas = dramas.filter(d =>
        d.genres.some(g => g.toLowerCase().includes(filter.toLowerCase()))
      );
    }

    this.cache.set('chinese', dramas);
    this.renderCardGrid('chinese-grid', dramas);
  }

  // --- Load Korean Dramas ---
  async loadKorean(filter = 'all') {
    const container = document.getElementById('korean-grid');
    if (!container) return;
    container.innerHTML = '<div class="loading">Загрузка корейских дорам...</div>';

    let dramas = this.dramas.filter(d => d.country === 'Корея');

    if (filter !== 'all') {
      dramas = dramas.filter(d =>
        d.genres.some(g => g.toLowerCase().includes(filter.toLowerCase()))
      );
    }

    this.cache.set('korean', dramas);
    this.renderCardGrid('korean-grid', dramas);
  }

  // --- Load Japanese Dramas ---
  async loadJapanese(filter = 'all') {
    const container = document.getElementById('japanese-grid');
    if (!container) return;
    container.innerHTML = '<div class="loading">Загрузка японских дорам...</div>';

    let dramas = this.dramas.filter(d => d.country === 'Япония');

    if (filter !== 'all') {
      dramas = dramas.filter(d =>
        d.genres.some(g => g.toLowerCase().includes(filter.toLowerCase()))
      );
    }

    // Добавляем тайваньские и тайские
    const taiwanese = this.dramas.filter(d => d.country === 'Тайвань');
    const thai = this.dramas.filter(d => d.country === 'Таиланд');
    dramas = [...dramas, ...taiwanese, ...thai];

    this.cache.set('japanese', dramas);
    this.renderCardGrid('japanese-grid', dramas);
  }

  // --- Search ---
  bindSearch() {
    document.getElementById('search-btn')?.addEventListener('click', () => this.performSearch());
    document.getElementById('search-input')?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this.performSearch();
    });

    document.querySelectorAll('.hint-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const q = btn.dataset.q;
        const input = document.getElementById('search-input');
        if (input) input.value = q;
        this.performSearch(q);
      });
    });
  }

  async performSearch(query) {
    const q = query || document.getElementById('search-input')?.value?.trim();
    if (!q) return;

    const container = document.getElementById('search-results');
    container.innerHTML = '<div class="loading">🔍 Поиск...</div>';

    try {
      // Поиск по локальному каталогу
      const results = await apiClient.search(q);
      if (results.length > 0) {
        this.renderCardGrid('search-results', results);
      } else {
        container.innerHTML = `<div class="search-placeholder">По запросу "${this.escapeHtml(q)}" не найдено.<br><br>Попробуйте: Беги Суджи, Демон, Любовь, Фэнтези, Драма, Комедия, Боевые искусства</div>`;
      }
    } catch (err) {
      container.innerHTML = '<div class="search-placeholder">Ошибка поиска</div>';
    }
  }

  // --- Filters ---
  bindFilters() {
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const parent = btn.closest('.filter-row') || btn.closest('.screen-header');
        parent?.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');

        const filter = btn.dataset.filter;
        const screen = btn.closest('.screen')?.id;

        if (screen === 'screen-chinese') this.loadChinese(filter);
        else if (screen === 'screen-korean') this.loadKorean(filter);
        else if (screen === 'screen-japanese') this.loadJapanese(filter);
      });
    });
  }

  // --- Back buttons ---
  bindBackButtons() {
    document.getElementById('detail-back')?.addEventListener('click', () => this.goBack());
    document.getElementById('btn-back-player')?.addEventListener('click', () => {
      this.stopPlayer();
      this.switchScreen('detail');
    });

    document.addEventListener('tv-nav-back', () => this.goBack());
  }

  goBack() {
    if (this.currentScreen === 'player') {
      this.stopPlayer();
      this.switchScreen('detail');
    } else if (this.currentScreen === 'detail') {
      this.switchScreen('home');
    } else if (this.currentScreen === 'search') {
      this.switchScreen('home');
    }
  }

  stopPlayer() {
    const container = document.getElementById('player-container');
    const placeholder = document.getElementById('player-fallback');
    if (placeholder) placeholder.style.display = '';
    const iframe = container?.querySelector('iframe');
    if (iframe) iframe.remove();
  }

  // --- Detail View ---
  async showDetails(show) {
    if (this.currentScreen === 'detail' && this.currentDrama?.id === show.id) return;

    const container = document.getElementById('detail-content');
    this.currentDrama = show;

    // Генерируем цветной баннер
    const bannerGradient = this.generateGradient(show);

    container.innerHTML = `
      <div class="detail-backdrop" style="background: ${bannerGradient};">
        <div class="detail-poster ${show.poster ? '' : 'no-image'}"
             style="${show.poster ? `background-image: url('${show.poster}')` : ''}">
          ${!show.poster ? `<div class="detail-poster-icon">${this.getCountryFlag(show.country)}</div>` : ''}
        </div>
        <div class="detail-info">
          <h2>${this.escapeHtml(show.title)}</h2>
          <p class="original-title">${this.escapeHtml(show.originalTitle)}</p>
          <div class="detail-meta">
            ${show.year ? `<span>📅 ${show.year}</span>` : ''}
            ${show.country ? `<span>🌏 ${this.getCountryFlag(show.country)} ${show.country}</span>` : ''}
            ${show.rating ? `<span class="rating">★ ${show.rating}</span>` : ''}
          </div>
          <div class="detail-meta">
            ${(show.genres || []).map(g => `<span class="genre-tag">${this.escapeHtml(g)}</span>`).join('')}
          </div>
          <p class="detail-description">${this.escapeHtml(show.description)}</p>
          <div class="detail-actions">
            <button class="btn-primary" id="btn-watch-detail">▶ Смотреть</button>
          </div>
        </div>
      </div>
    `;

    this.switchScreen('detail');

    document.getElementById('btn-watch-detail')?.addEventListener('click', () => this.openPlayer());

    // Добавляем плеер-ссылки
    this.renderDetailExtras(show);
  }

  renderDetailExtras(show) {
    const container = document.getElementById('detail-content');
    container.querySelector('.detail-extras')?.remove();

    const extras = document.createElement('div');
    extras.className = 'detail-extras';

    const links = apiClient.getPlayerLinks(show);
    const html = `
      <h3 class="section-title">🎬 Смотреть через</h3>
      <div class="player-links">
        ${links.map(l => `
          <button class="btn-player" data-url="${this.escapeHtml(l.url)}" data-name="${this.escapeHtml(l.name)}">
            ${this.escapeHtml(l.name)}
          </button>
        `).join('')}
      </div>
    `;

    extras.innerHTML = html;

    extras.querySelectorAll('.btn-player').forEach(btn => {
      btn.addEventListener('click', () => {
        const url = btn.dataset.url;
        const name = btn.dataset.name;
        this.openPlayer(url, name);
      });
    });

    container.appendChild(extras);
  }

  // --- Player ---
  bindPlayerControls() {
    document.getElementById('btn-select-voice-player')?.addEventListener('click', () => {
      const bar = document.getElementById('voice-list-bar');
      bar.classList.toggle('hidden');
    });

    document.getElementById('btn-fullscreen')?.addEventListener('click', () => {
      const iframe = document.getElementById('player-iframe');
      if (iframe?.requestFullscreen) {
        iframe.requestFullscreen();
      }
    });

    document.getElementById('btn-open-external')?.addEventListener('click', () => {
      if (this.currentPlayer) {
        window.open(this.currentPlayer.url, '_blank');
      }
    });
  }

  openPlayer(url = null, name = null) {
    const links = apiClient.getPlayerLinks(this.currentDrama);

    const voiceBar = document.getElementById('voice-list-bar');
    const voiceOptions = document.getElementById('voice-options');
    voiceOptions.innerHTML = '';

    links.forEach(l => {
      const btn = document.createElement('button');
      btn.className = 'btn-control';
      btn.setAttribute('tabindex', '0');
      btn.textContent = l.name;
      btn.addEventListener('click', () => this.loadPlayer(l.url, l.name));
      voiceOptions.appendChild(btn);
    });

    voiceBar.classList.remove('hidden');

    this.switchScreen('player');

    if (url) {
      this.loadPlayer(url, name);
    } else if (links.length > 0) {
      this.loadPlayer(links[0].url, links[0].name);
    }
  }

  loadPlayer(url, name) {
    this.currentPlayer = { url, name };
    const container = document.getElementById('player-container');
    const placeholder = document.getElementById('player-fallback');

    if (placeholder) placeholder.style.display = 'none';

    const oldIframe = container.querySelector('iframe');
    if (oldIframe) oldIframe.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'player-iframe';
    iframe.src = url;
    iframe.setAttribute('frameborder', '0');
    iframe.setAttribute('allowfullscreen', '');
    iframe.setAttribute('allow', 'autoplay; encrypted-media; fullscreen');
    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.border = 'none';

    const wrapper = container.querySelector('.player-wrapper');
    if (wrapper) {
      wrapper.appendChild(iframe);
    } else {
      container.appendChild(iframe);
    }

    this.showToast(`Плеер: ${name || 'Видео'}`);
  }

  // --- Rendering ---
  renderCardRow(containerId, items) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';
    items.forEach(item => container.appendChild(this.createCard(item)));
  }

  renderCardGrid(containerId, items) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';
    items.forEach(item => container.appendChild(this.createCard(item)));
  }

  createCard(show) {
    const card = document.createElement('div');
    card.className = 'card';
    card.setAttribute('tabindex', '0');

    const gradient = this.generateGradient(show);

    card.innerHTML = `
      <div class="card-poster ${show.poster ? '' : 'no-image'}"
           style="${show.poster ? `background-image: url('${show.poster}')` : `background: ${gradient};`}">
        ${!show.poster ? `<div class="card-poster-emoji">${this.getCountryFlag(show.country)}</div>` : ''}
        ${show.rating ? `<div class="card-rating">★ ${Number(show.rating).toFixed(1)}</div>` : ''}
        ${show.year ? `<div class="card-year">${show.year}</div>` : ''}
      </div>
      <div class="card-info">
        <div class="card-title">${this.escapeHtml(show.title)}</div>
        <div class="card-meta">${this.getCountryFlag(show.country)} ${show.country || ''} · ${(show.genres || []).slice(0, 2).join(', ')}</div>
      </div>
    `;

    card.addEventListener('click', () => this.showDetails(show));
    card.addEventListener('tv-nav-select', () => this.showDetails(show));

    return card;
  }

  // --- Helpers ---
  generateGradient(show) {
    // Генерируем красивый градиент по жанру/стране
    const gradients = {
      'Китай': 'linear-gradient(135deg, #e50914 0%, #8b0000 50%, #2d0000 100%)',
      'Корея': 'linear-gradient(135deg, #0066cc 0%, #003366 50%, #001a33 100%)',
      'Япония': 'linear-gradient(135deg, #ff6b6b 0%, #c44569 50%, #2d1b4e 100%)',
      'Тайвань': 'linear-gradient(135deg, #00b894 0%, #00796b 50%, #004d40 100%)',
      'Таиланд': 'linear-gradient(135deg, #f39c12 0%, #d35400 50%, #6c3483 100%)',
    };
    return gradients[show.country] || 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)';
  }

  getCountryFlag(country) {
    const flags = {
      'Китай': '🇨🇳',
      'Корея': '🇰🇷',
      'Япония': '🇯🇵',
      'Тайвань': '🇹🇼',
      'Таиланд': '🇹🇭',
    };
    return flags[country] || '🎬';
  }

  showFallbackData() {
    const container = document.getElementById('home-popular');
    if (container) {
      container.innerHTML = `
        <div style="padding: 40px; text-align: center;">
          <p style="font-size: 18px; color: var(--text-muted);">
            Загрузка каталога дорам...
          </p>
        </div>
      `;
    }
  }

  showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 3000);
  }

  escapeHtml(str) {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  window.app = new DramaApp();
});
