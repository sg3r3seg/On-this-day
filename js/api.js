/* ON THIS DAY — Wikipedia / Wikimedia data layer.
 * Endpoint: https://{lang}.wikipedia.org/api/rest_v1/feed/onthisday/all/{MM}/{DD}
 * Nothing is invented here: items come from the API response only. */
(function (g) {
  'use strict';

  const KINDS = { selected: 'event', events: 'event', births: 'birth', deaths: 'death', holidays: 'holiday' };
  const cache = new Map();
  const heCache = new Map();

  const pad = (n) => String(n).padStart(2, '0');

  async function fetchJSON(url, ms) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), ms || 15000);
    try {
      const res = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
      if (!res.ok) {
        const err = new Error('HTTP ' + res.status);
        err.status = res.status;
        throw err;
      }
      return await res.json();
    } finally {
      clearTimeout(timer);
    }
  }

  function normPage(p, lang) {
    if (!p || !p.title) return null;
    const title = String(p.normalizedtitle || p.title).replace(/_/g, ' ');
    const url =
      (p.content_urls && p.content_urls.desktop && p.content_urls.desktop.page) ||
      'https://' + lang + '.wikipedia.org/wiki/' + encodeURIComponent(String(p.title).replace(/ /g, '_'));
    return {
      title,
      description: p.description || '',
      thumb: p.thumbnail && p.thumbnail.source ? p.thumbnail.source : '',
      url,
      lang
    };
  }

  /** Turns the raw API payload into a flat, predictable structure. */
  function normalize(raw, lang) {
    const out = { selected: [], events: [], births: [], deaths: [], holidays: [] };
    if (!raw || typeof raw !== 'object') return out;
    for (const key of Object.keys(out)) {
      const arr = Array.isArray(raw[key]) ? raw[key] : [];
      for (const it of arr) {
        if (!it || typeof it.text !== 'string' || !it.text.trim()) continue;
        const year = typeof it.year === 'number' ? it.year : null;
        out[key].push({
          kind: KINDS[key],
          text: it.text.trim(),
          year,
          pages: (Array.isArray(it.pages) ? it.pages : []).map((p) => normPage(p, lang)).filter(Boolean),
          lang
        });
      }
    }
    return out;
  }

  const total = (d) => d.selected.length + d.events.length + d.births.length + d.deaths.length + d.holidays.length;

  /** Loads one calendar day. Falls back to English when the language has no feed. */
  async function getDay(lang, m, d) {
    const key = lang + ':' + m + ':' + d;
    if (cache.has(key)) return cache.get(key);

    const url = (l) =>
      'https://' + l + '.wikipedia.org/api/rest_v1/feed/onthisday/all/' + pad(m) + '/' + pad(d);

    let result;
    try {
      const data = normalize(await fetchJSON(url(lang)), lang);
      if (total(data) === 0 && lang !== 'en') throw new Error('empty');
      result = { data, lang, fallback: false };
    } catch (err) {
      if (lang === 'en') throw err;
      const data = normalize(await fetchJSON(url('en')), 'en');
      result = { data, lang: 'en', fallback: true };
    }
    cache.set(key, result);
    return result;
  }

  /** Maps English article titles to Hebrew titles using Wikipedia interlanguage links. */
  async function resolveHebrewTitles(titles) {
    const wanted = Array.from(new Set(titles)).filter((t) => !heCache.has(t));
    for (let i = 0; i < wanted.length; i += 50) {
      const batch = wanted.slice(i, i + 50);
      const url =
        'https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*&redirects=1' +
        '&prop=langlinks&lllang=he&lllimit=500&titles=' +
        encodeURIComponent(batch.join('|'));
      try {
        const json = await fetchJSON(url, 10000);
        const q = (json && json.query) || {};
        const back = {};
        for (const r of q.redirects || []) back[r.to] = (back[r.to] || []).concat(r.from);
        for (const n of q.normalized || []) back[n.to] = (back[n.to] || []).concat(n.from);
        const found = {};
        for (const pg of Object.values(q.pages || {})) {
          const ll = pg.langlinks && pg.langlinks[0];
          if (!ll) continue;
          const he = ll['*'] || ll.title;
          if (!he) continue;
          found[pg.title] = he;
          for (const src of back[pg.title] || []) {
            found[src] = he;
            for (const src2 of back[src] || []) found[src2] = he;
          }
        }
        for (const t of batch) heCache.set(t, found[t] || null);
      } catch (e) {
        /* leave unresolved: links simply stay in English */
      }
    }
    const map = {};
    for (const t of titles) if (heCache.get(t)) map[t] = heCache.get(t);
    return map;
  }

  const trCache = new Map();

  /** Machine translation EN -> HE for display only; the original text and source link stay untouched. */
  async function translateToHebrew(text) {
    if (trCache.has(text)) return trCache.get(text);
    let out = null;
    try {
      const j = await fetchJSON(
        'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=he&dt=t&q=' + encodeURIComponent(text),
        10000
      );
      out = (Array.isArray(j && j[0]) ? j[0] : []).map((s) => (s && s[0]) || '').join('').trim();
    } catch (e) { out = null; }
    if (!out) {
      try {
        const j = await fetchJSON(
          'https://api.mymemory.translated.net/get?langpair=en|he&q=' + encodeURIComponent(text.slice(0, 480)),
          10000
        );
        const r = j && j.responseData && j.responseData.translatedText;
        out = r && !/MYMEMORY WARNING|INVALID/i.test(r) && !j.quotaFinished ? r.trim() : null;
      } catch (e) { out = null; }
    }
    if (!out) throw new Error('translate failed');
    trCache.set(text, out);
    return out;
  }

  g.OTD_API = { getDay, normalize, resolveHebrewTitles, translateToHebrew, total };
})(typeof window !== 'undefined' ? window : globalThis);
