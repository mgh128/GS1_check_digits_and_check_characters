/**
 * Audits of the generated user guide (app/public/user_guide.html).
 * Runs under `npm test` with Node alone. The developer guide's audits are in guide.test.js;
 * the up-to-date check and the privacy check there cover the user guide too.
 * @license Apache-2.0
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const read = (path) => readFileSync(join(root, path), 'utf8');
const html = read('app/public/user_guide.html');
const template = read('guide/user/template.html');
const components = read('guide/user/components.html');
const appJs = read('guide/user/app.js');
const css = read('guide/user/styles.css');
const worker = read('app/public/user-guide-sw.js');
const data = JSON.parse(html.slice(html.indexOf('window.GUIDE_DATA = ') + 20, html.indexOf(';\n</script>', html.indexOf('window.GUIDE_DATA = '))));
const prose = `${template}\n${components}\n${appJs}`;

/* ---------- it compiles ---------- */

test('user guide: the page template and both component templates compile', () => {
  const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", middot: '·', hellip: '…', uarr: '↑', rarr: '→', larr: '←' };
  const decode = (raw) => raw.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (whole, name) => {
    if (name[0] === '#') return String.fromCodePoint(name[1].toLowerCase() === 'x' ? parseInt(name.slice(2), 16) : Number(name.slice(1)));
    assert.ok(name in named, `entity &${name}; is not known to the test`);
    return named[name];
  });
  const element = {
    set innerHTML(value) { this.raw = value; },
    get textContent() { return decode(this.raw); },
    get children() { return [{ getAttribute: () => decode(this.raw.slice('<div foo="'.length, -2)) }]; },
  };
  const context = { console, window: {}, document: { createElement: () => element } };
  vm.createContext(context);
  vm.runInContext(`${read('app/public/developer-guide/js/vue.global.prod.js')}\nthis.Vue = Vue;`, context);
  const parts = [template, ...[...components.matchAll(/<script type="text\/x-template" id="[^"]+">([\s\S]*?)<\/script>/g)].map((m) => m[1])];
  assert.equal(parts.length, 3);
  for (const part of parts) {
    const errors = [];
    const render = context.Vue.compile(part, { onError: (e) => errors.push(e.message), onWarn: (w) => errors.push(w.message) });
    assert.deepEqual(errors, []);
    assert.equal(typeof render, 'function');
  }
});

test('user guide: the application script parses, uses the Options API and cleans up its listeners', () => {
  new vm.Script(appJs.replace(/\bimport\(/g, 'importShim('));
  assert.doesNotMatch(appJs, /\bsetup\s*\(|\bref\(|\breactive\(/);
  assert.match(appJs, /removeEventListener\('scroll', this\.handleScroll\)/);
  assert.match(appJs, /removeEventListener\('keydown', this\.handleGlobalKeydown\)/);
  assert.match(appJs, /this\.observer\.disconnect\(\)/);
  assert.match(appJs, /rootMargin: '-20% 0px -70% 0px'/);
});

/* ---------- structure the skill asks for ---------- */

test('user guide: sections are present, in order, and match the sidebar', () => {
  const block = appJs.slice(appJs.indexOf('var SECTIONS = ['), appJs.indexOf('];', appJs.indexOf('var SECTIONS = [')));
  const ids = [...block.matchAll(/\{ id: '([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(ids, ['quick-start', 'purpose', 'getting-started', 'core-features', 'advanced', 'try-it', 'faq', 'reference']);
  const positions = ids.map((id) => template.indexOf(`<section id="${id}"`));
  assert.ok(positions.every((p) => p !== -1));
  assert.deepEqual([...positions].sort((a, b) => a - b), positions);
  for (const id of ids) assert.ok(template.includes(`<section-nav current="${id}"`), `${id} has previous and next links`);
  // Each one is named after its section, so that the eight navigation landmarks can be told apart.
  assert.match(components, /<nav class="section-nav no-print" :aria-label="'Guide navigation, from ' \+ title">/);
});

test('user guide: getting started has five to seven steps, each one short action with an expected result', () => {
  const block = appJs.slice(appJs.indexOf('var GETTING_STARTED = ['), appJs.indexOf('var SECTIONS'));
  const steps = [...block.matchAll(/\{ html: '((?:[^'\\]|\\.)*)', shot: '([^']*)', expected: '((?:[^'\\]|\\.)*)' \}/g)];
  assert.ok(steps.length >= 5 && steps.length <= 7, `${steps.length} steps`);
  for (const [, action, , expected] of steps) {
    const sentence = action.replace(/<[^>]+>/g, '').split('. ')[0];
    assert.ok(sentence.split(/\s+/).length <= 20, `step is longer than 20 words: ${sentence}`);
    assert.ok(expected.length > 10);
  }
  assert.match(template, /Step \{\{ i \+ 1 \}\} of \{\{ gettingStarted\.length \}\}/);
  assert.match(template, /What's next\?/);
});

test('user guide: every feature step is at most 20 words', () => {
  const block = appJs.slice(appJs.indexOf('var FEATURES = ['), appJs.indexOf('var TIPS'));
  const steps = [...block.matchAll(/\{ html: '((?:[^'\\]|\\.)*)'(?:, shot: '[^']*')? \}/g)].map((m) => m[1].replace(/<[^>]+>/g, ''));
  assert.ok(steps.length >= 20);
  for (const step of steps) for (const sentence of step.split(/(?<=\.) /)) assert.ok(sentence.split(/\s+/).length <= 20, `longer than 20 words: ${sentence}`);
});

test('user guide: the FAQ covers the five categories', () => {
  const categories = new Set([...appJs.matchAll(/category: '([^']+)'/g)].map((m) => m[1]));
  assert.deepEqual([...categories], ['Input errors', 'Unexpected results', 'Feature discovery', 'Offline usage', 'Data sources']);
});

test('user guide: the demo is labelled as simplified and links to the full tool and the developer playground', () => {
  assert.match(template, /This is a simplified demo — visit the full tool for all features/);
  assert.match(template, /<a class="btn" href="\.\/"[^>]*>Open Full Tool &rarr;<\/a>/);
  assert.match(template, /href="developer-guide\/index\.html#live-playground"/);
  assert.match(read('guide/src/template.html'), / id="live-playground"/);
  assert.match(read('guide/src/template.html'), / id="headless-batch"/);
});

/* ---------- screenshots and annotations ---------- */

test('user guide: every screenshot has alt text, a caption and numbered annotations inside the picture', () => {
  const names = Object.keys(data.shots);
  assert.ok(names.length >= 12);
  for (const name of names) {
    const shot = data.shots[name];
    assert.ok(shot.src.startsWith('data:image/png;base64,'), name);
    assert.ok(shot.alt.length >= 30, `${name} needs descriptive alt text`);
    assert.ok(shot.caption.length > 5, name);
    assert.ok(shot.annotations.length >= 1, name);
    shot.annotations.forEach((a, i) => {
      assert.equal(a.label, i + 1, name);
      assert.ok(a.desc.length > 5, name);
      for (const v of [a.xPct, a.yPct, a.box.xPct, a.box.yPct]) assert.ok(v >= 0 && v <= 100, `${name} marker ${a.label} is outside the picture`);
    });
  }
  // Every screenshot is used, and every one used exists.
  const used = new Set([...appJs.matchAll(/'(\d\d_[a-z_0-9]+)'/g)].map((m) => m[1]).concat([...template.matchAll(/name="(\d\d_[a-z_0-9]+)"/g)].map((m) => m[1])));
  assert.deepEqual([...used].sort(), names.sort());
  for (const img of prose.match(/<img[^>]*>/g)) assert.match(img, /\s:?alt="[^"]+"/);
});

test('user guide: annotation overlays and the lightbox follow the specified design', () => {
  const circle = css.match(/\.ann-circle \{[^}]*\}/)[0];
  assert.match(circle, /width: 28px; height: 28px/);
  assert.match(circle, /background: #f26334; color: #ffffff; border: 2px solid #ffffff; box-shadow: 0 2px 6px rgba\(0, 0, 0, 0\.3\)/);
  assert.match(css, /\.ann-box \{[^}]*border: 2px dashed #002c6c; background: rgba\(0, 44, 108, 0\.08\)/);
  assert.match(css, /\.callout\.tip \{ background: #f0fdf4; border-left-color: #0284c7; color: #0c4a6e/);
  assert.match(template, /role="dialog" aria-modal="true"/);
  assert.match(appJs, /event\.key === 'Escape'\) \{ event\.preventDefault\(\); this\.closeLightbox\(\)/);
  assert.match(appJs, /ArrowRight/);
  assert.match(appJs, /ArrowLeft/);
  assert.match(template, /class="lightbox" @click\.self="closeLightbox"/);
  assert.match(css, /@media print \{[\s\S]*\.lightbox[^{]*\{ display: none !important; \}/);
});

/* ---------- colour ---------- */

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test('user guide: its own colour pairings reach 7:1', () => {
  const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), body: m[2] }));
  const declared = (body, property) => (body.match(new RegExp(`(?:^|[;\\s])${property}\\s*:\\s*(#[0-9a-fA-F]{6})\\b`)) ?? [])[1];
  let checked = 0;
  for (const { selector, body } of rules) {
    // The marker colours are fixed by the house style. The marker is decorative (aria-hidden);
    // the same number is repeated in the list under the picture, in white on dark brown.
    if (selector === '.ann-circle') continue;
    const fg = declared(body, 'color');
    const bg = declared(body, 'background');
    if (!fg || !bg) continue;
    checked++;
    assert.ok(contrast(fg, bg) >= 7, `${selector}: ${fg} on ${bg} = ${contrast(fg, bg).toFixed(2)}`);
  }
  assert.ok(checked >= 8, `only ${checked} pairings found`);
  assert.doesNotMatch(css, /[^-]color\s*:\s*#(64748b|94a3b8|cbd5e1)/i);
});

/* ---------- offline, markup and wording ---------- */

test('user guide: nothing is loaded from another host, and scripts are balanced', () => {
  assert.doesNotMatch(html, /unpkg\.com|cdnjs\.cloudflare\.com|jsdelivr\.net|cdn\./i);
  assert.deepEqual([...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]), ['developer-guide/js/vue.global.prod.js']);
  assert.doesNotMatch(html, /<link[^>]+href="https?:/);
  assert.doesNotMatch(html, /<img[^>]+src="https?:/);
  assert.equal((html.match(/<script/g) ?? []).length, (html.match(/<\/script/g) ?? []).length);
  const inline = html.slice(html.indexOf('window.GUIDE_DATA = '), html.indexOf('</script>', html.indexOf('window.GUIDE_DATA = ')));
  assert.ok(!inline.includes('<'), 'the inline data must not contain "<"');
});

test('user guide: required page furniture is present', () => {
  assert.match(html, /<div id="guide-app" v-cloak>/);
  assert.match(html, /\[v-cloak\] \{ display: none !important; \}/);
  assert.match(html, /<noscript>/);
  assert.match(html, /<meta name="description" content="[^"]{150,}"/);
  assert.match(html, /<link rel="manifest" href="data:application\/manifest\+json,/);
  assert.match(html, /<html lang="en">/);
  assert.match(appJs, /serviceWorker\.register\('user-guide-sw\.js'\)/);
  for (const input of template.match(/<input[^>]*type="(?:text|search)"[^>]*>/g)) assert.match(input, /autocomplete="off"/);
  assert.match(template, /aria-label="Table of contents"/);
  assert.match(template, /role="searchbox"/);
  assert.match(template, /aria-label="Back to top"/);
});

test('user guide: its service worker answers only for the guide\'s own files', () => {
  // The worker's scope includes the calculator, which must keep loading from the network.
  assert.match(worker, /const ASSETS = \["\.\/user_guide\.html","\.\/developer-guide\/js\/vue\.global\.prod\.js","\.\/developer-guide\/js\/gs1-check\.js","\.\/developer-guide\/js\/gs1-keys\.js"\];/);
  assert.match(worker, /if \(url\.origin !== self\.location\.origin \|\| !OWN\.has\(url\.pathname\)\) return;/);
  assert.doesNotMatch(worker, /__[A-Z_]+__/);
});

test('user guide: GS1 is always in capitals, and there is no LaTeX or developer jargon in the prose', () => {
  const visible = prose.replace(/https?:\/\/[^\s"']+/g, '').replace(/<a [^>]*>/g, '');
  assert.doesNotMatch(visible, /\bgs1\b(?![-.])|\bGs1\b(?!CheckError)/);
  assert.doesNotMatch(template, /\\\(|\\\)|\\times|\\frac|\$[^$\n]+\$/);
  const words = (template + appJs.slice(appJs.indexOf('var FEATURES'), appJs.indexOf('var SECTIONS'))).replace(/<[^>]+>/g, ' ');
  assert.doesNotMatch(words, /\b(API|npm|modulo|regex|JSON|repository|Gs1CheckError|function|runtime)\b/);
});

/* ---------- cross-links ---------- */

test('user guide, calculator and developer guide all link to each other', () => {
  assert.ok((template.match(/href="\.\/"/g) ?? []).length >= 4, 'user guide links to the live tool');
  assert.ok((template.match(/href="developer-guide\/index\.html"/g) ?? []).length >= 4, 'user guide links to the developer guide');
  const app = read('app/src/App.vue');
  assert.equal((app.match(/m\.userGuideUrl/g) ?? []).length, 2, 'calculator header and footer link to the user guide');
  assert.match(read('app/src/messages.js'), /userGuideUrl: 'user_guide\.html'/);
  assert.ok((read('guide/src/template.html').match(/href="\.\.\/user_guide\.html"/g) ?? []).length >= 3, 'developer guide links to the user guide');
  // In-page links point at ids that exist.
  const ids = new Set([...template.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]).concat([...appJs.matchAll(/id: '([^']+)'/g)].map((m) => m[1])));
  for (const [, id] of prose.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.has(id), `#${id} does not exist`);
  for (const [, id] of template.matchAll(/go\('([^']+)'\)/g)) assert.ok(ids.has(id), `#${id} does not exist`);
});
