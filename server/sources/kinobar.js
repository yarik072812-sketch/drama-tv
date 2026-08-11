import { Router } from 'express';
import { load } from 'cheerio';
import { fetchPage } from '../http-client.js';

const router = Router();

const BASE = 'https://kinobar.net';

// Поиск по сайту
router.get('/search', async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: 'Query required' });

  try {
    const html = await fetchPage(`${BASE}/search/?q=${encodeURIComponent(q)}`, {
      'Referer': BASE + '/'
    });
    const results = parseSearchResults(html);
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Популярные дорамы
router.get('/popular', async (req, res) => {
  try {
    const html = await fetchPage(`${BASE}/`, {
      'Referer': BASE + '/'
    });
    const items = parseSearchResults(html);
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Детали
router.get('/details', async (req, res) => {
  const { url } = req.query;
  if (!url) return res.status(400).json({ error: 'URL required' });

  try {
    const html = await fetchPage(url, {
      'Referer': BASE + '/'
    });
    const details = parseDetails(html, url);
    res.json(details);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Стрим
router.get('/stream', async (req, res) => {
  const { url } = req.query;
  if (!url) return res.status(400).json({ error: 'URL required' });

  try {
    const html = await fetchPage(url, {
      'Referer': BASE + '/'
    });
    const stream = extractStream(html);
    res.json(stream);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export { router as kinobarRouter };

// --- PARSING ---

function parseSearchResults(html) {
  const $ = load(html);
  const results = [];

  $('.short-item, .th-item, .item-film').each((i, el) => {
    const $el = $(el);
    const href = $el.find('a').attr('href');
    const title = $el.find('h2, .th-title, .short_title, a').first().text().trim();
    const img = $el.find('img').attr('src') || $el.find('img').attr('data-src');

    if (href && title) {
      results.push({
        title,
        detailUrl: href.startsWith('http') ? href : BASE + href,
        poster: normalizeUrl(img),
        source: 'kinobar'
      });
    }
  });

  return results;
}

function parseDetails(html, pageUrl) {
  const $ = load(html);

  const title = $('h1, .short_title, .th-title').first().text().trim();
  const description = $('.full_desc, .short_desc, .th-descr, .box.info').text().trim();
  const poster = $('.th-img img, .full_img img, .poster img').attr('src');
  const year = $('.th-year, .year, .year-lable').text().trim();
  const country = $('.th-country, .country').text().trim();

  const translations = [];
  $('.translators .translator-item, .voice-item, .translations a').each((i, el) => {
    translations.push({
      id: $(el).attr('data-id') || `${i}`,
      name: $(el).text().trim()
    });
  });

  // Сезоны
  const seasons = [];
  if ($('.episode-item, .season-item').length > 0) {
    $('.season-item, .episodes-list').each((i, el) => {
      const $el = $(el);
      const seasonNum = $el.attr('data-season') || `${i + 1}`;
      const episodes = [];
      $el.find('.episode-item, a[href*="episode"]').each((j, epEl) => {
        episodes.push({
          number: $(epEl).attr('data-episode') || `${j + 1}`,
          title: $(epEl).text().trim() || `Серия ${j + 1}`
        });
      });
      if (episodes.length > 0) {
        seasons.push({ season: seasonNum, episodes });
      }
    });
  }

  return {
    title,
    description,
    poster: normalizeUrl(poster),
    year,
    country,
    translations,
    seasons,
    url: pageUrl,
    source: 'kinobar',
    isSeries: seasons.length > 0
  };
}

function extractStream(html) {
  const m3u8 = html.match(/https?:\/\/[^"'\s]+\.m3u8[^"'\s]*/);
  const mp4 = html.match(/https?:\/\/[^"'\s]+\.mp4[^"'\s]*/);
  const iframe = html.match(/<iframe[^>]+src="([^"]+)"/i);

  return {
    streamUrl: m3u8 ? m3u8[0] : null,
    mp4Url: mp4 ? mp4[0] : null,
    playerUrl: iframe ? (iframe[1].startsWith('//') ? 'https:' + iframe[1] : iframe[1]) : null
  };
}

function normalizeUrl(url) {
  if (!url) return null;
  if (url.startsWith('//')) return 'https:' + url;
  return url;
}
