import { load } from 'cheerio';
import { fetchPage } from './http-client.js';

/**
 * Main parser module for Chinese/Asian drama sites.
 * Primary source: Rezka.ag (best Chinese drama coverage with Russian dubbing)
 * Secondary source: Kinogo.fm
 *
 * Rezka is accessible from Ukraine and has the largest catalog
 * of Chinese dramas (cdramas) with Russian voiceovers.
 */

const REZKA_BASE = 'https://rezka.ag';

/**
 * Fetch catalog of Chinese dramas from Rezka
 * Rezka's Chinese drama section uses filters for Asian content
 */
export async function fetchRezkaCatalog(page = 1, genre = null) {
  // Try multiple URLs that contain Chinese/Asian dramas
  const urls = [
    `${REZKA_BASE}/films/`,
    `${REZKA_BASE}/series/`,
    `${REZKA_BASE}/animation/`,
    genre ? `${REZKA_BASE}/films/${genre}/` : null,
    page > 1 ? `${REZKA_BASE}/films/page/${page}/` : null
  ].filter(Boolean);

  // Try each URL and return the first one with results
  for (const url of urls) {
    try {
      const html = await fetchPage(url, { 'Referer': REZKA_BASE + '/' });
      const items = parseCatalogPage(html);
      if (items.length > 0) {
        return items.map(item => ({
          ...item,
          catalogUrl: url,
          page
        }));
      }
    } catch (err) {
      continue;
    }
  }

  return [];
}

/**
 * Parse a Rezka catalog/listing page
 */
export function parseCatalogPage(html) {
  const $ = load(html);
  const items = [];

  $('.b-content__inline_items .b-content__inline_item').each((i, el) => {
    const $el = $(el);
    const $link = $el.find('a').first();
    const href = $link.attr('href');
    const title = $el.find('.b-content__inline_item-link a').text().trim();
    const metaText = $el.find('.b-content__inline_item-link div').text().trim();
    const img = $el.find('img').attr('src') || $el.find('img').attr('data-src');

    // Extract rating if available
    const rating = $el.find('.b-category-best-rate, .num').text().trim();

    if (href && title) {
      items.push({
        title,
        detailUrl: href,
        poster: normalizeSrc(img),
        year: metaText,
        rating,
        source: 'rezka'
      });
    }
  });

  // Fallback selectors
  if (items.length === 0) {
    $('.b-content__featured_item, .b-featured_thumb').each((i, el) => {
      const $el = $(el);
      const href = $el.find('a').attr('href') || $el.closest('a').attr('href');
      const title = $el.find('.title, img').attr('alt') || $el.find('.title').text().trim();
      const img = $el.find('img').attr('src');

      if (href && title) {
        items.push({
          title,
          detailUrl: href,
          poster: normalizeSrc(img),
          source: 'rezka'
        });
      }
    });
  }

  return items;
}

/**
 * Parse a drama detail page
 */
export async function parseDetailPage(url) {
  const isRezka = url.includes('rezka.ag');
  const isKinogo = url.includes('kinogo');

  if (isRezka) {
    return parseRezkaDetails(url);
  } else if (isKinogo) {
    return parseKinogoDetails(url);
  }

  return parseRezkaDetails(url);
}

async function parseRezkaDetails(url) {
  const html = await fetchPage(url, { 'Referer': REZKA_BASE + '/' });
  const $ = load(html);

  const title = $('h1').first().text().trim();
  const originalTitle = $('.b-post__origtitle, .b-post__original_title').text().trim();
  const description = $('.b-post__description_text').text().trim() || $('.b-post__description').text().trim();
  const poster = $('.b-sidecover img, .b-post__image img').attr('src') || $('.b-sidecover img').attr('data-src');

  // Metadata
  const year = extractMeta($, 'Год', 'Год выпуска');
  const country = extractMeta($, 'Страна');
  const rating = $('.b-post__infotable_rates .b-post__info_rates, .b-post__ratings img').first().attr('title') || '';
  const duration = extractMeta($, 'Время', 'Длительность');

  // Genres
  const genres = [];
  $('.b-post__info a[href*="/genres/"]').each((i, el) => {
    genres.push($(el).text().trim());
  });

  // Translations (Russian voices)
  const translations = [];
  $('#simple-episodes-list + .b-translator__item, .b-translators__block .b-translator__item').each((i, el) => {
    const voiceId = $(el).attr('data-translator_id') || $(el).attr('data-id');
    const voiceName = $(el).text().trim();
    if (voiceId && voiceName) {
      translations.push({ id: voiceId, name: voiceName });
    }
  });

  // Alternative selector for translators
  if (translations.length === 0) {
    $('#simple-episodes-list + *, .translator-item, [data-translator_id]').each((i, el) => {
      const voiceId = $(el).attr('data-translator_id');
      const voiceName = $(el).text().trim();
      if (voiceId && voiceName) {
        translations.push({ id: voiceId, name: voiceName });
      }
    });
  }

  // Player embed / iframe
  const playerIframe = $('.b-player iframe, #player iframe, iframe[src*="player"]').attr('src');

  // Seasons
  const seasons = parseRezkaSeasons(html, $);

  return {
    title,
    originalTitle,
    description,
    poster: normalizeSrc(poster),
    year,
    country,
    rating,
    duration,
    genres,
    translations,
    seasons,
    playerIframe,
    url,
    source: 'rezka',
    isSeries: seasons.length > 0
  };
}

async function parseKinogoDetails(url) {
  const html = await fetchPage(url, { 'Referer': 'https://kinogo.fm/' });
  const $ = load(html);

  const title = $('h1, .short_title').first().text().trim();
  const description = $('.full_desc, .short_desc').text().trim();
  const poster = $('.th-img img, .full_img img').attr('src');
  const year = $('.th-year').text().trim();
  const country = $('.th-country').text().trim();

  const playerUrl = extractPlayerIframe(html);

  return {
    title,
    description,
    poster: normalizeSrc(poster),
    year,
    country,
    url,
    playerUrl,
    source: 'kinogo',
    isSeries: false
  };
}

function parseRezkaSeasons(html, $) {
  const seasons = [];

  // Method 1: Simple episode list
  $('#simple-episodes-list li').each((i, el) => {
    const $el = $(el);
    const seasonId = $el.attr('data-season_id') || $el.attr('data-tab_id') || `${i + 1}`;
    const episodes = [];

    $el.find('.b-simple_episode__item').each((j, ep) => {
      const $ep = $(ep);
      const epId = $ep.attr('data-episode_id') || $ep.attr('data-id') || `${j + 1}`;
      const epTitle = $ep.text().trim();

      episodes.push({
        number: epId,
        title: epTitle || `Серия ${j + 1}`,
        translatorId: $ep.attr('data-translator_id')
      });
    });

    if (episodes.length > 0) {
      seasons.push({ season: Number(seasonId) || (i + 1), episodes });
    }
  });

  // Method 2: Episodes in player config (season tabs)
  if (seasons.length === 0) {
    $('.b-simple_episodes__list').each((i, list) => {
      const $list = $(list);
      const seasonId = $list.attr('data-tab_id') || $list.attr('data-season_id') || `${i + 1}`;
      const episodes = [];

      $list.find('li').each((j, li) => {
        const $li = $(li);
        const epId = $li.attr('data-episode_id') || $li.attr('data-id') || `${j + 1}`;
        episodes.push({
          number: epId,
          title: $li.text().trim() || `Серия ${j + 1}`,
          translatorId: $li.attr('data-translator_id')
        });
      });

      if (episodes.length > 0) {
        seasons.push({ season: Number(seasonId) || (i + 1), episodes });
      }
    });
  }

  return seasons;
}

function extractPlayerIframe(html) {
  const match = html.match(/<iframe[^>]+src="([^"]+)"/i);
  if (match) {
    let url = match[1];
    if (url.startsWith('//')) url = 'https:' + url;
    return url;
  }
  return null;
}

// --- HELPERS ---

function normalizeSrc(src) {
  if (!src) return null;
  if (src.startsWith('//')) return 'https:' + src;
  return src;
}

function extractMeta($, ...labels) {
  for (const label of labels) {
    // Rezka uses a table format: left cell = label, right cell = value
    const cells = $('.b-post__infotable td, .b-post__info td');
    for (let i = 0; i < cells.length; i++) {
      const text = $(cells[i]).text().trim();
      if (text.includes(label) || text === label) {
        const next = $(cells[i + 1]).text().trim();
        if (next) return next;
      }
    }

    // Alternative: span/div pairs
    const row = $(`.b-post__infotable_left:contains("${label}")`).next();
    if (row.length) return row.text().trim();
  }
  return '';
}
