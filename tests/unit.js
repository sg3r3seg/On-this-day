// Run: node tests/unit.js
const fs = require('fs');
const path = require('path');
global.window = undefined;
require('../js/i18n.js');
require('../js/categories.js');
require('../js/api.js');
const assert = require('assert');
const { classify } = globalThis.OTD_CATEGORIES;
const { normalize } = globalThis.OTD_API;
const { t, dayArticleTitle } = globalThis.OTD_I18N;

const raw = JSON.parse(fs.readFileSync(path.join(__dirname, 'fixtures/onthisday-12-09.json'), 'utf8'));
const data = normalize(raw, 'en');
assert.strictEqual(data.events.length, raw.events.length);
assert.strictEqual(data.births[0].kind, 'birth');
assert.ok(data.events[0].pages[0].url.startsWith('https://en.wikipedia.org/wiki/'));

const find = (txt) => data.events.concat(data.births, data.deaths).find((i) => i.text.includes(txt));
assert.ok(classify(find('First Intifada')).includes('israel'));
assert.ok(classify(find('Nintendo')).includes('games'));
assert.ok(classify(find('Coronation')).includes('film'));
assert.ok(classify(find('Olympic')).includes('sports'));
assert.ok(classify(find('Donny')).includes('music'));
assert.ok(classify(find('Engelbart')).includes('tech'));
assert.deepStrictEqual(classify(find('Lech')), []);

// malformed payloads never throw and never invent items
assert.strictEqual(normalize(null, 'en').events.length, 0);
assert.strictEqual(normalize({ events: [{ year: 1, text: '' }, null, { year: 2 }] }, 'en').events.length, 0);

assert.strictEqual(dayArticleTitle('he', 12, 9), '9 בדצמבר');
assert.strictEqual(dayArticleTitle('en', 12, 9), 'December 9');
assert.strictEqual(t('he', 'itemsCount', { n: 5 }), '5 פריטים');
for (const l of ['he', 'en']) for (const k of ['highlights','events','israel','sports','games','film','music','tech','births','deaths','holidays','timeline']) {
  assert.notStrictEqual(t(l, 'tabs.' + k), 'tabs.' + k, l + ' tab ' + k);
}
console.log('unit tests passed');
