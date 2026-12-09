/* ON THIS DAY — UI controller */
(function () {
  'use strict';

  const { t, dayArticleTitle } = window.OTD_I18N;
  const { classify } = window.OTD_CATEGORIES;
  const API = window.OTD_API;

  const NOW_YEAR = new Date().getFullYear();
  const PAGE_SIZE = 24;
  const DAYS_IN_MONTH = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  const TAB_IDS = ['highlights', 'events', 'israel', 'sports', 'games', 'film', 'music', 'tech', 'births', 'deaths', 'holidays', 'timeline'];
  const CATEGORY_TABS = ['israel', 'sports', 'games', 'film', 'music', 'tech'];
  const HISTORY_KEY = 'otd.history';
  const LANG_KEY = 'otd.lang';
  const HISTORY_MAX = 12;

  const $ = (id) => document.getElementById(id);

  /* ---------- safe storage (works even when localStorage is blocked) ---------- */
  const memory = {};
  const store = {
    get(k) {
      try { const v = window.localStorage.getItem(k); return v === null ? (memory[k] ?? null) : v; } catch (e) { return memory[k] ?? null; }
    },
    set(k, v) {
      memory[k] = v;
      try { window.localStorage.setItem(k, v); } catch (e) { /* ignore */ }
    }
  };

  /* ---------- state ---------- */
  const state = {
    lang: 'he',
    m: 1,
    d: 1,
    y: null,
    tab: 'highlights',
    res: null,
    shown: PAGE_SIZE,
    token: 0,
    lastEra: null,
    autoTranslate: false
  };

  /* ---------- tiny DOM helper ---------- */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k === 'class') el.className = v;
        else if (k === 'text') el.textContent = v;
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else el.setAttribute(k, v === true ? '' : v);
      }
    }
    for (const kid of kids.flat()) {
      if (kid == null || kid === false) continue;
      el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
    return el;
  }

  const tr = (path, vars) => t(state.lang, path, vars);
  const locale = () => (state.lang === 'he' ? 'he-IL' : 'en-US');

  function fmtYear(y) {
    return y < 0 ? Math.abs(y) + ' ' + tr('bce') : String(y);
  }

  function fmtDate(m, d) {
    return new Date(2024, m - 1, d).toLocaleDateString(locale(), { day: 'numeric', month: 'long' });
  }

  function ordinalEn(n) {
    const s = ['th', 'st', 'nd', 'rd'];
    const v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }

  /* ---------- language / static text ---------- */
  function applyLang() {
    document.documentElement.lang = state.lang;
    document.documentElement.dir = state.lang === 'he' ? 'rtl' : 'ltr';
    document.title = tr('title');
    document.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = tr(el.getAttribute('data-i18n')); });
    document.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.setAttribute('placeholder', tr(el.getAttribute('data-i18n-ph'))); });
    const btn = $('langBtn');
    btn.textContent = tr('langToggle');
    btn.setAttribute('aria-label', tr('langToggleLabel'));
    buildMonthOptions();
    buildDayOptions();
    renderHistory();
  }

  function buildMonthOptions() {
    const sel = $('monthSel');
    const fmt = new Intl.DateTimeFormat(locale(), { month: 'long' });
    sel.textContent = '';
    for (let i = 0; i < 12; i++) sel.append(h('option', { value: String(i + 1), text: fmt.format(new Date(2024, i, 1)) }));
    sel.value = String(state.m);
  }

  function buildDayOptions() {
    const sel = $('daySel');
    const max = DAYS_IN_MONTH[Number($('monthSel').value) - 1];
    sel.textContent = '';
    for (let i = 1; i <= max; i++) sel.append(h('option', { value: String(i), text: String(i) }));
    sel.value = String(Math.min(state.d, max));
  }

  /* ---------- history ---------- */
  function readHistory() {
    try {
      const arr = JSON.parse(store.get(HISTORY_KEY) || '[]');
      return Array.isArray(arr) ? arr.filter((x) => x && x.m >= 1 && x.m <= 12 && x.d >= 1 && x.d <= 31) : [];
    } catch (e) { return []; }
  }

  function addHistory(m, d, y) {
    const list = readHistory().filter((x) => !(x.m === m && x.d === d && (x.y || null) === (y || null)));
    list.unshift({ m, d, y: y || null });
    store.set(HISTORY_KEY, JSON.stringify(list.slice(0, HISTORY_MAX)));
    renderHistory();
  }

  function renderHistory() {
    const box = $('historyList');
    const list = readHistory();
    box.textContent = '';
    $('clearHistory').hidden = list.length === 0;
    if (!list.length) {
      box.append(h('span', { class: 'history-empty', text: tr('historyEmpty') }));
      return;
    }
    for (const it of list) {
      box.append(h('button', {
        class: 'hchip', type: 'button',
        text: fmtDate(it.m, it.d) + (it.y ? ' · ' + it.y : ''),
        onclick: () => { state.m = it.m; state.d = it.d; state.y = it.y; syncForm(); load(true); }
      }));
    }
  }

  /* ---------- data preparation ---------- */
  function prepare(res) {
    if (res.prepared) return res.prepared;
    const d = res.data;
    const seen = new Set();
    const all = [];
    const add = (it) => {
      const key = (it.year ?? '') + '|' + it.text;
      if (seen.has(key)) return;
      seen.add(key);
      all.push({ ...it, cats: classify(it) });
    };
    d.events.forEach(add);
    d.births.forEach(add);
    d.deaths.forEach(add);
    d.selected.forEach(add);
    const holidays = d.holidays.map((it) => ({ ...it, cats: [] }));
    res.prepared = { all, holidays, selected: d.selected.map((it) => ({ ...it, cats: classify(it) })) };
    return res.prepared;
  }

  function byYearDesc(a, b) { return (b.year ?? -1e9) - (a.year ?? -1e9); }

  function baseItems(tab) {
    const p = prepare(state.res);
    switch (tab) {
      case 'highlights': return p.selected.slice().sort(byYearDesc);
      case 'events': return p.all.filter((i) => i.kind === 'event').sort(byYearDesc);
      case 'births': return p.all.filter((i) => i.kind === 'birth').sort(byYearDesc);
      case 'deaths': return p.all.filter((i) => i.kind === 'death').sort(byYearDesc);
      case 'holidays': return p.holidays;
      case 'timeline': return p.all.filter((i) => i.year != null).sort((a, b) => a.year - b.year);
      default: return p.all.filter((i) => i.cats.includes(tab)).sort(byYearDesc);
    }
  }

  function itemsFor(tab) {
    const base = baseItems(tab);
    return state.y == null ? base : base.filter((i) => i.year === state.y);
  }

  /* ---------- rendering ---------- */
  function showSkeleton() {
    const c = $('content');
    c.className = 'content';
    c.textContent = '';
    for (let i = 0; i < 6; i++) c.append(h('div', { class: 'skel', 'aria-hidden': 'true' }));
    $('moreBtn').hidden = true;
    $('catNote').hidden = true;
    $('toolbar').hidden = true;
    $('resultHead').hidden = false;
    $('dateTitle').textContent = fmtDate(state.m, state.d);
    $('dateMeta').textContent = tr('loading');
  }

  function showError(err) {
    const c = $('content');
    c.className = 'content';
    c.textContent = '';
    $('tabs').hidden = true;
    $('yearChip').hidden = true;
    $('notice').hidden = true;
    $('toolbar').hidden = true;
    $('moreBtn').hidden = true;
    $('dateMeta').textContent = '';
    c.append(h('div', { class: 'state' },
      h('p', { text: tr('error') }),
      h('button', { class: 'btn btn-gold', type: 'button', text: tr('retry'), onclick: () => load(false) })
    ));
    if (err && window.console) console.warn('[ON THIS DAY]', err);
  }

  function renderHead() {
    const res = state.res;
    $('resultHead').hidden = false;
    $('dateTitle').textContent = fmtDate(state.m, state.d);
    const total = prepare(res).all.length + prepare(res).holidays.length;
    const meta = $('dateMeta');
    meta.textContent = '';
    meta.append(total === 1 ? tr('itemsOne') : tr('itemsCount', { n: total }), ' · ');
    meta.append(h('a', {
      href: 'https://' + res.lang + '.wikipedia.org/wiki/' + encodeURIComponent(dayArticleTitle(res.lang, state.m, state.d).replace(/ /g, '_')),
      target: '_blank', rel: 'noopener noreferrer', text: tr('daySourceLink')
    }));
    const note = $('notice');
    if (res.fallback && state.lang === 'he') { note.textContent = tr('fallbackNote'); note.hidden = false; } else { note.hidden = true; }
  }

  function renderTabs() {
    const box = $('tabs');
    box.hidden = false;
    box.textContent = '';
    for (const id of TAB_IDS) {
      const n = itemsFor(id).length;
      const btn = h('button', {
        class: 'tab' + (n === 0 ? ' is-empty' : ''), type: 'button', role: 'tab', id: 'tab-' + id,
        'aria-selected': id === state.tab ? 'true' : 'false', tabindex: id === state.tab ? '0' : '-1',
        'data-tab': id,
        onclick: () => selectTab(id)
      }, tr('tabs.' + id), h('span', { class: 'count', text: String(n) }));
      box.append(btn);
    }
  }

  function renderYearChip() {
    const box = $('yearChip');
    if (state.y == null) { box.hidden = true; return; }
    box.hidden = false;
    box.textContent = '';
    box.append(
      h('span', { class: 'tag', text: tr('filteredByYear', { y: state.y }) }),
      h('button', { class: 'link-btn', type: 'button', text: tr('clearYear'), onclick: () => { state.y = null; syncForm(); rerender(); updateURL(); } })
    );
  }

  function eraOf(year) {
    if (year < 500) return 'ancient';
    if (year < 1500) return 'medieval';
    return 'c' + (Math.floor((year - 1) / 100) + 1);
  }

  function eraLabel(key) {
    if (key === 'ancient' || key === 'medieval') return tr('eras.' + key);
    const n = Number(key.slice(1));
    return tr('eras.c', { n: state.lang === 'he' ? String(n) : ordinalEn(n) });
  }

  function canTranslateItem(item) {
    return state.lang === 'he' && item.lang === 'en';
  }

  /** Per-card translate / show-original toggle. The English original is always kept. */
  function attachTranslator(card, item, textEl, btn) {
    let translated = null;
    let on = false;
    let busy = null;
    const note = h('span', { class: 'tr-note', text: tr('translateNote'), hidden: true });
    textEl.after(note);

    function paint() {
      textEl.textContent = on ? translated : item.text;
      textEl.setAttribute('lang', on ? 'he' : item.lang);
      note.hidden = !on;
      card.classList.toggle('is-translated', on);
      btn.textContent = on ? tr('showOriginal') : tr('translate');
      btn.disabled = false;
    }

    async function set(want) {
      if (busy) return busy;
      if (!want) { on = false; paint(); return; }
      if (translated) { on = true; paint(); return; }
      btn.disabled = true;
      btn.textContent = tr('translating');
      busy = API.translateToHebrew(item.text)
        .then((out) => { translated = out; on = true; paint(); })
        .catch(() => { on = false; paint(); toast(tr('translateFail')); })
        .finally(() => { busy = null; });
      return busy;
    }

    btn.addEventListener('click', () => set(!on));
    card.__setTranslated = set;
  }

  async function runPool(cards, want) {
    const queue = cards.slice();
    const worker = async () => {
      while (queue.length) {
        const c = queue.shift();
        if (c.__setTranslated) await c.__setTranslated(want);
      }
    };
    await Promise.all([worker(), worker(), worker()]);
  }

  function updateToolbar() {
    const bar = $('toolbar');
    const has = state.lang === 'he' && state.res && state.res.lang === 'en' && $('content').querySelector('.card');
    bar.hidden = !has;
    if (has) $('translateAllBtn').textContent = state.autoTranslate ? tr('showAllOriginal') : tr('translateAll');
  }

  async function toggleTranslateAll() {
    state.autoTranslate = !state.autoTranslate;
    updateToolbar();
    await runPool(Array.from($('content').querySelectorAll('.card')), state.autoTranslate);
  }

  function shareIcon() {
    const span = h('span', { 'aria-hidden': 'true' });
    span.innerHTML = '<svg viewBox="0 0 24 24" width="16" height="16"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7M16 6l-4-4-4 4M12 2v14"/></svg>';
    return span;
  }

  function makeCard(item, idx) {
    const first = item.pages[0];
    const thumbPage = item.pages.find((p) => p.thumb);
    const fallbackUrl = 'https://' + state.res.lang + '.wikipedia.org/wiki/' + encodeURIComponent(dayArticleTitle(state.res.lang, state.m, state.d).replace(/ /g, '_'));
    const srcUrl = first ? first.url : fallbackUrl;

    let ago = '';
    if (item.kind !== 'holiday' && item.year != null && item.year > 0) {
      const n = NOW_YEAR - item.year;
      ago = n <= 0 ? tr('thisYear') : n === 1 ? tr('yearAgoOne') : tr('yearsAgo', { n: n.toLocaleString(locale()) });
    }

    const top = h('div', { class: 'card-top' });
    if (item.year != null) top.append(h('span', { class: 'year' + (item.year < 0 ? ' year-bce' : ''), text: fmtYear(item.year) }));
    top.append(h('span', { class: 'kind k-' + item.kind, text: tr('kind.' + item.kind) }));
    if (ago) top.append(h('span', { class: 'ago', text: ago }));

    const body = h('div', { class: 'card-body' }, h('p', { class: 'card-text', text: item.text, lang: item.lang, dir: 'auto' }));
    if (thumbPage) {
      const img = h('img', { class: 'thumb', src: thumbPage.thumb, alt: '', loading: 'lazy', decoding: 'async', referrerpolicy: 'no-referrer' });
      img.addEventListener('error', () => img.remove());
      body.append(img);
    }

    const chips = h('div', { class: 'pages' });
    for (const p of item.pages.slice(0, 3)) {
      chips.append(h('a', { class: 'chip', href: p.url, target: '_blank', rel: 'noopener noreferrer', 'data-wtitle': p.title, lang: p.lang, text: p.title }));
    }

    const src = h('a', { class: 'src', href: srcUrl, target: '_blank', rel: 'noopener noreferrer', 'data-wtitle': first ? first.title : null, 'data-src': '1' },
      tr('source') + ': ', h('b', { text: tr('sourceWikipedia') }), ' · ' + tr('readMore'), h('span', { class: 'arrow', 'aria-hidden': 'true', text: '↗' }));

    const shareText = (item.year != null ? fmtYear(item.year) + ' — ' : '') + item.text;
    const share = h('button', {
      class: 'icon-btn', type: 'button', title: tr('share'), 'aria-label': tr('share'),
      onclick: () => shareItem(shareText, srcUrl)
    }, shareIcon());

    const textEl = body.querySelector('.card-text');
    const canTranslate = canTranslateItem(item);
    const trBtn = canTranslate ? h('button', { class: 'icon-btn tr-btn', type: 'button', text: tr('translate') }) : null;
    const foot = h('div', { class: 'card-foot' }, src, h('span', { class: 'foot-actions' }, trBtn, share));
    const card = h('article', { class: 'card', style: '--i:' + (idx % PAGE_SIZE) }, top, body, item.pages.length ? chips : null, foot);
    if (canTranslate) attachTranslator(card, item, textEl, trBtn);
    return card;
  }

  function renderEmpty() {
    const c = $('content');
    const box = h('div', { class: 'state' });
    if (state.y != null) {
      box.append(h('p', { text: tr('emptyYear', { y: state.y }) }));
      const years = Array.from(new Set(prepare(state.res).all.filter((i) => i.year != null).map((i) => i.year)))
        .sort((a, b) => Math.abs(a - state.y) - Math.abs(b - state.y)).slice(0, 5);
      if (years.length) {
        box.append(h('p', { text: tr('nearbyYears') }));
        const row = h('div', { class: 'nearby' });
        years.forEach((yy) => row.append(h('button', { type: 'button', text: fmtYear(yy), onclick: () => { state.y = yy; syncForm(); rerender(); updateURL(); } })));
        box.append(row);
      }
    } else {
      box.append(h('p', { text: tr('empty') }));
    }
    c.append(box);
  }

  function renderList(reset) {
    const c = $('content');
    const items = itemsFor(state.tab);
    const timeline = state.tab === 'timeline';
    if (reset) {
      c.textContent = '';
      c.className = 'content' + (timeline ? ' is-timeline' : '');
      state.shown = PAGE_SIZE;
      state.lastEra = null;
    }
    const from = reset ? 0 : c.querySelectorAll('.card').length;
    const to = Math.min(items.length, reset ? PAGE_SIZE : state.shown);
    if (items.length === 0) {
      renderEmpty();
      updateToolbar();
      $('moreBtn').hidden = true;
      $('catNote').hidden = true;
      return;
    }
    const frag = document.createDocumentFragment();
    for (let i = from; i < to; i++) {
      const it = items[i];
      if (timeline) {
        const era = eraOf(it.year);
        if (era !== state.lastEra) {
          frag.append(h('div', { class: 'era' }, h('span', { text: eraLabel(era) })));
          state.lastEra = era;
        }
        frag.append(h('section', { class: 'tl-item' }, makeCard(it, i)));
      } else {
        frag.append(makeCard(it, i));
      }
    }
    c.append(frag);
    updateToolbar();
    if (state.autoTranslate) {
      runPool(Array.from(c.querySelectorAll('.card')).filter((x) => x.__setTranslated && !x.classList.contains('is-translated')), true);
    }
    $('moreBtn').hidden = to >= items.length;
    const note = $('catNote');
    note.hidden = !CATEGORY_TABS.includes(state.tab);
    note.textContent = tr('categoriesNote');
    enhanceHebrew(c);
  }

  async function enhanceHebrew(root) {
    if (state.lang !== 'he' || !state.res || state.res.lang !== 'en') return;
    const els = Array.from(root.querySelectorAll('[data-wtitle]:not([data-he])'));
    const titles = els.map((e) => e.getAttribute('data-wtitle')).filter(Boolean);
    if (!titles.length) return;
    const token = state.token;
    const map = await API.resolveHebrewTitles(titles);
    if (token !== state.token) return;
    for (const el of els) {
      const he = map[el.getAttribute('data-wtitle')];
      el.setAttribute('data-he', '1');
      if (!he) continue;
      el.setAttribute('href', 'https://he.wikipedia.org/wiki/' + encodeURIComponent(he.replace(/ /g, '_')));
      if (el.classList.contains('chip')) { el.textContent = he; el.setAttribute('lang', 'he'); }
    }
  }

  function rerender() {
    if (!state.res) return;
    renderHead();
    renderTabs();
    renderYearChip();
    renderList(true);
  }

  function selectTab(id) {
    state.tab = id;
    renderTabs();
    renderList(true);
    updateURL();
    const sel = document.getElementById('tab-' + id);
    if (sel) {
      sel.focus({ preventScroll: true });
      try { sel.scrollIntoView({ inline: 'center', block: 'nearest' }); } catch (e) { /* ignore */ }
    }
  }

  /* ---------- loading ---------- */
  async function load(scroll) {
    const token = ++state.token;
    showSkeleton();
    $('tabs').hidden = true;
    $('yearChip').hidden = true;
    $('notice').hidden = true;
    if (scroll) $('results').scrollIntoView({ behavior: 'smooth', block: 'start' });
    try {
      const res = await API.getDay(state.lang, state.m, state.d);
      if (token !== state.token) return;
      state.res = res;
      if (itemsFor(state.tab).length === 0) {
        const firstWithData = TAB_IDS.find((id) => id !== 'timeline' && itemsFor(id).length > 0);
        if (firstWithData && !(state.y != null)) state.tab = firstWithData;
      }
      rerender();
      addHistory(state.m, state.d, state.y);
      updateURL();
    } catch (err) {
      if (token !== state.token) return;
      state.res = null;
      showError(err);
    }
  }

  /* ---------- form ---------- */
  function syncForm() {
    $('monthSel').value = String(state.m);
    buildDayOptions();
    $('daySel').value = String(state.d);
    $('yearInp').value = state.y != null ? String(state.y) : '';
    $('formError').hidden = true;
  }

  function onSubmit(e) {
    e.preventDefault();
    const m = Number($('monthSel').value);
    const d = Number($('daySel').value);
    const raw = $('yearInp').value.trim();
    const err = $('formError');
    if (!(m >= 1 && m <= 12) || !(d >= 1 && d <= DAYS_IN_MONTH[m - 1])) {
      err.textContent = tr('dateInvalid'); err.hidden = false; return;
    }
    let y = null;
    if (raw !== '') {
      if (!/^\d{1,4}$/.test(raw) || Number(raw) < 1 || Number(raw) > NOW_YEAR) {
        err.textContent = tr('yearInvalid', { max: NOW_YEAR }); err.hidden = false; return;
      }
      y = Number(raw);
    }
    err.hidden = true;
    state.m = m; state.d = d; state.y = y;
    load(true);
  }

  function goToday() {
    const n = new Date();
    state.m = n.getMonth() + 1; state.d = n.getDate(); state.y = null;
    syncForm(); load(true);
  }

  function goRandom() {
    const m = 1 + Math.floor(Math.random() * 12);
    const d = 1 + Math.floor(Math.random() * DAYS_IN_MONTH[m - 1]);
    state.m = m; state.d = d; state.y = null;
    syncForm(); load(true);
  }

  /* ---------- URL ---------- */
  function shareURL() {
    const base = window.location.href.split('#')[0].split('?')[0];
    const q = new URLSearchParams({ m: state.m, d: state.d });
    if (state.y != null) q.set('y', state.y);
    q.set('tab', state.tab);
    q.set('lang', state.lang);
    return base + '?' + q.toString();
  }

  function updateURL() {
    try { window.history.replaceState(null, '', shareURL()); } catch (e) { /* file:// or sandbox */ }
  }

  function readURL() {
    const q = new URLSearchParams(window.location.search);
    const m = Number(q.get('m')); const d = Number(q.get('d')); const y = q.get('y');
    const out = {};
    if (m >= 1 && m <= 12 && d >= 1 && d <= DAYS_IN_MONTH[m - 1]) { out.m = m; out.d = d; }
    if (y && /^\d{1,4}$/.test(y) && Number(y) >= 1 && Number(y) <= NOW_YEAR) out.y = Number(y);
    if (TAB_IDS.includes(q.get('tab'))) out.tab = q.get('tab');
    if (q.get('lang') === 'he' || q.get('lang') === 'en') out.lang = q.get('lang');
    return out;
  }

  /* ---------- sharing ---------- */
  let toastTimer;
  function toast(msg) {
    const el = $('toast');
    el.textContent = msg; el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
  }

  async function copyText(text, okMsg) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (e) {
      const ta = h('textarea', { style: 'position:fixed;opacity:0;top:0' });
      ta.value = text; document.body.append(ta); ta.select();
      try { document.execCommand('copy'); } catch (e2) { /* ignore */ }
      ta.remove();
    }
    toast(okMsg || tr('copied'));
  }

  async function shareItem(text, url) {
    if (navigator.share) {
      try { await navigator.share({ title: 'ON THIS DAY', text, url }); return; } catch (e) { if (e && e.name === 'AbortError') return; }
    }
    copyText(text + '\n' + url, tr('copiedText'));
  }

  function buildShareMenu() {
    const menu = $('shareMenu');
    const url = shareURL();
    const text = 'ON THIS DAY — ' + fmtDate(state.m, state.d) + (state.y != null ? ' ' + state.y : '');
    const enc = encodeURIComponent;
    menu.textContent = '';
    if (navigator.share) {
      menu.append(h('button', { type: 'button', role: 'menuitem', text: tr('nativeShare'), onclick: () => { closeMenu(); navigator.share({ title: 'ON THIS DAY', text, url }).catch(() => {}); } }));
    }
    const link = (label, href) => h('a', { role: 'menuitem', href, target: '_blank', rel: 'noopener noreferrer', text: label, onclick: closeMenu });
    menu.append(
      link('WhatsApp', 'https://wa.me/?text=' + enc(text + ' ' + url)),
      link('Telegram', 'https://t.me/share/url?url=' + enc(url) + '&text=' + enc(text)),
      link('X / Twitter', 'https://twitter.com/intent/tweet?text=' + enc(text) + '&url=' + enc(url)),
      link('Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + enc(url)),
      h('button', { type: 'button', role: 'menuitem', text: tr('copyLink'), onclick: () => { closeMenu(); copyText(url); } })
    );
  }

  function closeMenu() { $('shareMenu').hidden = true; $('shareBtn').setAttribute('aria-expanded', 'false'); }

  function toggleMenu(e) {
    e.stopPropagation();
    const menu = $('shareMenu');
    if (!menu.hidden) { closeMenu(); return; }
    buildShareMenu();
    menu.hidden = false;
    $('shareBtn').setAttribute('aria-expanded', 'true');
  }

  /* ---------- init ---------- */
  function init() {
    const url = readURL();
    const saved = store.get(LANG_KEY);
    state.lang = url.lang || (saved === 'he' || saved === 'en' ? saved : (navigator.language || 'he').toLowerCase().startsWith('he') ? 'he' : 'en');
    const n = new Date();
    state.m = url.m || n.getMonth() + 1;
    state.d = url.d || n.getDate();
    state.y = url.y != null ? url.y : null;
    if (url.tab) state.tab = url.tab;

    applyLang();
    syncForm();

    $('monthSel').addEventListener('change', () => { state.d = Number($('daySel').value) || 1; buildDayOptions(); });
    $('searchForm').addEventListener('submit', onSubmit);
    $('todayBtn').addEventListener('click', goToday);
    $('randomBtn').addEventListener('click', goRandom);
    $('clearHistory').addEventListener('click', () => { store.set(HISTORY_KEY, '[]'); renderHistory(); });
    $('moreBtn').addEventListener('click', () => { state.shown += PAGE_SIZE; renderList(false); });
    $('shareBtn').addEventListener('click', toggleMenu);
    $('translateAllBtn').addEventListener('click', toggleTranslateAll);
    document.addEventListener('click', (e) => { if (!$('shareMenu').contains(e.target)) closeMenu(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });
    $('yearInp').addEventListener('input', (e) => { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 4); });

    $('langBtn').addEventListener('click', () => {
      state.lang = state.lang === 'he' ? 'en' : 'he';
      state.autoTranslate = false;
      store.set(LANG_KEY, state.lang);
      applyLang();
      load(false);
    });

    $('tabs').addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      const ids = TAB_IDS;
      let i = ids.indexOf(state.tab);
      const rtl = state.lang === 'he';
      if (e.key === 'Home') i = 0;
      else if (e.key === 'End') i = ids.length - 1;
      else i = (i + (e.key === 'ArrowRight' ? (rtl ? -1 : 1) : (rtl ? 1 : -1)) + ids.length) % ids.length;
      e.preventDefault();
      selectTab(ids[i]);
    });

    load(false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
