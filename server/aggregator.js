/**
 * Полный агрегатор дорам со всех русских сайтов.
 * Парсит Rezka, Kinogo, Kodik и другие, собирая ВСЕ дорамы.
 */

import { load } from 'cheerio';
import { fetchPage } from './http-client.js';

const TIMEOUT = 8000;

// Все источники с дорамами
const SOURCES = {
  rezka: {
    name: 'Rezka',
    // Rezka: фильмы и сериалы, фильтр по странам Азии
    urls: [
      'https://rezka.ag/films/asia/',
      'https://rezka.ag/series/asia/',
      'https://rezka.ag/films/drama/',
      'https://rezka.ag/series/drama/',
      'https://rezka.ag/films/fantasy/',
      'https://rezka.ag/series/fantasy/',
      'https://rezka.ag/films/romance/',
      'https://rezka.ag/series/romance/',
      'https://rezka.ag/films/comedy/',
      'https://rezka.ag/series/comedy/',
      'https://rezka.ag/films/action/',
      'https://rezka.ag/series/action/',
      'https://rezka.ag/films/martial-arts/',
      'https://rezka.ag/animation/fantasy/',
    ],
    parser: parseRezkaCatalog
  },
  kinogo: {
    name: 'Kinogo',
    urls: [
      'https://kinogo.fm/drama/',
      'https://kinogo.fm/fantasy/',
      'https://kinogo.fm/comedy/',
      'https://kinogo.fm/romance/',
      'https://kinogo.fm/martial-arts/',
      'https://kinogo.fm/series/',
      'https://kinogo.fm/films/',
    ],
    parser: parseKinogoCatalog
  },
  hdrezka: {
    name: 'HDRezka',
    urls: [
      'https://hdrezka.sh/films/',
      'https://hdrezka.sh/series/',
      'https://hdrezka.sh/films/drama/',
      'https://hdrezka.sh/series/drama/',
      'https://hdrezka.sh/films/fantasy/',
      'https://hdrezka.sh/series/fantasy/',
    ],
    parser: parseHDRezkaCatalog
  },
  kodik: {
    name: 'Kodik',
    urls: [
      'https://kodik.info/films/',
      'https://kodik.info/series/',
      'https://kodik.info/films/drama/',
      'https://kodik.info/series/drama/',
      'https://kodik.info/films/fantasy/',
      'https://kodik.info/series/fantasy/',
    ],
    parser: parseKodikCatalog
  },
  rezkaCh: {
    name: 'Rezka (Китай)',
    urls: [
      'https://rezka.ag/films/china/',
      'https://rezka.ag/series/china/',
      'https://rezka.ag/films/chinese/',
      'https://rezka.ag/series/chinese/',
    ],
    parser: parseRezkaCatalog
  },
  rezkaKr: {
    name: 'Rezka (Корея)',
    urls: [
      'https://rezka.ag/films/korea/',
      'https://rezka.ag/series/korea/',
      'https://rezka.ag/films/korean/',
      'https://rezka.ag/series/korean/',
    ],
    parser: parseRezkaCatalog
  },
  rezkaJp: {
    name: 'Rezka (Япония)',
    urls: [
      'https://rezka.ag/films/japan/',
      'https://rezka.ag/series/japan/',
      'https://rezka.ag/films/japanese/',
      'https://rezka.ag/series/japanese/',
    ],
    parser: parseRezkaCatalog
  }
};

// --- PARSERS ---

function parseRezkaCatalog(html) {
  const $ = load(html);
  const items = [];

  $('.b-content__inline_items .b-content__inline_item').each((i, el) => {
    const $el = $(el);
    const $link = $el.find('a').first();
    const href = $link.attr('href');
    const title = $el.find('.b-content__inline_item-link a').text().trim();
    const img = $el.find('img').attr('src') || $el.find('img').attr('data-src');
    const meta = $el.find('.b-content__inline_item-link div').text().trim();

    if (href && title) {
      items.push({
        title,
        url: href,
        detailUrl: href,
        poster: normalizeUrl(img),
        year: meta,
        source: 'rezka'
      });
    }
  });

  // Fallback: другие селекторы
  if (items.length === 0) {
    $('.b-content__featured_item, .b-featured_thumb, .b-content__catalog-item').each((i, el) => {
      const $el = $(el);
      const href = $el.find('a').attr('href') || $el.closest('a').attr('href');
      const title = $el.find('.title, img').attr('alt') || $el.find('.title').text().trim();
      const img = $el.find('img').attr('src') || $el.find('img').attr('data-src');

      if (href && title) {
        items.push({
          title,
          url: href,
          detailUrl: href,
          poster: normalizeUrl(img),
          source: 'rezka'
        });
      }
    });
  }

  return items;
}

function parseKinogoCatalog(html) {
  const $ = load(html);
  const items = [];

  $('.story_item, .short_item, .th-item, .item-film').each((i, el) => {
    const $el = $(el);
    const href = $el.find('a').attr('href');
    const title = $el.find('h2, .th-title, .short_title, a').first().text().trim();
    const img = $el.find('img').attr('src') || $el.find('img').attr('data-src');

    if (href && title) {
      items.push({
        title,
        url: href.startsWith('http') ? href : 'https://kinogo.fm' + href,
        detailUrl: href.startsWith('http') ? href : 'https://kinogo.fm' + href,
        poster: normalizeUrl(img),
        source: 'kinogo'
      });
    }
  });

  return items;
}

function parseHDRezkaCatalog(html) {
  const $ = load(html);
  const items = [];

  // HDRezka похожа на Rezka
  $('.b-content__inline_items .b-content__inline_item').each((i, el) => {
    const $el = $(el);
    const $link = $el.find('a').first();
    const href = $link.attr('href');
    const title = $el.find('.b-content__inline_item-link a').text().trim();
    const img = $el.find('img').attr('src') || $el.find('img').attr('data-src');

    if (href && title) {
      items.push({
        title,
        url: href.startsWith('http') ? href : 'https://hdrezka.sh' + href,
        detailUrl: href.startsWith('http') ? href : 'https://hdrezka.sh' + href,
        poster: normalizeUrl(img),
        source: 'hdrezka'
      });
    }
  });

  // Альтернативные селекторы
  if (items.length === 0) {
    $('.b-content__featured_item, .b-featured_thumb, .b-content__catalog-item').each((i, el) => {
      const $el = $(el);
      const href = $el.find('a').attr('href') || $el.closest('a').attr('href');
      const title = $el.find('.title, img').attr('alt') || $el.find('.title').text().trim();
      const img = $el.find('img').attr('src');

      if (href && title) {
        items.push({
          title,
          url: href.startsWith('http') ? href : 'https://hdrezka.sh' + href,
          detailUrl: href.startsWith('http') ? href : 'https://hdrezka.sh' + href,
          poster: normalizeUrl(img),
          source: 'hdrezka'
        });
      }
    });
  }

  return items;
}

function parseKodikCatalog(html) {
  const $ = load(html);
  const items = [];

  // Kodik использует другие селекторы
  $('.main-table tbody tr, .table-item, .item').each((i, el) => {
    const $el = $(el);
    const $link = $el.find('a').first();
    const href = $link.attr('href');
    const title = $link.text().trim() || $el.find('.title').text().trim();

    if (href && title) {
      items.push({
        title,
        url: href.startsWith('http') ? href : 'https://kodik.info' + href,
        detailUrl: href.startsWith('http') ? href : 'https://kodik.info' + href,
        poster: null,
        source: 'kodik'
      });
    }
  });

  return items;
}

// --- HELPERS ---

function normalizeUrl(url) {
  if (!url) return null;
  if (url.startsWith('//')) return 'https:' + url;
  return url;
}

function removeDuplicates(items) {
  const seen = new Set();
  return items.filter(item => {
    const key = item.title.toLowerCase().trim();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

// --- MAIN: собрать ВСЕ дорамы со всех сайтов ---
export async function aggregateAllDramas() {
  const allItems = [];
  const errors = [];

  console.log('[Aggregator] Начинаю парсинг всех источников...');

  for (const [sourceKey, source] of Object.entries(SOURCES)) {
    let sourceCount = 0;
    for (const url of source.urls) {
      try {
        const html = await fetchPage(url, { 'Referer': url });
        const items = source.parser(html);
        if (items.length > 0) {
          allItems.push(...items);
          sourceCount += items.length;
        }
      } catch (err) {
        errors.push({ source: source.name, url, error: err.message });
      }
    }
    console.log(`[Aggregator] ${source.name}: собрано ${sourceCount} дорам`);
  }

  const uniqueItems = removeDuplicates(allItems);
  console.log(`[Aggregator] Всего собрано: ${allItems.length}, уникальных: ${uniqueItems.length}`);

  return { items: uniqueItems, errors, total: uniqueItems.length };
}

// Собрать дорамы одного источника
export async function aggregateSource(sourceKey) {
  const source = SOURCES[sourceKey];
  if (!source) throw new Error(`Источник ${sourceKey} не найден`);

  const items = [];
  for (const url of source.urls) {
    try {
      const html = await fetchPage(url, { 'Referer': url });
      items.push(...source.parser(html));
    } catch (err) {
      // пропускаем ошибки
    }
  }

  return removeDuplicates(items);
}

// Все доступные источники
export function getAvailableSources() {
  return Object.entries(SOURCES).map(([key, source]) => ({
    key,
    name: source.name,
    urls: source.urls
  }));
}
