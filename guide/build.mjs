/**
 * Builds the developer guide into app/public/developer-guide/.
 *
 *   node guide/build.mjs           write the guide
 *   node guide/build.mjs --check   exit 1 if the committed guide is out of date
 *
 * The guide is one HTML file assembled from guide/src/ (styles, template and
 * Vue options). Everything that could drift from the code is generated here
 * from the sources: the method index with its line ranges, the lookup tables,
 * the key definitions, the test vectors and the file inventory. The engine
 * files the guide runs live are copied next to it, so the folder is
 * self-contained and works offline.
 *
 * @license Apache-2.0
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import * as gs1 from '../js/gs1-check.js';
import { GS1_KEYS } from '../js/gs1-keys.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'app/public/developer-guide');
const check = process.argv.includes('--check');
const read = (path) => readFileSync(join(root, path));
const text = (path) => read(path).toString('utf8');

/* ------------------------------------------------------------------ */
/* Method index                                                       */
/* ------------------------------------------------------------------ */

/** Index of the line that closes the brace opened on or after `start`. */
function blockEnd(lines, start) {
  let depth = 0;
  let seen = false;
  for (let i = start; i < lines.length; i++) {
    for (const ch of lines[i]) {
      if (ch === '{') { depth++; seen = true; } else if (ch === '}') depth--;
    }
    if (seen && depth === 0) return i;
  }
  return start;
}

/** Split a JSDoc block into summary, params and returns. */
function parseJsDoc(block) {
  const body = block
    .map((l) => l.replace(/^\s*\/?\*+\/?\s?/, '').replace(/\*\/\s*$/, ''))
    .join('\n')
    .trim();
  const [summary, ...tags] = body.split(/\n(?=@)/);
  const doc = { summary: summary.startsWith('@') ? '' : summary.replace(/\s*\n\s*/g, ' '), params: [], returns: '' };
  for (const tag of summary.startsWith('@') ? [summary, ...tags] : tags) {
    const flat = tag.replace(/\s*\n\s*/g, ' ');
    let m = flat.match(/^@param\s+\{(.+?)\}\s+(\[?[\w.]+(?:\s*=\s*[^\]]+)?\]?)\s*(.*)$/);
    if (m) { doc.params.push({ type: m[1], name: m[2], description: m[3] }); continue; }
    m = flat.match(/^@returns?\s+\{(.+?)\}\s*(.*)$/);
    if (m) doc.returns = m[2] ? `${m[1]}: ${m[2]}` : m[1];
  }
  return doc;
}

function javascriptMethods(file, categorise) {
  const lines = text(file).split('\n');
  const found = [];
  lines.forEach((line, i) => {
    const m = line.match(/^(export\s+)?(async\s+)?function\s+(\w+)\s*\((.*)\)\s*\{/) || line.match(/^(export\s+)()class\s+(\w+)()/);
    if (!m) return;
    const isClass = /class/.test(line);
    let docStart = i;
    if (lines[i - 1]?.trim() === '*/') {
      docStart = i - 1;
      while (docStart > 0 && !lines[docStart].trim().startsWith('/**')) docStart--;
    }
    const end = blockEnd(lines, i);
    const doc = docStart < i ? parseJsDoc(lines.slice(docStart, i)) : { summary: '', params: [], returns: '' };
    const exported = !!m[1];
    found.push({
      name: m[3],
      file,
      start: i + 1,
      end: end + 1,
      signature: isClass ? line.replace(/\s*\{\s*$/, '').replace(/^export\s+/, '') : `${m[2] ? 'async ' : ''}${m[3]}(${m[4]})`,
      scope: isClass ? 'Exported class' : exported ? (m[2] ? 'Exported async function' : 'Exported function') : 'Internal function',
      category: categorise(m[3], exported),
      ...doc,
      source: lines.slice(i, end + 1).join('\n'),
    });
  });
  return found;
}

function rustMethods(file) {
  const all = text(file).split('\n');
  const cut = all.findIndex((l) => l.includes('#[cfg(test)]'));
  const lines = cut === -1 ? all : all.slice(0, cut);
  const found = [];
  lines.forEach((line, i) => {
    const m = line.match(/^\s*(pub\s+)?(extern\s+"C"\s+)?fn\s+(\w+)\s*\((.*)\)\s*(->\s*(.+?))?\s*\{/);
    if (!m) return;
    let docStart = i;
    while (docStart > 0 && /^\s*(\/\/\/|#\[)/.test(lines[docStart - 1])) docStart--;
    const summary = lines
      .slice(docStart, i)
      .filter((l) => l.trim().startsWith('///'))
      .map((l) => l.trim().replace(/^\/\/\/\s?/, ''))
      .join(' ')
      .trim();
    const end = blockEnd(lines, i);
    found.push({
      name: m[3],
      file,
      start: i + 1,
      end: end + 1,
      signature: line.trim().replace(/\s*\{\s*$/, ''),
      scope: m[2] ? 'WebAssembly export' : m[1] ? 'Public Rust function' : 'Internal Rust function',
      category: m[2] ? 'WebAssembly exports' : 'Rust library',
      summary,
      params: [],
      returns: m[6] ?? '',
      source: lines.slice(i, end + 1).join('\n'),
    });
  });
  return found;
}

const methods = [
  ...javascriptMethods('js/gs1-check.js', (name, exported) => (!exported ? 'Validation helpers' : name.startsWith('explain') ? 'Step traces' : 'Public API')),
  ...javascriptMethods('js/gs1-keys.js', (name, exported) => (exported ? 'Key presets' : 'Validation helpers')),
  ...javascriptMethods('wasm/gs1-check-wasm.js', () => 'WebAssembly wrapper'),
  ...rustMethods('wasm/src/lib.rs'),
  ...javascriptMethods('app/src/compute.js', () => 'App logic'),
].map((m) => ({ ...m, id: `fn-${m.file.replace(/[^a-z0-9]+/gi, '-')}-${m.name}` }));

/* ------------------------------------------------------------------ */
/* File inventory                                                     */
/* ------------------------------------------------------------------ */

const inventory = [
  ['js/gs1-check.js', 'Engine. Every section 7.9 calculation, the explain traces, the lookup tables and Gs1CheckError.', 'Browser main thread, Web Worker, Node, Deno, Bun'],
  ['js/gs1-keys.js', 'Key presets. Locates the check digit or pair inside each GS1 key and validates its structure.', 'Same as the engine'],
  ['js/gs1-check.test.js', 'Engine tests, driven by the shared vectors.', 'node --test'],
  ['js/gs1-keys.test.js', 'Key preset tests.', 'node --test'],
  ['vectors/test-vectors.json', 'Shared test vectors: the worked examples printed in section 7.9 plus derived edge cases.', 'Read by every test suite and by this guide'],
  ['wasm/src/lib.rs', 'Rust source of the WebAssembly module, also usable as a plain Rust library.', 'cargo, rustc'],
  ['wasm/gs1-check.wasm', 'Compiled module. No imports, raw exports, one 4096-byte input buffer.', 'Any WebAssembly host'],
  ['wasm/gs1-check-wasm.js', 'Wrapper that gives the module the same API and errors as the engine.', 'Browser, Web Worker, Node'],
  ['wasm/gs1-check-wasm.test.js', 'Differential tests: wrapper against engine, exhaustive for price fields, random elsewhere.', 'node --test'],
  ['wasm/demo/index.html', 'Demo page that calls the module by hand and runs the vectors.', 'Browser over HTTP'],
  ['app/src/App.vue', 'Root component of the calculator: state, backend choice, error text.', 'Browser (Vite build)'],
  ['app/src/compute.js', 'All calculator logic that is not presentation: presets, evaluate, trace, tidy.', 'Browser, Vitest'],
  ['app/src/messages.js', 'Every piece of interface text.', 'Browser, Vitest'],
  ['app/src/backends/js.js', 'Backend object that calls the engine.', 'Browser'],
  ['app/src/backends/wasm.js', 'Backend object that loads the WebAssembly module on first use.', 'Browser'],
  ['app/src/components/CalculatorForm.vue', 'Preset, mode, value and serial inputs.', 'Browser'],
  ['app/src/components/BackendSwitch.vue', 'JavaScript, WebAssembly or both.', 'Browser'],
  ['app/src/components/ResultPanel.vue', 'Check, complete value, verdict and comparison.', 'Browser'],
  ['app/src/components/ExplainAccordion.vue', 'Collapsible explanation; picks the explainer for the calculation.', 'Browser'],
  ['app/src/components/ExplainStandard.vue', 'Section 7.9.1 working, as in Table 7-9.', 'Browser'],
  ['app/src/components/ExplainPriceWeight.vue', 'Sections 7.9.3 and 7.9.4 working, with the factor tables.', 'Browser'],
  ['app/src/components/ExplainCheckCharacters.vue', 'Section 7.9.5 working, as in Figure 7-15.', 'Browser'],
  ['app/src/styles.css', 'Calculator stylesheet in the ref.gs1.org palette.', 'Browser'],
  ['guide/build.mjs', 'Generates this guide and its method index from the sources.', 'Node'],
  ['docs/errata-section-7.9.md', 'Loose wordings found in section 7.9. None changes a result.', 'Reference'],
].map(([path, role, context]) => {
  const bytes = read(path);
  const isText = !path.endsWith('.wasm');
  return { path, role, context, bytes: bytes.length, lines: isText ? bytes.toString('utf8').split('\n').length - 1 : null };
});

/* ------------------------------------------------------------------ */
/* Screenshots                                                        */
/* ------------------------------------------------------------------ */

const shotDir = join(root, 'guide/screenshots');
const screenshots = {};
if (existsSync(shotDir)) {
  for (const name of readdirSync(shotDir).filter((n) => n.endsWith('.png')).sort()) {
    screenshots[name.replace(/\.png$/, '')] = `data:image/png;base64,${readFileSync(join(shotDir, name)).toString('base64')}`;
  }
}

/* ------------------------------------------------------------------ */
/* Assemble                                                           */
/* ------------------------------------------------------------------ */

const vuePath = join(root, 'app/node_modules/vue/dist/vue.global.prod.js');
const vendoredVue = join(out, 'js/vue.global.prod.js');
// CI's plain Node jobs do not install the app's dependencies; the vendored copy is then the reference.
const vue = existsSync(vuePath) ? readFileSync(vuePath) : readFileSync(vendoredVue);
const vueVersion = (vue.toString('utf8').match(/vue v([\d.]+)/) ?? [])[1] ?? 'unknown';

/* Recipes are real, runnable files in guide/recipes. For display, their imports are shown relative to the project root. */
const recipes = {};
for (const name of readdirSync(join(root, 'guide/recipes')).sort()) {
  recipes[name] = text(`guide/recipes/${name}`).replaceAll('../../', './').trimEnd();
}

const lock = JSON.parse(text('app/package-lock.json')).packages;
const locked = (name) => lock[`node_modules/${name}`]?.version ?? 'unknown';
const versions = {
  vue: vueVersion,
  vite: locked('vite'),
  pluginVue: locked('@vitejs/plugin-vue'),
  vitest: locked('vitest'),
  testUtils: locked('@vue/test-utils'),
  happyDom: locked('happy-dom'),
  rust: (text('rust-toolchain.toml').match(/channel\s*=\s*"([^"]+)"/) ?? [])[1] ?? 'unknown',
  node: JSON.parse(text('package.json')).engines.node,
};

const data = {
  release: gs1.GENSPECS_RELEASE,
  versions,
  recipes,
  vueVersion,
  methods,
  inventory,
  screenshots,
  vectors: JSON.parse(text('vectors/test-vectors.json')),
  keys: GS1_KEYS,
  tables: {
    weightedProducts: gs1.WEIGHTED_PRODUCTS,
    priceWeightFactors4: gs1.PRICE_WEIGHT_FACTORS_4,
    priceWeightFactors5: gs1.PRICE_WEIGHT_FACTORS_5,
    aiEncodableCharacters: gs1.AI_ENCODABLE_CHARACTERS,
    checkCharacters: gs1.CHECK_CHARACTERS,
    primeWeights: gs1.PRIME_WEIGHTS,
    checkDigitFormats: gs1.CHECK_DIGIT_FORMATS,
  },
};

// No "<" may appear in the inline data, or source snippets could open or close an HTML element.
const json = JSON.stringify(data).replace(/</g, '\\u003c');
const html = text('guide/src/shell.html')
  .replace('/*__STYLES__*/', () => text('guide/src/styles.css'))
  .replace('<!--__TEMPLATE__-->', () => text('guide/src/template.html'))
  .replace('/*__GUIDE_DATA__*/', () => `window.GUIDE_DATA = ${json};`)
  .replace('/*__APP__*/', () => text('guide/src/app.js'));

const files = new Map([
  ['index.html', Buffer.from(html)],
  ['js/vue.global.prod.js', vue],
  ['js/gs1-check.js', read('js/gs1-check.js')],
  ['js/gs1-keys.js', read('js/gs1-keys.js')],
  ['wasm/gs1-check-wasm.js', read('wasm/gs1-check-wasm.js')],
  ['wasm/gs1-check.wasm', read('wasm/gs1-check.wasm')],
]);
const version = createHash('sha256');
for (const [name, bytes] of files) version.update(name).update(bytes);
const sw = text('guide/src/sw.js')
  .replace('__CACHE_VERSION__', version.digest('hex').slice(0, 12))
  .replace('__ASSETS__', JSON.stringify(['./', ...[...files.keys()].map((n) => `./${n}`)]));
files.set('sw.js', Buffer.from(sw));

let stale = 0;
for (const [name, bytes] of files) {
  const target = join(out, name);
  if (check) {
    if (!existsSync(target) || !readFileSync(target).equals(bytes)) {
      console.error(`out of date: app/public/developer-guide/${name}`);
      stale++;
    }
  } else {
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, bytes);
  }
}
if (check) {
  if (stale) {
    console.error('Run "npm run guide:build" and commit the result.');
    process.exit(1);
  }
  console.log('Developer guide is up to date.');
} else {
  console.log(`Developer guide written: ${methods.length} methods indexed, ${Object.keys(screenshots).length} screenshots, index.html ${(html.length / 1024).toFixed(0)} KB.`);
}
