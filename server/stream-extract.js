/**
 * stream-extract.js — извлекает ПРЯМУЮ ссылку на видеопоток (.m3u8/.mp4)
 * с детальной страницы источника, запуская headless Chromium.
 *
 * Зачем: ТВ не может достучаться до сайтов/видео-CDN (блокировка провайдера).
 * Сервер (на Render, с нормальной сетью) сам открывает страницу, жмёт play,
 * ловит реальный URL видео и отдаёт его ТВ через /api/stream-proxy.
 * ТВ общается ТОЛЬКО с нашим сервером.
 */
import { chromium } from 'playwright';

let _browserPromise = null;
// Очередь: на Render free (512MB) НЕЛЬЗЯ запускать параллельно несколько
// извлечений — Chromium сожрёт память и сервер упадёт. Сериализуем.
let _extracting = Promise.resolve();

// Запуск chromium с минимальным потреблением памяти (для Render free 512MB)
async function getBrowser() {
  if (_browserPromise) {
    // если предыдущий инстанс упал — сбрасываем и пробуем заново
    try {
      const b = await _browserPromise;
      if (!b.isConnected()) _browserPromise = null;
      else return _browserPromise;
    } catch { _browserPromise = null; }
  }
  console.log('[extract] launching chromium, RSS=', Math.round(process.memoryUsage().rss/1048576)+'MB');
  _browserPromise = chromium.launch({
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--autoplay-policy=no-user-gesture-required',
      '--disable-extensions',
      '--disable-background-networking',
      '--disable-default-apps',
      '--disable-sync',
      '--disable-dev-profile'
    ]
  });
  return _browserPromise;
}

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

/**
 * @param {string} pageUrl — детальная страница дорамы на источнике
 * @param {object} opts — { referer, clickPlay=true, timeoutMs=30000 }
 * @returns {Promise<{streamUrl:string|null, type:'mp4'|'m3u8'|null, title?:string, error?:string}>}
 */
export async function extractStream(pageUrl, opts = {}) {
  // Сериализуем извлечения (один Chromium-контекст за раз) — защита от OOM на Render free
  const run = _extracting.then(() => _extractOne(pageUrl, opts));
  // не копим бесконечную цепочку
  _extracting = run.catch(() => {});
  return run;
}

async function _extractOne(pageUrl, opts = {}) {
  const { referer = new URL(pageUrl).origin, clickPlay = true, timeoutMs = 35000 } = opts;
  let browser;
  try {
    browser = await getBrowser();
  } catch (e) {
    return { streamUrl: null, type: null, error: 'browser_launch: ' + e.message };
  }

  const ctx = await browser.newContext({ userAgent: UA, referer });
  const page = await ctx.newPage();

  const found = { url: null, type: null };
  const onResp = (r) => {
    const u = r.url();
    const ct = (r.headers()['content-type'] || '').toLowerCase();
    if (/\.m3u8(\?|$)/i.test(u) || ct.includes('mpegurl') || ct.includes('application/vnd.apple.mpegurl')) {
      found.url = u; found.type = 'm3u8';
    } else if (/\.mp4(\?|$)/i.test(u) || ct.includes('video/mp4')) {
      found.url = u; found.type = 'mp4';
    }
  };
  page.on('response', onResp);

  try {
    await page.goto(pageUrl, { waitUntil: 'domcontentloaded', timeout: timeoutMs, referer });
  } catch (e) {
    await ctx.close().catch(() => {});
    return { streamUrl: null, type: null, error: 'goto: ' + e.message };
  }

  // Ждём инициализации плеера
  await page.waitForTimeout(3500);
  if (clickPlay) {
    // клик по центру (кнопка play) и по первому video/iframe
    try { await page.mouse.click(640, 360); } catch {}
    try { await page.click('video', { timeout: 2000 }).catch(() => {}); } catch {}
  }
  // Даём плееру подгрузить поток
  await page.waitForTimeout(Math.min(timeoutMs - 5000, 12000));

  // Если response не поймал — берём прямо из DOM <video>
  if (!found.url) {
    const dom = await page.evaluate(() => {
      const v = document.querySelector('video');
      if (v && (v.currentSrc || v.src)) return v.currentSrc || v.src;
      const s = document.querySelector('source[src]');
      return s ? s.src : null;
    }).catch(() => null);
    if (dom) { found.url = dom; found.type = /\.m3u8/i.test(dom) ? 'm3u8' : 'mp4'; }
  }

  let title = null;
  try { title = await page.title(); } catch {}

  await ctx.close().catch(() => {});
  return { streamUrl: found.url, type: found.type, title, error: found.url ? null : 'no_stream_found' };
}

// Закрыть браузер (при выгрузке)
export async function closeBrowser() {
  if (_browserPromise) {
    try { (await _browserPromise).close(); } catch {}
    _browserPromise = null;
  }
}
