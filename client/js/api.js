/**
 * API Client for Drama TV server
 */

const API_BASE = window.location.origin;

const api = {
  async search(query) {
    const resp = await fetch(`${API_BASE}/api/search?q=${encodeURIComponent(query)}`);
    return resp.json();
  },

  async getPopular() {
    const resp = await fetch(`${API_BASE}/api/catalog`);
    return resp.json();
  },

  async getCatalog(page = 1, genre = null) {
    let url = `${API_BASE}/api/catalog?page=${page}`;
    if (genre && genre !== 'all') url += `&genre=${encodeURIComponent(genre)}`;
    const resp = await fetch(url);
    return resp.json();
  },

  async getDetails(url) {
    const resp = await fetch(`${API_BASE}/api/details?url=${encodeURIComponent(url)}`);
    return resp.json();
  },

  async getRezkaSearch(query) {
    const resp = await fetch(`${API_BASE}/api/rezka/search?q=${encodeURIComponent(query)}`);
    return resp.json();
  },

  async getKinogoSearch(query) {
    const resp = await fetch(`${API_BASE}/api/kinogo/search?q=${encodeURIComponent(query)}`);
    return resp.json();
  },

  async getRezkaPopular() {
    const resp = await fetch(`${API_BASE}/api/rezka/popular`);
    return resp.json();
  },

  async getRezkaDetails(url) {
    const resp = await fetch(`${API_BASE}/api/rezka/details?url=${encodeURIComponent(url)}`);
    return resp.json();
  },

  async getStream(url, translatorId, season, episode) {
    let streamUrl = `${API_BASE}/api/rezka/stream?url=${encodeURIComponent(url)}`;
    if (translatorId) streamUrl += `&translator_id=${translatorId}`;
    if (season) streamUrl += `&season=${season}`;
    if (episode) streamUrl += `&episode=${episode}`;
    const resp = await fetch(streamUrl);
    return resp.json();
  },

  // Proxy a URL through our server to bypass CORS
  proxy(url) {
    return `${API_BASE}/api/proxy?url=${encodeURIComponent(url)}`;
  },

  async checkHealth() {
    try {
      const resp = await fetch(`${API_BASE}/api/health`);
      return resp.json();
    } catch {
      return { status: 'error' };
    }
  }
};

window.api = api;
