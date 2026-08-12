import express from 'express';
import cors from 'cors';
import fetch from 'node-fetch';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { rezkaRouter } from './sources/rezka.js';
import { kinogoRouter } from './sources/kinogo.js';
import { kodikRouter } from './sources/kodik.js';
import { kinobarRouter } from './sources/kinobar.js';
import { parseCatalogPage, parseDetailPage, fetchRezkaCatalog } from './parser.js';
import { DRAMAS_CATALOG, searchCatalog, getByCountry } from './dramas-catalog.js';
import { aggregateAllDramas, aggregateSource, getAvailableSources } from './aggregator.js';
import { getTmdbData, getTmdbById, discoverTmdb, getTmdbCountries, getTmdbGenres } from './tmdb.js';
import { fuzzySearch, ensureIndex } from './fuzzy-index.js';
import { resolvePlayer } from './player-resolve.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// --- Static client (resolve relative to this file's location) ---
const CLIENT_DIR = join(__dirname, '..', 'client');
// no-cache: чтобы ТВ всегда тянуло свежий app.js/css (без битых кэшей)
app.use(express.static(CLIENT_DIR, {
  setHeaders: (res) => {
    res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  }
}));

// --- Source routers ---
app.use('/api/rezka', rezkaRouter);
app.use('/api/kinogo', kinogoRouter);
app.use('/api/kodik', kodikRouter);
app.use('/api/kinobar', kinobarRouter);

// --- Unified catalog: Chinese dramas ---
app.get('/api/catalog', async (req, res) => {
  const { page = 1, genre } = req.query;
  try {
    const items = await fetchRezkaCatalog(page, genre);
    res.json({ items, page: Number(page), source: 'rezka' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Unified details ---
app.get('/api/details', async (req, res) => {
  const { url } = req.query;
  if (!url) return res.status(400).json({ error: 'URL required' });

  try {
    const details = await parseDetailPage(url);
    res.json(details);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Unified search (локальный каталог + внешние источники) ---
app.get('/api/search', async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: 'Query required' });

  try {
    // 1. Ищем в локальном каталоге (быстрое, без сети)
    const localResults = searchCatalog(q);

    // 2. Параллельно ищем во внешних источниках
    const [rezkaResults, kinogoResults, kinobarResults] = await Promise.allSettled([
      fetch(`http://localhost:${PORT}/api/rezka/search?q=${encodeURIComponent(q)}`).then(r => r.json()),
      fetch(`http://localhost:${PORT}/api/kinogo/search?q=${encodeURIComponent(q)}`).then(r => r.json()),
      fetch(`http://localhost:${PORT}/api/kinobar/search?q=${encodeURIComponent(q)}`).then(r => r.json())
    ]);

    res.json({
      local: localResults,
      rezka: rezkaResults.status === 'fulfilled' ? rezkaResults.value : [],
      kinogo: kinogoResults.status === 'fulfilled' ? kinogoResults.value : [],
      kinobar: kinobarResults.status === 'fulfilled' ? kinobarResults.value : [],
      query: q
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Каталог дорам из TMDB (реальные названия, постеры, баннеры, тысячи дорам) ---
app.get('/api/dramas', async (req, res) => {
  const { country, genre, query, page = 1, pageSize = 40, sort = 'popularity.desc' } = req.query;

  try {
    const result = await discoverTmdb({
      countries: country ? [country] : [],
      genre: genre === 'all' ? null : genre,
      page: Number(page),
      pageSize: Math.min(Math.max(Number(pageSize) || 20, 1), 80),
      sortBy: sort,
      query: query || null
    });

    // Поиск с опечатками: fuzzy-совпадения по индексу популярных дорам
    if (query) {
      const fuzzy = fuzzySearch(query, 8);
      if (fuzzy.length > 0) {
        const seen = new Set(result.items.map(i => i.id));
        const extras = fuzzy.filter(f => !seen.has(f.id));
        result.items = [...result.items, ...extras];
        result.fuzzyHits = extras.length;
      }
    }

    // Если TMDB недоступен — отдаём локальный каталог как фолбэк
    if (result.error || result.items.length === 0) {
      const localItems = query ? searchCatalog(query) : (country ? getByCountry(country) : DRAMAS_CATALOG);
      res.json({
        items: localItems.slice(0, 60),
        total: localItems.length,
        total_pages: 1,
        page: 1,
        source: 'local'
      });
      return;
    }

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Популярные дорамы со всех азиатских стран (главная) ---
app.get('/api/dramas/popular', async (req, res) => {
  const { page = 1, pageSize = 20 } = req.query;
  try {
    const result = await discoverTmdb({ page: Number(page), pageSize: Math.min(Math.max(Number(pageSize) || 20, 1), 80), sortBy: 'popularity.desc' });
    res.json(result);
  } catch (err) {
    res.json({ items: DRAMAS_CATALOG.slice(0, 20), total: 20, total_pages: 1, page: 1, source: 'local' });
  }
});

// --- TMDB прокси: получить постер и данные по названию ---
app.get('/api/tmdb/search', async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: 'Query required' });
  const data = await getTmdbData(q);
  res.json(data);
});

// --- TMDB прокси: получить данные по ID ---
app.get('/api/tmdb/:id', async (req, res) => {
  const { id } = req.params;
  const data = await getTmdbById(id);
  res.json(data);
});

// --- Получить дораму с постером из TMDB ---
app.get('/api/drama/:id', async (req, res) => {
  const { id } = req.params;
  // Ищем в локальном каталоге
  const local = DRAMAS_CATALOG.find(d => d.id === id);
  if (!local) return res.status(404).json({ error: 'Not found' });

  // Получаем постер из TMDB
  const tmdbData = await getTmdbData(local.title);
  res.json({ ...local, ...tmdbData, id: local.id });
});

// --- Жанры и страны из справочников TMDB ---
app.get('/api/dramas/filters', (req, res) => {
  res.json({ genres: getTmdbGenres(), countries: getTmdbCountries() });
});

// --- АГРЕГАТОР: собрать ВСЕ дорамы со всех сайтов ---
app.get('/api/aggregate', async (req, res) => {
  try {
    const { items, errors, total } = await aggregateAllDramas();
    res.json({ items, errors, total, timestamp: new Date().toISOString() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- АГРЕГАТОР: один источник ---
app.get('/api/aggregate/:source', async (req, res) => {
  const { source } = req.params;
  try {
    const items = await aggregateSource(source);
    res.json({ items, total: items.length, source });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Список всех источников ---
app.get('/api/sources', (req, res) => {
  res.json({ sources: getAvailableSources() });
});

// --- Кешированный каталог (агрегатор + локальный) ---
let cachedCatalog = null;
let cacheTime = 0;
const CACHE_TTL = 1000 * 60 * 30; // 30 минут

app.get('/api/full-catalog', async (req, res) => {
  const now = Date.now();
  if (cachedCatalog && (now - cacheTime) < CACHE_TTL) {
    return res.json({ ...cachedCatalog, cached: true });
  }

  try {
    const { items: aggregatedItems } = await aggregateAllDramas();
    const combined = [...DRAMAS_CATALOG, ...aggregatedItems];

    // Убираем дубликаты
    const seen = new Set();
    const unique = combined.filter(item => {
      const key = item.title.toLowerCase().trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    cachedCatalog = { items: unique, total: unique.length, timestamp: new Date().toISOString() };
    cacheTime = now;
    res.json(cachedCatalog);
  } catch (err) {
    // Если агрегатор упал — отдаём локальный каталог
    res.json({ items: DRAMAS_CATALOG, total: DRAMAS_CATALOG.length, source: 'local' });
  }
});

// --- CORS Proxy for video streams ---
app.get('/api/proxy', async (req, res) => {
  const { url } = req.query;
  if (!url) return res.status(400).json({ error: 'URL required' });

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': req.headers.referer || 'https://rezka.ag/',
        'Origin': 'https://rezka.ag'
      },
      redirect: 'follow'
    });

    // Copy relevant headers
    const contentType = response.headers.get('content-type');
    if (contentType) res.set('Content-Type', contentType);
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Cache-Control', 'public, max-age=3600');

    response.body.pipe(res);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Извлечение прямого потока (сервер сам открывает страницу в headless Chromium) ---
app.get('/api/player/stream', async (req, res) => {
  const { url } = req.query;
  if (!url) return res.status(400).json({ error: 'url required' });
  try {
    const { extractStream } = await import('./stream-extract.js');
    const result = await extractStream(url, { referer: new URL(url).origin, timeoutMs: 40000 });
    if (!result.streamUrl) return res.status(404).json({ error: result.error || 'no_stream_found' });
    res.json({ streamUrl: result.streamUrl, type: result.type, title: result.title });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Прокси прямого видеопотока (ТВ тянет только отсюда, CDN не трогает) ---
app.get('/api/stream-proxy', async (req, res) => {
  const { url } = req.query;
  if (!url) return res.status(400).json({ error: 'url required' });
  try {
    const upstream = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36',
        'Referer': req.headers.referer || new URL(url).origin + '/',
        'Origin': new URL(url).origin,
        'Range': req.headers.range || 'bytes=0-'
      },
      redirect: 'follow'
    });
    const ct = upstream.headers.get('content-type');
    if (ct) res.set('Content-Type', ct);
    res.set('Access-Control-Allow-Origin', '*');
    res.set('Cache-Control', 'public, max-age=3600');
    const cr = upstream.headers.get('content-range');
    if (cr) res.set('Content-Range', cr);
    res.status(upstream.status);
    upstream.body.pipe(res);
  } catch (err) {
    res.status(502).json({ error: err.message });
  }
});

// --- Резолв дорамы → точная страница на источнике (для плеера в iframe) ---
app.get('/api/player/resolve', async (req, res) => {
  const { title, originalTitle, year } = req.query;
  if (!title && !originalTitle) return res.status(400).json({ error: 'title or originalTitle required' });

  try {
    const result = await resolvePlayer({ title, originalTitle, year });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Поиск дорамы по ВСЕМ источникам сразу (для редких дорам) ---
app.get('/api/player/search', async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: 'Query required' });

  try {
    const { searchAllSources } = await import('./player-resolve.js');
    const results = await searchAllSources(q);
    res.json({ query: q, results });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// --- Health check ---
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// --- SPA fallback ---
app.get('*', (req, res) => {
  res.sendFile(join(CLIENT_DIR, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  // В фоне собираем индекс для нечёткого поиска
  ensureIndex();
  console.log(`\n  ╔══════════════════════════════════════╗`);
  console.log(`  ║    Drama TV for VIDAA is running!    ║`);
  console.log(`  ╠══════════════════════════════════════╣`);
  console.log(`  ║  Local:   http://localhost:${PORT}      ║`);
  console.log(`  ║  Network: http://<YOUR-IP>:${PORT}     ║`);
  console.log(`  ╚══════════════════════════════════════╝`);
  console.log(`\n  Open this URL in your VIDAA TV browser.`);
  console.log(`  Replace <YOUR-IP> with your PC's IP address.\n`);
});
