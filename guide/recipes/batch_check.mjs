// batch_check.mjs
// node batch_check.mjs
// Headless batch verification: no browser, no Vue, no WebAssembly, two files.
import { performance } from 'node:perf_hooks';
import { Gs1CheckError } from '../../js/gs1-check.js';
import { splitKey, keyCheck, verifyKey } from '../../js/gs1-keys.js';

const input = [
  { key: 'GTIN-13', value: '6291041500213' },
  { key: 'GTIN-8', value: '12345670' },
  { key: 'SSCC', value: '376104250021234569' },
  { key: 'SSCC', value: '376104250021234560' },        // wrong check digit
  { key: 'GLN', value: '4012345000016' },
  { key: 'GRAI', value: '4012345000016AB-12/x' },      // serial component after the check digit
  { key: 'GDTI', value: '4012345000016DOC-2026-0000001A' },
  { key: 'GMN', value: '1987654Ad4X4bL5ttr2310c2K' },  // check character pair
  { key: 'HIDRI', value: '9524000LENS-AQ7' },
  { key: 'GTIN-13', value: '62910 41500213' },         // not numeric
  { key: 'GSIN', value: '4012345000016' },             // wrong length
];

export function checkAll(items) {
  return items.map(({ key, value }) => {
    // One try/catch per item, so one bad value never stops the batch.
    try {
      const parts = splitKey(key, value);
      const expected = keyCheck(key, parts.data);
      return { key, value, valid: parts.checkValue === expected, expected, serial: parts.serial, error: '' };
    } catch (e) {
      if (!(e instanceof Gs1CheckError)) throw e;
      return { key, value, valid: false, expected: '', serial: '', error: e.position === null ? e.code : `${e.code} at ${e.position}` };
    }
  });
}

console.table(checkAll(input));

// Throughput: the engine is a pure function over short strings, so it needs
// no warm-up, no instance and no pooling.
const rounds = 1_000_000;
const started = performance.now();
let valid = 0;
for (let i = 0; i < rounds; i++) {
  if (verifyKey('GTIN-13', '6291041500213')) valid++;
}
const seconds = (performance.now() - started) / 1000;
console.log(`${valid.toLocaleString('en')} GTIN-13 verifications in ${seconds.toFixed(2)} s: ${Math.round(rounds / seconds).toLocaleString('en')} per second`);
