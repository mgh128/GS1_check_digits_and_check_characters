import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import * as js from '../js/gs1-check.js';
import * as wasm from './gs1-check-wasm.js';

const bytes = readFileSync(new URL('./gs1-check.wasm', import.meta.url));
const vectors = JSON.parse(readFileSync(new URL('../vectors/test-vectors.json', import.meta.url), 'utf8'));

before(async () => {
  await wasm.init(bytes);
});

/** Run fn and describe the outcome so two implementations can be compared. */
function outcome(fn) {
  try {
    return { value: fn() };
  } catch (e) {
    if (e instanceof js.Gs1CheckError) return { code: e.code, position: e.position };
    throw e;
  }
}

function same(name, ...args) {
  assert.deepEqual(
    outcome(() => wasm[name](...args)),
    outcome(() => js[name](...args)),
    `${name}(${args.map((a) => JSON.stringify(a)).join(', ')})`,
  );
}

// Small deterministic generator so failures are reproducible.
function makeRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

test('raw exports: the module needs no imports and exposes the documented interface', async () => {
  const module = await WebAssembly.compile(bytes);
  assert.deepEqual(WebAssembly.Module.imports(module), []);
  const names = WebAssembly.Module.exports(module).map((e) => e.name).sort();
  for (const name of ['memory', 'input_ptr', 'input_capacity', 'check_digit', 'weighted_product', 'price_weight_check_digit_4', 'price_weight_check_digit_5', 'check_value', 'check_character_pair']) {
    assert.ok(names.includes(name), `missing export ${name}`);
  }
});

test('raw exports: spec examples called by hand', async () => {
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const x = instance.exports;
  const write = (text) => {
    new Uint8Array(x.memory.buffer, x.input_ptr(), x.input_capacity()).set(new TextEncoder().encode(text));
    return text.length;
  };
  assert.equal(x.check_digit(write('37610425002123456')), 9);
  assert.equal(x.price_weight_check_digit_4(write('2875')), 9);
  assert.equal(x.price_weight_check_digit_5(write('14685')), 6);
  assert.equal(x.check_value(write('1987654Ad4X4bL5ttr2310c')), 17);
  const packed = x.check_character_pair(write('1987654Ad4X4bL5ttr2310c'));
  assert.equal(String.fromCharCode(packed >> 8, packed & 255), '2K');
  // Errors are -(code + 8 * position).
  assert.equal(x.check_digit(write('12345A7')), -(2 + 8 * 5));
  assert.equal(x.check_digit(0), -1);
  assert.equal(x.price_weight_check_digit_4(write('287')), -3);
  assert.equal(x.check_character_pair(write('AB C')), -(4 + 8 * 2));
  assert.equal(x.check_digit(x.input_capacity() + 1), -3);
  assert.equal(x.weighted_product(3, 6), 7);
  assert.equal(x.weighted_product(4, 6), -1);
});

test('wrapper: all vectors', () => {
  for (const v of vectors.standardCheckDigit) {
    assert.equal(wasm.checkDigit(v.input), v.checkDigit, v.input);
    assert.equal(wasm.verifyCheckDigit(v.result), true);
  }
  for (const v of vectors.priceWeightCheckDigit4) {
    assert.equal(wasm.priceWeightCheckDigit4(v.input), v.checkDigit, v.input);
    assert.equal(wasm.verifyPriceWeightCheckDigit(v.input, v.checkDigit), true);
  }
  for (const v of vectors.priceWeightCheckDigit5) {
    assert.equal(wasm.priceWeightCheckDigit5(v.input), v.checkDigit, v.input);
    assert.equal(wasm.verifyPriceWeightCheckDigit(v.input, v.checkDigit), true);
  }
  for (const v of vectors.checkCharacterPair) {
    assert.equal(wasm.checkCharacterPair(v.input), v.checkCharacters, v.input);
    assert.equal(wasm.verifyCheckCharacterPair(v.result), true);
  }
  for (const factor of ['2-', '3', '5+', '5-']) {
    for (let d = 0; d <= 9; d++) {
      assert.equal(wasm.weightedProduct(factor, d), vectors.weightedProducts[factor][d]);
    }
  }
});

test('differential: every four-digit and five-digit price/weight field', () => {
  for (let i = 0; i < 10000; i++) {
    const f = String(i).padStart(4, '0');
    assert.equal(wasm.priceWeightCheckDigit4(f), js.priceWeightCheckDigit4(f), f);
  }
  for (let i = 0; i < 100000; i++) {
    const f = String(i).padStart(5, '0');
    assert.equal(wasm.priceWeightCheckDigit5(f), js.priceWeightCheckDigit5(f), f);
  }
});

test('differential: random valid and invalid numeric input', () => {
  const random = makeRandom(79);
  const alphabet = '00112233445566778899 A-.٣';
  for (let n = 0; n < 20000; n++) {
    const length = Math.floor(random() * 22);
    // Mostly digits, with an occasional invalid character.
    let s = '';
    for (let i = 0; i < length; i++) {
      s += random() < 0.97 ? String(Math.floor(random() * 10)) : alphabet[Math.floor(random() * alphabet.length)];
    }
    same('checkDigit', s);
    same('verifyCheckDigit', s);
    same('priceWeightCheckDigit4', s);
    same('priceWeightCheckDigit5', s);
    same('verifyPriceWeightCheckDigit', s.slice(0, -1), s.slice(-1));
  }
  for (const format of [...Object.keys(js.CHECK_DIGIT_FORMATS), 'GTIN-99']) {
    for (const s of ['1234567', '629104150021', '37610425002123456', '376104250021234569', '12x']) {
      same('checkDigit', s, { format });
      same('verifyCheckDigit', s, { format });
    }
  }
});

test('differential: random valid and invalid alphanumeric input', () => {
  const random = makeRandom(7918);
  const valid = js.AI_ENCODABLE_CHARACTERS;
  const invalid = ' #$@[\\]^`{|}~é€\u0000';
  for (let n = 0; n < 20000; n++) {
    const length = Math.floor(random() * 28);
    let s = '';
    for (let i = 0; i < length; i++) {
      s += random() < 0.98 ? valid[Math.floor(random() * valid.length)] : invalid[Math.floor(random() * invalid.length)];
    }
    same('checkCharacterPair', s);
    same('verifyCheckCharacterPair', s);
    if (s.length >= 1 && s.length <= 23) {
      const pair = outcome(() => js.checkCharacterPair(s));
      if (pair.value) same('verifyCheckCharacterPair', s + pair.value);
    }
  }
});

test('differential: non-string and empty input', () => {
  for (const name of ['checkDigit', 'verifyCheckDigit', 'priceWeightCheckDigit4', 'priceWeightCheckDigit5', 'checkCharacterPair', 'verifyCheckCharacterPair']) {
    for (const bad of ['', undefined, null, 12345, ['1'], {}]) same(name, bad);
  }
  same('weightedProduct', '4', 1);
  same('weightedProduct', '3', 10);
  same('weightedProduct', '3', 'x');
  same('weightedProduct', '5-', '6');
});

test('wrapper: input longer than the module buffer is rejected', () => {
  assert.throws(() => wasm.checkDigit('1'.repeat(4097)), (e) => e.code === 'BAD_LENGTH');
  assert.equal(wasm.checkDigit('1'.repeat(4096)), js.checkDigit('1'.repeat(4096)));
});
