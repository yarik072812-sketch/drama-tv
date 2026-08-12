/**
 * Нечёткий поиск по каталогу дорам (устойчив к опечаткам и к рус/лат раскладке).
 *
 * Идея: сервер в фоне собирает индекс популярных дорам из TMDB (discover),
 * а при поиске сравнивает запрос с названием/оригиналом через нормализацию
 * (транслитерация + снятие диакритики) и расстояние Левенштейна.
 * Работает ВМЕСТЕ с обычным TMDB-поиском: fuzzy добавляет то, что TMDB не нашёл
 * или нашёл криво, когда в запросе опечатка или другая раскладка.
 */

import { discoverTmdb } from './tmdb.js';

// ─── Транслитерация: кириллица → латиница ───
const CYR2LAT = {
  'а': 'a', 'б': 'b', 'в': 'v', 'г': 'g', 'д': 'd', 'е': 'e', 'ё': 'e',
  'ж': 'zh', 'з': 'z', 'и': 'i', 'й': 'i', 'к': 'k', 'л': 'l', 'м': 'm',
  'н': 'n', 'о': 'o', 'п': 'p', 'р': 'r', 'с': 's', 'т': 't', 'у': 'u',
  'ф': 'f', 'х': 'h', 'ц': 'c', 'ч': 'ch', 'ш': 'sh', 'щ': 'sh',
  'ъ': '', 'ы': 'y', 'ь': '', 'э': 'e', 'ю': 'yu', 'я': 'ya'
};

export function transliterate(s) {
  return String(s)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[а-яё]/g, ch => CYR2LAT[ch] || ch)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

// ─── Расстояние Левенштейна ───
function lev(a, b) {
  const m = a.length, n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = cur;
  }
  return prev[n];
}

// ─── Оценка одного названия ───
function scoreOne(q, t) {
  if (!q || !t) return 0;
  if (q === t) return 100;
  if (t.startsWith(q)) return 82;
  if (t.includes(q)) return 72;

  const qToks = q.split(' ');
  const tToks = t.split(' ');

  if (qToks.length > 1) {
    let matched = 0;
    for (const tok of qToks) {
      if (tToks.some(tt => tt === tok || tt.startsWith(tok) || tok.startsWith(tt) || lev(tt, tok) <= 1)) matched++;
    }
    if (matched === qToks.length) return 62;
    if (matched > 0) return 28 + matched * 6;
  }

  const maxLen = Math.max(q.length, t.length);
  const d = lev(q, t);
  if (maxLen >= 3 && d <= 1) return 52;
  if (maxLen >= 4 && d <= 2) return 42;
  if (maxLen >= 6 && d <= Math.max(2, Math.floor(maxLen * 0.25))) return 32;
  return 0;
}

// ─── Индекс ───
let index = [];
let ready = false;
let building = false;

// Комбо-запросы для наполнения индекса (сорт, страны, страницы)
const BUILD_PLAN = [
  { sortBy: 'popularity.desc', countries: [], pages: 20 },
  { sortBy: 'vote_count.desc', countries: [], pages: 12 },
  { sortBy: 'popularity.desc', countries: ['KR'], pages: 8 },
  { sortBy: 'popularity.desc', countries: ['CN'], pages: 8 },
  { sortBy: 'popularity.desc', countries: ['JP'], pages: 6 },
  { sortBy: 'popularity.desc', countries: ['TW', 'TH'], pages: 6 },
  { sortBy: 'popularity.desc', genre: 'Мелодрама', countries: [], pages: 6 },
  { sortBy: 'popularity.desc', genre: 'Фэнтези', countries: [], pages: 5 },
  { sortBy: 'popularity.desc', genre: 'Драма', countries: [], pages: 5 },
];

const INDEX_TARGET = 3000;

async function buildIndex() {
  if (building) return;
  building = true;
  const seen = new Map();

  for (const plan of BUILD_PLAN) {
    if (seen.size >= INDEX_TARGET) break;
    for (let page = 1; page <= plan.pages; page++) {
      if (seen.size >= INDEX_TARGET) break;
      try {
        const res = await discoverTmdb({ countries: plan.countries, genre: plan.genre, page, sortBy: plan.sortBy });
        for (const item of res.items || []) {
          if (!seen.has(item.id)) {
            seen.set(item.id, item);
          }
        }
      } catch {
        break;
      }
      // Небольшая пауза, чтобы не упереться в лимиты TMDB
      await new Promise(r => setTimeout(r, 60));
    }
  }

  index = Array.from(seen.values());
  ready = true;
  console.log(`[Fuzzy] Индекс дорам готов: ${index.length} названий`);
  building = false;
}

export function ensureIndex() {
  if (!ready && !building) buildIndex();
}

// ─── Поиск ───
export function fuzzySearch(query, limit = 8) {
  ensureIndex();
  const q = transliterate(query);
  if (!q || index.length === 0) return [];

  const scored = [];
  for (const entry of index) {
    const s = Math.max(scoreOne(q, transliterate(entry.title)), scoreOne(q, transliterate(entry.originalTitle)));
    if (s >= 32) {
      scored.push({ item: entry, score: s });
    }
  }

  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, limit).map(x => x.item);
}

export function indexStatus() {
  return { ready, count: index.length, building };
}
