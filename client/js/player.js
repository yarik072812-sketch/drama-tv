/**
 * Video Player Module
 * Uses Video.js for HLS/DASH playback on VIDAA TV
 * Handles episode navigation, voice selection, and TV remote controls
 */

class PlayerManager {
  constructor() {
    this.player = null;
    this.currentDrama = null;
    this.currentVoice = null;
    this.currentSeason = null;
    this.currentEpisode = null;
    this.streamUrl = null;
    this.seasons = [];
    this.episodes = [];
    this.episodeIndex = 0;
    this._playerReady = false;

    this.bindControls();
  }

  // Ленивая инициализация video.js — ТОЛЬКО при первом play,
  // чтобы пустой плеер не перекрывал плейсхолдер на старте.
  ensurePlayer() {
    if (this._playerReady) return this.player;
    const videoEl = document.getElementById('video-player');
    if (!videoEl) return null;
    videoEl.style.display = 'none'; // скрыт, пока нет видео
    this.player = videojs(videoEl, {
      html5: {
        vhs: {
          overrideNative: true,
          limitRenditionByPlayerDimensions: true,
          useDevicePixelRatio: true
        }
      },
      controlBar: {
        children: [
          'playToggle',
          'volumePanel',
          'currentTimeDisplay',
          'timeDivider',
          'durationDisplay',
          'progressControl',
          'liveDisplay',
          'seekToLive',
          'remainingTimeDisplay',
          'customControlSpacer',
          'playbackRateMenuButton',
          'chaptersButton',
          'descriptionsButton',
          'subsCapsButton',
          'audioTrackButton',
          'fullscreenToggle'
        ]
      },
      playbackRates: [0.5, 0.75, 1, 1.25, 1.5, 2],
      preload: 'auto',
      fluid: false,
      width: 960,
      height: 540,
      language: 'ru'
    }, () => {
      this.player.addClass('vjs-drama-theme');
    });

    this.player.on('error', () => {
      const error = this.player.error();
      if (error) {
        console.error('Player error:', error);
        window.app.showToast('⚠️ Ошибка воспроизведения. Попробуйте другую озвучку.');
      }
    });

    this.player.on('ended', () => this.playNext());

    this._playerReady = true;
    return this.player;
  }

  bindControls() {
    // Previous episode
    document.getElementById('btn-prev-ep')?.addEventListener('click', () => this.playPrevious());

    // Next episode
    document.getElementById('btn-next-ep')?.addEventListener('click', () => this.playNext());

    // Select voice
    document.getElementById('btn-select-voice')?.addEventListener('click', () => {
      if (this.currentDrama && this.currentDrama.translations) {
        window.app.showVoiceSelector(this.currentDrama.translations);
      }
    });

    // Back button
    document.getElementById('btn-back')?.addEventListener('click', () => {
      this.stop();
      window.app.goBack();
    });

    // TV remote key bindings
    document.addEventListener('keydown', (e) => {
      if (window.app.currentScreen !== 'player') return;
      // Реальный плеер — iframe, videojs-плеер не используется: не мешаем навигации
      if (!this.player) return;

      switch (e.key) {
        case 'MediaPlayPause':
        case ' ':
        case 'k':
          this.togglePlay();
          break;
        case 'ArrowRight':
        case 'l':
          this.seek(10);
          break;
        case 'ArrowLeft':
        case 'j':
          this.seek(-10);
          break;
        case 'ArrowUp':
          this.adjustVolume(0.1);
          break;
        case 'ArrowDown':
          this.adjustVolume(-0.1);
          break;
        case 'f':
          this.toggleFullscreen();
          break;
        case 'n':
          this.playNext();
          break;
        case 'p':
          this.playPrevious();
          break;
      }
    });
  }

  // --- Play a drama ---
  async play(drama, voice = null, season = null, episode = null) {
    this.currentDrama = drama;
    this.currentVoice = voice;
    this.currentSeason = season;
    this.currentEpisode = episode;

    // Update episode list UI
    this.updateEpisodeList(drama);

    // Get stream URL
    await this.loadStream(drama, voice, season, episode);
  }

  async loadStream(drama, voice, season, episode) {
    window.app.showLoading('Загрузка видео...');

    try {
      let streamUrl = null;

      // Method 1: Direct player iframe URL
      if (drama.playerIframe && !season) {
        streamUrl = drama.playerIframe;
      }

      // Method 2: Get from Rezka AJAX API
      if (!streamUrl) {
        const streamData = await api.getStream(
          drama.detailUrl || drama.url,
          voice?.id || drama.translations?.[0]?.id,
          season,
          episode
        );

        if (streamData.streamUrl) {
          streamUrl = streamData.streamUrl;
        } else if (streamData.config && streamData.config.token) {
          // Use Rezka's CDN series API
          streamUrl = await this.fetchRezkaStream(
            drama.detailUrl || drama.url,
            voice?.id,
            season,
            episode,
            streamData.config
          );
        }
      }

      // Method 3: Try the embedded iframe
      if (!streamUrl && drama.playerUrl) {
        streamUrl = drama.playerUrl;
      }

      if (streamUrl) {
        this.loadVideo(streamUrl);
      } else {
        // Fallback: open iframe in player container
        this.showFallbackPlayer(drama);
      }
    } catch (err) {
      console.error('Stream load error:', err);
      this.showFallbackPlayer(drama);
    } finally {
      window.app.hideLoading();
    }
  }

  async fetchRezkaStream(url, translatorId, season, episode, config) {
    // Rezka's AJAX endpoint for getting CDN stream URLs
    try {
      const resp = await fetch(
        `https://rezka.ag/ajax/get_cdn_series/?t=${Date.now()}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'Referer': url,
            'X-Requested-With': 'XMLHttpRequest'
          },
          body: new URLSearchParams({
            id: config.posterId || '',
            translator_id: translatorId || '',
            season: season || '',
            episode: episode || '',
            token: config.token || '',
            action: 'get_stream'
          })
        }
      );

      const data = await resp.json();
      if (data.url) {
        // Decode the URL (Rezka encodes it)
        return this.decodeRezkaUrl(data.url);
      }
    } catch (err) {
      console.error('Rezka AJAX error:', err);
    }
    return null;
  }

  decodeRezkaUrl(encoded) {
    // Rezka uses a simple XOR-like encoding for stream URLs
    try {
      // Base64 decode + character replacement
      const decoded = atob(encoded.replace(/\\/g, ''));
      return decoded;
    } catch {
      return encoded.replace(/\\/g, '');
    }
  }

  loadVideo(url) {
    if (!this.player) {
      // Fallback: открываем через iframe
      if (window.app) window.app.loadPlayer(url, 'Плеер');
      return;
    }
    this.stop();

    // Determine source type
    const source = {
      src: url,
      type: this.getVideoType(url)
    };

    // Handle HLS
    if (url.includes('.m3u8')) {
      source.type = 'application/x-mpegURL';
    }

    this.player.src(source);
    this.player.play().catch(err => {
      console.log('Autoplay prevented:', err);
      // Show play button prominently
    });
  }

  getVideoType(url) {
    if (url.includes('.m3u8')) return 'application/x-mpegURL';
    if (url.includes('.mpd')) return 'application/dash+xml';
    if (url.includes('.mp4')) return 'video/mp4';
    return 'video/mp4';
  }

  showFallbackPlayer(drama) {
    // If we can't get direct stream, show iframe player or link
    const container = document.getElementById('player-container');
    container.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;justify-content:center;height:100%;padding:40px;text-align:center;">
        <h2 style="margin-bottom:20px;">${window.app.escapeHtml(drama.title)}</h2>
        <p style="color:var(--text-secondary);margin-bottom:30px;font-size:18px;">
          Не удалось получить прямую ссылку на видео.
        </p>
        <div style="display:flex;gap:16px;flex-wrap:wrap;justify-content:center;">
          <a href="${drama.detailUrl || drama.url}" target="_blank" class="btn-primary"
             style="text-decoration:none;display:inline-block;">
            🔗 Открыть на Rezka
          </a>
          ${drama.playerUrl ? `
            <button class="btn-secondary" onclick="window.playerManager.loadVideo('${drama.playerUrl}')">
              ▶ Попробовать плеер
            </button>
          ` : ''}
          <button class="btn-secondary" onclick="window.app.goBack()">
            ← Назад
          </button>
        </div>
        ${drama.translations && drama.translations.length > 0 ? `
          <div style="margin-top:30px;">
            <p style="color:var(--text-muted);margin-bottom:12px;">Доступные озвучки:</p>
            ${drama.translations.map(t => `
              <span style="background:var(--bg-card);padding:4px 12px;border-radius:8px;margin:4px;font-size:14px;">
                ${window.app.escapeHtml(t.name)}
              </span>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;
  }

  // --- Episode Navigation ---
  updateEpisodeList(drama) {
    const container = document.getElementById('episode-list');
    if (!container) return;
    container.innerHTML = '';

    if (drama.seasons && drama.seasons.length > 0) {
      this.seasons = drama.seasons;

      // Find current season
      let season = this.seasons[0];
      if (this.currentSeason) {
        season = this.seasons.find(s => s.season == this.currentSeason) || this.seasons[0];
      }
      this.episodes = season.episodes;

      season.episodes.forEach((ep, i) => {
        const btn = document.createElement('button');
        btn.className = 'btn-control';
        btn.setAttribute('tabindex', '0');
        btn.textContent = ep.title || `Серия ${i + 1}`;
        if (this.currentEpisode && ep.number == this.currentEpisode) {
          btn.style.borderColor = 'var(--accent)';
        }
        btn.addEventListener('click', () => {
          this.playEpisodeByIndex(season.season, ep.number);
        });
        container.appendChild(btn);
      });
    }
  }

  async playEpisodeByIndex(season, episode) {
    this.currentSeason = season;
    this.currentEpisode = episode;

    window.app.showLoading('Загрузка эпизода...');
    await this.loadStream(this.currentDrama, this.currentVoice, season, episode);
    window.app.hideLoading();
  }

  playNext() {
    if (!this.episodes || this.episodes.length === 0) return;

    this.episodeIndex++;
    if (this.episodeIndex >= this.episodes.length) {
      // Try next season
      const currentSeasonIdx = this.seasons.findIndex(s => s.season == this.currentSeason);
      if (currentSeasonIdx < this.seasons.length - 1) {
        this.currentSeason = this.seasons[currentSeasonIdx + 1].season;
        this.episodes = this.seasons[currentSeasonIdx + 1].episodes;
        this.episodeIndex = 0;
      } else {
        window.app.showToast('Это был последний эпизод');
        return;
      }
    }

    const ep = this.episodes[this.episodeIndex];
    this.playEpisodeByIndex(this.currentSeason, ep.number);
  }

  playPrevious() {
    if (!this.episodes || this.episodes.length === 0) return;

    this.episodeIndex--;
    if (this.episodeIndex < 0) {
      // Try previous season
      const currentSeasonIdx = this.seasons.findIndex(s => s.season == this.currentSeason);
      if (currentSeasonIdx > 0) {
        this.currentSeason = this.seasons[currentSeasonIdx - 1].season;
        this.episodes = this.seasons[currentSeasonIdx - 1].episodes;
        this.episodeIndex = this.episodes.length - 1;
      } else {
        this.episodeIndex = 0;
        return;
      }
    }

    const ep = this.episodes[this.episodeIndex];
    this.playEpisodeByIndex(this.currentSeason, ep.number);
  }

  // --- Player Controls ---
  togglePlay() {
    if (this.player.paused()) {
      this.player.play();
    } else {
      this.player.pause();
    }
  }

  seek(seconds) {
    const currentTime = this.player.currentTime();
    this.player.currentTime(currentTime + seconds);
  }

  adjustVolume(delta) {
    const volume = Math.max(0, Math.min(1, this.player.volume() + delta));
    this.player.volume(volume);
    window.app.showToast(`🔊 ${Math.round(volume * 100)}%`);
  }

  toggleFullscreen() {
    if (this.player.isFullscreen()) {
      this.player.exitFullscreen();
    } else {
      this.player.requestFullscreen();
    }
  }

  stop() {
    if (this.player) {
      this.player.pause();
      this.player.src('');
    }
  }
}

// Initialize player
document.addEventListener('DOMContentLoaded', () => {
  window.playerManager = new PlayerManager();
});
