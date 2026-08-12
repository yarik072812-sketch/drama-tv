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
    this.screenState = {}; // Постраничное состояние экранов { key: {items,page,totalPages,genre} }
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

  // --- Load Home Data (популярные из TMDB) ---
  async loadHome() {
    try {
      // Популярные дорамы со всех стран
      const popular = await apiClient.getPopular(1);
      this.cache.set('home-popular', popular.items);
      this.renderCardRow('home-popular', popular.items.slice(0, 20));

      // Китайские (отдельная секция на главной)
      const chinese = await apiClient.getDiscover({ country: 'Китай', page: 1 });
      this.cache.set('home-chinese', chinese.items);
      this.renderCardRow('home-chinese', chinese.items.slice(0, 15));
    } catch (err) {
      console.error('Home load error:', err);
      this.showFallbackData();
    }
  }

  // --- Универсальная постраничная загрузка каталога из TMDB ---
  async loadScreenGrid(screenKey, containerId, country, filter = 'all', page = 1, append = false) {
    const container = document.getElementById(containerId);
    if (!container) return;

    // Защита от двойной загрузки (скролл + клик одновременно)
    if (this._loadBusy === screenKey) return;
    this._loadBusy = screenKey;

    if (!append) container.innerHTML = '<div class="loading">Загрузка из TMDB...</div>';

    try {
      const result = await apiClient.getDiscover({ country, genre: filter, page, pageSize: 40 });
      const state = this.screenState[screenKey] || { items: [], page: 0, totalPages: 1, genre: null };
      state.items = append ? [...state.items, ...result.items] : result.items;
      state.page = result.page;
      state.totalPages = result.totalPages;
      state.genre = filter;
      this.screenState[screenKey] = state;

      // Убрать старую кнопку «Загрузить ещё» и её наблюдатель
      const oldMore = container.querySelector('.btn-load-more');
      if (oldMore) oldMore.remove();
      if (this._loadMoreObserver) { this._loadMoreObserver.disconnect(); this._loadMoreObserver = null; }

      if (state.items.length === 0) {
        container.innerHTML = '<div class="search-placeholder">По этому фильтру ничего не найдено</div>';
        this._loadBusy = null;
        return;
      }

      if (!append) container.innerHTML = '';

      const fragment = document.createDocumentFragment();
      result.items.forEach(item => fragment.appendChild(this.createCard(item)));
      container.appendChild(fragment);

      if (state.page < state.totalPages) {
        const more = document.createElement('button');
        more.className = 'btn-load-more';
        more.textContent = `Загрузить ещё (${state.totalPages - state.page} стр.)`;

        const loadNext = () => this.loadScreenGrid(screenKey, containerId, country, filter, state.page + 1, true);
        more.addEventListener('click', loadNext);
        container.appendChild(more);

        // Авто-подгрузка при скролле до конца списка (на обычных экранах)
        if ('IntersectionObserver' in window) {
          this._loadMoreObserver = new IntersectionObserver((entries) => {
            if (entries.some(e => e.isIntersecting)) {
              this._loadMoreObserver?.disconnect();
              this._loadMoreObserver = null;
              loadNext();
            }
          }, { rootMargin: '600px' });
          this._loadMoreObserver.observe(more);
        }
      }
    } catch (err) {
      console.error(`Load error ${screenKey}:`, err);
      if (!append) container.innerHTML = '<div class="search-placeholder">Ошибка загрузки каталога</div>';
    } finally {
      this._loadBusy = null;
    }
  }

  // --- Load Chinese Dramas ---
  loadChinese(filter = 'all') {
    this.loadScreenGrid('chinese', 'chinese-grid', 'Китай', filter);
  }

  // --- Load Korean Dramas ---
  loadKorean(filter = 'all') {
    this.loadScreenGrid('korean', 'korean-grid', 'Корея', filter);
  }

  // --- Load Japanese Dramas ---
  loadJapanese(filter = 'all') {
    this.loadScreenGrid('japanese', 'japanese-grid', 'Япония', filter);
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
        container.innerHTML = `<div class="search-placeholder">По запросу "${this.escapeHtml(q)}" не найдено.<br><br>Попробуйте: Демон, Goblin, Crash Landing on You, Любовь, Фэнтези</div>`;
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
    document.getElementById('btn-fullscreen')?.addEventListener('click', () => {
      const iframe = document.getElementById('player-iframe');
      if (iframe?.requestFullscreen) iframe.requestFullscreen();
      else if (iframe?.webkitRequestFullscreen) iframe.webkitRequestFullscreen();
    });
    document.getElementById('btn-select-voice-player')?.addEventListener('click', () => {
      const bar = document.getElementById('voice-list-bar');
      if (!bar) return;
      if (this._lastSources && this._lastSources.length) {
        this.showSourcePicker(this._lastSources, this.currentDrama);
      } else {
        bar.classList.toggle('hidden');
      }
    });
  }

  async openPlayer(url = null, name = null) {
    const show = this.currentDrama;

    const voiceBar = document.getElementById('voice-list-bar');
    const voiceOptions = document.getElementById('voice-options');
    voiceOptions.innerHTML = '';

    this.switchScreen('player');

    // Резолв точной страницы на источнике + фолбэк-поиск по сайтам
    let resolved = [];
    let best = null;
    try {
      const res = await apiClient.resolvePlayer(show);
      resolved = res.sources || [];
      best = res.best || null;
    } catch (e) {
      console.error('Resolve error:', e);
    }

    const fallback = apiClient.getPlayerLinks(show);
    const all = [
      ...resolved.map(r => ({
        name: `▶ ${r.name}${r.title ? ' — ' + r.title : ''}`,
        url: r.url,
        isResolved: true
      })),
      ...fallback
    ];

    all.forEach(l => {
      const btn = document.createElement('button');
      btn.className = 'btn-control';
      btn.setAttribute('tabindex', '0');
      btn.textContent = l.name;
      btn.addEventListener('click', () => this.loadPlayer(l.url, l.name));
      voiceOptions.appendChild(btn);
    });

    // Демо-ролик: играет на ЛЮБОМ ПК/ТВ с интернетом (проверка, что плеер живой).
    // На Render реальное видео дорамы откроется автоматически, эта кнопка — запасная.
    const demo = document.createElement('button');
    demo.className = 'btn-control';
    demo.setAttribute('tabindex', '0');
    demo.textContent = '▶ Демо-ролик (проверка плеера)';
    demo.addEventListener('click', () => this.playDirectUrl('https://test-videos.co.uk/vids/bigbuckbunny/mp4/h264/360/Big_Buck_Bunny_360_10s_1MB.mp4', 'Демо'));
    voiceOptions.appendChild(demo);

    voiceBar.classList.remove('hidden');

    if (url) {
      this.loadPlayer(url, name);
    } else if (best && best.url) {
      this.loadPlayer(best.url, `${best.name} — ${best.title}`);
    } else if (all.length > 0) {
      this.loadPlayer(all[0].url, all[0].name);
    } else {
      this.showToast('Не удалось найти источник. Откройте дораму на сайте вручную.');
    }
  }

  loadPlayer(url, name, onFail) {
    if (typeof onFail === 'function') this._lastOnFail = onFail;
    // Если это прямая ссылка на видео (.mp4/.m3u8) — играем через Video.js (через прокси)
    if (/\.(mp4|m3u8)(\?|$)/i.test(url)) {
      this.playDirectUrl(url, name);
      return;
    }
    // Иначе — страница источника: сервер сам вытащит поток через headless Chromium
    if (/^https?:\/\//.test(url)) {
      this.loadDirectStream(url, name);
      return;
    }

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
    iframe.setAttribute('allow', 'autoplay; encrypted-media; fullscreen; picture-in-picture');
    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.border = 'none';

    const wrapper = container.querySelector('.player-wrapper');
    if (wrapper) wrapper.appendChild(iframe);
    else container.appendChild(iframe);

    this.showToast(`▶ ${name || 'Видео'}`);
    // Полный экран НЕ включаем автоматически — мама нажмёт кнопку «⛶ Полный экран» сама
  }

  // Сервер извлекает прямой поток со страницы источника (headless Chromium на Render)
  async loadDirectStream(pageUrl, name) {
    this.showToast('🔄 Ищем видеопоток...');
    try {
      const res = await fetch(`/api/player/stream?url=${encodeURIComponent(pageUrl)}`);
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || 'no_stream');
      }
      const data = await res.json();
      if (!data.streamUrl) throw new Error('no_stream');
      const proxied = `/api/stream-proxy?url=${encodeURIComponent(data.streamUrl)}`;
      this.playDirectUrl(proxied, name);
    } catch (e) {
      console.error('stream extract failed:', e);
      // Поток не получили — пробуем следующий источник
      if (typeof this._lastOnFail === 'function') { this._lastOnFail(); return; }
      this.showToast('⚠️ Не удалось получить видео. Попробуйте другую озвучку.');
    }
  }

  // Фолбэк: открыть страницу источника в iframe (если прямой поток недоступен)
  loadPlayerIframe(url, name) {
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
    iframe.setAttribute('allow', 'autoplay; encrypted-media; fullscreen; picture-in-picture');
    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.border = 'none';
    const wrapper = container.querySelector('.player-wrapper');
    if (wrapper) wrapper.appendChild(iframe);
    else container.appendChild(iframe);
    this.showToast(`▶ ${name || 'Видео'}`);
  }

  // Играем прямую ссылку через Video.js (mp4 нативно, m3u8 через hls.js)
  playDirectUrl(streamUrl, name) {
    const placeholder = document.getElementById('player-fallback');
    if (placeholder) placeholder.style.display = 'none';
    this.hideLoading && this.hideLoading();
    const videoEl = document.getElementById('video-player');
    if (!videoEl) { this.showToast('⚠️ Плеер недоступен'); return; }
    // Яркий постер, чтобы плеер не выглядел «чёрным/сломанным» до старта кадра
    videoEl.poster = 'data:image/svg+xml;utf8,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="540"><rect width="100%" height="100%" fill="#1a1a2e"/><text x="50%" y="50%" fill="#e50914" font-size="42" font-family="sans-serif" text-anchor="middle" dominant-baseline="middle">▶ Drama TV</text></svg>'
    );

    const vjs = window.videojs;
    if (!vjs) { videoEl.style.display = 'block'; videoEl.src = streamUrl; videoEl.play().catch(()=>{}); return; }

    // Используем PlayerManager (ленивый video.js), если он есть
    const pm = window.playerManager;
    let player;
    if (pm && typeof pm.ensurePlayer === 'function') {
      player = pm.ensurePlayer();
    } else {
      player = vjs.getPlayer('video-player') || vjs('video-player', { controls: true, preload: 'auto', fluid: true, playsinline: true });
    }
    // ВАЖНО: показываем видео ВСЕГДА (ensurePlayer может вернуть ранний return при _playerReady).
    // 'block', а не '', иначе CSS display:none перебивает.
    videoEl.style.display = 'block';
    videoEl.setAttribute('aspect-ratio', '16 / 9');
    player.src({ src: streamUrl, type: streamUrl.includes('.m3u8') ? 'application/x-mpegURL' : 'video/mp4' });
    // Ждём загрузки кадра, затем играем — чтобы не было чёрного «loading»
    const startPlay = () => player.play().catch(() => {});
    player.one('loadeddata', startPlay);
    player.one('canplay', startPlay);
    // Если src уже готов — играем сразу
    if (player.readyState() >= 2) startPlay();
    player.one('playing', () => { if (placeholder) placeholder.style.display = 'none'; });

    // Если видео не загрузилось за 15с — CDN заблокирован/недоступен → следующий источник
    clearTimeout(this._streamFailTimer);
    this._streamFailTimer = setTimeout(() => {
      const v = player.el().querySelector('video');
      if (!v || v.readyState < 2) {
        if (typeof this._lastOnFail === 'function') this._lastOnFail();
      }
    }, 15000);
    player.one('loadeddata', () => clearTimeout(this._streamFailTimer));
    player.one('error', () => {
      clearTimeout(this._streamFailTimer);
      if (typeof this._lastOnFail === 'function') this._lastOnFail();
    });

    this.showToast(`▶ ${name || 'Видео'}`);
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

    // Бейдж озвучки/субтитров (если есть метка от источника)
    const audioBadge = show.audio === 'voice'
      ? `<div class="card-badge badge-voice">🎙 Рус. озвучка</div>`
      : show.audio === 'sub'
        ? `<div class="card-badge badge-sub">💬 Субтитры</div>`
        : '';

    card.innerHTML = `
      <div class="card-poster ${show.poster ? '' : 'no-image'}"
           style="${show.poster ? `background-image: url('${show.poster}')` : `background: ${gradient};`}">
        ${!show.poster ? `<div class="card-poster-emoji">${this.getCountryFlag(show.country)}</div>` : ''}
        ${show.rating ? `<div class="card-rating">★ ${Number(show.rating).toFixed(1)}</div>` : ''}
        ${show.year ? `<div class="card-year">${show.year}</div>` : ''}
        ${audioBadge}
      </div>
      <div class="card-info">
        <div class="card-title">${this.escapeHtml(show.title)}</div>
        <div class="card-meta">${this.getCountryFlag(show.country)} ${show.country || ''} · ${(show.genres || []).slice(0, 2).join(', ')}</div>
      </div>
    `;

    // КЛИК -> сразу плеер (минуя детали)
    card.addEventListener('click', () => this.openPlayerForShow(show));
    card.addEventListener('tv-nav-select', () => this.openPlayerForShow(show));
    // Долгий тап / правый клик -> детали (если нужно)
    card.addEventListener('contextmenu', (e) => { e.preventDefault(); this.showDetails(show); });

    return card;
  }

  // Клик по карточке -> выбор сайта (озвучка/источник) -> iframe с этим сайтом
  async openPlayerForShow(show) {
    this.currentDrama = show;
    this.switchScreen('player');
    this.showToast(`🎬 ${show.title}`);

    let sources = [];
    try {
      const res = await apiClient.resolvePlayer(show);
      sources = Array.isArray(res.sources) ? res.sources : (res.best ? [res.best] : []);
    } catch (e) { console.error('Resolve error:', e); }

    if (!sources.length) {
      this.showToast('⚠️ Не удалось найти источники');
      return;
    }
    this._lastSources = sources;
    this.showSourcePicker(sources, show);
  }

  // Показывает список сайтов, на которых есть дорама. Мама тыкает -> iframe грузит сайт.
  showSourcePicker(sources, show) {
    const bar = document.getElementById('voice-list-bar');
    const list = document.getElementById('voice-options');
    if (!bar || !list) { this.openSiteInIframe(sources[0].url); return; }
    list.innerHTML = '';
    sources.forEach((s) => {
      const btn = document.createElement('button');
      btn.className = 'btn-control';
      btn.textContent = s.name;
      btn.addEventListener('click', () => {
        bar.classList.add('hidden');
        this.openSiteInIframe(s.url);
      });
      list.appendChild(btn);
    });
    bar.classList.remove('hidden');
  }

  // Открывает выбранный сайт в iframe внутри приложения
  openSiteInIframe(siteUrl) {
    const container = document.getElementById('player-container');
    const placeholder = document.getElementById('player-fallback');
    if (placeholder) placeholder.style.display = 'none';
    const old = container.querySelector('iframe');
    if (old) old.remove();

    const iframe = document.createElement('iframe');
    iframe.id = 'player-iframe';
    iframe.src = siteUrl;
    iframe.setAttribute('frameborder', '0');
    iframe.setAttribute('allowfullscreen', '');
    iframe.setAttribute('allow', 'autoplay; encrypted-media; fullscreen; picture-in-picture');
    iframe.style.width = '100%';
    iframe.style.height = '100%';
    iframe.style.border = 'none';

    const wrapper = container.querySelector('.player-wrapper');
    if (wrapper) wrapper.appendChild(iframe);
    else container.appendChild(iframe);

    this.showToast(`▶ ${siteUrl}`);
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

  showLoading(message) {
    const el = document.getElementById('loading-overlay');
    if (!el) return;
    const p = el.querySelector('p');
    if (p && message) p.textContent = message;
    el.classList.remove('hidden');
  }

  hideLoading() {
    const el = document.getElementById('loading-overlay');
    if (el) el.classList.add('hidden');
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
