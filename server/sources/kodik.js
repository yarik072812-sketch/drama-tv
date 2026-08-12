import { Router } from 'express';
import { load } from 'cheerio';
import { fetchPage } from '../http-client.js';

const router = Router();

// Kodik is a popular video hosting used by many Russian drama sites
// It provides an API for getting direct stream URLs

const KODIK_BASE = 'https://kodik.info';

// Поиск на Kodik (резолв страницы с плеером)
router.get('/search', async (req, res) => {
  const { q } = req.query;
  if (!q) return res.status(400).json({ error: 'Query required' });

  try {
    const html = await fetchPage(`${KODIK_BASE}/search?q=${encodeURIComponent(q)}`, {
      'Referer': KODIK_BASE + '/'
    });
    const $ = load(html);
    const results = [];
    $('a[href*="/serial/"], a[href*="/film/"]').each((i, el) => {
      const $el = $(el);
      const href = $el.attr('href');
      const title = $el.find('img').attr('alt') || $el.attr('title') || $el.text().trim();
      if (href && title) {
        results.push({ name: 'Kodik', title: title.trim(), url: href.startsWith('http') ? href : KODIK_BASE + href });
      }
    });
    res.json(results);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Resolve Kodik player URL to direct stream
router.get('/resolve', async (req, res) => {
  const { url } = req.query;
  if (!url) return res.status(400).json({ error: 'URL required' });

  try {
    const stream = await resolveKodikStream(url);
    res.json(stream);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get stream from Kodik by hash/data
router.get('/stream', async (req, res) => {
  const { hash, id, type } = req.query;
  if (!hash || !id) return res.status(400).json({ error: 'hash and id required' });

  try {
    const stream = await getKodikStreamByHash(hash, id, type);
    res.json(stream);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

export { router as kodikRouter };

async function resolveKodikStream(url) {
  const html = await fetchPage(url, {
    'Referer': 'https://rezka.ag/'
  });

  // Kodik embeds a player with the stream URL encoded in the config
  const configMatch = html.match(/kodik\.info\/.*?["']([a-zA-Z0-9]+)["'][^>]+["']([a-zA-Z0-9]+)["']/);
  if (configMatch) {
    return getKodikStreamByHash(configMatch[1], configMatch[2], 'seria');
  }

  // Try to extract from player config
  const playerConfig = html.match(/src="([^"]*kodik[^"]+)"/);
  if (playerConfig) {
    return { playerUrl: playerConfig[1] };
  }

  return { html: html.substring(0, 2000) };
}

async function getKodikStreamByHash(hash, id, type) {
  // Kodik API endpoint
  const apiUrl = `${KODIK_BASE}/api/player?type=${type || 'seria'}&hash=${hash}&id=${id}`;

  const html = await fetchPage(apiUrl, {
    'Referer': 'https://rezka.ag/',
    'X-Requested-With': 'XMLHttpRequest'
  });

  // Parse video links from Kodik response
  const links = [];
  const linkRegex = /"link":\s*"([^"]+)"/g;
  let match;
  while ((match = linkRegex.exec(html)) !== null) {
    links.push(match[1].replace(/\\/g, ''));
  }

  return { links, html: html.substring(0, 1000) };
}
