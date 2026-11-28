/**
 * Checks on the shared stylesheets and on how the pages load them.
 * Runs under `npm test` with Node alone.
 * @license Apache-2.0
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(root, path), 'utf8');
const fallback = read('styles/gs1-base-fallback.css');
const tool = read('styles/gs1-tool.css');
const appCss = read('app/src/styles.css');
const demoCss = read('wasm/demo/demo.css');
const appHtml = read('app/index.html');
const demoHtml = read('wasm/demo/index.html');
const appVue = read('app/src/App.vue');

const palette = Object.fromEntries([...fallback.matchAll(/(--gs1-color-[\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
const own = Object.fromEntries([...tool.matchAll(/(--tool-[\w-]+):\s*var\((--gs1-color-[\w-]+)\)/g)].map((m) => [m[1], palette[m[2]]]));
const colour = (name) => palette[name] ?? own[name] ?? (/^#[0-9a-f]{6}$/i.test(name) ? name : assert.fail(`unknown colour ${name}`));

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [hi, lo] = [luminance(colour(a)), luminance(colour(b))].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test('styles: the fallback is one cascade layer that loads nothing itself', () => {
  const body = fallback.replace(/\/\*[\s\S]*?\*\//, '').trim();
  assert.ok(body.startsWith('@layer gs1-fallback {'), 'everything is inside the layer');
  assert.ok(body.endsWith('}'));
  assert.doesNotMatch(body, /@import|url\(/, 'no font, palette or image is fetched by the fallback');
  assert.ok(Object.keys(palette).length > 80, 'the palette is inlined');
});

test('styles: every palette colour the pages use is defined by the fallback', () => {
  const used = new Set([...`${tool}\n${appCss}\n${demoCss}`.matchAll(/var\((--gs1-color-[\w-]+)/g)].map((m) => m[1]));
  assert.ok(used.size >= 10);
  for (const name of used) assert.ok(name in palette, `${name} is not in the fallback palette`);
  // Variables must not carry literal fallbacks that could drift from the palette.
  assert.doesNotMatch(`${tool}\n${appCss}\n${demoCss}`, /var\(--gs1-color-[\w-]+\s*,/);
});

test('styles: both pages link the stylesheet hosted on ref.gs1.org before their own', () => {
  const hosted = '<link href="https://ref.gs1.org/styles/base.css" rel="stylesheet">';
  assert.ok(appHtml.includes(hosted));
  assert.ok(demoHtml.includes(hosted));
  const order = ['https://ref.gs1.org/styles/base.css', '../../styles/gs1-base-fallback.css', '../../styles/gs1-tool.css', 'demo.css'].map((href) => demoHtml.indexOf(`href="${href}"`));
  assert.ok(order.every((p) => p !== -1));
  assert.deepEqual([...order].sort((a, b) => a - b), order);
  const main = read('app/src/main.js');
  const imports = ["'../../styles/gs1-base-fallback.css'", "'../../styles/gs1-tool.css'", "'./styles.css'"].map((name) => main.indexOf(name));
  assert.ok(imports.every((p) => p !== -1));
  assert.deepEqual([...imports].sort((a, b) => a - b), imports);
});

test('styles: text and control colours meet WCAG 2.2 level AA', () => {
  const text = [
    ['--gs1-color-ui-8', '--gs1-color-ui-1', 'body text on the page'],
    ['--gs1-color-ui-7', '--gs1-color-ui-1', 'intro, footer and strapline on the page'],
    ['--gs1-color-ui-7', '#ffffff', 'hints on a card'],
    ['--gs1-color-ui-7', '--gs1-color-ui-2', 'hints in the result panel'],
    ['--tool-link', '--gs1-color-ui-1', 'links on the page'],
    ['--tool-link', '#ffffff', 'links on a card'],
    ['--gs1-color-blue', '#ffffff', 'labels, buttons and headings on a card'],
    ['--gs1-color-blue', '--gs1-color-ui-2', 'headings and values in the result panel'],
    ['#ffffff', '--gs1-color-blue', 'button hover, table headings and the skip link'],
    ['#ffffff', '--gs1-color-orange-accessible', 'title and subtitle on the banner'],
    ['--tool-bad-dark', '--tool-bad-tint', 'the Not valid verdict'],
    ['--tool-bad-dark', '#ffffff', 'error messages'],
    ['--gs1-color-forest-accessible-dark-2', '--tool-ok-tint', 'the Valid verdict'],
    ['--tool-ok', '#ffffff', 'matching results'],
  ];
  for (const [fg, bg, what] of text) assert.ok(contrast(fg, bg) >= 4.5, `${what}: ${contrast(fg, bg).toFixed(2)}:1`);
  const nonText = [
    ['--tool-control-border', '#ffffff', 'the border of inputs and selects'],
    ['--gs1-color-blue', '--gs1-color-ui-1', 'the focus outline on the page'],
    ['--gs1-color-blue', '#ffffff', 'the focus outline on a card'],
  ];
  for (const [fg, bg, what] of nonText) assert.ok(contrast(fg, bg) >= 3, `${what}: ${contrast(fg, bg).toFixed(2)}:1`);
  assert.match(tool, /#headerBlock \{[^}]*background-color: var\(--gs1-color-orange-accessible\)/);
});

test('styles: the shared rules are mobile first and respect user preferences', () => {
  for (const [name, css] of [['gs1-tool.css', tool], ['app styles.css', appCss], ['demo.css', demoCss]]) {
    assert.doesNotMatch(css, /@media[^{]*max-width/, `${name} must add to the narrow layout with min-width queries`);
  }
  assert.match(tool, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(tool, /@media \(forced-colors: active\)/);
  assert.match(tool, /@media print/);
  assert.match(tool, /:focus-visible \{\s*outline: 3px solid var\(--gs1-color-blue\)/);
  for (const rule of ['.icon-btn {', 'select, input[type="text"] {', 'button.secondary, .btn-secondary {']) {
    const body = tool.slice(tool.indexOf(rule), tool.indexOf('}', tool.indexOf(rule)));
    assert.match(body, /min-height: 44px/, `${rule} is a 44-pixel touch target`);
  }
  assert.match(appCss, /\.radio \{[^}]*min-height: 44px/);
});

test('styles: each page has the landmarks, skip link and single h1 that the shell expects', () => {
  for (const [name, html] of [['calculator', appVue], ['WebAssembly demo', demoHtml]]) {
    assert.match(html, /<a class="skip-link" href="#main">/, `${name}: skip link`);
    assert.match(html, /<main id="main" class="app-main" tabindex="-1">/, `${name}: main landmark that the skip link can focus`);
    assert.equal((html.match(/<h1[\s>]/g) ?? []).length, 1, `${name}: one h1`);
    assert.match(html, /<div id="corporateHead">[\s\S]*<div id="headerBlock">\s*<h1 id="title">/, `${name}: ref.gs1.org header structure`);
    assert.match(html, /<footer class="gs1-footer">/, `${name}: footer`);
    assert.match(html, /<img[^>]*id="logo"[^>]*alt="|<img[^>]*id="logo"[^>]*:alt="/, `${name}: logo has alt text`);
  }
  assert.match(appHtml, /<html lang="en">/);
  assert.match(appHtml, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
  assert.match(demoHtml, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
  assert.doesNotMatch(appHtml + demoHtml, /user-scalable=no|maximum-scale/);
});
