import * as jsModule from '../../js/gs1-check.js';
import * as wasmModule from '../gs1-check-wasm.js';

const $ = (id) => document.getElementById(id);
const wasmUrl = new URL('../gs1-check.wasm', import.meta.url);
const vectorsUrl = new URL('../../vectors/test-vectors.json', import.meta.url);

const ERROR_NAMES = ['', 'empty input', 'not numeric', 'bad length', 'invalid character'];

/** Steps 1 to 4 from the page, done by hand against the raw exports. */
async function loadRaw() {
  const response = await fetch(wasmUrl);
  if (!response.ok) throw new Error(`HTTP ${response.status} for ${wasmUrl}`);
  const { instance } = await WebAssembly.instantiate(await response.arrayBuffer(), {});
  return instance.exports;
}

function runRaw(wasm) {
  const name = $('raw-function').value;
  const text = $('raw-input').value;
  const capacity = wasm.input_capacity();
  if (text.length > capacity) {
    $('raw-bytes').textContent = '';
    $('raw-call').textContent = '';
    $('raw-returned').textContent = '';
    $('raw-meaning').textContent = `The input buffer holds ${capacity} bytes; this input is longer.`;
    return;
  }
  const buffer = new Uint8Array(wasm.memory.buffer, wasm.input_ptr(), capacity);
  const written = [];
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    buffer[i] = code < 128 ? code : 0xff;
    written.push(buffer[i]);
  }
  const result = wasm[name](text.length);

  $('raw-bytes').textContent = written.length ? written.join(' ') : '(none)';
  $('raw-call').textContent = `wasm.${name}(${text.length})`;
  $('raw-returned').textContent = String(result);

  const meaning = $('raw-meaning');
  meaning.className = result < 0 ? 'bad' : 'ok';
  if (result < 0) {
    const code = -result & 7;
    const position = -result >> 3;
    const where = code === 2 || code === 4 ? ` at position ${position}` : '';
    meaning.textContent = `Error ${code}: ${ERROR_NAMES[code]}${where}`;
  } else if (name === 'check_character_pair') {
    const pair = String.fromCharCode(result >> 8, result & 255);
    meaning.textContent = `Check character pair ${pair} (${result >> 8} × 256 + ${result & 255}), complete key ${text}${pair}`;
  } else if (name === 'check_value') {
    meaning.textContent = `Check value Ck = ${result}; C1 = ${Math.floor(result / 32)}, C2 = ${result % 32}`;
  } else {
    meaning.textContent = `Check digit ${result}`;
  }
}

function cell(row, text, className) {
  const td = row.insertCell();
  td.textContent = text;
  if (className) td.className = className;
  return td;
}

function attempt(fn) {
  try {
    return fn();
  } catch (e) {
    return `error: ${e.code ?? e.message}`;
  }
}

function runVectors(vectors) {
  const groups = [
    ['Standard check digit (7.9.1)', vectors.standardCheckDigit, 'checkDigit', (v) => v.checkDigit],
    ['Four-digit price/weight (7.9.3)', vectors.priceWeightCheckDigit4, 'priceWeightCheckDigit4', (v) => v.checkDigit],
    ['Five-digit price/weight (7.9.4)', vectors.priceWeightCheckDigit5, 'priceWeightCheckDigit5', (v) => v.checkDigit],
    ['Check character pair (7.9.5)', vectors.checkCharacterPair, 'checkCharacterPair', (v) => v.checkCharacters],
  ];
  const body = $('vectors').tBodies[0];
  let total = 0;
  let passed = 0;
  for (const [label, list, fn, expected] of groups) {
    for (const v of list) {
      const want = expected(v);
      const fromWasm = attempt(() => wasmModule[fn](v.input));
      const fromJs = attempt(() => jsModule[fn](v.input));
      const ok = fromWasm === want && fromJs === want;
      total += 1;
      if (ok) passed += 1;
      const row = body.insertRow();
      cell(row, label);
      cell(row, v.input, 'mono');
      cell(row, v.origin === 'spec' ? `spec, ${v.reference}` : 'derived');
      cell(row, want, 'mono');
      cell(row, fromWasm, 'mono');
      cell(row, fromJs, 'mono');
      cell(row, ok ? 'Match' : 'Mismatch', ok ? 'ok' : 'bad');
    }
  }
  const summary = $('vector-summary');
  summary.textContent = `${passed} of ${total} vectors match in both implementations.`;
  summary.className = passed === total ? 'ok' : 'bad';
}

async function main() {
  const status = $('status');
  try {
    const [raw, vectors] = await Promise.all([
      loadRaw(),
      fetch(vectorsUrl).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status} for ${vectorsUrl}`);
        return r.json();
      }),
      wasmModule.init(wasmUrl),
    ]);
    status.textContent = `WebAssembly module loaded. Input buffer: ${raw.input_capacity()} bytes at address ${raw.input_ptr()}.`;

    const select = $('raw-function');
    const input = $('raw-input');
    select.addEventListener('change', () => {
      input.value = select.selectedOptions[0].dataset.example;
      runRaw(raw);
    });
    input.addEventListener('input', () => runRaw(raw));
    runRaw(raw);
    runVectors(vectors);
  } catch (e) {
    status.textContent = `Could not load the demo: ${e.message}. This page must be served over HTTP; opening the file directly does not work.`;
    status.className = 'status bad';
  }
}

main();
