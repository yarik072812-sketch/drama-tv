import { Router } from 'express';
import { load } from 'cheerio';
import { fetchPage } from '../http-client.js';

const router = Router();

const KINGO_BASE = 'https://kinogo.fm';

// Search Kinogo
router.get('/search', async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: 'Query required' });

  try {
    const html = await fetchPage(`${KINGO_BASE}/search/?do=search&subaction=search&q=${encodeURIComponent(q)}`, {
      'Referer': KINGO_BASE + '/'
    });
    const results = parseSearchResults(html);
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Popular/new on Kinogo
router.get('/popular', async (req, res) => {
  try {
    const html = await fetchPage(KINGO_BASE + '/', {
      'Referer': KINGO_BASE + '/'
    });
    const items = parseSearchResults(html);
    res.json(items);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Drama details
router.get('/details', async (req, res) => {
  const { url } = req.query;
  if (!url) return res.status(400).json({ error: 'URL required' });

  try {
    const html = await fetchPage(url, {
      'Referer': KINGO_BASE + '/'
    });
    const details = parseDetails(html, url);
    res.json(details);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get stream
router.get('/stream', async (req, res) => {
  const { url } = req.query;
  if (!url) return res.status(400).json({ error: 'URL required' });

  try {
    const html = await fetchPage(url, {
      'Referer': KINGO_BASE + '/'
    });
    const stream = extractStream(html);
    res.json(stream);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export { router as kinogoRouter };

// --- PARSING ---

function parseSearchResults(html) {
  const $ = load(html);
  const results = [];

  $('.story_item, .short_item, .th-item').each((i, el) => {
    const $el = $(el);
    const href = $el.find('a').attr('href');
    const title = $el.find('h2, .th-title, .short_title, a').first().text().trim();
    const img = $el.find('img').attr('src') || $el.find('img').attr('data-src');

    if (href && title) {
      results.push({
        title,
        detailUrl: href,
        poster: normalizeUrl(img),
        source: 'kinogo'
      });
    }
  });

  return results;
}

function parseDetails(html, pageUrl) {
  const $ = load(html);

  const title = $('h1, .short_title, .th-title').first().text().trim();
  const description = $('.full_desc, .short_desc, .th-descr').text().trim();
  const poster = $('.th-img img, .full_img img, .poster img').attr('src');
  const year = $('.th-year, .year').text().trim();
  const country = $('.th-country, .country').text().trim();

  // Extract player URL
  const playerUrl = extractPlayerUrl(html);

  // Extract translations
  const translations = [];
  $('.translators .translator-item, .voice-item').each((i, el) => {
    translations.push({
      id: $(el).attr('data-id') || `${i}`,
      name: $(el).text().trim()
    });
  });

  return {
    title,
    description,
    poster: normalizeUrl(poster),
    year,
    country,
    translations,
    playerUrl,
    url: pageUrl,
    source: 'kinogo'
  };
}

function extractPlayerUrl(html) {
  // Kinogo typically embeds players via iframe
  const iframeMatch = html.match(/<iframe[^>]+src="([^"]+)"/i);
  if (iframeMatch) {
    const url = iframeMatch[1];
    if (url.startsWith('//')) return 'https:' + url;
    return url;
  }

  // Or the player URL is in a data attribute
  const dataMatch = html.match(/data-url="([^"]+)"/);
  if (dataMatch) return dataMatch[1];

  return null;
}

function extractStream(html) {
  const playerUrl = extractPlayerUrl(html);

  // Try to extract direct video URL
  const m3u8 = html.match(/https?:\/\/[^"'\s]+\.m3u8[^"'\s]*/);
  const mp4 = html.match(/https?:\/\/[^"'\s]+\.mp4[^"'\s]*/);

  return {
    playerUrl,
    streamUrl: m3u8 ? m3u8[0] : null,
    mp4Url: mp4 ? mp4[0] : null
  };
}

function normalizeUrl(url) {
  if (!url) return null;
  if (url.startsWith('//')) return 'https:' + url;
  return url;
}
