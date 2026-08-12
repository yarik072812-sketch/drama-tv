/**
 * Резолв дорамы → точная страница на источнике (hdrezka/rezka).
 * Сервер ищет по названию/оригиналу и выбирает лучшее совпадение по схожести.
 * Дальше клиент встраивает страницу в iframe — браузер сам проходит анти-бот
 * и показывает родной плеер сайта (серии + озвучка).
 */

import { load } from 'cheerio';
import { fetchPage } from './http-client.js';
import { transliterate } from './fuzzy-index.js';

// Источники: поиск открыт, детальные страницы встраиваются в iframe.
// Kinogo (kinogo.fm → kinogo.gg): без анти-бота — лучший для iframe.
// Rezka/HDRezka: детальные страницы закрыты Anubis только для ботов, браузер в iframe проходит.
// Kodik недоступен с этой сети — не включаем.
const SOURCES = [
  {
    name: 'Rezka',
    base: 'https://rezka.ag',
    searchUrls: (q) => [
      `https://rezka.ag/search/?do=search&subaction=search&q=${encodeURIComponent(q)}`
    ],
    parse: parseRezkaResults
  },
  {
    name: 'HDRezka',
    base: 'https://hdrezka.sh',
    searchUrls: (q) => [
      `https://hdrezka.sh/search/?do=search&subaction=search&q=${encodeURIComponent(q)}`
    ],
    parse: parseRezkaResults
  },
  {
    name: 'Kinogo',
    base: 'https://kinogo.fm',
    searchUrls: (q) => [
      `https://kinogo.fm/search/${encodeURIComponent(q)}`,
      `https://kinogo.fm/index.php?do=search&subaction=search&story=${encodeURIComponent(q)}`
    ],
    parse: parseKinogoResults
  },
  {
    name: 'UaKino',
    base: 'https://uakino.me',
    searchUrls: (q) => [
      `https://uakino.me/index.php?do=search&subaction=search&story=${encodeURIComponent(q)}`,
      `https://uakino.me/search/?q=${encodeURIComponent(q)}`
    ],
    parse: parseUakinoResults
  },
  {
    name: 'Filmix',
    base: 'https://filmix.biz',
    searchUrls: (q) => [
      `https://filmix.biz/index.php?do=search&subaction=search&story=${encodeURIComponent(q)}`,
      `https://filmix.biz/search/${encodeURIComponent(q)}`
    ],
    parse: parseFilmixResults
  },
  {
    name: 'SeasonVar',
    base: 'https://seasonvar.ru',
    searchUrls: (q) => [
      `https://seasonvar.ru/index.php?do=search&subaction=search&story=${encodeURIComponent(q)}`
    ],
    parse: parseSeasonvarResults
  },
];

// Rezka/HDRezka: элементы каталога
function parseRezkaResults(html, name) {
  const $ = load(html);
  const items = [];
  $('.b-content__inline_item').each((i, el) => {
    const $el = $(el);
    const href = $el.find('a').first().attr('href');
    const title = $el.find('.b-content__inline_item-link a').first().text().trim();
    if (href && title) items.push({ name, title, url: href });
  });
  return items;
}

// UaKino: часто за Cloudflare (в браузере ТВ откроется), но парсим если отдал контент
function parseUakinoResults(html, name) {
  const $ = load(html);
  const items = [];
  // Картинки-ссылки на контент
  $('a[href*="/movie/"], a[href*="/serial/"], a[href*="/anime/"]').each((i, el) => {
    const $el = $(el);
    const href = $el.attr('href');
    const title = $el.find('img').attr('alt') || $el.attr('title') || $el.find('.title').text().trim() || $el.text().trim();
    if (href && title && href.startsWith('http')) {
      items.push({ name, title: title.trim(), url: href });
    }
  });
  // Фолбэк: любая ссылка на страницу контента
  if (items.length === 0) {
    $('a[href]').each((i, el) => {
      const href = $(el).attr('href');
      if (href && /https:\/\/uakino\.me\/(movie|serial|anime)\/\d+/.test(href)) {
        const title = $(el).text().trim() || $(el).attr('title') || $(el).find('img').attr('alt') || '';
        if (title) items.push({ name, title: title.trim(), url: href });
      }
    });
  }
  return items;
}

// Filmix: ссылки вида https://filmix.gg/(film|seria|anime)/.../NNNNN-slug.html
function parseFilmixResults(html, name) {
  const $ = load(html);
  const items = [];
  $('a[href*="filmix.gg/"]').each((i, el) => {
    const $el = $(el);
    const href = $el.attr('href');
    const title = $el.find('img').attr('alt') || $el.attr('title') || $el.find('.title').text().trim() || $el.text().trim();
    // Только конкретные страницы дорам/фильмов с цифровым ID
    if (href && /filmix\.(gg|biz)\/(film|seria|anime|cartoon)\/\d+/i.test(href) && title) {
      items.push({ name, title: title.trim(), url: href });
    }
  });
  if (items.length === 0) {
    $('a[href]').each((i, el) => {
      const href = $(el).attr('href');
      if (href && /filmix\.(gg|biz)\/(film|seria|anime)\/\d+/.test(href)) {
        const title = $(el).text().trim() || $(el).attr('title') || $(el).find('img').attr('alt') || '';
        if (title) items.push({ name, title: title.trim(), url: href });
      }
    });
  }
  return items;
}

// SeasonVar: ссылки вида /serial-NNNN-Slug.html
function parseSeasonvarResults(html, name) {
  const $ = load(html);
  const items = [];
  $('a[href*="/serial-"]').each((i, el) => {
    const $el = $(el);
    const href = $el.attr('href');
    const title = $el.find('img').attr('alt') || $el.attr('title') || $el.find('.title').text().trim() || $el.text().trim();
    if (href && /serial-\d+/i.test(href) && title) {
      items.push({ name, title: title.trim(), url: href.startsWith('http') ? href : 'https://seasonvar.ru' + href });
    }
  });
  return items;
}

// Kinogo: элементы каталога + фолбэк по паттерну ссылки
function parseKinogoResults(html, name) {
  const $ = load(html);
  const items = [];
  $('.th-item a[href], .shortstory a[href], .item-film a[href], .poster a[href]').each((i, el) => {
    const href = $(el).attr('href');
    const title = $(el).find('img').attr('alt') || $(el).find('.th-title').text().trim() || $(el).text().trim();
    if (href && title && href.includes('kinogo')) {
      items.push({ name, title, url: href.startsWith('http') ? href : `https://kinogo.gg${href}` });
    }
  });
  if (items.length === 0) {
    // Любая ссылка на страницу контента вида /NNN-slug.html
    $('a[href]').each((i, el) => {
      const href = $(el).attr('href');
      if (href && /https?:\/\/(kinogo\.fm|kinogo\.gg)\/\d+[-a-z0-9]*\.html/i.test(href)) {
        const title = $(el).text().trim() || $(el).find('img').attr('alt') || '';
        items.push({ name, title, url: href });
      }
    });
  }
  return items;
}

const cache = new Map();
const TTL = 1000 * 60 * 60 * 6; // 6 часов

// Приоритет источников: Rezka/HDRezka — лучшие для дорам с русской озвучкой
function sourcePriority(name) {
  const order = ['Rezka', 'HDRezka', 'Kinogo', 'UaKino', 'Filmix', 'SeasonVar'];
  const idx = order.indexOf(name);
  return idx === -1 ? 99 : idx; // неизвестные — в конец
}

// Схожесть двух нормализованных названий: 0..1
function similarity(q, t) {
  if (!q || !t) return 0;
  if (q === t) return 1;
  if (t.startsWith(q)) return 0.85;
  if (t.includes(q)) return 0.72;
  const qt = q.split(' '), tt = t.split(' ');
  let m = 0;
  for (const tok of qt) if (tt.some(x => x.startsWith(tok) || tok.startsWith(x))) m++;
  if (qt.length > 0) return 0.35 + (m / qt.length) * 0.35;
  return 0.2;
}

async function searchSource(src, query) {
  const key = `${src.base}:${query}`;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.time < TTL) return hit.items;

  // Перебираем все URL поиска для источника, собираем элементы с первого удачного
  let items = [];
  for (const url of src.searchUrls(query)) {
    try {
      const html = await fetchPage(url, { Referer: src.base + '/' });
      items = src.parse(html, src.name);
    } catch {
      continue;
    }
    if (items.length > 0) break;
  }

  cache.set(key, { items, time: Date.now() });
  return items;
}

export async function resolvePlayer({ title, originalTitle, year }) {
  const rawQueries = [originalTitle, title].filter(Boolean).map(s => String(s).trim());
  const seen = new Set();
  const queries = [];
  for (const q of rawQueries) {
    const n = q.toLowerCase();
    if (!seen.has(n)) { seen.add(n); queries.push(q); }
  }

  const results = [];
  for (const q of queries) {
    const nq = transliterate(q);
    for (const src of SOURCES) {
      const items = await searchSource(src, q);
      for (const it of items) {
        const sim = similarity(nq, transliterate(it.title));
        const yearBonus = (year && it.title.includes(String(year))) ? 0.08 : 0;
        results.push({ ...it, name: src.name, query: q, score: sim + yearBonus });
      }
    }
  }

  // Де-дуп по URL, оставляем лучший скор
  const bestByUrl = new Map();
  for (const r of results) {
    if (!bestByUrl.has(r.url) || r.score > bestByUrl.get(r.url).score) bestByUrl.set(r.url, r);
  }
  const sorted = Array.from(bestByUrl.values()).sort((a, b) => {
    // Сначала по скору (убыв)
    if (b.score !== a.score) return b.score - a.score;
    // При равном скоре — по приоритету источника (лучшие для дорам выше)
    return sourcePriority(b.name) - sourcePriority(a.name);
  }).slice(0, 8);

  // Помечаем тип: русская озвучка / субтитры (по источнику)
  const tagged = sorted.map(r => ({ ...r, audio: audioLabel(r.name) }));

  // BEST — только из РАБОЧИХ источников (Filmix / SeasonVar / Kinogo).
  // Rezka/HDRezka сейчас за Anubis — они НЕ открываются у пользователя,
  // поэтому исключаем их из авто-выбора (оставляем только в списке sources).
  const PREFERRED = ['Filmix', 'SeasonVar', 'Kinogo'];
  const BLOCKED = ['Rezka', 'HDRezka'];
  const bestPreferred = tagged.find(r =>
    PREFERRED.includes(r.name) && !BLOCKED.includes(r.name) && r.score > 0.3
  ) || null;

  // Если среди приоритетных нет — берём первый, кроме заблокированных
  const bestAny = tagged.find(r => !BLOCKED.includes(r.name)) || null;

  return {
    best: bestPreferred || bestAny || null,
    sources: tagged.map(r => ({
      name: r.name,
      title: r.title,
      url: r.url,
      score: Math.round(r.score * 100),
      query: r.query,
      audio: r.audio
    }))
  };
}

// Тип звука по источнику — для бейджей «Рус. озвучка» / «Субтитры»
function audioLabel(sourceName) {
  const voice = ['Rezka', 'HDRezka', 'Kinogo', 'UaKino', 'Filmix', 'SeasonVar'];
  if (voice.includes(sourceName)) return 'voice'; // русская озвучка
  return 'sub'; // субтитры по умолчанию (для неизвестных)
}

// Поиск по ВСЕМ источникам сразу — для редких дорам, которых нет в TMDB
export async function searchAllSources(query) {
  const q = String(query || '').trim();
  if (!q) return [];

  const results = [];
  await Promise.allSettled(SOURCES.map(async (src) => {
    try {
      const items = await searchSource(src, q);
      for (const it of items) {
        results.push({ name: src.name, title: it.title, url: it.url, audio: audioLabel(src.name) });
      }
    } catch {
      // источник недоступен (Cloudflare и т.п.) — пропускаем
    }
  }));

  // Дедуп по URL
  const seen = new Set();
  const unique = [];
  for (const r of results) {
    if (seen.has(r.url)) continue;
    seen.add(r.url);
    unique.push(r);
  }

  // Сортируем: рабочие источники (Filmix/SeasonVar/Kinogo) — первыми,
  // заблокированные (Rezka/HDRezka за Anubis) — в конец.
  const PRIORITY = ['Filmix', 'SeasonVar', 'Kinogo', 'UaKino'];
  const BLOCKED = ['Rezka', 'HDRezka'];
  unique.sort((a, b) => {
    const pa = BLOCKED.includes(a.name) ? 99 : (PRIORITY.indexOf(a.name) === -1 ? 50 : PRIORITY.indexOf(a.name));
    const pb = BLOCKED.includes(b.name) ? 99 : (PRIORITY.indexOf(b.name) === -1 ? 50 : PRIORITY.indexOf(b.name));
    return pa - pb;
  });

  return unique;
}
