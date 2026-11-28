/**
 * Checks on deploy/apache/htaccess, the Apache settings shipped with the site.
 * They guard the properties that keep the file safe to drop on a shared server:
 * a directive outside the FileInfo override class, or outside <IfModule>, turns
 * every page into a 500 error on a server that does not allow it.
 *
 * @license Apache-2.0
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const text = readFileSync(new URL('./apache/htaccess', import.meta.url), 'utf8');
const lines = text.split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#'));

// Directives usable in .htaccess with "AllowOverride FileInfo", and the module each needs (null: core).
const allowed = {
  AddDefaultCharset: null, FileETag: null,
  AddType: 'mod_mime.c', AddCharset: 'mod_mime.c',
  AddOutputFilterByType: 'mod_deflate.c',
  Header: 'mod_headers.c',
  SetEnvIf: 'mod_setenvif.c',
};

test('every directive is in the FileInfo class and inside the IfModule of its module', () => {
  const open = [];
  for (const line of lines) {
    let m;
    if ((m = line.match(/^<IfModule\s+(\S+)>$/))) { open.push(m[1]); continue; }
    if ((m = line.match(/^<FilesMatch\s/))) { open.push('FilesMatch'); continue; }
    if (/^<\/(IfModule|FilesMatch)>$/.test(line)) { open.pop(); continue; }
    const name = line.split(/\s+/)[0];
    assert.ok(name in allowed, `${name} is not on the list of FileInfo directives`);
    if (allowed[name]) assert.ok(open.includes(allowed[name]), `${name} must be inside <IfModule ${allowed[name]}>`);
  }
  assert.equal(open.length, 0, 'every block is closed');
});

test('WebAssembly is served as application/wasm and compressed', () => {
  assert.match(text, /^\s*AddType application\/wasm \.wasm$/m);
  assert.match(text, /AddOutputFilterByType DEFLATE .*application\/wasm/);
});

test('only files with a content hash in their name are cached for long', () => {
  const pattern = new RegExp(text.match(/SetEnvIf Request_URI "([^"]+)" gs1_immutable/)[1]);
  for (const hashed of ['/tools/x/assets/index-8AYtrWkI.js', '/assets/index-DCR3AnJq.css', '/assets/gs1-check-D3-1QTnL.wasm']) assert.ok(pattern.test(hashed), hashed);
  for (const plain of ['/tools/x/index.html', '/wasm/gs1-check.wasm', '/developer-guide/sw.js', '/user-guide-sw.js', '/js/gs1-check.js', '/styles/gs1-tool.css', '/assets/logo.js']) assert.ok(!pattern.test(plain), plain);
  assert.match(text, /^\s*Header set Cache-Control "no-cache"$/m);
});

test('the Content Security Policy allows what the pages need and nothing wider', () => {
  const csp = Object.fromEntries(text.match(/Content-Security-Policy "([^"]+)"/)[1].split(';').map((d) => { const [k, ...v] = d.trim().split(/\s+/); return [k, v]; }));
  assert.deepEqual(csp['default-src'], ["'self'"]);
  assert.ok(csp['script-src'].includes("'wasm-unsafe-eval'"));
  assert.ok(csp['style-src'].includes('https://ref.gs1.org'));
  assert.ok(csp['img-src'].includes('https://ref.gs1.org') && csp['img-src'].includes('data:'));
  assert.deepEqual(csp['connect-src'], ["'self'"]);
  assert.deepEqual(csp['object-src'], ["'none'"]);
  assert.deepEqual(csp['frame-ancestors'], ["'self'"]);
  for (const [name, values] of Object.entries(csp)) for (const v of values) assert.ok(!/^(\*|https?:)$/.test(v), `${name} must not allow every host`);
});

test('the other security headers are set', () => {
  for (const h of ['X-Content-Type-Options "nosniff"', 'Referrer-Policy', 'X-Frame-Options "SAMEORIGIN"', 'Permissions-Policy']) assert.ok(text.includes(`Header always set ${h}`), h);
});
