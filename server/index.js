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
import { DRAMAS_CATALOG, searchCatalog, getByGenre, getByCountry, getAllGenres, getAllCountries } from './dramas-catalog.js';
import { aggregateAllDramas, aggregateSource, getAvailableSources } from './aggregator.js';
import { getTmdbData, getTmdbById } from './tmdb.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// --- Static client (resolve relative to this file's location) ---
const CLIENT_DIR = join(__dirname, '..', 'client');
app.use(express.static(CLIENT_DIR));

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

// --- Локальный каталог дорам (с постерами из TMDB) ---
app.get('/api/dramas', async (req, res) => {
  const { genre, country, query } = req.query;
  let results = [];

  if (query) {
    results = searchCatalog(query);
  } else if (genre) {
    results = getByGenre(genre);
  } else if (country) {
    results = getByCountry(country);
  } else {
    results = [...DRAMAS_CATALOG];
  }

  // Подтягиваем постеры из TMDB (ищем по английскому названию для точности)
  const itemsWithPosters = await Promise.all(
    results.map(async (item) => {
      const tmdbData = await getTmdbData(item.title, item.titleEn);
      return {
        ...item,
        poster: item.poster || tmdbData?.poster || null,
        backdrop: tmdbData?.backdrop || null,
        rating: item.rating || tmdbData?.rating || null,
        description: item.description || tmdbData?.description || 'Описание недоступно',
      };
    })
  );

  res.json({ items: itemsWithPosters, total: itemsWithPosters.length });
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

// --- Жанры и страны из каталога ---
app.get('/api/dramas/filters', (req, res) => {
  res.json({ genres: getAllGenres(), countries: getAllCountries() });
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

// --- Health check ---
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// --- SPA fallback ---
app.get('*', (req, res) => {
  res.sendFile(join(CLIENT_DIR, 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`\n  ╔══════════════════════════════════════╗`);
  console.log(`  ║    Drama TV for VIDAA is running!    ║`);
  console.log(`  ╠══════════════════════════════════════╣`);
  console.log(`  ║  Local:   http://localhost:${PORT}      ║`);
  console.log(`  ║  Network: http://<YOUR-IP>:${PORT}     ║`);
  console.log(`  ╚══════════════════════════════════════╝`);
  console.log(`\n  Open this URL in your VIDAA TV browser.`);
  console.log(`  Replace <YOUR-IP> with your PC's IP address.\n`);
});
