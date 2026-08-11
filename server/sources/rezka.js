import { Router } from 'express';
import { load } from 'cheerio';
import { fetchPage } from '../http-client.js';

const router = Router();

const REZKA_BASE = 'https://rezka.ag';

// Search Rezka
router.get('/search', async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: 'Query required' });

  try {
    const html = await fetchPage(`${REZKA_BASE}/search/?do=search&subaction=search&q=${encodeURIComponent(q)}`, {
      'Referer': REZKA_BASE + '/'
    });
    const results = parseSearchResults(html);
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get popular/new Chinese dramas from Rezka
router.get('/popular', async (req, res) => {
  try {
    const html = await fetchPage(`${REZKA_BASE}/`, {
      'Referer': REZKA_BASE + '/'
    });
    const items = parseSearchResults(html);
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get Chinese dramas section
router.get('/chinese', async (req, res) => {
  try {
    const html = await fetchPage(`${REZKA_BASE}/films/`, {
      'Referer': REZKA_BASE + '/'
    });
    const items = parseCategoryPage(html, 'китайский');
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get drama details and episodes
router.get('/details', async (req, res) => {
  const { url } = req.query;
  if (!url) return res.status(400).json({ error: 'URL required' });

  try {
    const html = await fetchPage(url, {
      'Referer': REZKA_BASE + '/'
    });
    const details = parseDetails(html, url);
    res.json(details);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get player/stream data for an episode
router.get('/stream', async (req, res) => {
  const { url, translator_id, season, episode } = req.query;
  if (!url) return res.status(400).json({ error: 'URL required' });

  try {
    const html = await fetchPage(url, {
      'Referer': REZKA_BASE + '/'
    });

    const streamData = extractStreamData(html, translator_id, season, episode);
    res.json(streamData);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export { router as rezkaRouter };

// --- PARSING FUNCTIONS ---

function parseSearchResults(html) {
  const $ = load(html);
  const results = [];

  $('.b-content__inline_items .b-content__inline_item').each((i, el) => {
    const $el = $(el);
    const $link = $el.find('a').first();
    const href = $attr($link.attr('href'));
    const title = $el.find('.b-content__inline_item-link a').text().trim();
    const img = $el.find('img').attr('src') || $el.find('img').attr('data-src');
    const meta = $el.find('.b-content__inline_item-link div').text().trim();

    if (href && title) {
      results.push({
        title,
        url: href,           // BUG FIX: было normalizeUrl(img), должно быть href
        detailUrl: href,
        poster: img ? normalizeUrl(img) : null,
        year: meta,
        source: 'rezka'
      });
    }
  });

  // Fallback: also try standard search result items
  if (results.length === 0) {
    $('.b-search-page__results .b-search-page__item, .b-content__featured .b-content__featured_item').each((i, el) => {
      const $el = $(el);
      const href = $el.find('a').attr('href');
      const title = $el.find('a').text().trim() || $el.find('.title').text().trim();
      const img = $el.find('img').attr('src');

      if (href && title) {
        results.push({
          title,
          url: normalizeUrl(img || ''),
          detailUrl: href,
          poster: img ? normalizeUrl(img) : null,
          source: 'rezka'
        });
      }
    });
  }

  return results;
}

function parseCategoryPage(html, filterKeyword) {
  const $ = load(html);
  const items = [];

  // Rezka has category pages with items
  $('.b-content__inline_items .b-content__inline_item').each((i, el) => {
    const $el = $(el);
    const href = $el.find('a').attr('href');
    const title = $el.find('.b-content__inline_item-link a').text().trim();
    const img = $el.find('img').attr('src');
    const genres = $el.find('.b-content__inline_item-link div').text().trim();

    if (href && title) {
      const item = {
        title,
        detailUrl: href,
        poster: img ? normalizeUrl(img) : null,
        genres,
        source: 'rezka'
      };
      items.push(item);
    }
  });

  return items;
}

function parseDetails(html, pageUrl) {
  const $ = load(html);

  const title = $('h1').first().text().trim();
  const originalTitle = $('.b-post__origtitle').text().trim();
  const description = $('.b-post__description_text, .b-post__description').text().trim();
  const poster = $('.b-sidecover img').attr('src') || $('.b-sidecover img').attr('data-src');
  const rating = $('.b-post__infotable_rates .b-post__info_rates, .b-post__ratings img').first().attr('title') || '';
  const year = extractField($, ['Год', 'Год выпуска']);
  const country = extractField($, ['Страна']);
  const genres = [];
  $('.b-post__info a[href*="/genres/"], .b-post__info a[href*="/films/"]').each((i, el) => {
    genres.push($(el).text().trim());
  });

  // Extract translations/voiceovers
  const translations = [];
  $('#translators-list li, .b-translators__block .b-translator__item').each((i, el) => {
    const voiceId = $(el).attr('data-translator_id') || $(el).attr('data-id');
    const voiceName = $(el).text().trim();
    if (voiceId && voiceName) {
      translations.push({ id: voiceId, name: voiceName });
    }
  });

  // Try to extract player configuration
  const playerConfig = extractPlayerConfig(html);

  // Check for series/seasons
  const hasSeasons = $('#simple-episodes-list, .b-simple_episodes__list').length > 0 || playerConfig.seasons;

  let seasons = [];
  if (hasSeasons) {
    seasons = extractSeasons(html, $);
  }

  return {
    title,
    originalTitle,
    description,
    poster: poster ? normalizeUrl(poster) : null,
    rating,
    year,
    country,
    genres,
    translations,
    hasSeasons,
    seasons,
    playerConfig,
    url: pageUrl,
    source: 'rezka'
  };
}

function extractSeasons(html, $) {
  const seasons = [];

  // Rezka's simple episode list format
  $('#simple-episodes-list li').each((i, el) => {
    const $el = $(el);
    const seasonNum = $el.attr('data-season_id') || $el.attr('data-tab_id') || `${i + 1}`;
    const episodes = [];

    $el.find('.b-simple_episode__item, a').each((j, epEl) => {
      const $ep = $(epEl);
      const epNum = $ep.attr('data-episode_id') || $ep.attr('data-id') || `${j + 1}`;
      const epTitle = $ep.text().trim();

      episodes.push({
        number: epNum,
        title: epTitle
      });
    });

    if (episodes.length > 0) {
      seasons.push({
        season: seasonNum,
        episodes
      });
    }
  });

  // Alternative: tab-based seasons
  if (seasons.length === 0) {
    $('.b-simple_episodes__list, .b-episodes__list').each((i, listEl) => {
      const $list = $(listEl);
      const seasonId = $list.attr('data-tab_id') || $list.attr('data-season_id') || `${i + 1}`;
      const episodes = [];

      $list.find('li, .b-simple_episode__item').each((j, epEl) => {
        const $ep = $(epEl);
        const epId = $ep.attr('data-episode_id') || $ep.attr('data-id') || `${j + 1}`;
        const epTitle = $ep.text().trim();

        episodes.push({
          number: epId,
          title: epTitle
        });
      });

      if (episodes.length > 0) {
        seasons.push({
          season: seasonId,
          episodes
        });
      }
    });
  }

  return seasons;
}

function extractPlayerConfig(html) {
  const config = {};

  // Rezka stores player data in hidden fields or scripts
  const seasonVar = html.match(/var\s+seasons\s*=\s*(\[.*?\]);/s);
  const episodeVar = html.match(/var\s+episodes\s*=\s*(\[.*?\]);/s);
  const translationsVar = html.match(/var\s+translations\s*=\s*(\[.*?\]);/s);

  if (seasonVar) {
    try { config.seasons = JSON.parse(seasonVar[1]); } catch {}
  }
  if (episodeVar) {
    try { config.episodes = JSON.parse(episodeVar[1]); } catch {}
  }
  if (translationsVar) {
    try { config.translations = JSON.parse(translationsVar[1]); } catch {}
  }

  // Extract hidden token
  const token = html.match(/var\s+csrf_token\s*=\s*"([^"]+)"/);
  if (token) config.token = token[1];

  // Extract poster ID
  const posterId = html.match(/poster_id\s*=\s*"([^"]+)"/) || html.match(/data-id="(\d+)"/);
  if (posterId) config.posterId = posterId[1];

  return config;
}

function extractStreamData(html, translatorId, seasonNum, episodeNum) {
  const config = extractPlayerConfig(html);

  // Rezka uses AJAX to load stream URLs
  // Try to find embedded player config
  const streamMatch = html.match(/https?:\/\/[^"'\s]+\.m3u8[^"'\s]*/);
  const mp4Match = html.match(/https?:\/\/[^"'\s]+\.mp4[^"'\s]*/);

  return {
    streamUrl: streamMatch ? streamMatch[0] : null,
    mp4Url: mp4Match ? mp4Match[0] : null,
    config,
    translatorId,
    season: seasonNum,
    episode: episodeNum,
    // Rezka AJAX endpoint for getting stream URLs
    ajaxUrl: '/ajax/get_cdn_series/',
    needsAjax: true
  };
}

// --- HELPERS ---

function $attr(val) {
  return val || '';
}

function normalizeUrl(url) {
  if (!url) return null;
  if (url.startsWith('//')) return 'https:' + url;
  return url;
}

function extractField($, labels) {
  for (const label of labels) {
    const el = $(`td:contains("${label}")`).next().first();
    if (el.length) return el.text().trim();

    const row = $(`.b-post__infotable_left:contains("${label}")`).next();
    if (row.length) return row.text().trim();
  }
  return '';
}
