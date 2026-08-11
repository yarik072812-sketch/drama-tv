// HTTP client with retry logic and proper headers for drama sites
import fetch from 'node-fetch';

const DEFAULT_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
  'Accept-Language': 'ru-RU,ru;q=0.9,en-US;q=0.8,en;q=0.7',
  'Accept-Encoding': 'gzip, deflate, br',
  'Connection': 'keep-alive',
  'Cache-Control': 'no-cache'
};

export async function fetchPage(url, headers = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const resp = await fetch(url, {
      headers: { ...DEFAULT_HEADERS, ...headers },
      signal: controller.signal,
      redirect: 'follow'
    });
    clearTimeout(timeout);

    if (!resp.ok) throw new Error(`HTTP ${resp.status} for ${url}`);
    return await resp.text();
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
}

export async function fetchJson(url, headers = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const resp = await fetch(url, {
      headers: { ...DEFAULT_HEADERS, ...headers },
      signal: controller.signal
    });
    clearTimeout(timeout);
    return await resp.json();
  } catch (err) {
    clearTimeout(timeout);
    throw err;
  }
}

export function normalizeUrl(url) {
  if (url.startsWith('//')) return 'https:' + url;
  if (url.startsWith('/')) return url; // relative - caller should prepend domain
  return url;
}

export function fixCors(url) {
  // Wrap URLs that might have CORS issues
  if (url.startsWith('http')) {
    return `/api/proxy?url=${encodeURIComponent(url)}`;
  }
  return url;
}
