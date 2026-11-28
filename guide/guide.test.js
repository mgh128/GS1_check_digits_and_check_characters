/**
 * Audits of the generated developer guide and tests of its recipes.
 * Runs under `npm test` with Node alone.
 * @license Apache-2.0
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');
const out = join(root, 'app/public/developer-guide');
const html = readFileSync(join(out, 'index.html'), 'utf8');
const css = readFileSync(join(here, 'src/styles.css'), 'utf8');
const template = readFileSync(join(here, 'src/template.html'), 'utf8');
const appJs = readFileSync(join(here, 'src/app.js'), 'utf8');
const run = (file) => execFileSync(process.execPath, [join(here, file)], { encoding: 'utf8' });

test('the committed guide matches its sources', () => {
  execFileSync(process.execPath, [join(here, 'build.mjs'), '--check'], { encoding: 'utf8' });
});

test('the Vue template compiles without errors', () => {
  // The browser build decodes entities through a DOM element; this stands in for it.
  const named = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', middot: '·', minus: '−', times: '×', divide: '÷', ndash: '–', uarr: '↑', rarr: '→' };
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
  vm.runInContext(`${readFileSync(join(out, 'js/vue.global.prod.js'), 'utf8')}\nthis.Vue = Vue;`, context);
  const errors = [];
  const render = context.Vue.compile(template, { onError: (e) => errors.push(e.message), onWarn: (w) => errors.push(w.message) });
  assert.deepEqual(errors, []);
  assert.equal(typeof render, 'function');
});

test('the application script parses', () => {
  new vm.Script(appJs.replace(/\bimport\(/g, 'importShim('));
});

/* ---------- colour contrast ---------- */

function luminance(hex) {
  const h = hex.length === 4 ? hex.replace(/#(.)(.)(.)/, '#$1$1$2$2$3$3') : hex;
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
const rules = [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ selector: m[1].trim(), body: m[2] }));
const declared = (body, property) => (body.match(new RegExp(`(?:^|[;\\s])${property}\\s*:\\s*(#[0-9a-fA-F]{3,6})\\b`)) ?? [])[1];

test('every rule that sets both a text colour and a background reaches 4.5:1', () => {
  const failures = [];
  let checked = 0;
  for (const { selector, body } of rules) {
    const fg = declared(body, 'color');
    const bg = declared(body, 'background') ?? declared(body, 'background-color');
    if (!fg || !bg) continue;
    checked++;
    const ratio = contrast(fg, bg);
    if (ratio < 4.5) failures.push(`${selector}: ${fg} on ${bg} = ${ratio.toFixed(2)}`);
  }
  assert.ok(checked > 20, `only ${checked} pairings found`);
  assert.deepEqual(failures, []);
});

test('callouts, badges, table headers and primary controls reach 7:1', () => {
  const strict = /callout|status-badge|data-table th|\.btn|\.pill\.active|category-banner|nav-link\.active|^mark$|truncation/;
  const failures = [];
  for (const { selector, body } of rules) {
    if (!strict.test(selector) || /:disabled/.test(selector)) continue;
    const fg = declared(body, 'color');
    const bg = declared(body, 'background') ?? declared(body, 'background-color');
    if (fg && bg && contrast(fg, bg) < 7) failures.push(`${selector}: ${fg} on ${bg} = ${contrast(fg, bg).toFixed(2)}`);
  }
  assert.deepEqual(failures, []);
});

test('no mid-grey or pale text colours, and muted text is slate 700', () => {
  assert.doesNotMatch(css, /[^-]color\s*:\s*#(64748b|94a3b8|cbd5e1)/i);
  assert.match(css, /--gs1-text-muted:\s*#334155/);
  assert.doesNotMatch(html.replace(/<script[\s\S]*?<\/script>/g, ''), /style="[^"]*color:\s*#(64748b|94a3b8|cbd5e1)/i);
});

test('code blocks are white on black, in print too', () => {
  assert.match(css, /pre \{[^}]*background: #000000 !important; color: #ffffff !important/);
  assert.match(css, /@media print[\s\S]*print-color-adjust: exact/);
});

test('the header strip is white with dark blue text', () => {
  const header = rules.find((r) => r.selector === '.dev-header').body;
  assert.match(header, /background:\s*#ffffff/);
  assert.match(header, /color:\s*#002c6c/);
  assert.match(header, /border-bottom:\s*1px solid #c4d7ed/);
});

test('the content container is fluid', () => {
  const container = rules.find((r) => r.selector === '.content-container').body;
  assert.match(container, /width:\s*100%;\s*max-width:\s*100%/);
});

/* ---------- offline and markup integrity ---------- */

test('nothing is loaded from another host', () => {
  assert.doesNotMatch(html, /unpkg\.com|cdnjs\.cloudflare\.com|jsdelivr\.net|cdn\./i);
  const sources = [...html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(sources, ['js/vue.global.prod.js']);
  assert.doesNotMatch(html, /<link[^>]+href="https?:/);
  assert.doesNotMatch(html, /document\.write/);
});

test('script elements are balanced and nothing in the data can close one', () => {
  assert.equal((html.match(/<script/g) ?? []).length, (html.match(/<\/script/g) ?? []).length);
  assert.equal((html.match(/scrip`/g) ?? []).length, 0);
  const data = html.slice(html.indexOf('window.GUIDE_DATA = '), html.indexOf('</script>', html.indexOf('window.GUIDE_DATA = ')));
  assert.ok(!data.includes('<'), 'the inline data must not contain "<"');
});

test('required page furniture is present', () => {
  assert.match(html, /\[v-cloak\] \{ display: none !important; \}/);
  assert.match(html, /<div id="guide-app" v-cloak>/);
  assert.match(html, /<noscript>/);
  assert.match(html, /<meta name="description" content="[^"]{150,}"/);
  assert.match(html, /<link rel="manifest" href="data:application\/manifest\+json,/);
  assert.match(appJs, /serviceWorker\.register\('sw\.js'\)/);
  assert.match(appJs, /removeEventListener\('scroll', this\.handleScroll\)/);
  assert.match(appJs, /removeEventListener\('keydown', this\.handleGlobalKeydown\)/);
  for (const input of template.match(/<input[^>]*type="(?:text|search)"[^>]*>/g)) assert.match(input, /autocomplete="off"/);
});

test('no LaTeX notation in the page body', () => {
  const body = template + html.slice(html.indexOf('<body>'), html.indexOf('<div id="guide-app"'));
  assert.doesNotMatch(body, /\\\(|\\\)|\\\[|\\\]|\\times|\\cdot|\\frac|\\sum|\\le\b|\\ge\b|\$[^$\n]+\$/);
});

test('the sidebar lists sections in the order they appear in the page', () => {
  const navIds = [...appJs.slice(appJs.indexOf('var NAV = ['), appJs.indexOf('var PLAYGROUND_DEMOS')).matchAll(/\{ id: '([^']+)'/g)].map((m) => m[1]);
  assert.ok(navIds.length >= 30);
  const positions = navIds.map((id) => template.indexOf(` id="${id}"`));
  assert.ok(positions.every((p) => p !== -1), `missing: ${navIds.filter((_, i) => positions[i] === -1)}`);
  assert.deepEqual([...positions].sort((a, b) => a - b), positions);
  const groups = [...appJs.matchAll(/\{ group: '([^']+)'/g)].map((m) => m[1]);
  const banners = [...template.matchAll(/<div class="category-banner">([^<]+)<\/div>/g)].map((m) => m[1]);
  assert.deepEqual(banners, groups);
});

test('the guide and the calculator link to each other', () => {
  assert.ok((template.match(/href="\.\.\/"/g) ?? []).length >= 3, 'header, sidebar and footer links to the live tool');
  const app = readFileSync(join(root, 'app/src/App.vue'), 'utf8');
  assert.equal((app.match(/m\.developerGuideUrl/g) ?? []).length, 2, 'header and footer links to the guide');
  assert.match(readFileSync(join(root, 'app/src/messages.js'), 'utf8'), /developerGuideUrl: 'developer-guide\/index\.html'/);
});

test('privacy: no personal identifiers, names or machine paths in anything delivered', () => {
  const files = [
    ...readdirSync(out, { recursive: true }).map((f) => join(out, f)),
    ...readdirSync(here, { recursive: true }).map((f) => join(here, f)),
    join(root, 'app/public/user_guide.html'),
    join(root, 'app/public/user-guide-sw.js'),
  ].filter((f) => /\.(html|js|mjs|css|json)$/.test(f) && !f.endsWith('guide.test.js') && !f.endsWith('vue.global.prod.js'));
  const banned = ['mgh' + '128', '/Us' + 'ers/', '/ho' + 'me/', 'C:\\\\Us' + 'ers', 'Harr' + 'ison', 'Wil' + 'de'];
  // The only hosts the guides may name. Anything else, in a URL or written bare, fails.
  const allowedHosts = new Set(['ref.gs1.org', 'www.gs1.org', 'gs1.org', 'example.org', 'example.com', 'localhost', '127.0.0.1']);
  const inUrl = /(?:https?:)?\/\/([a-z0-9-]+(?:\.[a-z0-9-]+)+)/g;
  const bare = /(?<![\w.\/-])((?:[a-z0-9-]+\.)+(?:eu|com|org|net|io|dev|uk|de|info|me|co|app))(?![\w-])/g;
  for (const file of files) {
    const text = readFileSync(file, 'utf8').toLowerCase();
    for (const word of banned) assert.ok(!text.includes(word.toLowerCase()), `${file} contains ${word}`);
    for (const pattern of [inUrl, bare]) {
      for (const match of text.matchAll(pattern)) assert.ok(allowedHosts.has(match[1]), `${file} names the host ${match[1]}, which is not on the list of allowed hosts`);
    }
  }
});

/* ---------- recipes ---------- */

test('recipe: batch_check.mjs runs headless and reports each item', () => {
  const output = run('recipes/batch_check.mjs');
  assert.match(output, /'376104250021234560'\s*│ false │ '9'/);
  assert.match(output, /NOT_NUMERIC at 5/);
  assert.match(output, /BAD_LENGTH/);
  assert.match(output, /verifications in/);
});

test('recipe: wasm-wrapper.mjs', () => {
  assert.equal(run('recipes/wasm-wrapper.mjs'), '9\n6\n2K\ntrue NOT_NUMERIC 2\n');
});

test('recipe: wasm-by-hand.mjs', () => {
  assert.equal(run('recipes/wasm-by-hand.mjs'), "9\n9\n17\n2K\n-18 { ok: false, code: 'NOT_NUMERIC', position: 2 }\n6\n");
});

test('recipe: server.mjs answers 200, 400 and 404', async () => {
  const { server } = await import('./recipes/server.mjs');
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  try {
    const ok = await fetch(`${base}/verify?key=GRAI&value=4012345000016AB-12/x`);
    assert.equal(ok.status, 200);
    assert.deepEqual(await ok.json(), { key: 'GRAI', value: '4012345000016AB-12/x', valid: true, expected: '6', serial: 'AB-12/x' });
    const bad = await fetch(`${base}/verify?key=GLN&value=40123x`);
    assert.equal(bad.status, 400);
    assert.equal((await bad.json()).error, 'NOT_NUMERIC');
    assert.equal((await fetch(`${base}/nothing`)).status, 404);
  } finally {
    server.close();
  }
});
