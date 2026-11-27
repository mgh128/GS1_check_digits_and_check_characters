import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { Gs1CheckError, checkDigit } from './gs1-check.js';
import { GS1_KEYS, splitKey, keyCheck, completeKey, verifyKey } from './gs1-keys.js';

const vectors = JSON.parse(readFileSync(new URL('../vectors/test-vectors.json', import.meta.url), 'utf8'));

const throwsCode = (fn, code, position) =>
  assert.throws(fn, (e) => {
    assert.ok(e instanceof Gs1CheckError, `expected Gs1CheckError, got ${e}`);
    assert.equal(e.code, code);
    if (position !== undefined) assert.equal(e.position, position);
    return true;
  });

test('key presets: structure matches section 3', () => {
  const lengths = Object.fromEntries(Object.entries(GS1_KEYS).filter(([, d]) => d.check === 'digit').map(([k, d]) => [k, d.dataLength + 1]));
  assert.deepEqual(lengths, {
    'GTIN-8': 8, 'GTIN-12': 12, 'GTIN-13': 13, 'GTIN-14': 14,
    SSCC: 18, GLN: 13, GSIN: 17, GSRN: 18, GRAI: 13, GDTI: 13, GCN: 13,
  });
  assert.deepEqual(GS1_KEYS.GRAI.serial, { maxLength: 16, characters: 'ai82' });
  assert.deepEqual(GS1_KEYS.GDTI.serial, { maxLength: 17, characters: 'ai82' });
  assert.deepEqual(GS1_KEYS.GCN.serial, { maxLength: 12, characters: 'numeric' });
  assert.equal(GS1_KEYS.GMN.maxLength, 25);
  assert.equal(GS1_KEYS.HIDRI.maxLength, 25);
});

test('key presets: vectors', () => {
  for (const v of vectors.keys) {
    assert.equal(keyCheck(v.key, v.data), v.check, `${v.key} ${v.data}`);
    assert.equal(completeKey(v.key, v.data, v.serial ?? ''), v.value);
    assert.equal(verifyKey(v.key, v.value), true);
    const parts = splitKey(v.key, v.value);
    assert.equal(parts.data, v.data);
    assert.equal(parts.checkValue, v.check);
    assert.equal(parts.serial, v.serial ?? '');
    assert.equal(parts.checkPosition, v.data.length);
  }
});

test('serial components do not affect the check digit', () => {
  const base = '401234500001';
  const cd = checkDigit(base);
  for (const key of ['GRAI', 'GDTI']) {
    assert.equal(verifyKey(key, base + cd), true);
    assert.equal(verifyKey(key, base + cd + 'AB-12/x'), true);
    assert.equal(verifyKey(key, base + ((+cd + 1) % 10) + 'AB-12/x'), false);
  }
  assert.equal(verifyKey('GCN', base + cd + '000000000001'), true);
});

test('wrong check values return false', () => {
  assert.equal(verifyKey('SSCC', '376104250021234560'), false);
  assert.equal(verifyKey('GTIN-13', '6291041500214'), false);
  assert.equal(verifyKey('GMN', '1987654Ad4X4bL5ttr2310c2L'), false);
});

test('structural errors throw', () => {
  throwsCode(() => verifyKey('GTIN-99', '123'), 'UNKNOWN_FORMAT');
  throwsCode(() => verifyKey('constructor', '123'), 'UNKNOWN_FORMAT');
  throwsCode(() => verifyKey('GTIN-13', ''), 'EMPTY');
  throwsCode(() => verifyKey('GTIN-13', 6291041500213), 'NOT_A_STRING');
  throwsCode(() => verifyKey('GTIN-13', '629104150021'), 'BAD_LENGTH');
  throwsCode(() => verifyKey('GTIN-13', '62910415002134'), 'BAD_LENGTH');
  throwsCode(() => verifyKey('GTIN-13', '62910415O0213'), 'NOT_NUMERIC', 8);
  throwsCode(() => verifyKey('SSCC', '(00)376104250021234569'), 'NOT_NUMERIC', 0);
  throwsCode(() => verifyKey('GRAI', '40123450000'), 'BAD_LENGTH');
  throwsCode(() => verifyKey('GRAI', '4012345000015' + 'A'.repeat(17)), 'BAD_LENGTH');
  throwsCode(() => verifyKey('GRAI', '4012345000015AB C'), 'INVALID_CHARACTER', 15);
  throwsCode(() => verifyKey('GDTI', '4012345000015' + 'A'.repeat(18)), 'BAD_LENGTH');
  throwsCode(() => verifyKey('GCN', '4012345000015' + '1'.repeat(13)), 'BAD_LENGTH');
  throwsCode(() => verifyKey('GCN', '401234500001512A'), 'NOT_NUMERIC', 15);
  throwsCode(() => verifyKey('GMN', '2K'), 'BAD_LENGTH');
  throwsCode(() => verifyKey('GMN', 'A'.repeat(26)), 'BAD_LENGTH');
  throwsCode(() => verifyKey('HIDRI', '9524000 A2K'), 'INVALID_CHARACTER', 7);
  throwsCode(() => keyCheck('GLN', '12345678901'), 'BAD_LENGTH');
  throwsCode(() => keyCheck('GMN', 'A'.repeat(24)), 'BAD_LENGTH');
  throwsCode(() => completeKey('GLN', '123456789012', '1'), 'BAD_LENGTH');
  throwsCode(() => completeKey('GMN', '9524000BRICK', '1'), 'BAD_LENGTH');
  throwsCode(() => completeKey('GCN', '401234500001', '12x'), 'NOT_NUMERIC', 15);
});
