/**
 * Assembles the static site that GitHub Pages serves into _site/.
 *
 *   npm run app:install
 *   npm run app:build
 *   npm run pages:build
 *
 * Layout of the site:
 *
 *   /                    the calculator (app/dist), with user_guide.html and developer-guide/
 *   /wasm/demo/          the WebAssembly demo page
 *   /wasm/, /js/, /vectors/   the files the demo page loads, at the paths it expects
 *
 * Every URL in the build is relative, so the site works under any path. One
 * thing in the pages assumes ref.gs1.org and is adjusted here for other hosts:
 * the link to that site's own stylesheet, /styles/base.css, is dropped, so that
 * the pages do not make a request that can only fail.
 *
 * @license Apache-2.0
 */
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const site = join(root, '_site');
const dist = join(root, 'app/dist');

if (!existsSync(join(dist, 'index.html'))) {
  console.error('app/dist is missing. Run "npm run app:install" and "npm run app:build" first.');
  process.exit(1);
}

rmSync(site, { recursive: true, force: true });
cpSync(dist, site, { recursive: true });

for (const file of [
  'wasm/demo/index.html',
  'wasm/demo/demo.css',
  'wasm/demo/demo.js',
  'wasm/gs1-check-wasm.js',
  'wasm/gs1-check.wasm',
  'js/gs1-check.js',
  'js/gs1-keys.js',
  'vectors/test-vectors.json',
]) {
  mkdirSync(dirname(join(site, file)), { recursive: true });
  cpSync(join(root, file), join(site, file));
}

/** Replace `from` with `to` exactly once in a file of the site, or stop: the page has changed. */
function replaceOnce(file, from, to) {
  const path = join(site, file);
  const text = readFileSync(path, 'utf8');
  if (text.split(from).length !== 2) {
    console.error(`${file}: expected exactly one "${from}". Update scripts/build-pages.mjs.`);
    process.exit(1);
  }
  writeFileSync(path, text.replace(from, () => to));
}

for (const page of ['index.html', 'wasm/demo/index.html']) {
  replaceOnce(page, '  <link href="/styles/base.css" rel="stylesheet">\n', '');
}

console.log(`Site assembled in _site/: calculator, user guide, developer guide and WebAssembly demo.`);
