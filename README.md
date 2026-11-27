# GS1 check digits and check characters

Open source implementations of every check digit and check character
calculation defined in section 7.9 of the
[GS1 General Specifications](https://ref.gs1.org/standards/genspecs/),
checked against Release 26.0 (ratified January 2026).

| Subsection | Calculation | Function |
| --- | --- | --- |
| 7.9.1 | Standard check digit for fixed-length numeric GS1 data structures (GTIN, GLN, SSCC and others) | `checkDigit`, `verifyCheckDigit` |
| 7.9.2 | Weighting factors 2-, 3, 5+ and 5- for price/weight fields | `weightedProduct` |
| 7.9.3 | Check digit for the four-digit price/weight field | `priceWeightCheckDigit4` |
| 7.9.4 | Check digit for the five-digit price/weight field | `priceWeightCheckDigit5` |
| 7.9.5 | Check character pair for alphanumeric keys (GMN, HIDRI) | `checkCharacterPair`, `verifyCheckCharacterPair` |

## Status

| Part | State |
| --- | --- |
| Shared test vectors (`vectors/`) | Done |
| Plain JavaScript ES module (`js/`) | Done |
| Presets for individual GS1 keys (`js/gs1-keys.js`) | Done |
| WebAssembly module (Rust) with demo page | Planned |
| Vue 3 web app with interactive explanations | Planned |

## JavaScript module

`js/gs1-check.js` is a single ES module with no dependencies. It runs
unchanged in browsers, Node, Deno and Bun.

```js
import {
  checkDigit,
  verifyCheckDigit,
  priceWeightCheckDigit4,
  priceWeightCheckDigit5,
  checkCharacterPair,
  verifyCheckCharacterPair,
  explainCheckDigit,
} from './js/gs1-check.js';

checkDigit('37610425002123456');          // '9'   (7.9.1, Table 7-9)
verifyCheckDigit('376104250021234569');   // true
checkDigit('629104150021', { format: 'GTIN-13' }); // '3', length checked

priceWeightCheckDigit4('2875');           // '9'   (7.9.3, Table 7-15)
priceWeightCheckDigit5('14685');          // '6'   (7.9.4, Table 7-17)

checkCharacterPair('1987654Ad4X4bL5ttr2310c');          // '2K' (7.9.5, Figure 7-15)
verifyCheckCharacterPair('1987654Ad4X4bL5ttr2310c2K');  // true
```

### Rules

- Every input and output is a string. Leading zeros are significant, and an
  18-digit key does not fit safely in a JavaScript number.
- Input is never normalised. Spaces, brackets and AI prefixes are rejected,
  not stripped.
- `checkDigit` accepts any length, because 7.9.1 states that the algorithm is
  identical for all fixed-length numeric GS1 data structures. Pass
  `{ format }` to restrict the length to a row of Table 7-8: `'GTIN-8'`,
  `'GTIN-12'`, `'GTIN-13'`, `'GTIN-14'`, `'17 digits'` or `'18 digits'`.
- `checkCharacterPair` accepts 1 to 23 characters from the GS1 AI encodable
  character set, the limit that follows from the 25-character maximum for
  GMN and HIDRI.

### Errors

Invalid input throws a `Gs1CheckError` with a stable `code` and, where it
applies, the zero-based `position` of the first offending character.

| Code | Meaning |
| --- | --- |
| `NOT_A_STRING` | The argument is not a string |
| `EMPTY` | The string is empty |
| `NOT_NUMERIC` | A numeric input contains something other than the digits 0 to 9 |
| `BAD_LENGTH` | The input has the wrong length for the calculation or format |
| `INVALID_CHARACTER` | A character is outside the GS1 AI encodable character set |
| `UNKNOWN_FORMAT` | The `format` or weighting factor name is not recognised |

### Step-by-step traces

Each calculation has an `explain...` twin that returns every intermediate
value, laid out like the worked examples in section 7.9. The web app will
draw its interactive explanations from these.

```js
explainCheckDigit('37610425002123456');
// {
//   section: '7.9.1',
//   input: '37610425002123456',
//   steps: [ { position: 1, digit: 3, multiplier: 3, product: 9 }, ... ],
//   sum: 101,
//   nearestMultipleOfTen: 110,
//   checkDigit: '9',
//   result: '376104250021234569'
// }
```

Also available: `explainPriceWeightCheckDigit4`, `explainPriceWeightCheckDigit5`
and `explainCheckCharacterPair`. The published lookup tables are exported as
frozen constants: `WEIGHTED_PRODUCTS`, `PRICE_WEIGHT_FACTORS_4`,
`PRICE_WEIGHT_FACTORS_5`, `AI_ENCODABLE_CHARACTERS`, `CHECK_CHARACTERS` and
`PRIME_WEIGHTS`.

## Key presets

`js/gs1-keys.js` knows where the check digit or check character pair sits in
each GS1 identification key that has one, following the element string
definitions in section 3 of the General Specifications.

| Preset | Check | Structure | Section |
| --- | --- | --- | --- |
| `GTIN-8`, `GTIN-12`, `GTIN-13`, `GTIN-14` | Check digit | 8, 12, 13 or 14 digits | 3.3.2 |
| `SSCC` | Check digit | 18 digits | 3.3.1 |
| `GLN` | Check digit | 13 digits | 3.7.9 |
| `GSIN` | Check digit | 17 digits | 3.7.3 |
| `GSRN` | Check digit | 18 digits | 3.9.15 |
| `GRAI` | Check digit at position 13 | 13 digits, then an optional serial component of up to 16 characters | 3.9.3 |
| `GDTI` | Check digit at position 13 | 13 digits, then an optional serial component of up to 17 characters | 3.5.11 |
| `GCN` | Check digit at position 13 | 13 digits, then an optional serial component of up to 12 digits | 3.5.13 |
| `GMN` | Check character pair | Up to 25 characters including the pair | 3.9.13 |
| `HIDRI` | Check character pair | Up to 25 characters including the pair | 3.9.14 |

```js
import { verifyKey, completeKey, keyCheck, splitKey } from './js/gs1-keys.js';

verifyKey('SSCC', '376104250021234569');            // true
verifyKey('GRAI', '4012345000016AB-12/x');          // true, serial ignored by the check
keyCheck('GLN', '401234500001');                    // '6'
completeKey('GDTI', '401234500001', 'DOC-1');       // '4012345000016DOC-1'
completeKey('GMN', '1987654Ad4X4bL5ttr2310c');      // '1987654Ad4X4bL5ttr2310c2K'
splitKey('GRAI', '4012345000016AB-12/x');
// { key: 'GRAI', check: 'digit', data: '401234500001', checkValue: '6',
//   checkPosition: 12, serial: 'AB-12/x' }
```

Values are the keys themselves, without an Application Identifier. A GRAI is
given without the leading zero that AI (8003) places in front of it. A value
with the wrong structure throws a `Gs1CheckError`; a value with the right
structure and a wrong check returns `false`.

GIAI, GINC and CPID have no check digit or check character, so they have no
preset. The presets do not check GS1 Company Prefix validity or rules that
depend on it, such as the non-numeric character that a HIDRI grouping
reference must contain.

## Test vectors

`vectors/test-vectors.json` is the single source of truth that every
implementation in this repository is tested against. Entries marked
`"origin": "spec"` are the worked examples printed in section 7.9, including
their intermediate values. Entries marked `"origin": "derived"` are not in the
specification; they were computed from the published tables to cover edge
cases.

## Running the tests

Requires Node 18 or later. There is nothing to install.

```sh
npm test
```

## Notes on the specification text

`docs/errata-section-7.9.md` lists a few places where the wording of section
7.9 is loose or a cross-reference points to the wrong table. None affects a
result.

## Licence

Apache License 2.0. See `LICENSE`.
