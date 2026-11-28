/**
 * Assembles the static site into _site/, for GitHub Pages or for a web server.
 *
 *   npm run app:install
 *   npm run app:build
 *   npm run pages:build       for GitHub Pages
 *   npm run apache:build      the same site plus .htaccess, for an Apache 2.x server
 *
 * Layout of the site:
 *
 *   /                    the calculator (app/dist), with user_guide.html and developer-guide/
 *   /wasm/demo/          the WebAssembly demo page
 *   /wasm/, /js/, /vectors/, /styles/   the files the demo page loads, at the paths it expects
 *
 * Every URL in the build is relative, so the site works under any path. The
 * only absolute URLs are to ref.gs1.org, for the GS1 stylesheet and logo.
 *
 * @license Apache-2.0
 */
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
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
  'styles/gs1-base-fallback.css',
  'styles/gs1-tool.css',
]) {
  mkdirSync(dirname(join(site, file)), { recursive: true });
  cpSync(join(root, file), join(site, file));
}

// With --apache, add the server settings (media type for WebAssembly, caching,
// compression, security headers). See deploy/apache/README.md.
const apache = process.argv.includes('--apache');
if (apache) cpSync(join(root, 'deploy/apache/htaccess'), join(site, '.htaccess'));

console.log(`Site assembled in _site/: calculator, user guide, developer guide and WebAssembly demo${apache ? ', with .htaccess for Apache' : ''}.`);
