import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import * as gs1 from './gs1-check.js';

const vectors = JSON.parse(readFileSync(new URL('../vectors/test-vectors.json', import.meta.url), 'utf8'));

const throwsCode = (fn, code, position) =>
  assert.throws(fn, (e) => {
    assert.ok(e instanceof gs1.Gs1CheckError, `expected Gs1CheckError, got ${e}`);
    assert.equal(e.code, code);
    if (position !== undefined) assert.equal(e.position, position);
    return true;
  });

test('7.9.1 standard check digit: vectors', () => {
  for (const v of vectors.standardCheckDigit) {
    const t = gs1.explainCheckDigit(v.input);
    assert.equal(t.checkDigit, v.checkDigit, v.input);
    assert.equal(t.sum, v.sum, v.input);
    assert.equal(t.nearestMultipleOfTen, v.nearestMultipleOfTen, v.input);
    assert.equal(t.result, v.result, v.input);
    if (v.products) assert.deepEqual(t.steps.map((s) => s.product), v.products);
    assert.equal(gs1.checkDigit(v.input), v.checkDigit);
    assert.equal(gs1.verifyCheckDigit(v.result), true);
  }
});

test('7.9.1 multipliers are 3 next to the check digit and alternate leftwards', () => {
  const t = gs1.explainCheckDigit('37610425002123456');
  assert.deepEqual(t.steps.map((s) => s.multiplier), [3, 1, 3, 1, 3, 1, 3, 1, 3, 1, 3, 1, 3, 1, 3, 1, 3]);
  assert.deepEqual(gs1.explainCheckDigit('1234567').steps.map((s) => s.multiplier), [3, 1, 3, 1, 3, 1, 3]);
  assert.deepEqual(gs1.explainCheckDigit('12').steps.map((s) => s.multiplier), [1, 3]);
});

test('7.9.1 left-padding with zeros does not change the check digit', () => {
  assert.equal(gs1.checkDigit('629104150021'), gs1.checkDigit('0629104150021'));
  assert.equal(gs1.checkDigit('1234567'), gs1.checkDigit('0000001234567'));
});

test('7.9.1 every single-digit substitution is detected', () => {
  const full = '376104250021234569';
  for (let i = 0; i < full.length; i++) {
    for (let d = 0; d <= 9; d++) {
      if (String(d) === full[i]) continue;
      const changed = full.slice(0, i) + d + full.slice(i + 1);
      assert.equal(gs1.verifyCheckDigit(changed), false, changed);
    }
  }
});

test('7.9.1 format option restricts to Table 7-8 lengths', () => {
  assert.equal(gs1.checkDigit('629104150021', { format: 'GTIN-13' }), '3');
  assert.equal(gs1.checkDigit('37610425002123456', { format: '18 digits' }), '9');
  assert.equal(gs1.verifyCheckDigit('376104250021234569', { format: '18 digits' }), true);
  throwsCode(() => gs1.checkDigit('629104150021', { format: 'GTIN-14' }), 'BAD_LENGTH');
  throwsCode(() => gs1.verifyCheckDigit('6291041500213', { format: 'GTIN-12' }), 'BAD_LENGTH');
  throwsCode(() => gs1.checkDigit('1', { format: 'GTIN-99' }), 'UNKNOWN_FORMAT');
  throwsCode(() => gs1.checkDigit('1', { format: 'toString' }), 'UNKNOWN_FORMAT');
});

test('7.9.1 invalid input', () => {
  throwsCode(() => gs1.checkDigit(''), 'EMPTY');
  throwsCode(() => gs1.checkDigit(1234567), 'NOT_A_STRING');
  throwsCode(() => gs1.checkDigit(undefined), 'NOT_A_STRING');
  throwsCode(() => gs1.checkDigit('12345A7'), 'NOT_NUMERIC', 5);
  throwsCode(() => gs1.checkDigit(' 1234567'), 'NOT_NUMERIC', 0);
  throwsCode(() => gs1.checkDigit('１２３'), 'NOT_NUMERIC', 0);
  throwsCode(() => gs1.verifyCheckDigit('5'), 'BAD_LENGTH');
  assert.equal(gs1.verifyCheckDigit('376104250021234560'), false);
});

test('7.9.2 weighted product tables match the published tables', () => {
  for (const factor of ['2-', '3', '5+', '5-']) {
    assert.deepEqual([...gs1.WEIGHTED_PRODUCTS[factor]], vectors.weightedProducts[factor], factor);
  }
});

test('7.9.2 the calculation rules in the text regenerate the tables', () => {
  const rules = {
    // Multiply by 2; if the result has two digits, subtract the tens digit from the units digit.
    '2-': (d) => { const p = d * 2; return p < 10 ? p : (((p % 10) - Math.floor(p / 10)) + 10) % 10; },
    // Multiply by 3; the units digit of the result.
    '3': (d) => (d * 3) % 10,
    // Multiply by 5; add the units digit and the tens digit.
    '5+': (d) => { const p = d * 5; return (p % 10) + Math.floor(p / 10); },
    // Multiply by 5; subtract the tens digit from the result; the units digit of that.
    '5-': (d) => { const p = d * 5; return (p - Math.floor(p / 10)) % 10; },
  };
  for (const [factor, rule] of Object.entries(rules)) {
    for (let d = 0; d <= 9; d++) {
      assert.equal(gs1.weightedProduct(factor, d), rule(d), `${factor} ${d}`);
      assert.equal(gs1.weightedProduct(factor, String(d)), rule(d));
    }
    // Each row is a permutation of 0 to 9, so the 7.9.4 reverse lookup is unique.
    assert.deepEqual([...gs1.WEIGHTED_PRODUCTS[factor]].sort(), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
  }
  throwsCode(() => gs1.weightedProduct('4', 1), 'UNKNOWN_FORMAT');
  throwsCode(() => gs1.weightedProduct('3', 10), 'NOT_NUMERIC');
  throwsCode(() => gs1.weightedProduct('3', 'x'), 'NOT_NUMERIC');
});

test('7.9.3 four-digit price/weight field: vectors', () => {
  for (const v of vectors.priceWeightCheckDigit4) {
    const t = gs1.explainPriceWeightCheckDigit4(v.input);
    assert.deepEqual(t.steps.map((s) => s.weightedProduct), v.weightedProducts, v.input);
    assert.deepEqual(t.steps.map((s) => s.factor), ['2-', '2-', '3', '5-']);
    assert.equal(t.sum, v.sum);
    assert.equal(t.sumTimesThree, v.sumTimesThree);
    assert.equal(t.checkDigit, v.checkDigit);
    assert.equal(gs1.priceWeightCheckDigit4(v.input), v.checkDigit);
    assert.equal(gs1.verifyPriceWeightCheckDigit(v.input, v.checkDigit), true);
  }
});

test('7.9.4 five-digit price/weight field: vectors', () => {
  for (const v of vectors.priceWeightCheckDigit5) {
    const t = gs1.explainPriceWeightCheckDigit5(v.input);
    assert.deepEqual(t.steps.map((s) => s.weightedProduct), v.weightedProducts, v.input);
    assert.deepEqual(t.steps.map((s) => s.factor), ['5+', '2-', '5-', '5+', '2-']);
    assert.equal(t.sum, v.sum);
    assert.equal(t.nearestMultipleOfTen, v.nearestMultipleOfTen);
    assert.equal(t.difference, v.difference);
    assert.equal(t.checkDigit, v.checkDigit);
    assert.equal(gs1.priceWeightCheckDigit5(v.input), v.checkDigit);
    assert.equal(gs1.verifyPriceWeightCheckDigit(v.input, v.checkDigit), true);
  }
});

test('7.9.3 and 7.9.4 always return one digit, over every possible field', () => {
  for (let i = 0; i < 10000; i++) {
    assert.match(gs1.priceWeightCheckDigit4(String(i).padStart(4, '0')), /^[0-9]$/);
  }
  for (let i = 0; i < 100000; i++) {
    assert.match(gs1.priceWeightCheckDigit5(String(i).padStart(5, '0')), /^[0-9]$/);
  }
});

test('7.9.3 and 7.9.4 invalid input', () => {
  throwsCode(() => gs1.priceWeightCheckDigit4('287'), 'BAD_LENGTH');
  throwsCode(() => gs1.priceWeightCheckDigit4('28755'), 'BAD_LENGTH');
  throwsCode(() => gs1.priceWeightCheckDigit5('1468'), 'BAD_LENGTH');
  throwsCode(() => gs1.priceWeightCheckDigit4('28.5'), 'NOT_NUMERIC', 2);
  throwsCode(() => gs1.priceWeightCheckDigit5(''), 'EMPTY');
  throwsCode(() => gs1.priceWeightCheckDigit5(14685), 'NOT_A_STRING');
  throwsCode(() => gs1.verifyPriceWeightCheckDigit('123456', '1'), 'BAD_LENGTH');
  throwsCode(() => gs1.verifyPriceWeightCheckDigit('2875', '99'), 'BAD_LENGTH');
  assert.equal(gs1.verifyPriceWeightCheckDigit('2875', '8'), false);
  assert.equal(gs1.verifyPriceWeightCheckDigit('14685', '7'), false);
});

test('7.9.5 character tables', () => {
  assert.equal(gs1.AI_ENCODABLE_CHARACTERS.length, 82);
  assert.equal(new Set(gs1.AI_ENCODABLE_CHARACTERS).size, 82);
  assert.equal(gs1.CHECK_CHARACTERS.length, 32);
  assert.equal(new Set(gs1.CHECK_CHARACTERS).size, 32);
  // Spot values from Table 7-18.
  const value = (c) => gs1.AI_ENCODABLE_CHARACTERS.indexOf(c);
  for (const [c, v] of [['!', 0], ['"', 1], ['%', 2], ['/', 12], ['0', 13], ['9', 22], [':', 23], ['?', 28], ['A', 29], ['Z', 54], ['_', 55], ['a', 56], ['z', 81]]) {
    assert.equal(value(c), v, c);
  }
  // Spot values from Table 7-19; 0, O, 1 and I are not check characters.
  const check = (c) => gs1.CHECK_CHARACTERS.indexOf(c);
  for (const [c, v] of [['2', 0], ['9', 7], ['A', 8], ['H', 15], ['J', 16], ['N', 20], ['P', 21], ['Z', 31]]) {
    assert.equal(check(c), v, c);
  }
  for (const c of '0O1I') assert.equal(check(c), -1);
  // Weights are the first 23 primes.
  const primes = [];
  for (let n = 2; primes.length < 23; n++) if (primes.every((p) => n % p)) primes.push(n);
  assert.deepEqual([...gs1.PRIME_WEIGHTS], primes);
});

test('7.9.5 check character pair: vectors', () => {
  for (const v of vectors.checkCharacterPair) {
    const t = gs1.explainCheckCharacterPair(v.input);
    if (v.values) assert.deepEqual(t.steps.map((s) => s.value), v.values);
    if (v.weights) assert.deepEqual(t.steps.map((s) => s.weight), v.weights);
    if (v.products) assert.deepEqual(t.steps.map((s) => s.product), v.products);
    assert.equal(t.sum, v.sum, v.input);
    assert.equal(t.checkValue, v.checkValue);
    assert.equal(t.c1, v.c1);
    assert.equal(t.c2, v.c2);
    assert.equal(t.checkCharacters, v.checkCharacters);
    assert.equal(t.result, v.result);
    assert.equal(gs1.checkCharacterPair(v.input), v.checkCharacters);
    assert.equal(gs1.verifyCheckCharacterPair(v.result), true);
  }
});

test('7.9.5 substitutions and adjacent transpositions in the spec example are detected', () => {
  const full = '1987654Ad4X4bL5ttr2310c2K';
  for (let i = 0; i < full.length; i++) {
    for (const c of gs1.AI_ENCODABLE_CHARACTERS) {
      if (c === full[i]) continue;
      assert.equal(gs1.verifyCheckCharacterPair(full.slice(0, i) + c + full.slice(i + 1)), false);
    }
  }
  for (let i = 0; i < full.length - 1; i++) {
    if (full[i] === full[i + 1]) continue;
    const swapped = full.slice(0, i) + full[i + 1] + full[i] + full.slice(i + 2);
    assert.equal(gs1.verifyCheckCharacterPair(swapped), false, swapped);
  }
});

test('7.9.5 invalid input', () => {
  throwsCode(() => gs1.checkCharacterPair(''), 'EMPTY');
  throwsCode(() => gs1.checkCharacterPair(123), 'NOT_A_STRING');
  throwsCode(() => gs1.checkCharacterPair('AB C'), 'INVALID_CHARACTER', 2);
  throwsCode(() => gs1.checkCharacterPair('AB#'), 'INVALID_CHARACTER', 2);
  throwsCode(() => gs1.checkCharacterPair('ABé'), 'INVALID_CHARACTER', 2);
  throwsCode(() => gs1.checkCharacterPair('A'.repeat(24)), 'BAD_LENGTH');
  assert.equal(gs1.checkCharacterPair('A'.repeat(23)).length, 2);
  throwsCode(() => gs1.verifyCheckCharacterPair('2K'), 'BAD_LENGTH');
  throwsCode(() => gs1.verifyCheckCharacterPair('A'.repeat(26)), 'BAD_LENGTH');
  assert.equal(gs1.verifyCheckCharacterPair('1987654Ad4X4bL5ttr2310c2k'), false);
  assert.equal(gs1.verifyCheckCharacterPair('1987654Ad4X4bL5ttr2310cK2'), false);
});
